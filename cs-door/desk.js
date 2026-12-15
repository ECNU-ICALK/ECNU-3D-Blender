// SPDX-License-Identifier: MIT
// Typeset reconstructions of two public records. No scanned documents.
import * as T from 'three'
import {setup,table,spot,mat,box,cylinder,group,plane,canvas,step,paperTexture,torus,tube,rng} from './kit.js'
const ink='#162e41',pen='#214565',faint='#677e84',red='#af4429'
const song='"Songti SC","STSong",serif',kai='"Kaiti SC","STKaiti","KaiTi",serif'
const text=(g,x,y,t,pt,c=ink,font=song,wt=600)=>{
 g.fillStyle=c;g.font=wt+' '+pt+'px '+font;g.fillText(t,x,y)
}
const line=(g,x,y,X,Y,col,w=2)=>{
 g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=w;g.strokeStyle=col;g.stroke()
}
const brass=mat('#c79554',.76,.26),silver=mat('#a6afa9',.8,.31)
function note(g,w,h){
 paperTexture(g,w,h,'#eee6d3')
 g.strokeStyle='#6e9b9d80';g.lineWidth=2
 for(let y=176;y<900;y+=85)line(g,136,y,w-85,y,'#66869a74',1.6)
 line(g,214,35,214,887,'#ce7f635f')
 text(g,254,143,'下课前，记下三个问题',78,pen,kai)
 text(g,1424,129,'随 堂 笔 记',36,faint,song,500)
 const rows=[
  ['01','做磁共振，少采些数据还能看清吗？'],
  ['02','隔着操场，怎么拍清冲线的同学？'],
  ['03','答错了，怎样提示才能让人自己想通？']
 ]
 rows.forEach(([n,t],k)=>{
  g.save();g.translate(235,333+k*171);g.rotate([-.008,.005,-.003][k])
  text(g,0,0,n,48,red,'Georgia',500)
  text(g,114,0,t,65,pen,kai,500)
  g.restore()
 })
 g.save();g.translate(1196,788);g.rotate(-.034)
 text(g,0,0,'课堂问答例  /  EduChat',37,'#596c73',kai,500)
 g.restore()
 g.strokeStyle='#b3442a';g.lineWidth=4;g.beginPath();g.moveTo(653,346);g.quadraticCurveTo(831,338,1004,344);g.stroke()
}
function record(year){
 return (g,w,h)=>{
  paperTexture(g,w,h,year===2014?'#e3d2ae':'#ece5cd')
  const old=year===2014
  text(g,77,124,String(year),83,red,'Georgia',600)
  text(g,335,116,old?'博士论文记录':'博士生研究项目公示',54,ink,song,700)
  line(g,76,165,w-76,165,'#587673',3)
  text(g,78,254,old?'遥感图像融合':'多对比度快速磁共振成像',58,ink,song)
  text(g,79,354,'博士生',49,faint);text(g,79,465,'导　师',49,faint)
  text(g,314,355,old?'方发明':'雷鹏程',70,pen,kai)
  text(g,314,465,old?'张桂戌':'方发明、张桂戌',70,pen,kai)
  const y=old?373:483
  g.strokeStyle=red;g.lineWidth=5;g.beginPath();g.moveTo(302,y);g.quadraticCurveTo(415,y+5,534,y-4);g.stroke()
  line(g,78,540,w-78,540,'#94937c',1.7)
  text(g,78,607,old?'华东师大  /  2014 年度学位论文资料':'华东师大  /  计算机学院  ·  第 7 项',35,faint,song)
 }
}
function clip(p){
 const r=.023
 tube(p,silver,[[-.09,.045,-.2],[-.09,.045,.34],[-.02,.045,.49],[.09,.045,.45],[.11,.045,.36],[.11,.045,-.24],[.05,-.073,-.37],[-.13,-.07,-.28],[-.14,-.07,.32]],r,48)
}
function stack(p,x,y,z,w,h,a,make,W,H){
 const obj=group(p,x,y,z);obj.rotation.y=a
 const rand=rng(4853)
 for(let k=4;k>=0;k--){
  const b=box(obj,mat(k%2?'#d5c9ad':'#ecdcb6'),0,-.014-.025*k,k*.006,w,.025,h,.012)
  b.rotation.y=k*(rand()-.5)*.005
 }
 const map=canvas(W,H,make)
 plane(obj,mat('#fff',0,.87,{map}),0,.003,0,w,h,true)
 return obj
}
function pencil(s,x,z,a){
 const p=group(s,x,.12,z);p.rotation.y=a
 cylinder(p,mat('#17413e',.08,.31),0,0,0,.106,3.9,'z',6)
 for(const z of [-2,-1.92,1.87]) cylinder(p,brass,0,0,z,.113,.06,'z')
 cylinder(p,mat('#9f6050'),0,0,-2.135,.108,.25,'z')
 const m=new T.Mesh(new T.ConeGeometry(.106,.52,8),mat('#eab97f'))
 m.rotation.x=Math.PI/2;m.position.z=2.20;p.add(m)
 cylinder(p,mat('#262422'),0,0,2.434,.021,.122,'z')
}
export function create(id,env){
 const {scene,camera,eye}=setup(env,34,'#14212a',.29)
 table(scene,'#573226')
 const notebook=id==='questions'
 spot(scene,[-5,11,-3],[0,0,0],0xffdb9e,246,.93,true)
 spot(scene,[7,9,6],[0,0,0],0xcee4ff,115,.79)
 spot(scene,[-1,9,6],[1,0,0],0xfff4e3,56,.86)
 if(notebook){
  const p=group(scene,-.24,0,0);p.rotation.y=.046
  box(p,mat('#173a39',.13,.55),0,.135,0,10.77,.27,5.64,.1)
  const sheet=stack(p,0,.405,0,10.36,5.32,0,note,1792,920)
  for(let k=0;k<13;k++){
   const z=-2.32+k*.388
   cylinder(sheet,mat('#473b2e'),-4.77,.011,z,.08,.015,'y',18)
   torus(sheet,brass,-5.1,-.112,z,.347,.032,'z')
  }
  for(let k=0;k<3;k++)box(p,mat(['#9ca791','#ca6340','#d7ab5c'][k]),5.3,.276,-1.51+k*.97,.73,.024,.81,.02)
  pencil(scene,6,.13,-.13)
 }else{
  const s1=stack(scene,1.25,.17,-2.07,8.5,4.25,-.044,record(2023),1344,672)
  clip(group(s1,3.41,0,-2.12))
  const s2=stack(scene,-1.42,.35,1.83,8.5,4.25,.028,record(2014),1344,672)
  clip(group(s2,-3.73,0,-2.12))
  pencil(scene,4.21,2.43,.46)
 }
 return {scene,camera,update(u){
  if(notebook){
   eye([-.63+.66*u,10.8-.94*u,2.44-.59*u],[-.22,.3,-.19*u],.01+.022*u)
  }else{
   const t=id==='pair'?u*6.25:6.25+u*8
   const change=step(5.69,8.70,t),x=1.29-2.65*change
   eye([x-.48+.047*t,8.98-.32*step(0,6,t)+.8*Math.sin(change*Math.PI),-.54+3.96*change],[x,.2,-2.07+3.94*change],-.016+.035*change)
  }
 }}
}
