// SPDX-License-Identifier: MIT
// Staged impressions of the 1999 Shanghai outreach and year change.
// The municipal number was publicized across Shanghai. No recording,
// street layout, airport clock or specific model of aircraft is reproduced.
import * as T from 'three'
import {V,PI,TAU,step,add,group,mesh,box,cylinder,torus,tube,plane,canvas,mat,spot,setup,halo,wood,rng,paperTexture} from './kit.js'
const {cos,sin}=Math
const red=mat('#942619',.07,.36),black=mat('#12191c',.24,.31),chrome=mat('#ccd2cb',.88,.29),ivory=mat('#eedabb',.09,.34)
const font='"PingFang SC","Microsoft Yahei","Noto Sans CJK SC",sans-serif'
function text(g,x,y,t,n,c,face=font,weight=600){
 g.fillStyle=c;g.textBaseline='middle';g.textAlign='center'
 g.font=weight+' '+n+'px '+face;g.fillText(t,x,y)
}
function paint(texture,light=0) {
 return mat('#ffffff',0,.65,{map:texture,emissive:new T.Color('#fff'),emissiveMap:texture,emissiveIntensity:light})
}
function banner(p,x,y,z,w,h,t,back,ink,size=.66,em=.14){
 const map=canvas(Math.min(1776,Math.round(196*w/h)),196,(g,W,H)=>{
  g.fillStyle=back;g.fillRect(0,0,W,H)
  text(g,W/2,H*.5,t,H*size,ink)
 })
 return plane(p,paint(map,em),x,y,z,w,h)
}
function phone(p) {
 const r=group(p,-2.49,.009,-.33)
 r.rotation.y=.21
 const polymer=mat('#c4b696',0,.47)
 const panel=group(r,0,.614,0);panel.rotation.x=.227
 box(r,black,0,.106,0,3.1,.2,4.17,.087)
 for(let n=0;n<6;n++){
  const y=.214-n*.022
  box(r,polymer,0,y+.079*(-n+5),-1.724+.7*n,3.13,.69-.071*n,.79,.088)
 }
 box(panel,polymer,0,0,0,3.18,.28,4.24,.123)
 box(panel,ivory,0,.175,0,3.189,.33,4.247,.149)
 box(panel,polymer,0,.335,.633,2.30,.023,2.574,.034)
 box(panel,ivory,0,.349,.633,2.26,.02,2.535,.03)
 const dial=canvas(561,720,(g,w,h)=>{
  g.fillStyle='#383f42';g.fillRect(0,0,w,h)
  for(let k=0;k<12;k++){
    const x=187*(k%3),y=180*Math.floor(k/3)
    g.fillStyle=k>8?'#a5532e':'#ebdcb9';g.fillRect(x+6,y+6,175,168)
    text(g,x+94,y+92,'123456789*0#'[k],123,k>8?'#fff5de':'#343c39','Arial')
  }
 })
 for(let k=0;k<12;k++){
  const x=(k%3-1)*.588,z=(Math.floor(k/3)-1.5)*.499+.656
  box(panel,black,x,.36,z,.556,.054,.476,.022)
  box(panel,k<9?ivory:red,x,.43,z,.522,.16,.434,.044)
  const m=dial.clone();m.repeat.set(.30,.222);m.offset.set((k%3+.05)/3,1-(Math.floor(k/3)+.94)/4)
  plane(panel,paint(m),x,.512,z,.448,.356,true)
 }
 box(panel,black,0,.33,-1.322,2.85,.08,1.18,.036)
 for(let s of [-1,1]) box(panel,ivory,1.067*s,.514,-1.32,.932,.384,1.304,.16)
 const h=group(panel,0,.93,-1.27)
 box(h,red,0,.088,-.04,3.924,.493,.85,.224)
 box(h,red,0,-.076,-.053,2.59,.27,.71,.13)
 for(let s of [-1,1]){
   box(h,red,1.572*s,-.055,0,.973,.773,1.223,.288)
   cylinder(h,black,1.572*s,-.414,0,.436,.108)
   cylinder(h,red,1.572*s,-.454,0,.48,.108)
   for(let k=0;k<4;k++)box(h,black,s*1.953,-.178,-.258+.155*k,.018,.066,.104,.008)
 }
 const coil=[[-1.81,.826,-1.18],[-2.21,.754,-1.05],[-2.258,.235,-.912]]
 for(let j=0;j<410;j++){
  const a=3.83*j/409,b=j*.56
  coil.push([-2.232-.549*sin(a)+.126*cos(b),.165+.126*sin(b),-.771+3.37*j/409])
 }
 coil.push([-1.66,.137,2.622],[-1.29,.17,2.375],[-1.391,.42,1.887])
 tube(r,black,coil,.039,760)
 tube(r,black,[[-1.13,.23,-2.03],[-1.486,.21,-2.633],[-4.91,.12,-3.7],[-5.39,-1,-4.12]],.044)
 const led=mat('#ec4736',.21,.18,{emissive:0xff2a14})
 cylinder(panel,led,1.301,.355,.029,.081,.044)
 const flash=halo(panel,1.301,.412,.029,'#ff4f22',.654)
 const shadow=canvas(128,128,(g,w,h)=>{
   let c=g.createRadialGradient(w/2,h/2,25,w/2,h/2,62)
   c.addColorStop(0,'#050905');c.addColorStop(1,'#0000');g.fillStyle=c;g.fillRect(0,0,w,h)
 })
 plane(r,mat('#30302b',0,1,{map:shadow,transparent:true,opacity:.72,depthWrite:false}),.012,.002,0,5.944,6.822,true)
 return t=>{
   const f=(1+cos(16*t))*.5*step(.12,.86,sin(3.5*t))
   led.emissiveIntensity=.31+7*f;flash.material.opacity=.106+.5*f
 }
}
function brochure(scene){
 const leaflet=canvas(855,1180,(g,w,h)=>{
  paperTexture(g,w,h,'#f7edd2')
  const ink='#123449',verm='#922e21'
  g.fillStyle=ink;g.fillRect(0,0,w,152)
  text(g,428,77,'上 海 市　·　咨 询 资 料',54,'#f4dca9')
  text(g,428,281,'计 算 机',108,ink)
  text(g,423,470,'2000',246,verm,'Georgia',700)
  text(g,428,637,'年 问 题',116,ink)
  g.strokeStyle=verm;g.lineWidth=5;g.strokeRect(78,766,w-156,337)
  text(g,428,842,'市 咨 询 热 线',60,verm)
  text(g,427,992,'82000',173,verm,'Arial')
  for(let j=0;j<3;j++){g.fillStyle=ink;g.fillRect(0,h-38-j*12,w,j===2?2:5)}
 })
 const letters=group(scene,2.061,0,.38);letters.rotation.y=-.135
 for(let j=0;j<6;j++){
  let sheet=group(letters,(j-5)*.068,.012+.033*j,0)
  sheet.rotation.y=.06*j-.294
  box(sheet,j%2?ivory:mat('#bca88a'),0,.008,0,3.31,.029,4.62,.007)
  plane(sheet,paint(leaflet),0,.025,0,3.306,4.61,true)
  for(let k=0;k<2;k++)box(sheet,chrome,-1.574,.034,-1.188+2.38*k,.022,.014,.186)
 }
 const pen=group(scene,4.329,.125,1.423);pen.rotation.y=.232
 cylinder(pen,black,0,0,0,.098,2.702,'z')
 for(let z of [-1.34,-.43,.026,1.247])cylinder(pen,chrome,0,0,z,.105,.045,'z')
 cylinder(pen,mat('#0f4153'),0,0,-.902,.118,.96,'z')
 box(pen,chrome,0,.126,-.877,.064,.048,.78,.02)
 mesh(pen,new T.ConeGeometry(.093,.421,24),chrome,0,0,1.534).rotation.x=PI/2
}
function street(env){
 const {scene,camera,eye}=setup(env,32,'#395357',.497)
 scene.fog.density=.013
 box(scene,wood('#995c37'),0,-.24,0,18.5,.46,8.94,.096)
 const bark=wood('#5b4635'),stone=mat('#ad967d',.02,.71),dark=mat('#162730',.436,.297),leaf=mat('#1e4030',.01,.61)
 box(scene,stone,0,-10,-14,86,1,44)
 box(scene,mat('#7e4e30'),0,9,-27,82,47,3)
 for(let j=-3;j<4;j++){
  const x=j*10
  box(scene,stone,x,5,-24.396,.847,39,1.096)
  box(scene,dark,x+5,1,-24.198,9.317,23,.766)
  for(let k=1;k<5;k++)box(scene,black,x+2*k,0,-23.625,.17,22,.318)
  for(let k=0;k<5;k++)box(scene,black,x+5,-5+k*4,-23.645,9.302,.248,.327)
  box(scene,stone,x+5,8.032,-23.3,10,1.666,2.718)
 }
 box(scene,red,-3.7,4.441,-23.1,29,4.4,.521)
 banner(scene,-3.7,4.441,-22.808,28.783,4.376,'新 华 书 店','#7b2718','#ffdf98',.77,.44)
 const R=rng(1144)
 for(const s of [-1,1]){
  const x=s*12
  cylinder(scene,bark,x,-.2,-15,.635,20)
  for(let i=0;i<7;i++){
   tube(scene,bark,[[x,3,-15],[x+s*(R()-.55),6,-14.7],[x+(R()-.5)*8,10,-15+4*R()]],.22,9)
  }
  for(let i=0;i<56;i++)mesh(scene,new T.IcosahedronGeometry(.46+R()*1.74,0),leaf,x+(R()-.5)*15,8+7*R(),-15+7*R())
 }
 const placard=group(scene,2.399,.01,-3.208);placard.rotation.y=-.183
 box(placard,wood('#824b2c'),0,.081,0,7.51,.159,.551,.062)
 box(placard,ivory,0,1.259,0,7.34,2.257,.169,.05)
 const art=canvas(1440,440,(g,w,h)=>{
  paperTexture(g,w,h,'#f9edcf')
  g.fillStyle='#8d291c';g.fillRect(0,0,w,161)
  text(g,w/2,82,'上 海 市　　计 算 机  2 0 0 0  年 问 题',59,'#fff4d3')
  text(g,w/2,299,'现 场 咨 询',167,'#273840')
 })
 plane(placard,paint(art,.07),0,1.26,.093,7.271,2.21)
 for(let s of [-1,1])cylinder(placard,chrome,3.41*s,2.23,.099,.058,.034,'z')
 for(let i=0;i<3;i++){
  let bs=group(scene,-6.47,.039+i*.326,-1.227);bs.rotation.y=.143*i
  box(bs,ivory,0,.149,0,2.996,.291,4.671,.022)
  for(let d of [0,.301])box(bs,mat(i===1?'#763626':'#254754'),0,d,0,3.023,.035,4.722,.01)
 }
 const cup=group(scene,5.676,0,-.097)
 cylinder(cup,ivory,0,.982,0,.694,1.953)
 torus(cup,mat('#182467'),0,1.957,0,.696,.038,'y')
 cylinder(cup,mat('#7e3d19'),0,1.963,0,.648,.01)
 torus(cup,ivory,.699,1.09,0,.48,.092)
 const ring=phone(scene)
 brochure(scene)
 spot(scene,[-5.6,9.3,5.3],[0,.212,.508],0xffdb92,248,.966,true)
 spot(scene,[7,7,-4],[0,.331,.5],0x92d8ff,192,1.03)
 spot(scene,[-5,14,-8],[0,5,-23],0xffce95,385,1.19)
 add(scene,new T.DirectionalLight(0xffdaaa,.43),-4,9,17)
 function update(u,t){
  const f=.27*u+.73*step(0,1,u)
  ring(t)
  eye([-2.64+3.648*f,2.79+7.862*f,12.64-7.726*f],[.05+.631*f,1.818-1.847*f,-2.584+3.449*f],-.027+.054*f)
 }
 update(0,0)
 return {scene,camera,update}
}
export function create(id,env){return id==='hotline'?street(env):terminal(env)}

