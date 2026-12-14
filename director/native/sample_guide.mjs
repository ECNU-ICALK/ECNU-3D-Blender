/**
 * Sample the cast used in the film. Geometry is in local metres, +Z up.
 * The root's local pose is kept separately from the global walking path.
 * Usage: node sample_guide.mjs frames.json path/to/guide.js temp-directory
 */
import * as fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'

const [route,moduleName,build]=process.argv.slice(2)
if(!build) throw Error('Expected frames.json, guide.js and an intermediate directory')
const source=path.dirname(path.resolve(moduleName))
if(route==='-'){
  const {frameAt}=await import(pathToFileURL(path.join(source,'track.js')))
  fs.mkdirSync(build,{recursive:true})
  fs.writeFileSync(path.join(build,'frames.json'),JSON.stringify(Array.from({length:2304},(_,i)=>frameAt(i/24))))
}
const frames=JSON.parse(fs.readFileSync(route==='-'?path.join(build,'frames.json'):route,'utf8'))
const {makeGuide}=await import(pathToFileURL(path.resolve(moduleName)))
if(frames.length!==2304) throw Error('Expected 96 s at 24 fps')
const shots=new Map()
for(const [i,f] of frames.entries()){
  const h=f.hero
  if(!h?.visible) continue
  const look=h.look??f.year
  if(!shots.has(look)) shots.set(look,[])
  shots.get(look).push(i+1)
}
fs.mkdirSync(build,{recursive:true})
const file=n=>path.join(build,n), table=[]
const lines=path.join(source,'bellLines.json')
if(fs.existsSync(lines))fs.copyFileSync(lines,file('bellLines.json'))
// No raster image is created. The web-only contact shadow canvas has no
// role in Cycles, which derives the shadows from the actual actors.
globalThis.document={createElement:()=>({getContext:()=>({
  createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
})})}
const {ensemble}=await import(pathToFileURL(path.join(source,'procession.js')))
let background
const scene=ensemble({add(){}},o=>{background??=o},false)
function updateExtras(i){
  const p=frames[i-1]
  scene.move({...p,hero:{...p.hero,visible:false}})
}
const supporting=background.children.map((root,j)=>({root,j,timeline:[]}))
for(let i=1;i<=frames.length;i++){
  updateExtras(i)
  for(const actor of supporting) if(actor.root.visible) actor.timeline.push(i)
}
for(const [look,timeline] of shots){
  const {root,pose}=makeGuide(look)
  record(look,timeline,root,(frame)=>{
    const f=frames[frame-1],h=f.hero
    pose(h.distance,f.t,h.turn??0)
  })
}
for(const {root,j,timeline} of supporting){
  if(timeline.length) record('extra'+(j+1),timeline,root,updateExtras,true)
}
function record(look,timeline,root,apply,extra=false){
  if(!root) throw Error('No root for look '+look)
  const objects=[],parts=[],fds=[]
  animate(timeline[0])
  root.traverse(o=>{if(o.visible) objects.push(o)})
  const base=String(look)+'-'
  function save(name,data){
    fs.writeFileSync(file(name),data)
  }
  function animate(i){
    apply(i)
    root.updateMatrixWorld(true)
  }
  for(const [j,o] of objects.entries()){
    const id=base+j, parent=objects.indexOf(o.parent)
    const meta={id,name:o.name||o.type,parent,tracks:[]}
    if(o.isMesh){
      const g=o.geometry,m=o.material,a=g.attributes,p=a.position
      if(!a.normal) g.computeVertexNormals()
      if(p.itemSize!==3||!m||Array.isArray(m)) throw Error('Unsupported material or position format')
      const n=p.count,colors=new Float32Array(n*3)
      const tint=m.color?.toArray()??[1,1,1]
      for(let k=0;k<n;k++)for(let c=0;c<3;c++)
        colors[k*3+c]=tint[c]*(a.color?a.color.getComponent(k,c):1)
      const index=g.index?new Int32Array(g.index.array):Int32Array.from({length:n},(_,k)=>k)
      if(index.length%3) throw Error('Incomplete triangles')
      save(id+'.pos',new Float32Array(p.array))
      save(id+'.rgb',colors)
      save(id+'.norm',new Float32Array(a.normal.array))
      save(id+'.tri',index)
      const deform=Boolean(o.userData.deform)
      Object.assign(meta,{deform,n,nt:index.length/3,material:m.name||'衣饰',
        rough:m.roughness??.71,metal:m.metalness??0,opacity:m.opacity??1})
      if(deform) fds[j]=fs.openSync(file(id+'.motion'),'w')
    }
    parts.push(meta)
  }
  for(const [ix,frame] of timeline.entries()){
    if(ix) animate(frame)
    for(const [j,o] of objects.entries()){
      const q=o.quaternion
      parts[j].tracks.push([...o.position.toArray(),q.w,q.x,q.y,q.z,...o.scale.toArray()])
      if(parts[j].deform) fs.writeSync(fds[j],o.geometry.attributes.position.array)
    }
  }
  for(const fd of fds) if(fd!=null) fs.closeSync(fd)
  const count=parts.reduce((n,p)=>n+(p.deform?p.n:0),0)
  console.log('look',look,'frames',timeline.length,'objects',parts.length,'deforming vertices',count)
  table.push({look,timeline,parts,extra})
}
if(!table.length) throw Error('No visible actor')
fs.writeFileSync(file('guide.json'),JSON.stringify(table))
