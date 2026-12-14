// Sample the same deformations used by the real-time film, in set space.
// Store per-part deltas in metres. Distant listeners remain still.
import {layout} from '../src/river/set.js'
import {stages} from '../src/river/path.js'
import {bindMotion} from '../src/sets/lifeMotion.js'
import * as T from 'three'
import fs from 'node:fs'
import path from 'node:path'
const base=path.resolve(process.env.STAGES||'build/geometry')
const dst=path.join(base,'motion')
fs.mkdirSync(dst,{recursive:true})
for(const [id,start,end] of stages){
 const root=layout(id),cast=new T.Group(),people=[]
 root.updateMatrixWorld(true)
 root.traverse(o=>{if(o.userData.figure)people.push(o)})
 let j=0
 for(const o of people){
  if(id==='inaugural'&&o.name==='听众'&&++j%5!==1)continue
  cast.attach(o);o.userData.extra=true
 }
 const meta=JSON.parse(fs.readFileSync(path.join(base,id+'.json'))),chunks=[]
 const motion=bindMotion(cast,id)
 cast.updateMatrixWorld(true)
 let size=0
 for(const o of cast.children){
  const key='人物 '+String(people.indexOf(o)+1).padStart(2,'0')+' · '+o.name
  const parts=new Map()
  o.traverse(m=>{
   if(!m.isMesh)return
   let a=m.material
   const idx=meta.parts.findIndex(v=>v.part===key&&v.r===Math.round(a.roughness*10)/10&&v.m===a.metalness)
   if(idx<0)throw Error(key+' material')
   if(!parts.has(idx))parts.set(idx,[])
   parts.get(idx).push(m)
  })
  for(const [idx,meshes] of parts){
   let n=0,initial=[],mats=[]
   for(const m of meshes){n+=m.geometry.attributes.position.count;initial.push(m.geometry.attributes.position.array.slice());mats.push(m.matrixWorld.elements.slice())}
   if(meta.parts[idx].v!==n)throw Error(key+' vertex order')
   chunks.push({idx,key,n,meshes,initial,mats,offset:size})
   size+=n*3
  }
 }
 const stride=['inaugural','graduates'].includes(id)?3:2
 let frames=[]
 const row=new Float32Array(size)
 const f=fs.openSync(path.join(dst,id+'.delta'),'w')
 for(let fr=Math.round(start*24);fr<=Math.ceil(end*24)+stride;fr+=stride){
  motion(fr/24-start);frames.push(fr+1)
  for(const {initial,mats,meshes,offset} of chunks){
   let q=offset
   for(let h=0;h<meshes.length;h++){
    const src=meshes[h].geometry.attributes.position.array,prev=initial[h],m=mats[h]
    for(let k=0;k<src.length;k+=3){
     const x=src[k]-prev[k],y=src[k+1]-prev[k+1],z=src[k+2]-prev[k+2]
     row[q++]=x*m[0]+y*m[4]+z*m[8]
     row[q++]=x*m[1]+y*m[5]+z*m[9]
     row[q++]=x*m[2]+y*m[6]+z*m[10]
    }
   }
  }
  fs.writeSync(f,Buffer.from(row.buffer))
 }
 fs.closeSync(f)
 fs.writeFileSync(path.join(dst,id+'.json'),JSON.stringify({size,frames,people:motion.count,chunks:chunks.map(({n,key,idx,offset})=>({n,key,idx,offset}))}))
 console.log(id,motion.count,frames.length,size)
}
