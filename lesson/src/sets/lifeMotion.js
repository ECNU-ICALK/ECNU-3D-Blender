// Only anonymous extras explicitly opting in are rigged. Original mesh positions
// remain the bind pose, so a scrub, a loop and an offline render agree exactly.
import {Vector3, DynamicDrawUsage} from 'three'

const {sin,cos,PI,max,min,abs,sqrt}=Math
const clamp=t=>max(0,min(1,t)),V=(...p)=>new Vector3(...p)
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
const ramp=(v,a,b)=>smooth((v-a)/(b-a))
const mod=(v,l)=>v-l*Math.floor(v/l)
function pulse(t,a,b,c,d){return ramp(t,a,b)*(1-ramp(t,c,d))}
const cache=new WeakMap()

// Rest coordinates follow the arm solver used by figure(). The forearm rolls
// around the elbow. At the wrist a second, smaller rotation follows with lag.
function joint(o,k,w,scale,shift,lean){
 const side=k<0?'R':'L',hand=o[side],grip=o[side+'grip'],sit=o.pose==='sit'
 const A=V(k*.177*w,.002*cos(lean)-.412*sin(lean),.94+.412*cos(lean)+.002*sin(lean)+shift)
 const P=hand?V(...hand).divideScalar(scale):sit?V(k*.136*w,-.332,.625/scale):V(k*.225*w,o.pose==='walk'?k*.221-.066:-.071,.816)
 const ax=P.clone().sub(A),len=ax.length()
 ax.normalize()
 let bend=!hand&&!sit?V(.15*k,.64,-.5):V(.27*k,.115,-1)
 bend.addScaledVector(ax,-ax.dot(bend))
 if(bend.length()<.1)bend.set(.22*k,.64,-.15).addScaledVector(ax,-ax.dot(bend))
 const E=A.clone().lerp(P,.514).addScaledVector(bend.normalize(),sqrt(max(.001,(hand||sit?.304:.285)**2-(len*.5)**2)))
 const axis=P.clone().sub(E),flen=axis.length()
 axis.normalize()
 const W=P.clone().addScaledVector(axis,-min(.075,flen*.36))
 return {A,E,W,P,axis,flen,k,grip,hand,angle:0,roll:0,dx:0,dy:0,dz:0,tap:0}
}

function plan(j,id,o){
 const {hand,k,grip,P}=j
 // The grip and the object are independent meshes. Fixed props never slide.
 if(grip==='hold')return 'fixed'
 if(id==='welcome'&&P.z>1.47)return 'wave'
 if(id==='workshop'){
  if(o.pose==='sit'&&grip==='point')return 'probe'
  if(hand&&P.z>1.2)return 'panel'
 }
 if(id==='expo'){
  if(o.pose==='sit'&&hand)return 'type'
  if(grip==='open')return 'present'
  if(hand)return 'fixed'
 }
 if(id==='defense'&&o.pose!=='sit'&&grip==='point')return 'point'
 if(id==='defense'&&o.pose!=='sit'&&grip==='open')return 'present'
 if(id==='inaugural'&&o.pose!=='sit'&&hand)return 'page'
 if(id==='visit83'&&o.mouth>.1&&k>0)return 'explain'
 if(hand||o.pose==='sit')return 'fixed'
 return 'rest'
}

