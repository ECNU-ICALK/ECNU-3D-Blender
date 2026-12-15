import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export const V=(...a)=>new T.Vector3(...a),PI=Math.PI,TAU=2*PI
export const sat=x=>Math.max(0,Math.min(1,x))
export function step(a,b,t){const u=sat((t-a)/(b-a));return u*u*(3-2*u)}
export const mat=(color,metalness=0,roughness=.44,props={})=>new T.MeshStandardMaterial({color,metalness,roughness,...props})
export const glow=(color,b=1)=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(b),toneMapped:false})
export function rng(seed=7487){return ()=>((seed=seed*16807%2147483647)/2147483647)}
export function add(parent,o,x=0,y=0,z=0){o.position.set(x,y,z);parent.add(o);return o}
export const group=(parent,...p)=>add(parent,new T.Group(),...p)
export function mesh(p,g,m,...xyz){let o=add(p,new T.Mesh(g,m),...xyz);o.castShadow=!m.transparent;o.receiveShadow=true;return o}
export function box(p,m,x,y,z,w,h,d,r=0){
 return mesh(p,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)
}
export function cylinder(p,m,x,y,z,r,h,dim='y',n=32){
 let o=mesh(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z)
 if(dim==='x')o.rotation.z=-PI/2
 if(dim==='z')o.rotation.x=PI/2
 return o
}
export function torus(p,m,x,y,z,r,w,dim='z'){
 let o=mesh(p,new T.TorusGeometry(r,w,8,44),m,x,y,z)
 if(dim==='x')o.rotation.y=PI/2
 if(dim==='y')o.rotation.x=PI/2
 return o
}
export function tube(p,m,pts,r=.035,steps=36){
 return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),steps,r,9,false),m)
}
export function plane(p,m,x,y,z,w,h,floor=false){
 const o=mesh(p,new T.PlaneGeometry(w,h),m,x,y,z);o.castShadow=false
 if(floor)o.rotation.x=-PI/2
 return o
}
export function canvas(w,h,op){
 const c=document.createElement('canvas');c.width=w;c.height=h
 op(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
export function tag(p,words,color,x,y,z,w,h,floor=false,align='center'){
 const W=Math.round(144*w/h)
 const map=canvas(W,144,(g,W,H)=>{
 g.fillStyle=color;g.font='600 96px "SF Mono", "PingFang SC", monospace'
 g.textAlign=align;g.textBaseline='middle';g.fillText(words,align==='center'?W/2:0,74,W-8)
 })
 return plane(p,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}),x,y,z,w,h,floor)
}
export function paperTexture(g,w,h,col='#e9ce99',wood=false){
 let rand=rng(991)
 g.fillStyle=col;g.fillRect(0,0,w,h)
 for(let i=0;i<w*h/7;i++){
  let x=rand()*w,y=rand()*h
  g.strokeStyle=rand()>.6?'rgba(255,244,192,.17)':'rgba(36,14,5,.17)';g.lineWidth=rand()*1.2
  g.beginPath();g.moveTo(x,y);g.lineTo(x+rand()*3.2,y+rand()*2-1);g.stroke()
 }
 if(wood)for(let i=0;i<2000;i++){
  const y=rand()*h,hi=Math.sin(y*.06)*12+12*Math.sin(.012*y)
  g.strokeStyle=rand()>.45?'rgba(255,193,96,.087)':'rgba(26,4,0,.175)';g.lineWidth=rand()*1.6
  g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.33,y+hi,w*.66,y-hi,w,y);g.stroke()
 }
}
export function wood(base='#543027'){
 const map=canvas(768,384,(g,w,h)=>paperTexture(g,w,h,base,true))
 return mat('#fff',.01,.35,{map,bumpMap:map,bumpScale:.04})
}
export function halo(p,x,y,z,col,size,opacity=.35){
 let t=canvas(96,96,(g,w,h)=>{
  const a=g.createRadialGradient(48,48,0,48,48,48)
  a.addColorStop(0,'#fff');a.addColorStop(.14,'#ffffffa0');a.addColorStop(.53,'#ffffff26');a.addColorStop(1,'#ffffff00');g.fillStyle=a;g.fillRect(0,0,w,h)
 })
 const o=new T.Sprite(new T.SpriteMaterial({map:t,color:col,opacity,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}))
 o.scale.setScalar(size);return add(p,o,x,y,z)
}
export function spot(s,p,target,col,power,angle=.72,shadow=false){
 const o=add(s,new T.SpotLight(col,power,0,angle,.68,2),...p);o.target=add(s,new T.Object3D(),...target)
 if(shadow){
  o.castShadow=true;o.shadow.mapSize.set(2048,2048);o.shadow.camera.near=.8;o.shadow.camera.far=72;o.shadow.bias=-.00015;o.shadow.normalBias=.007
 }
 return o
}
export function setup(env,F=36,chroma='#0a171a',intensity=.34){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(F,1920/900,.04,220)
 scene.background=new T.Color(chroma);scene.fog=new T.FogExp2(chroma,.024);scene.environment=env;scene.environmentIntensity=intensity
 add(scene,new T.HemisphereLight(0xbddce3,0x433029,.36))
 function eye(pos,look,roll=0){
  camera.position.set(...pos);camera.lookAt(...look);camera.rotateZ(roll)
 }
 return{scene,camera,eye}
}
export function lights(scene){
 spot(scene,[-5,9,5],[0,0,0],0xffcd91,330,.68,true)
 spot(scene,[5,6,-6],[1,0,0],0x77d8ff,370,.8)
 spot(scene,[2,2,8],[0,0,0],0xffe8bd,50,.95)
}
export function table(p,col='#4e3023'){return box(p,wood(col),0,-.45,0,65,.9,36,.15)}
