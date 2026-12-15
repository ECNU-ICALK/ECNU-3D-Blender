import {headline} from './titles.js'
const sans='"PingFang SC","Heiti SC",sans-serif',serif='"Songti SC","STSong",serif'
function clamp(x){return Math.min(1,Math.max(0,x))}
const ease=x=>(x=clamp(x),x*x*(3-2*x))
let texture
function grain(){
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d')
 const a=g.createImageData(256,256);let v=14397
 for(let i=0;i<a.data.length;i+=4){v=(v*16807)%2147483647;let m=v%256;a.data[i]=a.data[i+1]=a.data[i+2]=m;a.data[i+3]=255}
 g.putImageData(a,0,0);return c
}
export function finish(c,pic,s,f,u,t){
 const n=s.start+f,left=(s.len-1-f)/24,tag=s.tag
 c.fillStyle='#030709';c.fillRect(0,0,1920,1080)
 c.save();c.beginPath();c.rect(0,90,1920,900);c.clip()
 const h=pic.height*1920/pic.width
 if(s.source)c.filter=s.i===1?'brightness(.62) contrast(1.12) saturate(.53)':s.i<19?'contrast(1.07) saturate(.76) sepia(.16)':'contrast(1.04) saturate(.94)'

 c.drawImage(pic,0,(1080-h)/2,1920,h);c.filter='none'
 if(s.i===1){c.fillStyle='#02183455';c.fillRect(0,90,1920,900)}
 const vg=c.createRadialGradient(960,522,240,960,522,1180);vg.addColorStop(0,'#02060900');vg.addColorStop(.65,'#01090c12');vg.addColorStop(1,'#01060983');c.fillStyle=vg;c.fillRect(0,90,1920,900)
 texture??=grain()
 c.save();c.translate(-n*97%256,-n*53%256);c.globalAlpha=.052;c.globalCompositeOperation='soft-light';c.fillStyle=c.createPattern(texture,'repeat');c.fillRect(0,0,2304,1440);c.restore()
 if(s.id==='title')headline(c,u)
 if(tag){
 let a=ease((t-.04)/.48)*ease((Math.min(5.8,s.len/24-.06)-t)/.46)
 const x=106-12*(1-a),y=780
 c.save();c.globalAlpha=a
 const b=c.createRadialGradient(90,890,34,110,820,735);b.addColorStop(0,'#021013ea');b.addColorStop(.55,'#020f1283');b.addColorStop(1,'#00080800')
 c.fillStyle=b;c.fillRect(0,90,900,900)
 c.fillStyle='#ebc28a';c.fillRect(x,y-8,48*ease(t/.55),3);c.textAlign='left'
 c.font='600 26px '+sans;c.letterSpacing='3px';c.fillText(tag[0],x+65,y+2)
 c.fillStyle='#fff9eb';c.font='700 60px '+serif;c.letterSpacing='2px';c.shadowColor='#0009';c.shadowBlur=8;c.fillText(tag[1],x,y+78)
 c.fillStyle='#e4ede9';c.font='400 28px '+sans;c.letterSpacing='1.3px';c.fillText(tag[2],x,y+128)
 c.restore()
 }
 c.restore()
 c.save()
 c.textAlign='center';c.letterSpacing='1.5px'
 c.font='500 42px '+sans;c.fillStyle='#fffaf0'
 const a=s.subs.find(([a,b])=>a<=n&&n<b)
 if(a)c.fillText(a[2].replace(/[，。]$/,''),960,1048)
 if(s.id!=='title'&&s.id!=='credits'){
 const label=['educhat','ask','hint','answer'].includes(s.id)?'启发式教学  /  界面与对话示意':['analog','scope','printer','printout','bench','terminal','database'].includes(s.id)?'设备与内容示意':[0,2,40].includes(s.i)?'回忆场景示意':[19,20,21].includes(s.i)?'封面与笔记示意':s.i<=14?'校史演绎  /  虚构群像':s.i>=33&&s.i<=35?'教学场景示意':[23,24].includes(s.i)?'17 号线  /  当代场景示意':s.i===29?'界面与题目示意':[25,26].includes(s.i)?'集训情境演绎':[27,28].includes(s.i)?'赛场演绎  /  据公开计分板':[31,32].includes(s.i)?'科研示意  /  合成体模':null
 if(label){
 c.textAlign='right';c.fillStyle='#b8c8c6';c.font='400 23px '+sans;c.letterSpacing='3px';c.fillText(label,1825,56)
 }
 }
 c.restore()
 const fadeIn=[0,3,4,12,21,25,30,40,42].includes(s.i),fadeOut=[2,3,11,20,24,29,39,41,42].includes(s.i)
 const a0=fadeIn?ease(t/(s.i===0?.6:.32)):1,a1=fadeOut?ease(left/(s.i===42?.85:s.i===41?1:.32)):1
 if(a0*a1<1){c.save();c.globalAlpha=1-a0*a1;c.fillStyle='#030709';c.fillRect(0,0,1920,1080);c.restore()}
}