function cue(j,t,phase){
 const k=j.k,b=t+phase*.31,u=mod(t,5.92)
 switch(j.act){
  case 'wave': {
   const f=mod(b,4.93),e=.23+.77*pulse(f,.03,.49,2.66,3.57)
   j.angle=k*(.195*e*sin(7.65*b)+.051*sin(3.53*b))
   j.roll=k*.275*e*sin(7.65*b-.83)
   j.dy=-.036*e*(.5+.5*sin(3.825*b))
   break
  }
  case 'type': {
   const beat=sin(t*13.17+1.12*k)+.28*sin(28*t+k)
   const e=(1-pulse(u,2.14,2.42,3.43,3.68))*(1-pulse(u,4.97,5.19,5.51,5.83))
   j.dz=.005+.013*e*max(0,beat)
   j.dx=.021*e*sin(t*3.825+k)
   j.dy=.013*e*sin(t*6.337+k)
   j.tap=e
   break
  }
  case 'probe': {
   const up=pulse(u,.16,.59,1.45,1.88)+pulse(u,3.01,3.4,4.87,5.34)
   j.dx=-.048*pulse(u,.34,.83,1.31,1.7)-.025*pulse(u,3.19,3.69,4.41,5.1)
   j.dy=.013*up;j.dz=.029*up+.004*(1+cos(4.78*t))
   break
  }
  case 'panel': {
   const a=pulse(mod(t+(k===1?0:2.45),5.81),0,.64,1.35,2.01)
   j.dz=k*.066*a;j.dy=.026*a;j.dx=k*.023*a
   break
  }
  case 'point':
   j.angle=.19*pulse(u,.28,1.03,2.19,2.94)-.18*pulse(u,3.38,3.94,4.68,5.74)
   j.dz=.027*sin(3.74*t)
   break
  case 'present':case 'explain':{
   const a=pulse(u,.109,.863,1.41,2.28),d=pulse(u,2.53,3.5,4.25,5.11)
   j.dx=k*(.033*a-.017*d)
   j.dy=-.058*a-.018*d
   j.dz=(.065*a+.039*d+.013*sin(t*5.013))*(j.act==='explain'?.64:1)
   j.roll=k*(.145*a+.076*d)
   break
  }
  case 'page':
   j.dz=.027*pulse(mod(t+(k===1?2.3:0),5.63),.13,.43,.75,1.34)
   j.dx=j.dz*.68*k
   break
  case 'rest':
   j.dx=.004*k*sin(1.37*b);j.dy=.011*sin(1.98*b+k);j.dz=.002*sin(2.84*b)
 }
 j.c=cos(j.angle);j.s=sin(j.angle)
 j.cc=cos(j.roll);j.ss=sin(j.roll)
}

