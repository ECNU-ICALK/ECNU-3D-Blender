// Film typography and fades. Each image underneath is drawn by the WebGL director.
import {titles,voices} from './short.js'
const clamp=n=>Math.max(0,Math.min(1,n))
const rise=n=>.5-.5*Math.cos(Math.PI*clamp(n))
const alpha=(v,a,b,k=.45)=>rise((v-a)/k)*rise((b-v)/k)
const serif='"Songti SC","STSong","Noto Serif CJK SC",serif'
const sans='"PingFang SC","Heiti SC","Microsoft YaHei",sans-serif'
export function master(canvas,draw){
 const film=document.createElement('canvas');film.width=1920;film.height=1080
 const c=film.getContext('2d',{alpha:false})
 function type(text,x,y,font,size,align,color,a,space,weight=500){
   if(!text||a<=0)return
   c.save()
   c.font=weight+' '+size+'px '+font
   c.textAlign=align;c.textBaseline='middle';c.letterSpacing=space+'px'
   c.globalAlpha=a;c.fillStyle=color;c.shadowColor='#061211df';c.shadowBlur=9;c.shadowOffsetY=2
   c.fillText(text,x,y);c.restore()
 }
 function tint(color,a){
   if(a<=0)return
   c.save();c.globalAlpha=a;c.fillStyle=color;c.fillRect(0,0,1920,1080);c.restore()
 }
 const grad=c.createLinearGradient(0,0,0,1080)
 ;[[0,'#071922b5'],[.27,'#13212100'],[.65,'#090f1800'],[.96,'#04131dc2'],[1,'#061319db']].forEach(u=>grad.addColorStop(...u))
 function render(t){
  const k=Math.min(11,Math.floor(t/7)),v=t-7*k
  const [era,where]=titles[k]
  draw(t)
  c.drawImage(canvas,0,0,1920,1080)
  if(t<14){
   c.save();c.globalCompositeOperation='color'
   tint('#977556',t<11.5?.31:.78);c.restore()
  }
  if(t>=11.48&&t<11.95)tint('#fff6e6',.9*rise((11.95-t)/.47))
  if(t>=11.5&&t<14){
   c.strokeStyle='#f7e6cc';c.lineWidth=24;c.strokeRect(0,0,1920,1080)
  }
  tint(grad,1)
  if(k<11){
   const show=alpha(v,k===0?1.85:1.03,6.86,.51)
   const date=k===5&&v<3.38?'1984':era,place=k===5&&v<3.38?'中山北路 · 四柱校门':where
   const a=k===5?show*rise(Math.abs(v-3.38)/.44):show
   type(date,91,98,(date==='今天'?serif:'Georgia,'+serif),date.length>5?59:69,'left','#ffdfaa',a,2,500)
   type(place,94,170,sans,30,'left','#fff8e8',a,4)
  }
  if(t<7){
   const a=alpha(t,2.35,6.97,.68)
   type('华东师范大学',1834,87,serif,37,'right','#fffaed',a,7,600)
   type('校友记忆短片　·　三维演绎',1834,145,sans,23,'right','#ffe6bd',a,3)
  }
  const cue=voices.find(([a,b])=>a<=t&&t<b)
  if(cue)type(cue[2],960,949,sans,51,'center','#fffbf0',alpha(t,cue[0],cue[1],.075),3,500)
  type('这一次，轮到你了。',960,936,serif,60,'center','#ffebc5',alpha(t,74.72,77.26,.34),5,600)
  const last=rise((t-80.94)/.84)
  tint('#051e22',.58*last)
  type('同学，这边！',974,469,serif,139,'center','#ffefd3',last,10,600)
  type('这一次，你想陪谁走一程？',960,634,serif,53,'center','#fffdf1',last,6,500)
  type('华东师范大学 · 中北校区　　　虚构师生与对白  /  合成配音  /  三维演绎',960,1000,sans,25,'center','#ffefd2',last,3,400)
  tint('#0a1f21',1-rise((t+.15)/.63))
 }
 return {render,world:film}
}
