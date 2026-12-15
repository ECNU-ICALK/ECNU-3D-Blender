// Bespoke 2D opticals for the problem, code comparison and credits.
import {step,rng,TAU} from './kit.js'
const sans='"PingFang SC",sans-serif',mono='"Menlo",monospace',serif='"Songti SC",serif'
const white='#f2ece0',sand='#efbc7c',aqua='#90e6d6',green='#9cffb0'
function text(c,v,x,y,px,color=white,font=sans,weight=500,space=0){
 c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
 c.letterSpacing=space+'px';c.font=weight+' '+px+'px '+font;c.fillText(v,x,y)
}
function line(c,x,y,z,w,color,width=2){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(z,w);c.stroke()
}
function dot(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function backdrop(c,t,teal=false){
 let p=c.createRadialGradient(990,450,0,975,450,1065)
 p.addColorStop(0,teal?'#193d30':'#14383b');p.addColorStop(.66,teal?'#0c211b':'#0c2126');p.addColorStop(1,'#02080b')
 c.fillStyle=p;c.fillRect(0,0,1920,900)
 const r=rng(555)
 for(let i=0;i<1100;i++){
  const y=(r()*920-t*1.2)%915
  dot(c,r()*1920+Math.sin(t*.27+i)*4,y,r()*1.34,'#f6f1d62e')
 }
}
function question(c,u,t){
 backdrop(c,t,true)
 c.save()
 const v=1.06-.06*u
 c.translate(960,440);c.scale(v,v)
 c.shadowColor='#39e87f';c.shadowBlur=16
 const txt='1 + 2 + 3 + ··· + 10 = ?'
 const pos=Math.floor(step(.04,.54,u)*txt.length)
 for(let j=0;j<pos;j++) text(c,txt[j],(j-(txt.length-1)*.5)*58,0,92,green,mono,500)
 if(t%1<.54||pos===txt.length)line(c,(pos-txt.length*.5)*58+8,56,(pos-txt.length*.5)*58+58,56,green,6)
 c.shadowBlur=6
 text(c,'R U N',-609,-157,32,'#94d7a0',mono,500)
 line(c,-669,-96,669,-96,'#87d69c60');line(c,-669,112,669,112,'#87d69c60')
 c.restore()
 c.fillStyle='#02140738';for(let j=0;j<900;j+=4)c.fillRect(0,j,1920,1)
}
function card(c,which,u,t){
 backdrop(c,t)
 const top=which==='compare',amount=which==='sum'
 const a=top?0:amount?1:step(.233,.34,u)
 const cy=amount?293:446
 const offset=top?(1-step(0,.45,u))*131:amount?0:0
 c.save()
 if(amount){
  let q=step(0,.38,u);c.translate(960,446-153*q);c.scale(1-.21*q,1-.21*q);c.translate(-960,-446)
 }
 for(let j=0;j<2;j++){
  const y=318+255*j+offset*(j===0?-1:1)
  const bit=j===0?0:(a>.4?1:0)
  const word='0011000'+bit
  c.save();c.translate((j*2-1)*offset,y);c.shadowColor='#010609a0';c.shadowOffsetY=18;c.shadowBlur=28
  c.fillStyle=j===0?'#ddc79c':'#f3d8a0';c.beginPath();c.roundRect(341,-69,1027,138,6);c.fill()
  c.shadowBlur=0;c.shadowOffsetY=0
  const random=rng(j+47)
  for(let i=0;i<7900;i++){c.fillStyle=i%2?'#62371016':'#ffedd241';c.fillRect(341+random()*1026,random()*136-68,random()*3,1)}
  for(let i=0;i<8;i++){
   const x=417+i*125.5
   if(i>0)line(c,x-62.75,-69,x-62.75,69,'#5a421627')
   const lit=word[i]==='1'
   if(lit){
    c.save();c.shadowColor='#5d330d50';c.shadowOffsetY=3;c.shadowBlur=10;dot(c,x,1,33,'#694921')
    dot(c,x,-1,31,i===7?'#ed6b25':'#102326')
    if(i===7){c.shadowColor='#ff6327';c.shadowBlur=26;dot(c,x,-1,24,'#ffa953')}
    c.restore()
   }else{
    c.beginPath();c.arc(x,0,32,0,TAU);c.strokeStyle='#94714266';c.lineWidth=1.35;c.stroke()
   }
   text(c,word[i],x,111,37,i===7&&j&&lit?sand:'#d7e3d6',mono,500)
  }
  text(c,'→',1451,0,55,'#bbcab9',sans)
  text(c,String(bit),1571,0,106,j===1?sand:white,mono,600)
  c.restore()
 }
 if(!top){
  c.save();c.globalAlpha=step(.03,.16,u)+(amount?1:0);c.strokeStyle=sand;c.lineWidth=3
  c.setLineDash([11,7]);c.beginPath();c.roundRect(1237,223,117,495,12);c.stroke();c.restore()
 }
 c.restore()
 if(amount){
  c.save();c.globalAlpha=step(.22,.49,u)
  text(c,'10   →   11',960,624,58,sand,mono,500,1)
  text(c,'1 + 2 + ··· + 10 + 11 = 66',960,744,66,white,mono,500)
  c.restore()
 }else{
 text(c,'ASCII   /   字符编码演示',960,91,32,sand,sans,600,3)
 text(c,top?'一个位置，代表一位二进制数':'最低位多一个孔，字符 0 变成字符 1',960,169,46,white,serif,600,2)
 text(c,'有孔为 1   ·   无孔为 0   ·   7 位编码，左侧补 0',960,807,29,'#adc2c2',sans,400,2)
 }
}
function attention(c,u,t){
 backdrop(c,t)
 const words=['学生','把','程序','交给','老师','，','请','她','检查','循环']
 const x=i=>202+i*169,y=355
 const a=step(.15,.67,u)
 const w=[.42,.16,.53,.28,.97,.15,.25,0,.43,.26]
 for(let i=0;i<words.length;i++){
  const alpha=step(i*.022,.122+i*.022,u)
  c.save();c.globalAlpha=alpha
  const sel=i===4||i===7
  c.fillStyle=sel?'#dfac6730':'#9be6e10e';c.strokeStyle=sel?sand:'#94cdc658'
  c.lineWidth=1.5;c.beginPath();c.roundRect(x(i)-70,y-53,140,106,13);c.fill();c.stroke()
  text(c,words[i],x(i),y,52,sel?sand:white,serif,600)
  c.restore()
 }
 for(let i=0;i<10;i++){
  if(i===7)continue
  const h=124+Math.abs(i-7)*44
  const x0=x(7),x1=x(i)
  c.save();c.globalAlpha=a
  c.beginPath();c.moveTo(x0,y+55);c.bezierCurveTo(x0,y+h,x1,y+h,x1,y+55)
  c.strokeStyle=i===4?'#ffc27c':'#7ac9c860';c.lineWidth=w[i]*5;c.stroke()
  let z=(t*.54+i*.13)%1
  const px=x0+(x1-x0)*(3*z*z-2*z*z*z),py=y+55+3*z*(1-z)*(h-55)
  c.shadowColor=i===4?sand:aqua;c.shadowBlur=18;dot(c,px,py,4+4*w[i],i===4?sand:aqua);c.restore()
 }
 text(c,'上下文关联示意    /    非实测权重',960,794,26,'#b2cbcb',sans,400,3)
}
function credits(c,u,t){
 backdrop(c,t);const r=rng(884)
 c.save();c.globalAlpha=.13;for(let i=0;i<66;i++)for(let j=0;j<8;j++){
  if(r()>.64)dot(c,i*36-400+u*180,303+j*39,10,'#bfb787')
 }c.restore()
 c.save();c.fillStyle='#001213ae';c.fillRect(0,0,1920,900)
 text(c,'差一个孔',960,174,90,white,serif,700,14)
 text(c,'计 算 机 发 展 史     /     从 算 盘 到 大 模 型',960,287,32,sand,sans,500,1)
 line(c,800,357,1120,357,'#dab88577')
 text(c,'校史资料   ·   华东师范大学数学科学学院、计算机科学与技术学院',960,447,31,white,sans,400,1)
 text(c,'技术史料   ·   计算机历史博物馆、中国科学院、曼彻斯特大学、CERN 等',960,508,31,white,sans,400,1)
 text(c,'器件与场景为三维示意，人物为虚构群像。纸带算例为教学设计。',960,601,30,'#b4c7c5',sans,400,1)
 text(c,'独立创作   /   合成旁白   /   原创配乐',960,657,28,'#b4c7c5',sans,400,2)
 text(c,'ECNU-ICALK     ·     ECNU-3D-Blender',960,771,31,sand,mono,500,1)
 c.restore()
}
export function create(id){
 let canvas=document.createElement('canvas');canvas.width=1920;canvas.height=900
 let ctx=canvas.getContext('2d',{alpha:false})
 return (u,t)=>{
  if(id==='attention')attention(ctx,u,t)
  else if(id==='credits')credits(ctx,u,t)
  else if(id==='question')question(ctx,u,t)
  else card(ctx,id,u,t)
  return canvas
 }
}
export function headline(c,u){
 c.save();c.fillStyle='rgba(3,15,19,.72)';c.fillRect(0,90,1920,900)
 c.translate(960,535);const r=1+.025*u;c.scale(r,r)
 c.globalAlpha=step(.025,.25,u)
 text(c,'计 算 机 发 展 史',0,-181,36,sand,sans,500,6)
 text(c,'差一个孔',0,-20,156,white,serif,700,17)
 const span=step(.15,.61,u)*342;line(c,-span,94,span,94,'#f6d393bb',2)
 c.globalAlpha=step(.25,.54,u)
 text(c,'从算盘到大模型',0,168,46,white,sans,500,10)
 c.restore()
}
