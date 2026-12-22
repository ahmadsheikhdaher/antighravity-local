'use strict'
const fs=require('node:fs'),p=require('node:path'),os=require('node:os')
const profile=os.homedir(),home=p.join(profile,'AppData','Local','AntighravityPublicV1'),root=p.join(home,'projects')
function real(f){
 if(typeof f!=='string'||!/^[a-z]:[\\/]/i.test(f)||f.slice(2).includes(':')||f.split(/[\\/]/).some(x=>/[ .]$/.test(x)))throw Error('Absolute local path required')
 const d=p.resolve(f)
 if(d===p.parse(d).root||!fs.statSync(d).isDirectory())throw Error('Expected directory below drive root')
 for(let x=d;x!==p.dirname(x);x=p.dirname(x))if(fs.lstatSync(x).isSymbolicLink())throw Error('Links and junctions are not allowed')
 const actual=fs.realpathSync.native(d)
 if(actual.toLowerCase()!==d.toLowerCase())throw Error('Use canonical path')
 return actual
}
function inside(d,r){return d===r||d.startsWith(r+p.sep)}
function ensure(d){
 if(!fs.existsSync(d)){
  if(p.dirname(d)!==p.parse(d).root)ensure(p.dirname(d))
  fs.mkdirSync(d)
 }
 return real(d)
}
function allowedRoot(f){
 const d=real(f)
 if(inside(home,d)||inside(d,home)||inside(__dirname,d)||inside(d,__dirname))throw Error('Use a dedicated project directory')
 return d
}
function roots(){
 const cfg=p.join(home,'roots.json')
 if(!fs.existsSync(cfg))return []
 if(!fs.lstatSync(cfg).isFile())throw Error('Invalid root configuration')
 const list=JSON.parse(fs.readFileSync(cfg,'utf8').replace(/^\uFEFF/,''))
 if(!Array.isArray(list))throw Error('Expected a JSON array')
 return list.map(allowedRoot)
}
const extra=roots()
function folder(f){
 const d=real(f)
 if(!(fs.existsSync(root)&&inside(d,real(root)))&&!extra.some(x=>inside(d,real(x))))throw Error('Outside allowed project roots')
 return d
}
function visible(item){
 if(!item)return false
 try{if(item.folder||item.dir)folder(item.folder||item.dir);return true}catch{return false}
}
module.exports={home,root,folder,real,ensure,visible}
