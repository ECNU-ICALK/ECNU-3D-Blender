// Original 3D props for two fictional fragments. World units here are decimetres.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
function texture(w,h,paint){
 const el=document.createElement('canvas');el.width=w;el.height=h
 const c=el.getContext('2d');paint(c,w,h)
 const tex=new T.CanvasTexture(el)
 tex.anisotropy=6
 return tex
}
const letter='"Kaiti SC","STKaiti","Songti SC","Noto Serif CJK SC",serif'
function page(c,w,h){
 c.fillStyle='#e3dab7';c.fillRect(0,0,w,h)
 let a=13
 for(let i=0;i<52000;i++){
  a=(a*16807)%2147483647
  c.fillStyle=i%2?'#b47b5122':'#fffbe130';c.fillRect(a%w,(a>>7)%h,2,1)
 }
 c.strokeStyle='#9a857a88';c.lineWidth=1.5
 for(let j=151;j<723;j+=94){c.beginPath();c.moveTo(0,j);c.lineTo(w,j);c.stroke()}
 c.fillStyle='#893a29';c.font='42px '+letter;c.fillText('中 国 古 代 文 论 选',88,97)
 c.strokeStyle='#923e33';c.lineWidth=3;c.strokeRect(1014,50,123,58)
 c.fillStyle='#7e2e25';c.font='34px '+letter;c.fillText('摘 记',1032,91)
 c.fillStyle='#15314a';c.font='bold 74px '+letter;c.fillText('《诗经》',95,330)
 c.font='62px '+letter;c.fillText('温柔敦厚',341,510)
 c.font='55px '+letter;c.fillText('兴　观　群　怨',413,616)
 c.strokeStyle='#bc5436';c.lineWidth=3;c.beginPath();c.moveTo(350,532);c.quadraticCurveTo(530,514,705,531);c.stroke()
}
function table(modern){
 let clock=()=>{}
 const scene=new T.Scene(),sun=new T.DirectionalLight(0xffe0af,2.35)
 const group=new T.Group();scene.add(group)
 const fill=new T.HemisphereLight(0xc6dafa,0x8c624e,1.5)
 fill.position.set(0,0,2);sun.position.set(-3,1.5,5.2);scene.add(fill,sun)
 const material=(col,metalness=0)=>new T.MeshStandardMaterial({color:new T.Color(col).convertLinearToSRGB(),roughness:.6-metalness*.4,metalness})
 function put(g,geo,m,x,y,z){
  const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o
 }
 function block(g,w,h,d,c,x,y,z,r=0){
  return put(g,r?new RoundedBoxGeometry(w,h,d,3,r):new T.BoxGeometry(w,h,d),c?.isMaterial?c:material(c),x,y,z)
 }
 const flat=(map)=>new T.MeshBasicMaterial({map})
 const tile=(g,w,h,mat,x,y,z)=>put(g,new T.PlaneGeometry(w,h),mat,x,y,z)
 const shade=texture(256,256,c=>{
  c.filter='blur(10px)';c.fillStyle='#170e09dd';c.fillRect(29,28,204,201)
 })
 function shadow(g,w,h,x,y,z,opacity=.8){
  return tile(g,w*1.24,h*1.25,new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,opacity}),x,y,z)
 }
 const top=texture(1536,1536,(c,w,h)=>{
  c.fillStyle=modern?'#876449':'#865c3d';c.fillRect(0,0,w,h)
  let r=94,rand=()=>((r=r*16807%2147483647)/2147483647)
  for(let j=-70;j<h;j++){
   const t=.055+.043*Math.sin(j*.17)*Math.sin(j*.033)
   c.strokeStyle=rand()<.5?'rgba(34,11,9,'+rand()*.32+')':'rgba(255,198,114,'+t+')'
   c.beginPath()
   for(let x=0;x<=w;x+=30)c.lineTo(x,j+Math.sin(x*.008+j*.002)*7+Math.sin(x*.003+j*.012)*6+rand()*2)
   c.lineWidth=1+rand()*3;c.stroke()
  }
  for(let j=112;j<h;j+=335){c.fillStyle='#160d0891';c.fillRect(0,j,w,3);c.fillStyle='#cc9965a8';c.fillRect(0,j+4,w,2)}
 })
 tile(group,10,10,flat(top),0,0,0).rotation.z=-.24
 const card=new T.Group();group.add(card)
 card.rotation.z=modern?.15:-.137
 if(!modern){
  shadow(card,1.9,1.23,.1,-.063,.005)
  for(let i=0;i<27;i++){
   const b=block(card,1.9,1.21,.006,[0xb6a281,0xd8c3a4,0xb69978,0xd0b891][i%4],0,0,.004+i*.006)
   b.rotation.z=Math.sin(i*13.61)*.014+i*.0014
  }
  tile(card,1.9,1.21,flat(texture(1200,768,page)),0,0,.165)
  for(const x of [-.82,-.3,.28,.7]){
   const staple=put(card,new T.TorusGeometry(.035,.004,8,32),material(0xcead74,.45),x,.61,.151);staple.rotation.y=1.57
  }
  const pen=new T.Group();group.add(pen)
  pen.position.set(1.247,-.25,.092);pen.rotation.z=-.46
  shadow(pen,.19,1.88,.032,-.01,-.081)
  const brass=material(0xfec479,.42)
  for(const [r,R,y,len,c]of[[.062,.03,.72,.18,0x132925],[.066,.062,.197,.89,0x0a2324],[.087,.087,-.54,.57,0x182623],[.089,.089,-.275,.033,brass],[.084,.068,-.837,.061,brass],[.084,.084,-.351,.01,brass]]){
   put(pen,new T.CylinderGeometry(R,r,len,32),c.isMaterial?c:material(c,.14),0,y,0)
  }
  block(pen,.027,.43,.018,brass,0,-.593,.091,.008)
  const book=new T.Group();group.add(book);book.rotation.z=.264;book.position.set(-2.07,.08,0)
  shadow(book,1.61,2.76,.14,-.11,.004)
  block(book,1.62,2.72,.282,0xddd0ae,0,0,.149,.016);block(book,1.67,2.78,.06,0x244043,0,0,.314,.014)
  for(let k=0;k<3;k++)block(book,1.56,.009,.002,0xc5a465,0,.79+.039*k,.35)
 }else{
  shadow(card,2.51,3.37,.135,-.054,.008)
  block(card,2.48,3.3,.204,0xdfd1b2,0,0,.114,.028)
  block(card,2.54,3.36,.05,0x245155,0,0,.247,.022)
  const note=texture(1360,1800,(c,w,h)=>{
   c.fillStyle='#e1d6ba';c.fillRect(0,0,w,h);c.fillStyle='#346760'
   c.fillRect(w/2-24,0,48,h)
   c.fillStyle='#8d3434';c.fillRect(28,0,3,h)
   for(let j=0;j<33;j++){c.fillStyle='#507b8b88';c.fillRect(40,45+j*53,590,2);c.fillRect(724,45+j*53,580,2)}
   c.fillStyle='#1b3843';c.font='62px '+letter;c.fillText('周五回中北',146,749);c.fillText('带上那本书！',101,851)
   c.strokeStyle='#953029';c.lineWidth=5;c.beginPath();c.ellipse(298,732,228,81,-.07,0,Math.PI*2);c.stroke()
  })
  tile(card,2.44,3.28,flat(note),0,0,.274)
  const phone=new T.Group();group.add(phone);phone.position.set(.18,-.24,.287);phone.rotation.z=-.31
  shadow(phone,.923,1.925,.13,-.088,.001)
  block(phone,.93,1.915,.356,0x192429,0,0,.181,.167)
  block(phone,.917,1.886,.196,0x909ea3,0,0,.241,.092)
  block(phone,.85,1.82,.16,0x1f2933,0,0,.312,.079)
  block(phone,.747,.818,.027,0x090d11,0,.381,.401,.013)
  for(let i=-2;i<=2;i++)block(phone,.024,.027,.01,0x030505,.042*i,.836,.396,.004)
  const face=texture(576,618,(c,w,h)=>{
   c.fillStyle='#c1d2a5';c.fillRect(0,0,w,h)
   c.fillStyle='#13252b'
   for(let i=0;i<4;i++)c.fillRect(26+i*17,50-i*9,11,18+i*9)
   c.beginPath();c.moveTo(0,83);c.lineTo(w,83);c.lineWidth=4;c.stroke()
   c.font='bold 47px monospace';c.fillText('16:35',219,60)
   c.fillRect(471,24,67,31);c.fillRect(536,31,12,17)
   c.textAlign='center';c.font='bold 60px sans-serif';c.fillText('正在通话',w/2,182)
   c.font='bold 106px sans-serif';c.fillText('室友',w/2,349);c.font='51px monospace';c.fillText('00:08',w/2,447)
   c.fillStyle='#293838';c.fillRect(0,514,w,110);c.fillStyle='#c1d2a5';c.font='50px sans-serif';c.fillText('选项',84,578);c.fillText('挂断',470,578)
   for(let i=0;i<h;i+=4){c.fillStyle='#28543624';c.fillRect(0,i,w,2)}
  })
  let shown=-1
  clock=sec=>{
   const t=Math.floor(8+sec)
   if(shown===t)return
   const c=face.image.getContext('2d')
   c.fillStyle='#c1d2a5';c.fillRect(126,379,330,92)
   c.fillStyle='#13252b';c.font='51px monospace';c.fillText('00:'+String(t).padStart(2,'0'),288,447)
   c.fillStyle='#28543624';for(let j=380;j<471;j+=4)c.fillRect(126,j,330,2)
   face.needsUpdate=true;shown=t
  }
  tile(phone,.705,.757,flat(face),0,.38,.418)
  for(let row=0;row<5;row++)for(let col=-1;col<=1;col++){
   const x=.26*col,y=-.116-row*.16
   block(phone,.234,.123,.066,row===0?(col===1?0xaf5146:col===-1?0x41916a:0x98a2a1):0x485461,x,y,.401,.029)
   if(row>0)tile(phone,.164,.092,flat(texture(130,80,c=>{c.fillStyle='#485461';c.fillRect(0,0,130,80);c.fillStyle='white';c.font='59px Arial';c.textAlign='center';c.fillText('123456789*0#'[3*(row-1)+col+1],65,62)})),x,y,.435)
  }
 }
 const sunmap=texture(1024,1024,c=>{
  c.filter='blur(24px)';c.fillStyle='#160f0b';c.fillRect(0,0,400,1024);c.fillRect(713,0,355,1024);c.fillRect(520,0,48,1024);c.fillRect(-20,243,1084,72)
  for(let i=0;i<38;i++){c.beginPath();c.ellipse(292+Math.sin(11*i)*166,360+295*Math.cos(i*5),88,26,i*.41,0,6.283);c.fill()}
 })
 const g=tile(scene,10,10,new T.MeshBasicMaterial({map:sunmap,transparent:true,depthWrite:false,opacity:.49}),-.24,.29,.85)
 g.rotation.z=-.46
 const cam=new T.PerspectiveCamera(36,1,.03,30)
 return (u,engine)=>{
  clock(u)
  const s=u/7
  const x=modern?.29:-.04,y=modern?-.15:0,z=modern?.38:.16
  const p=[x+(modern?.72:-.72)*(1-s)-.36*s,y-2.64+s*.92,z+2.24+.36*s]
  const target=[x+(modern?-.4*(1-s):0),y,z]
  const a=target[0]-p[0],b=target[1]-p[1],c=z-p[2],focus=Math.hypot(a,b,c)
  const pose={x:p[0],y:p[1],z:p[2],pitch:Math.atan2(c,Math.hypot(a,b)),yaw:Math.atan2(a,b),fov:(modern?35:34)-s*6,focus,year:2026,scene}
  cam.up.set(0,0,1);cam.position.set(...p);cam.lookAt(...target);g.position.x=-.74+s*.38;g.position.y=.29+Math.sin(u*1.6)*.02
  const venue={cam,scene,inside:true,shadowRefresh:false,inverse:new T.Matrix4(),hole:new T.Vector4(),deep:.89}
  engine.time(116+u);engine.draw({...pose,venue,t:116+u})
  return pose
 }
}
export function createTable(engine){
 let earlier,phone
 return (sec,mobile=false)=>(mobile?(phone??=table(true)):(earlier??=table(false)))(sec,engine)
}
