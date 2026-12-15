// Film graphics use 1920×1080 design units. Landmarks are projected from ENU.
;(()=>{
const canvas=document.createElement('canvas'),past=document.createElement('canvas')
const {world,engine}=river
for(const c of [canvas,past]){c.width=world.width;c.height=world.height}
const g=canvas.getContext('2d',{alpha:false}),h=past.getContext('2d',{alpha:false}),w=canvas.width,H=canvas.height
const serif='"Songti SC","STSong","Noto Serif CJK SC","SimSun",serif',sans='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
const cream='#fff8e7',gold='#f4c484',teal='#b3eee0'
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},ramp=(a,b,x)=>ease((x-a)/(b-a))
const windowed=(a,b,x,d=.38)=>ramp(a,a+d,x)*(1-ramp(b-d,b,x))
function type(s,x,y,font,c=cream,gap=1,align='left',stroke=0){
 g.fillStyle=c;g.textAlign=align;g.font=font;g.letterSpacing=gap+'px'
 if(stroke){g.strokeStyle='#0c171e96';g.lineWidth=stroke;g.lineJoin='round';g.strokeText(s,x,y)}
 g.fillText(s,x,y)
}
function line(x,y,X,Y,c=gold,width=2){
 g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=width;g.strokeStyle=c;g.stroke()
}
const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()}
const veil=(top,bottom,c,d)=>{const v=g.createLinearGradient(0,top,0,bottom);v.addColorStop(0,c);v.addColorStop(1,d);g.fillStyle=v;g.fillRect(0,Math.min(top,bottom),1920,Math.abs(top-bottom))}
const project=(x,y,z)=>{let a=engine.cam.position.clone().set(x,y,z).project(engine.cam);return [(a.x+1)*960,(1-a.y)*540]}
function wave(x,y,r,q){
 g.save();g.translate(x,y);g.scale(r,r)
 for(let k=0;k<3;k++){
  g.beginPath();g.strokeStyle=k===0?'#f8d69b':k===1?'#f5ebcdcc':'#aee0d999';g.lineWidth=2.4-.4*k;g.lineCap='round'
  for(let n=0;n<=180*q;n++){
   let t=n/180
   g.lineTo(n-90+5*k,7*k+7*Math.sin(t*2*Math.PI+k*.33)-6*Math.sin(t*4*Math.PI+k*.23))
  }g.stroke()
 }g.restore()
}
const titles=[
 [16.06,21,'今天','河东   /   中山北路校门'],
 [21.45,25.96,'1984','四柱校门'],
 [26.95,34.46,'1994','拱形校门落成','校门设计　陈缨'],
 [35.58,40.82,'1995','河东   /   华夏路'],
 [51.46,58.23,'1930','大夏大学迁入中山路','群贤堂与大草坪'],
 [60.06,64.26,'1937','大夏与复旦联合办学'],
 [64.73,69.51,'1946','返沪复校   /   思群堂落成'],
 [70.04,80.72,'1951.10.16','思群堂   /   成立暨开学典礼','首任校长　孟宪承'],
 [81.12,87.91,'1952','校门迎新   /   院系调整'],
 [88.15,93.61,'河东','校园图书馆','图书馆馆长　冷福志'],
 [94.36,99.87,'1989','图书馆逸夫楼落成'],
 [100.22,107.88,'1961','文史楼   /   今天的群贤堂','徐中玉与手抄卡片'],
 [108.1,112.99,'一本教材','导师  曹锡华   /   学生  王建磐'],
 [113.44,117.98,'1982.11','首次博士论文答辩','答辩后的讨论场景为演绎'],
 [120.98,127.65,'1982.10','河西   /   共青操场','许纪霖回忆国庆集体舞'],
 [136.28,144.76,'2015.10','丽娃河   /   泛舟诵读'],
 [145.33,150.93,'2015','丽虹桥   /   自东向西'],
 [162.25,168.22,'1955','数学馆   /   毕业合影'],
 [169.22,178.86,'1972','数学馆三楼   /   仿制 X-2','数学系造机组　刘淦澄'],
 [182.44,187.86,'1974','物理系与校办工厂等','另一支团队　研制 DJS-130'],
 [188.18,194.74,'1974.08','校外回忆   /   北京故宫展览','黄丽萍现场编程　算例为演示'],
 [195.14,199.86,'1979','计算机科学系获批成立'],
 [206.55,211.96,'2023','理科大楼   /   新计算机学院成立'],
 [212.2,215.91,'今天','计算机学院   /   B504 会议室'],
 [216.13,221.86,'三维重建','场景重建仿真平台   /   示意'],
 [222.16,227.83,'双臂协作','机器人数据采集   /   示意'],
 [252.79,259.86,'2026.12','思群堂   /   智能教育新视界论坛','华东师大建校七十五年'],
 [260.18,264.03,'今天','中山北路   /   又一年'],
 [264.61,268.82,'丽虹桥','河东与河西之间']
]
// Label anchors are physical points. The final numbers are screen offsets.
const tags=[
 [9,15.93,[-204,51,47,'理科大楼',-60,70],[-91,169,1,'共青操场',-10,116],[231,121,12,'思群堂',95,65],[45,-11,2,'丽虹桥',80,90]],
 [44,48.71,[287,177,13,'群贤堂',0,72],[279,114,.1,'大草坪',-86,94],[233,121,12,'思群堂',-86,113]],
 [128.4,135.92,[42,-10,2,'丽虹桥',48,109]],
 [156.11,161.96,[-170,-62,14,'地理馆',15,82],[-18,-80,10,'数学馆',-82,79],[-56,22,12,'化学馆',82,80]],
 [200.06,206.28,[-204,51,44,'理科大楼',-105,63]],
 [236.09,240.61,[-57,474,41,'教育发展大楼',-68,50],[97,424,17,'田家炳教育书院',70,84]],
 [240.73,245.59,[-232,-597,10,'设计学院楼',-42,83],[-175,-511,11,'国际汉语教学楼',51,94]],
 [245.79,249.61,[-248,231,14,'学生宿舍',-80,100],[-265,370,8,'河西食堂',83,70]],
 [249.78,252.43,[268,-27,46,'文科大楼',80,59]]
]
function labels(t){
 for(const [a,b,...pins] of tags){
  if(t<a||t>b)continue
  for(let j=0;j<pins.length;j++){
   const [x,y,z,name,dx,dh]=pins[j],p=project(x,y,z)
   let alpha=windowed(a+.16*j,b,t,.37)
   if(p[0]<24||p[0]>1896||p[1]<46||p[1]>980)continue
   g.save()
   g.globalAlpha=alpha
   const ty=Math.max(75,p[1]-dh)-8,tx=Math.max(125,Math.min(1795,p[0]+dx))
   const half=name.length*18+18
   let glow=g.createRadialGradient(tx,ty-14,12,tx,ty-14,half*1.9)
   glow.addColorStop(0,'#081d24bf');glow.addColorStop(.48,'#091e2570');glow.addColorStop(1,'#06191b00')
   g.fillStyle=glow;g.fillRect(tx-half*2,ty-14-half*2,half*4,half*4)
   g.shadowColor='#08131c';g.shadowBlur=6;g.shadowOffsetY=2
   line(...p,p[0],p[1]-dh*.33,'#fff7d6e6',2)
   line(p[0],p[1]-dh*.33,tx,ty+13,'#fff7d6e6',2)
   dot(...p,8,'#13373cc4');dot(...p,5.3,'#f9d799')
   type(name,tx,ty,'600 34px '+sans,cream,3,'center',1.7)
   g.restore()
  }
 }
}
function card(t){
 const v=titles.find(([a,b])=>t>=a&&t<b)
 if(!v)return
 const [a,b,left,label,person]=v
 g.save();g.globalAlpha=windowed(a,b,t)
 const r=g.createRadialGradient(194,134,10,194,134,527)
 r.addColorStop(0,'#03161cba');r.addColorStop(.45,'#00141b7d');r.addColorStop(1,'#07182400')
 g.fillStyle=r;g.fillRect(0,0,760,700)
 g.translate(96,88+10*(1-ramp(a,a+.59,t)))
 g.shadowBlur=8;g.shadowOffsetY=2;g.shadowColor='#021012c4'
 const year=/^\d/.test(left)
 type(left,0,48,year?'normal 68px Georgia,serif':'600 52px '+serif,cream,year?1.2:6)
 const u=ramp(a,a+.65,t)
 line(3,71,3+u*70,71,gold,3)
 type(label,1,121,'500 32px '+sans,cream,2.2)
 if(person){g.globalAlpha*=ramp(a+.36,a+.97,t);type(person,1,174,'600 30px '+sans,'#ffe1ac',2)}
 g.restore()
}
function caption(t){
 let v=words.find(([a,b])=>t>=a&&t<b)
 if(!v)return
 const [a,b,s]=v
 g.save();g.globalAlpha=windowed(a,b,t,.067)
 veil(1080,790,'#031018b8','#030d1300')
 g.shadowColor='#000d';g.shadowBlur=8;g.shadowOffsetY=3
 type(s,960,979,'500 47px '+sans,'#fffdf5',2,'center',3.3)
 g.restore()
}
function headline(t,kind){
 const end=kind==='end',poster=kind==='poster'
 const opacity=poster?1:end?ramp(269,270,t):windowed(4.7,9.06,t,.72)
 if(!opacity)return
 g.save();g.globalAlpha=opacity
 g.fillStyle=end?'rgba(4,24,31,'+(.71+.29*ramp(273.8,275.9,t))+')':poster?'#03192065':'#04172177'
 g.fillRect(0,0,1920,1080)
 veil(0,570,'#0218256b','#00191c00')
 g.translate(960,(poster?419:end?472:443)+13*(1-opacity))
 g.shadowColor='#021318bd';g.shadowBlur=14;g.shadowOffsetY=4
 wave(0,-161,poster?1.37:1.05,opacity)
 type('华东师范大学   ·   中北校区',3,-66,'500 '+(poster?39:33)+'px '+sans,'#fbe6c4',7,'center')
 type('丽娃河的两岸',11,102,'700 '+(poster?155:132)+'px '+serif,cream,poster?21:16,'center')
 if(end){
  g.globalAlpha*=ramp(270.07,270.81,t)
  type('从大夏到今天，沿河读一座校园',2,226,'600 40px '+serif,'#f6ddaf',5,'center')
  type('校史三维演绎    ·    虚构群像    ·    合成旁白',2,389,'400 29px '+sans,'#f6f0e4',3,'center')
  type('ECNU-ICALK   /   ECNU-3D-Blender      ·      地图 © OpenStreetMap contributors',0,461,'400 24px '+sans,'#c2cfd0',1,'center')
 }else if(poster)type('1930      —      2026',0,234,'38px Georgia,serif',gold,7,'center')
 g.restore()
}
// Reverse the view into a drawing made from the ground plan, then lift the buildings back out.
function build(t){
 if(t<228||t>=234.3)return
 const u=ramp(228.62,233.52,t),bound=1.5*u-.23
 g.save()
 let f=g.createLinearGradient(1920*(bound-.21),0,1920*(bound+.23),0)
 f.addColorStop(0,'#02172100');f.addColorStop(1,'#072430fc');g.fillStyle=f;g.fillRect(0,0,1920,1080)
 const draw=(poly,z,c,sz,closed=false)=>{
  g.beginPath()
  for(let [x,y]of poly){
   const p=project(x,y,z)
   if(p[0]<-6000||p[0]>7600||p[1]<-2700||p[1]>3600)return
   g.lineTo(...p)
  }
  if(closed)g.closePath()
  g.lineWidth=sz;g.strokeStyle=c;g.stroke()
 }
 const own=g.createLinearGradient(1920*(bound-.28),0,1920*bound,0)
 own.addColorStop(0,'#bbdcd800');own.addColorStop(1,'#b0eae0c9')
 const rd=g.createLinearGradient(1920*(bound-.28),0,1920*bound,0)
 rd.addColorStop(0,'#e3bd7b00');rd.addColorStop(1,'#e3bd7b78')
 g.globalAlpha=1-ramp(232.5,233.78,t)
 for(const b of campus.buildings)if(b?.length)draw(b,0,own,1.65,true)
 for(const b of campus.water)draw(b,-1.55,own,3,true)
 for(const b of campus.roads)draw(b,0,rd,1.3)
 for(const b of campus.buildings)if(b?.length){
  const p=project(...b[0],0)
  if(Math.abs(p[0]/1920-bound)<.1)dot(...p,3.2,gold)
 }
 g.restore()
}
window.movie=(t,mode)=>{
 const poster=mode==='poster',t0=t+.25/24
 const sw=[[25.39,27.41,1984,1995],[50.12,52.03,2026,1930]].find(([a,b])=>a<=t&&t<=b)
 g.setTransform(w/1920,0,0,H/1080,0,0)
 if(sw){
  const [a,b,e1,e2]=sw,x=ramp(a,b,t)*1920
  sceneAt(t0,e1);g.drawImage(world,0,0,1920,1080)
  sceneAt(t0,e2)
  g.save();g.beginPath();g.rect(0,0,x,1080);g.clip();g.drawImage(world,0,0,1920,1080);g.restore()
  line(x,0,x,1080,'#fff0c1',3)
 }else{
  const blur=mode==='film'&&!cutList.some(x=>x>t&&x<t+1/24)&&!(t>=63.9&&t<81||t>=93.67&&t<100||t>=151.90&&t<156)
  if(blur){
    const fn=engine.draw
    engine.draw=(p,...args)=>fn({...p,save:true},...args)
    sceneAt(t+.125/24)
    engine.draw=(p,...args)=>fn({...p,dissolve:.5},...args)
    sceneAt(t+.375/24)
    engine.draw=fn
  }else sceneAt(t0)
  g.drawImage(world,0,0,1920,1080)
 }
 veil(0,310,'#0329392b','#04162200')
 veil(1080,810,'#03192436','#030b1100')
 if(poster)headline(t,'poster')
 else{
  build(t)
  labels(t);card(t)
  if(t>=4.62&&t<9.25)headline(t,'opening')
  if(t>=269)headline(t,'end')
  if(t>=168.4&&t<=169){g.save();g.globalAlpha=.64*Math.exp((168.4-t)*10);g.fillStyle='#fff5da';g.fillRect(0,0,1920,1080);g.restore()}
  caption(t)
 }
 return canvas
}
})()
