import {createDance} from './dance.js'
import {createHand} from './hand.js'
import {createTable} from './desk.js'
import voices from './voices.json' with {type:'json'}
export {voices}
export const length=84
export const titles=[
 ['1952','中山北路 · 报到那天'],['1955','数学馆 · 毕业照'],['1961','文史楼 · 三楼教室'],['1972','数学馆 · 造机组'],['1982','共青操场 · 集体舞'],['1994','中山北路 · 新旧校门'],['2006','中北 · 闵行'],['2015','丽娃河 · 毕业前夜'],['2020 年代','理科大楼 · 计算机学院'],['今天','下课以后'],['今天','中山北路 · 又到开学'],['','同学，这边！']
]
export const places=[
 ['合影前，谁喊了你一声？','数学馆','1950年代',11.75,126,'https://math.ecnu.edu.cn/wsysx/zyy33.html','1955 年的毕业生，35 年后又回到数学馆门口拍了一张合影。'],
 ['还记得哪位老师的板书？','文史楼','1960年代',18.1,159,'https://www.ecnu.edu.cn/info/1095/3576.htm','汪寿明记得，1961 年在文史楼三楼，老师常拿着卡片讲课。卡片为本片设计。'],
 ['哪一次成功，你最想叫谁来看？','数学馆','1970年代',25,183,'https://math.ecnu.edu.cn/wsysx/huanglp3.html','1972 年，数学系造机组分组仿制 X-2。谁先喊出那声“通了”，留给你想象。'],
 ['那支舞，谁先伸出了手？','共青操场','1980年代',32.6,235,'https://www.ecnu.edu.cn/info/1095/8905.htm','许纪霖记得，1982 年国庆，师生在共青操场跳起了集体舞。舞步和曲子为创作。'],
 ['说好校门口见，你总等在哪一边？','中山北路校门','1990年代',41.1,318,'https://www.ecnu.edu.cn/info/1094/54917.htm','1994 年，拱形校门落成。你最熟悉的是四根门柱，还是这道拱？'],
 ['说回学校，你先想到中北还是闵行？','两座校园','2000年代',45.8,352,'https://70.ecnu.edu.cn/info/1042/1361.htm','2006 年学校主体迁往闵行。片中的这通电话是虚构的，远景取自中北校区。'],
 ['再绕丽娃河一圈，你想约谁？','丽娃河','2010年代',53.5,365,'https://www.ecnu.edu.cn/info/1095/6646.htm','2015 年，师生曾在河上泛舟诵读。毕业前的散步是另一段虚构的故事。'],
 ['第一次举手前，谁等了你一会儿？','理科大楼','2020年代',64.2,395.7,'https://www.cs.ecnu.edu.cn/2f/04/c24535a798468/page.htm','走进理科大楼，看看 B112 的一排排座位。片中师生的对话为创作。']
]
export function director(engine,art){
 let dance,hand,props
 const ease=k=>k*k*(3-2*k)
 function gate(s){
  const t=312.6+s*.99
  return art.draw(t,null,{fov:3-s*.72})
 }
 return t=>{
  const k=Math.min(11,Math.floor(t/7)),v=t-7*k,s=v/7
  switch(k){
   case 0:return art.draw(101.12+6.2*s)
   case 1:return art.draw(131.2-4.8*ease(Math.min(1,v/4.5)))
   case 2:return v<1.28?art.draw(158.4+v*.55):(props??=createTable(engine))(v-1.28)
   case 3:return art.draw(179.05+s*10.4)
   case 4:return (dance??=createDance(engine))(v)
   case 5:return gate(v)
   case 6:return v<4.95?(props??=createTable(engine))(v,true):art.draw(350.45+(v-4.95)*.78)
   case 7:return art.draw(363.46+s*3.94)
   case 8:return art.draw(414.18+s*7.75)
   case 9:return v<2.99?art.draw(395.7+v*.78):art.draw(454.76+(v-3)*.86)
   default:return (hand??=createHand(engine))(t-70)
  }
 }
}
