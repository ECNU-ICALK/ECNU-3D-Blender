// Separate native portrait projection and phone-safe graphics. No cropping
// of the landscape master. Both projections share the same performance.
import {frameAt,span} from './track.js'
import {cards} from './bellPicture.js'
import words from './bellLines.json'
export function tallFrame(t){
 const p=frameAt(t),a=p.hero
 if(t<2.583333){p.fov=36;p.pitch=.113;return p}
 const u=span(t,63.95,66)*(1-span(t,67.42,69.5))
 const close=span(t,2.58,3.48)*(1-span(t,4.64,5.93))+span(t,87.2,88.33)*(1-span(t,90.05,91.44))
 const gate=span(t,6.4,9.4)*(1-span(t,16.16,18.98))
 const turn=span(t,41,43.8)*(1-span(t,45.11,46.6))
 const arch=span(t,45,47.65)*(1-span(t,50.2,53.75))
 const stair=span(t,69.5,72.65)*(1-span(t,76.8,78.7))
 const bike=span(t,35.5,36.9)*(1-span(t,40.51,41.85))
 const end=span(t,90,92)
 const to=Math.atan2(a.x-p.x,a.y-p.y)
 const off=Math.atan2(Math.sin(p.yaw-to),Math.cos(p.yaw-to))
 p.yaw-=off*(.684-.684*u-.46*gate-.17*arch)
 p.yaw+=.226*span(t,13.9,16.16)*(1-span(t,17.25,19.04))+close*.048+turn*.022+bike*.031
 p.pitch+=.002+.092*stair-.047*arch+.108*end-.036*close-.046*turn
 p.fov+=6.45*span(t,13.62,15.92)*(1-span(t,17.2,19.3))+3.2+5.7*gate+4*stair+3.6*arch+3.4*turn+5.8*bike-3*close
 return p
}
export function tallPicture(canvas,scene,t){
 const g=canvas.getContext('2d',{alpha:false})
 g.save()
 g.setTransform(canvas.width/1080,0,0,canvas.height/1920,0,0)
 g.drawImage(scene,0,0,1080,1920)
 const serif='"Songti SC",STSong,"Noto Serif CJK SC",serif'
 const sans='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
 function write(str,x,y,size,style=serif,align='center',space=3,c='#fff8ea'){
  g.textAlign=align;g.font='600 '+size+'px '+style;g.letterSpacing=space+'px'
  g.fillStyle=c;g.fillText(str,x,y,936)
 }
 const v=cards.find(x=>x[0]<=t&&t<x[1])
 if(v){
  const [a,b,year,name]=v
  g.save();g.globalAlpha=(a?span(t,a,a+.38):1)*(1-span(t,b-.45,b))
  const film=g.createLinearGradient(0,0,0,623)
  film.addColorStop(0,'#051924cb');film.addColorStop(.45,'#09141f70');film.addColorStop(1,'#15253200')
  g.fillStyle=film;g.fillRect(0,0,1080,623)
  g.shadowColor='#030910cb';g.shadowBlur=17;g.shadowOffsetY=4
  const numbers=/^\d/.test(year)
  write(year,78,245,numbers?103:72,numbers?'Georgia,serif':serif,'left')
  g.fillStyle='#f2bf90';g.fillRect(82,282,68*(a?span(t,a,a+.59):1),4)
  write(name,80,354,42,sans,'left')
  g.restore()
 }
 const l=words.find(x=>x[0]<=t&&t<x[1])
 if(l){
  g.save();g.globalAlpha=span(t,l[0],l[0]+.068)*(1-span(t,l[1]-.07,l[1]))
  const wash=g.createLinearGradient(0,1188,0,1888)
  wash.addColorStop(0,'#04091100');wash.addColorStop(.59,'#02081088');wash.addColorStop(1,'#0108124e')
  g.fillStyle=wash;g.fillRect(0,1188,1080,700)
  g.font='600 54px '+sans;g.textAlign='center';g.letterSpacing='1px'
  g.shadowBlur=11;g.shadowColor='#040811f7';g.shadowOffsetY=3
  g.strokeStyle='#171915b2';g.lineJoin='round';g.lineWidth=5;g.strokeText(l[2],520,1494,873)
  g.fillStyle='#fffcf4';g.fillText(l[2],520,1494,873)
  g.restore()
 }
 if(t>91.22){
  const a=span(t,91.22,92.67)
  g.fillStyle='rgba(7,18,25,'+(.81*a+.19*span(t,94,95.99))+')'
  g.fillRect(0,0,1080,1920)
  g.globalAlpha=span(t,91.56,92.48)
  write('华东师范大学  ·  中北校区',540,551,39,sans,'center',6,'#edd3ae')
  write('这一程，',540,806,136);write('我带你',540,991,136)
  const l2=span(t,91.91,93.27)
  g.lineCap='round';g.lineWidth=6;g.strokeStyle='#ce5147';g.beginPath();g.moveTo(444,1088)
  g.bezierCurveTo(444+55*l2,1088-19*l2,444+129*l2,1088+18*l2,444+192*l2,1088-7*l2);g.stroke()
  g.globalAlpha=span(t,92.38,93.17)
  write('还记得，谁带你走进了这扇门？',540,1256,48)
  write('三维校史演绎  ·  虚构人物  ·  合成配音',540,1496,32,sans,'center',2,'#e0ded7')
 }
 g.restore()
}
