// SPDX-License-Identifier: MIT
// Original cloth cover designed for the editable study file.
import * as T from 'three'
import {grip} from '../grip.js'
import {box,mat,plane,canvas,group,rng} from '../kit.js'
const {sin}=Math
function jacket(){
 const rand=rng(8912)
 return canvas(2016,1344,(g,w,h)=>{
   const f=g.createLinearGradient(0,0,w,h)
   f.addColorStop(0,'#0c4136');f.addColorStop(.46,'#17483f');f.addColorStop(1,'#0c302e')
   g.fillStyle=f;g.fillRect(0,0,w,h)
   // Warp and weft. Short alternating highlights break up the long fibres.
   for(let i=0;i<w;i+=3){
     g.fillStyle=i%2?'#021b1690':'#c1d6af25';g.fillRect(i,0,1,h)
     g.fillStyle='#b8cba82b';for(let j=0;j<h;j+=13)g.fillRect(i,j+(i%2)*4,1,3)
   }
   for(let y=0;y<h;y+=3){g.fillStyle=y%2?'#e8c99420':'#00160455';g.fillRect(0,y,w,1)}
   for(let j=0;j<32000;j++){
     g.fillStyle=rand()<.6?'#e5d8b315':'#010b182c'
     g.fillRect(rand()*w,rand()*h,rand()*11,1)
   }
   const leaf=g.createLinearGradient(480,180,1830,1050)
   leaf.addColorStop(0,'#ca9a55');leaf.addColorStop(.42,'#ffeab4');leaf.addColorStop(.79,'#efbf6b');leaf.addColorStop(1,'#b48545')
   g.fillStyle=g.strokeStyle=leaf
   g.lineWidth=4.6;g.strokeRect(93,71,w-166,h-146)
   g.lineWidth=1.8;g.strokeRect(108,87,w-196,h-178)
   const line=(x,y,X,Y,l=2)=>{g.lineWidth=l;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
   for(const [x,y,a,b] of [[108,87,1,1],[w-88,87,-1,1],[108,h-91,1,-1],[w-88,h-91,-1,-1]]){
      g.save();g.translate(x,y);g.scale(a,b)
      g.lineWidth=3;g.strokeRect(0,0,53,53);g.strokeRect(14,14,54,54)
      line(31,31,100,31);line(31,31,31,100)
      g.restore()
   }
   g.textAlign='center';g.textBaseline='middle'
   g.font='bold 176px "Songti SC","Noto Serif CJK SC",serif'
   for(const [j,ch] of [...'丽娃河的两岸'].entries()){
     const x=1024+(j-2.5)*209
     g.fillStyle='#001508';g.fillText(ch,x+4,490)
     g.fillStyle=leaf;g.fillText(ch,x,486)
   }
   g.font='54px "Songti SC","Noto Serif CJK SC",serif';g.fillText('华  东  师  范  大  学',1023,263)
   line(563,260,701,260);line(1345,260,1483,260)
   // A simple bookbinder's mark based on the arch and a rippled reflection.
   const arch=x=>912-112*(1-(x/516)**2)
   for(const lift of [0,9,-45,-53]){
      g.lineWidth=lift===0?5:2.7;g.beginPath()
      for(let x=-516;x<=516;x+=2)g.lineTo(1024+x,arch(x)+lift)
      g.stroke()
   }
   for(let i=-12;i<=12;i++){
     const x=i*43,y=arch(x);line(1024+x,y,1024+x,y-58,4)
     g.fillRect(1019+x,y-61,10,7)
   }
   for(const a of [-1,1]){line(1024+516*a,912,1024+624*a,912,4);line(1024+421*a,876,1024+421*a,926,5)}
   for(let j=0;j<58;j++){
     const x=1024+(rand()-.5)*899,y=929+rand()*95
     line(x,y,x+15+rand()*97,y+sin(j*127)*2,1.6+rand()*1.4)
   }
   g.font='41px Georgia,serif';g.fillText('1 9 3 0     —     2 0 2 6',1024,1125)
 })
}
export function makeAlbum(){
 const s=new T.Scene(),cover=group(s,0,0,0)
 cover.name='相册 · 墨绿织物与金线'
 const cloth=mat('#123d34',.02,.79),gold=mat('#d7a35b',.66,.46),paper=mat('#eadac0',0,.93)
 const leaf=mat('#fffffd',.15,.58,{map:jacket()})
 box(cover,cloth,0,.68,-.0095,4.8,3.2,.019,.009).name='硬封前板'
 box(cover,cloth,0,.68,-.2305,4.8,3.2,.019,.009).name='硬封后板'
 box(cover,paper,0,.68,-.12,4.739,3.15,.202,.009).name='内页'
 for(let j=1;j<9;j++)box(cover,j%2?paper:mat('#c4b598',0,.7),0,.68,-.02-.022*j,4.741,3.156,.003)
 plane(cover,leaf,0,.68,.0005,4.78,3.18).name='书封装饰 · 金箔与织物'
 box(cover,cloth,-2.37,.68,-.12,.059,3.196,.235,.026).name='书脊'
 for(const gap of [.024,.061])for(const x of [-2.36,2.36]){
   const c=gap===.024?gold:cloth
   box(cover,c,x<0?x+gap:x-gap,.68,.0017,.005,3.136,.003).name='金线 · 直'
   box(cover,c,0,x<0?-.888+gap:2.25-gap,.0017,4.715,.005,.003).name='金线 · 横'
 }
 for(let i=0;i<6;i++)box(cover,gold,-2.368,-.68+i*.538,.003,.055,.009,.004).name='书脊穿线'
 const bookmark=mat('#941f26',.07,.55)
 box(cover,bookmark,.96,-.973,-.122,.127,.462,.016,.004).name='绸带书签'
 for(const [side,x] of [['left',-2.4],['right',2.4]]){
   const a=grip({side,year:2026,thickness:.24,scale:1,cord:side==='right'})
   a.name=(x<0?'左手':'右手')+' · 握住相册';a.position.set(x,0,0);s.add(a)
 }
 return s
}