function airliner(s){
 const jet=group(s,0,-2.446,-43.3);jet.rotation.y=-.108
 const skin=mat('#e8e5dc',.289,.293),navy=mat('#123863',.29,.291),azure=mat('#309695',.318,.274),tire=mat('#0d1620',.02,.89)
 const paint=mat('#d3e7e6',.061,.29,{emissive:0x9a6f3f,emissiveIntensity:2.7})
 // Smooth swept shell with a raised tail cone and a rounded nose.
 const ribs=[[-17.94,.054,1.175],[-16.6,.395,1.11],[-12.42,1.668,.272],[-10,1.91,.031],[-8,1.962,0],[11,1.962,0],[12.62,1.922,-.038],[13.86,1.768,-.118],[14.84,1.526,-.23],[15.78,1.144,-.386],[16.72,.875,-.486],[17.3,.498,-.514],[17.579,.22,-.508],[17.65,.015,-.51]]
 function stripe(a0,a1,m,offset){
   const verts=[],faces=[],n=32
   for(let j=0;j<ribs.length;j++){
    const [x,r,y]=ribs[j]
    for(let i=0;i<=n;i++){
     let a=a0+(a1-a0)*i/n;verts.push(x,y+sin(a)*(r+offset),cos(a)*(r+offset))
     if(!j||!i)continue
     const t=verts.length/3-1
     faces.push(t-n-2,t-1,t,t-n-2,t,t-n-1)
    }
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(faces);g.computeVertexNormals()
   mesh(jet,g,m)
 }
 stripe(0,TAU,skin,0);stripe(-.245,-.11,navy,.026);stripe(-.081,-.036,azure,.029)
 function fin(v,m,d=0,vertical=true){
  const path=new T.Shape(v.map(([x,y])=>new T.Vector2(x,y)))
  const f=mesh(jet,new T.ExtrudeGeometry(path,{depth:.127,bevelEnabled:true,bevelSize:.057,bevelThickness:.043,bevelSegments:2}),m)
  if(vertical)f.position.z=d
  else{f.rotation.x=PI/2;f.position.y=d}
  return f
 }
 fin([[-17.021,.997],[-16.041,6.954],[-14.611,6.954],[-10.832,1.88],[-8,1.42]],navy,-.092)
 fin([[-16.491,4.34],[-16.204,5.927],[-14.006,5.702],[-13.39,4.854]],azure,.056)
 for(let j=0;j<31;j++){
   const x=-10.3+j*.766
   if([12,13].includes(j))continue
   const glass=box(jet,j%6?paint:navy,x,.416,1.917,.264,.409,.08,.038)
   glass.rotation.x=-.211
 }
 for(const x of [-11.766,-.704,.285,12.427]){
  const f=group(jet,x,.414,x===-11.766?1.785:1.923)
  f.rotation.x=-.136
  box(f,chrome,0,0,0,.893,1.616,.074,.031)
  box(f,skin,0,0,.041,.819,1.526,.053,.022)
  box(f,paint,0,.233,.074,.228,.318,.049,.021)
  box(f,black,.141,-.184,.085,.199,.056,.01)
 }
 fin([[13.416,.437],[14.99,.312],[15.833,.383],[15.28,.926],[14.076,1.102],[13.461,.967]],black,1.217)
 for(const x of [13.904,14.85])box(jet,chrome,x,.729,1.467,.062,.694,.027)
 for(let side of [-1,1]){
  const wing=fin([[-4,side*1.48],[-9.122,side*16.611],[-7.984,side*16.742],[2.491,side*1.381]],skin,-.384,false)
  wing.rotation.x-=side*.067
  fin([[-17.217,side*.27],[-18.714,side*5.196],[-17.731,side*5.186],[-12.65,side*.61]],skin,1.045,false)
  const lamp=side===1?'#36e3b1':'#ff4a30'
  box(jet,mat(lamp,.02,.14,{emissive:new T.Color(lamp),emissiveIntensity:4}),-8.678,.675,side*16.698,.424,.126,.215,.05)
  halo(jet,-8.633,.674,side*16.683,lamp,2.482,.65)
  const engine=group(jet,1.053,-1.262,side*5.593)
  box(engine,chrome,-1.175,.84,0,2.6,.686,.342,.126)
  cylinder(engine,navy,0,0,0,1.032,3.487,'x',56)
  cylinder(engine,chrome,1.714,0,0,1.033,.287,'x',56)
  cylinder(engine,black,1.862,0,0,.943,.035,'x')
  cylinder(engine,chrome,-1.877,0,0,.812,.413,'x')
  cylinder(engine,black,-2.175,0,0,.482,.297,'x')
  cylinder(engine,chrome,1.891,0,0,.17,.219,'x')
  for(const x of [-1.848,1.579])torus(engine,skin,x,0,0,.955,.036,'x')
 }
 for(const [x,z] of [[-1.43,2.437],[-1.43,-2.437],[12.536,0]]){
   // Contact shadows follow the rolling gear rather than the background.
   cylinder(jet,chrome,x,-2.567,z,.135,1.56)
   cylinder(jet,black,x,-2.56,z,.174,.371)
   box(jet,skin,x-.237,-2.014,z,.728,.74,.163)
   for(let k of [-1,1]){
     const a=x>0?.401:.561
     cylinder(jet,tire,x,-3.554+a,z+.223*k,a,.384,'z')
     cylinder(jet,chrome,x,-3.554+a,z+.223*k,.516*a,.391,'z')
   }
 }
 const beam=halo(jet,12.983,-2.598,.234,'#fff4ca',2.75,.76)
 const beacon=halo(jet,-2.381,2.073,0,'#ff271f',2.952,.56)
 const lamp=add(jet,new T.PointLight('#fe371f',1.123,5.0),-2.37,2.132,.132)
 const head=add(jet,new T.PointLight('#ffe1ac',16.2,12),15.471,-2.841,.713)
 const map=canvas(256,64,(g,w,h)=>{
  const t=g.createRadialGradient(w/2,w/2,36,w/2,w/2,128);t.addColorStop(0,'#000');t.addColorStop(1,'#0000')
  g.scale(1,.25);g.fillStyle=t;g.fillRect(0,0,256,256)
 })
 plane(jet,mat('#080e10',0,1,{map,transparent:true,opacity:.72}),-.31,-3.522,.023,42.21,8.89,true)
 for(const x of [-1.43,12.536]){
   plane(jet,mat('#07070c',0,1,{map,transparent:true,opacity:.95}),x,-3.515,1,5.18,4.81,true)
 }
 return (u,t)=>{
  jet.position.x=-12.186+16.397*u
  const pulse=Math.pow(Math.max(0,sin(t*5.396)),19)
  lamp.intensity=.041+7*pulse;beacon.material.opacity=.031+.9*pulse
  beam.material.opacity=.6+.156*sin(4.976*u)
  head.intensity=7.22+1.7*sin(t)
 }
}
function wallClock(s){
 const board=group(s,.886,3.36,.12);board.rotation.y=-.053
 const W=3.16,H=1.161
 for(let x of [-1.184,1.184]){
   cylinder(board,chrome,x,1.264,0,.047,1.427)
   cylinder(board,black,x,.686,0,.078,.276)
 }
 box(board,chrome,0,0,0,W,H,.24,.055)
 box(board,black,0,0,.05,W-.029,H-.037,.22,.036)
 box(board,mat('#12242c'),0,-.011,.154,W-.148,H-.148,.036,.017)
 const display=canvas(1414,437,()=>{})
 const clock=plane(board,paint(display,.948),0,-.013,.179,W-.203,H-.242)
 clock.receiveShadow=false
 let prev=null
 return u=>{
  const dt=Math.floor((u-.52)*7)
  if(dt===prev)return
  prev=dt
  const day=dt<0?'1999.12.31':'2000.01.01'
  const hour=dt<0?'23:59:'+String(60+dt):'00:00:0'+dt
  const g=display.image.getContext('2d')
  g.fillStyle='#071721';g.fillRect(0,0,1414,437)
  g.fillStyle='#0d3240';g.fillRect(0,0,1414,156)
  text(g,366,81,'上海虹桥机场',95,'#d1edf2')
  text(g,1038,91,'HONGQIAO',85,'#9ebed5','Arial')
  g.shadowBlur=20;g.shadowColor='#ff982877'
  text(g,707,324,hour,149,'#ffcb6f','monospace')
  text(g,707,208,day,87,'#f9b662','monospace')
  g.shadowBlur=0
  for(let j=156;j<437;j+=4){
    g.fillStyle='#09162145';g.fillRect(0,j,1414,1)
  }
  display.needsUpdate=true
 }
}
function terminal(env){
 const {scene,camera,eye}=setup(env,32,'#061323',.089)
 scene.fog.density=.007
 const R=rng(512)
 const night=canvas(700,448,(g,w,h)=>{
   const t=g.createLinearGradient(0,0,0,h)
   for(let [x,c]of[[0,'#061224'],[.44,'#0a2237'],[.78,'#28485c'],[.91,'#765255'],[1,'#c07848']])t.addColorStop(x,c)
   g.fillStyle=t;g.fillRect(0,0,w,h)
   for(let i=0;i<700;i++){g.fillStyle='rgba(211,225,255,'+R()*.477+')';g.fillRect(w*R(),h*R(),.376,.511)}
 })
 plane(scene,paint(night,1.2),0,25,-120,206,64)
 const dark=mat('#101b26',.46,.47),metal=mat('#384e59',.726,.312),amber=mat('#e5a86e',0,.27,{emissive:0xffc16a,emissiveIntensity:2})
 const blue=mat('#539aff',0,.33,{emissive:0x1472ff,emissiveIntensity:2.5})
 const milk=mat('#e0f6f9',0,.19,{emissive:0x8adfe8,emissiveIntensity:1.371})
 // A remote control tower and hangar lights, seen through the terminal glazing.
 const city=canvas(2048,323,(g,w,h)=>{
  g.fillStyle='#172839';g.fillRect(0,0,w,h)
  for(let n=0;n<212;n++){
   let x=R()*w,y=R()*h
   g.fillStyle=R()<.41?'#f6ae69':'#8fbec7';g.fillRect(x,y,3+R()*19,3+R()*8)
  }
  for(let x=3;x<w;x+=62){g.fillStyle='#071922';g.fillRect(x,0,5,h)}
 })
 for(let j=0;j<9;j++){
   const seg=group(scene,19.91*(j-4),-6,-98-5*R())
   let h=.927+R()*4.574
   box(seg,dark,0,h/2,0,19.848,h,.8)
   plane(seg,paint(city,.738),0,h*.42,.419,19.8,h*.799)
   for(let k=0;k<2;k++)box(seg,amber,k*10-7.22,h,.415,.151,.142,.14)
 }
 const tower=group(scene,-29.641,-6,-87.42)
 cylinder(tower,metal,0,6,0,1.451,12,'y',14)
 for(let i=0;i<5;i++)cylinder(tower,dark,0,11+.344*i,0,1.685+.48*i,.35,'y',10)
 cylinder(tower,milk,0,13.734,0,3.7,2.26,'y',10)
 for(let j=0;j<12;j++){let a=j*PI/6;box(tower,black,3.604*sin(a),13.712,3.604*cos(a),.277,2.306,.251)}
 cylinder(tower,dark,0,14.926,0,4.3,.843,'y',10)
 cylinder(tower,metal,.152,16,0,.118,3.655)
 halo(tower,.153,17.786,0,'#ff5138',3.3,.77)
 halo(tower,0,13.841,3.74,'#78ecff',10,.44)
 for(let j=0;j<7;j++){
   const pole=group(scene,j*21-65,-6,-68.3)
   cylinder(pole,metal,0,5.416,0,.064,10.83)
   box(pole,milk,0,10.874,0,1.227,.292,.48)
   halo(pole,0,10.925,.218,'#ffce99',7.467,.577)
 }
 const wet=canvas(768,768,(g,w,h)=>{
  g.fillStyle='#243646';g.fillRect(0,0,w,h)
  for(let k=0;k<14001;k++){
   g.fillStyle=k%2?'#91a4a926':'#000a1b33'
   g.fillRect(R()*w,R()*h,8+R()*61,.41+R()*1.344)
  }
 })
 wet.wrapS=wet.wrapT=T.RepeatWrapping;wet.repeat.set(9,11)
 const paving=mat('#8195a0',.14,.566,{map:wet,bumpMap:wet,bumpScale:.016})
 plane(scene,paving,0,-6,-56,230,146,true)
 const pools=canvas(360,411,(g,w,h)=>{
   g.clearRect(0,0,w,h)
   for(let i=0;i<870;i++){
    let y=R(),x=(R()-.5)
    g.fillStyle='rgba(255,255,255,'+((1-y)*(1-2*Math.abs(x))*.45).toFixed(3)+')'
    g.fillRect(w*(.42+x),y*h,R()*72,R()*2.22+.463)
   }
 })
 const spots=['#ff8f42','#3789ff','#dbfeff'].map(c=>mat(c,.03,.517,{emissive:new T.Color(c),emissiveIntensity:1.458,emissiveMap:pools,transparent:true,opacity:.57,map:pools,depthWrite:false}))
 for(let j=0;j<3;j++){
   const z=[-59,-33,-26][j]
   for(let k=-10;k<11;k++){
    const x=5.63*k+j*1.7,index=j===1?1:k%4?0:2
    cylinder(scene,[amber,blue,milk][index],x,-5.886,z,.089,.163,'y',8)
    halo(scene,x,-5.724,z,['#ffbe69','#7aaeff','#edffff'][index],1.97,.93)
    plane(scene,spots[index],x,-5.974,z+3.71,1.074,7.428,true)
   }
 }
 for(let k=-12;k<=12;k++)box(scene,ivory,k*4,-5.989,-29,2.3,.011,.236)
 for(let x of [-4.5,4.1]){
   box(scene,metal,x,2.78,-.67,.159,9,.288)
   box(scene,black,x-.11,2.78,-.703,.05,9,.128)
   box(scene,chrome,x+.061,2.78,-.521,.033,9,.036)
 }
 for(let y of [1.114,4.523])box(scene,metal,0,y,-.673,24,.115,.324)
 box(scene,dark,0,.73,-.152,24,.611,.261)
 const move=airliner(scene),clock=wallClock(scene)
 add(scene,new T.DirectionalLight(0x9ebff5,.964),20,28,8)
 add(scene,new T.DirectionalLight(0xffcd91,1.43),-10,9,-36)
 spot(scene,[10,9,-28],[1,-2,-42],0xffd99c,641,.983)
 spot(scene,[-11,7,-44],[-4,.42,-43],0x87eaff,372,.811)
 function update(u,t){
  const f=.46*u+.54*step(0,1,u)
  move(u,t);clock(u)
  eye([-1.277+2.13*f,2.678+.076*f,6.327-.769*f],[-1.107+2.419*f,2.362-.205*f,-8.8],.014-.025*f)
 }
 update(0,0)
 return {scene,camera,update}
}
