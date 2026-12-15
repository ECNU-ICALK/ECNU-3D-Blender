// SPDX-License-Identifier: MIT
// The lesson and display are authored examples, not a recording of the model.
import * as T from 'three'
import {step,setup,table,mat,box,plane,cylinder,glow,halo,add,group,mesh,tube,torus,canvas,tag,spot,rng,PI} from './kit.js'

const bits=Array.from({length:8},(_,j)=>(55>>(7-j))&1)
const white='#fcf6e7', mint='#84e6cf', yellow='#ffbf6a', muted='#99b8b8'
function draw(g,id,u,t){
 const W=1920,H=1080
 function write(s,x,y,pt,color=white,align='left',weight=500,face='"PingFang SC", sans-serif'){
  g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.font=weight+' '+pt+'px '+face
  g.fillText(s,x,y)
 }
 function rect(x,y,w,h,r,color){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill()}
 function dot(x,y,r,col){g.beginPath();g.arc(x,y,r,0,2*PI);g.fillStyle=col;g.fill()}
 const a=g.createLinearGradient(0,0,W,H)
 a.addColorStop(0,'#10323b');a.addColorStop(.6,'#0c202c');a.addColorStop(1,'#112d31')
 g.fillStyle=a;g.fillRect(0,0,W,H)
 if(id==='educhat'){
  // An open book drawn by successive rows of points.
  g.save()
  for(let j=0;j<28;j++)for(let k=-23;k<=23;k++){
   const q=k/23
   const wave=34*Math.sin(4*q+j*.086+t*.76)
   const x=1398+q*(335+2.68*j),y=399+j*15-175*Math.sin(2.3*Math.abs(q))+wave
   g.globalAlpha=(.28+.61*(1-j/30))*(.87+.13*Math.sin(t+k*.4))
   dot(x,y,4.6-.03*j,((j+3)%9===0)?yellow:mint)
  }
  g.restore()
  rect(130,190,65,9,4,yellow)
  write('华东师范大学',130,281,60,mint)
  write('EduChat',118,493,191,white,'left',650,'Georgia, serif')
  write('教育对话大模型',135,664,74)
  rect(136,795,1665,2,0,'#477579')
  write('启发式教学',136,905,57,mint)
  write('2023  /  06     开源',1792,905,54,white,'right')
  return
 }
 const student=id==='ask', reply=id==='answer'
 const count=reply?Math.min(8,1+Math.max(0,1+Math.floor((t-.45)/.32))):!student&&t>=2.7?1:0
 write('EduChat',106,105,72,mint,'left',650,'Georgia, serif')
 write('启发式教学',1810,104,47,muted,'right',550)
 rect(108,178,1704,2,0,'#42636a')
 const msg=student?'这八盏灯表示几？':reply?'把亮灯的位值加起来。':'亮是 1，灭是 0。'
 const n=student?Math.round(msg.length*step(.135,.69,u)):msg.length
 write(student?'同学':reply?'同学':'EduChat',108,302,51,student||reply?yellow:mint)
 write(msg.slice(0,n),401,302,76)
 if(student&&u<.815)rect(408+g.measureText(msg.slice(0,n)).width,257,5,84,1,u%.165<.11?yellow:'#d8bd8099')
 const dim='#749293'
 for(let j=0;j<8;j++){
  const x=260+200*j,on=bits[j],pos=7-j
  const focus=!student&&pos===count-1&&(!reply||t<2.6)
  const light=on?yellow:'#769093'
  if(focus)rect(x-93,413,186,350,29,mint)
  rect(x-88,418,176,340,25,on?'#473525':'#1a3741')
  if(on){
   const glow=g.createRadialGradient(x,482,1,x,482,71)
   glow.addColorStop(0,'#ff9922a9');glow.addColorStop(1,'#ff862200')
   rect(x-71,413,142,141,0,glow)
  }
  dot(x,485,24,light)
  write(String(on),x,590,104,on?'#ffe0a2':muted,'center',620)
  if(pos<count)write(String(1<<pos),x,701,63,on?white:dim,'center',600)
  else if(!student&&!reply&&t>=4.87&&j===6)write('?',x,701,69,mint,'center',600)
 }
 if(student){
  if(u>.815)for(let j=0;j<3;j++)dot(925+j*36,899,10+3*Math.sin(t*7-j),mint)
  else write('从实验箱读出一串二进制数',960,914,50,muted,'center')
 }else if(!reply){
  const s=t<2.66?'从最右边读起。':t<4.85?'最右边的位值是 1。':'往左一格，位值是多少？'
  write(s,960,916,75,mint,'center',560)
 }else{
  const terms=[32,16,4,2,1].filter((x,j)=>t>=2.52+j*.412)
  if(!terms.length)write('向左一格，位值乘 2。',960,916,66,mint,'center')
  else {
   const result=t>4.81?' = 55':''
   write(terms.join(' + ')+result,960,918,result?93:84,result?yellow:mint,'center',620)
  }
 }
}

