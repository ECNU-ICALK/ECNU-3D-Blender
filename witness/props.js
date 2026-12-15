// SPDX-License-Identifier: MIT
// Local measurements for prop construction, in the space of a right-handed reader.
import * as T from 'three'
import {box,group,plane,cylinder,tube,torus,mat,canvas,step,wood,paperTexture,spot,rng,PI} from './kit.js'
import {grip} from './grip.js'
import {makeAlbum} from './learn3d/album.js'
import {extra} from './paper.js'
import {gear} from './gear.js'
const {sin,cos}=Math
const ink='#282427',red='#9e3524',page='#e2cd9f',cream='#f6edcd',brass=mat('#e0b675',.74,.38),brown=mat('#573729',0,.52)
const script='"Kaiti SC","STKaiti","Songti SC",serif',serif='"Songti SC","Noto Serif CJK SC",serif'
function label(g,s,x,y,size,color=ink,type=serif,align='center',weight=600) {
 g.font=weight+' '+size+'px '+type;g.textBaseline='middle';g.textAlign=align;g.fillStyle=color;g.fillText(s,x,y)
}
function face(r,w,h,base,op,z=.003,x=0,y=0,density=300){
 const map=canvas(Math.round(w*density),Math.round(h*density),(g,W,H)=>{
  if(base)paperTexture(g,W,H,base)
  op(g,W,H)
 })
 const f=plane(r,mat('#fff',.0,.79,{map}),x,y,z,w,h)
 return f
}
function border(g,w,h,color=red,pad=46){
 g.strokeStyle=color;g.lineWidth=4;g.strokeRect(pad,pad,w-2*pad,h-2*pad)
 g.lineWidth=1.6;g.strokeRect(pad+10,pad+10,w-2*pad-20,h-2*pad-20)
}
function hold(r,w,year,d=.03,y=-.62,both=true,z=0){
 for(let a of both?[-1,1]:[1]){
  const h=grip({year,side:a<0?'left':'right',thickness:d,cord:a>0})
  h.position.set(a*w/2,y+(a<0?.068:0),z)
  r.add(h)
 }
}
function spine(r,w,h,d,col){
 let leather=mat(col,0,.61),e=mat('#e0cfa9',0,.84)
 box(r,e,0,0,-d/2,w-.042,h-.056,d-.024,.007)
 for(let z of [-.008,.008-d])box(r,leather,0,0,z,w,h,.016,.007)
 box(r,leather,-w/2+.04,0,-d/2,.084,h,d,.021)
 for(let k=0;k<7;k++)box(r,k%2?e:mat('#baa078'),0,0,-.028-(d-.05)*k/7,w-.037,h-.05,.003)
}
function corners(g,w,h){
 for(let [x,y,m,n]of[[128,106,1,1],[w-128,106,-1,1],[128,h-167,1,-1],[w-128,h-167,-1,-1]]){
  g.save();g.translate(x,y);g.scale(m,n)
  g.shadowColor='#352e2399';g.shadowBlur=8;g.shadowOffsetY=4
  g.fillStyle='#614335';g.beginPath();g.lineTo(0,0);g.lineTo(98,0);g.lineTo(0,98);g.fill()
  g.strokeStyle='#bb9666';g.lineWidth=2;g.beginPath();g.moveTo(1,82);g.lineTo(82,1);g.stroke();g.restore()
 }
}
async function album(r,i,photo){
 const b=makeAlbum(),cover=b.children[0]
 b.position.y=-.68;r.add(b)
 const pic=i===49?await photo('posed',184):null
 const leaf=group(cover,0,.68,.005)
 face(leaf,4.66,3.08,cream,(g,w,h)=>{
  g.strokeStyle='#6e4d397d';g.lineWidth=2;g.strokeRect(100,80,w-200,h-220)
  if(pic){
   g.drawImage(pic,0,50,1920,980,135,112,w-270,h-285)
   label(g,'这一次，我也在。',w/2,h-85,54,'#3a3936',script)
  }else g.strokeRect(135,112,w-270,h-285)
  corners(g,w,h)
 })
 // Swing the cloth board on a hinge. Keep paper, ribbon and fingers on the block.
 const hinge=group(cover,-2.38,.68,.017)
 cover.updateMatrixWorld(true)
 for(const p of [...cover.children]){
  if(p===hinge||p===leaf)continue
  if(p.name.startsWith('书封')||p.name==='硬封前板'||p.name.includes('金线'))hinge.attach(p)
 }
 face(hinge,4.73,3.15,'#9d8c6a',()=>{},-.037,2.38,0,124).rotation.y=PI
 return {tick(u,t){
  const f=i===49?1:step(.415,.69,u)
  hinge.rotation.y=-2.76*f
  leaf.visible=f>.003
  b.children[2].position.z=.15*sin(f*PI)
  b.children[1].position.z=.127*sin(f*PI)
 }}
}
async function print(r,i,photo){
 const img=await photo('class55',174),w=5.36,h=3.37
 box(r,mat('#e6dcc9'),0,0,-.014,w,h,.028,.013)
 face(r,w,h,'#f0e4c7',(g,W,H)=>{
  g.save();g.filter='grayscale(100%) sepia(32%) contrast(117%)';g.drawImage(img,0,52,1920,982,49,47,W-98,H-221);g.restore()
  const R=rng(581)
  for(let k=0;k<7900;k++){
   g.fillStyle=k%2?'#fff9cc33':'#3e281333';g.fillRect(56+R()*(W-112),48+R()*(H-226),2,R()*3)
  }
  label(g,'华东师范大学数学系　　一九五五年七月十六日',W/2,H-88,50,ink,script)
 })
 hold(r,w,i===27?1990:2026,.028,-.69,true)
}
function ledger(r){
 const w=2.64,h=3.52,d=.18
 const blue=mat('#3c3a34',.01,.68)
 spine(r,w,h,d,'#2b302d')
 face(r,w-.03,h-.019,'#383d37',(g,W,H)=>{
  for(let x=1;x<W;x+=3){g.fillStyle='#fff1de16';g.fillRect(x,0,1,H)}
  g.fillStyle=page;g.fillRect(366,60,320,805);g.strokeStyle='#422720';g.lineWidth=4;g.strokeRect(377,71,298,783)
  for(let [j,c]of [...'大夏大學'].entries())label(g,c,599,134+j*86,76,ink,script)
  for(let [j,c]of [...'點名冊'].entries())label(g,c,473,382+j*167,128,ink,script)
  g.fillStyle='#b87f45bb';g.fillRect(124,0,3,H)
 })
 for(let j=0;j<6;j++){
  let y=-1.42+j*.57
  cylinder(r,blue,-1.116,y,.002,.035,.02,'z')
  tube(r,mat('#ceb381'),[[-1.1,y,.005],[-1.21,y,.021],[-1.326,y,0],[-1.324,y,-.175],[-1.107,y,-.19]],.014)
  if(j<5)cylinder(r,mat('#ddcea7'),-1.11,y+.28,.011,.013,.553)
 }
 hold(r,w,1930,d,-.85)
}
function luggage(r){
 const w=5.12,h=2.89
 const edge=mat('#35291c',.66,.55)
 for(let k=0;k<6;k++){
  box(r,wood(['#995732','#a86841','#97512e'][k%3]),0,(k-2.5)*.477,-.28,w,.476,.55,.024)
 }
 for(let a of [-1,1]){
  box(r,edge,a*2.46,0,.002,.175,h,.04,.014)
  box(r,brown,1.501*a,0,.025,.253,h,.058,.018)
  for(let j=0;j<6;j++)for(let u of[2.46,1.503])cylinder(r,brass,u*a,(j-2.5)*.486,.075,.044,.042,'z',14)
  for(let y of[1.25,-1.25])box(r,edge,2.29*a,y,.035,.52,.32,.04,.02)
  for(let x of [-.14,.14])box(r,brass,x+a*1.5,.61,.082,.033,.39,.036,.015)
  for(let y of [.424,.8])box(r,brass,a*1.5,y,.082,.308,.035,.036,.015)
 }
 box(r,mat(page),0,0,.027,2.29,1.61,.059)
 face(r,2.29,1.61,page,(g,W,H)=>{
  border(g,W,H,red,17);label(g,'大  夏  大  學',W*.5,121,64)
  label(g,'圖書 · 儀器',W*.5,242,104,ink,script)
  label(g,'登    記    裝    箱',W*.5,373,51,red)
 },.059)
 hold(r,w,1937,.48,-.47,true,.079)
}
function invitation(r,i){
 let w=i===8?4.56:3.18,h=i===8?2.28:3.68
 const col=i===8?'#773629':'#a52620'
 box(r,mat(page),0,0,-.02,w,h,.04,.013)
 face(r,w,h,i===8?'#e2c68d':'#eed3a1',(g,W,H)=>{
  border(g,W,H,col,31)
  if(i===8){
   for(let x of [120,W-121])for(let y=49;y<H-44;y+=31){g.fillStyle=col;g.fillRect(x,y,2,18)}
   label(g,'大 夏 大 學',W*.5,166,69,col)
   label(g,'思  群  堂',W*.5,335,164,col,script)
   label(g,'一九四六年　秋',W*.5,531,57,col)
  }else{
   label(g,'华东师范大学',W*.5,261,108,col,script)
   label(g,'成立暨开学典礼',W*.5,449,85,col)
   g.fillStyle=col;g.fillRect(183,579,W-366,4)
   label(g,'一九五一年十月十六日',W*.5,821,57,col)
   label(g,'思   群   堂',W*.5,922,41,col)
  }
 })
 hold(r,w,i===8?1946:1951,.04,i===8?-.50:-1.01,i!==8)
}
const tilt={1:[.1,-.24],3:[.51,-.22],5:[.57,-.49],6:[.33,-.12],8:[.82,-.43],10:[.46,-.16],12:[.36,-.48],13:[.36,-.48],14:[.54,-.61],18:[-.08,-.2],20:[.1,-.31],24:[.48,-.09],26:[-.12,-.21],27:[.31,.12],31:[.56,-.25],32:[.43,-.1],34:[.49,-.2],35:[.14,-.2],38:[0,-.1],43:[.53,-.1],44:[.63,-.1],45:[0,0],46:[.43,-.49],49:[.1,-.11]}
export async function create(i,env,photo){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1920/900,.025,80)
 camera.position.set(0,0,9.6);scene.environment=env;scene.environmentIntensity=.38
 spot(scene,[-3,5,6],[0,0,0],0xffe1c0,125,.89,true)
 spot(scene,[5,3,-4],[0,0,0],0xa0d6ff,158,.89)
 spot(scene,[5,-3,4],[0,0,0],0xffdcb3,26,.89)
 const rig=group(scene)
 let anim
 if([1,49].includes(i))anim=await album(rig,i,photo)
 else if(i===3)ledger(rig)
 else if(i===5)luggage(rig)
 else if([8,10].includes(i))invitation(rig,i)
 else if([27,45].includes(i))await print(rig,i,photo)
 else if([12,13,14,20,46].includes(i))anim=await gear(rig,i,photo)
 else anim=extra(rig,i,{face,border,label,ink,red,page,cream,hold,serif,script,spine,brass,brown})
 let [x,y]=tilt[i]
 return {scene,camera,fade:0,update(u,t){
  const appear=step(0,i===1?.3:.236,u),away=step(i===46?.45:.778,i===46?.712:1,u)
  const stable=[6,32,35,38,43,44].includes(i)
  const rise=i===13||stable||i===27?1:appear,fall=[12,49,1,45].includes(i)||stable?0:away
  const present=rise*(1-fall),k=i%2?1:-1
  const shift=i===1||i===49?step(.43,.69,u):0
  let X=x+.092*sin(t*1.8)+k*(1-rise)*.86+fall*.6+.68*shift
  let Y=y+.053*sin(t*2.23+i)-(1-present)*4.88
  let Z=.05+.13*sin(t*1.5)+.34*u+.36*shift
  let rx=-.13+.07*sin(3*u)+.3*(1-present),ry=-.12*k+.08*sin(t*1.61),rz=.046*k+.04*sin(t*1.45)+k*(1-present)*.17
  if(i===12||i===13){
   const v=i===12?step(.02,.665,u):1+step(.18,.964,u)
   X=-6.6+v*6.95;Y=y-.49*Math.abs(v-1)+.056*sin(PI*4*v);Z=.5-.95*Math.abs(v-1)
   rx=-.15;ry=.4*(1-v);rz=.04*cos(7*v)
   this.fade=1-Math.abs(v-1)
  }else{
   if(stable){rx=-.1-.075*cos(PI*u);ry=.16*cos(PI*u);rz=.04*sin(PI*u*2);X+=k*.29*cos(PI*u)}
   if([14,46].includes(i)){Z+=1.36*step(.26,.68,u)}
   if(i===20){X-=3.4*step(.61,1,u);Z-=2.95*step(.61,1,u)}
   if(i===27||i===45){ry=-.12+.225*u;rz=.058-.114*u;Z+=1.05*(1-u)}
   if(i===49){X=.4;Z+=.92*u;ry*=1-u;rz*=1-u}
   this.fade=present
  }
  rig.position.set(X,Y,Z);rig.rotation.set(rx,ry,rz);anim?.tick?.(u,t)
 }}
}
