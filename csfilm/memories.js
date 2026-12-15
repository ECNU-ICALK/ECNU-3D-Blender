// SPDX-License-Identifier: MIT
// Original three-dimensional narrative props. No historic photo textures.
import * as T from 'three'
import {V,PI,TAU,step,rng,add,mesh,group,mat,glow,box,cylinder,torus,tube,plane,canvas,tag,halo,spot,setup,lights,table,wood,paperTexture} from './kit.js'
const brass=mat('#b58a48',.74,.34),gold=mat('#ffd488',.73,.25),iron=mat('#17232b',.51,.3),paper=mat('#e6d2ab',.02,.89),black=mat('#111a1b',.21,.42),white=mat('#f8f5e9',.08,.32)
const sans='"PingFang SC",sans-serif',serif='"Songti SC",serif'
function writing(g,s,x,y,size,color='#433526',font=serif,w=600){
 g.font=w+' '+size+'px '+font;g.fillStyle=color;g.textAlign='center';g.fillText(s,x,y)
}
function dust(scene){
 const r=rng(377),v=[]
 for(let j=0;j<1300;j++)v.push(r()*21-10,r()*11,r()*13-6)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 return add(scene,new T.Points(g,new T.PointsMaterial({color:0xffe7b6,size:.013,transparent:true,opacity:.5,depthWrite:false})))
}
function door(id,env){
 const {scene,camera,eye}=setup(env,37,'#04121c',.115),end=id==='return'
 const bark=wood('#69341d'),edge=wood('#3b241d'),wall=mat('#48565a',.04,.95),teal=mat('#194445',.03,.54)
 const light=glow('#ffeac5',1.46)
 for(let i of [-1,1]){
  box(scene,wall,i*8,4.8,-.43,11.8,12,.54)
  box(scene,teal,i*8,1.36,-.12,11.8,3.2,.26)
  box(scene,edge,i*8,3,.025,11.8,.125,.25,.018)
  box(scene,edge,i*2.2,4.19,.02,.36,8.38,.41,.03)
  box(scene,brass,i*2.15,4.19,.243,.028,8.38,.039)
 }
 box(scene,wall,0,10,-.24,6,4,.3);box(scene,edge,0,8.24,.03,4.9,.5,.6)
 box(scene,edge,0,7.06,0,4.5,.32,.41);box(scene,glow('#f5c782',end?.98:.35),0,7.56,-.17,4.35,1.3,.24)
 for(let i=-1;i<=1;i++)box(scene,iron,1.11*i,7.57,.03,.066,1.11,.14)
 box(scene,mat('#282729',.18,.31),0,-.2,2,33,.4,25)
 let pivot=group(scene,2.045,0,0),door=group(pivot,-2.036,0,0)
 box(door,bark,0,3.5,-.082,4.062,6.88,.255,.05)
 for(let i of [-1,1])for(let j of [1.82,5]){
   box(door,edge,i*.858,j,.056,1.537,2.84,.1,.034)
   box(door,bark,i*.858,j,.107,1.415,2.71,.12,.045)
   box(door,edge,i*.858,j,.164,1.26,2.56,.04,.03)
   box(door,bark,i*.858,j,.19,1.23,2.53,.07,.02)
 }
 box(door,brass,-1.77,3.129,.202,.365,1.256,.17,.094)
 for(const y of [2.65,3.68])cylinder(door,gold,-1.77,y,.29,.046,.03,'z')
 cylinder(door,iron,-1.77,2.92,.291,.062,.031,'z')
 cylinder(door,brass,-1.77,3.355,.43,.137,.45,'z')
 mesh(door,new T.SphereGeometry(.274,40,20),gold,-1.77,3.355,.67)
 box(scene,mat('#9c8d6c'),0,3.99,-5.6,15,10,1)
 box(scene,light,0,4.16,-4.56,8,10,.1)
 box(scene,light,0,.03,-.16,4.02,.031,.16)
 const flare=halo(scene,-2,3.54,.45,'#ffc36e',4.06,0)
 const ambient=add(scene,new T.PointLight(0xffb95a,0,10),-1.8,3.3,.73)
 spot(scene,[4,8,3],[-1,3,0],0x7fbce4,138,.91,true)
 spot(scene,[-5,6,4],[-1,3,0],0xffb86e,64,.81)
 const mote=dust(scene)
 return{scene,camera,update(u,t){
  const a=end?step(.24,.88,u):0;pivot.rotation.y=-.415*a
  flare.material.opacity=a*.61;ambient.intensity=1+35*a
  mote.position.x=t*.034;mote.position.y=.046*t
  if(end)eye([.4-1.81*u,3.64,5.04-2.31*u],[-1.43-.2*u,3.36,0])
  else eye([2.4-u*3.03,4.54-.78*u,9.1-4.5*u],[-.51-u*.59,3.84-.2*u,.08],.035*(1-u))
 }}
}
function graph(g,x,y,s,ink,dot){
 const pts=[[-1,0],[0,-.58],[.99,.04],[0,.59]]
 g.lineWidth=4;g.strokeStyle=ink
 for(let [a,b]of [[0,1],[1,2],[2,3],[3,0],[1,3]]){
  g.beginPath();g.moveTo(x+s*pts[a][0],y+s*pts[a][1]);g.lineTo(x+s*pts[b][0],y+s*pts[b][1]);g.stroke()
 }
 for(let [i,[px,py]]of pts.entries()){
  g.fillStyle=dot;g.beginPath();g.arc(x+s*px,y+s*py,s*.051,0,TAU);g.fill()
  writing(g,'ABCD'[i],x+s*px+(i===0?-.17:i===2?.17:.15)*s,y+s*py+(i===1?-.05:.05)*s,s*.154,ink,'Georgia')
 }
}
function book(p,x,y,z,angle,w,title,base,notebook=false){
 const a=group(p,x,y,z);a.rotation.y=angle
 const dark=mat(base,.018,.65),high=.048*w
 box(a,dark,0,.01,0,w,.06,w*1.4,.028)
 box(a,paper,0,high/2+.03,0,w-.042,high,w*1.4-.064,.026)
 for(let i=0;i<9;i++)box(a,mat(i%2?'#dfc99d':'#d4bf96'),.008,.028+i*high/9,.009,w-.055,.007,w*1.4-.078)
 box(a,dark,0,high+.05,0,w,.046,w*1.4,.016)
 const print=canvas(752,1053,(g,W,H)=>{
  paperTexture(g,W,H,notebook?'#e8daba':base)
  let ink=notebook?'#293f51':'#ffe7aa'
  g.strokeStyle=notebook?'#b89972':'#e6c281';g.lineWidth=2
  if(notebook){
   for(let j=0;j<17;j++)g.strokeRect(31,100+51*j,690,51)
   writing(g,'课 堂 笔 记',376,77,44,'#784531')
   writing(g,title,382,219,61,ink,'KaiTi,STKaiti,serif')
   writing(g,'G = ( V , E )',378,322,47,ink,'Georgia')
   graph(g,384,542,201,ink,'#ac442e')
   writing(g,'从哪一个点出发？',371,810,40,ink,'STKaiti,serif')
  }else{
   g.strokeRect(51,52,650,942);g.strokeRect(60,61,632,924)
   writing(g,'计 算 机 科 学',378,202,36,ink)
   writing(g,title,376,382,98,ink)
   graph(g,376,637,191,ink,'#ffeaca')
   writing(g,'华 东 师 范 大 学',376,924,34,ink)
  }
 })
 plane(a,mat('#fff',0,.75,{map:print,bumpMap:print,bumpScale:.016}),0,high+.075,0,w,1.4*w,true)
 return a
}
function pen(p,x,z,rot,y=.185){
 let a=group(p,x,y,z);a.rotation.y=rot
 cylinder(a,iron,0,0,0,.109,3.59,'z');cylinder(a,brass,0,0,-.62,.122,.09,'z')
 mesh(a,new T.ConeGeometry(.107,.46,24),gold,0,0,1.99).rotation.x=PI/2
 box(a,brass,0,.114,-1.27,.054,.026,.88,.009)
}
function lamp(p){
 const a=group(p,-4.17,0,-2.32)
 cylinder(a,iron,0,.1,0,1.08,.18);cylinder(a,brass,0,.21,0,.94,.06)
 tube(a,brass,[[0,.22,0],[0,2.3,0],[.3,3.32,0],[1.62,3.67,0],[2.51,3.5,0]],.122)
 const head=group(a,2.6,3.2,0);head.rotation.z=.34
 mesh(head,new T.CylinderGeometry(.47,1.46,1.28,64,1,true),mat('#1c5348',.42,.37,{side:T.DoubleSide}),0,0,0)
 cylinder(head,brass,0,.655,0,.5,.15)
 cylinder(head,glow('#ffe0a1',1.5),0,-.596,0,1.412,.05)
 torus(head,brass,0,-.634,0,1.445,.045,'y')
 halo(head,.11,-.86,.7,'#ffb359',2.35,.32)
 spot(p,[-1.56,2.44,-2.3],[.1,0,0],0xffce83,46,1.19,true)
}
function desk(id,env){
 const {scene,camera,eye}=setup(env,35,'#071924',id==='lamp'?.16:.28);table(scene,'#653926')
 const rnd=rng(730);let anim=()=>{}
 if(id!=='lamp')lights(scene)
 if(id==='lamp'){
  lamp(scene)
  spot(scene,[5,6,-7],[0,1,0],0x7bcdff,123,.87)
  for(let j=-1;j<=1;j++){
    const o=group(scene,j*4+1,0,-5.09)
    box(o,iron,0,4,0,3.97,8,2.51,.131)
    for(let k=0;k<6;k++){
     box(o,mat('#365457',.36,.64),0,.7+k*1.23,1.264,3.86,1.15,.083,.031)
     for(let h=0;h<10;h++)cylinder(o,rnd()>.8?glow('#e8a24a'):black,-1.46+.319*h,.63+k*1.23,1.332,.071,.05,'z')
    }
  }
  const map=canvas(952,752,(g,W,H)=>{
   paperTexture(g,W,H,'#ddc9a5');g.strokeStyle='#76634c';g.lineWidth=2
   writing(g,'机  房  记  录',W*.5,106,54)
   for(let i=0;i<8;i++)g.strokeRect(58,146+64*i,W-116,64)
   for(let i of [224,462])g.strokeRect(58,146,i,512)
   writing(g,'机  型',161,197,40);writing(g,'状  态',393,197,40);writing(g,'备  注',694,197,40)
   writing(g,'DJS-130',161,259,39,'#2d4258','Georgia')
  })
  plane(scene,mat('#fff',0,.87,{map}),.5,.025,1,5.61,4.45,true).rotation.z=-.14
  pen(scene,2.52,.83,-.32,.122)
  const reel=group(scene,4.41,.62,-1.66)
  for(let x of [-.61,.61])cylinder(reel,brass,0,x,0,1.65,.04)
  cylinder(reel,paper,0,0,0,1.41,1.19);cylinder(reel,iron,0,.62,0,.53,.06)
  tube(scene,black,[[3,.14,1],[3.36,.14,2],[5,.14,2.57],[6,.14,1],[6,.14,-1],[7,.3,-4]],.061)
  anim=(u,t)=>eye([4.5-1.35*u,3.22+3.6*u,8.81-2.05*u],[.31,.97-.51*u,-.69+u*1.25],-.044)
 }else if(id==='books'||id==='notes'){
  const closed=id==='books'
  for(let j=0;j<3;j++)book(scene,closed?.49:-4.46,.02+j*.341,0,[.34,-.11,.09][j],5.44,'离散数学',['#60362e','#4b6552','#184c5c'][j])
  book(scene,closed?-5.22:.82,.04,.14,-.08,5.41,'图　论','#683c2b',true)
  pen(scene,closed?4.11:3.22,1.38,.15,closed?.153:.53)
  cylinder(scene,iron,5.47,.765,-2.92,.8,1.53)
  for(let i=-2;i<=2;i++){let p=box(scene,paper,5.47+i*.16,2.08,-2.92,.11,2.84,.11);p.rotation.z=i*.144}
  anim=(u)=>eye([2.32-u*2.35,10.62-u*1.61,4.63-u*1.82],[.47,.64,.17-u*.76],.057-.084*u)
 }else{
  // A single pair of wired earphones and the notebook on the adjacent seat.
  const fabric=mat('#204059',.07,.97)
  for(let j=0;j<2;j++){
   const a=group(scene,j?3.59:-3.59,0,0)
   box(a,fabric,0,.22,0,7.11,.63,10,.29)
   box(a,fabric,0,4.04,-4.8,7.06,8.03,.72,.36)
   for(let i=-2;i<=2;i++)box(a,mat('#2b5160'),i*1.15,.542,0,.036,.026,8.53)
  }
  book(scene,2.86,.55,-.26,-.21,5.07,'图　论','#4c3226',true)
  const phone=group(scene,-2.65,.78,.06);phone.rotation.y=.11
  box(phone,iron,0,0,0,2.47,.31,4.75,.171);box(phone,black,0,.16,0,2.4,.03,4.5,.015)
  const map=canvas(500,850,(g,W,H)=>{
   g.fillStyle='#133237';g.fillRect(0,0,W,H)
   writing(g,'星期五',250,140,44,'#e5c596',sans)
   for(let i=0;i<35;i++){let h=51+rnd()*164;g.fillStyle='#a3d7cf';g.fillRect(43+12*i,422-h/2,7,h)}
   writing(g,'▶',250,705,76,'#fff',sans)
  })
  plane(phone,new T.MeshBasicMaterial({map}),0,.181,0,2.16,3.74,true)
  tube(scene,white,[[-2.77,.77,2.28],[-2.85,.81,2.91],[-1.81,.75,3.45],[-.46,.84,2.54],[-.59,.83,1.12],[-.11,1.14,.6]],.04)
  for(let sign of [-1,1]){
   const end=[2.6+sign*1.06,1.29,-.91+sign*.78]
   tube(scene,white,[[-.11,1.14,.6],[.86+.42*sign,1.2,1.49+sign*.78],[end[0]-.18,1.18,end[2]+1.31],end],.04)
   const ear=group(scene,...end)
   cylinder(ear,white,0,0,-.05,.108,.96,'z')
   mesh(ear,new T.SphereGeometry(.335,28,18),white,0,0,-.556)
   cylinder(ear,black,.06,.304,-.556,.128,.019)
  }
  anim=(u,t)=>eye([1.54+2.09*u,12.74-2.24*u,5.75+Math.sin(t*3)*.061],[.5+u*.46,.52,.32],-.083+.051*u)
 }
 const mote=dust(scene)
 return {scene,camera,update(u,t){mote.position.set(t*.047,u*.4,.2);anim(u,t)}}
}
function lecture(env){
 const {scene,camera,eye}=setup(env,37,'#2a3331',.36)
 const wall=mat('#e9dfc9'),floor=mat('#70685b'),desk=wood('#955029'),frame=mat('#636256',.11,.6)
 box(scene,wall,0,3.6,-6.55,20,8,.3)
 for(let j of [-1,1])box(scene,wall,j*9,3.6,3,.3,8,19)
 box(scene,floor,0,-.21,3,20,.4,20)
 box(scene,desk,0,3.19,-6.34,12.4,3.9,.25,.064)
 const map=canvas(2160,680,(g,W,H)=>{
  paperTexture(g,W,H,'#1c4540')
  const white='#f2e9ce'
  writing(g,'计 算 机 系　九 五 级',1050,204,78,white,'STKaiti,KaiTi,serif')
  writing(g,'毕业二十年，我们回来了',1088,376,96,white,'STKaiti,KaiTi,serif')
  writing(g,'1999   —   2019',1080,510,52,'#e4c693','Georgia')
 })
 plane(scene,mat('#fff',0,.87,{map}),0,3.19,-6.183,12,3.6)
 box(scene,frame,0,1.32,-6.11,12.41,.055,.6)
 for(let k=0;k<4;k++)cylinder(scene,white,1.52+k*.42,1.39,-5.99,.04,.34,'x')
 box(scene,desk,.26,.86,-4.26,4.1,1.68,1.28,.085)
 box(scene,wood('#804327'),.26,1.75,-4.26,4.32,.14,1.48,.034)
 const trim=wood('#71422f')
 for(let j=0;j<8;j++){
  let y=j*.166,z=-1.32+1.7*j
  box(scene,floor,0,y-.12,z,18,.24,1.7)
  for(let i=-4;i<=4;i++){
   const unit=group(scene,i*1.77,y,z)
   box(unit,desk,0,1.17,0,1.75,.115,.75,.026)
   for(let k of [-1,1]){
    box(unit,frame,k*.665,.59,0,.108,1.18,.292)
    box(unit,frame,k*.608,.71,.82,.07,1.42,.11)
   }
   box(unit,trim,0,.79,.849,1.56,.12,.51,.042)
   box(unit,desk,0,1.279,.848,1.53,.62,.11,.043)
  }
 }
 for(let j=0;j<4;j++){
  const w=group(scene,-8.76,3.61,-4+j*4.28)
  box(w,glow('#fff5cd',1.4),0,0,0,.085,4.5,3.6)
  for(let x=-1;x<=1;x++)box(w,iron,.072,0,1.78*x,.085,4.5,.06)
  box(w,iron,.081,.76,0,.085,.049,3.65)
  box(scene,glow('#f5e5b9'),0,6.75,-3.4+j*4,4,.08,.44)
 }
 spot(scene,[-7.7,5,.1],[0,2.6,-5.41],0xffe6ad,560,.81,true)
 spot(scene,[2,6.9,-2.16],[0,2.91,-6.11],0xffeed7,236,1.24)
 spot(scene,[0,6.25,6.26],[.16,1.54,3.3],0xbedbe9,285,1.25)
 const mote=dust(scene)
 return{scene,camera,update(u,t){
  mote.position.set(.07*t,.03*t,0)
  eye([3.1-2.5*u,3.42-.7*u,7.7-5.11*u],[0,2.56+u*.21,-6.34],.015*(1-u))
 }}
}
function online(env){
 const {scene,camera,eye}=setup(env,33,'#0a212a',.35);table(scene,'#934f25');lights(scene)
 const a=group(scene,1.15,.23,-.68)
 box(a,iron,0,0,2.73,10.5,.29,6.2,.13)
 for(let i=-7;i<=7;i++)for(let j=0;j<5;j++)box(a,black,i*.639,.18,.61+j*.66,.585,.091,.57,.04)
 box(a,black,0,.17,3.94,3.7,.082,.53,.03)
 const b=group(a,0,0,0);b.rotation.x=-.154
 box(b,iron,0,3.35,0,10.45,6.48,.22,.099)
 box(b,black,0,3.35,.1,10.32,6.31,.121,.08)
 cylinder(b,iron,0,6.36,.18,.044,.02,'z')
 const map=canvas(1600,941,()=>{})
 const g=map.image.getContext('2d')
 plane(b,new T.MeshBasicMaterial({map,toneMapped:false}),0,3.36,.167,9.93,5.83)
 const card=(x,y,w,h,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,30);g.fill()}
 function repaint(u){
  g.fillStyle='#ecf0e9';g.fillRect(0,0,1600,941)
  g.fillStyle='#142f3d';g.fillRect(0,0,1600,170)
  writing(g,'EOJ   /   Monthly',420,117,81,'#fff8dd','Georgia')
  writing(g,'2017  ·  12',1270,109,60,'#e9bf7a',sans)
  card(110,237,625,510,'#fffdf6')
  graph(g,420,476,225,'#215755','#bc6a2c')
  writing(g,'试试用一笔画完',1130,352,62,'#0b3f40',sans)
  const path='B → A → D → C → B → D'
  writing(g,path.slice(0,Math.ceil(step(.14,.72,u)*path.length)),1130,498,52,'#0e4a54','Georgia')
  const ok=u>.744
  card(852,571,560,152,ok?'#12614e':'#283c4d')
  writing(g,ok?'Accepted':'···',1130,673,64,'#fff9e6','Georgia')
  writing(g,'华东师范大学    /    在线评测平台    ·    原创示例题',800,850,36,'#385553',sans)
  map.needsUpdate=true
 }
 book(scene,-6.15,.06,2.61,-.31,3.8,'离散数学','#194d5e')
 const cup=group(scene,7.8,.12,.16)
 cylinder(cup,white,0,1,0,1,2);cylinder(cup,black,0,2.006,0,.91,.024);torus(cup,white,.97,1,0,.62,.15)
 return{scene,camera,update(u){repaint(u);eye([-4.2+4.15*u,5.32-.187*u,12.84-u*2.76],[.55+.63*u,3.21+u*.44,0],-.024+.024*u)}}
}
export function create(id,env){
 if(['midnight','return'].includes(id))return door(id,env)
 if(id==='lecture')return lecture(env)
 if(id==='online')return online(env)
 return desk(id,env)
}
