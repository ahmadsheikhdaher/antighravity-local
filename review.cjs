'use strict'
const fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto')
const {redactText,isSensitiveFile}=require('./redactor.cjs')
const specs={
 backup_project:['Make a filtered local copy before editing. Up to 100 MiB.','folder'],
 list_backups:['Recent backup IDs and coverage, optionally by folder.','folder?'],
 verify_backup:['Verify the file contents against saved SHA-256 fingerprints.','id'],
 restore_copy:['Recover to a new sibling directory, never overwrite existing data.','id'],
 review_changes:['Check changes against backup or protected job ID without executing project code.','id'],
 review_excerpt:['Read a small redacted before/after excerpt for one changed text file.','id file line?'],
 record_review:['Save the independent reviewer verdict for this exact version.','id verdict summary fingerprint']
}
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
const skip=new Set(['.git','.svn','.venv','node_modules','__pycache__','.ssh','.aws','.gnupg','.codex','.gemini','state-v2','backups-v23','.npmrc','.netrc','.pypirc','credentials','secrets','cookies'])
function check(x,m){if(!x)throw Error(m)}
function scan(dir,save){
 const files=[],limit=100*1024*1024
 let excluded=0,total=0,count=0
 function walk(parent){
  for(const entry of fs.readdirSync(parent,{withFileTypes:true})){
   check(++count<=20000,'Over 20000 entries. Select a smaller project.')
   const f=p.join(parent,entry.name),rel=p.relative(dir,f)
   if(skip.has(entry.name.toLowerCase())||isSensitiveFile(f)||entry.isSymbolicLink()||/^(?:token|secrets?|auth|cookies?|credentials?)[.-]/i.test(entry.name)){excluded++;continue}
   const st=fs.lstatSync(f)
   if(st.isSymbolicLink()||fs.realpathSync.native(f).toLowerCase()!==f.toLowerCase()){excluded++;continue}
   if(st.isDirectory()){walk(f);continue}
   if(!st.isFile()||st.nlink>1){excluded++;continue}
   check(st.size+total<=limit,'Backup exceeds 100 MiB. Select a smaller folder.')
   const b=fs.readFileSync(f),sha=hash(b)
   check(b.length===st.size,'File changed during scan')
   if(save)save(b,sha)
   total+=b.length;files.push({rel,sha,size:b.length})
  }
 }
 walk(dir)
 files.sort((a,b)=>a.rel<b.rel?-1:a.rel>b.rel?1:0)
 return {files,excluded,total,fingerprint:hash(JSON.stringify(files))}
}
function service(home,db,folder){
 const root=p.join(home,'backups-v23')
 function create(dir,id=crypto.randomUUID()){
  check(![root,home].some(x=>x.toLowerCase()===dir.toLowerCase()||x.toLowerCase().startsWith(dir.toLowerCase()+p.sep)),'Choose a project outside the bridge state')
  require('./scope.cjs').ensure(root)
  const dest=p.join(root,id);fs.mkdirSync(dest)
  const written=new Set()
  const data=scan(dir,(b,sha)=>{
   if(!written.has(sha)){fs.writeFileSync(p.join(dest,sha),b,{flag:'wx'});written.add(sha)}
  })
  const meta={id,folder:dir,created:new Date().toISOString(),files:data.files.length,excluded:data.excluded,bytes:data.total}
  db().save('manifest',id,data);db().save('backup',id,meta)
  return meta
 }
 function load(id){
  check(/^[a-f0-9-]{36}$/.test(id),'Invalid backup ID')
  const meta=db().get('backup',id),data=db().get('manifest',id)
  check(meta&&data&&data.files.length===meta.files&&hash(JSON.stringify(data.files))===data.fingerprint,'Missing or damaged manifest')
  const base=require('./scope.cjs').real(p.join(root,id))
  function bytes(f){
   check(/^[a-f0-9]{64}$/.test(f.sha),'Invalid fingerprint')
   const loc=p.join(base,f.sha)
   check(fs.lstatSync(loc).isFile(),'Missing backup file')
   const b=fs.readFileSync(loc);check(hash(b)===f.sha,'Backup verification failed');return b
  }
  return {meta,data,bytes}
 }
 function call(n,a){
  if(n==='backup_project')return create(folder(a.folder))
  if(n==='list_backups')return db().list('backup').filter(x=>!a.folder||x.folder.toLowerCase()===a.folder.toLowerCase()).slice(0,12)
  const {meta,data,bytes}=load(a.id)
  if(n==='restore_copy'||n==='verify_backup'){
   for(const f of data.files)bytes(f)
   if(n==='verify_backup')return {...meta,verified:true}
   const out=p.join(folder(p.dirname(meta.folder)),'Recovered-'+crypto.randomUUID())
   fs.mkdirSync(out)
   for(const f of data.files){
    const target=p.resolve(out,f.rel)
    check(target.startsWith(out+p.sep)&&!f.rel.includes(':')&&!f.rel.split(/[\\/]/).includes('..'),'Unsafe recovery path')
    fs.mkdirSync(p.dirname(target),{recursive:true});folder(p.dirname(target))
    fs.writeFileSync(target,bytes(f),{flag:'wx'})
   }
   check(scan(out).fingerprint===data.fingerprint,'Recovered copy differs')
   return {out,restored:meta.files,excluded:meta.excluded}
  }
  const dir=folder(meta.folder),now=scan(dir)
  const old=new Map(data.files.map(x=>[x.rel,x])),fresh=new Map(now.files.map(x=>[x.rel,x]))
  const changes=[],findings=[]
  function current(f){
   const b=fs.readFileSync(p.join(dir,f.rel));check(hash(b)===f.sha,'Changed during review');return b
  }
  for(const f of now.files){
   const prior=old.get(f.rel)
   if(prior?.sha===f.sha)continue
   changes.push({file:f.rel,type:prior?'modified':'added'})
   if(!f.size)findings.push([f.rel,'empty file'])
   if(f.size>2097152){findings.push([f.rel,'large file not inspected']);continue}
   const b=current(f)
   if(b.includes(0)){findings.push([f.rel,'binary not inspected']);continue}
   const t=b.toString()
   if(/^<<<<<<< |^>>>>>>> /m.test(t))findings.push([f.rel,'merge conflict marker'])
   if(redactText(t)!==t)findings.push([f.rel,'possible credential'])
   if(/\.json$/i.test(f.rel))try{JSON.parse(t.replace(/^\uFEFF/,''))}catch{findings.push([f.rel,'invalid JSON'])}
  }
  for(const f of data.files)if(!fresh.has(f.rel))changes.push({file:f.rel,type:'missing'})
  if(n==='review_excerpt'){
   const line=Number(a.line||1)
   check(Number.isSafeInteger(line)&&line>0&&changes.some(x=>x.file===a.file),'Choose exact changed path and positive line')
   function excerpt(f,reader){
    if(!f)return null
    check(f.size<=2097152,'File too large')
    const b=reader(f);check(!b.includes(0),'Binary file')
    const t=b.toString()
    check(redactText(t)===t,'Potential credentials; excerpt withheld')
    return t.split(/\r?\n/).slice(line-1,line+18).join('\n').slice(0,1300)
   }
   return {line,before:excerpt(old.get(a.file),bytes),after:excerpt(fresh.get(a.file),current)}
  }
  const prior=db().get('review',a.id)
  const fingerprint=now.fingerprint
  if(n==='record_review'){
   check(['pass','revise','blocked'].includes(a.verdict),'Use pass, revise or blocked')
   check(a.fingerprint===fingerprint,'Review the current changes first')
   const note={verdict:a.verdict,summary:redactText(a.summary).slice(0,600),fingerprint,at:new Date().toISOString()}
   db().save('review',a.id,note);return note
  }
  return {fingerprint,total:changes.length,changes:changes.slice(0,40),findingCount:findings.length,findings:findings.slice(0,20),excluded:[data.excluded,now.excluded],review:prior?.fingerprint===fingerprint?prior:prior?'stale':null}
 }
 return {call,create}
}
module.exports={service,specs}
