import * as T from 'three'
import {point,span} from './track.js'
import {makeGuide} from './guide.js'
import {makePerson} from '../people.js'
import {height} from '../heights.js'
import {figure} from '../sets/figure.js'
const {PI,sin,cos}=Math
// Additional actors belong to the director track only. Every position, gesture,
// and pedal/crank angle is evaluated from absolute film time to support scrubbing.
export function ensemble(parent,dress,lite){
 const lead=new Map(),group=new T.Group(),extras=new T.Group()
 parent.add(group);group.add(extras)
 const s=new T.MeshBasicMaterial({transparent:true,opacity:.57,depthWrite:false,color:0x120e0b})
 const g=document.createElement('canvas');g.width=g.height=96
 const c=g.getContext('2d'),r=c.createRadialGradient(48,48,1,48,48,48)
 r.addColorStop(0,'#fff');r.addColorStop(.52,'#ffffff64');r.addColorStop(1,'#ffffff00')
 c.fillStyle=r;c.fillRect(0,0,96,96);s.map=new T.CanvasTexture(g)
 const foot=new T.Mesh(new T.PlaneGeometry(1.14,.63),s)
 const cast=[],axis=[398.47,90.55,-PI+.286]
 let current
 // Ground contacts are kept out of the light's depth pass.
 const feet=new T.Group()
 function helper(obj,first,last,run){
   extras.add(obj.root);cast.push({obj,first,last,run})
 }
 const ride=(i,start,v,speed,at,end,dir=1,line=axis)=>{
   const a=makePerson(i,true)
   helper(a,start,end,t=>{
    const d=at+(t-start)*speed*dir
    const [x,y]=point(...line,d,v)
    a.root.position.set(x,y,height(x,y)+.004)
    a.root.rotation.z=line[2]+(dir<0?PI:0)
    a.pose((t-start)*speed)
   })
 }
 ride(3,36,1.42,4.28,9.05,42.72)
 ride(0,36,-1.62,3.65,4.4,42.72)
 ride(9,36,-1.61,4.2,66,42.72,-1)
 ride(4,45.1,1.61,3.86,-4.9,53.75)
 ride(11,48,-1.22,4.15,.78,53.75)
 ride(2,53.75,-1.47,3.87,146,62,-1)
 ride(5,53.75,.24,4.05,93.3,62)
 ride(10,62,-1.65,3.8,13,69.5,-1,[42.083,-10.3725,-PI+.20945])
 ride(7,84,-1.53,3.73,10,96,-1)
 // The two adult freshmen hurry ahead to the assembly and remain on
 // the far side of the gate. The lead's ribbon belongs only to the lead.
 for (const [look,at,offset,speed,start,end,scale] of [
      [1930,-2.42,-1.20,1.61,16,26,.96],[1951,-1.16,1.17,1.68,16,26,1.025],
      [1951,13,1.08,1.35,26,36,.968],[1930,16,1.66,1.30,26,36,1.008]]){
   const h=makeGuide(look)
   h.root.scale.setScalar(scale)
   h.root.traverse(o=>{if(o.name==='绛红书签')o.visible=false})
   helper(h,start,end,t=>{
     const d=speed*(t-start)
     const [x,y]=point(...axis,at+d,offset+.11*sin(.6*t))
     h.root.position.set(x,y,height(x,y)+.003)
     h.root.rotation.z=axis[2]
     h.pose(d/scale+at,t,0)
   })
 }
 const pedestrians=[
  [1930,-5.4,-21.18,0],[1930,-3.52,-18.89,1],
  [1951,-5.9,1.37,1],[1951,-5.59,-1.54,2],[1951,-5.06,4.16,0],[1951,-2.85,-4,1],
  [1965,14,-3.14,0],[1965,14.6,-3.81,1],[1965,28,3.44,1],
  [1984,2,-5.47,2],[1984,2.6,-4.88,1],[1984,4,4.52,0],[1995,16,-3.02,1]]
 for(const [yr,u,v,id] of pedestrians){
  const [x,y]=point(...axis,u,v),f=figure({name:'同行',age:20+id*2,seed:Math.floor(u*19+440),sex:id===1?'f':'m',
    style:yr<1970?'mao':'shirt',coat:[0x59636c,0xc9b999,0x465673][id],pants:0x30343d,hair:id===1?'bob':'short',detail:0,height:1.61+id*.065})
  f.position.set(x,y,.066);f.rotation.z=axis[2]-PI*.5+(v>0?.45:-.36)

  helper({root:f},0,96,(t,p)=>{f.visible=p.year===yr;f.rotation.z=axis[2]-PI*.5+(v>0?.45:-.36)+.06*sin(t+u)})
 }
 dress(extras)
 return {group,feet,move(p){
   group.visible=feet.visible=!!p
   if(!p)return
   const h=p.hero
   if(current)current.root.visible=false
   if(h.visible){
    if(!lead.has(h.look)){
      const a=makeGuide(h.look)
      dress(a.root);group.add(a.root);lead.set(h.look,a)
    }
    current=lead.get(h.look);const a=current
    a.root.visible=true;a.root.position.set(h.x,h.y,h.z);a.root.rotation.z=h.heading
    a.pose(h.distance,p.t,h.turn)
    feet.add(foot);foot.visible=true;foot.rotation.z=h.heading;foot.position.set(h.x,h.y,h.z+.016)
   }else foot.visible=false
   for(const {obj,first,last,run} of cast){
    obj.root.visible=p.t>=first&&p.t<last
    if(obj.root.visible)run(p.t,p)
   }
 }}
}