// Face vertices are converted once to the local space in which the eyes were
// built. Eye frames do not deform when lids close. Glass contains the eyeballs.
function prepare(mesh,meta,o,rig,params,mouthRig){
 const {by,bz,sy,cy,sp,cp,eye,eyeSlant,seed,shift,arms}=params
 const geo=mesh.geometry,pa=geo.getAttribute('position'),na=geo.getAttribute('normal')
 const base=pa.array.slice(),normal=na.array.slice(),dst=pa.array,nor=na.array
 const h=[],f=[],body=[],flex=[[],[]]
 const a=rig?.[0]?.[meta]||0,b=rig?.[1]?.[meta]||0,c=rig?.[2]?.[meta]||0
 const glass=meta==='glass',skin=meta==='skin',d=o.detail??1
 const irisStart=d===2?126:d===0?18:66,eyeCount=pa.count/2
 let start=pa.count,end=-1
 for(let i=0;i<pa.count;i++){
  let n=i*3,x=base[n],y=base[n+1],z=base[n+2]
  let nx=normal[n],ny=normal[n+1],nz=normal[n+2]
  if(i>=c){
   const a=x*cy+(y-by)*sy,v=-x*sy+(y-by)*cy,hz=z-bz
   const ty=v*cp-hz*sp,tz=v*sp+hz*cp
   const va=-nx*sy+ny*cy,nb=va*cp-nz*sp,nc=va*sp+nz*cp
   h.push(n,a,ty,tz,nx*cy+ny*sy,nb,nc)
   if((skin||glass)&&ty<-.04){
    const v=tz-.055,k=a<0?-1:1,l=(abs(a)-eye)/.015
    const line=eyeSlant*l+.00039*k*cos(seed)-.0015*max(0,1-l*l)
    const lid=glass?1:(1-ramp(abs(v),.006,.014))*(1-ramp(abs(l),1,1.24))
    const smile=skin?(1-ramp(abs(a),.019,.033))*(1-ramp(abs(v+.065),.007,.018)):0
    const brow=skin?(1-ramp(abs(v-.018),.005,.013))*(1-ramp(abs(l),1,1.76)):0
    const iris=glass&&i%eyeCount>=irisStart?1:0
    if(lid||smile||iris||brow){
     const off=mouthRig?i-mouthRig.begin:-1
     const lip=off>=0&&off<mouthRig.weights.length?mouthRig.weights[off]:
      smile*(v<-.065?-.38:.117)*ramp(abs(v+.065),0,.006)
     f.push(h.length-7,lid*(line-v),lip,iris,brow,glass?1:0)
    }
   }
  }else if(i>=a){
   let side=i<b?0:1,j=arms[side]
   const {E,axis,flen,P}=j
   const along=((x-E.x)*axis.x+(y-E.y)*axis.y+(z-E.z)*axis.z)/flen
   // Isolate the two sleeve sections even when a hand turns back towards
   // the upper arm. The fingers travel together around the wrist pivot.
   const dist=sqrt((x-P.x)**2+(y-P.y)**2+(z-P.z)**2)
   const fore=skin&&dist<.158?1:ramp(along,-.06,.58)*(1-ramp(dist,flen*.89,flen*1.14))
   const roll=skin&&dist<.14?1:ramp(along,.54,.79)
   const chest=(1-fore)*(1-ramp(Math.hypot(x-j.A.x,y-j.A.y,z-j.A.z),.025,.346))
   if(j.act==='fixed'&&!chest)continue
   let finger=0,lag=0
   if(j.act==='type'&&skin){
    finger=ramp(P.y-y,.014,.096)
    lag=Math.round((x-P.x)*56.8)*1.341
   }
   flex[side].push(n,fore,roll,chest,finger,lag)
  }else{
   const high=z-shift,top=ramp(high,.914,1.392)
   if(!top)continue
   const chest=top*(1-ramp(high,1.32,1.426))*clamp(-y*9)
   body.push(n,top,chest)
  }
  start=min(i,start);end=max(i,end)
 }
 if(end<0)return null
 pa.setUsage(DynamicDrawUsage);na.setUsage(DynamicDrawUsage)
 // Precompute tight update bounds so stationary legs and shoes remain on GPU.
 const head=new Float32Array(h),face=new Float32Array(f),torso=new Float32Array(body)
 const armData=flex.map(arr=>new Float32Array(arr))
 const shaped=head.slice()
 return (p,t)=>{
  let {x:dx,y:dy,z:dz,breath,cy,sy,sp,cp,close,look,lip,brow}=p
  for(let j=0;j<face.length;j+=6){
   const i=face[j]
   shaped[i+1]=head[i+1]+face[j+3]*look
   shaped[i+2]=head[i+2]+face[j+5]*close*.00059
   shaped[i+3]=head[i+3]+close*face[j+1]+lip*face[j+2]+brow*face[j+4]
  }
  const Y=by+dy,Z=bz+dz
  for(let j=0;j<head.length;j+=7){
   const i=head[j],x=shaped[j+1],y=shaped[j+2],z=shaped[j+3]
   const nx=head[j+4],ny=head[j+5],nz=head[j+6]
   let v=cp*y+sp*z,nv=cp*ny+sp*nz
   dst[i]=dx+cy*x-sy*v;dst[i+1]=Y+sy*x+cy*v;dst[i+2]=Z+cp*z-sp*y
   nor[i]=cy*nx-sy*nv;nor[i+1]=sy*nx+cy*nv;nor[i+2]=cp*nz-sp*ny
  }
  for(let j=0;j<torso.length;j+=3){
   let i=torso[j],w=torso[j+1],c=torso[j+2]
   dst[i]=base[i]+dx*w
   dst[i+1]=base[i+1]+dy*w-c*breath*.0034
   dst[i+2]=base[i+2]+dz*w
  }
  for(let side=0;side<2;side++){
   const buf=armData[side],q=arms[side]
   const {E,W,c,s,cc,ss}=q
   for(let a=0;a<buf.length;a+=6){
    const i=buf[a],w=buf[a+1],r=buf[a+2],u=buf[a+3]
    let x=base[i],y=base[i+1],z=base[i+2]
    const wristX=(x-W.x)*(cc-1)+(z-W.z)*ss,wristZ=(z-W.z)*(cc-1)-(x-W.x)*ss
    const vx=x+r*wristX-E.x,vz=z+r*wristZ-E.z
    const tap=buf[a+4]?q.tap*buf[a+4]*(.0046+.0045*sin(t*24+buf[a+5]+q.k*2)):0
    dst[i]=x+u*dx+w*(q.dx+r*wristX+vx*(c-1)+vz*s)
    dst[i+1]=y+u*dy+w*q.dy
    dst[i+2]=z+u*dz+w*(q.dz+r*wristZ+vz*(c-1)-vx*s)+tap
    if(q.act==='wave'||q.act==='point'||q.act==='present'||q.act==='explain'){
     let nx=normal[i],nz=normal[i+2]
     const ax=nx+r*(nx*(cc-1)+nz*ss),az=nz+r*(nz*(cc-1)-nx*ss)
     nor[i]=nx+w*(ax*c+az*s-nx);nor[i+2]=nz+w*(az*c-ax*s-nz)
    }
   }
  }
  if(pa.clearUpdateRanges){
   pa.clearUpdateRanges();pa.addUpdateRange(start*3,(end-start+1)*3)
   na.clearUpdateRanges();na.addUpdateRange(start*3,(end-start+1)*3)
  }
  pa.needsUpdate=true
  if(head.length||armData[0].length||armData[1].length)na.needsUpdate=true
 }
}

