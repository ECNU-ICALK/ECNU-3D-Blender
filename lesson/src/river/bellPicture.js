// Film graphics are composited after shutter integration, at the final resolution.
import words from './bellLines.json'
import {span} from './track.js'
export const cards=[
 [0,2.79,'华东师大','中山北路 · 开学日'],
 [6.62,10.29,'1930','大夏大学'],
 [16.35,19.97,'1951','华东师范大学成立'],
 [26.92,30.56,'1965','那年秋天'],
 [36.39,40.06,'1984','车铃声里'],
 [48.15,51.78,'1995','回望新校门'],
 [60.51,64.04,'2015','往丽娃河去'],
 [72.33,76.78,'2026','理科大楼 · 计算机学院'],
 [84.45,88.12,'又一年','新生报到']
]
const serif='"Songti SC","STSong","Noto Serif CJK SC","SimSun",serif'
const sans='"PingFang SC","Microsoft Yahei","Noto Sans CJK SC",sans-serif'
function type(g,str,font,x,y,color,spacing=0,align='left'){
 g.fillStyle=color;g.font=font;g.textAlign=align
 if('letterSpacing' in g)g.letterSpacing=spacing+'px'
 g.fillText(str,x,y)
}
export function picture(canvas,world,t,subtitle=true){
 const g=canvas.getContext('2d',{alpha:false}),w=canvas.width,h=canvas.height
 g.save();g.setTransform(w/1920,0,0,h/804,0,0)
 g.drawImage(world,0,0,1920,804)
 const v=cards.find(c=>c[0]<=t&&c[1]>t)
 if(v){
   let [a,b,year,name]=v
   const u=(a===0?1:span(t,a,a+.38)),fall=1-span(t,b-.45,b)
   g.save();g.globalAlpha=u*fall
   const wash=g.createRadialGradient(96,95,30,96,95,475)
   wash.addColorStop(0,'#081620ad');wash.addColorStop(.48,'#0c152059');wash.addColorStop(1,'#0b101800')
   g.fillStyle=wash;g.fillRect(0,0,600,600)
   g.translate(84,65+(1-u)*8)
   g.shadowBlur=w/290;g.shadowColor='#0c111b88';g.shadowOffsetY=2
   const numeral=/^\d/.test(year)
   type(g,year,numeral?'normal 69px Georgia,serif':'600 46px '+serif,0,51,'#fff9e8',numeral?1:5)
   g.fillStyle='#efb780';g.fillRect(1,72,46*span(t,a,a+.6),2.1)
   type(g,name,'500 29px '+sans,0,116,'#fffbf2',3)
   g.restore()
 }
 const line=subtitle&&words.find(q=>q[0]<=t&&q[1]>t)
 if(line){
   g.save()
   g.globalAlpha=span(t,line[0],line[0]+.064)*(1-span(t,line[1]-.073,line[1]))
   const wash=g.createLinearGradient(0,614,0,804)
   wash.addColorStop(0,'#040a1200');wash.addColorStop(1,'#03091094')
   g.fillStyle=wash;g.fillRect(0,610,1920,194)
   const str=line[2]
   g.font='500 42px '+sans;g.letterSpacing='2px';g.textAlign='center'
   g.lineWidth=3;g.strokeStyle='#110e0a68';g.lineJoin='round'
   g.shadowBlur=w/250;g.shadowOffsetY=2;g.shadowColor='#000d'
   g.strokeText(str,960,739)
   g.fillStyle='#fffdf6';g.fillText(str,960,739)
   g.restore()
 }
 if(t>91.22){
   const a=span(t,91.22,92.67)
   g.fillStyle='rgba(7,18,25,'+(.81*a+.19*span(t,94,95.99))+')'
   g.fillRect(0,0,1920,804)
   g.save()
   g.translate(960,402+(1-a)*12)
   g.globalAlpha=span(t,91.56,92.48)
   type(g,'华东师范大学    ·    中北校区','500 25px '+sans,0,-110,'#ebd5b3',7,'center')
   type(g,'这一程，我带你','600 102px '+serif,6,44,'#fffaf0',13,'center')
   const l=span(t,91.88,93.44)
   g.lineCap='round';g.lineWidth=3.7;g.strokeStyle='#c24a49'
   g.beginPath();g.moveTo(-72,99);g.bezierCurveTo(-72+42*l,99-12*l,-72+94*l,99+12*l,-72+144*l,99-4*l);g.stroke()
   g.globalAlpha=span(t,92.42,93.27)
   type(g,'还记得，谁带你走进了这扇门？','500 34px '+serif,0,193,'#fff6db',3,'center')
   type(g,'三维校史演绎   ·   虚构人物   ·   合成配音','400 23px '+sans,0,306,'#dfdfd8',3,'center')
   g.restore()
 }
 g.restore()
}
