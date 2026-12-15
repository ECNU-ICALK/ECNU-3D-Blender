// SPDX-License-Identifier: MIT
// Two editions of the same team's story. The room, exercise, graphic design,
// monitor graphics, desks and balloon choreography are original staging.
import * as T from 'three'
import {PI,TAU,rng,step,add,group,mesh,mat,glow,box,cylinder,plane,torus,tube,canvas,spot,setup,halo,wood} from './kit.js'
const {sin,cos}=Math
const black=mat('#11151e',.22,.39),pad=mat('#212027',0,.68),steel=mat('#879196',.83,.32),
 silver=mat('#777f88',.67,.34),gold=mat('#d29957',.67,.31),card=mat('#ded8c7',.0,.89),midnight=mat('#182937',.06,.7)
const lit=map=>new T.MeshBasicMaterial({map,toneMapped:false})
function ell(p,m,x,y,z,a,b,c,n=26){
 let o=mesh(p,new T.SphereGeometry(1,n,Math.floor(n*.62)),m,x,y,z)
 o.scale.set(a,b,c);return o
}
function text(g,s,x,y,n,col,align='center',max=2000){
 g.fillStyle=col;g.font='600 '+n+'px "Helvetica Neue","PingFang SC","Microsoft YaHei",sans-serif'
 g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y,max)
}
function rect(g,col,x,y,w,h){g.fillStyle=col;g.fillRect(x,y,w,h)}
function segment(g,pts,col,thick=4){
 g.lineCap=g.lineJoin='round';g.lineWidth=thick;g.strokeStyle=col;g.beginPath()
 for(const [x,y] of pts)g.lineTo(x,y)
 g.stroke()
}
function dot(g,c,x,y,r){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
function keyboard(p,x,y,z,w,portable){
 const k=group(p,x,y,z),b=portable?.061:.143
 const letter=['',' 1234567890-=',' QWERTYUIOP[]',' ASDFGHJKL;','  ZXCVBNM,./','']
 const keys=canvas(1400,480,(g,W,H)=>{
  rect(g,'#10141a',0,0,W,H)

  for(let i=0;i<6;i++){
   let L=i===5?8:14
   let d=1400/L
   for(let j=0;j<L;j++){
    const left=j*d+6,width=d-12
    rect(g,'#2e3339',left,i*80+5,width,66)
    const ch=i?i===5?'':j===0?'':letter[i][j]||'':j===0?'esc':'F'+j
    text(g,ch,left+width*.4,80*i+38,i===0?18:27,'#ede7d9')
   }
  }
 })
 box(k,black,0,b/2,0,w,b,w*.352,.035)
 plane(k,mat('#fff',0,.42,{map:keys,bumpMap:keys,bumpScale:.013}),0,b+.008,0,w*.986,w*.338,true)
 for(let i=0;i<6;i++)box(k,black,0,b+.01,(i-2.5)*w*.0563+w*.0268,w*.99,.01,.01)
}
function notebook(p,x,z,w,ang){
 const a=group(p,x,.033,z);a.rotation.y=ang
 box(a,card,0,0,0,w,.048,w*1.3,.021)
 const lines=canvas(420,550,(g,W,H)=>{
  rect(g,'#f6efd6',0,0,W,H)
  for(let y=39;y<H;y+=27)rect(g,'#b5b1ac',18,y,W-36,1)
  for(let x of [38,42])rect(g,'#97372f',x,5,1,H-10)
  text(g,'A  →  B  →  D  →  E',192,63,23,'#1a4559')
  const pts=[[88,246],[175,115],[241,263],[316,168],[358,270]]
  for(const [a,b] of [[0,1],[0,2],[1,3],[1,2],[2,3],[3,4],[2,4]])segment(g,[pts[a],pts[b]],'#41606e',2)
  for(const [j,[x,y]] of pts.entries()){
   dot(g,'#12394a',x,y,13);dot(g,'#f6efd6',x,y,10)
   text(g,'ABCDE'[j],x,y,12,'#173850')
  }
  text(g,'d(v) = min { d(u) + w(u,v) }',230,347,23,'#244462')
  text(g,'2 + 1 + 3 = 6',212,411,31,'#214658')
 })
 plane(a,mat('#fff',0,.85,{map:lines}),0,.025,0,w,w*1.3,true)
 const pen=group(a,w*.32,.064,w*.26);pen.rotation.y=-.88
 cylinder(pen,midnight,0,0,0,.036,1.21,'x',12);cylinder(pen,gold,.48,0,0,.038,.024,'x',12)
 for(let i=0;i<4;i++)cylinder(pen,steel,-.62-i*.026,0,0,.029-.006*i,.03,'x',10)
}
function board(){
 const map=canvas(1120,630,()=>{}),g=map.image.getContext('2d')
 map.generateMipmaps=false;map.minFilter=T.LinearFilter
 return {map,update(u,t){
  rect(g,'#f2efe7',0,0,1120,630);rect(g,'#162e44',0,0,1120,91)
  text(g,'共享白板',44,44,39,'#fff','left')
  text(g,'三人语音',1016,45,31,'#9eeac6')
  for(let j=0;j<4;j++){let h=18+18*sin(9*t+j)**2;rect(g,'#68efb0',871+j*10,45-h/2,6,h)}
  rect(g,'#dbe4e7',811,91,309,539)
  for(let j=0;j<3;j++){
   let y=196+j*154
   const col=['#0a759c','#b55526','#4b527d'][j]
   dot(g,col,882,y,29);text(g,['武','沪','浙'][j],882,y,26,'#fff')
   text(g,['武汉','上海','浙江'][j],932,y,34,'#193849','left')
   for(let k=0;k<11;k++){
    const v=32*(.5+.5*sin(t*3.7-j*2))*(sin(k*.9+t*12)**2)
    rect(g,col,856+20*k,y+60-v/2,7,v+3)
   }
  }
  for(let i=0;i<23;i++)for(let j=0;j<14;j++)dot(g,'#b7cbcf',32+i*34,127+j*36,1.63)
  const pts=[[126,355],[314,203],[332,457],[532,282],[704,405]]
  const edges=[[0,1,2],[0,2,5],[1,3,1],[1,2,4],[2,3,3],[3,4,3],[2,4,4]]
  for(let [a,b,w] of edges){
   const A=pts[a],B=pts[b];segment(g,[A,B],'#6f8794',5)
  }
  for(let [k,j]of [0,2,5].entries()){
   const [a,b]=edges[j],A=pts[a],B=pts[b],v=step(.09+.206*k,.31+.206*k,u)
   let pt=A.map((x,i)=>x+v*(B[i]-x))
   segment(g,[A,pt],'#e3642b',8)
   if(v>.02&&v<.98){dot(g,'#f5ae68',...pt,19);dot(g,'#811c11',...pt,6)}
  }
  for(const [a,b,w] of edges){
   const x=(pts[a][0]+pts[b][0])/2,y=(pts[a][1]+pts[b][1])/2
   dot(g,'#f2efe7',x,y,20);text(g,String(w),x,y,29,'#1b4d61')
  }
  for(let [j,pt]of pts.entries()){
   dot(g,'#16394e',...pt,35);text(g,'ABCDE'[j],...pt,37,'#fff')
  }
  text(g,'A   →   E',49,157,32,'#244f64','left')
  if(u>.74)text(g,'2 + 1 + 3   =   6',406,557,42,'#b44522')
  map.needsUpdate=true
 }}
}
function headphones(p){
 const h=group(p,-2.62,.42,1.41)
 h.rotation.y=.58;h.name='降噪耳机'
 const band=[]
 for(let i=0;i<=22;i++){let a=PI*i/22;band.push([.883*cos(a),.02+.037*sin(a),-.18-1.25*sin(a)])}
 tube(h,black,band,.091,42)
 tube(h,pad,band.slice(4,-4).map(([x,y,z])=>[x*.95,y,z+.057]),.116,29)
 tube(h,steel,band.map(([x,y,z])=>[x,y+.079,z]),.016,42)
 for(const s of [-1,1]){
  const a=group(h,s*.812,0,.121)
  a.rotation.y=.1*s
  box(a,steel,0,0,-.31,.168,.124,.411,.06)
  cylinder(a,black,0,0,0,.387,.255,'y').scale.z=1.269
  cylinder(a,pad,0,-.182,0,.399,.136,'y').scale.z=1.269
  torus(a,pad,0,-.292,0,.309,.114,'y').scale.z=1.25
  cylinder(a,steel,0,.142,0,.38,.041,'y').scale.z=1.241
  cylinder(a,black,0,.18,0,.367,.063,'y').scale.z=1.239
  ell(a,mat('#343c43',.39,.28),0,.203,0,.365,.069,.441)
  torus(a,gold,0,.26,0,.108,.008,'y')
 }
 tube(p,black,[[-1.905,.542,1.313],[-1.62,.09,1.724],[-1.28,.028,2.1],[-.979,.026,1.731],[-1.587,.047,.967],[-1.388,.139,.63]],.018,32)
}
function dining(env,detail){
 const {scene,camera,eye}=setup(env,34,'#11243a',.289)
 scene.fog.density=.022
 const world=group(scene),p=group(scene)
 box(world,wood('#75492e'),0,-.185,0,17,.37,8.9,.162)
 for(let j=0;j<3;j++)box(world,mat('#342014'),0,.001,-2.28+2.23*j,16.8,.004,.012)
 const lid=group(p,.49,.159,-.912);lid.rotation.x=-.199;lid.name='共享白板 · 三地训练'
 box(p,silver,.49,.085,.325,3.75,.164,2.512,.06)
 box(p,black,.49,.028,.32,3.67,.043,2.465,.016)
 box(lid,black,0,1.132,0,3.73,2.258,.094,.044)
 const white=board()
 plane(lid,lit(white.map),0,1.164,.048,3.56,2.004)
 cylinder(lid,steel,0,2.212,.05,.023,.009,'z',12)
 cylinder(lid,black,0,2.212,.056,.012,.009,'z',12)
 for(let s of[-1,1])cylinder(p,black,.49+1.2*s,.194,-.888,.065,.71,'x')
 keyboard(p,.49,.154,.035,3.30,true)
 box(p,steel,.49,.169,1.039,1.262,.013,.694,.006)
 box(p,silver,.49,.18,1.039,1.239,.012,.675,.005)
 headphones(p)
 notebook(p,3.528,.917,1.63,-.19)
 const teapot=group(world,3.482,.01,-1.411)
 const glaze=mat('#cfdbd6',.05,.27)
 cylinder(teapot,glaze,0,.526,0,.427,1.052)
 torus(teapot,glaze,.465,.485,0,.278,.065)
 torus(teapot,glaze,0,1.049,0,.409,.023,'y')
 cylinder(teapot,mat('#693726',.15,.12),0,1.054,0,.387,.008)
 for(let y of [.16,.232,.911,.939])torus(teapot,midnight,0,y,0,.424,.011,'y')
 const plate=group(world,-3.544,.027,-2.573)
 cylinder(plate,glaze,0,.108,0,.82,.164);torus(plate,glaze,0,.19,0,.787,.056,'y')
 const orange=mat('#d76a12',0,.65)
 for(const [x,y,z] of [[-.325,.552,.184],[.326,.508,.213],[.006,.518,-.32],[-.055,.976,.041]]){
  ell(plate,orange,x,y,z,.339,.31,.335)
  cylinder(plate,mat('#314226'),x,y+.304,z,.052,.039)
 }
 // Evening through a curtained window. The view is symbolic, with no identifiable address.
 const city=canvas(1440,600,(g,W,H)=>{
  const grad=g.createLinearGradient(0,0,0,H)
  grad.addColorStop(0,'#1e4767');grad.addColorStop(.78,'#7ca3ad');grad.addColorStop(1,'#eca36e')
  rect(g,grad,0,0,W,H);let rand=rng(34)
  g.filter='blur(5px)'
  for(let i=0;i<35;i++){
   let x=rand()*W,y=87+rand()*405,w=40+rand()*80
   rect(g,i<18?'#395973':'#14344b',x,y,w,H-y)
   for(let j=1;j<18;j++)for(let k=0;k<4;k++){
    if(rand()>.35)continue
    rect(g,rand()>.25?'#f3a456':'#e1efff',x+7+k*(w-17)/4,y+9+20*j,7,7)
   }
  }
 })
 plane(world,lit(city),0,3.61,-10.56,29,12.09)
 for(let j=-3;j<=3;j++)box(world,midnight,3+5.8*j,3,-9,.152,14,.3)
 box(world,midnight,0,.24,-9,32,.176,.4)
 const curtain=mat('#96694e',0,.73)
 for(const s of [-1,1])for(let k=0;k<10;k++)cylinder(world,curtain,s*(6.6+.742*k),2.7,-8.47+sin(k)*.162,.507,20).scale.z=.551
 for(let i=0;i<3;i++){
  const c=group(world,5.5*i-5.1,.18,-5.39)
  const walnut=mat('#532f20')
  box(c,walnut,0,1.107,0,4.04,.341,.31,.123)
  for(let x of[-1.812,-1.1,0,1.1,1.812])cylinder(c,walnut,x,-.89,0,.091,4.15)
 }
 const shade=group(world,-5.11,1.67,-1.15)
 cylinder(shade,gold,0,-.41,0,.053,2.395)
 cylinder(shade,black,0,-1.593,0,.576,.14)
 mesh(shade,new T.CylinderGeometry(.512,.96,1.553,41),glow('#ffc777',.91),0,1.343,0)
 for(let [y,d] of[[.593,.951],[2.08,.533]])torus(shade,gold,0,y,0,d,.021,'y')
 halo(shade,0,1.14,1,'#ff9a38',5,.29)
 spot(scene,[-4.93,4.024,-.643],[-.93,0,.1],0xffba76,98,1.13,true)
 spot(scene,[4.19,4.74,-5],[.5,0,0],0xb7ddff,169,.95)
 spot(scene,[3.2,4,4],[.5,.9,0],0xffdeb5,55,.9)
 add(scene,new T.PointLight('#c4e4ff',1,3),.43,1.051,-.543)
 function update(u,t){
  const f=.5*u+.5*step(0,1,u)
  white.update(detail?u*.84+.16:u*.16,t+(detail?7:0))
  if(detail){
   eye([.85-1.62*f,2.52-.78*f,6.03-2.74*f],[.68-.222*f,1.145+.143*f,-.86-.17*f],.009-.036*f)
   return
  }
  eye([-4.18+5.86*f,4.21-1.69*f,7.36-1.33*f],[-.83+1.51*f,.909+.236*f,.31-1.17*f],-.055+.064*f)
 }
 update(0,0);return{scene,camera,update}
}
export function create(id,env){
 if(id==='training'||id==='whiteboard')return dining(env,id==='whiteboard')
 if(id==='dhaka'||id==='solved')return arena(env,id==='solved')
 throw Error('Unexpected contest shot '+id)
}

// Published Dhaka scoreboard, ordered by the time the task was solved.
// https://image.icpc.global/wfscoreboard/index.html
const results=[['H',19,'#1a47cf'],['J',91,'#940707'],['C',148,'#54b1d6'],['L',232,'#ed48e2']]
const offwhite='#f8f2da',warm='#fbc587',mint='#70e5bf'
function monitor(p,w,x,bottom,z,map){
 const h=w*.568
 box(p,black,x,.067,z-.18,w*.424,.13,w*.253,.053)
 box(p,silver,x,bottom*.62,z-.39,.253,bottom*1.92,.18,.051)
 box(p,black,x,bottom+h/2,z,w+.116,h+.169,.158,.061)
 const desk=plane(p,lit(map),x,bottom+h/2+.022,z+.081,w,h)
 desk.name='屏幕 · 解题记录'
 box(p,glow('#94eddd'),x+w*.453,bottom-.036,z+.082,.05,.013,.01)
}
function chair(p,x,z,ang){
 const q=group(p,x,0,z);q.rotation.y=ang
 q.name='空位'
 const cloth=mat('#233950',.05,.74)
 box(q,cloth,0,-2.529,0,4.12,.511,3.93,.233)
 box(q,black,0,-2.9,0,3.96,.351,3.71,.172)
 const back=group(q,0,-.372,1.933);back.rotation.x=.087
 box(back,black,0,0,0,4.094,3.88,.322,.155)
 box(back,cloth,0,.077,.105,3.994,3.556,.299,.147)
 box(back,midnight,0,1.292,.199,3.93,.82,.249,.123)
 const trim=mat('#657884',.36,.33)
 tube(back,trim,[[-1.825,-1.5,.232],[-1.92,-.8,.237],[-1.91,1.265,.25],[-1.648,1.629,.25],[0,1.667,.265],[1.648,1.629,.25],[1.91,1.265,.25],[1.92,-.8,.237],[1.825,-1.5,.232]],.025)
 for(let s of [-1,1]){
  for(let j of [-1,1])cylinder(q,steel,s*1.729,-5.1,j*1.637,.106,4.43)
  tube(q,steel,[[s*1.732,-2.92,1.626],[s*1.73,-2.579,1.984],[s*1.728,-.206,2.203]],.109)
 }
}
function stageDisplay(){
 const map=canvas(1252,704,()=>{}),g=map.image.getContext('2d')
 let last=''
 return {map,paint(n,clock){
  if(last===n+'/'+clock)return
  last=n+'/'+clock
  rect(g,'#071c2d',0,0,1252,704)
  rect(g,'#194064',0,0,1252,94)
  text(g,'DHAKA    /    45th WORLD FINALS',45,48,37,offwhite,'left')
  text(g,clock,1200,48,43,warm,'right')
  text(g,'East China Normal University',626,193,64,offwhite)
  const colors=results.map(e=>e[2])
  for(let j=0;j<4;j++){
   const x=77+j*284
   rect(g,j<n?colors[j]:'#142e47',x,284,241,182)
   text(g,j<n?results[j][0]:'·',x+121,383,106,j===2&&j<n?'#13233d':offwhite)
   if(j<n)text(g,results[j][1]+' min',x+121,525,38,'#98c6d8')
  }
  rect(g,'#0d2d40',0,577,1252,128)
  text(g,'NULL',79,640,54,warm,'left')
  text(g,n+'    SOLVED',1173,640,56,n?mint:offwhite,'right')
  map.needsUpdate=true
 }}
}
function sign(p){
 const stem=group(p,4.176,0,-1.356);stem.rotation.y=-.17
 box(stem,silver,0,.052,0,2.17,.1,.765,.033)
 for(let k of [-1,1])cylinder(stem,steel,k*.697,1.177,.03,.048,2.39)
 box(stem,black,0,2.121,.049,3.567,1.611,.114,.036)
 const texture=canvas(1100,480,(g,W,H)=>{
  rect(g,'#ffeac8',0,0,W,H)
  rect(g,'#152947',12,12,W-24,H-24)
  text(g,'NULL',W*.5,184,211,offwhite)
  rect(g,warm,88,316,W-176,4)
  text(g,'East China Normal University',W*.5,393,63,offwhite)
 })
 plane(stem,lit(texture),0,2.121,.109,3.49,1.55)
 stem.name='NULL · 桌牌'
}
function hall(scene){
 const random=rng(501),floor=mat('#12212e',.02,.35),blue=mat('#1f3d5a',.04,.64)
 box(scene,floor,0,-7.496,-5,142,.4,117)
 box(scene,midnight,0,13,-49.41,144,42,.8)
 const banner=canvas(2400,483,(g,W,H)=>{
  const f=g.createLinearGradient(0,0,W,0)
  f.addColorStop(0,'#051e3e');f.addColorStop(.5,'#153263');f.addColorStop(1,'#042047')
  rect(g,f,0,0,W,H)
  for(let j=0;j<44;j++){
   const d=j*3
   g.strokeStyle=j%2?'#9ae4f12e':'#efa54d22';g.beginPath();g.lineWidth=2;g.moveTo(0,8*j)
   g.bezierCurveTo(604,888-d,1996,182-d,W,331+d);g.stroke()
  }
  text(g,'D H A K A     ·     2 0 2 2',1200,143,68,warm)
  text(g,'WORLD   FINALS',1200,323,176,'#c4ddf4')
 })
 plane(scene,lit(banner),0,14.345,-48.84,41,8.251)
 for(let j=-3;j<=3;j++){
  const x=j*17.76
  box(scene,blue,x,12,-47.965,.48,41,.818)
  for(let s of [-1,1]){
   box(scene,glow('#68b9d8',.63),x+.299*s,12,-47.489,.098,40,.123)
   const y=s===1?23.25:6.441
   box(scene,blue,x,y,-47,17.73,.55,.628)
   for(let k=0;k<6;k++){
    const X=x+(k-2.5)*2.849
    const col=(k+j)%3?'#9edbff':'#ffc37d'
    cylinder(scene,glow(col),X,y,-46.641,.168,.211,'z',10)
    halo(scene,X,y,-46.34,col,3.335,.484)
   }
  }
 }
 for(let ix=-6;ix<=6;ix++){
  if(Math.abs(ix)<2)continue
  for(let iy=0;iy<4;iy++){
   const y=8.19+iy*4.15
   const poles=group(scene,ix*6.821,y,-46.437)
   box(poles,blue,0,0,0,6.279,.479,.181)
   for(let j=0;j<6;j++){
    const x=j-2.63,col=random()>.54?'#c7e7ff':'#f7972f'
    cylinder(poles,glow(col,.678),x,.443,.153,.09,.12,'z',9)
    halo(poles,x,.449,.316,col,1.657,.526)
   }
  }
 }
 // Distant desks and light rigs are kept low-poly and in theatrical haze.
 for(let j=0;j<=2;j++){
  for(let k=-3;k<=3;k++){
   if(!j&&!k)continue
   const px=18.12*k+(j===1?8.61:0),pz=-15.54*j
   const row=group(scene,px,0,pz)
   box(row,blue,0,-3.56,-2.067,16.315,7,4.271)
   box(row,steel,0,0,-.592,16.339,.202,7.145)
   box(row,black,0,2.78,-1.58,5.32,3.26,.181)
   box(row,black,0,.89,-1.8,.348,1.84,.275)
   for(let s of [-1,1]){
    box(row,black,4.19*s,1.601,-1.05,2.624,1.31,.293)
    box(row,blue,4.61*s,-.891,4.37,3.701,4.348,.289)
   }
   for(let m=0;m<3;m++){
    let x=4.5-4.51*m
    box(row,blue,x,-1.983,3.947,3.559,.142,3.793)
   }
   const col=['#4d75cb','#f88f3c','#59b1b2'][Math.floor(random()*3)]
   box(row,glow(col,.634),0,3.721,-1.48,4.958,.089,.013)
   for(let n=0;n<8;n++){
    let y=random()*2.1
    box(row,glow('#66a2c9',.28),-1.09,1.362+y,-1.48,.45+random()*1.755,.073,.011)
   }
  }
 }
}
function makeBalloons(scene){
 const list=[]
 const shape=new T.SphereGeometry(1,48,34),pos=shape.attributes.position
 for(let j=0;j<pos.count;j++){
  const y=pos.getY(j),r=1+.16*y
  pos.setX(j,pos.getX(j)*r);pos.setZ(j,pos.getZ(j)*r)
 }
 shape.computeVertexNormals()
 const xs=[-4.43,-1.592,1.357,4.282],ys=[6.55,8.22,7.22,8.686]
 for(let k=0;k<4;k++){
  const [symbol,time,col]=results[k],a=group(scene)
  a.name='通过 '+symbol+' · '+time+' 分钟'
  const surface=canvas(1536,768,(g,w,h)=>{
   rect(g,col,0,0,w,h)
   text(g,symbol,.25*w,.473*h,157,k===2?'#0a2954':'#ffffff')
  })
  const shell=mat('#fff',.14,.229,{map:surface,emissive:col,emissiveIntensity:.136})
  const bulb=mesh(a,shape,shell,0,0,0)
  bulb.scale.set(1.29,1.632,1.29)
  mesh(a,new T.ConeGeometry(.107,.21,14),mat(col),0,-1.676,0)
  torus(a,gold,0,-1.619,0,.048,.011,'y')
  const root=[xs[k]*.72,.085,-3.52]
  const line=cylinder(scene,mat('#eadab3',.24,.43),0,0,0,.009,1,'y',6)
  const knot=cylinder(scene,midnight,root[0],root[1],root[2],.139,.143,'y',9)
  knot.name='气球坠'
  list.push({x:xs[k],y:ys[k],a,line,point:new T.Vector3(...root)})
 }
 return(u,t)=>{
  let count=0
  list.forEach(({x,y,a,line,point},k)=>{
   const start=.018+.123*k
   const f=step(start,start+.166,u)
   if(f>.38)count++
   a.visible=line.visible=f>0
   const q=t*2.108+k*1.72
   a.scale.setScalar(.985+.015*f)
   a.position.set(x+.149*sin(q),3.076+(y-3.076)*f+.128*sin(q*.67),-6.76+3.148*f+.133*cos(q))
   a.rotation.set(-.06+.052*sin(q),.171*cos(q*.643),-.062*x+.039*sin(q*.686))
   const knot=new T.Vector3(0,-1.677,0).applyQuaternion(a.quaternion).add(a.position)
   line.position.lerpVectors(knot,point,.5);line.scale.y=knot.distanceTo(point)
   line.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),knot.sub(point).normalize())
  })
  return count
 }
}
function arena(env,solved){
 const {scene,camera,eye}=setup(env,solved?39:37,'#061628',.321)
 scene.fog.density=.018
 hall(scene)
 const p=group(scene);p.name='达卡 · 赛场'
 box(p,mat('#345367',.04,.46),0,-.17,-.604,16.875,.328,7.41,.103)
 box(p,midnight,0,-.39,-.604,16.764,.151,7.32,.052)
 for(let side of [-1,1])for(let s of [-1,1])box(p,steel,7.728*side,-3.811,-.45+3*s,.245,7.085,.245)
 chair(p,-4.305,4.988,.31);chair(p,4.352,5.213,-.399)
 const scr=stageDisplay()
 monitor(p,5.368,-.37,1.188,-1.536,scr.map)
 sign(p)
 keyboard(p,-.554,.013,1.24,4.451,false)
 box(p,pad,2.843,.046,1.044,1.757,.073,1.88,.033)
 ell(p,black,2.839,.202,.98,.314,.204,.499)
 box(p,silver,2.839,.398,.822,.054,.047,.135,.023)
 box(p,glow('#61e6ec'),2.843,.343,1.299,.11,.021,.043)
 tube(p,black,[[2.841,.192,.554],[2.768,.04,.045],[2.091,.036,-.219],[2.079,.036,-.951],[1.552,.035,-1.613],[.251,.195,-2.11]],.021)
 notebook(p,-4.236,.575,2.551,-.22)
 const side=group(p,-5.333,0,-1.93)
 cylinder(side,steel,0,.736,0,.321,1.461)
 torus(side,gold,0,1.415,0,.317,.026,'y')
 cylinder(side,black,0,1.512,0,.338,.182)
 const rise=solved?makeBalloons(scene):null
 spot(scene,[-7.34,11.145,4.061],[-.36,1,0],0xffd6a1,287,.92,true)
 spot(scene,[8.32,9.943,-6.663],[0,2.38,-1],0x96cfff,376,1.104)
 spot(scene,[2.013,6.23,6.3],[.411,3.77,-2.8],0xffd4a1,131,1.08)
 const glare=add(scene,new T.PointLight('#77b7ff',3.11,5.91),-.22,1.343,-.538)
 const beams=[]
 for(let side of [-1,1]){
  const p=group(scene,side*12.1,18,-18)
  const cone=mesh(p,new T.CylinderGeometry(.23,3.75,27.15,22,1,true),
   new T.MeshBasicMaterial({color:side===1?'#7ab6f1':'#fff0aa',transparent:true,opacity:.038,blending:T.AdditiveBlending,depthWrite:false}),0,-13.62,0)
  cone.castShadow=cone.receiveShadow=false
  halo(p,0,0,.5,'#ffe9aa',6.626,.75)
  beams.push(p)
 }
 function update(u,t){
  const f=.68*u+.32*step(0,1,u)
  for(const [k,b]of beams.entries()){
   b.rotation.z=(k===0?1:-1)*(.315+.315*sin(1.124*t+k*1.36))
   b.rotation.x=.21*cos(.71*t+k)
  }
  if(solved){
   const n=rise(u,t)
   const m=n===0?18:results[n-1][1]
   scr.paint(n,String(Math.floor(m/60)).padStart(2,'0')+' : '+String(m%60).padStart(2,'0'))
   glare.intensity=2.45+1.95*n
   eye([5.13-10.33*f,3.64+4.26*f,9.61+3.28*f],[.44-.69*f,3.15+2.672*step(.015,.475,u)-.638*f,-2.534],-.046+.075*f)
  }else{
   scr.paint(0,'00 : '+String(Math.floor(u*18)).padStart(2,'0'))
   eye([5.326-6.029*f,3.369-.84*f+1.528*sin(PI*f),15.381-7.011*f],[.126+.419*f,1.46+.833*f,-1.018],.021-.039*f)
  }
 }
 update(0,0);return {scene,camera,update}
}
