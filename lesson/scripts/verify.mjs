import {makeFacades} from '../src/facades.js'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
import {gunzipSync}from 'node:zlib'
import {surface,floorAt}from '../src/land.js';
import {years,spots}from '../src/times.js'
import {gateInfo}from '../src/gate.js'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const read=s=>JSON.parse(fs.readFileSync('assets/'+s+'.json','utf8'))
const sim=surface(gunzipSync(fs.readFileSync('assets/blocks.gz')))
let b=gunzipSync(fs.readFileSync('assets/leaf.bin.gz')),i=0,skip=n=>i=(i+n+3)&~3
for(let [name,k,n,nw,nq,pal,r]of read('trees')){
 for(let j=0;j<n;j++){
 let [x,y,z,sx,sy]=new Float32Array(b.buffer,b.byteOffset+i+j*28,7)
 const wide=name.includes('悬铃木')&&x>11&&x<397&&Math.abs(y-.2915*x+25.7)<11
 sx*=(wide?1.24:1)+.089*Math.sin(5.188*x+1.43*y)
 sy*=(wide?1.23:1)+.085*Math.sin(y*7.375+x)
 if(k!==2&&![[ -5.804, -21.947],[-8.947,-28.952],[-11.156,-17.939]].some(([a,c])=>Math.hypot(x-a,y-c)<.025))sim.plant(x,y,Math.max(.13,r*Math.max(sx,sy)+.035),k)
 }
 skip(n*28);skip(nw*18);skip(nq*24);skip(nq)
}
makeFacades(sim.plant)
let paths=read('route')
for(let yr of years){
 let gates=0,err=[],got=0,last=0,from=null
 const {x,y}=gateInfo(yr)
 for(let v=-16;v<10;v+=.05)if(!sim.open(x-.9594*v,y-.2821*v,yr))gates++
 for(let j=1;j<paths.length;j++){
  const [x0,y0]=paths[j-1],[x1,y1]=paths[j],n=Math.ceil(Math.hypot(x1-x0,y1-y0)/.05)
  for(let a=0;a<n;a++){
   const x=x0+(x1-x0)*a/n,y=y0+(y1-y0)*a/n
   const z=floorAt(x,y,yr)
   if(yr>=1951&&(!sim.open(x,y,yr)||Math.abs(z-last)>.229)){
    if(!from){from=[x.toFixed(1),y.toFixed(1),0];err.push(from)}
    from[2]++
   }else from=null
   last=z;got++
  }
 }
 let blocked=Object.entries(spots).filter(([n,[,x,y,a,h,c,z]])=>!z&&!sim.open(x,y,yr)).map(f=>f[0])
 if(gates||err.length||blocked.length)throw Error(JSON.stringify({yr,gates,err,blocked}))
 console.log(yr,'gate, landmarks OK',yr>=1951?got+' path samples':'pre-bridge')
}
const refs=read('references')
if(!years.every(y=>refs.events.some(e=>e.era===y)))throw Error('有年代没有故事')
for(const entry of [...refs.events,...refs.photos]){
 if('file' in entry || 'nearFile' in entry)throw Error('公开资料只保留出处与说明')
}
for(let a of [...refs.events,...refs.photos])if(!spots[a.loc||a.site]||!/^https?:/.test(a.url))throw Error(a.title)
for(let a of refs.events)if(!years.includes(a.era)||!a.who||!a.text)throw Error(a.title)
console.log(refs.events.length+' events',refs.photos.length+' photos',refs.records.length+' references')

