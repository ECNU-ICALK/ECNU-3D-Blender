// SPDX-License-Identifier: MIT
// Generic period equipment. Screen lettering is newly designed for the film.
import * as T from 'three'
import {PI,TAU,step,rng,add,mesh,group,mat,glow,box,cylinder,torus,tube,plane,canvas,tag,halo,spot,setup,lights,table,wood,paperTexture} from './kit.js'
const {sin,cos}=Math
const charcoal=mat('#212927',.14,.41),ivory=mat('#bfb698',.06,.65),key=mat('#d7d2b2',.08,.5),edge=mat('#131b19',.15,.45),chrome=mat('#858e85',.79,.27)
const serif='"Songti SC",serif',song='"Kaiti SC","STKaiti",serif',fixed='"SF Mono","PingFang SC",monospace'
function text(g,s,x,y,size,col='#bdffcf',align='left',font=fixed,weight=500){
 g.font=weight+' '+size+'px '+font;g.fillStyle=col;g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y)
}
function crt(id,env){
 const {scene,camera,eye}=setup(env,31,'#071c20',.23)
 const data=id==='database',filament=glow('#a0f695')
 table(scene,'#603822')
 spot(scene,[-3,9,4],[0,2,0],0xffd2a0,265,.9,true)
 spot(scene,[7,5,-4],[1,3,2],0x81d7f6,246,1.03)
 spot(scene,[0,5,9],[0,1,2],0xacccff,54,.84)
 const face=group(scene,.85,0,-.94)
 cylinder(face,edge,0,.18,-1.46,2.49,.34,'y',62)
 const body=group(face,0,2.69,0);body.rotation.x=-.055
 box(body,ivory,0,0,-2.29,6.43,4.65,4.13,.24)
 box(body,ivory,0,0,-.02,6.73,4.86,.55,.218)
 box(body,charcoal,0,.206,.252,6.13,3.99,.203,.15)
 box(body,edge,0,.206,.325,5.91,3.83,.11,.105)
 for(let j=0;j<23;j++){
  for(let sign of[-1,1])box(body,charcoal,3.216*sign,1.39,-.594-j*.144,.014,.85,.049)
  box(body,edge,-2.72+j*.084,-2.095,.26,.032,.245,.014)
 }
 for(let x of[1.59,1.99]){
  cylinder(body,charcoal,x,-2.077,.289,.143,.159,'z',32)
  box(body,key,x+.021,-2.008,.375,.015,.082,.011).rotation.z=-.3
 }
 cylinder(body,filament,2.49,-2.08,.277,.047,.028,'z')
 halo(body,2.49,-2.08,.306,0x63ff88,.45,.58)
 box(body,edge,0,-2.085,.262,1.56,.29,.044,.016)
 tag(body,'TERMINAL','#ccc4a9',0,-2.087,.29,1.35,.207)
 const tubegeo=new T.PlaneGeometry(5.65,3.618,44,38)
 let attribute=tubegeo.attributes.position
 for(let n=0;n<attribute.count;n++){
   const x=attribute.getX(n),y=attribute.getY(n)
   attribute.setXYZ(n,x*(1-.017*y*y),y*(1-.008*x*x),.204*(1-x*x/8)*(1-y*y/3.32))
 }
 tubegeo.computeVertexNormals()
 const map=canvas(1130,724,()=>{})
 const screen=mesh(body,tubegeo,new T.MeshBasicMaterial({map,toneMapped:false}),0,.2,.391)
 screen.castShadow=screen.receiveShadow=false
 const glass=mesh(body,tubegeo,mat('#a7d5d3',.48,.3,{transparent:true,opacity:.075}),0,.2,.401)
 glass.castShadow=false
 const base=group(face,0,.14,2.66);base.rotation.x=.1
 box(base,ivory,0,0,0,7.62,.32,2.18,.098)
 box(base,charcoal,0,.16,0,7.25,.036,1.881,.011)
 let keys=[]
 for(let j=0;j<5;j++)for(let k=0;k<20;k++){
  if(j===4&&k>2&&k<10)continue
  let x=(k-9.5)*.355,y=(j-2)*.36
  if(j===4&&k===2)x+=1.243
  let h=box(base,k===19&&j===3?mat('#ce5b38'):k>15||j===0||!k?charcoal:key,x,.244,y,j===4&&k===2?2.813:.312,.184,.323,.033)
  if(j>0&&j<4&&k>0&&k<=9)tag(h,'QWERTYUIOASDFGHJKLZXCVBNM,.'[(j-1)*9+k-1],'#233133',0,.094,0,.145,.152,true)
  keys.push(h)
 }
 tube(face,charcoal,[[-2.89,.26,1.66],[-3.61,.13,.95],[-3.92,.18,-1.05],[-3.54,.61,-2.69]],.041)
 const tower=group(scene,6.53,0,-2.35)
 box(tower,ivory,0,2.22,0,3.9,4.37,5.19,.13)
 for(let j=0;j<2;j++){
  const y=3.6-j*.91
  box(tower,charcoal,0,y,2.597,3.35,.87,.064,.036)
  box(tower,edge,0,y+.043,2.639,2.7,.114,.04)
  cylinder(tower,chrome,.98,y,.024+2.646,.103,.066,'z')
  box(tower,charcoal,.98,y-.116,2.718,.093,.35,.094,.027)
  cylinder(tower,j?edge:glow('#ff7652'),-1.38,y-.232,2.64,.044,.03,'z')
 }
 for(let j=0;j<12;j++)box(tower,charcoal,-.15,.42+j*.12,2.602,2.95,.037,.013)
 const rnd=rng(5)
 for(let i=0;i<7;i++){
  const b=group(scene,-5.1,.19+i*.335,-1.75);b.rotation.y=.13*rnd()-.07
  box(b,mat('#ded2a5'),0,0,0,3.4,.311,4.2,.022)
  box(b,mat(['#315465','#6c3f31','#25312b'][i%3]),0,0,2.12,3.47,.325,.08,.034)
  if(i<3)tag(b,['程序设计','计算机原理','离散数学'][i],'#e1c8a0',.14,0,2.17,1.47,.211)
 }
 for(let k=0;k<15;k++){
   let b=group(scene,(k-7)*1.65,0,-8.3)
   box(b,charcoal,0,3.1,0,1.645,6.1,.92)
   for(let j=0;j<5;j++){
    box(b,mat('#4f6361'),0,.711+j*1.11,.481,1.523,1.08,.06)
    box(b,chrome,0,.711+j*1.11,.57,.522,.065,.13)
   }
 }
 const back=add(scene,new T.PointLight(0x75ffc4,7,6),.44,2.16,2)
 const g=map.image.getContext('2d')
 function display(u,t){
   const a=g.createRadialGradient(510,343,60,530,312,640)
   a.addColorStop(0,'#133628');a.addColorStop(.91,'#041b17');a.addColorStop(1,'#050e11')
   g.fillStyle=a;g.fillRect(0,0,1130,724)
   g.save();g.shadowColor='#65ff94';g.shadowBlur=10
   if(data){
    text(g,'E C N I S',89,102,70)
    text(g,'汉字关系数据库',1006,106,49,'#aaffbd','right')
    g.fillStyle='#82cda8';g.fillRect(91,170,923,4)
    for(let [j,w]of ['编　号       课程名称','  01         离散数学','  02         编译原理','  03         图　　论'].entries()){
     g.save();g.globalAlpha=j===0?1:step(j*.115-.05,j*.115+.06,u)
     text(g,w,127,244+89*j,51,j?'#b9ffd3':'#70c4a3');g.restore()
    }
    text(g,'查询示意',1003,620,36,'#7eb399','right')
   }else{
    const n=Math.round(6*step(.09,.63,u))
    text(g,'中 文 显 示',92,124,44)
    g.fillStyle='#73c290';g.fillRect(91,176,930,2)
    const chars='华东师范大学'
    for(let i=0;i<n;i++)text(g,chars[i],205+i*139,345,118,'#bdffbd','center',serif)
    if(sin(9*t)>-.2){g.fillStyle='#b9feba';g.fillRect(157+n*139,426,88,8)}
    text(g,'汉 字 字 符 终 端',560,564,46,'#76cd8f','center')
   }
   g.restore()
   g.fillStyle='#07170e47';for(let j=0;j<724;j+=4)g.fillRect(0,j,1130,1.4)
   g.fillStyle='#97fac20a';g.fillRect(0,((t*104)%860)-165,1130,131)
   map.needsUpdate=true
 }
 return {scene,camera,update(u,t){
  display(u,t)
  back.intensity=(data?5.5:3+4*step(.1,.63,u))+.11*sin(t*26)
  keys.forEach((k,j)=>k.position.y=.244-Math.max(0,sin(17*t+j*6))**6*.062*(j===24+Math.floor(41*u)?1:0))
  if(data)eye([2.85-u*2.9,3.35-u*.45,9.3-1.54*u],[.37+u*.31,2.72+.19*u,-.57],.008*sin(u*PI))
  else eye([-4.54+u*7.39,5.3-u*1.95,11.53-2.23*u],[.37,2.33+.39*u,-.57],-.024*(1-u))
 }}
}
export function create(id,env){
 if(id==='terminal'||id==='database')return crt(id,env)
 return yearbook(env)
}

