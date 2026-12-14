// Draw a new postcard locally, without sending its text or the user's year anywhere.
import {places} from './short.js'
const sans='"PingFang SC","Microsoft YaHei",sans-serif'
const face='"Songti SC","STSong","Noto Serif CJK SC",serif'
const lines=[
 '那天站在你旁边的人，还能一个个叫出名字吗？这次，我们把拍照的人也拉进来。',
 '你那本笔记还在吗？我一直记得，你把最难的那一页又给我讲了一遍。',
 '那天听见一声“通了”，咱们谁跑得最快？有空再回来，看看那间屋子的灯。',
 '一、二、三。下次回来，还在老地方跳一支？这回换我先伸手。',
 '要是我只说一句“校门口见”，你还记得该在哪一边等我吗？',
 '这一次先说清楚，中北，还是闵行？好久不见，咱们找一天一起回去吧。',
 '那天说好只走一圈，后来走了几圈？等你有空，我们再去丽娃河边走一圈。',
 '毕业以后才发现，最想念的是下课以后，咱们还坐在一起争的那十分钟。'
]
const pledges=[
 '我愿意陪你试讲一次。第一遍讲砸了，也没关系。', '我愿意和你读一篇难懂的文章。我们先从你画问号的地方开始。',
 '如果实验没成功，我愿意和你一起找原因。先从最小的那一步试起。','如果你一个人站在圈外，我会先伸手。我们都可以从第一拍学起。',
 '第一次来学校，认不出路很正常。我愿意到校门口接你，带你走到教室。','我愿意带你走一次两校区之间的路，再告诉你我走过的弯路。',
 '如果最近有件事让你发愁，我愿意陪你绕丽娃河走一圈，先听你说完。','如果你要第一次上讲台，我愿意坐在最后一排，听你试讲。讲完，我们再聊十分钟。'
]
export function createCard(el){
 const q=s=>el.querySelector(s)
 const paper=q('canvas'),note=q('textarea'),name=q('[name=from]'),year=q('select')
 const c=paper.getContext('2d')
 const ink='#163934',brick='#9f3729'
 let memory=4,recipient=0,snapshot,topic=4
 const entries=new Map()
 year.add(new Option('不填年级',''))
 for(let i=2026;i>=1951;i--)year.add(new Option(i+' 级',String(i)))
 const text=(s,x,y,size,style=face,color=ink,align='left',weight=500,space=0)=>{
   c.fillStyle=color;c.textAlign=align;c.font=weight+' '+size+'px '+style
   c.letterSpacing=space+'px';c.fillText(s,x,y)
 }
 function draw(){
  const [,location,decade]=places[memory]
  const from=name.value.trim()||(recipient?'一位华师大校友':'老同学')
  c.fillStyle='#f4efe2';c.fillRect(0,0,1200,1500)
  c.fillStyle='#b44631';c.fillRect(65,60,9,53)
  text('华东师范大学',97,101,43,face,ink,'left',650,6)
  text('丽 娃 河 畔　／　同 学 ，这 边 ！',1135,96,25,sans,brick,'right',500,1)
  const w=snapshot.width,h=snapshot.height,k=Math.max(1070/w,598/h)
  c.save();c.beginPath();c.rect(65,152,1070,598);c.clip()
  c.drawImage(snapshot,600-w*k/2,451-h*k/2,w*k,h*k)
  c.restore()
  text(decade+'　·　'+location,66,803,31,sans,ink,'left',500,2)
  text('三维情境演绎',896,801,25,sans,'#746c57','right')
  c.save();c.translate(1020,714);c.rotate(-.16);c.beginPath();c.arc(0,0,95,0,Math.PI*2);c.fillStyle='#f4efe2f5';c.fill()
  for(const r of [93,86]){
   c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle=brick;c.lineWidth=r===93?5:1.8;c.stroke()
  }
  c.fillStyle='#f4efe2';c.fillRect(-103,-29,206,58)
  text('同 学',0,-40,26,face,brick,'center',650)
  text(year.value?year.value+' 级':'老地方见',0,13,39,face,brick,'center',650,1)
  text('中 北',0,60,26,face,brick,'center',600)
  c.restore()
  text(recipient?'写给刚报到的你':'写给老同学',65,934,66,face,ink,'left',640,4)
  c.font='500 47px '+face;c.letterSpacing='1px'
  let row='',y=1046
  for(const glyph of Array.from(note.value.replace(/\s+/g,' ').trim())){
   if(c.measureText(row+glyph).width>1012&&!/^[。，！？；：、”）》]$/.test(glyph)){text(row,68,y,47,face,ink,'left',500,1);row='';y+=76}
   row+=glyph
  }
  text(row,68,y,47,face,ink,'left',500,1)
  text((year.value?year.value+' 级　':'')+from,1132,1342,45,face,ink,'right',580,1)
  c.fillStyle='#baa98d';c.fillRect(65,1402,1070,2)
  text('同学，这边！　·　华东师大中北校区',65,1453,24,sans,'#6e6757','left')
  text('ECNU-ICALK  ·  CC BY 4.0  /  © OpenStreetMap contributors',1135,1453,20,sans,'#6e6757','right')
  q('[data-save]').disabled=!note.value.trim()
  q('[data-count]').textContent=note.value.length+' / 68'
  q('[role=status]').textContent=''
 }
 function select(type){
  recipient=type
  q('[data-old]').setAttribute('aria-pressed',String(!recipient))
  q('[data-new]').setAttribute('aria-pressed',String(!!recipient))
  note.value=entries.get(topic*2+recipient)??(recipient?pledges:lines)[topic]
  draw()
 }
 q('[data-old]').onclick=()=>select(0)
 q('[data-new]').onclick=()=>select(1)
 q('[data-save]').onclick=()=>{
  const a=document.createElement('a')
  a.download='丽娃河畔·'+(year.value?year.value+'级·':'')+(recipient?'写给新同学':'写给老同学')+'.png'
  a.href=paper.toDataURL('image/png');a.click()
  q('[role=status]').textContent='已生成明信片。也可以长按右侧或下方的预览图保存。'
  const preview=q('img');preview.src=a.href;preview.hidden=false;paper.hidden=true
 }
 for(const el of [name,year,note])el.addEventListener('input',()=>{
  if(el===note)entries.set(topic*2+recipient,note.value)
  draw()
 })
 const image=q('img')
 const reset=()=>{image.hidden=true;paper.hidden=false}
 el.addEventListener('input',reset)
 el.addEventListener('click',e=>{if(e.target.closest('[data-old],[data-new]'))reset()})
 return {open(i,kind,frame,photoOnly=false){
  if(!photoOnly)topic=i
  reset();memory=i;snapshot=frame;select(kind)
 }}
}
