import {layout} from "../src/river/set.js"
import {cameraAt,stages,sites,notes,sections,lengthSec} from "../src/river/path.js"
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {bake} from '../src/sets/batch.js'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const dest=path.resolve(process.env.STAGES||'build/geometry')
fs.mkdirSync(dest,{recursive:true})
let args=process.argv.slice(2)
let fns={inaugural:'ceremony',welcome:'memory',graduates:'memory',workshop:'lab',expo:'lab',defense:'ceremony',visit83:'memory'}
for(const key of args.length?args:Object.keys(fns)){
 const m=await import('../src/sets/'+fns[key]+'.js')
 const g=layout(key),shots=m[key+'Shots'];if(!shots)throw Error(key+' missing shots')
 const {people,out}=bake(g)
 const fd=fs.openSync(path.join(dest,key+'.bin'),'w'),parts=[]
 for(const {meta,xyz,rgb,nor,idx}of out){
  if([xyz,rgb,nor].some(a=>a.some(x=>!Number.isFinite(x))))throw Error('invalid geometry '+meta.part)
  for(const data of [xyz,rgb,nor,idx])fs.writeSync(fd,Buffer.from(data.buffer))
  parts.push({...meta,v:xyz.length/3,n:idx.length/3})
 }
 fs.closeSync(fd)
 fs.writeFileSync(path.join(dest,key+'.json'),JSON.stringify({key,shots,people,parts},null,1))
 console.log(key,people,parts.length,parts.reduce((s,p)=>s+p.n,0))
}
const fps=24,frames=Array.from({length:fps*lengthSec},(_,i)=>cameraAt(i/fps))
fs.writeFileSync(path.join(dest,'route.json'),JSON.stringify({fps,sites,stages,frames,notes,sections}))