import {cameraAt, lengthSec, stages, sites, sections, local, position, transition} from '../src/river/path.js'
import {layout} from '../src/river/set.js'
import {bake} from '../src/sets/batch.js'
import {reels} from '../src/sets/reels.js'
let people=0, crossings=0
for(const [id,t0,t1] of stages){
 const q=bake(layout(id))
 const sec=sections.find(a=>a[4]===id), event=refs.events[sec[5]]
 if(reels.find(r=>r.id===id).event!==sec[5]||Number(sec[1].replace('约',''))!==event.year)throw Error(id+' source')
 people+=q.people
 for(const part of q.out){
   if([part.xyz,part.nor,part.rgb].some(a=>a.some(v=>!Number.isFinite(v)))||part.idx.some(i=>i>=part.xyz.length/3))throw Error(id)
 }
 if(sites[id][6]){
   let inside=null,count=0
   for(let i=Math.ceil(t0*24);i<t1*24;i++){
    const {x,y,z}=cameraAt(i/24),p=local(id,[x,y,z]),back=position(id,p)
    if(Math.hypot(back[0]-x,back[1]-y,back[2]-z)>.0001)throw Error('transform '+id)
    const now=p[1]>sites[id][4]
    if(inside!==null && now!==inside && Math.abs(p[0])<3.5 && z-sites[id][2]>0 && z-sites[id][2]<3.5)count++
    inside=now
   }
   if(count!==2)throw Error('crossings '+id+' '+count)
   crossings+=count
 }
}
let before,active=new Set()
for(let i=0;i<lengthSec*24;i++){
 const p=cameraAt(i/24),mix=transition(i/24)
 if(!Object.values(p).every(Number.isFinite)||!years.includes(p.year)||p.focus<=0||p.fov<=0||p.fov>92)throw Error('camera '+i)
 if(mix&&(!mix.every(Number.isFinite)||mix[2]<0||mix[2]>1))throw Error('transition '+i)
 if(before&&Math.hypot(p.x-before.x,p.y-before.y,p.z-before.z)>6)throw Error('jump '+i)
 before=p;active.add(p.year)
}
if(people!==183||active.size!==12||stages.length!==7||lengthSec*24!==4320||fs.statSync('assets/lesson.m4a').size<1024)throw Error('incomplete film')
console.log(stages.length,'sets',people,'figures',crossings,'door crossings',active.size,'periods',lengthSec*24,'frames')

// Follow the final documentary path independently of the legacy clip sampling above.
import {projection,exhibits,stops,roomIndex,roomTimes,periods,lengthSec as dur,venues,notes} from '../src/river/lesson.js'
import {stories,landmarks,eventsAt} from '../src/river/threads.js'
globalThis.document={createElement(){return {getContext(){return {fillRect(){}}}}}}
const lesson=projection({low:true})
await lesson.rooms.ready
const subs=read('cues'),speech=JSON.parse(fs.readFileSync('assets/voice/takes.json','utf8'))
if(subs.map(x=>x[2]).join('')!==notes.map(x=>x[1]).join('')||speech.length!==notes.length||!speech.every(f=>fs.statSync('assets/voice/'+f).size>2000))throw Error('narration')
if(subs.some(([a,b],i)=>a>=b||a<(subs[i-1]?.[1]||0)||b>dur)||fs.statSync('assets/lesson.m4a').size<1000000)throw Error('captions')
if(stops.length!==stories.length||landmarks.length!==10||eventsAt.length!==refs.events.length)throw Error('crosslinks')
let lastPos=null,maxStep=0,rc=0
for(let i=0;i<dur*24;i++){
 const t=i/24,p=lesson.frame(t),r=roomIndex(t)
 if(![p.x,p.y,p.z,p.pitch,p.yaw,p.fov,p.focus].every(Number.isFinite)||!years.includes(p.year)||p.fov<10||p.fov>85)throw Error('track '+i)
 if(r>=0){
  if(!p.scene||p.id!==exhibits[r].id||!lesson.rooms.valid(p))throw Error('room '+i)
  rc++
 }
 if(lastPos&&lastPos.scene===p.scene)maxStep=Math.max(maxStep,Math.hypot(p.x-lastPos.x,p.y-lastPos.y,p.z-lastPos.z))
 lastPos=p
}
if(rc!==54*24||maxStep>9||dur*24!==11328||venues.length!==7)throw Error('discontinuity '+maxStep+' indoors '+rc)
console.log(stops.length,'stops',exhibits.length,'exhibits',subs.length,'cues',dur*24,'frames, max metres/frame',maxStep.toFixed(3))