// RMS envelopes from the individual narration takes, 20 samples/s.
// The vowels lead sound by about one video frame. No recording is needed at run time.
const speech={
 arrive:[[1.48,'01365457851000004465796200000694998777844678752000']],
 answer:[[7.34,'01576478930000395673000'],[9.68,'024997646158854252100']],
 steps:[[.48,'0366653000000009996300000002349852000'],[3.04,'04655310000000668834677987987863000']]
}
function spoken(id,t){
 for(const [start,data] of speech[id]||[]){
  const pos=(t-start+.043)*20,i=Math.floor(pos)
  if(i<0||i>=data.length)continue
  const val=k=>Number(data[k]||0)
  const at=k=>(val(k-1)+3*val(k)+val(k+1))/45
  return at(i)+(at(i+1)-at(i))*smooth(pos-i)
 }
 return 0
}
function makeActor(node,id,order){
 const {motion:o,rig}=node.userData
 if(!o||!rig||rig.length!==3)return null
 const seed=o.seed??1,f=o.sex==='f',sit=o.pose==='sit',lean=o.lean||0
 const scale=(o.height??(f?1.62:1.70))/1.7,shift=sit?.45/scale-.869:0
 const w=(o.build??1)*(f?.92:1),yaw=o.yaw||0,pitch=(o.pitch||0)-.56*lean
 const eye=.0317*(o.faceWidth??1)*(f?.964:1)*(1+sin(4.1*seed)*.044)+cos(3*seed)*.0020
 const eyeSlant=.00046+.0011*sin(seed)
 const by=-.009*cos(lean)-.585*sin(lean),bz=.94+.585*cos(lean)-.009*sin(lean)+shift
 const arms=[-1,1].map(k=>joint(o,k,w,scale,shift,lean))
 for(let j of arms)j.act=plan(j,id,o)
 const p={seed,by,bz,sy:sin(yaw),cy:cos(yaw),sp:sin(pitch),cp:cos(pitch),eye,eyeSlant,shift,arms}
 const apply=[]
 for(const mesh of node.children){
  if(!mesh.isMesh||!mesh.material?.name?.startsWith('人物 · '))continue
  // Geometry ownership is local, including when an extra clones another mesh.
  mesh.geometry=mesh.geometry.clone()
  const fn=prepare(mesh,mesh.material.name.slice(5),o,rig,p,node.userData.mouthRig)
  if(fn)apply.push(fn)
 }
 if(!apply.length)return null
 const phase=mod(seed*2.39996+order*1.325,2*PI),rate=1+.098*sin(phase*7.21)
 const kind=arms.map(j=>j.act)
 const talk=(o.mouth||0)>.12||kind.includes('present')||kind.includes('point')
 const fixed=id==='graduates',typed=kind.includes('type'),probing=kind.includes('probe')
 const cueTime=.23+1.33*(.51+.49*cos(phase+.6)),blinkPeriod=3.51+.51*sin(phase*2.4)
 const bphase=mod(phase*1.341,blinkPeriod),wave=kind.includes('wave')
 const amplitude=fixed?.38:sit?.7:1
 return t=>{
  if(node.userData.extra!==true)return
  const v=phase+t*rate,r=mod(t,5.92)
  const breath=sin(v*1.67)+.12*sin(v*3.34-.85)
  const smallMove=sin(v*1.68)*.014+sin(v*2.91)*.0067
  const glance=pulse(mod(t*rate+phase*.34,6.27),.44,1.18,2.48,3.14)
  const listen=pulse(mod(t*rate+phase,4.61),.32,.62,.67,1.074)
  let look=smallMove,tilt=sin(v*1.784)*.013
  if(fixed){
   // The rows settle at slightly different times before the shutter.
   look+=sin(phase)*.156*(1-ramp(t,cueTime,cueTime+.53))
   tilt+=.023*sin(phase)*(1-ramp(t,cueTime,cueTime+.36))
  }else if(typed){
   const paper=pulse(r,2.08,2.47,3.33,3.68)+pulse(r,4.84,5.25,5.54,5.88)
   tilt+=-.124+.238*paper
   look+=.121*paper+.022*sin(t*4.021)
  }else if(probing){
   const meter=pulse(r,2.248,2.79,3.34,3.85)
   tilt+=-.168+.069*meter-.028*listen
   look+=.448*meter-.081*pulse(r,.15,.66,1.66,2.07)
  }else if(id==='defense'&&!sit){
   const board=pulse(r,.238,1.021,2.04,2.92)+.58*pulse(r,3.49,4.03,4.42,5.1)
   look+=.607*board-.05
   tilt+=.083*board-.028*listen
  }else if(id==='visit83'){
   look+=(talk?-.45:.145)*glance
   tilt+=.033*glance-.06*listen
  }else if(id==='expo'&&talk){
   look+=.489*pulse(r,.17,.71,1.61,2.3)-.089*glance
   tilt+=.075*pulse(r,.17,.71,1.61,2.3)
  }else if(id==='welcome'){
   look+=.12*sin(v*1.24)+.106*(phase>PI?1:-1)*glance
   tilt+=.028*sin(v*2.14)-.074*listen
  }else{
   look+=(phase>PI?1:-1)*(.108+.066*cos(phase*4))*glance
   tilt-=.061*listen
   if(id==='defense'&&sit)tilt-=.209*pulse(mod(t*.951+phase,7.46),2.13,2.83,4.29,5.088)
   if(id==='inaugural'&&!sit)tilt-=.116*pulse(r,1,1.711,2.22,3.03)
  }
  // The short film gives the two gate speakers and the lead dancing
  // student separate dialogue curves. The historic scenes keep their timing.
  let syllable=0
  if(o.voice){
   syllable=spoken(o.voice,t)
   const student=o.voice==='arrive',dance=o.voice==='steps'||o.voice==='partner'
   const listen=student?pulse(t,6.83,7.4,8.18,8.89):pulse(t,2.17,2.72,3.41,4.12)
   const luggage=pulse(t,9.29,9.99,10.74,11.61)
   const respond=pulse(t,11.05,11.42,11.54,11.95)
   if(dance){
    look=.046*sin(2.6*t)
    tilt=-.355*pulse(t,2.04,2.71,3.24,3.82)+.045*sin(t*3.57)
   }else{
    look=smallMove+(student?-.05:.037)*listen+(student?.083:-.107)*luggage
    tilt=-.03*listen-.292*luggage-(student?.12:.034)*respond+.019*sin(6.12*t)
   }
   tilt+=.022*syllable
  }
  const blink=mod(t+bphase,blinkPeriod)
  p.close=pulse(blink,0,.069,.088,.19)
  if(cos(phase*4)>.37)p.close+=.71*pulse(blink,.325,.387,.40,.507)
  p.breath=breath
  p.x=amplitude*(.0071*sin(v*.892)+.0034*sin(v*1.656))
  p.y=amplitude*(.0032*sin(v*1.158)-.0044*breath)
  p.z=.0034*breath+amplitude*.0017*sin(v*.58)
  p.cy=cos(yaw+look);p.sy=sin(yaw+look);p.cp=cos(pitch+tilt);p.sp=sin(pitch+tilt)
  p.look=(1-p.close)*(.00056*sin(v*2.276)+.0014*look)
  p.brow=.00056*sin(v*1.915)+(talk?.00125*glance:0)
  p.lip=talk?(1-pulse(r,2.178,2.432,2.99,3.244))*(.00186*sin(t*22.539)+.00129*sin(t*13.21+.36)+.0009):wave?.00069*sin(v*4.3):0
  if(o.voice){
   p.lip=.0087*syllable
   p.brow+=.0012*syllable+.0015*pulse(t,1.27,1.62,2.21,2.57)
  }
  for(let j of arms)cue(j,t,phase)
  for(let fn of apply)fn(p,t)
 }
}

/** Call on the original Group before merging meshes. Only opt-in extras move.
 * update(seconds) takes an absolute time in seconds, without mutable frame state. */
export function bindMotion(group,id){
 const actors=[]
 group.traverse(node=>{
  if(node.userData?.extra!==true||!node.userData?.figure)return
  let entry=cache.get(node)
  if(!entry){
   const fn=makeActor(node,id,actors.length)
   if(fn){entry={fn};cache.set(node,entry)}
  }
  if(entry)actors.push(entry.fn)
 })
 const update=seconds=>{
  if(!Number.isFinite(seconds))return
  for(const animate of actors)animate(seconds)
 }
 update.count=actors.length
 return update
}
