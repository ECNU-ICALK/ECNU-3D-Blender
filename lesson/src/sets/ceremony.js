// 校史定格。场地比例由照片估读。所有衣物、道具和室内颜色均为美术推定。
import * as T from 'three'
import {figure} from './figure.js'
import {label} from './letter.js'
const {sin,cos,PI,sqrt,abs,pow}=Math,V=(...p)=>new T.Vector3(...p)
const archives='https://70.ecnu.edu.cn/info/1042/1361.htm',closeup='https://www.ecnu.edu.cn/info/1094/57845.htm'
const gold=0xe0b968, bone=0xf7ebca, paper=0xf0e6cd, auburn=0x5e3022, walnut=0x804933, brass=0xab7944, black=0x241e1b
const palette=new Map(),unitBox=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,10,7)
function material(c,r=.72,m=0){
 const key=c+'_'+r+'_'+m
 if(!palette.has(key))palette.set(key,new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,side:T.DoubleSide}))
 return palette.get(key)
}
function put(p,o,x=0,y=0,z=0,a=0){o.position.set(x,y,z);o.rotation.z=a;p.add(o);return o}
function group(p,n,...t){let g=new T.Group();g.name=n;if(p)put(p,g,...t);return g}
function mesh(p,g,c,x,y,z,r,m){return put(p,new T.Mesh(g,material(c,r,m)),x,y,z)}
function box(p,c,x,y,z,w,d,h,r,m){let o=mesh(p,unitBox,c,x,y,z,r,m);o.scale.set(w,d,h);return o}
function ball(p,c,x,y,z,w,d,h,r,m){let o=mesh(p,sphere,c,x,y,z,r,m);o.scale.set(w,d,h);return o}
function rod(p,c,a,b,r,s=r,n=10,shine=0){
 const dir=V(...b).sub(V(...a)),o=mesh(p,new T.CylinderGeometry(s,r,dir.length(),n),c,0,0,0,shine?.36:.76,shine)
 o.position.copy(V(...a).lerp(V(...b),.5));o.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return o
}
function ring(p,c,x,y,z,r,w){let o=mesh(p,new T.TorusGeometry(r,w,6,36),c,x,y,z,.3,.42);o.rotation.x=PI/2;return o}
function type(p,s,x,y,z,w,h,c){return put(p,label(s,w,h,c),x,y,z)}
function rng(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
function patch(g,c,n,m,point,r=.78){
 let p=[],q=[]
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  const x=p.length/3
  p.push(...point(i/n,j/m))
  if(i&&j)q.push(x-n-2,x-n-1,x,x-n-2,x,x-1)
 }
 const h=new T.BufferGeometry()
 h.setAttribute('position',new T.Float32BufferAttribute(p,3));h.setIndex(q);h.computeVertexNormals()
 return mesh(g,h,c,0,0,0,r)
}
function plate(g,c,x,y,z,pts){
 const sh=new T.Shape(pts.map(([a,b])=>new T.Vector2(a,b)))
 let o=mesh(g,new T.ShapeGeometry(sh),c,x,y,z)
 o.rotation.x=PI/2
 return o
}
function star(g,c,x,y,z,r,a=0,depth=.01){
 let t=[],f=[]
 for(let i=0;i<10;i++)t.push([x+sin(a+i*PI/5)*r*(i%2?.384:1),y,z+cos(a+i*PI/5)*r*(i%2?.384:1)])
 for(let i=0;i<10;i++)f.push(...t[(i+1)%10],...t[i],x,y-depth,z)
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(f,3));geo.computeVertexNormals()
 mesh(g,geo,c,0,0,0,.42,.2)
}
function planks(p,w,y0,y1,z,light=false){
 const rand=rng(23),t=group(p,'错缝木地板'),colors=light?[0xbb8656,0xa9734f,0xb77e4f,0xb5835d]:[0x83573a,0x794e35,0x785039,0x85593f]
 box(t,0x38261a,0,(y0+y1)/2,z-.042,w,y1-y0,.056)
 for(let y=y0;y<y1;y+=.205){
  let x=-w/2
  while(x<w/2-.01){
   const d=Math.min(w/2-x,1.16+rand()*2.55)
   box(t,colors[Math.floor(rand()*4)],x+d/2,y+.1025,z-.014,d-.002,.203,.028,.48)
   x+=d
  }
 }
}
// Four-legged chairs with a curved top rail and tapered slats.
function chair(p,x,y,z,angle=0,simple=false){
 let g=group(p,'靠背椅',x,y,z,angle),c=simple?auburn:walnut
 box(g,c,0,0,.43,.449,.41,.041)
 for(let i of [-1,1]){
  for(let j of [-1,1])box(g,c,i*.191,j*.166,.212,.034,.034,.42)
  rod(g,c,[i*.194,.166,.416],[i*.194,.233,.86],.021,.019,7)
  if(!simple)box(g,0x673323,i*.191,0,.185,.024,.35,.027)
 }
 box(g,c,0,.229,.809,.427,.038,.115).rotation.x=-.138
 for(let k=-1;k<=1;k++)box(g,c,k*.109,.193,.602,.027,.025,.319).rotation.x=-.146
 if(!simple)box(g,0x543624,0,.178,.141,.36,.03,.028)
 return g
}
function sitter(p,n,x,y,z,ang,seed,o={}){
 const tones=[0x444957,0x364657,0x554943,0x49524b,0x857d6c,0x344049,0x252e34]
 const h=chair(p,x,y,z,ang,!o.detail)
 const obj=figure({age:39+seed%23,height:1.65+.12*(.5+.5*sin(seed*17)),style:'mao',hair:['bald','short','side','recede'][seed%4],coat:tones[seed%tones.length],pants:0x313239,pose:'sit',seed,detail:0,...o})
 obj.name=n;h.add(obj);return obj
}
function bouquet(p,x,y,z,k,seed,rich=false){
 const g=group(p,'坛前花束',x,y,z),rand=rng(seed)
 g.scale.setScalar(k)
 rod(g,0x914326,[0,0,.006],[0,0,.263],.128,.173,12)
 for(let a of [.025,.217,.251])rod(g,0xab603b,[0,0,a],[0,0,a+.018],a>.1?.183:.139,a>.1?.184:.14,14)
 for(let i=0;i<(rich?43:21);i++){
  let t=i*2.4,h=i/(rich?43:21),r=.19*sqrt(h)+.044*rand(),dx=cos(t)*r,dy=sin(t)*r,dz=.467+.17*(1-h)+.09*rand()
  rod(g,0x486435,[0,0,.24],[dx,dy,dz],.005,.003,4)
  const o=ball(g,[0x1e4c32,0x435d2b,0x647044][i%3],dx,dy,dz-.097,.117,.031,.013)
  o.rotation.set(0,-.6+rand()*.45,t,'ZYX')
  if(i%4===1)continue
  const c=[0xb4342d,0xe8c782,0x932124,0xd67546,0xe9d5b8][i%5]
  ball(g,c,dx,dy,dz,.041,.041,.044)
  if(rich||i%3===0)for(let j=0;j<5;j++)ball(g,c,dx+cos(j*1.257)*.031,dy+sin(j*1.257)*.031,dz+.008,.023,.024,.032)
 }
}
function stage(g){
 let pro=group(g,'思群堂 · 台口与帷幕')
 box(pro,0x43111f,0,3.61,3.33,17,.23,6.65)
 for(const d of [-1,1])box(pro,0x4d1520,d*5.84,1.216,3.31,.18,4.83,6.67)
 box(pro,0xb39172,0,-1.479,-.552,12,.16,1.075)
 box(pro,0x582b1e,0,-1.58,-.052,12,.15,.112)
 box(pro,0x4e382a,0,-1.602,-1.009,12,.03,.129)
 for(let i=0;i<65;i++){
  const x=-5.9+i*.185
  box(pro,0xa58566,x,-1.565,-.55,.174,.018,.85)
 }
 planks(pro,12,-1.56,3.65,0,true)
 const velvet=0x641627,red=0xa72824
 for(const side of [-1,1]){
  box(pro,0xddc7a0,side*7.718,-1.099,3.25,5.82,.41,8.75)
  box(pro,0xeddcba,side*4.94,-1.067,2.75,.51,1.279,5.64)
  for(let i=0;i<4;i++)box(pro,0xd1b588,side*(4.736+.069*i),-1.72,2.35,.033,.03,4.71)
  box(pro,0x89272a,side*5.33,-1.804,2.211,.83,.08,4.56)
  const vtext=(s,x)=>[...s].forEach((ch,i)=>type(pro,ch,side*x,-1.87,4.29-i*.304,.293,.289,bone))
  vtext(side===1?'為普及提高人民大眾的科學文化':'為培養優良師資迎接文化建設',5.532)
  vtext(side===1?'水平而奮鬥':'高潮而努力',5.163)
  patch(pro,0x43111f,99,6,(u,v)=>[side*(2.57+u*2.53),2.193+.069*cos(u*74)+.014*sin(u*137)+v*.116,v*4.42])
  patch(pro,velvet,56,10,(u,v)=>[side*(4.03+u*1.47-v*.24),.655+.08*cos(u*44+v),.011+v*4.315])
  patch(pro,red,62,12,(u,v)=>[side*(.94+u*1.776),2.72+.089*cos(12*u+.66*v)+.029*sin(21*u),.453+v*2.65])
  star(pro,gold,side*1.599,2.59,2.59,.267,0,.014)
  for(let k=0;k<4;k++){
   let angle=PI/6+k*PI*.212
   star(pro,gold,side*1.599+.492*cos(angle),2.588,2.569-.507*sin(angle),.093,-angle-.5*PI,.01)
  }
  for(let row=0;row<5;row++)box(pro,walnut,side*5.109,-1.639-.24*row,-.09-.208*row,1.297,.27,.189)
 }
 // Transverse hanging folds and raised contrasting braid.
 for(let k=0;k<7;k++){
  const x0=(k-3)*1.387-.831
  patch(pro,k%2===0?velvet:0x571525,29,24,(u,v)=>{
   const b=sin(PI*u),gap=(1-v)*.432*b
   return[x0+1.662*u,-1.274-.141*b-.035*sin(27.6*v+3*b)+k*.008,3.313+v*1.405-gap]
  })
  for(let j=0;j<12;j++){
   const pos=i=>[x0+1.662*i/12,-1.291-.141*sin(i*PI/12)+k*.008,3.323-.432*sin(i*PI/12)]
   rod(pro,0xa36b3e,pos(j),pos(j+1),.012,.012,5)
  }
 }
 patch(pro,velvet,216,5,(u,v)=>[9.784*(u-.5),-1.663+.045*cos(u*246),3.653+v*1.215+.06*cos(2*PI*39*u)])
 box(pro,0xe4d2b1,0,-1.251,5.68,20,.48,2.756)
 box(pro,0x922222,0,-1.801,4.842,11.491,.10,.754)
 type(pro,'禮典學開暨立成學大範師東華',0,-1.891,4.822,9.01,.449,bone)
 const seal=group(pro,'台口徽饰 · 轮廓示意',0,-1.91,4.19)
 rod(seal,0xb52e21,[0,.038,0],[0,.004,0],.345,.345,52);ring(seal,gold,0,0,0,.338,.012)
 for(let i=0;i<29;i++){
  let u=(.24+1.52*i/28)*PI
  ball(seal,gold,.286*sin(u),-.008,.286*cos(u),.015,.018,.048).rotation.y=PI/2+u-.4
 }
 star(seal,gold,0,-.017,.133,.078)
 for(let i of [-2,-1,1,2])star(seal,gold,i*.094,-.017,.158-i*i*.024,.032)
 for(let i=0;i<3;i++)box(seal,gold,0,-.023,-.122+i*.044,.443-.077*i,.028,.033)
 for(let i of [-1,1])box(seal,gold,0,-.022,i*.022,.214+i*.011,.024,.015)
 patch(pro,velvet,97,5,(u,v)=>[(u-.5)*2.025,2.838+.077*cos(u*42),v*3.62])
 for(let side of [-1,1])rod(pro,0xb2783f,[side*.96,2.693,.496],[side*.96,2.693,3.129],.013,.013,8)
}
function rostrum(p){
 const g=group(p,'演讲台 · 佩花、讲稿与话筒')
 box(g,0x512e23,0,-.469,.428,1.71,.596,.856)
 box(g,0x77442d,0,-.469,.862,1.792,.684,.094,.48)
 for(let x of [-.776,.776])box(g,0x5b3326,x,-.469,.905,.207,.669,.024)
 patch(g,0xc28c55,118,5,(u,v)=>[(u-.5)*1.352,-.779+.006*sin(u*120)+.004*sin(u*48),.05+v*.759])
 star(g,0xf0cb78,0,-.809,.45,.389,0,.087)
 for(let i=0;i<5;i++)box(g,paper,.072,-.361,.913+.00175*i,.291,.311,.00165).rotation.z=.126-.026*i
 for(let i=0;i<19;i++)box(g,0x6c5046,.07,-.253-i*.0115,.921,.225-.051*(i%5===0),.00092,.0006)
 rod(g,0x342e29,[-.221,-.365,.918],[-.209,-.177,.918],.0055,.0055,9,.219)
 const x=.01,y=-.264
 rod(g,0x3a3c40,[x,y,.912],[x,y,.939],.088,.076,24,.37)
 rod(g,0xc3b493,[x,y,.939],[x,y,1.442],.0124,.01,12,.68)
 for(let a of [.953,1.091,1.388])rod(g,brass,[x,y,a],[x,y,a+.022],.018,.018,10,.54)
 mesh(g,new T.SphereGeometry(1,28,24),0xd3c7ad,x,y,1.45,.43,.48).scale.set(.056,.037,.061)
 for(let a=-6;a<=6;a++){
  const u=sqrt(1-a*a*.014)
  const rim=ring(g,0x756652,x,y,1.45+a*.0072,.0561*u,.00146)
  rim.rotation.x=0;rim.scale.y=.666
 }
 ring(g,brass,x,y,1.45,.058,.003).scale.y=1.053
 for(let k of [-1,1]){
  ball(g,0xc93826,k*.026,y-.014,1.381,.045,.018,.022).rotation.y=-k*.421
  box(g,0xd6452e,k*.032,y-.015,1.313,.039,.008,.139).rotation.y=-k*.45
 }
 ball(g,0xb82e24,0,y-.035,1.374,.022,.015,.022)
 bouquet(g,.552,-.565,.911,.807,48,true)
 // The film follows fictitious volunteers before the audience is addressed.
 const helper=figure({age:23,sex:'f',seed:197,height:1.634,style:'shirt',hair:'braid',coat:0x9faf9e,pants:0x282936,lean:.124,mouth:.08,yaw:.24,pitch:-.284,detail:2,L:[.22,-.31,.97],R:[-.12,-.29,.99],Ldir:[-.52,-.76,-.203],Rdir:[.203,-.974,-.187]})
 helper.name='会务同学 · 整理讲稿';put(g,helper,-.161,.1,0,.05)

}
export const inauguralShots=[
 {eye:[.29,-15.83,.654],aim:[0,-.86,1.641],fov:31,name:'一千多人的开学典礼',text:'1951 年 10 月 16 日，千余名师生员工齐聚思群堂。从中央过道向台上看，横幅从右向左读。',url:archives},
 {eye:[-1.162,-1.475,1.283],aim:[.027,-.125,1.378],fov:26.2,name:'话筒前的准备',text:'校方留存的侧面近照里，孟宪承戴细框眼镜，胸前别着缎带。立式话筒和台前的花束也能在照片中找到。',url:closeup},
 {eye:[1.904,-3.665,.632],aim:[-.12,-.19,1.028],fov:33.5,name:'推迟十五天的典礼',text:'典礼原定于 10 月 1 日举行。来自各校的师生先用了两周时间学习师范教育与建校任务。',url:archives}
]
export function inaugural(){
 const root=group(null,'1951 · 思群堂成立暨开学典礼')
 stage(root);rostrum(root)
 const g=group(root,'典礼嘉宾 · 按台上席位示意')
 for(let dir of [-1,1]){
  for(let j=0;j<5;j++){
   const pos=1.393+j*.571
   sitter(g,'会场嘉宾',dir*pos,1.294-j*.084,0,-dir*(.45+.11*j),28+j+dir*7,{detail:j<3?1:0,pitch:.021,yaw:-dir*.34,glasses:j%3===2?'round':false,coat:[0x4f4947,0x343f46,0x58483e,0xbaac91,0x282a2c][(j+dir+2)%5]})
  }
  bouquet(g,dir*.984,-.819,0,1.3,28+dir,true)
 }
 box(root,0x695040,0,-10,-1.152,21,17,.14)
 box(root,0x75362d,0,-10,-1.068,1.829,17,.043)
 for(let dir of [-1,1]){
  for(let z of [-.938,-.842])box(root,0xa97241,dir*abs(z)*.928,-10,-1.044,.013,17,.006)
  box(root,0xccb997,dir*9.84,-10,2.553,.17,17,7.9)
  for(let k=0;k<6;k++)box(root,0xc3aa86,dir*9.65,-3-k*2.61,2.636,.37,.512,7.55)
 }
 for(let i=-5;i<=5;i++)bouquet(root,.751*i,-1.965,-1.04,.943,i+68)
 const audience=group(root,'两侧听众 · 节选席位')
 for(let side of [-1,1])for(let row=0;row<10;row++)for(let j=0;j<(row>5?3:6);j++){
  const i=175+side*85+row*6+j,f=sin(i*61.5)>.061
  sitter(audience,'听众',side*(1.318+j*.565),-3.279-row*1.064,-1.07,PI-side*.041,i,{age:19+i%13,sex:f?'f':'m',hair:f?['braid','bob','bun'][i%3]:['short','side'][i%2],style:i%3===2?'mao':'shirt',coat:[0x363941,0xe0d2b6,0xa5987f,0x33404d,0x9b8a70,0xd7d7c6][(i*5+row*7)%6],pitch:.074,yaw:side*.145+.091*sin(i*47)})
 }
 return root
}
// 1982 年答辩只有人物、时间和专业有确证。板书为群表示的概念示例。
// 合影摄于 1983 年北京授证仪式，不能用来还原答辩地点。
function board(p){
 const g=group(p,'黑板 · 群表示示意',0,.831,0)
 box(g,0x72482e,0,.026,1.72,5.83,.088,1.814)
 box(g,0x253d39,0,-.021,1.718,5.714,.032,1.714,.973)
 for(let k of [-1,1]){
  box(g,0x986944,k*2.89,-.04,1.721,.074,.052,1.809)
  box(g,0xa2764e,0,-.042,1.717+k*.887,5.783,.074,.057)
 }
 const chalk=0xeae8d8,ochre=0xe5c881
 const rand=rng(925)
 for(let i=0;i<320;i++){
  let x=rand()*5.088-2.544,z=rand()*1.55+.962
  box(g,i%4===0?0x314842:0x2a423c,x,-.038,z,rand()*.475,.001,.001+rand()*.0021).rotation.y=.3*(rand()-.5)
 }
 type(g,'代数群',-2.335,-.047,2.26,.602,.163,chalk)
 type(g,'G',-2.448,-.047,1.87,.148,.16,ochre)
 type(g,'GL(V)',-1.397,-.047,1.87,.523,.16,chalk)
 type(g,'ρ',-1.98,-.047,2.003,.135,.123,chalk)
 box(g,chalk,-1.96,-.046,1.846,.615,.006,.008)
 for(let k of [-1,1])box(g,chalk,-1.707,-.048,1.846+.023*k,.11,.006,.009).rotation.y=k*.412
 type(g,'ρ(gh) = ρ(g) ρ(h)',-1.868,-.047,1.423,1.608,.137,chalk)
 type(g,'g, h ∈ G',-2.282,-.047,1.149,.782,.102,ochre)
 type(g,'V',.781,-.047,2.121,.138,.169,chalk)
 type(g,'V',2.218,-.047,2.121,.138,.169,chalk)
 type(g,'ρ(g)',1.495,-.047,2.212,.371,.126,ochre)
 box(g,chalk,1.5,-.047,2.078,1.019,.007,.01)
 for(let k of [-1,1])box(g,chalk,1.951,-.048,2.078+.028*k,.136,.006,.008).rotation.y=k*.412
 type(g,'v',.781,-.047,1.529,.125,.152,chalk)
 type(g,'ρ(g)v',2.218,-.047,1.529,.423,.142,chalk)
 box(g,chalk,1.396,-.047,1.49,1.037,.007,.011)
 box(g,chalk,.887,-.047,1.49,.012,.006,.155)
 for(let k of [-1,1])box(g,chalk,1.859,-.048,1.49+.028*k,.136,.006,.008).rotation.y=k*.412
 type(g,'v ∈ V',1.27,-.047,1.164,.421,.091,ochre)
 box(g,0x986640,0,-.103,.839,5.883,.177,.052)
 box(g,0xb67b48,0,-.177,.876,5.845,.022,.044)
 for(let i=0;i<16;i++){
  const x=rand()*4.55-2.53
  rod(g,i%4===0?ochre:chalk,[x,-.113,.87],[x+rand()*.075+.02,-.114+sin(i)*.024,.87],.005,.0045,7)
 }
 box(g,0xb98651,1.433,-.105,.901,.137,.069,.044)
 box(g,0x72564b,1.433,-.105,.878,.143,.071,.014)
}
function desk(p,x,y,w,k){
 const g=group(p,'榫接木桌',x,y,0)
 box(g,0x643720,0,0,.728,w,.705,.047)
 box(g,k?0x8e5b36:0xa67348,0,0,.751,w-.006,.698,.011,.43)
 for(let a of [-1,1]){
  for(let b of [-1,1]){
   box(g,0x754528,a*(w/2-.102),b*.242,.361,.057,.062,.722)
   box(g,0x482719,a*(w/2-.102),b*.242,.048,.059,.063,.086)
  }
  box(g,0x8c5838,a*(w/2-.095),0,.633,.056,.503,.157)
  box(g,0x633a26,a*(w/2-.098),0,.171,.047,.519,.049)
 }
 box(g,0x774529,0,k?.242:-.242,.547,w-.222,.053,.321)
 box(g,0x58321f,0,0,.167,w-.221,.046,.047)
 for(let s of [-1,1])box(g,0x995e39,0,.284*s,.711,w-.133,.029,.044)
 return g
}
function cup(p,x,y,z,a){
 const g=group(p,'蓝边搪瓷杯',x,y,z,a)
 rod(g,0xebe5ce,[0,0,.005],[0,0,.093],.037,.041,24,.11)
 rod(g,0x6e4428,[0,0,.093],[0,0,.095],.036,.036,24)
 ring(g,0x223b51,0,0,.095,.04,.0024).rotation.x=0
 ring(g,0xd4d2c7,.043,0,.053,.023,.005).scale.y=1.145
 ring(g,0xaaa392,0,0,.007,.037,.0011).rotation.x=0
}
function manuscript(p,x,y,a,major){
 let g=group(p,'油印稿与批注',x,y,.759,a)
 box(g,0x394940,0,.002,.005,.219,.275,.009)
 box(g,0xd9be95,0,.002,.013,.206,.267,.013)
 box(g,major?0xf4e6bb:0xe7d8ae,0,0,.021,.212,.275,.004)
 const text=(str,dy,w,h)=>type(g,str,0,dy,.0235,w,h,0x312f25).rotation.x=-PI/2
 if(major){
  text('华东师范大学',.093,.102,.014)
  text('博士学位论文',.027,.159,.023)
  text('基础数学',-.013,.054,.011)
  text('王建磐',-.064,.041,.011)
  text('一九八二年',-.099,.052,.009)
 }else{
  const random=rng(34)
  for(let i=0;i<17;i++){
   let w=.151*random()*.214+.125
   box(g,0x64503c,w/2-.081,.108-i*.012,.0236,w,.0012,.0007)
  }
 }
 rod(g,0x242b2d,[.083,-.107,.029],[.079,.037,.029],.0047,.0047,9,.38)
 rod(g,0xc29555,[.082,-.051,.029],[.082,-.046,.029],.00495,.00495,9,.57)
 return g
}
function room(p){
 const wall=group(p,'教室示意 · 粉墙绿裙与钢窗')
 planks(wall,9.41,-6.23,1.12,0)
 for(let [x,y,w,r] of [[0,1.083,9.37,0],[4.63,-2.528,7.55,-PI/2]]){
  const g=group(wall,'双层墙裙',x,y,0,r)
  box(g,0xddcfaa,0,0,1.749,w,.142,3.51)
  box(g,0x7a9c85,0,-.076,.534,w,.021,1.076)
  box(g,0x485f54,0,-.082,1.079,w,.035,.038)
  box(g,0x634633,0,-.093,.069,w,.048,.132)
  box(g,0xbaa986,0,-.117,3.278,w,.143,.127)
 }
 const left=group(wall,'分格高窗',-4.633,-2.532,0,PI/2)
 box(left,0x83a191,0,.077,.401,7.426,.213,.802)
 box(left,0xdecfa9,0,.03,3.31,7.47,.232,.412)
 for(let n=0;n<4;n++)box(left,0xdac8a7,-3.616+n*2.416,.03,1.967,.382,.293,2.415)
 for(let n of [-1,0,1]){
  let x=n*2.416
  box(left,0xafb6a4,x,-.124,.863,2.133,.283,.104)
  const glass=box(left,0xcce4ed,x,.101,1.973,2.093,.04,2.193)
  glass.material=glass.material.clone();glass.material.emissive.setHex(0xbce0ec);glass.material.emissiveIntensity=.77
  glass.castShadow=false
  for(let i=-2;i<=2;i++)box(left,0x586559,x+i*.519,-.03,1.97,.042,.092,2.201)
  for(let i=-2;i<=2;i++)box(left,0x586559,x,-.034,1.97+i*.549,2.116,.098,.048)
  patch(left,0xccb88b,42,5,(u,v)=>[x-1.014+u*(.351+.25*v),-.241+.036*sin(32*u),.911+v*2.261])
 }
 box(wall,0xe9ddc8,0,.24,3.341,9.25,.133,.125)
 for(let x of [-1.46,1.46]){
  for(let k of [-1,1])rod(wall,0x544d40,[x+k*.491,.228,3.336],[x+k*.491,.228,3.026],.006)
  box(wall,0x526053,x,.216,3.025,1.239,.113,.053)
  for(let k of [-1,1])rod(wall,0xece2c6,[x-.581,.217+k*.034,2.98],[x+.581,.217+k*.034,2.98],.019)
 }
}
const textRef='https://www.ecnu.edu.cn/info/1095/8715.htm'
export const defenseShots=[
 {eye:[-1.02,-5.961,1.523],aim:[.01,-.14,1.223],fov:33.8,name:'第一次博士论文答辩',text:'1982 年 11 月 6 日，王建磐参加了学校首次博士论文答辩。人物服饰参考次年北京授证合影，答辩教室、座次和板书为示意。',url:archives},
 {eye:[1.07,-2.21,1.623],aim:[.016,.12,1.379],fov:25,name:'从代数群说起',text:'王建磐跟随曹锡华学习代数群。黑板上的公式是群表示的入门例子，展示如何用线性变换研究群。',url:'https://math.ecnu.edu.cn/wsysx/majf2.html'},
 {eye:[-.534,-1.58,1.49],aim:[-.293,-.957,.796],fov:32,name:'把教材一页一页拍下来',text:'王建磐回忆，曹锡华托人用相机在国外逐页拍下代数群教材，再冲印成册。桌上的论文和笔记按时代习惯设计。',url:textRef}
]
export function defense(){
 const g=group(null,'1982 · 第一次博士论文答辩 · 学科情境')
 room(g);board(g)
 const presenter=figure({age:28,height:1.734,build:.92,style:'shirt',seed:981,glasses:'round',hair:'side',coat:0x9dada5,pants:0x403e3b,pitch:.016,yaw:-.46,mouth:.42,L:[.57,.236,1.469],Ldir:[.45,.515,.09],Lgrip:'point',R:[-.174,-.295,1.126],Rdir:[.72,-.426,.341],Rgrip:'open',detail:2})
 presenter.name='研究生 · 讨论板书';put(g,presenter,.012,.039,0,.366)
 const front=desk(g,-.322,-.928,1.834,false)
 manuscript(front,.195,-.031,.082,true)
 cup(front,.678,.137,.759,.42)
 const album=group(front,'翻拍教材的实物联想 · 参考物件',-.216,-.03,.758,-.21)
 box(album,0x363b39,0,0,.015,.339,.216,.029)
 for(let i of [-1,1]){
  box(album,0xcbbfa9,.08*i,0,.031,.152,.211,.007)
  box(album,0x434039,.08*i,0,.035,.138,.191,.002)
  box(album,0xe4d8be,.08*i,0,.037,.126,.176,.001)
  for(let k=0;k<19;k++){
   if(k===6||k===13){
    type(album,k===6?'G   GL(V)':'ρ(gh) = ρ(g)ρ(h)',.08*i,-.073+k*.0084,.0384,k===6?.051:.077,.0055,0x302a24).rotation.x=-PI/2
    continue
   }
   for(let j=0;j<17;j++)box(album,0x645546,.08*i-.049+j*.006,-.073+k*.0084,.038,.0048-.0011*cos(k+j*3),.001+.0007*sin(5*j+k),.0007)
  }
 }
 for(let i=0;i<12;i++){let t=ring(album,brass,0,-.088+i*.016,.032,.013,.0015);t.scale.x=.914}
 const audience=group(g,'评议席与旁听席 · 布置示意')
 for(let m=0;m<2;m++)for(let j of [-1,0,1]){
  const x=j*1.832,y=-2.624-m*1.363
  const d=desk(audience,x,y,1.786,true)
  for(let side of [-1,1]){
   manuscript(d,side*.444,-.077,PI+.057*side,false)
   cup(d,side*.718,.099,.756,PI+side*.234)
   const z=52+m*6+j*2+(side>0?1:0)
   sitter(audience,'答辩听众',x+side*.434,y-.53,0,PI+j*.21,z,{detail:m?0:1,yaw:-j*.189,glasses:z%3===0?'square':false,pitch:m?.09:-.048,lean:.062,gray:m?.03:.54,age:m?34:58,L:[.167,-.327,.793],R:[-.127,-.344,.791]})
  }
 }
 return g
}
