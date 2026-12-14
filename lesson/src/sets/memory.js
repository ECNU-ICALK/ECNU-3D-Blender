// 从照片中能辨认的陈设作局部重建，色彩及镜头外空间为美术推演。坐标单位为米。
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {label} from './letter.js'
import {figure} from './figure.js'
import {buildGate} from '../gate.js'
const {sin,cos,PI,abs}=Math,V=(...a)=>new T.Vector3(...a)
function group(name){let g=new T.Group();g.name=name;return g}
function put(g,o,x=0,y=0,z=0,r=0){g.add(o);o.position.set(x,y,z);o.rotation.z=r;return o}
const ink=0x253136,buff=0xe5d7b6,steel=0x627371,brass=0xc29653,coal=0x282829,wood=0x78482b
const mats=new Map()
function fabric(c,metal=0){
 const key=c+'_'+metal
 if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color:c,metalness:metal,roughness:metal?.4:.74}))
 return mats.get(key)
}
function box(g,c,x,y,z,w,d,h,r=0,metal=0){
 return put(g,new T.Mesh(r?new RoundedBoxGeometry(w,d,h,1,r):new T.BoxGeometry(w,d,h),fabric(c,metal)),x,y,z)
}
const rod=(g,c,a,b,r=.01,metal=0)=>{
 let o=new T.Mesh(new T.CylinderGeometry(r,r,V(...a).distanceTo(V(...b)),10),fabric(c,metal))
 o.quaternion.setFromUnitVectors(V(0,1,0),V(...b).sub(V(...a)).normalize())
 o.position.copy(V(...a).add(V(...b)).multiplyScalar(.5));g.add(o);return o
}
function write(g,t,c,x,y,z,w,h){return put(g,label(t,w,h,c),x,y,z)}
function actor(g,n,opt,x,y,z=0,r=0){const o=figure(opt);o.name=n;o.userData.figure=true;return put(g,o,x,y,z,r)}
function line(g,c,pts,r=.002){for(let i=1;i<pts.length;i++)rod(g,c,pts[i-1],pts[i],r)}
function chair(g,x,y,z=0){
 let f=put(g,group('木椅'),x,y,z)
 for(let i of [-1,1])for(let j of [-1,1]){
  const h=j===1?.86:.44
  box(f,wood,i*.19,.176*j,h*.5,.035,.035,h)
  if(i===1)box(f,wood,0,.176*j,.33,.39,.024,.06)
  if(j===1)box(f,wood,i*.19,0,.15,.02,.36,.035)
 }
 box(f,wood,0,0,.427,.438,.395,.044,.009)
 for(let j of [.66,.79])box(f,wood,0,.178,j,.43,.03,.078,.008)
}
function panels(g){
 // 旧照可辨栏目、分隔线和图框，图内使用手绘线条，未抄造科研数据。
 const wall=put(g,group('资料栏 · 图框与水工模型示意'),0,.88,0,-.018)
 box(wall,0xd0c1a5,0,.09,1.98,11,.13,4)
 box(wall,0x294a4b,0,-.06,.415,11,.22,.83)
 for(let j=-12;j<=12;j++)box(wall,0x435b56,j*.39,-.175,.39,.018,.014,.78)
 for(let z of [.085,.724,.843,2.063,2.387])box(wall,wood,0,-.135,z,10.95,.105,.047,.005)
 box(wall,0x27424b,0,-.058,2.22,10.99,.16,.307)
 for(let i=-5;i<=5;i++){
  const b=put(wall,group('科研图文栏'),i*1.076,-.105,0)
  const word=['水工模型设计','河口研究','河口海岸研究','水位过程线','信息研究'][((i+10)%5)]
  box(b,0xe2d6b6,0,0,1.44,1.055,.045,1.16)
  box(b,0x674f38,-.534,-.017,1.45,.017,.061,1.2)
  box(b,0x29464a,0,-.041,1.969,.67,.025,.094)
  write(b,word,0xeee1b7,0,-.055,1.966,.06*word.length,.062)
  for(const x of [-.481,.481])for(const z of [.89,1.968])rod(b,brass,[x,-.025,z],[x,-.033,z],.008,.4)
  for(let j=0;j<2;j++){
   const h=1.735-j*.375
   for(let a=0;a<2;a++){
    const d=put(b,group('模型示意'),a*.472-.236,-.028,h)
    box(d,0x514f44,0,0,0,.427,.005,.267)
    box(d,0xf1e7cf,0,-.004,0,.414,.004,.251)
    if((j+i+a)%2===0){
     for(let n=0;n<5;n++)box(d,0xb6ada0,0,-.006,-.084+n*.042,.38,.002,.0018)
     for(let n=0;n<3;n++){
      const pts=Array.from({length:24},(_,l)=>[-.18+l*.01565,-.008,.036*(n-1)+.04*sin(l*.45+i)+.017*cos(l*.96+n)])
      line(d,[0xb74931,0x2b646d,0x625340][n],pts,.0017)
     }
    }else{
     box(d,0x4b6868,0,-.006,0,.405,.004,.242)
     for(let l=0;l<9;l++){
      const x=-.17+.042*l,h=.038+.059*(.52+.48*sin(i*1.79+l*2.218))
      box(d,l%2?0xb99b75:0xcca470,x,-.01,-.081+h*.5,.027,.004,h)
     }
     line(d,0xe8dbb7,Array.from({length:22},(_,l)=>[-.195+l*.018,-.016,.045+.02*sin(l*.37+j)+l*.0009]),.005)
    }
    for(let k=0;k<2;k++)box(d,0x958768,0,-.009,-.153-k*.014,.293+k*.057,.002,.0039)
   }
  }
  for(let j=0;j<7;j++){
   let w=.795+.074*cos(j*7+i)
   for(let k=0;k<4;k++)box(b,0x948c78,-w*.5+(k+.5)*w*.25,-.025,1.137-j*.027,w*.243,.002,.005)
  }
  for(let j=0;j<3;j++){
   const x=-.3+j*.3
   box(b,0xc09c59,x,-.051,2.232,.082,.007,.082).rotation.y=PI*.25
   for(let k of [-1,0,1])box(b,0xe5d5aa,x,-.056,2.232+k*.025,.065,.006,.009)
  }
 }
 // 图中只有局部标题可辨，其余栏框保持抽象
}
export function visit83(){
 const g=group('1983 · 教鞭指向的地方')
 panels(g)
 box(g,0x9f9381,0,-1.6,-.073,12,7,.146)
 for(let i=-13;i<14;i++)box(g,0x6e6b63,.4*i,-1.8,.0006,.002,6,.001)
 box(g,0xccc5ab,0,0,3.68,11,11,.2)
 for(let s of [-1,1])box(g,0xc0b59d,s*4.56,0,1.7,.2,8,3.42)
 const hand=[-.507,.016,1.303], P=[-.532,.017,0], pivot=.11
 const h=V(...hand).applyAxisAngle(V(0,0,1),pivot).add(V(...P))
 const target=V(-1.865,.74,1.687),a=target.clone().sub(h).normalize()
 const axis=a.clone().applyAxisAngle(V(0,0,1),-pivot).toArray()
 actor(g,'讲解员 · 右手执教鞭',{detail:2,age:52,style:'mao',height:1.682,build:.94,coat:0x475652,pants:0x313e3d,hair:'short',cap:true,seed:16,yaw:.89,gaze:.59,pitch:.068,mouth:.39,smile:.17,R:hand,Rdir:axis,Rgrip:'hold',L:[.2,-.16,.867]},...P,pivot)
 const ptr=put(g,group('木柄教鞭'))
 rod(ptr,0x21170d,h.clone().addScaledVector(a,-.14).toArray(),target.toArray(),.006)
 rod(ptr,wood,h.clone().addScaledVector(a,-.099).toArray(),h.clone().addScaledVector(a,.115).toArray(),.015)
 for(const t of [-.112,.103])rod(ptr,brass,h.clone().addScaledVector(a,t).toArray(),h.clone().addScaledVector(a,t+.014).toArray(),.0156,.75)
 actor(g,'学生 · 观察图表',{detail:2,age:22,height:1.64,sex:'f',style:'shirt',coat:0xceb89a,build:1.02,seed:611,hair:'bob',yaw:-.35,pitch:.17,gaze:-.48},.058,.275,0,-.39)
 actor(g,'学生 · 参观模型',{detail:2,age:26,height:1.74,style:'mao',coat:0x425450,pants:0x263634,seed:672,hair:'short',glasses:'round',gaze:-.29,yaw:-.52,pitch:.063},.597,-.082,0,-.55)
 actor(g,'参观者 · 侧影',{detail:2,age:43,height:1.737,style:'mao',coat:0x826452,seed:6,glasses:'square',hair:'side',gaze:-.19,yaw:-.22,pitch:.066},1.053,-.393,0,-1.28)
 return g
}
export const visit83Shots=[
 {eye:[.43,-2.91,1.571],aim:[-.072,0,1.438],fov:27.3,name:'沿着教鞭看过去',text:'刘佛年陪同杨振宁参观河口海岸研究所。先看讲解者伸出的右手，再顺着教鞭找墙上的水工模型。照片图注将时间标为约 1983 年。'},
 {eye:[-1.038,-1.403,1.698],aim:[.388,.043,1.579],fov:21,name:'倾听的人',text:'深色便帽、眼镜和西装领带，来自同一张校史照片。换到教鞭这一侧，可以看清两位来访者的视线。'},
 {eye:[-1.69,-.908,1.483],aim:[-.755,.254,1.494],fov:28,name:'展板上的线索',text:'旧照能辨认出“水工模型设计”栏目和分列的图框。看不清的内容用示意曲线代替，不代表当年的观测数据。'}
]
// 数学馆北门，依毕业照刻画长窗、雨棚、立柱和三排人群。
const ivory=[0xf4edda,0xe1ddcf,0xe5dfd3,0xe2e5da,0xdfddca,0xe6e2d2],trousers=[0x4d504e,0x272f38,0x625a50,0x665e49,0x333f47,0x797969]
export function graduates(place=false){
 const g=group('1955 · 门楣下的夏天'),wall=put(g,group('数学馆 · 北门和钢窗'))
 if(!place){
 box(wall,0x9c9687,0,0,-.09,29,24,.175)
 for(let i=-16;i<=16;i++)box(wall,0x81796a,.65*i,-2,-.001,.003,15,.002)
 for(let i=-6;i<=5;i++)box(wall,0x81796a,0,.83*i,-.0012,22,.003,.002)
 }
 for(let j=0;j<5;j++){
  const top=.156*(j+1)
  box(wall,0xb7ae99,0,2.24+j*.332,top/2,10.65,3.92,top,.012)
  box(wall,0xbab39f,0,.282+j*.332,top-.028,10.68,.084,.056,.008)
 }
 box(wall,0x395054,0,3.77,2.636,14,.2,5.21)
 for(let i=-13;i<=13;i++)for(let j=0;j<6;j++){
  const x=i*.443,z=1.031+j*.462
  const c=[0x2c3c3b,0x364747,0x414e48,0x263a3d,0x425048][Math.abs(i*7+j*23)%5]
  box(wall,c,x,3.619,z,.441,.038,.458,0,.29)
 }
 for(let i=-14;i<14;i++)box(wall,0x233331,(i+.5)*.443,3.578,2.22,.034,.066,2.97)
 for(let j=0;j<=6;j++)box(wall,0x253535,0,3.566,.806+j*.462,12.2,.064,.037)
 for(let i of [-1,1]){
  box(wall,0x1e2926,i*.622,3.56,1.95,1.244,.086,2.38)
  for(let k=0;k<2;k++)for(let j=0;j<3;j++)box(wall,0x354545,i*(.369+k*.526),3.495,1.245+j*.69,.488,.05,.618,0,.15)
  rod(wall,0xc3baa3,[i*.077,3.435,1.686],[i*.077,3.435,2.153],.024,.65)
  for(let k=0;k<2;k++)rod(wall,0xbfb699,[i*.077,3.433,1.689+k*.459],[i*.077,3.53,1.689+k*.459],.019,.6)
  for(let x of [2.84,4.83]){
   box(wall,0xcfc5ac,i*x,1.92,2.868,.408,.459,4.206,.016)
   box(wall,0x9e9a86,i*x,1.92,1,.437,.513,.436,.014)
  }
  box(wall,0xd1c4a8,i*7.7,2.96,2.72,3.41,1.32,5.65)
 }
 box(wall,0xb7ab96,0,2.668,3.835,12.38,2.5,.42,.014)
 box(wall,0xdbcdb3,0,2.785,4.393,12.35,2.68,.86,.01)
 box(wall,0xf1e3c6,0,2.78,4.85,12.5,2.97,.078,.014)
 box(wall,0xcebd9f,0,3.281,6.3,14,.9,3)
 box(wall,0xbcae99,0,2.78,4.02,12.5,2.884,.071,.006)
 for(let [i,c]of [...'數學館'].entries())write(wall,c,0x2e342e,(i-1)*.95,1.405,4.405,.463,.468)
 for(let j=0;j<8;j++){
  const x=(j-3.5)*.596,style=j==5||j===7?'mao':'shirt'
  chair(g,x,-.36)
  actor(g,'前排 · '+(j+1),{pose:'sit',sex:'m',height:1.68+.063*sin(j*4),age:39+j*2,seed:45+j,style,coat:style==='mao'?0x797666:ivory[j%6],pants:trousers[j%6],hair:j%2?'side':'recede',gray:j*.047,glasses:[1,3,4].includes(j)?'round':false,smile:.24,detail:1,lean:.034,yaw:.06*sin(j),L:[j%3?.159:.072,-.355,.563],R:[j%3?-.158:-.074,-.349,.56]},x,-.36,0,-x*.025)
 }
 for(let j=0;j<15;j++){
  let x=(j-7)*.516,h=1.636+.045*cos(j*4),male=[3,4,9].includes(j)
  actor(g,'中排 · '+(j+1),{sex:male?'m':'f',age:22,height:h,build:.91+.075*cos(j*1.2),seed:j*7+27,style:j===6?'mao':j===0?'dress':'shirt',pants:trousers[(j+1)%6],coat:j===6?0x333e46:ivory[j%6],smile:.34+(j%5)*.072,hair:male?'short':['braid','bob','wave','bun'][j%4],detail:j===6?2:1,glasses:j===2?'round':false,lean:0,yaw:.036*cos(j*8)},x,j===0||j>=13?.117:.51,j===0||j>=13?0:.156,-x*.027)
 }
 for(let j=0;j<14;j++){
  let x=(j-6.5)*.432
  actor(g,'后排 · '+(j+1),{sex:j===13?'f':'m',style:'shirt',height:1.699+.047*cos(j*9),age:21+j%4,build:.923,seed:172+j,coat:ivory[(j+3)%6],pants:trousers[1],hair:j===13?'bob':j%2?'side':'short',smile:.295,yaw:.048*cos(j*.653),glasses:j%6===0?'round':false,detail:1},x,1.389,.624,-x*.044)
 }
 return g
}
export const graduatesShots=[
 {eye:[-.14,-9.05,1.396],aim:[0,.727,2.239],fov:30,name:'请往镜头这边看',text:'1955 年 7 月 16 日，数学系首届自己培养的四年制本科毕业生在数学馆门前与老师合影。三排人沿台阶站定，前排坐着老师。'},
 {eye:[-2.84,-3.291,1.73],aim:[-.703,.377,1.59],fov:23,name:'台阶上的三排人',text:'从侧面看，后排站得比中排高。白衬衣之间的一件深色上衣，帮我们在照片和模型里找到同一个位置。'},
 {eye:[1.062,-4.2,1.95],aim:[0,1.76,3.546],fov:27,name:'少了三个字',text:'李锐夫题写的“数学馆”后来从门楣上消失了。1990 年校友重聚，同样的门前再拍照，已经找不到这三个字。此处用宋体近似。'}
]
function caseBox(g,x,y,z,ry){
 const c=put(g,group('皮箱 · 包角与搭扣'),x,y,z,ry)
 box(c,0x70412a,0,0,0,.536,.183,.312,.026)
 for(const a of [-1,1]){
  box(c,0x38271b,a*.159,0,0,.026,.196,.323,.008)
  box(c,brass,a*.159,-.099,.096,.037,.007,.046,.003,.54)
  for(let s of [-1,1])box(c,0x35261e,a*.245,0,s*.135,.056,.192,.046,.015)
  rod(c,brass,[a*.065,0,.15],[a*.065,0,.207],.009,.5)
 }
 rod(c,0x3b3025,[-.074,0,.207],[.074,0,.207],.013)
}
export function welcome(place=false){
 const g=group('1952 · 迎接新同学')
 if(!place){
 grove(g)
 let m=buildGate(1951);m.position.set(0,0,0);m.rotation.z=0;m.name='中山北路 · 四柱门';g.add(m)
 box(g,0x9c917c,0,0,-.077,80,65,.148)
 for(let j=0;j<19;j++)box(g,0x978976,0,-j*.765,.0001,32,.004,.002)
 for(let a of [-1,1]){
  const h=2.8,rx=a*9
  box(g,0xb9a689,rx,6,h/2,6,4,h)
  const roof=box(g,0x675647,rx,4.93,h+.41,6.74,2.97,.128);roof.rotation.x=.34
  for(let k=0;k<42;k++)rod(g,0x766a5d,[rx-3.28+k*.16,3.543,h-.012],[rx-3.28+k*.16,6.32,h+.971],.031)
  for(let j=-2;j<=2;j++)box(g,0x334444,rx+j*1.072,3.977,1.481,.814,.087,1.59)
 }
 }
 // 照片中红幅实际为黑白，建模颜色只能推定。展布下垂，题字逐字贴合曲面。
 const t='老師們同學們讓我們一起來建設新華東師大'
 const z=x=>2.754+.047*x*x,b=x=>-.874+.041*sin(x*3.15)
 const verts=[],ix=[]
 for(let j=0;j<=160;j++){
  let x=(j/160-.5)*6.381
  for(let k=0;k<=12;k++)verts.push(x,b(x)+.012*sin(x*22+k*.4)+.014*cos(k*.44),z(x)+(k-6)*.041)
  if(j)for(let k=0;k<12;k++){let a=j*13+k;ix.push(a-13,a,a+1,a-13,a+1,a-12)}
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(ix);geo.computeVertexNormals()
 g.add(new T.Mesh(geo,new T.MeshStandardMaterial({color:0x8e2520,side:T.DoubleSide,roughness:.92})))
 for(let j=0;j<t.length;j++){
  const x=((j+.5)/t.length-.5)*6.28
  let o=write(g,t[j],0xffe8b5,x,b(x)-.046,z(x),.293,.322);o.rotation.y=-Math.atan(.094*x);o.rotation.z=.12*cos(x*3.15)
 }
 for(let i=0;i<13;i++){
  const x=(i-6)*.54
  actor(g,'欢迎队伍 · '+(i+1),{sex:i%3?'f':'m',age:19+i%5,height:1.647+.075*sin(i*2.79),seed:53+i,coat:[0xe4d8b2,0x51657a,0xaeaa93,0x4c5a5e,0xb0ad91][i%5],pants:trousers[i%6],style:i%4==0?'mao':'shirt',hair:i%3?(i%2?'braid':'bob'):'side',smile:.66,yaw:-.2*x,detail:i%2?1:0,...(i%4===2?{R:[-.34,-.141,1.797],Rgrip:'open',Rdir:[-.18,-.1,.93]}:{})},x,-1.226+.088*sin(i),0,-.044*x)
 }
 actor(g,'新同学 · 帆布包与皮箱',{sex:'m',height:1.713,age:19,style:'shirt',pants:0x605c4b,coat:0xe7e0c9,seed:77,detail:2,hair:'short',pose:'walk',yaw:.292,R:[-.31,-.045,.797],L:[.192,-.22,.95],Rgrip:'hold',Rdir:[0,1,0]},-.72,-3.13,0,2.73)
 caseBox(g,-.416,-3.216,.59,1.159)
 actor(g,'新同学 · 回礼',{sex:'f',age:21,height:1.61,style:'shirt',hair:'braid',pose:'walk',coat:0xa2b6ba,pants:0x344c57,detail:2,seed:67,smile:.65,L:[.33,-.277,1.552],Lgrip:'open',Ldir:[.2,-.18,1]},.983,-2.937,0,3.665)
 return g
}
export const welcomeShots=[
 {eye:[-5.19,-9.32,1.42],aim:[-.38,-1,1.931],fov:31,name:'校门口的欢迎横幅',text:'1952 年秋，院系调整带来新同学。旧照片里，一条下垂的长幅横跨门柱，迎接的队伍沿着校门排开。布色与模糊处的文字为推定。'},
 {eye:[2.77,-4.15,1.41],aim:[.41,-1.765,1.407],fov:30,name:'接过你的行李',text:'从圣约翰大学转来的严凤霞参与过同学动员。眼前的学生是群像，行李箱与招手的动作是为讲述报到过程补入的。'},
 {eye:[-1.054,-4.505,.686],aim:[-.388,-3.05,.756],fov:31,name:'另一场搬迁',text:'这只是报到的开始。化学馆建好后，搬实验室的学生还曾排起长队，经过凯旋路铁路桥，一件一件接力传递小仪器。'}
]
// Enrich the cropped entrance with low, young trees. Branch coordinates are illustrative.
function grove(g){
 let seed=19732,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function canopy(x,y,height,width){
  const family=put(g,group('校园树影 · 示意'),x,y,0)
  rod(family,0x635645,[0,0,0],[.025,0,height*.64],.076)
  rod(family,0xdad5bd,[0,0,.026],[.01,0,.956],.078)
  const verts=[],cols=[],pal=[0x4a582c,0x577039,0x83914e,0x6e793e,0x748347].map(c=>new T.Color(c))
  for(let i=0;i<12;i++){
    const a=2.398*i,q=(.35+.46*rand())*(i<9?1:.44),p=[width*q*cos(a),width*q*sin(a),height*(.62+.38*i/12)]
    rod(family,0x5b4c37,[.012,0,height*(.317+.280*i/12)],p,.025)
    for(let j=0;j<152;j++){
     const r=rand()*width*.586,a=6.28*rand(),xx=p[0]+r*cos(a),yy=p[1]+r*sin(a),zz=p[2]+(rand()-.5)*width*.63
     const f=rand()*6.28,s=.084+.102*rand(),u=cos(f)*s,v=sin(f)*s,col=pal[Math.floor(5*rand())]
     verts.push(xx-u,yy-v,zz,xx-v*.62,yy+u*.62,zz+.059,xx+u,yy+v,zz+.047,xx+v*.62,yy-u*.62,zz-.029)
     for(let k=0;k<4;k++)cols.push(...col.toArray())
    }
  }
  const geo=new T.BufferGeometry,n=verts.length/3,idx=[]
  for(let i=0;i<n;i+=4)idx.push(i,i+1,i+2,i,i+2,i+3)
  geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3))
  geo.computeVertexNormals();family.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86})))
 }
 for(const h of [-1,1]){
  for(let j=0;j<5;j++)canopy(h*(3.95+j*.22),3.62+4.63*j,3.3+rand()*1.68,1.74)
  for(let j=0;j<4;j++)canopy(h*(1.1+2.82*j),25,3.05+rand()*1.76,2.5)
  box(g,0x898655,h*7,17,.025,8,28,.052)
  box(g,0xb9aa92,h*3.24,17,.058,.167,28,.121)
 }
}
