// 迎新，2026 年。两位匿名成年学生均为虚构，动作与行李为剧情设计。
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {figure} from '../sets/figure.js'
import {bindMotion} from '../sets/lifeMotion.js'
import {gateInfo} from '../gate.js'
import {shade} from './set.js'
const rot=Math.PI/2+.286,C=Math.cos(rot),S=Math.sin(rot)
const ramp=(t,a,b)=>{const f=Math.min(1,Math.max(0,(t-a)/(b-a)));return f*f*(3-2*f)}
const vec=(...p)=>new T.Vector3(...p)
// Reuse the figure solver to build absolute arm keyframes. Keep the moving
// facial and torso channels from bindMotion, mixing only the two sleeve spans.
function gesture(guide){
 const keys=[
  {R:[-.284,-.123,.877],Rdir:[-.1,-.46,-.88],L:[.292,-.104,.857]},
  {R:[-.423,-.36,1.134],Rdir:[-.12,-1,-.13],L:[.226,-.425,.94]},
  {R:[-.472,-.396,1.425],Rdir:[-.16,-.67,.76],L:[.181,-.49,1.04]}
 ].map(key=>figure({...guide.userData.motion,...key}))
 const segments=[],restore=[]
 for(const o of guide.children){
  const tag=o.material.name.slice(5),rig=guide.userData.rig
  for(const j of [0,1]){
   const from=(rig[j][tag]||0)*3,to=(rig[j+1][tag]||0)*3
   if(to<=from)continue
   for(const channel of ['position','normal']){
    const a=o.geometry.attributes[channel],poses=keys.map(key=>key.children.find(m=>m.name===o.name).geometry.attributes[channel].array.slice(from,to))
    const rest=a.array.slice(from,to)
    restore.push(()=>a.array.set(rest,from))
    segments.push((t)=>{
     const part=j?ramp(t,9.45,10.65):ramp(t,5.45,6.82),slot=Math.min(2,Math.floor(part*3))
     const left=poses[slot],right=poses[slot+1]||(j?rest:a.array),mix=3*part-slot
     const offset=right===a.array?from:0
     for(let i=0;i<left.length;i++)a.array[from+i]=left[i]*(1-mix)+right[offset+i]*mix
     a.addUpdateRange(from,to-from);a.needsUpdate=true
    })
   }
  }
 }
 return (t,move)=>{for(const reset of restore)reset();move(t);for(const mix of segments)mix(t)}
}
function build(low){
 const root=new T.Group(), gate=gateInfo(2026)
 root.name='同学，这边！'
 root.rotation.z=rot;root.position.set(gate.x+13*S,gate.y-13*C,.075)
 const attach=(g,n,x,y,z,r=0)=>{g.add(n);n.position.set(x,y,z);n.rotation.z=r;return n}
 const box=(g,col,x,y,z,a,b,c,r=.005)=>{
  const geo=r?new RoundedBoxGeometry(a,b,c,2,r):new T.BoxGeometry(a,b,c)
  return attach(g,new T.Mesh(geo,new T.MeshStandardMaterial({color:col})),x,y,z)
 }
 const strap=(g,col,pts,r)=>{
  const curve=new T.CatmullRomCurve3(pts.map(p=>vec(...p)))
  g.add(new T.Mesh(new T.TubeGeometry(curve,20,r,8),new T.MeshStandardMaterial({color:col})))
 }
 const learner=attach(root,figure({name:'新生',sex:'f',seed:8,age:19,detail:2,style:'shirt',sleeves:'short',height:1.65,coat:0xc6e1ed,pants:0x364965,hair:'bun',hairColor:0x332520,smile:.56,mouth:.01,voice:'arrive',lean:.02,yaw:-.14,pitch:.063,
 R:[-.263,-.436,1.015],Rgrip:'hold',rail:true,Rdir:[-.314,-.95,0]}),-.58,-.08,0,1.89)
 const guide=attach(root,figure({name:'迎新志愿者',seed:11,age:21,detail:2,style:'shirt',sleeves:'short',height:1.74,coat:0xbe3239,pants:0x293a4f,hair:'side',hairColor:0x29201d,smile:.75,mouth:.038,voice:'answer',lean:.045,yaw:-.14,pitch:-.042,
 R:[-.415,-.285,1.719],Rgrip:'open',Rdir:[-.11,-.12,.99],L:[.132,-.534,1.036],Lgrip:'rest',Ldir:[.01,-1,-.33]}),.56,.11,0,-1.25)
 learner.userData.extra=guide.userData.extra=true
 const move=bindMotion(root,'welcome'),reach=gesture(guide)
 const motion=t=>reach(t,move)
 const navy=0x233b4d,trim=0xeee3be
 box(learner,navy,0,.185,1.173,.355,.215,.469,.083)
 box(learner,0x477586,0,.272,1.106,.305,.122,.231,.045)
 box(learner,0xc29e66,0,.334,1.14,.09,.008,.046)
 for(const k of [-1,1]){
  strap(learner,navy,[[k*.1,.238,1.34],[k*.135,.03,1.428],[k*.114,-.091,1.38],[k*.13,-.094,1.21],[k*.166,.024,1.064],[k*.134,.184,1.01]],.022)
  strap(guide,trim,[[k*.068,.01,1.45],[k*.087,-.094,1.417],[k*.092,-.137,1.369],[k*.069,-.17,1.3],[k*.02,-.168,1.211]],.0067)
  strap(learner,0xb09671,[[k*.115,.249,1.39],[k*.157,.243,1.351],[k*.176,.243,1.245],[k*.176,.243,1.049]],.0037)
  box(learner,0x637375,k*.16,.248,1.33,.014,.012,.03)
  box(learner,0x455869,k*.118,-.11,1.325,.035,.018,.033)
  box(learner,0x243e51,k*.118,-.12,1.325,.021,.005,.02)
 }
 strap(learner,navy,[[-.052,.17,1.389],[-.041,.17,1.433],[0,.17,1.441],[.042,.17,1.433],[.052,.17,1.389]],.008)
 box(guide,0xb2a88e,0,-.172,1.21,.028,.011,.02)
 box(guide,0xf6f1df,0,-.167,1.166,.102,.012,.083)
 box(guide,0xa5252f,0,-.174,1.183,.092,.002,.026,0)
 const card=document.createElement('canvas')
 card.width=512;card.height=128
 const brush=card.getContext('2d')
 brush.fillStyle='#a1242f';brush.fillRect(0,0,512,128)
 brush.fillStyle='#fff8ee';brush.font='bold 81px sans-serif';brush.textAlign='center';brush.fillText('迎新志愿者',256,92)
 const tag=new T.CanvasTexture(card)
 tag.colorSpace=T.SRGBColorSpace
 const badge=attach(guide,new T.Mesh(new T.PlaneGeometry(.091,.025),new T.MeshStandardMaterial({map:tag})),0,-.176,1.183)
 badge.rotation.x=Math.PI/2
 for(let k=0;k<2;k++)box(guide,navy,0,-.175,1.157-k*.012,.063-k*.013,.002,.004,0)
 const bag=attach(root,new T.Group(),0,-.19,0)
 for(const k of [-1,1]){
  for(const j of [-1,1])box(bag,navy,k*.176,j*.09,.043,.042,.055,.085,.02)
  box(bag,0xc5c8be,k*.128,0,.833,.019,.017,.355)
 }
 box(bag,navy,0,0,1.015,.292,.032,.029,.013)
 box(bag,0xda8436,0,0,.381,.426,.267,.619,.049)
 box(bag,0x763a26,0,0,.38,.429,.021,.621,.006)
 for(let j=-3;j<=3;j++)box(bag,0xe59946,j*.05,-.134,.381,.019,.012,.508,.005)
 box(bag,trim,.096,-.144,.49,.128,.009,.074).rotation.y=.21
 box(bag,0x194c50,.096,-.15,.49,.116,.005,.06).rotation.y=.21
 // Keep the new actors in their own lit layer. A close orthographic shadow
 // map resolves the lashes, the cast of the chin and the luggage handle.
 const materials=new Map()
 root.traverse(o=>{
  if(!o.isMesh)return
  o.castShadow=o.receiveShadow=true
  if(!materials.has(o.material))materials.set(o.material,shade(o.material.clone(),o.material.name||'prop'))
  o.material=materials.get(o.material)
 })
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.11,1780)
 const x0=root.position.x,y0=root.position.y,z0=root.position.z
 root.position.set(0,0,0);root.rotation.z=0
 const inverse=new T.Matrix4().makeRotationZ(rot).setPosition(x0,y0,z0).invert()
 scene.add(root)
 const sky=new T.HemisphereLight(0xe1eaff,0xd6beaf,1.32)
 sky.position.set(0,0,1)
 const sun=new T.DirectionalLight(0xffedcf,2.08)
 sun.position.set(-3.5,-2.07,4.07)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{near:.35,far:15,left:-1.85,right:1.85,bottom:-1.5,top:2.2})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.setScalar(low?1024:2048)
 sun.shadow.bias=-.00019;sun.shadow.normalBias=.0023
 const bounce=new T.DirectionalLight(0xffe1c4,.63)
 bounce.position.set(1,-2.5,1.13)
 const rim=new T.DirectionalLight(0xffedcf,1.21);rim.position.set(2,3.4,2.72)
 scene.add(sky,sun,sun.target,bounce,rim)
 const floor=new T.Mesh(new T.PlaneGeometry(5,5),new T.ShadowMaterial({opacity:.44,depthWrite:false}))
 floor.position.z=.003;floor.receiveShadow=true;scene.add(floor)
 const contact=new T.ShaderMaterial({depthWrite:false,transparent:true,
  vertexShader:'varying vec2 P;void main(){P=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 P;void main(){gl_FragColor=vec4(.068,.043,.028,.64*(1.-smoothstep(.07,.50,length(P))));}'})
 for(const actor of [learner,guide]){
  for(const k of [-1,1])attach(actor,new T.Mesh(new T.PlaneGeometry(.316,.475),contact),.107*k,-.057,.005)
 }
 attach(bag,new T.Mesh(new T.PlaneGeometry(.83,.5),contact),0,0,.005)
 return {x0,y0,z0,motion,cam,venue:{inverse,scene,cam,hole:new T.Vector4(),shadowRefresh:true,inside:false,deep:0}}
}
export function createHand(engine){
 let cast
 return function draw(sec){
  const {x0,y0,z0,motion,cam,venue}=cast??=build(engine.low)
  const t=Math.min(14,Math.max(0,sec)),portrait=innerWidth<innerHeight
  motion(t)
  let a,b,c,u,v,h,fov
  if(t<4.8){
   const k=ramp(t,0,6)
   ;[a,b,c,u,v,h,fov]=[1.12-.24*k,-1.15,1.5,-.463,-.08,1.358,portrait?35:33]
  }else if(t<9.45){
   const k=ramp(t,4.8,10)
   ;[a,b,c,u,v,h,fov]=[-1.21+.34*k,-1.362,1.418,portrait?.363:.415,.115,1.493,portrait?38:30]
  }else{
   const k=ramp(t,9.45,13.8)
   ;[a,b,c,u,v,h,fov]=[-.084+.12*k,-2.5-1.04*k,.51,.0,0,1.39,portrait?56:67]
  }
  const x=x0+a*C-b*S,y=y0+a*S+b*C
  const dx=(u-a)*C-(v-b)*S,dy=(u-a)*S+(v-b)*C
  const p={x,y,z:c,yaw:Math.atan2(dx,dy),pitch:Math.atan2(h-c,Math.hypot(dx,dy)),fov,focus:Math.hypot(dx,dy,h-c),year:2026,t:313+t}
  engine.time(p.t)
  cam.position.set(a,b,c-z0);cam.rotation.set(Math.PI/2+p.pitch,0,-p.yaw-rot,'ZXY')
  venue.deep=t<9.45?.94:.11
  engine.draw({...p,venue})
  return p
 }
}
