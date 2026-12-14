// 衔接校园与室内的空间示意。门廊、窗扇、花砖和灯饰是时期风格参照，未作为档案中的实测建筑细节。
// 局部坐标 X 向右，沿 +Y 从门外走入；所有尺寸以米计。Z 为该幕地坪的绝对高程。
import * as T from 'three'
export const portals={
 inaugural:{y:-17.4,z:-1.04,half:9.76,join:1.17,H:6.18,sill:0x998367,stone:0xe1caa5,wall:0xcab18c,dado:0x88543b,wood:0x603527,trim:0x94583b,frame:0x46332a},
 workshop:{y:-5,z:0,half:4,join:1,H:3.64,sill:0x928f80,stone:0xc8bba4,wall:0xd4c6a6,dado:0x71877b,wood:0x304849,trim:0x48615d,frame:0x293f40},
 expo:{y:-6,z:0,half:4.45,join:1.5,H:4.41,sill:0x9a917e,stone:0xb59a74,wall:0xb99b71,dado:0x7e2b20,wood:0x732b23,trim:0xb24f31,frame:0x431919},
 defense:{y:-7.5,z:0,half:4.585,join:1.27,H:3.55,sill:0x9b9380,stone:0xd8c29b,wall:0xddcfaa,dado:0x7a9c85,wood:0x68412e,trim:0x966142,frame:0x443122},
 visit83:{y:-4.5,z:0,half:4.52,join:.5,H:3.58,sill:0x9f9381,stone:0xdcd2ba,wall:0xc0b59d,dado:0x294a4b,wood:0x375754,trim:0x56817d,frame:0x284745}
}
const {PI,sin,cos}=Math,V=(...p)=>new T.Vector3(...p)
const brass=0xb78b52,gold=0xe6bf7b,iron=0x372f29,pale=0xf1e1bd
const cube=new T.BoxGeometry(),dome=new T.SphereGeometry(1,16,11)
function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function kit(){
 const materials=new Map()
 function place(p,o,x=0,y=0,z=0,a=0){
  if(p)p.add(o)
  o.position.set(x,y,z);o.rotation.z=a
  return o
 }
 function group(p,name,...t){let o=place(p,new T.Group(),...t);o.name=name;return o}
 function draw(p,g,c,x,y,z,style=''){
  const key=c+'-'+style
  if(!materials.has(key)){
   const opt=style==='patina'?{metalness:.44,roughness:.4}:style==='polish'?{roughness:.38}:
    style==='opal'?{emissive:0xffc481,emissiveIntensity:1.14}:
    style==='pane'?{roughness:.2,metalness:.12,emissive:0x5c726a,emissiveIntensity:.17}:
    {roughness:.81}
   materials.set(key,new T.MeshStandardMaterial({color:c,side:T.DoubleSide,...opt}))
  }
  let o=new T.Mesh(g,materials.get(key));o.castShadow=o.receiveShadow=true
  return place(p,o,x,y,z)
 }
 function box(g,c,x,y,z,w,d,h,style){
  const o=draw(g,cube,c,x,y,z,style);o.scale.set(w,d,h);return o
 }
 function ball(g,c,x,y,z,w,d,h,style){
  const o=draw(g,dome,c,x,y,z,style);o.scale.set(w,d,h);return o
 }
 function rod(g,c,a,b,r,r2=r,n=10,style=''){
  const v=V(...b).sub(V(...a)),o=draw(g,new T.CylinderGeometry(r2,r,v.length(),n),c,0,0,0,style)
  o.position.copy(V(...a).lerp(V(...b),.5))
  o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o
 }
 function col(g,c,x,y,a,b,r,r2=r,n=12,style=''){
  return rod(g,c,[x,y,a],[x,y,b],r,r2,n,style)
 }
 function frame(g,c,x,y,z,w,h,b,t,style=''){
  for(let s of [-1,1]){
   box(g,c,x+s*(w-b)/2,y,z,b,t,h,style)
   box(g,c,x,y,z+s*(h-b)/2,w-2*b,t,b,style)
  }
 }
 function glaze(g,x,y,z,w,h,div,rows,c,seed){
  const colors=[0x6f8b8d,0x7c9395,0x738785,0x40575a,0x46635f,0x485d5b,0x4c6967,0x4b6160]
  const random=rng(seed)
  frame(g,c,x,y,z,w+.099,h+.096,.057,.105)
  for(let i=0;i<div;i++)for(let j=0;j<rows;j++){
   const xc=x+((i+.5)/div-.5)*w,zc=z+((j+.5)/rows-.5)*h
   const tone=colors[Math.floor(random()*(j===rows-1?3:5))+(j===rows-1?0:3)]
   box(g,tone,xc,y+.008,zc,w/div-.008,.03,h/rows-.008,'pane')
   box(g,0xadc1b6,xc-w/div/2+.023,y-.009,zc,.007,.003,h/rows-.038)
   box(g,0x7e8c85,xc,y-.009,zc+h/rows/2-.021,w/div-.037,.003,.005)
  }
  for(let i=0;i<=div;i++)box(g,c,x-w/2+w*i/div,y,z,.027,.069,h+.011)
  for(let i=0;i<=rows;i++)box(g,c,x,y,z-h/2+h*i/rows,w+.018,.067,.029)
 }
 function lamp(parent,x,y,z,era){
  const g=group(parent,'壁灯 · 黄铜座与乳白灯罩',x,y,z)
  const m=era==='expo'?0x7d4825:iron
  box(g,m,0,0,0,.168,.074,.36)
  frame(g,brass,0,-.039,0,.148,.353,.01,.011,'patina')
  for(let k of [-1,1])ball(g,brass,0,-.046,k*.136,.009,.006,.009,'patina')
  rod(g,m,[0,0,-.09],[0,-.262,-.09],.028,.018)
  rod(g,m,[0,-.246,-.09],[0,-.246,.048],.018,.024)
  for(let [a,b,r,t] of [[.006,.045,.043,.121],[.045,.076,.128,.134],[.076,.102,.104,.117]]) col(g,m,0,-.246,a,b,r,t,18,'patina')
  if(era==='expo'){
   col(g,0xffdda4,0,-.246,.092,.452,.125,.125,6,'opal')
   for(let i=0;i<6;i++)col(g,m,sin(i*PI/3)*.132,-.246+cos(i*PI/3)*.132,.069,.477,.009)
   col(g,m,0,-.246,.448,.556,.192,.042,6,'patina')
   ball(g,gold,0,-.246,.577,.028,.028,.032,'patina')
  }else{
   ball(g,0xfff0cd,0,-.246,.214,.134,.134,.172,'opal')
   col(g,brass,0,-.246,.371,.397,.069,.024,18,'patina')
  }
 }
 return {group,draw,box,ball,rod,col,frame,glaze,lamp}
}
// 实心木棂间嵌磨砂玻璃。两扇门绕独立铰链向过道外侧打开，中央保留净空。
function door(p,k,t,s,id){
 const {group,box,ball,rod,col,frame,glaze}=k
 const W=1.579,H=3.412
 const d=group(p,s===1?'右扇 · 黄铜执手':'左扇 · 黄铜执手',s*1.648,-.188,.035,-s*(id==='inaugural'?1.01:id==='expo'?1.045:id==='workshop'?.352:.904))
 // 以局部 sX 为门扇展开方向，-Y 是面向观众的一面。
 const x=s*W/2,a=t.wood,b=t.trim
 box(d,a,x,0,H/2,W,.086,H,'polish')
 const color=id==='expo'?0xdc9b50:b
 for(let face of [-1,1]){
  const y=face*.049
  for(let u of [.071,W-.071])box(d,a,s*u,y,H/2,.126,.039,H-.019)
  for(let [z,h] of [[.096,.171],[1.085,.126],[2.996,.115],[3.333,.121]])box(d,a,x,y,z,W-.26,.044,h)
  for(let q of [-1,1]){
   const X=x+q*.31
   box(d,t.frame,X,face*.052,.59,.597,.029,.751)
   frame(d,b,X,face*.063,.59,.58,.741,.038,.036)
   frame(d,t.wood,X,face*.079,.59,.513,.671,.024,.018)
   box(d,a,X,face*.068,.59,.439,.029,.567,'polish')
   frame(d,color,X,face*.082,.59,.444,.575,.009,.011)
  }
  frame(d,b,x,face*.061,3.167,1.186,.179,.025,.032)
  box(d,t.frame,x,face*.053,3.167,1.113,.023,.099)
  for(let j=-7;j<=7;j++)box(d,color,x+.071*j,face*.068,3.167,.022,.024,.082)
  const xx=s*(W-.078)
  box(d,brass,xx,face*.077,1.155,.114,.017,.532,'patina')
  frame(d,0x896237,xx,face*.089,1.155,.097,.481,.009,.005,'patina')
  for(let z of [.957,1.356])rod(d,gold,[xx,face*.08,z],[xx,face*.164,z],.024,.015,16,'patina')
  col(d,brass,xx,face*.164,.933,1.38,.018,.018,16,'patina')
  for(let z of [.966,1.335])col(d,gold,xx,face*.164,z,z+.019,.022,.022,16,'patina')
  for(let z of [.889,1.46])ball(d,brass,xx,face*.078,z,.038,.013,.038,'patina')
  ball(d,iron,xx,face*.093,.89,.009,.005,.009);box(d,iron,xx,face*.093,.878,.009,.005,.016)
 }
 // 玻璃后为深色室内反光，压条和锁孔保留出入两侧的厚度。
 glaze(d,x,-.096,2.039,1.161,1.628,id==='expo'?5:3,4,t.frame,309+s)
 frame(d,b,x,-.121,2.039,1.289,1.753,.025,.031)
 if(id==='expo')for(let j=0;j<4;j++)for(let i=-1;i<=1;i++){
  const X=x+i*.39,Z=1.43+.406*j
  for(let a of [-1,1])for(let b of [-1,1])
   rod(d,brass,[X+a*.185,-.144,Z],[X,-.144,Z+b*.202],.009,.009,5,'patina')
  ball(d,gold,X,-.149,Z,.02,.009,.02,'patina')
 }
 for(let j of [.349,1.631,3.02]){
  col(d,brass,0,0,j-.096,j+.096,.031,.031,13,'patina')
  for(let z of [-.112,-.036,.036,.112])col(d,0x624328,0,0,j+z-.008,j+z+.008,.033)
 }
}
function masonry(g,k,side,pal,min,max,z0,z1,seed,step=.098){
 const {box}=k,rand=rng(seed),dw=step*2.95
 for(let j=0;j<(z1-z0)/step-.5;j++){
  let a=min
  while(a<max-.015){
   const w=Math.min(max-a,a===min&&j%2?dw*.5:dw)
   box(g,pal[Math.floor(rand()*pal.length)],side*(a+w/2),-.181-rand()*.006,z0+step*(j+.5),w-.006,.021,step-.006)
   a+=w
  }
 }
}
function planter(g,k,x,y,s){
 const {group,box,col}=k,rand=rng(x<0?11:39)
 const pot=group(g,'釉陶花器 · 阔叶盆栽',x,y,.002)
 pot.scale.setScalar(s)
 col(pot,0xa06145,0,0,.006,.406,.194,.258,22)
 col(pot,0x9a533a,0,0,.363,.442,.269,.273,22)
 col(pot,0x5c3922,0,0,.442,.445,.25,.25,22)
 col(pot,0x8c4331,0,0,.004,.047,.206,.202,22)
 col(pot,0xba7451,0,0,.398,.415,.277,.277,22)
 for(let i=0;i<23;i++){
  const u=i*2.4+rand()*.17,l=.27+rand()*.384,h=.42+rand()*.544,f=.17+rand()*.51
  const geom=new T.BufferGeometry(),xyz=[],ix=[]
  for(let j=0;j<=10;j++){
   let q=j/10,b=.068*Math.pow(Math.max(0,sin(PI*q)),.77),d=f*(q*q*.48+q*.52),z=.439+h*q-l*q*q*q
   for(let side of [-1,0,1])xyz.push(cos(u)*d+side*b*sin(u),sin(u)*d-side*b*cos(u),z+(side===0?.023:0)*sin(PI*q))
   if(j>0)for(let m of [0,1]){
    let a=j*3+m
    ix.push(a-3,a-2,a+1,a-3,a+1,a)
   }
  }
  geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geom.setIndex(ix);geom.computeVertexNormals()
  k.draw(pot,geom,[0x4f6a3e,0x35543b,0x536734,0x3a522c,0x6e8242][i%5],0,0,0)
 }
}
function portico(g,k,t,id){
 const {group,box,col,rod,frame,glaze,lamp}=k
 const theatre=id==='inaugural',expo=id==='expo',campus=id==='defense'||id==='workshop'
 const wood=t.wood,stone=t.stone,H=3.49
 // 门洞。高度 3.49 米，底部折边仅 6 毫米。
 const top=theatre?6.63:campus?4.66:7.897
 box(g,theatre?0x95503d:stone,0,0,(3.507+top)/2,23,.346,top-3.507)
 if(theatre||campus){
  const p=group(g,'檐下砖带、齿饰与压顶')
  for(const [z,h,d,c] of [[-.294,.156,.28,stone],[-.19,.064,.43,t.sill],[-.117,.092,.58,stone],[-.044,.06,.671,stone],[.018,.079,.733,t.frame]]){
   box(p,c,0,-.165,top+z,23+d,d,h)
  }
  if(theatre){
   const tones=[0x95462f,0x974d37,0x9a4934,0xa75539,0x864431,0xae6043]
   masonry(p,k,1,tones,-1.852,1.852,3.58,4.67,51,.105)
   masonry(p,k,1,tones,-11.5,11.5,4.604,6.52,61,.105)
   for(let j=-49;j<=49;j++)box(p,stone,j*.232,-.316,6.264,.104,.183,.176)
   for(let j=-3;j<=3;j++){
    const x=Math.sign(j)*(3.71+(Math.abs(j)-1)*3.24)
    const w=j?1.69:2.52
    glaze(p,x,-.243,5.401,w,.671,j?6:8,2,t.frame,j+5)
    frame(p,stone,x,-.291,5.401,w+.218,.891,.061,.155)
    box(p,stone,x,-.316,4.915,w+.414,.261,.084)
    box(p,t.sill,x,-.263,5.891,w+.374,.198,.091)
   }
  }
  for(const s of [-1,1]){
   box(p,theatre?0x914735:t.wall,s*11.376,1.755,top/2,.254,3.69,top)
   box(p,stone,s*11.399,1.679,top-.155,.552,4.059,.286)
   if(theatre)for(let i=0;i<4;i++){
    const X=s*(2.12+i*3.23)
    box(p,stone,X,-.244,5.386,.445,.17,1.64)
    for(const z of [4.713,6.091])box(p,stone,X,-.269,z,.55,.221,.108)
   }
  }
 }
 box(g,t.frame,0,-.053,H+.096,3.665,.312,.19)
 box(g,t.trim,0,-.224,H+.059,3.742,.054,.093)
 box(g,t.frame,0,.198,H+.046,3.756,.06,.084)
 box(g,brass,0,-.204,.006,3.284,.035,.012,'patina')
 for(let s of [-1,1]){
  box(g,t.wall,s*6.611,0,1.763,9.779,.347,3.526)
  box(g,t.dado,s*6.612,.178,.54,9.769,.029,1.086)
  for(let [z,h] of [[.078,.143],[1.089,.044]])
    box(g,t.frame,s*6.609,.197,z,9.771,.038,h)
  box(g,t.frame,s*1.717,-.008,1.746,.178,.384,3.498)
  for(let y of [-.188,.188]){
   box(g,t.trim,s*1.728,y,1.749,.181,.065,3.507)
   box(g,wood,s*1.708,y*1.19,1.755,.114,.036,3.512)
   box(g,brass,s*1.659,y*1.31,1.779,.014,.016,3.421,'patina')
  }
  door(g,k,t,s,id)
  if(theatre||campus){
   const pal=theatre?[0x974d37,0x965236,0xa85439,0x934630,0x864431,0xb26447,0x994835]:
    [0x827c71,0x958d7d,0x999182,0xa39a8a,0xa09b8e,0x928b7d,0xaaa295]
   masonry(g,k,s,pal,1.831,11.5,.508,4.606,s+5,.105)
   for(let i=0;i<4;i++){
    const x=s*(2.12+i*3.23)
    box(g,t.stone,x,-.243,2.368,.517,.143,3.961)
    for(let b of [-1,1])box(g,0xb8a687,x+b*.204,-.319,2.37,.016,.012,3.469)
    for(let [z,w,d,h]of [[.309,.711,.443,.612],[.636,.63,.38,.081],[.699,.589,.34,.036],[3.978,.55,.334,.052],[4.064,.589,.377,.12],[4.157,.667,.444,.058]]){
     box(g,z===.309?t.sill:t.stone,x,-.183,z,w,d,h)
    }
   }
   for(let [z,h,w]of [[.249,.498,.233],[.551,.059,.324],[4.311,.237,.276],[4.49,.104,.454],[4.581,.047,.529]])box(g,z<.5?t.sill:stone,s*6.712,-.178,z,9.347,w,h)
  }else{
   box(g,t.dado,s*6.767,-.156,.446,9.552,.173,.893)
   for(let z of [.109,.921,3.563,3.754])box(g,wood,s*6.714,-.231,z,9.438,.075,.092)
  }
  if(expo){
   for(let n of [0,1,2]){
    let x=s*(2.36+n*3.05)
    col(g,0x782922,x,-.43,.159,3.832,.214,.201,32,'polish')
    for(let [z,h,r]of [[0,.135,.344],[.135,.133,.294],[.268,.029,.259],[.295,.044,.231],[3.371,.026,.21],[3.423,.057,.224],[3.511,.138,.273],[3.712,.054,.36]]){
     col(g,z<.26?t.sill:brass,x,-.43,z,z+h,r,r,24,z<.26?'':'patina')
    }
    for(let i=0;i<3;i++)box(g,wood,x,-.431,3.688+.097*i,.771+.248*i,.613+.081*i,.098)
   }
   for(let i=0;i<7;i++)box(g,i%2===1?wood:0x9d492e,s*5.831,-.35,3.981+i*.125,11.695,.468+.085*i,.138)
  }
  // 门侧分格窗，交替错开各扇高光。
  for(let i=0;i<3;i++){
   const x=s*(3.71+3.24*i),z=expo?2.088:2.195,w=expo?1.853:1.869,h=expo?2.087:2.151
   box(g,wood,x,-.238,z,w+.21,.103,h+.227)
   frame(g,t.trim,x,-.32,z,w+.213,h+.228,.067,.087)
   glaze(g,x,-.35,z,w,h,expo?8:4,expo?7:4,t.frame,41+3*s+i)
   box(g,expo?brass:t.stone,x,-.295,z-h*.5-.132,w+.322,.391,.107)
   box(g,t.sill,x,-.234,z-h*.5-.231,w+.112,.226,.096)
  }
  const lampX=expo?3.099:1.947
  if(expo)lamp(g,s*lampX,-.411,2.102,id)
  else lamp(g,s*5.337,-.333,2.19,id)
  if(theatre||campus||id==='visit83')planter(g,k,s*3.56,id==='workshop'?-.597:-.945,theatre?1.224:id==='workshop'?.651:1)
  if(!expo&&!theatre){
   box(g,stone,s*2.145,-.254,1.598,.428,.143,3.193)
   for(let j=0;j<3;j++)box(g,t.sill,s*2.145,-.33,.172+.11*j,.449,.132,.105)
  }
 }
 // 过梁花窗。礼堂沿用拱形语言，数学馆倾向矩形细分格。
 if(theatre){
  const h=group(g,'思群堂 · 弧形亮子',0,-.253,3.608)
  const point=(i,r,y)=>[r*cos(i*PI/32),y,r*sin(i*PI/32)*.523]
  let shape=new T.Shape()
  shape.moveTo(1.79,0)
  for(let i=1;i<=32;i++){const [x,,z]=point(i,1.79,0);shape.lineTo(x,z)}
  shape.closePath()
  k.draw(h,new T.ShapeGeometry(shape),0x42524e,0,.024,0,'pane').rotation.x=PI/2
  for(const r of [.512,.976,1.69,1.79])for(let i=0;i<32;i++)rod(h,r>1.7?stone:brass,point(i,r,0),point(i+1,r,0),r>1.7?.05:.013)
  for(let j=0;j<17;j++)rod(h,j%2?brass:wood,point(j*2,.131,-.008),point(j*2,1.72,-.008),.018)
  box(h,wood,0,0,.017,3.653,.117,.082)
  box(h,stone,0,-.025,.889,.235,.147,.301)
 }else if(!expo){
  glaze(g,0,-.234,3.916,3.449,.505,8,1,t.frame,287)
  frame(g,t.trim,0,-.277,3.916,3.672,.713,.072,.071)
  for(let i of [0,1,2])box(g,i===1?t.sill:stone,0,-.246,4.314+i*.084,4.122+i*.145,.294+i*.077,.096)
 }
}
function landing(g,k,t,id){
 const {box}=k,c=t.sill
 const hall=id==='inaugural',expo=id==='expo'
 let steps=hall?4:expo?2:0,run=hall?.365:.411,rise=.137
 // 覆盖前廊石板层，门铰和石材分缝均在运动路径之外。
 const upper=id==='workshop',math=upper||id==='defense'
 let start=upper?-.922:Math.min(-1.758,t.join-2.12)
 for(let i=0;i<=steps;i++){
  let y=start-run*i,z=-i*rise,d=i?run:.057
  if(i)box(g,c,0,y+run/2,z-.118,12.3,d,.227)
  box(g,t.stone,0,y,z-.04,12.347,.081,.076)
  box(g,0x776451,0,y+.045,z-.103,12.276,.039,.022)
 }
 let verge=start-steps*run,l=math?start-.015:-8.89,h=-rise*steps
 if(math){
  // 三层外挑仅留短窗台，底部梁带与斜托回接原楼。首层石阶落地。
  box(g,c,0,1.087,-.239,23,2.53,.467)
  box(g,t.stone,0,start+.258,-.206,23.096,.576,.176)
  box(g,t.sill,0,start+.303,-.325,23.035,.498,.078)
  box(g,t.stone,0,.648,-.481,23,1.803,.337)
  for(let i=-3;i<=3;i++)for(const s of [-1,1]){
   const x=3.247*i+.728*s
   box(g,c,x,start+.394,-.405,.255,.726,.127)
   box(g,t.stone,x,-.243,-.606,.218,.339,.374)
   box(g,t.stone,x,-.456,-.55,.19,.681,.161).rotation.x=-.517
  }
 }else{
 box(g,c,0,(l+verge)/2,h-.069,28,verge-l,.132)
 for(let j=0;j<7;j++)box(g,0x73695d,0,verge-j*.88-.371,h-.002,15,.01,.002)
 for(let j=-7;j<=7;j++) box(g,0x73695d,j*1.044-.51,(l+verge)/2,h-.002,.008,verge-l,.002)
 }
 box(g,c,0,(start-.139)/2,-.162,23,-.139-start,.313)
 for(let i=0;i<3;i++)for(let j=-6;j<=6;j++){
  const q=(-.14-start)/3
  box(g,(i+j)%3===0?0xa39888:0xa89d8b,j*.899,start+q*(i+.5),-.018,.896,q-.003,.036)
 }
 if(steps){
  for(let s of [-1,1]){
   box(g,t.stone,s*6.237,-1.359,-.18,.315,3.22,.579)
   box(g,c,s*8.926,-1.632,-.398,5.287,3.132,.788)
  }
 }
 // 两处旧场景的地板略伸出门线，门厅压条盖住接缝。
 const reach=id==='visit83'?.693:hall?1.187:.183
 box(g,hall?0x695040:stoneTone(id,t),0,-reach/2,.011,3.342,reach,.018)
 if(hall){
  box(g,0x75362d,0,-reach/2,.022,1.829,reach,.006)
  for(let x of [-.938,-.842,.842,.938])box(g,0xa97241,x*.928,-reach/2,.027,.013,reach,.003)
 }else for(let x of [-1.584,1.584])box(g,brass,x,-reach/2,.021,.018,reach,.004,'patina')
}
function stoneTone(id,t){return id==='inaugural'?0x75362d:id==='defense'?0x80533e:t.sill}
function gallery(g,k,t,id){
 const {box,rod,frame,lamp}=k
 const theatre=id==='inaugural',expo=id==='expo',visit=id==='visit83'
 const y=t.y,B=t.half,H=t.H,d=visit?.611:theatre?.192:t.join+.095
 // 门榫以内补接既有地面。旧礼堂与研究所地坪已越过门线。
 if(!theatre&&!visit){
  box(g,t.sill,0,d/2,-.083,2*B,d,.112)
  const pitch=id==='defense'?.205:.5,rows=Math.ceil(d/pitch)
  for(let i=0;i<rows;i++){
   if(id==='defense'){
    for(let j=-3;j<=3;j++)box(g,[0x815536,0x795035,0x825335][(i+j+6)%3],j*1.328,(i+.5)*d/rows,-.018,1.326,d/rows-.002,.035)
   }else for(let j=0;j<2*B/.5;j++){
    box(g,[0x827e72,0x87847b,0x847e6d,0x8d877b][(2*i+j)%4],-B+.25+j*.5,(i+.5)*d/rows,-.021,.497,d/rows-.003,.04)
   }
  }
 }
 const length=-y+(theatre?-1.239:expo?2.576:visit?.771:id==='defense'?.987:2.965)
 // 门斗设压顶和梁，主光区保留剖开顶面。
 if(!visit){
  box(g,t.stone,0,.895,H+.101,B*2.03,1.539,.202)
  box(g,t.wall,0,(length+.354)/2,H+.105,B*2.06,length-.354,.21).material=
   new T.MeshStandardMaterial({color:t.wall,side:T.DoubleSide,roughness:1,transparent:true,opacity:.795})
 }
 const pier=theatre?2.61:expo?3.01:2.37
 for(let s of [-1,1]){
  // 填补背后不可见的墙顶，保留原有侧窗与分格。
  let x=s*B,wallLength=theatre?.47:expo?1.93:visit?.624:t.join+.137
  box(g,t.wall,x,wallLength/2,H/2,.155,wallLength,H)
  box(g,t.dado,x-.079*s,wallLength/2,.58,.027,wallLength,1.16)
  if(visit)box(g,t.wall,x,length/2,3.473,.174,length,.211)
  for(let z of [.079,1.153,H-.121]){
   box(g,z<2?t.frame:t.stone,x-.091*s,wallLength/2,z,.069,wallLength,z<.1?.147:.046)
  }
  box(g,0xb59e7d,x-.112*s,length/2,H-.08,.211,length,.172)
  box(g,t.stone,x-.2*s,length/2,H-.157,.115,length,.048)
  // 内侧墙裙、嵌板与壁灯延续各室材质。
  if(theatre||visit||expo){
   box(g,t.dado,x-.113*s,length/2,.476,.071,length,.941)
   for(let i=.378;i<length-.17;i+=.476)box(g,t.frame,x-.157*s,i,.488,.034,.026,.833)
   for(let h of [.098,.892,.967])box(g,t.wood,x-.163*s,length/2,h,.058,length,.063)
  }
  const bay0=theatre?1.458:1.01
  for(let i=bay0;i<length-.48;i+=pier){
   const bay=k.group(g,'内墙灯柱',x-s*(theatre?.376:.127),i,0,-s*PI/2)
   if(visit||expo||theatre){
    box(bay,t.wall,0,-.021,H*.5,.276,.201,H)
    for(let [h,w]of [[.216,.349],[1.036,.291],[H-.23,.346]])box(bay,t.stone,0,-.021,h,w,.256,.127)
    lamp(bay,0,-.159,theatre?2.688:2.031,id)
   }else if(s===1&&i<length-1)lamp(bay,0,-.019,2.039,id)
  }
  if(theatre){
   for(let i=0;i<5;i++){
    const bay=k.group(g,'侧廊木窗',x-s*.134,2.66+i*2.61,0,-s*PI/2)
    k.glaze(bay,0,0,3.19,1.262,3.06,3,7,t.frame,i+16)
    frame(bay,t.trim,0,-.033,3.19,1.475,3.254,.082,.12)
    box(bay,t.stone,0,-.028,1.514,1.597,.258,.131)
   }
  }
 }
 if(visit){
  // 进门远景中的高侧窗，位置与后墙的陈列柜对齐，避开原有展板。
  const clerestory=k.group(g,'高侧窗 · 磨砂玻璃',0,length-.115,2.885,-.018)
  for(let i=-3;i<=3;i++){
   k.glaze(clerestory,1.08*i,0,0,.969,.451,3,1,t.frame,170+i)
  }
  box(clerestory,t.wood,0,-.04,-.305,7.726,.118,.058)
  box(clerestory,t.stone,0,-.038,.289,7.774,.112,.064)
 }
 // 在镜头上方留出带侧向灯槽的门斗。
 if(!visit){
  box(g,t.stone,0,.371,H+.019,2*B,.364,.106)
  if(H>3.88){
   box(g,expo?t.dado:t.stone,0,.564,H-.213,2*B,.262,.19)
   box(g,t.sill,0,.559,H-.323,2*B,.296,.049)
  }
  if(theatre)for(let i=0;i<3;i++){
   const a=2.134+i*3.866
   box(g,t.stone,0,a,H-.158,2*B,.212,.318)
   box(g,0xb19e7e,0,a,H-.332,2*B,.23,.063)
   for(let s of [-1,1]){
    const x=4.842*s
    rod(g,brass,[x,a,H-.361],[x,a,H-.968],.013)
    k.ball(g,pale,x,a,H-1.167,.208,.208,.218,'opal')
    k.col(g,brass,x,a,H-1.024,H-.931,.188,.047,16,'patina')
   }
  }
 }
}
export function surround(id){
 const t=portals[id],k=kit(),root=k.group(null,'门廊与侧墙 · 空间示意')
 if(!t)return root
 root.position.set(0,t.y,t.z)
 const g=k.group(root,'敞门、门扇和外立面')
 portico(g,k,t,id)
 landing(k.group(root,'过道与门槛'),k,t,id)
 gallery(k.group(root,'内墙纵深'),k,t,id)
 return root
}
