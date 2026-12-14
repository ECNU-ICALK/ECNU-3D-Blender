import {voices} from './short.js'
const d=7/3
export const cut=[
 [0,1.02,4.28,0,'','1952　中山北路'],
 [d,9.28,11.62,3,'1955','毕业那张合影'],
 [2*d,16.17,20.85,5,'1961','文史楼的卡片'],
 [3*d,23.78,27.91,6,'1972','数学馆造机组'],
 [4*d,29.67,32.63,8,'1982','共青场的舞步'],
 [5*d,35.05,41.94,10,'1994','校门口见'],
 [6*d,43.72,46.79,12,'2006','中北还是闵行'],
 [7*d,51.58,55.28,14,'2015','丽娃河边'],
 [8*d,63.05,65.83,18,'今天','第一次上课'],
 [21,66.4,69.34,19,'','下课以后'],
 [24.5,79.47,83.96,21,'','华东师范大学']
]
export function portrait(canvas,draw){
 const film=document.createElement('canvas');film.width=1080;film.height=1920
 const c=film.getContext('2d',{alpha:false})
 const serif='"Songti SC","STSong",serif'
 function print(text,y,px,font=serif,color='#fff5de',spacing=6){
   c.save()
   c.textAlign='center';c.textBaseline='middle';c.fillStyle=color
   c.shadowColor='#061a1eca';c.shadowBlur=15;c.shadowOffsetY=3
   c.font='600 '+px+'px '+font;c.letterSpacing=spacing+'px'
   c.fillText(text,540,y,1000);c.restore()
 }
 const grad=c.createLinearGradient(0,0,0,1920)
 ;[[0,'#081415e6'],[.14,'#031616bc'],[.37,'#08213300'],[.58,'#06182000'],[.84,'#031315bb'],[1,'#061416ed']].forEach(x=>grad.addColorStop(...x))
 function render(t){
   const k=cut.findLastIndex(x=>x[0]<=t)
   const [a,x,y,v,era,title]=cut[k]
   const s=(t-a)/((cut[k+1]?.[0]||28)-a)
   draw(x+(y-x)*s)
   c.drawImage(canvas,0,0,1080,1920)
   c.fillStyle=grad;c.fillRect(0,0,1080,1920)
   if(k===0){
    print('华东师范大学　·　1952',183,44,serif,'#ffdf9e',6)
    print('哪一秒，',310,93);print('你想起了谁？',428,93)
   }else if(k===10){
    print(title,167,44,serif,'#ffeac5')
    print('同学，这边！',312,102)
   }else{
    print((k===5&&s<.49)?'1984':(era||'今天'),273,132,era&&era!=='今天'?'Georgia':serif,'#ffdf9e',5)
    print(title,408,55)
   }
   if(k!==10)print(voices[v][2],1478,63,'"PingFang SC",sans-serif','#fffaed',3)
   else print('下一次，换我来接你。',1484,68)
   print('华师大中北校区　·　虚构情境　/　三维演绎　/　合成配音',1670,27,'"PingFang SC",sans-serif','#f0dfc2',3)
 }
 return {render,world:film}
}