function study(scene){
 const desk=table(scene,'#6e4431')
 desk.name='书桌'
 const metal=mat('#929b9e',.81,.28),rubber=mat('#142326',.1,.47),brass=mat('#b58c4a',.72,.39)
 const teal=mat('#164b49',.33,.34),ivory=mat('#ebe2c9',.01,.71),black=mat('#0c1120',.25,.34)
 const books=group(scene,3.16,0,.28)
 books.rotation.y=-.29
 for(let j=0;j<4;j++){
  const b=group(books,Math.sin(2*j)*.059,.133+j*.26,0)
  b.rotation.y=Math.sin(j*2)*.123
  const m=mat(['#ad663b','#104653','#5d2820','#24473c'][j],0,.71)
  box(b,ivory,0,0,0,1.41,.21,1.04,.013)
  for(const sign of [-1,1])box(b,m,0,.12*sign,0,1.46,.031,1.1,.014)
  box(b,m,0,0,.526,1.457,.267,.04,.019)
  tag(b,['程序设计','离散数学','计算机组成','数据结构'][j],'#faf0cb',0,0,.549,.80,.158)
  for(const k of [-1,1])box(b,brass,k*.585,0,.55,.012,.244,.008)
 }
 // Pencils, ceramic mug, and a wire-bound notebook.
 const cup=group(scene,2.65,0,1.51)
 cylinder(cup,ivory,0,.38,0,.311,.74,'y',48)
 torus(cup,ivory,.32,.4,0,.201,.047)
 torus(cup,ivory,0,.758,0,.294,.018,'y')
 cylinder(cup,mat('#543121',0,.16),0,.758,0,.28,.012,'y',48)
 for(let j=0;j<3;j++)torus(cup,teal,0,.14+j*.034,0,.312,.006,'y')
 const note=group(scene,-2.61,.05,1.88)
 note.rotation.y=.26
 box(note,teal,0,0,0,1.67,.087,1.18,.024)
 box(note,ivory,0,.051,0,1.595,.049,1.134)
 for(let k=0;k<17;k++)torus(note,brass,-.79,.061,-.497+k*.062,.065,.009)
 for(let k=0;k<9;k++)box(note,metal,.046,.078,-.389+.088*k,1.25,.004,.004)
 const pen=group(note,.05,.122,.069);pen.rotation.y=-.55
 cylinder(pen,teal,0,0,0,.041,1.26,'x')
 for(let k=0;k<4;k++)cylinder(pen,brass,.51+k*.03,0,0,.043,.016,'x')
 // Desktop task lamp.
 const lamp=group(scene,-3.37,0,.22)
 cylinder(lamp,teal,0,.068,0,.535,.118,'y',48)
 cylinder(lamp,brass,0,.137,0,.156,.05)
 for(const p of [-1,1]){
  const rod=tube(lamp,brass,[[.08*p,.15,0],[-.54+.08*p,1.46,-.28],[-.49+.08*p,1.64,-.27],[-.01+.08*p,2.24,-.12],[.35+.08*p,2.79,0]],.034)
  rod.name='台灯支架'
 }
 cylinder(lamp,teal,-.53,1.56,-.28,.125,.19,'z')
 const shade=group(lamp,.353,2.66,0);shade.rotation.z=.47
 cylinder(shade,brass,0,.14,0,.19,.29)
 mesh(shade,new T.CylinderGeometry(.22,.572,.54,48),teal,0,-.228,0)
 torus(shade,brass,0,-.495,0,.569,.026,'y')
 cylinder(shade,glow('#fff0c2'),0,-.51,0,.548,.012,'y',48)
 halo(shade,0,-.62,.13,0xffb45f,1.91,.39)
 add(scene,new T.PointLight(0xffbd73,4.1,5,2),-2.65,2,.44)
 // Dim classroom windows with city lights beyond.
 const back=group(scene,0,0,-5.5),rnd=rng(46)
 box(back,mat('#132736'),0,1,-3,35,17,.28)
 for(let j=0;j<87;j++){
  const x=rnd()*28-14,y=rnd()*4.8-1
  const c=j%5?0x5884a6:0xf7bd77
  cylinder(back,glow(c,.5),x,y,-2.21,.02+rnd()*.05,.04,'z',16)
  halo(back,x,y,-2.1,c,.36+rnd()*.48,.19)
 }
 for(let j=-5;j<=5;j++)box(back,rubber,j*2.44,1,0,.145,9,.12)
 for(let j=0;j<2;j++)box(back,teal,0,3*j-.19,0,29,.14,.18)
 for(let j=0;j<15;j++)box(back,rubber,0,3.36+j*.195,.11,29,.035,.295).rotation.x=.24
 const keypad=group(scene,0,0,2.26)
 box(keypad,metal,0,.071,0,3.82,.138,1.13,.061)
 for(let j=0;j<5;j++)for(let k=0;k<16;k++){
  if(j===4&&k>3&&k<12)continue
  const space=j===4&&k===3
  box(keypad,k===0&&j===0?brass:j===4||k>13?teal:rubber,(k-7.5)*.231+(space?.924:0),.175,(j-2)*.213,space?2.05:.205,.115,.19,.024)
 }
 const wire=mat('#172323',.13,.49)
 tube(scene,wire,[[1.66,.095,1.73],[1.88,.042,1.53],[2.14,.048,.88],[1.73,.048,-.6],[.22,.65,-.25]],.018)
}

