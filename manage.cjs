'use strict'
const fs=require('node:fs'),p=require('node:path'),cp=require('node:child_process')
const name='antighravity-local-mvp',args=['--no-warnings',p.join(__dirname,'bridge.cjs')]
function main(){
 const action=process.argv[2]
 if(!['setup','remove'].includes(action)||process.platform!=='win32'||Number(process.versions.node.split('.')[0])<24)throw Error('Use Windows with Node 24 or later.')
 if(process.env.CODEX_HOME&&!p.isAbsolute(process.env.CODEX_HOME))throw Error('Use an absolute CODEX_HOME.')
 const dirs=process.env.PATH.split(';').map(x=>x.replace(/^"|"$/g,'')).filter(x=>/^[a-z]:\\/i.test(x))
 const find=file=>dirs.map(d=>p.join(d,file)).find(f=>fs.existsSync(f))
 const exe=find('codex.exe'),js=exe?null:find('node_modules/@openai/codex/bin/codex.js')
 if(!exe&&!js)throw Error('Install Codex CLI separately and put it on PATH.')
 function run(...a){
  const r=cp.spawnSync(exe||process.execPath,js?[js,...a]:a,{encoding:'utf8',windowsHide:true,timeout:30000})
  if(r.status!==0)throw Error('Codex command failed. Inspect codex mcp list before retrying.')
  return r.stdout
 }
 const list=()=>JSON.parse(run('mcp','list','--json'))
 function lookup(){
  const all=list()
  if(!Array.isArray(all)||all.some(x=>typeof x.name!=='string'))throw Error('Unsupported Codex output')
  return all.find(x=>x.name.toLowerCase()===name)
 }
 function owned(){
  const x=JSON.parse(run('mcp','get',name,'--json')),t=x.transport
  return x.name===name&&t.type==='stdio'&&t.command===process.execPath&&JSON.stringify(t.args)===JSON.stringify(args)
 }
 const found=lookup()
 if(action==='setup'){
  if(found)throw Error('Name occupied. No registration changed.')
  if(!fs.statSync(args[1]).isFile())throw Error('Extract the complete ZIP.')
  run('mcp','add',name,'--',process.execPath,...args)
  if(!owned())throw Error('Registration could not be verified.')
 }else{
  if(!found||found.name!==name||!owned())throw Error('No matching registration for this copy. Nothing removed.')
  run('mcp','remove',name)
  if(lookup())throw Error('Removal could not be verified.')
 }
 console.log(action+' verified. Restart Work/Codex.')
}
try{main()}catch(e){console.error(e.message);process.exitCode=1}
