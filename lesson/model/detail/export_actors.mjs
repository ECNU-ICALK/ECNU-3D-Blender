// SPDX-License-Identifier: MIT
// Usage: node export_actors.mjs ../lesson actors.bin.gz
// Extract native geometry from the two live stage functions, at the same clock
// positions as the film. No screenshots, campus meshes or recordings are read.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const here=path.dirname(fileURLToPath(import.meta.url))
const root=path.resolve(process.argv[2]||path.join(here,'../lesson'))
const file=path.resolve(process.argv[3]||path.join(here,'actors.bin.gz'))
const load=name=>import(pathToFileURL(path.resolve(root,'src/river/'+name+'.js')).href)
const {createHand}=await load('hand'),{createDance}=await load('dance')
const times=[77.65,31.70],names=['新生','迎新志愿者','拉杆箱','领舞甲','领舞乙']
let label=''
// In Node we need the name tag text only. It is redrawn as editable strokes
// in Blender. These properties are read exclusively by the badge generator.
globalThis.innerWidth=1920
globalThis.innerHeight=1080
globalThis.document={createElement(tag){
 assert.equal(tag,'canvas')
 return {getContext(){return {fillRect(){},fillText(s){label=s}}}}
}}
function capture(make,time){
 let scene
 const render=make({low:false,time(){},draw(p){scene=p.venue.scene}})
 render(time);scene.updateMatrixWorld(true)
 return scene
}
const welcome=capture(createHand,times[0]-70)
const dance=capture(createDance,times[1]-28)
const group=welcome.children.find(o=>o.name==='同学，这边！')
const slots=[...group.children,...dance.children.filter(o=>o.userData.figure).slice(0,2)]
assert.equal(slots.length,5)
assert.equal(label,'迎新志愿者')
const chunks=[],parts=[],actors=[]
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
const srgb=x=>Math.round(clamp(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055,0,1)*255)
const push=a=>chunks.push(Buffer.from(a.buffer,a.byteOffset,a.byteLength))
let triangles=0,vertices=0,badge
for(const [id,node] of slots.entries()){
 const parent=node.matrixWorld.clone()
 actors.push({name:names[id],matrix:parent.toArray(),time:times[id>=3?1:0]})
 const inv=parent.clone().invert()
 let count=0
 node.traverse(o=>{
  if(!o.isMesh||!o.material.isMeshStandardMaterial)return
  const g=o.geometry,m=o.material
  const {position:p,color:c,normal:n}=g.attributes
  const matrix=inv.clone().multiply(o.matrixWorld).toArray()
  if(m.map){badge={text:label,id,matrix};return}
  const code=m.name||'',size=p.count
  const part={id,matrix,code,size,rough:m.roughness,metal:m.metalness,base:[],scale:[],ordinal:++count}
  const color=m.vertexColors&&c
  const norm=new Int8Array(size*3),rgb=new Uint8Array(size*3),xyz=new Uint16Array(size*3)
  let maxError=0
  for(let k=0;k<3;k++){
   let low=Infinity,high=-Infinity
   for(let i=0;i<size;i++){
    const val=p.array[3*i+k]
    assert(Number.isFinite(val))
    low=Math.min(low,val);high=Math.max(high,val)
   }
   const range=high-low,scale=range>0?range/65535:0
   part.base.push(low);part.scale.push(scale)
   let last=0
   for(let i=0;i<size;i++){
    const h=3*i+k,real=p.array[h]
    const a=scale?Math.round((real-low)/scale):0
    maxError=Math.max(maxError,Math.abs(low+a*scale-real))
    xyz[k*size+i]=a-last;last=a
    norm[k*size+i]=Math.round(clamp(n.array[h],-1,1)*127)
    const base=[m.color.r,m.color.g,m.color.b][k]
    rgb[k*size+i]=srgb(base*(color?c.array[h]:1))
   }
  }
  assert(maxError<.000015)
  part.error=maxError
  const nf=g.index?g.index.count:p.count
  assert(nf%3===0&&size<65536)
  const idx=new Uint16Array(nf)
  let last=0
  for(let i=0;i<nf;i++){
   const x=g.index?g.index.array[i]:i
   assert(x>=0&&x<size)
   idx[i]=x-last;last=x
  }
  part.nf=nf
  push(xyz);push(norm);push(rgb);push(idx)
  vertices+=size;triangles+=nf/3
  parts.push(part)
 })
}
assert.equal(badge.id,1)
const payload=Buffer.concat(chunks)
const header=Buffer.from(JSON.stringify({version:1,actors,badge,parts,vertices,triangles,
 sha256:createHash('sha256').update(payload).digest('hex')}))
const head=Buffer.alloc(8);head.write('ECNU');head.writeUInt32LE(header.length,4)
const archive=gzipSync(Buffer.concat([head,header,payload]),{level:9})
fs.writeFileSync(file,archive)
console.log({file,parts:parts.length,vertices,triangles,bytes:archive.length,
 maxLocalErrorMM:1000*Math.max(...parts.map(p=>p.error))})
