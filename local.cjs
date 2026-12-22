'use strict'
const fs=require('node:fs'),p=require('node:path'),{DatabaseSync}=require('node:sqlite'),{createHash}=require('node:crypto')
const {visible}=require('./scope.cjs')
function snapshot(dir){
 const files=new Map(),skipped=[]
 let count=0,bytes=0
 function walk(d){
  if(count>=10000)return
  let entries
  try{entries=fs.readdirSync(d,{withFileTypes:true})}catch{skipped.push(p.relative(dir,d)||'.');return}
  for(const e of entries){
   if(++count>10000){skipped.push('entry limit');break}
   const f=p.join(d,e.name),key=p.relative(dir,f)
   if(require('./redactor.cjs').isSensitiveFile(f)){skipped.push('[sensitive]');continue}
   if(e.isSymbolicLink()||['.git','node_modules','.venv','__pycache__'].includes(e.name)){skipped.push(key);continue}
   if(e.isDirectory()){walk(f);continue}
   if(!e.isFile())continue
   try{
    const s=fs.lstatSync(f)
    if(!s.isFile())throw Error()
    const hash=s.size<=4194304&&bytes+s.size<=33554432
    if(hash)bytes+=s.size
    files.set(key,hash?createHash('sha256').update(fs.readFileSync(f)).digest('hex'):'stat:'+s.size+':'+s.mtimeMs)
   }catch{skipped.push(key)}
  }
 }
 walk(dir)
 return {files:[...files],skipped:skipped.slice(0,50),skippedCount:skipped.length,metadataOnly:[...files.values()].filter(v=>v.startsWith('stat:')).length}
}
function diff(a,b){
 const before=new Map(a.files),after=new Map(b.files)
 return {added:[...after.keys()].filter(k=>!before.has(k)),modified:[...after.keys()].filter(k=>before.has(k)&&before.get(k)!==after.get(k)),missing:[...before.keys()].filter(k=>!after.has(k)),partial:!!(a.skippedCount||b.skippedCount),metadataOnly:a.metadataOnly+b.metadataOnly,excluded:b.skipped}
}
function store(home){
 fs.mkdirSync(home,{recursive:true})
 const db=new DatabaseSync(p.join(home,'local.db'))
 db.exec('PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS records(kind TEXT,id TEXT,data TEXT,PRIMARY KEY(kind,id))')
 const save=(k,id,v)=>db.prepare('INSERT OR REPLACE INTO records VALUES(?,?,?)').run(k,id,JSON.stringify(v))
 const get=(k,id)=>JSON.parse(db.prepare('SELECT data FROM records WHERE kind=? AND id=?').get(k,id)?.data||'null')
 const list=k=>db.prepare('SELECT data FROM records WHERE kind=? ORDER BY rowid DESC LIMIT 100').all(k).map(x=>JSON.parse(x.data))
 const claim=(key,v)=>db.prepare('INSERT INTO records VALUES(?,?,?)').run('request',key,JSON.stringify(v))
 return {save,get:(k,id)=>{const x=get(k,id);return visible(x)?x:null},list:k=>list(k).filter(visible),claim,close:()=>db.close()}
}
const specs={
 discover_projects:['Search public bridge aliases and recent job folders only.','query?'],
 read_chat:['Read captured replies for a UUID in this server process. Use last or all and nextCursor.','conversation mode? cursor?'],
 remember_project:['Save user-approved local alias, folder and short note. No secrets.','alias folder note?'],
 project_memory:['Read saved aliases and notes.','alias?'],
 create_folder:['Create one new folder beneath an existing confirmed parent.','parent name'],
 task_history:['List saved bridge task metadata, no prompts.',''],
 snapshot_project:['Save local file fingerprints for later comparison.','folder'],
 compare_files:['Compare folder to snapshot or bridge job baseline by id.','id'],
 chat_status:['Read stored state only. No proof of live completion.','conversation']
}
function safeName(name){
 if(!/^[\p{L}\p{M}\p{N}_ -]{1,90}$/u.test(name)||name.trim()!==name||/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(name))throw Error('Invalid name')
 return name
}
function handle(n,a,db,folder){
 switch(n){
 case 'discover_projects':return [...db().list('project'),...db().list('job')].filter(x=>JSON.stringify(x).toLowerCase().includes((a.query||'').toLowerCase()))
 case 'chat_status':{const found=db().list('job').find(x=>x.conversation===a.conversation);if(!found)throw Error('Unknown public conversation');return found}
 case 'create_folder':{const dir=p.join(folder(a.parent),safeName(a.name));fs.mkdirSync(dir);return folder(dir)}
 case 'remember_project':{
  const alias=safeName(a.alias).toLowerCase(),dir=folder(a.folder),old=db().get('project',alias)
  if(old&&old.folder!==dir)throw Error('Alias belongs to another folder')
  if(a.note&&(/sk-[\w-]{12,}|Bearer\s+/i.test(a.note)||a.note.length>2000))throw Error('Use a short non-secret note')
  const item={alias,folder:dir,note:a.note??old?.note,updated:new Date().toISOString()}
  db().save('project',alias,item);return item}
 case 'project_memory':return a.alias?db().get('project',a.alias.toLowerCase()):db().list('project')
 case 'task_history':return db().list('job')
 case 'snapshot_project':{
  const dir=folder(a.folder),id=require('node:crypto').randomUUID(),base=snapshot(dir)
  db().save('baseline',id,{dir,base});return {id,dir,files:base.files.length,excluded:base.skipped,metadataOnly:base.metadataOnly}}
 case 'compare_files':{
  const item=db().get('baseline',a.id)
  if(!item)throw Error('No baseline for this ID')
  return {folder:item.dir,...diff(item.base,snapshot(folder(item.dir)))}}
 }
}
module.exports={store,snapshot,diff,specs,handle}