export function create(id,env){
 const {scene,camera,eye}=setup(env,32,'#0a131e',.20)
 scene.fog.density=.021
 study(scene)
 const bezel=mat('#141c23',.4,.29),metal=mat('#708080',.78,.31)
 box(scene,metal,0,.046,-.11,1.46,.087,.89,.036)
 box(scene,metal,0,.79,-.189,.43,1.47,.16,.051)
 box(scene,metal,0,1.725,-.12,4.697,2.768,.187,.071)
 box(scene,bezel,0,1.735,-.039,4.662,2.721,.073,.035)
 cylinder(scene,glow('#89e6c1'),2.053,.427,.002,.013,.014,'z',16)
 const tex=canvas(1920,1080,()=>{})
 const material=new T.MeshBasicMaterial({map:tex,toneMapped:false,fog:false})
 const screen=plane(scene,material,0,1.75,.003,4.5,2.53125)
 screen.name='EduChatScreen'
 const panel=group(scene,0,.177,1.047)
 panel.rotation.x=-.41
 box(panel,mat('#1d4740',.25,.4),0,0,0,3.55,.342,.375,.052)
 for(const sign of [-1,1])cylinder(panel,metal,sign*1.653,0,.19,.038,.017,'z',16)
 for(let j=0;j<8;j++){
  const x=(j-3.5)*.408
  cylinder(panel,bezel,x,0,.183,.122,.04,'z')
  torus(panel,metal,x,0,.213,.108,.012)
  const led=mat('#631e0b',.13,.28,{emissive:new T.Color('#ff6c20'),emissiveIntensity:bits[j]?3.6:.026})
  mesh(panel,new T.SphereGeometry(.089,22,14),led,x,0,.222).name='Bit'+(7-j)
  if(bits[j])halo(panel,x,0,.325,0xff883e,.644,.4)
 }
 spot(scene,[-3,6,3],[-1,0,0],0xffcea1,39,.95,true)
 spot(scene,[4.9,4.65,-5],[.53,.76,0],0x80d6ff,101,.89)
 add(scene,new T.PointLight(0x86f8f5,2.4,4,2),0,1.61,1.51)
 const g=tex.image.getContext('2d')
 function update(u,t){
  draw(g,id,u,t);tex.needsUpdate=true
  const f=.52*u+.48*step(0,1,u)
  if(id==='educhat')eye([-2.75+2.02*f,1.52+.66*f,8.28-1.32*f],[.03,1.43+.11*f,0],-.021*(1-f))
  if(id==='ask')eye([1.51-1.025*f,2.11-.16*f,6.06-.82*f],[0,1.614+.14*f,0],.015*(1-f))
  if(id==='hint')eye([-.77+.82*f,1.785-.11*f,5.14-.47*f],[.096*f,1.74-.14*f,0])
  if(id==='answer')eye([.05-.19*f,1.675+.28*f,4.67+.56*f],[.096*(1-f),1.60+.102*f,0])
 }
 update(0,0)
 return {scene,camera,update}
}
