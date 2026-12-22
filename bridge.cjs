'use strict'
const fs=require('node:fs'),p=require('node:path'),cp=require('node:child_process'),rl=require('node:readline'),{randomUUID}=require('node:crypto')
const local=p.join(require('node:os').homedir(),'AppData','Local')
const exe=p.join(local,'agy','bin','agy.exe'),gui=p.join(local,'Programs','antigravity','Antigravity.exe')
const {home,root,folder,visible,ensure}=require('./scope.cjs'),jobs=new Map()
const ext=require('./local.cjs')
let state
const db=()=>{ensure(p.join(home,'state-v2'));return state??=ext.store(p.join(home,'state-v2'))}
function persist(j){
 try{db().save('job',j.id,{id:j.id,backup:j.backup,folder:j.folder,requestedModel:j.requestedModel,reportedModel:j.reportedModel,status:j.status,conversation:j.conversation,started:j.started,finished:j.finished,eventCount:j.count,updated:new Date().toISOString(),lastEvent:j.events.at(-1)?.[0],hasError:!!j.error,approvalSignal:j.approvalSignal})}
 catch{j.persistenceWarning='Local state unavailable'}
}
const control=require('./control.cjs')
const {redactText}=require('./redactor.cjs')
const tracker=require('./tracker.cjs')
const review=require('./review.cjs')
const vault=review.service(home,db,folder)
const specs={
...review.specs,
...tracker.specs,
...control.specs,
...ext.specs,
get_status:['Check installed CLI and local tasks',''],
open_app:['Launch or focus Antigravity. Verify the visible window separately.',''],
list_projects:['List ordinary local bridge project folders',''],
create_project:['Create a project directory under projects','name'],
open_folder:['Validate a local directory and return its path for the desktop project picker','folder'],
list_chats:['List conversation identifiers from public bridge jobs only',''],
new_chat:['Start a new agy project and first turn in an existing folder','folder prompt model? requestId? backup?'],
send_prompt:['Run one agy turn in an existing folder as a separate turn','folder prompt model? requestId? backup?'],
resume_chat:['Resume a confirmed CLI UUID for this folder','folder conversation prompt model? requestId? backup?'],
monitor_task:['Read captured progress by bridge job ID','id'],
read_response:['Read the latest captured reply','id'],
get_results:['Return captured reply and top-level folder inventory','id'],
stop_task:['Interrupt one running bridge job','id']}
function check(ok,msg){if(!ok)throw Error(msg)}
function run(args){return cp.execFileSync(exe,args,{encoding:'utf8',timeout:12000,windowsHide:true,stdio:['ignore','pipe','ignore']}).trim()}
function view(j){return {id:j.id,backup:j.backup,folder:j.folder,requestedModel:j.requestedModel,reportedModel:j.reportedModel,status:j.status,conversation:j.conversation,reply:redactText(j.reply),events:j.events,error:j.error?redactText(j.error):undefined,approvalSignal:j.approvalSignal,persistenceWarning:j.persistenceWarning}}
function call(n,a={}){
 check(Object.hasOwn(specs,n),'Unknown tool')
 const keys=specs[n][1].split(' ').filter(Boolean)
 check(Object.keys(a).every(k=>keys.includes(k)||keys.includes(k+'?')),'Unknown parameter')
 for(const k of keys){if(k.endsWith('?')&&a[k.slice(0,-1)]===undefined)continue
 const v=a[k.replace('?','')];check(typeof v==='string'&&v.trim()&&v.length<24000&&!v.includes('\0'),'Invalid '+k)}
 if(a.folder)folder(a.folder)
 if(n==='read_chat'){
  const rows=[...jobs.values()].filter(j=>j.conversation===a.conversation&&visible(j))
  check(rows.length,'No matching conversation in this process')
  check(['last','all'].includes(a.mode||'last')&&/^\d+$/.test(a.cursor||'0'),'Invalid mode or cursor')
  const messages=(a.mode==='all'?rows:rows.slice(-1)).map(j=>({id:j.id,reply:view(j).reply}))
  const start=Number(a.cursor||0)
  return {messages:messages.slice(start,start+5),nextCursor:start+5<messages.length?String(start+5):null}
 }
 if(Object.hasOwn(review.specs,n))return vault.call(n,a)
 if(Object.hasOwn(tracker.specs,n))return tracker.handle(n,a,db,folder,jobs)
 if(Object.hasOwn(control.specs,n))return control.handle(n,a,db)
 if(Object.hasOwn(ext.specs,n))return ext.handle(n,a,db,folder)
 switch(n){
 case 'get_status':return {version:run(['--version']),desktopInstalled:fs.existsSync(gui),jobs:[...jobs.values()].map(j=>({id:j.id,status:j.status}))}
 case 'open_app':{fs.accessSync(gui);const c=cp.spawn(gui,[],{detached:true,stdio:'ignore'});c.on('error',()=>{});check(c.pid,'Launch failed');c.unref();return {requested:true,pid:c.pid}}
 case 'list_chats':return db().list('job').filter(x=>x.conversation).map(({conversation,folder,status})=>({conversation,folder,status}))
 case 'list_projects':return fs.existsSync(root)?fs.readdirSync(folder(root),{withFileTypes:true}).filter(x=>x.isDirectory()&&!x.isSymbolicLink()).map(x=>p.join(root,x.name)):[]
 case 'create_project':{
 check(/^[\p{L}\p{M}\p{N}_ -]{1,90}$/u.test(a.name)&&a.name.trim()===a.name&&!/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(a.name),'Invalid project name')
 ensure(root);const d=p.join(folder(root),a.name);fs.mkdirSync(d);return folder(d)}
 case 'open_folder':return {folder:folder(a.folder),desktopSelectionRequired:true}
 case 'new_chat':case 'send_prompt':case 'resume_chat':{
 const d=folder(a.folder),args=['--output-format','stream-json','--disable-slash-commands','--print-timeout','30m']
 const key=a.requestId&&tracker.hash(a.requestId)
 const signature=tracker.hash(JSON.stringify([n,d,a.prompt,a.model,a.project,a.conversation]))
 if(key){const prev=db().get('request',key);if(prev){check(prev.signature===signature,'Request ID conflicts with prior task');return {id:prev.id,duplicate:true}}}
 const requestedModel=a.model||db().get('preferences','model')||null
 if(requestedModel)args.push('--model='+control.validate(requestedModel,control.catalog()))
 if(n==='new_chat')args.push('--new-project')

 if(a.conversation){check(/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(a.conversation),'Invalid conversation ID');args.push('--conversation='+a.conversation)}
 check(![...jobs.values()].some(j=>j.folder.toLowerCase()===d.toLowerCase()&&['running','stopping'].includes(j.status)),'Project busy')
 if(a.conversation){
  const known=db().list('job').find(x=>x.conversation===a.conversation)
  check(known?.folder===d,'Cannot verify conversation folder')
 }
 const id=randomUUID()
 if(a.backup!==undefined)check(['yes','no'].includes(a.backup),'Use yes or no')
 const backup=a.backup==='yes'?vault.create(d,id):undefined
 db().save('baseline',id,{dir:d,base:ext.snapshot(d)})
 if(key)db().claim(key,{signature,id})
 const c=cp.spawn(exe,[...args,'--print='+a.prompt],{cwd:d,windowsHide:true,stdio:['ignore','pipe','pipe']})
 const j={id,backup,started:Date.now(),count:0,requestedModel,folder:d,status:'running',conversation:a.conversation,events:[],reply:'',c};jobs.set(j.id,j);persist(j)
 let err=''
 c.stderr.on('data',b=>{err=(err+b).slice(-3000);if(/approval required|permission required|waiting for approval/i.test(err)){j.approvalSignal='possible request on stderr';persist(j)}})
 rl.createInterface({input:c.stdout}).on('line',line=>{
 try{const raw=JSON.parse(line),e=raw.event==='result'&&typeof raw.result==='object'?{...raw.result,type:'result',result:raw.result.response,is_error:raw.result.status==='ERROR'}:{...raw,type:raw.type||raw.event}
 if(typeof (e.model||e.model_name)==='string')j.reportedModel=redactText(e.model||e.model_name).slice(0,140)
 j.conversation=e.conversation_id||e.session_id||j.conversation
 const content=e.message?.content??e.content
 const s=e.result??e.response??e.text??e.delta?.text??(Array.isArray(content)?content.map(x=>x.text||x.name||'').join(''):content)
 if(typeof s==='string'&&s){if(e.type==='result'||e.type==='assistant')j.reply=s;else if(e.delta?.text)j.reply+=s}
 if(e.is_error||e.type==='error')j.error=String(e.error?.message||e.error||s||'Agent error').slice(-500)
 if(/permission_request|approval_required|waiting_for_approval/i.test(e.type))j.approvalSignal='requested'
 if(/permission_response|approval_granted|approval_denied/i.test(e.type))j.approvalSignal='answered'
 j.events.push([e.type,redactText(String(s||'')).slice(-500)])
 }catch{j.events.push(['output',redactText(line).slice(-500)])}
 j.count++;j.lastActivity=Date.now();j.events=j.events.slice(-12);if(!j.lastSave||Date.now()-j.lastSave>1000){persist(j);j.lastSave=Date.now()}
 })
 c.on('error',e=>j.error=e.message)
 c.on('close',code=>{j.finished=Date.now();j.status=j.cancel?'stopped':code||j.error?'failed':j.reply?'complete':'ended-check-output';if(code&&!j.error&&!j.cancel)j.error=/access is denied/i.test(err)?'Access denied':'CLI exit '+code})
 c.on('close',()=>persist(j))
 return view(j)}
 default:{const j=jobs.get(a.id)
 if(!j&&n!=='stop_task'){const saved=db().get('job',a.id);if(saved)return {lastRecorded:saved,live:false,notice:'Historical metadata only.'}}
 check(j&&visible(j),'Unknown job in this server session')
 if(n==='stop_task'&&j.status==='running'){j.cancel=j.c.kill();if(j.cancel)j.status='stopping'}
 return {...view(j),files:n==='get_results'?fs.readdirSync(j.folder).slice(0,100):undefined}}
 }}
