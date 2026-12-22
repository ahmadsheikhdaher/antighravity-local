'use strict'
const {randomUUID,createHash}=require('node:crypto')
const {redactText}=require('./redactor.cjs')
const specs={
 task_delta:['Compact changes only; pass previous cursor and optional wait seconds 0-25.','id cursor? wait?'],
 task_board:['Latest 10 jobs and open plans, optional folder filter.','folder?'],
 plan_task:['Store a non-secret task label, priority 1-5. Never executes automatically.','folder label priority?'],
 finish_plan:['Mark one plan done or cancelled; does not stop live jobs.','id state'],
 checkpoint:['Save a compact project summary and next action, optional chat UUID.','folder summary next conversation?'],
 recall:['Latest saved checkpoint, recent jobs and queue for one folder.','folder']
}
function short(s,n=240){return redactText(String(s||'')).replace(/\s+/g,' ').trim().slice(0,n)}
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,24)
function delta(j,cursor){
 const stale=j.status==='running'&&Date.now()-(j.lastActivity||j.started)>120000
 const state={status:j.status,events:j.count||0,last:short(j.events.at(-1)?.[0],60),approval:j.approvalSignal,error:j.error?short(j.error):undefined,quietOver2min:stale||undefined,conversation:j.conversation,model:j.reportedModel}
 const mark=hash(JSON.stringify([j.id,state]))
 if(cursor===mark)return {unchanged:true,cursor:mark}
 return {...state,cursor:mark,elapsedSeconds:Math.round(((j.finished||Date.now())-j.started)/1000),preview:short(j.reply||j.events.at(-1)?.[1])}
}
function handle(n,a,db,folder,jobs){
 const d=a.folder?folder(a.folder):null
 const key=d?.toLowerCase(),match=x=>!key||x.folder.toLowerCase()===key
 if(n==='task_delta'){
  const j=jobs.get(a.id)
  if(j)return delta(j,a.cursor)
  const old=db().get('job',a.id)
  if(!old)throw Error('Unknown job')
  return {live:false,recorded:old}
 }
 if(n==='checkpoint'){
  if(a.conversation&&!/^[a-f0-9-]{36}$/i.test(a.conversation))throw Error('Expected UUID')
  const item={folder:d,summary:short(a.summary,600),next:short(a.next,300),conversation:a.conversation,updated:new Date().toISOString()}
  db().save('checkpoint',key,item);return item
 }
 if(n==='plan_task'){
  const priority=Number(a.priority??3),label=short(a.label,160)
  if(!Number.isInteger(priority)||priority<1||priority>5||!label)throw Error('Expected priority 1-5 and label')
  const id=hash(key+'\n'+label),item={id,folder:d,label,priority,state:'planned',created:Date.now()}
  db().save('plan',id,item);return item
 }
 if(n==='finish_plan'){
  const item=db().get('plan',a.id)
  if(!item||!['done','cancelled'].includes(a.state))throw Error('Invalid plan or state')
  item.state=a.state;db().save('plan',item.id,item);return item
 }
 const records=db().list('job').filter(match).slice(0,10).map(x=>({id:x.id,folder:d?undefined:x.folder,status:jobs.get(x.id)?.status||x.status,live:jobs.has(x.id),updated:x.updated}))
 const plans=db().list('plan').filter(x=>match(x)&&x.state==='planned').sort((a,b)=>a.priority-b.priority||a.created-b.created).slice(0,10)
 return {checkpoint:key?db().get('checkpoint',key):undefined,records,plans}
}
async function wait(call,a){
 const seconds=Number(a.wait??0)
 if(!Number.isInteger(seconds)||seconds<0||seconds>25)throw Error('wait must be 0-25 seconds')
 const until=Date.now()+1000*seconds
 let result=call('task_delta',a)
 while(result.unchanged&&Date.now()<until){
  await new Promise(r=>setTimeout(r,400))
  result=call('task_delta',a)
 }
 return result
}
module.exports={specs,handle,wait,hash}