// The inner pages of a handbound anniversary volume, on a reading table.
// Text and ornaments are original and are not a reproduction of any document.
function yearbook(env){
 const {scene,camera,eye}=setup(env,31,'#142025',.25)
 table(scene,'#76412b');lights(scene)
 const v=group(scene,.15,.48,0);v.rotation.y=-.133
 const w=4.47,h=6.18
 const leather=mat('#084441',.05,.49),page=mat('#e9dbba',0,.8),metal=mat('#d3a45d',.75,.35)
 for(let sign of[-1,1]){
  box(v,leather,sign*(w/2+.04),-.416,0,w+.157,.1,h+.23,.045)
  for(let j=0;j<12;j++)box(v,j%2?mat('#cda978'):page,sign*(w/2+.04),-.348+.029*j,0,w+.03,.026,h,.008)
  const paper=canvas(1120,1546,(g,W,H)=>{
    paperTexture(g,W,H,'#f1e2be')
    const ink='#153a3c',gold='#995332'
    g.strokeStyle=gold;g.lineWidth=3;g.strokeRect(73,70,W-146,H-140)
    g.lineWidth=1;g.strokeRect(85,82,W-170,H-164)
    if(sign>0){
      text(g,'华 东 师 范 大 学',W/2,335,66,ink,'center',serif,600)
      text(g,'软件学院',W/2,633,172,ink,'center',song,700)
      g.fillStyle=gold;g.fillRect(281,832,558,4)
      text(g,'二〇〇二年一月',W/2,1062,82,gold,'center',serif,600)
    }else{
      text(g,'2002',W/2,561,253,ink,'center','Georgia')
      text(g,'一　月',W/2,796,68,gold,'center',serif,600)
      for(let j=1;j<=31;j++){
        const index=j+1,x=242+106*(index%7),y=959+80*Math.floor(index/7)
        text(g,String(j),x,y,46,index%7===0||index%7===6?gold:ink,'center','Georgia')
      }
    }
    const q=g.createLinearGradient(sign>0?0:W,0,sign>0?198:W-198,0)
    q.addColorStop(0,'#3f2c18a0');q.addColorStop(.56,'#ffeecd26');q.addColorStop(1,'#f1e2be00')
    g.fillStyle=q;g.fillRect(0,0,W,H)
  })
  const geom=new T.PlaneGeometry(w,h,64,2),pos=geom.attributes.position
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i)+sign*w/2
   pos.setXYZ(i,x,.05+.184*sin(PI*Math.sqrt(Math.abs(x/w))),-pos.getY(i))
  }
  geom.computeVertexNormals()
  mesh(v,geom,mat('#fff',0,.87,{map:paper,side:T.DoubleSide}),0,0,0)
 }
 const pen=group(v,4.996,.018,.437);pen.rotation.y=.157
 cylinder(pen,charcoal,0,0,0,.119,4.42,'z')
 cylinder(pen,metal,0,0,2.28,.091,.14,'z')
 for(const z of[-2.196,-1.98,-.87,-.79,1.89,2.18])torus(pen,metal,0,0,z,.116,.02)
 box(pen,metal,0,.125,-1.666,.039,.049,.876,.014)
 const ribbon=mat('#841e16')
 box(v,ribbon,-.089,.036,.552,.166,.024,7.28).rotation.y=-.028
 for(let j=0;j<2;j++){
  box(v,leather,-6.65,.08+.39*j,-1.08,2.51,.34,4.86,.045)
  for(let z of[.64,.79,1.04])box(v,metal,-6.65,.262+.39*j,z,2.38,.006,.023)
 }
 return{scene,camera,update(u,t){
   eye([-3.21+u*6.3,12.1-u*2.28,6.83-u*2.89],[.214+u*1.16,.44,-.04],.053-.084*u)
 }}
}