const tools=Object.entries(specs).map(([name,[description,fields]])=>{
 const keys=fields.split(' ').filter(Boolean)
 return {name,description,inputSchema:{type:'object',properties:Object.fromEntries(keys.map(k=>[k.replace('?',''),{type:'string'}])),required:keys.filter(k=>!k.endsWith('?')),additionalProperties:false}}})
function serve(){
 rl.createInterface({input:process.stdin}).on('line',async line=>{
 let m;try{m=JSON.parse(line)}catch{return}
 if(m.id===undefined)return
 const send=o=>console.log(JSON.stringify({jsonrpc:'2.0',id:m.id,...o}))
 try{
 if(m.method==='initialize')return send({result:{protocolVersion:m.params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:'antighravity-local-mvp',version:'1.0.0'}}})
 if(m.method==='tools/list')return send({result:{tools}})
 if(m.method==='ping')return send({result:{}})
 if(m.method!=='tools/call')return send({error:{code:-32601,message:'Unknown method'}})
 const result=m.params.name==='task_delta'?await tracker.wait(call,m.params.arguments||{}):call(m.params.name,m.params.arguments)
 send({result:{content:[{type:'text',text:JSON.stringify(result)}]}})
 }catch(e){send({result:{isError:true,content:[{type:'text',text:e.message}]}})}
 }).on('close',()=>{for(const j of jobs.values())if(j.status==='running'){j.cancel=true;j.c.kill()}})
}
if(require.main===module)serve()
module.exports={call,overview:()=>require('./panel.cjs').summary(db,jobs,control)}
