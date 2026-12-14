// 共青操场 · 1982 年国庆集体舞。学生为虚构成年人，舞步、服饰和站位为艺术演绎。
// The field surface in the campus mesh is 0.149 m. The nearest scenery set is 1984.
import * as T from 'three'
import {figure} from '../sets/figure.js'
import {bindMotion} from '../sets/lifeMotion.js'
import {shade} from './set.js'
const {PI,sin,cos,max,min}=Math
const ease=x=>{x=max(0,min(x,1));return x*x*(3-2*x)}
const ox=-92,oy=168,oz=.150
const palette=[0xac3c32,0x394864,0xe5deb9,0x688881,0xb88268,0x556885,0xc9d2c8,0x494742,0xefe0cf,0x335b59,0x985853,0x73829a]
const trousers=[0x263249,0x353237,0x54504c,0x294055,0x3d4957]
function student(i,hero){
 const f=i%2===0
 const o=figure({name:'共青场 · 同学',sex:f?'f':'m',height:(f?1.635:1.744)+.032*sin(i*13.5),age:20+i%5,
  seed:321+i*19,coat:palette[i%12],style:f?(hero?'mao':'blouse'):'shirt',pants:trousers[(i*3)%5],
  shoes:i%4===0?0xe2dbcb:0x352623,build:1+.053*sin(i*3.1),hair:f?['braid','bob','bob'][(i/2)%3]:i%4===1?'side':'short',
  smile:.67+.12*sin(i),pitch:f?.091:-.089,yaw:f?-.05:.06,mouth:hero&&f?.019:.034,voice:hero?(f?'steps':'partner'):null,glasses:i%7===3?'round':false,
  L:[.34,-.434,f?1.17:1.132],R:[-.34,-.434,f?1.17:1.132],Ldir:[0,0,f?1:-1],Rdir:[0,0,f?1:-1],
  Lgrip:'hold',Rgrip:'hold',detail:hero?2:1})
 return o
}
// Animate the original trouser and shoe meshes together. Each sole is fixed on
// the ground for one beat, then lifted toward its next footprint for one beat.
function bindFeet(actor){
 const chunks=[]
 for(const mesh of actor.children){
  const p=mesh.geometry.attributes.position,a=p.array,rest=a.slice(),items=[[],[]]
  for(let j=0;j<a.length;j+=3){
   const z=a[j+2]
   if(z>=.9)continue
   const w=1-ease((z-.15)/.75)
   items[a[j]>0?1:0].push(j,w,Math.sin(PI*w))
  }
  if(items[0].length+items[1].length)chunks.push({p,a,rest,items})
 }
 return (idx,dx,dy,dz,flex)=>{
  for(const {p,a,rest,items} of chunks){
   const part=items[idx]
   for(let n=0;n<part.length;n+=3){
    let j=part[n],w=part[n+1]
    a[j]=rest[j]+dx*w
    a[j+1]=rest[j+1]+dy*w-flex*part[n+2]
    a[j+2]=rest[j+2]+dz*w
   }
   p.clearUpdateRanges();p.needsUpdate=true
  }
 }
}
// A slight lift of the joined hands on beat three. The front couple looks
// down at the misstep before meeting each other's eyes again.
function upper(actor){
 const rig=actor.userData.rig,parts=[]
 for(const m of actor.children){
  const key=m.name.slice(5),p=m.geometry.attributes.position,a=p.array
  const start=(rig[0][key]||0)*3,neck=(rig[2][key]||0)*3
  if(start===neck)continue
  const rest=a.slice(),weights=[]
  for(let j=start;j<neck;j+=3)weights.push(ease((-.01-a[j+1])/.32))
  parts.push({p,a,rest,weights,start,neck})
 }
 return lift=>{
  for(const {p,a,rest,weights,start,neck} of parts){
   for(let j=start;j<neck;j+=3)a[j+2]=rest[j+2]+lift*weights[(j-start)/3]
   p.clearUpdateRanges();p.needsUpdate=true
  }
 }
}
export function createDance(engine){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.11,1780)
 const venue={scene,cam,hole:new T.Vector4(),inverse:new T.Matrix4().makeTranslation(-ox,-oy,-oz),shadowRefresh:true,inside:false,deep:.46}
 const sky=new T.HemisphereLight(0xdbe5ff,0xc69888,1.38)
 sky.position.set(0,0,7);scene.add(sky)
 const sun=new T.DirectionalLight(0xffe1bd,2.08)
 sun.position.set(-4,-4,7);sun.castShadow=true
 Object.assign(sun.shadow.camera,{near:.1,far:27,left:-8,right:8,bottom:-7,top:8})
 sun.shadow.mapSize.setScalar(engine.low?1024:2048)
 sun.shadow.bias=-.00025;sun.shadow.normalBias=.009
 const rim=new T.DirectionalLight(0xffe1bc,1.97);rim.position.set(2,5,3.3)
 scene.add(sun,sun.target,rim)
 const ground=new T.Mesh(new T.PlaneGeometry(16,11),new T.ShadowMaterial({opacity:.39,depthWrite:false}))
 ground.position.set(0,2.5,.001);ground.receiveShadow=true;scene.add(ground)
 const materials=new Map(),dancers=[]
 const contactGeometry=new T.PlaneGeometry(.32,.51)
 const contactMat=new T.ShaderMaterial({depthWrite:false,transparent:true,
  vertexShader:'varying vec2 d; void main(){d=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 d;void main(){gl_FragColor=vec4(.05,.038,.025,.67*(1.-smoothstep(.06,.48,length(d))));}'})
 const pairs=[[0,0],[-2.55,.46],[2.52,.18],[-1.32,2.85],[1.34,2.6],[-4.04,2.98],[4.26,2.87],[-2.58,5.34],[0,5.67],[2.63,5.28],[-5.2,5.1],[5.1,5.51]]
 for(const [j,[x,y]] of pairs.entries()){
  for(let i=0;i<2;i++){
   const actor=student(2*j+i,j===0)
   actor.children.forEach(m=>{
    if(!materials.has(m.material)){
     const mat=shade(m.material.clone(),m.material.name)
     materials.set(m.material,mat)
    }
    m.material=materials.get(m.material)
   })
   scene.add(actor)
   const contacts=[0,1].map(()=>{
    const g=new T.Mesh(contactGeometry,contactMat)
    scene.add(g);return g
   })
   actor.userData.extra=j===0
   const head=bindMotion(actor,'dance')
   const s=actor.scale.x,leg=bindFeet(actor),arms=upper(actor),lag=.09*sin(j*8)
   function place(b){
    const phi=b*PI/3,angle=1.49+.48*sin(j*17)-.015*b-.16*sin(phi)-.09*cos(phi*.5)-(j===0?.82*ease((b-3)/3.3)-.98*ease((b-7)/4.3):2.26*ease((b-2.5)/9))+(i?PI:0)
    const c=cos(angle),h=sin(angle)
    return {x:x+.19*sin(phi)-.434*h,y:y+.17*cos(phi)+.434*c,c,h,angle}
   }
   dancers.push(beat=>{
    const b=beat+lag,k=Math.floor(b),u=b-k,p=place(b)
    const dip=-.024-.019*cos(b*PI*2/3)-.009*cos(b*2*PI)
    actor.position.set(p.x,p.y,dip);actor.rotation.z=p.angle
    head(beat*7/12)
    arms((.076*sin((b-1.5)*2*PI/3)+.024*cos(b*PI))/s)
    const mistake=j===0?ease((b-2.86)/.85)*(1-ease((b-4)/.93)):0
    for(let n=0;n<2;n++){
     const up=(k+2)%2===n,from=up?k-.5:k+.5,to=up?k+1.5:k+.5
     const a=place(from),d=place(to),v=up?ease(u):0,lift=up?.074*sin(PI*u)**2:0
     const fx=(n?1:-1)*.109*s
     const rx=(1-v)*(a.x+fx*a.c)+v*(d.x+fx*d.c)-p.x
     const ry=(1-v)*(a.y+fx*a.h)+v*(d.y+fx*d.h)-p.y
     const dx=rx*p.c+ry*p.h-fx,dy=ry*p.c-rx*p.h
     const near=n===i?mistake:0
     const toe=lift*(1-near)+near*(i?.052:0)
     const side=n?1:-1
     const tx=side*max(.069,side*(fx+dx*(1-near)))
     const ty=dy*(1-near)-near*(i?.27:.242)
     leg(n,(tx-fx)/s,ty/s,(toe-dip)/s,.038+.62*toe)
     const shade=contacts[n]
     shade.position.set(p.x+tx*p.c-(ty-.065)*p.h,p.y+tx*p.h+(ty-.065)*p.c,.002)
     shade.rotation.z=p.angle;shade.scale.setScalar(1-5*toe)
    }
   })
  }
 }
 return function draw(sec){
  const t=min(7,max(0,sec)),b=t*12/7
  dancers.forEach(run=>run(b))
  const rise=ease((t-1.93)/1.62),wide=ease((t-3.05)/4.12),pull=ease(t/3.6)
  const x=.24+.53*pull-2.37*wide,y=-1.51-.94*pull-4.32*wide,z=.258+1.07*rise+3.32*wide
  const dx=.125*sin(b*PI/3)-x,dy=.13*cos(b*PI/3)+1.65*wide-y,dz=.21+.97*rise-.33*wide-z
  cam.position.set(x,y,z)
  const p={x:ox+x,y:oy+y,z:oz+z,yaw:Math.atan2(dx,dy),pitch:Math.atan2(dz,Math.hypot(dx,dy)),fov:31+11*pull+3*wide,year:1984,focus:Math.hypot(dx,dy,dz)}
  cam.rotation.set(PI/2+p.pitch,0,-p.yaw,'ZXY')
  venue.deep=.82-.57*wide
  engine.time(233+t);engine.draw({...p,t:233+t,venue})
  return p
 }
}
