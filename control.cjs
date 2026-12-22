'use strict'
const fs=require('node:fs'),p=require('node:path'),os=require('node:os'),cp=require('node:child_process')
const {redactText}=require('./redactor.cjs')
const exe=p.join(os.homedir(),'AppData','Local','agy','bin','agy.exe')
const specs={
 desktop_status:['Check Windows Antigravity processes, total working memory.',''],
 model_status:['Read configured CLI model and bridge preference, not the GUI selector.',''],
 list_models:['Ask the installed agy CLI for available models without submitting a prompt.',''],
 quota_status:['Read agy quota, reset information when supplied and low quota warnings. Optional threshold percent 0-100.','threshold?'],
 set_bridge_model:['Select a verified model for future bridge CLI jobs only, on explicit request.','model'],
 clear_bridge_model:['Clear bridge preference and use CLI default for future jobs.',''],
 bridge_doctor:['Local read-only installation, process and CLI capabilities check.','']
}
function run(file,args,timeout=18000){
 const r=cp.spawnSync(file,args,{encoding:'utf8',windowsHide:true,timeout,maxBuffer:2097152,stdio:['ignore','pipe','pipe']})
 if(args[0]==='--help'&&r.stderr?.includes('--model'))return {ok:true,value:r.stderr}
 if(r.status===0&&r.stdout?.trim())return {ok:true,value:r.stdout.trim()}
 const t=(r.stderr||'')+'\n'+(r.stdout||'')
 return {ok:false,reason:r.error?.code||(/access is denied/i.test(t)?'access-denied':/sign in|unauthenticated/i.test(t)?'sign-in-required':/network|unreachable|connection/i.test(t)?'network-unavailable':'unavailable'),exit:r.status}
}
function desktop(){
 const command="[Console]::OutputEncoding=[Text.Encoding]::UTF8; $ErrorActionPreference='Stop'; $ps=@(Get-Process -Name Antigravity -ErrorAction SilentlyContinue); [pscustomobject]@{running=($ps.Count -gt 0);processes=$ps.Count;workingSetMB=[math]::Round(($ps | Measure-Object WorkingSet64 -Sum).Sum/1MB,1)} | ConvertTo-Json -Compress"
 const r=run(p.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-Command',command],9000)
 if(!r.ok)return r
 try{return {...JSON.parse(r.value),scope:'Windows process view; host isolation may hide windows'}}catch{return {ok:false,reason:'unreadable process status'}}
}
function config(){
 try{const m=JSON.parse(fs.readFileSync(p.join(os.homedir(),'.gemini','antigravity-cli','settings.json'),'utf8')).model
 return typeof m==='string'&&m.length<180?m:null}catch{return null}
}
function catalog(){
 const r=run(exe,['models'])
 if(!r.ok)return r
 const listing=redactText(r.value.replace(/\x1b\[[0-9;]*m/g,'')).slice(0,16000)
 return {ok:true,listing}
}
function validate(model,info){
 if(!info.ok)throw Error('Cannot verify model: '+info.reason)
 if(!/^[\p{L}\p{N}][\p{L}\p{N} .:_()/+-]{0,139}$/u.test(model))throw Error('Invalid model label')
 const rows=info.listing.split(/\r?\n/).map(x=>x.trim().replace(/^(?:[-*•✓]|\d+\.)\s+/,'').replace(/\s+\((current|default|selected)\)$/i,''))
 if(!rows.some(x=>x===model||x.split(/\s{2,}|\t|\s+\|\s+/).some(y=>y.trim()===model)))throw Error('Model is not an exact match in the CLI list. No changes made.')
 return model
}
function sanitize(x){
 if(Array.isArray(x))return x.map(sanitize)
 if(x&&typeof x==='object')return Object.fromEntries(Object.entries(x).filter(([k])=>!/(token|credential|email|identifier|account.?id|api.?key|user.?id|secret|auth|cookie|password)/i.test(k)).map(([k,v])=>[k,sanitize(v)]))
 return typeof x==='string'?redactText(x).replace(/\S+@\S+\.\S+/g,'[email]'):x
}
function quota(raw,threshold){
 const data=sanitize(raw),remaining=[]
 function scan(x,key=''){
  if(!x||typeof x!=='object')return
  for(const [k,v] of Object.entries(x)){
   const label=k.replace(/_/g,'').toLowerCase()
   const n=typeof v==='number'?v:typeof v==='string'&&/^\d+(\.\d+)?%?$/.test(v)?parseFloat(v):NaN
   const pct=/^(remainingfraction|remainingquotafraction)$/.test(label)&&n<=1?n*100:/^(remainingpercent|remainingpercentage|percentremaining|remainingquotapercent)$/.test(label)?n:/^used(percent|percentage)$/.test(label)?100-n:NaN
   if(pct>=0&&pct<=100)remaining.push({field:key+'.'+k,percent:Math.round(pct*100)/100,low:pct<=threshold})
   scan(v,key+'.'+k)
  }
 }
 scan(data)
 return {ok:true,checked:new Date().toISOString(),threshold,remaining,low:remaining.length?remaining.some(x=>x.low):null,reported:data}
}
function handle(n,a,db){
 switch(n){
 case 'desktop_status':return desktop()
 case 'bridge_doctor':{
  const r=run(exe,['--version']),h=run(exe,['--help'])
  return {bridge:'1.0.0',node:process.version,cli:r.ok?r.value:r,desktop:desktop(),settingsModel:config(),supported:h.ok?['--model','usage','models'].filter(k=>h.value.includes(k)):null}}
 case 'list_models':return catalog()
 case 'quota_status':{
  const threshold=Number(a.threshold??20)
  if(!Number.isInteger(threshold)||threshold<0||threshold>100)throw Error('Threshold must be 0-100')
  const r=run(exe,['usage','--json'])
  if(!r.ok)return r
  try{return quota(JSON.parse(r.value),threshold)}catch{return {ok:false,reason:'unrecognized quota format'}}
 }
 case 'model_status':return {cliSetting:config(),bridgePreference:db().get('preferences','model'),desktopModel:'verify visually'}
 case 'set_bridge_model':case 'clear_bridge_model':{
  const model=n==='clear_bridge_model'?null:validate(a.model,catalog())
  db().save('preferences','model',model);return {bridgePreference:model,scope:'future bridge jobs only'}
 }
 }
}
module.exports={specs,handle,validate,quota,catalog,config}
if(require.main===module){
 const n=process.argv[2]
 if(!['bridge_doctor','list_models','desktop_status','quota_status'].includes(n))throw Error('Read-only command required')
 console.log(JSON.stringify(handle(n,{threshold:process.argv[3]})))
}
