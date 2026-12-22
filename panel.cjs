'use strict'
const fs=require('node:fs'),p=require('node:path'),http=require('node:http'),crypto=require('node:crypto')
const html=()=>fs.readFileSync(p.join(__dirname,'panel.html'),'utf8')
function summary(db,jobs,control){
 const state=db(),time=Date.now(),name=x=>p.basename(x.folder||'')||'—'
 const tasks=state.list('job').slice(0,30).map(x=>{
  const j=jobs.get(x.id),active=j&&['running','stopping'].includes(j.status)
  const old=['running','stopping'].includes(x.status)
  const last=j?.lastActivity||Date.parse(x.updated)
  const status=j?.status||(old?'unverified':x.status)
  const approval=(active||(!j&&old))&&['requested','possible request on stderr'].includes(j?.approvalSignal||x.approvalSignal)
  const alert=approval?'approval':status==='failed'?'error':active&&time-last>120000?'quiet':!j&&old&&time-last>120000?'verify':status==='ended-check-output'?'check':null
  return {id:x.id.slice(0,8),name:name(x),status,alert,time:x.updated,events:j?.count??x.eventCount??0,model:x.reportedModel||x.requestedModel||'',backup:!!x.backup}
 })
 const plans=state.list('plan').filter(x=>x.state==='planned').sort((a,b)=>a.priority-b.priority).map(x=>({name:name(x),label:x.label,priority:x.priority}))
 const backups=state.list('backup').map(x=>({name:name(x),time:x.created,files:x.files,excluded:x.excluded}))
 const projects=state.list('project').map(x=>({name:name(x),alias:x.alias}))
 const preference=state.get('preferences','model')
 return {at:time,model:preference||control.config()||'—',preference:!!preference,tasks,plans,backups,projects}
}
function start(call){
 const token=crypto.randomBytes(24).toString('hex')
 const server=http.createServer((req,res)=>{
  const host='127.0.0.1:'+server.address().port
  res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Security-Policy',"default-src 'none'; connect-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; frame-ancestors 'none'; base-uri 'none'")
  if(req.method!=='GET'||req.headers.host!==host||req.headers.origin&&req.headers.origin!=='http://'+host||req.headers['sec-fetch-site']==='cross-site'){res.writeHead(403);return res.end()}
  if(req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(html())}
  if(req.url==='/state'&&req.headers.authorization==='Bearer '+token){
   res.setHeader('Content-Type','application/json')
   try{return res.end(JSON.stringify(call()))}catch{res.writeHead(503);return res.end('{}')}
  }
  res.writeHead(404);res.end()
 })
 server.listen(0,'127.0.0.1',()=>{
  const url='http://127.0.0.1:'+server.address().port+'/#'+token
  if(process.argv.includes('--test'))return console.log(url)
  console.log('Local dashboard. Keep this window open. Ctrl+C stops it.')
  const child=require('node:child_process').spawn(p.join(process.env.SystemRoot,'explorer.exe'),[url],{windowsHide:true,stdio:'ignore'})
  child.on('error',()=>console.log('Could not open the default browser.'))
 })
}
module.exports={summary,start}
if(require.main===module)start(require('./bridge.cjs').overview)
