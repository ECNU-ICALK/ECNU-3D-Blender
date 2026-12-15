import {step} from './kit.js'
const serif='"Songti SC", "STSong",serif',sans='"PingFang SC",sans-serif'
function text(c,w,y,pt,color='#fff7e6',track=4,font=sans,weight=500){
 c.fillStyle=color;c.textAlign='center';c.font=weight+' '+pt+'px '+font;c.letterSpacing=track+'px'
 c.fillText(w,960,y)
}
function rule(c,y,size){
 c.fillStyle='#edc583';c.fillRect(960-size,y,2*size,2)
}
export function headline(c,u){
 c.save()
 const g=c.createLinearGradient(0,80,0,990);g.addColorStop(0,'#05233580');g.addColorStop(.5,'#001d26c9');g.addColorStop(1,'#001014a0')
 c.fillStyle=g;c.fillRect(0,90,1920,900)
 c.shadowColor='#0008';c.shadowBlur=12
 c.globalAlpha=step(.03,.26,u)
 text(c,'华东师范大学  ·  计算机学科纪事',393,39,'#ffe3ae',9)
 text(c,'从数学馆到理科大楼',585+18*(1-step(0,.4,u)),133,'#fff9e9',13,serif,700)
 rule(c,645,524*step(.05,.54,u))
 c.globalAlpha=step(.19,.57,u)
 text(c,'师生篇　　·　　从造机组到 EduChat',733,31,'#f0e7d6',5)
 c.restore()
}
export function create(){
 const a=document.createElement('canvas');a.width=1920;a.height=900;const c=a.getContext('2d')
 return u=>{
 const bg=c.createRadialGradient(890,434,10,840,390,1250);bg.addColorStop(0,'#183638');bg.addColorStop(1,'#021118')
 c.fillStyle=bg;c.fillRect(0,0,1920,900)
 for(let i=0;i<75;i++)for(let j=0;j<7;j++)if(Math.sin(i*99+j*61)>.03){
  c.beginPath();c.arc(i*32-u*240,j*32+349,7,0,Math.PI*2);c.fillStyle='#c5fff507';c.fill()
 }
 text(c,'从数学馆到理科大楼',224,91,'#fff7e9',8,serif,700)
 text(c,'华东师范大学  ·  计算机学科纪事',316,36,'#f2cb93',8)
 rule(c,386,455)
 text(c,'史料来自华东师范大学、相关院系、师生回忆与 ICPC 赛事计分板',490,31,'#f5ecdc',2)
 text(c,'人物为虚构群像，设备与建筑为三维示意，EduChat 对话为教学演绎',560,30,'#f5ecdc',2)
 text(c,'独立制作　　 /　　 合成旁白　　 /　　 原创配乐',651,27,'#b6d1cc',2)
 text(c,'ECNU-ICALK    ·    ECNU-3D-Blender',781,27,'#f3cf9c',5)
 return a
 }
}
