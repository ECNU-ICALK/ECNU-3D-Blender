const sans='"PingFang SC","Noto Sans CJK SC",sans-serif',serif='"Songti SC","STSong",serif'
const ease=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x))
const gold='#ffda9f',cream='#fff8ea'
function text(c,w,x,y,size,color=cream,gap=2,font=sans,weight=500,align='center'){
 c.fillStyle=color;c.textAlign=align;c.font=weight+' '+size+'px '+font;c.letterSpacing=gap+'px';c.fillText(w,x,y)
}
function title(c,u){
 c.save()
 const g=c.createLinearGradient(0,90,0,990);g.addColorStop(0,'#001f21aa');g.addColorStop(.53,'#00171db9');g.addColorStop(1,'#0c1819aa')
 c.fillStyle=g;c.fillRect(0,90,1920,900)
 c.globalAlpha=ease(u*4.9)
 c.shadowBlur=14;c.shadowColor='#02070898'
 text(c,'华 东 师 范 大 学　　/　　毕 业 相 册',960,365,33,gold,5)
 text(c,'丽娃河的两岸',960,558+14*(1-ease(3*u)),149,cream,18,serif,700)
 c.globalAlpha=ease((u-.14)*4.2)
 text(c,'合影里少了一个人',960,695,64,cream,12,serif,600)
 for(let i of [-1,1]){c.fillStyle=gold;c.fillRect(960+369*i,670,167*i*ease(2.4*u),2)}
 c.restore()
}
function credits(c){
 c.fillStyle='#051e23ed';c.fillRect(0,90,1920,900)
 text(c,'丽娃河的两岸',960,321,93,cream,11,serif,700)
 text(c,'合影里少了一个人',960,416,46,gold,10,serif)
 c.fillStyle=gold;c.fillRect(717,482,486,2)
 text(c,'据华东师范大学校史、院系资料与师生回忆创作',960,578,38)
 text(c,'跨时代的“我”与补拍合影为虚构情节，人物、器物及场景为三维演绎',960,657,31)
 text(c,'独立制作　 /　 合成配音　 /　 原创配乐',960,756,28,'#c5d8cf',4)
 text(c,'ECNU-ICALK    ·    ECNU-3D-Blender',960,870,26,gold,4)
}
function finder(c,s,f,t){
 let roll=s.i===16||s.i===29
 c.save();c.globalAlpha=roll?.88:ease((t-3.8)*2)
 if(s.i===29)c.globalAlpha*=ease(t*2)
 c.strokeStyle='#fff7decf';c.lineWidth=4;c.shadowColor='#0007';c.shadowBlur=4
 for(let x of [1,-1])for(let y of [1,-1]){
  c.beginPath();c.moveTo(960+711*x,540+331*y);c.lineTo(960+823*x,540+331*y);c.lineTo(960+823*x,540+252*y);c.stroke()
 }
 c.lineWidth=2;c.strokeRect(884,486,152,108)
 c.beginPath();c.moveTo(927,540);c.lineTo(993,540);c.moveTo(960,507);c.lineTo(960,573);c.stroke()
 c.restore()
}
export function finish(c,bg,fg,s,j,u,t,focus,flip=false,delay=0){
 const i=s.i,left=(s.len-1-j)/24
 c.fillStyle='#04090a';c.fillRect(0,0,1920,1080)
 c.save();c.beginPath();c.rect(0,90,1920,900);c.clip()
 const flash=i===16||i===29
 if(bg){
  if(i<36&&i>2)c.filter=i<11?'saturate(.78) contrast(1.07) sepia(.14)':'contrast(1.06) sepia(.06)'
  else c.filter='contrast(1.045) saturate(.98)'
  if([6,32,34,35,38,43,44].includes(i))focus=1
  if(focus>.03)c.filter+=' blur('+(focus*5.7).toFixed(1)+'px)'
  c.drawImage(bg,0,0,1920,1080);c.filter='none'
  if(focus>.03){c.fillStyle='rgba(4,18,21,'+focus*.31+')';c.fillRect(0,90,1920,900)}
 }
 if(fg)c.drawImage(fg,0,90,1920,900)
 const v=c.createRadialGradient(960,535,220,960,535,1170);v.addColorStop(0,'#02090800');v.addColorStop(.64,'#0010130e');v.addColorStop(1,'#0106088f')
 c.fillStyle=v;c.fillRect(0,90,1920,900)
 if(i===2)title(c,u)
 if(i===50)credits(c)
 if(s.tag&&!flip&&i!==3){
  const [date,name,place]=s.tag
  const alpha=ease((t-delay-.035)*3.7)*ease((Math.min(s.len/24-.05,delay+5.6)-t)*3.3)
  const x=95-17*(1-alpha)
  c.save();c.globalAlpha=alpha
  const g=c.createRadialGradient(168,880,14,160,865,826);g.addColorStop(0,'#031719ed');g.addColorStop(.46,'#04141493');g.addColorStop(1,'#07131400')
  c.fillStyle=g;c.fillRect(0,90,1032,900)
  c.shadowBlur=7;c.shadowColor='#001017';c.fillStyle=gold;c.fillRect(x,778,53,3)
  text(c,date,x+70,789,29,gold,3,sans,600,'left')
  text(c,name,x,867,name.length>10?53:64,cream,2,serif,700,'left')
  text(c,place,x,920,29,'#edf4e8',1,sans,500,'left');c.restore()
 }
 if(flash||i===46)finder(c,s,j,t)
 if(flash||i===48){
  const d=flash?(j-s.len+8)/24:t-.64
  if(d>-.04&&d<.3){c.save();c.globalAlpha=ease(1-Math.max(0,d)/.3);c.fillStyle='#fffce9';c.fillRect(0,90,1920,900);c.restore()}
 }
 c.restore()
 if(![2,50].includes(i)){
  const label=i===41||i===42?'科研场景示意':i===38?'校区方位示意':i===32?'搬迁行程示意':i>=45?'剧情演绎　/　虚构群像':i<=1?'第一人称校史短片':i<36?'校史演绎　/　虚构群像':'华东师范大学　/　2026'
  const part=i<3?'毕业那天　/　两张老照片':i<14?'相册里的校园　/　1930 — 1952':i<17?'第一张合影　/　1955':i<27?'两次快门之间':i<30?'第二张合影　/　1990':i<36?'走出校门　/　1994 — 2017':i<45?'回到今天　/　2026':'第三张合影　/　我们班'
  text(c,part,96,56,26,'#e6cc9f',2.1,sans,500,'left')
  text(c,label,1820,56,23,'#adc1ba',3,sans,400,'right')
 }
 const line=s.subs.find(([a,b])=>s.start+j>=a&&s.start+j<b)
 if(line)text(c,line[2].replace(/[，。]$/,''),960,1048,41,cream,1.6)
 const fi=[0,2,3,7,11,14,17,19,21,25,30,33,36,45,50].includes(i)?ease(t/(i===0?.61:.29)):1
 const fo=[1,2,6,10,13,18,20,24,29,32,35,44,49,50].includes(i)?ease(left/(i===50?.93:i===49?.63:.26)):1
 c.save();c.globalAlpha=1-fi*fo;c.fillStyle='#04090a';c.fillRect(0,0,1920,1080);c.restore()
}
