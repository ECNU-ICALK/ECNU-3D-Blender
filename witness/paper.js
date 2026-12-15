// SPDX-License-Identifier: MIT
// Original set dressing. Documents show story beats, never historical facsimiles.
import * as T from 'three'
import {box,group,plane,mesh,cylinder,tube,torus,mat,canvas,step,rng,PI,TAU} from './kit.js'
const {sin,cos}=Math
const line=(g,a,b,t,col,n=2)=>{g.strokeStyle=col;g.lineWidth=n;g.beginPath();g.moveTo(...a);for(let pt of b)g.lineTo(...pt);if(t)g.closePath();g.stroke()}
function diagram(r,i,{face,label,ink,red,page,cream,hold,script,serif}){
 const old=i===6,bus=i===32,w=5.86,h=3.31
 const col=old?'#6c4934':'#09444a',gold=old?'#ae3224':'#aa431b'
 box(r,mat(cream),0,0,-.009,w,h,.018)
 const f=face(r,w,h,old?page:'#f1eedd',(g,W,H)=>{
  for(let k=0;k<W;k+=38)line(g,[k,0],[[k,H]],false,'#355e6c22')
  for(let k=0;k<H;k+=38)line(g,[0,k],[[W,k]],false,'#355e6c22')
  const R=rng(2024)
  for(let k=0;k<18;k++){
   g.strokeStyle=old?'#99734d34':'#73b4b84a';g.lineWidth=2.3
   g.beginPath();g.moveTo(0,480+k*17)
   g.bezierCurveTo(820,1104+k*8,690,340+k*23,1788,180+k*18);g.stroke()
  }
  const title=(w)=>{g.fillStyle=col;g.fillRect(0,0,W,167);label(g,w,89,84,80,cream,serif,'left')}
  function pin(x,y,text,position='above',c=gold){
   g.beginPath();g.arc(x,y,27,0,TAU);g.fillStyle=c;g.fill();g.strokeStyle=cream;g.lineWidth=6;g.stroke()
   label(g,text,x,y+(position==='above'?-84:89),73,col,serif)
  }
  function arc(a,b,d,color=gold){
   g.beginPath();g.lineWidth=9;g.strokeStyle=color;g.moveTo(...a)
   g.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2+d,...b);g.stroke()
  }
  if(old){
   title('異地辦學　　1937 — 1938')
   g.setLineDash([25,12]);arc([1380,520],[304,357],-215);g.setLineDash([])
   arc([1380,520],[909,657],-73,col);arc([1380,520],[530,795],-110,col)
   pin(1380,520,'上海');pin(304,357,'成都');pin(530,795,'貴陽');pin(909,657,'廬山')
   label(g,'光華大學成都分部',528,455,55,gold);label(g,'復旦大夏聯合大學',1078,817,55,col)
   label(g,'示意圖',1542,916,39,ink)
  }else if(bus){
   title('华东师范大学　　搬迁行程')
   arc([418,536],[1310,554],-316);pin(418,536,'普陀校区','below');pin(1310,554,'闵行校区','below')
   label(g,'2004 年 11 月',874,548,76,gold)
   label(g,'中山北路 3663 号',418,752,52,col);label(g,'东川路 500 号',1310,767,52,col)
   g.fillStyle=gold;g.beginPath();g.moveTo(935,382);g.lineTo(846,342);g.lineTo(854,418);g.fill()
  }else{
   title('华东师范大学　　上海')
   arc([512,349],[421,704],-87,col);g.setLineDash([19,13]);arc([421,704],[1283,734],-265);g.setLineDash([])
   pin(512,349,'普陀校区');pin(421,704,'闵行校区','below');pin(1283,734,'临港新校区','below')
   label(g,'丽娃河',710,350,53,col);label(g,'樱桃河',608,713,53,col)
   label(g,'2026 年 5 月开工',1265,563,59,gold)
   label(g,'方位示意',1548,910,38,col)
  }
  for(let k=1;k<3;k++){
   let x=Math.round(k*W/3),a=g.createLinearGradient(x-105,0,x+105,0)
   a.addColorStop(0,'#0000');a.addColorStop(.49,'#2a211911');a.addColorStop(.5,'#2a211933');a.addColorStop(.52,'#fff6e559');a.addColorStop(1,'#fff0')
   g.fillStyle=a;g.fillRect(x-105,0,210,H)
  }
 })
 // Folds catch the key light on opposite sides.
 f.geometry=new T.PlaneGeometry(w,h,6,2)
 let pos=f.geometry.attributes.position
 for(let k=0;k<pos.count;k++)pos.setZ(k,.006+.104*Math.max(0,1-Math.abs(k%7-2)/2)+.05*Math.max(0,1-Math.abs(k%7-4)/2))
 f.geometry.computeVertexNormals()
 hold(r,w,old?1938:bus?2004:2026,.024,old?-.84:-.59)
}
function poem(r,i,{face,spine,label,border,red,ink,cream,page,script,hold}){
 const lesson=i===18,letter=i===35
 const w=letter?4.04:lesson?4.85:3.18,h=letter?3.9:lesson?2.76:3.69,d=i===44?.2:.027
 if(i===44)spine(r,w,h,d,'#253e4e')
 else box(r,mat(page),0,0,-d/2,w,h,d,.011)
 const f=face(r,w,h,lesson?'#e3d6b8':letter?'#efead5':'#e4ece1',(g,W,H)=>{
   if(lesson){
    border(g,W,H,'#41546a',43)
    label(g,'《诗经》',W/2,162,80,ink,script)
    for(let j=0;j<5;j++)line(g,[214+257*j,270],[[214+257*j,536]],false,'#812e2463')
    for(let y of [271,534])line(g,[214,y],[[1242,y]],false,'#812e2487',3)
    label(g,'文史楼　·　一九六一年',W/2,683,55,ink,script)
   }else if(letter){
    for(let y=175;y<1082;y+=152)line(g,[82,y],[[W-82,y]],false,'#25778b84',3)
    label(g,'一班的结营朗诵',W/2,111,71,'#153945',script)
    label(g,'《诗经 · 蒹葭》',W/2,295,69,red,script)
    for(let [j,str] of ['蒹 葭 苍 苍，白 露 为 霜。','所 谓 伊 人，在 水 一 方。'].entries())
     label(g,str,W/2,488+j*155,80,'#152442',script)
    label(g,'江西　·　2017 年夏',W/2,1027,52,'#152442',script)
   }else{
    g.fillStyle='#1c454b';g.fillRect(0,0,W,344);g.fillRect(0,0,49,H);g.fillRect(0,H-100,W,100)
    label(g,'语  文',W/2,168,167,cream,script)
    label(g,'朔山中学',W/2,474,78,red,script)
    // Reedbed vignette.
    const R=rng(531)
    for(let n=0;n<68;n++){
     let x=R()*W,y=630+R()*410,a=R()*96,b=R()*106
     g.strokeStyle=n%2?'#56686094':'#96743288';g.lineWidth=3;g.beginPath();g.moveTo(x,H-101)
     g.quadraticCurveTo(x,y,x+a,y-b);g.stroke()
     g.fillStyle=n%2?'#94784866':'#314d416e';g.beginPath();g.ellipse(x+a,y-b,11,54,.71,0,TAU);g.fill()
    }
    label(g,'青 海　·　大 通',W/2,H-48,48,cream)
   }
 })
 hold(r,w,lesson?1961:letter?2017:2026,d,letter?-1.12:lesson?-1.075:-.83,!lesson)
 if(!lesson)return
 const tex=f.material.map,c=tex.image,g=c.getContext('2d')
 const base=document.createElement('canvas');base.width=c.width;base.height=c.height;base.getContext('2d').drawImage(c,0,0)
 return{tick(u){
   g.drawImage(base,0,0)
   for(let [k,ch] of [...'兴观群怨'].entries()){
    const x=342+257*k,v=step(.25+.121*k,.371+.121*k,u)
    g.save();g.beginPath();g.rect(x-130,257,265,287*v);g.clip()
    label(g,ch,x,409,208,'#142035',script);g.restore()
   }
   tex.needsUpdate=true
 }}
}
function negatives(r,{face,label,spine,page,ink,hold,brass,script}){
 const w=5.14,h=3.31
 spine(r,w,h,.19,'#502720')
 face(r,w-.07,h-.07,'#e2cfaa',(g,W,H)=>{
  g.fillStyle='#78322a';g.fillRect(0,0,61,H);g.fillRect(0,0,W,22)
  label(g,'代 数 群',W/2,171,103,ink,script)
  label(g,'ALGEBRAIC   GROUPS',W/2,298,49,ink,'Georgia')
  for(let j=0;j<3;j++)line(g,[340,764+j*19],[[W-340,764+j*19]],false,'#5636218a',2)
 })
 const slide=group(r,0,-.265,.069);slide.rotation.z=.095
 const R=rng(718)
 face(slide,6.02,1.41,'#301c19',(g,W,H)=>{
  for(let x=8;x<W;x+=44)for(let y of [11,H-36]){g.fillStyle='#ddbe8e';g.fillRect(x,y,27,22)}
  for(let k=0;k<5;k++){
   let x=k*361+19
   g.fillStyle='#98806a';g.fillRect(x,52,322,H-105)
   for(let side=0;side<2;side++){
    let l=x+side*153+10
    g.fillStyle='#272428';g.fillRect(l,60,149,H-124)
    for(let j=0;j<28;j++){
     const y=81+j*9.4
     if(j===0||j===12||j===23){g.fillStyle='#efdbc3a3';g.fillRect(l+39,y,56,3.3);continue}
     for(let p=0;p<19;p++){g.fillStyle=R()>.4?'#e2d5bfad':'#f5deaf4a';g.fillRect(l+13+p*6.57,y,R()*5.3,3.1)}
    }
   }
   label(g,String(10+k),x+165,H-44,17,'#ef9f61','monospace')
  }
 })
 hold(r,w,1982,.19,-1.17)
 return {tick(u){slide.position.x=-.32+.64*step(.16,.77,u);slide.rotation.z=.156-.1*u}}
}
function volumes(r,{face,label,spine,hold,script,cream,brass,ink}){
 const colors=['#6d2e24','#174048','#64432e','#322e33','#284942'],w=4.6
 for(let j=0;j<5;j++){
  const book=group(r,.07*sin(j*14),1.18-j*.58,-.45)
  book.rotation.y=.047*cos(7*j)
  box(book,mat('#cdb89a'),0,0,-.041,w-.06,.48,.86,.018)
  for(let a of[-1,1])box(book,mat(colors[j]),0,.251*a,0,w,.045,.97,.011)
  box(book,mat(colors[j]),0,0,.426,w,.54,.128,.06)
  face(book,w-.04,.5,colors[j],(g,W,H)=>{
   for(let x of [113,128,1105,1122]){g.fillStyle='#d7bd83';g.fillRect(x,12,5,H-24)}
   label(g,['文  学','历  史','图书馆学','教  育','数  学'][j],W/2,H/2,68,'#ead7a0',script)
   g.fillStyle=cream;g.fillRect(W-170,2,128,H-4)
   label(g,'借 阅',W-105,H/2,39,ink)
  },.494,0,0)
 }
 hold(r,w,1989,.48,-.92,true,.076)
}
function duffel(r,{face,label,brass,brown,ink,hold,cream,script,spine}){
 const teal=mat('#1b454b',.02,.83),w=5.14
 const grain=canvas(450,320,(g,W,H)=>{
  g.fillStyle='#345755';g.fillRect(0,0,W,H)
  for(let k=0;k<W;k+=2){g.fillStyle='#97b59a37';g.fillRect(k,0,1,H);g.fillStyle='#00110e3b';g.fillRect(0,k,W,1)}
 })
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(2,2)
 box(r,mat('#fff',0,.75,{map:grain,bumpMap:grain,bumpScale:.006}),0,-.334,-.472,w,2.56,.93,.44)
 box(r,teal,0,-.404,.028,4.31,1.663,.148,.077)
 tube(r,brown,[[-1.38,.53,-.25],[-1.04,1.16,-.27],[-.44,1.48,-.295],[.51,1.49,-.295],[1.01,1.25,-.27],[1.4,.57,-.25]],.099)
 cylinder(r,brown,.02,1.48,-.28,.141,1.21,'x')
 for(let a of[-1,1]){
  box(r,brown,a*1.4,-.37,.129,.211,2.22,.052,.023)
  torus(r,brass,a*1.4,.674,.08,.151,.033)
  for(let x of[-.074,.074])for(let j=0;j<23;j++)box(r,mat('#b99d79'),a*1.4+x,.588-.09*j,.159,.009,.046,.007)
 }
 const tag=group(r,0,.478,.18)
 tube(tag,brass,[[0,0,0],[.35,.15,0],[1.29,.16,-.1]],.018)
 box(tag,brown,0,-.642,0,1.89,1.22,.071,.041)
 face(tag,1.761,1.072,cream,(g,W,H)=>{
  label(g,'华东师范大学',W/2,70,47,ink,script);label(g,'闵  行',W/2,198,113,'#853326',script)
 },.039,0,-.653)
 hold(r,w,2004,.42,-.81,true,-.093)
 return{tick(u,t){tag.rotation.z=.092+.15*sin(4.7*t)}}
}
function post(r,{face,label,hold,red,ink,page,script}){
 const w=5.13,h=3.11
 for(let j=4;j>=0;j--){
  let a=group(r,-.045*j,.067*j,-.047*j);a.rotation.z=.044*j
  box(a,mat(j%2?'#cab092':page),0,0,-.022,w,h,.043,.011)
 }
 face(r,w,h,'#e1bc87',(g,W,H)=>{
  for(let k=0;k<6;k++){g.strokeStyle=red;g.lineWidth=4;g.strokeRect(74+k*94,79,73,87)}
  g.strokeStyle='#e3e6c9';g.setLineDash([9,4]);g.lineWidth=15;g.strokeRect(W-283,63,191,211)
  g.fillStyle='#546c5d';g.fillRect(W-284,62,193,212)
  label(g,'诗',W-187,165,110,page,script)
  g.setLineDash([]);g.lineWidth=3;g.strokeStyle='#40352486';g.beginPath();g.arc(W-332,217,128,0,TAU);g.stroke()
  g.beginPath();g.arc(W-332,217,113,0,TAU);g.stroke()
  label(g,'2017 · 07',W-332,224,44,'#35251ecd','Georgia')
  label(g,'江西　南山中心小学',W*.489,385,92,ink,script)
  label(g,'一班的同学　收',W/2,577,86,ink,script)
  label(g,'余郎婷　寄',W*.77,801,60,ink,script)
 })
 hold(r,w,2017,.2,-.94)
}
function globe(r,{face,label,spine,red,cream,ink,hold,serif,brass}){
 const w=4.46,h=3.66
 spine(r,w,h,.103,'#072334')
 face(r,w,h,'#103044',(g,W,H)=>{
  label(g,'华东师范大学',W/2,109,72,cream)
  label(g,'国际交流与合作',W/2,225,79,'#ebc886')
  label(g,'与全球 300 余所高校和科研机构',W/2,892,58,cream)
  label(g,'签有学术合作与交流协议',W/2,980,58,cream)
 })
 const wire=group(r,0,-.016,.05);wire.rotation.z=.31
 const globe=group(wire)
 const cyan=mat('#93b5b5',.28,.32)
 mesh(globe,new T.SphereGeometry(.799,64,48),mat('#154955',.48,.35))
 for(let n=0;n<10;n++)torus(globe,cyan,0,0,0,.804,.005).rotation.y=PI*n/10
 for(let n=-5;n<=5;n++)torus(globe,cyan,0,.804*sin(PI*n/12),0,.806*cos(PI*n/12),.005,'y')
 const R=rng(924)
 for(let j=0;j<19;j++){
  let pivot=group(globe)
  pivot.rotation.set(R()-.55,R()*TAU,R()*PI)
  const pts=[]
  for(let k=-10;k<=10;k++){
   let a=k*.097,d=.81+.186*cos(PI*k/20)
   pts.push([sin(a)*d,cos(a)*d,0])
  }
  for(let p of[pts[0],pts.at(-1)])mesh(pivot,new T.SphereGeometry(.032,12,10),brass,...p)
  tube(pivot,brass,pts,.0045,23)
 }
 hold(r,w,2026,.103,-.97)
 return{tick(u){globe.rotation.y=u*1.72}}
}
export function extra(r,i,tools){
 if([6,32,38].includes(i))return diagram(r,i,tools)
 if([18,35,44].includes(i))return poem(r,i,tools)
 if(i===24)return negatives(r,tools)
 if(i===26)return volumes(r,tools)
 if(i===31)return duffel(r,tools)
 if(i===34)return post(r,tools)
 if(i===43)return globe(r,tools)
 throw Error('unexpected prop '+i)
}
