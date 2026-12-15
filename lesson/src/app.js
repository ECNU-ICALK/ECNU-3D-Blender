import {foyer} from './river/foyer.js'
import {theatre} from './river/show.js'
let film,watching=false,reenact=null
import {renderer,unpack}from './renderer.js'
import {surface,floorAt}from './land.js'
import {spans,spots,years,nearest} from './times.js'
import {gateInfo} from './gate.js'
const $=s=>document.getElementById(s), data=JSON.parse($('store').textContent);$('store').remove()
const world=$('view'), player={year:1995,x:429.5,y:91.4,z:1.685,yaw:-1.859,pitch:.13,fov:54},keys=new Set()
let sim,engine,dirty=true,oldFrame=0,updating=true,epoch=0,flight=0,stick=[0,0],hand=null,moveStop=null,saved=null,active='',light=0,slider=null,comparison=null,compareStamp='',timer=null;
const {min,max,abs,cos,sin,hypot,atan2}=Math,clamp=(x,a,b)=>max(a,min(b,x)),dataAt=y=>spans[years.indexOf(y)]
function tip(t,ms=2300){$('hint').textContent=t;$('hint').style.opacity=1;clearTimeout(moveStop);moveStop=setTimeout(()=>$('hint').style.opacity=0,ms)}
function mark(){dirty=true;compareStamp=''}
function setEra(y,carry=true){
 if(reenact){engine.tableau(null);reenact=null}
 if(player.year!==Number(y))$('hint').style.opacity=0
 player.year=nearest(Number(y));player.pick=0;
 if(player.year<1951&&carry&&!flight&&player.x>360&&innerWidth<990)tip('大夏校门在南边，点“对准门洞”转到入口。')
 if(sim&&carry&&!flight&&!sim.open(player.x,player.y,player.year)){
  flight=32;tip('这里在所选年代无法落脚，已从原地升空。按 F 就近落地。',3700)
 }
 let i=years.indexOf(player.year),[yr,title,txt,u]=spans[i]
 $('year').textContent=yr;$('uni').textContent=u;$('headline').textContent=title;$('summary').textContent=txt
 $('range').value=i;$('range').setAttribute('aria-valuetext',yr+' 年');$('slider').style.setProperty('--pos',i*100/(years.length-1)+'%')
 for(const b of $('years').children)b.classList.toggle('on',b.textContent==yr)
 $('today').textContent='人物与往事  ›'
 $('current').textContent=yr+' 年';$('bird').textContent=flight?'落地':'升空'

 mark();where()
}
const appears={towers:2005,computer:1984,edu:2026,math:1956,west:1956,geo:1956,physics:1965,hall:1946,arts:1995,books:1995,bridge:1946,office:1946,river:1956}
let storyNearby=null
function where(){
 let k='gate',d=Infinity
 for(const [name,[,x,y,,,p,z]] of Object.entries(spots)){
  if(z&&!flight||player.year<(appears[name]||1930))continue
  const r=hypot(player.x-x,player.y-y)
  if(r<d){k=name;d=r}
 }
 const nearby=events.filter(a=>target(a)===player.year)
 const best=reenact?events[player.year===1951?9:11]:nearby.find(a=>a.loc===k&&d<85)
 storyNearby=best||nearby.reduce((a,b)=>!a||abs(b.year-player.year)<abs(a.year-player.year)?b:a,null)
 const label=storyNearby?(best?'此处':'本期')+' · '+storyNearby.who.split('、')[0]+'  ›':'人物与往事  ›'
 if($('today').textContent!==label){$('today').textContent=label;$('today').title=storyNearby?.title||'打开人物与大事'}
 $('pin').textContent=flight>100?'鸟瞰视角':(d>140?'校内漫步':spots[k][0])+'  ›'
}
function goto(k,y=player.year,keep=false){
 $('hint').style.opacity=0;const a=typeof k==='string'?spots[k]:k
 if(!a)return
 let [,x,b,X,B,p,z=0,f=54]=a
 flight=z||0
 if(!flight)[x,b]=sim.safe(x,b,y)
 Object.assign(player,{x,y:b,z:flight||floorAt(x,b,y)+1.62,pitch:p,yaw:atan2(X-x,B-b),fov:f})
 setEra(y,false);if(!keep)close();keys.clear()
}
function entry(){
 const y=player.year,{x,y:b}=gateInfo(y),d=y<1994?15.8:23;
 stop();if(comparison)compare(false);goto(['校门入口',x+cos(.286)*d,b+sin(.286)*d,x,b,y<1994?.094:.21,0,y<1994?48:56])
 tip('已对准 '+y+' 年校门，按住 W 或向前推摇杆进校。')
}
function compare(en=true,yr=player.year===2026?1956:2026){
 comparison=en?yr:null
 document.body.classList.toggle('split',en);$('compare').classList.toggle('active',en)
 $('compare').textContent=en?'退出对照':'今昔对照'
 if(en){$('divider').firstChild.setAttribute('aria-valuenow',parseFloat(document.body.style.getPropertyValue('--cut'))||50);$('fixed').value=yr;$('current').textContent=player.year+' 年';tip('左上角选左侧年份，底部选右侧年份。拖动中线对照。')}
 mark()
}
function fly(){if(flight){flight=0;[player.x,player.y]=sim.safe(clamp(player.x,-308,451),clamp(player.y,-542,480),player.year);player.pitch=.05}
 else{flight=48;player.pitch=-.46}
 $('bird').textContent=flight?'落地':'升空';mark();where()}
function step(dx,dy){
 let p=player,d=hypot(dx,dy);if(!d)return
 let n=Math.ceil(d/.069)
 if(flight){p.x=clamp(p.x+dx,-840,934);p.y=clamp(p.y+dy,-918,880);return}
 function mv(a,b){
  let x=p.x+a,y=p.y+b
  if(reenact?.people.some(([a,b])=>hypot(a-x,b-y)<.3))return false
  if(!sim.open(x,y,p.year)||abs(floorAt(p.x,p.y,p.year)-floorAt(x,y,p.year))>.229)return false
  p.x=x;p.y=y;return true
 }
 for(let i=0;i<n;i++)if(!mv(dx/n,dy/n)){mv(dx/n,0);mv(0,dy/n)}
}
function move(dt){
 const a=k=>Number(keys.has(k)),sx=a('d')-a('a')+stick[0],sy=a('w')-a('s')+a('arrowup')-a('arrowdown')-stick[1],s=player.yaw
 let speed=(flight?max(10,flight*.4):3.1)*(keys.has('shift')?3.5:1)*dt/max(1,hypot(sx,sy))
 if(sx||sy){step(speed*(cos(s)*sx+sin(s)*sy),speed*(-sin(s)*sx+cos(s)*sy));dirty=true;where()}
 if(flight&&(a('e')||a('q'))){flight=clamp(flight+(a('e')-a('q'))*speed,3,1100);dirty=true}
 player.z=flight||floorAt(player.x,player.y,player.year)+1.62
}
let tick0=0,simTime=0
function tick(t){
 if(watching){tick0=t;requestAnimationFrame(tick);return}
 let dt=min(.09,(t-tick0)*.001);tick0=t
 if(!active&&!$('box').open)move(dt)
 if(updating)simTime+=dt;
 if(dirty||updating&&!document.hidden&&t-oldFrame>(engine.low?118:43)){
  engine.time(simTime)
  if(comparison){
   const stamp=[player.x,player.y,player.z,player.yaw,player.pitch,player.fov,comparison].join('_')
   if(stamp!==compareStamp){
    engine.draw({...player,year:comparison,pick:0});let a=$('then');if(a.width!==world.width||a.height!==world.height){a.width=world.width;a.height=world.height}
    a.getContext('2d').drawImage(world,0,0);compareStamp=stamp
   }
  }
  engine.draw({...player,venue:film.atCampus(player)});dirty=false;oldFrame=t
 }
 requestAnimationFrame(tick)
}
function stop(){clearInterval(timer);timer=null;$('play').textContent='▶'}
function play(){if(timer)return stop();if(player.year===2026)setEra(1930)
 $('play').textContent='Ⅱ';timer=setInterval(()=>{if(player.year===2026){stop();return}setEra(years[1+years.indexOf(player.year)])},4700)}
function close(){active='';$('pane').hidden=true}
function wire(){
 $('range').max=years.length-1
 const handle=$('divider').firstChild
 handle.setAttribute('role','slider')
 handle.setAttribute('aria-label','对照分界线')
 handle.setAttribute('aria-valuemin','2');handle.setAttribute('aria-valuemax','98')
 handle.setAttribute('aria-valuenow','50')
 const moveDivider=p=>{
  const value=clamp(Math.round(p),2,98)
  document.body.style.setProperty('--cut',value+'%')
  handle.setAttribute('aria-valuenow',value)
 }
 handle.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  e.preventDefault();e.stopPropagation()
  const current=parseFloat(document.body.style.getPropertyValue('--cut'))||50
  moveDivider(e.key==='Home'?2:e.key==='End'?98:current+(e.key==='ArrowRight'?3:-3))
 }
 for(let y of years){let b=document.createElement('button');b.textContent=y;b.style.left=(years.indexOf(y)*100/(years.length-1))+'%';b.onclick=()=>{stop();setEra(y)};$('years').append(b)}
 $('range').oninput=e=>{stop();setEra(years[+e.target.value])}
 for(const y of years)$('fixed').add(new Option(y+' 年',y))
 $('fixed').onchange=e=>{comparison=+e.target.value;mark();e.target.blur()}
 $('enter').onclick=entry;
 $('play').onclick=play;$('bird').onclick=fly;$('home').onclick=()=>{stop();goto('gate')};$('compare').onclick=()=>compare(!comparison)
 $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{tip('按 H 切换沉浸模式')}}
 $('divider').firstChild.onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId)}
 $('divider').firstChild.onpointermove=e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))moveDivider(e.clientX/innerWidth*100)}
 world.onpointerdown=e=>{if(active){close();return}world.setPointerCapture(e.pointerId);hand=[e.clientX,e.clientY]}
 world.onpointermove=e=>{if(!hand||!world.hasPointerCapture(e.pointerId))return
  player.yaw-=(e.clientX-hand[0])*player.fov*.000059;player.pitch=clamp(player.pitch+(e.clientY-hand[1])*player.fov*.000056,-1.53,1.28);hand=[e.clientX,e.clientY];dirty=true}
 world.onlostpointercapture=()=>hand=null
 world.onwheel=e=>{e.preventDefault();if(flight)flight=clamp(flight*Math.exp(e.deltaY*.0018),3,1100);else player.fov=clamp(player.fov+e.deltaY*.035,23,88);dirty=true}
 const joy=$('stick')
 function use(e){if(!joy.hasPointerCapture(e.pointerId))return;const r=joy.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/32,y=(e.clientY-r.top-r.height/2)/32,f=max(1,hypot(x,y));stick=[x/f,y/f];joy.firstChild.style.transform='translate('+x/f*28+'px,'+y/f*28+'px)'}
 joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);use(e)};joy.onpointermove=use;joy.onlostpointercapture=()=>{stick=[0,0];joy.firstChild.style.transform=''}
 window.addEventListener('resize',()=>{engine.size();mark()})
 window.onkeydown=e=>{const k=e.key.toLowerCase()
 if(watching){film.key(e);return}
 if(k==='escape'){if($('box').open)return;if(active)close();else if(comparison)compare(false);else document.body.classList.remove('clean');return}
 if(e.target.tagName==='SELECT'&&k.startsWith('arrow'))return
 if(active||$('box').open||e.ctrlKey||e.metaKey||e.altKey)return;
 if(['w','a','s','d','shift','q','e','arrowup','arrowdown'].includes(k)){e.preventDefault();keys.add(k);return}
 if(k==='arrowleft'||k==='arrowright'){if(e.target.id==='fixed'||e.target.closest?.('#divider'))return;e.preventDefault();stop();setEra(years[clamp(years.indexOf(player.year)+(k==='arrowleft'?-1:1),0,years.length-1)]);return}
 if(e.repeat)return
 if(k==='v')$('showFilm').click()
 if(k==='g')entry()
 if(k==='c')compare(!comparison)
 if(k==='f')fly()
 if(k==='h')document.body.classList.toggle('clean')
 if(k==='m')panel('places')
 if(k==='r')$('home').click()
 if(k===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();play()}
 }
 window.onkeyup=e=>keys.delete(e.key.toLowerCase());window.onblur=()=>{keys.clear();stick=[0,0];hand=null}
 document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>panel(b.dataset.open))
 $('close').onclick=close;$('pin').onclick=()=>panel('places');$('today').onclick=()=>{stop();storyNearby?feature(storyNearby,true):panel('stories')}
 $('showFilm').onclick=()=>film.resume()
 $('box').querySelector('.x').onclick=()=>$('box').close()
}
import { download } from './download.js'
const query=new URLSearchParams(location.search)
// download() releases the remote manifest when loading finishes.
const videoHref=data.online||data.download?'watch-bell.html':'ECNU-Bell.mp4'
const videoLink=document.createElement('a')
videoLink.id='bellLoadVideo';videoLink.href=videoHref;videoLink.textContent='直接看视频'
$('loading').append(videoLink)
function interrupted(message){
 $('phase').textContent=message
 $('loading').querySelector('i')?.remove()
}
// Older deep links retain their own controls and scene loops. The director
// cut owns the page by default, including URLs with tracking parameters.
const opening=!['studio','spot','year','campus','lesson','alumni','lens','time','tour','cut','test','chapter'].some(k=>query.has(k))
if(opening){
 document.title='这一程，我带你 · 华东师范大学中北校区'
 document.body.classList.add('opening')
 $('loading').querySelector('b').textContent='这一程，我带你'
 $('loading').querySelector('small').textContent='华东师范大学 · 中北校区'
}
async function start(){
 if(data.download){
  try{await download(data,$('phase'),opening)}
  catch(e){
   console.error(e)
   interrupted('校园档案未能载入。请刷新页面，或直接观看影片。')
   return
  }
 }
 sim=surface(new Uint8Array(await unpack(data.blocks)));delete data.blocks
 engine=await renderer(world,data,sim.plant,t=>$('phase').textContent=t)
 if(opening){
  foyer({world,engine,data,videoHref})
  $('loading').style.opacity='0';$('loading').style.pointerEvents='none'
  setTimeout(()=>$('loading')?.remove(),480)
  return
 }
 wire()
 film=theatre({root:$('film'),events,engine,esc,world,data,music:data.music,
   begin(){watching=true;keys.clear();stick=[0,0];stop();close();if(dlg.open)dlg.close();$('hint').style.opacity=0;if(comparison)compare(false)},
   leave(p,thenYear){
    watching=false;mark();engine.size()
    if(reenact){engine.tableau(null);reenact=null}
    setEra(p.year,false);Object.assign(player,p);delete player.venue;delete player.focus
    flight=p.z>3.8||!sim.open(p.x,p.y,p.year)?p.z:0
    $('bird').textContent=flight?'落地':'升空';where()
    if(thenYear)compare(true,thenYear)
    else tip('随意走走。点「接着听」返回刚才的镜头。',3200)
   }
 })
 const overview=!query.has('spot')&&!query.has('year')
 goto(Object.hasOwn(spots,query.get('spot'))?query.get('spot'):overview?'air':'gate',nearest(+query.get('year')||(overview?1956:1995)))
 await film.prepare($('phase'))
 if(!overview&&query.has('versus')&&years.includes(+query.get('versus')))compare(true,+query.get('versus'))
 if(!overview){
  if(query.get('spot')==='gate'&&player.year===1930&&!comparison)entry()
  if(query.get('spot')==='gate'&&(comparison===1930||comparison&&player.year===1930)){
   // Both views keep the older, southerly gate in frame.
   player.yaw=-2.14;player.fov=innerWidth<innerHeight?60:46
   if(player.year===1930){
    document.body.style.setProperty('--cut','15%')
    $('divider').firstChild.setAttribute('aria-valuenow','15')
   }
  }
  document.body.classList.add('bellWalk')
  const home=document.createElement('a')
  const resume=Number(query.get('resume'))
  const fromRiver=query.get('return')==='river'
  home.className='bellReturn'
  home.href=fromRiver?(data.online?'watch-river.html':'https://ecnu-icalk.github.io/ECNU-3D-Blender/lesson/watch-river.html')+'?t='+(resume>0&&resume<276?resume:0):'?bell'+(resume>0&&resume<96?'&resume='+resume:'')
  home.textContent=fromRiver?'返回《丽娃河的两岸》':'返回影片'
  $('tools').prepend(home)
 }
 if(overview&&query.has('campus')){compare(true);tip('拖动中线看今昔，点「对准门洞」进校。',3800)}
 engine.draw(player);$('loading').style.opacity='0';setTimeout(()=>$('loading').remove(),480)
 if(overview&&!query.has('campus'))film.show(-1)
 if(query.has('test'))window.test={film,player,sim,goto,setEra,compare,engine,step,fly,panel,stop,mark}
 requestAnimationFrame(tick)
}
import newSite from './new.json'
const {records,events,photos}=data.references
const doc=$('content'),area=$('exhibit'),dlg=$('box')
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function btn(id,label,fn,parent=doc,cls=''){
 const el=document.createElement('button');el.textContent=label;el.className=cls;el.onclick=fn;if(id)el.id=id;parent.append(el);return el
}
function link(a,t='原始出处 ↗'){return '<a target="_blank" rel="noopener noreferrer" href="'+esc(a)+'">'+t+'</a>'}
function target(a){
 if(a.era)return a.era;let y=nearest(a.year);
 if(a.year===1934&&a.site==='office')y=1946
 if(a.title.includes('新门')&&a.year===1994)y=1995
 if(a.year===2020&&a.site==='gate')y=2015
 if(a.year===1947||a.year===1952)y=1951
 if(a.year===1937)y=1930
 if(a.year===2010)y=2015
 return y
}
function visit(k,y){dlg.close();close();if(comparison)compare(false);goto(k,y)}
function feature(a,story){
 stop();keys.clear()
 const year=target(a),k=a.loc||a.site;
 area.innerHTML='<h3>'+esc(a.title)+'</h3><p class="meta">'+(story?a.year+' · '+esc(a.who)+'　'+esc(a.where):a.year+' · 关联视角　/　'+esc(spots[k][0]))+'</p><p>'+esc(a.text)+'</p>'+(a.caption?'<p class="small">'+esc(a.caption)+'</p>':'')+link(a.url)+(a.photoUrl&&a.photoUrl!==a.url?'　'+link(a.photoUrl,'影像出处 ↗'):'')+'<p class="small">关联 '+year+' 年模型 · '+(year===a.year?'按地标近似取景':'事件或影像年代与模型档位可能不同')+'，人物造型与场景细节为美术推定。</p>'
 const ri=story?film.entryFor(a):-1
 if(ri>=0)btn('walkin','沿镜头进入这段校史',()=>film.show(ri),area,'cta')
 btn('visit','走进 '+year+' 年 · '+spots[k][0],()=>{
  visit(k,year)
  if(k==='gate'&&year<2021){
   let {x,y}=gateInfo(year);player.x=x+cos(.286)*(year<1994?17:25);player.y=y+sin(.286)*(year<1994?17:25);
   [player.x,player.y]=sim.safe(player.x,player.y,year)
   player.yaw=atan2(x-player.x,y-player.y);player.pitch=year<1994?.074:.17;player.fov=year<1994?43:51
  }
  if(story){tip(a.year+' · '+a.who+'　/　'+a.title,3900);storyNearby=a;$('today').textContent='刚读 · '+a.who.split('、')[0]+'  ›';$('today').title=a.title}
 },area,'cta')
 if(story){
  const related=events.filter(r=>r!==a&&(r.loc===k||a.who.split('、').some(n=>r.who.split('、').includes(n))))
  if(related.length){
   const more=document.createElement('section')
   more.innerHTML='<h4>沿着同一地点或人物继续读</h4>'
   for(const r of related)btn('',r.year+' · '+r.title+'  ›',()=>feature(r,true),more,'next')
   area.append(more)
  }
  const i=events.indexOf(a)
  btn('advance',i===events.length-1?'从 1924 年重新读 ↺':'下一件事　'+events[(i+1)%events.length].year+'  →',()=>feature(events[(i+1)%events.length],true),area,'next')
 }
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0
}
function catalog(k){
 const story=k==='stories',source=k==='sources',rows=story?events:source?records:photos
 const copy=story?'选取一个人物或一件事，回到相关地点。卡片保留史实年份，三维模型取附近档位。':source?'档案与报道可点击核查。模型以现状轮廓为基底，年代按文献或推定分层。早期道路、树木、色彩、部分建筑和未记录的空间为示意。': '这里列出影像、出处和关联机位，点击条目可查看原文。'
 doc.innerHTML='<p>'+copy+'</p><div class="filters"><input id="filter" type="search" placeholder="搜人物、地点、年份" aria-label="搜索"><select id="which" aria-label="年代筛选"><option value="">全部时期</option>'+years.map(y=>'<option value="'+y+'">'+y+' 附近</option>').join('')+'</select></div><p class="small" id="total"></p><section id="list"></section>'
 const root=$('list'),filter=$('filter'),which=$('which')
 const list=()=>{
  const term=filter.value.trim().toLowerCase(),res=rows.filter(a=>(!which.value||target(a)===+which.value)&&[a.title,a.year,a.who,a.note,a.text,a.where,a.site&&spots[a.site]?.[0]].join(' ').toLowerCase().includes(term))
  if(!which.value&&!term)res.sort((a,b)=>Math.abs(target(a)-player.year)-Math.abs(target(b)-player.year)||Math.abs(a.year-player.year)-Math.abs(b.year-player.year))
  $('total').textContent=res.length+' 条'+(!which.value&&!term?' · 优先显示 '+player.year+' 年附近的资料':'')
  root.replaceChildren()
  for(const a of res){
   const e=document.createElement(source?'section':'button');e.className='item'
   e.innerHTML='<small>'+a.year+(story?'　'+esc(a.who):'')+'</small><b>'+esc(a.title)+'</b>'+(story?'<p>'+esc(a.text)+'</p><small>'+esc(a.where)+' · 详情与定位 ↗</small>':source?'<p>'+esc(a.note)+'</p>'+link(a.url):'<small>进入 '+target(a)+' 年模型　›</small>')
   if(story&&film.entryFor(a)>=0)e.querySelector('small').textContent+='　｜　影片段落'
   if(!source)e.onclick=()=>feature(a,story)
   root.append(e)
  }
 }
 filter.oninput=which.onchange=list;list()
}
function mapPage(){
 const y=player.year
 doc.innerHTML='<p>点击地图落脚。金色圆点可读本期故事，红点表示镜头。河道按现状示意。</p><canvas id="map" width="810" height="1110"></canvas><div id="nowList"></div><h3>固定对照机位</h3><div class="tags" id="spots"></div><input type="search" placeholder="搜索楼宇或院系" id="search" aria-label="搜索楼宇"><div id="buildings"></div>'
 let map=$('map'),c=map.getContext('2d')
 const X=x=>x+350,Y=y=>514-y
 function path(pts,fill,stroke){
  c.beginPath();pts.forEach(([x,y])=>c.lineTo(X(x),Y(y)));if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.stroke()}
 }
 c.fillStyle='#e1e7d8';c.fillRect(0,0,map.width,map.height)
 for(let a of data.water)path(a,'#8fbfc5')
 const available=data.atlas.filter(r=>data.eras[r.key]?.includes(y) || (!data.eras[r.key]&&r.age<=y))
 for(let a of available)if(a.poly?.length)path(a.poly,a.known?'#96624e':'#b7ad95','#948770')
 if(y>=2026)path(newSite.footprint,'#96624e','#948770')
 const g=gateInfo(y);c.lineWidth=5;path([[g.x,g.y],[229,41],[195,31],[18,-16],[-145,-59]],null,'#fff8de')
 c.font='bold 22px sans-serif';c.lineWidth=5;c.textAlign='center'
 for(const [a,x,b]of [['北 ↑',-307,455],['校门',390,y<1951?88:111],['群贤堂',294,198],['丽娃河',-23,116],['理科三馆',-173,-81],['理科大楼',-207,72],['教育发展大楼',-35,451],[y<1951?'主路':'华夏路',241,13],['南 ↓',-5,-542]]){
  if((a==='理科三馆'&&y<1954)||(a==='理科大楼'&&y<2004)||(a==='教育发展大楼'&&y<2026))continue
  c.strokeStyle='#f7f5e5';c.strokeText(a,X(x),Y(b));c.fillStyle='#233938';c.fillText(a,X(x),Y(b))
 }
 c.fillStyle='#a93428';c.beginPath();c.arc(X(player.x),Y(player.y),9,0,Math.PI*2);c.fill()
 const hits=[]
 const localEvents=events.filter(e=>target(e)===y)
 for(const a of localEvents){
   const [name,x0,y0,x1,y1]=spots[a.loc]
   if(!['banks','air'].includes(a.loc)){
    const x=a.loc==='gate'?g.x:x1,b=a.loc==='gate'?g.y:y1
    const old=hits.find(pt=>hypot(x-pt.x,b-pt.b)<26)
    if(old)old.events.push(a)
    else hits.push({x,b,events:[a]})
   }
   btn('',a.year+' · '+a.who.split('、')[0]+'　'+a.title+' ›',()=>feature(a,true),$('nowList'),'next')
 }
 for(const pt of hits){
  c.beginPath();c.arc(X(pt.x),Y(pt.b),12,0,Math.PI*2);c.fillStyle='#e4b160';c.fill();c.lineWidth=4;c.strokeStyle='#693e28';c.stroke()
 }
 map.onclick=e=>{const r=map.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*map.width-350,b=514-(e.clientY-r.top)/r.height*map.height;
 const pt=hits.find(p=>hypot(x-p.x,b-p.b)<30)
 if(pt){feature(pt.events[0],true);return}
 goto(['',x,b,x+sin(player.yaw),b+cos(player.yaw),.05])}
 for(const [k,[name]] of Object.entries(spots))btn('',name,()=>goto(k),$('spots'))
 const buildings=()=>{const q=$('search').value.trim(),root=$('buildings');root.replaceChildren()
 let results=available.filter(a=>!a.name.includes('未核')&&!a.name.includes('住宅轮廓')&&!a.name.includes('附属轮廓')&&(a.name+' '+(a.key==='116940017'?'计算机学院 计算机科学与技术学院':'')).includes(q))
 const hasEdu=y===2026&&'教育发展大楼'.includes(q)
 if(hasEdu)btn('','教育发展大楼　·　设计图参照',()=>goto('edu'),root,'item')
 if(!results.length&&!hasEdu)root.textContent='这个年代没有匹配楼宇，可试试其他年代。'
 for(const a of results)btn('',a.name+'　·　'+(a.known?'资料参照':'推定'),()=>goto([a.name,...a.walk]),root,'item')
 }
 $('search').oninput=buildings;buildings()
}
function panel(k){
 active=k;stop();keys.clear();$('pane').hidden=false
 $('title').textContent=({places:'校园地图 · '+player.year,album:'时光相册',stories:'人物与大事',guide:'问导览',sources:'资料与依据',help:'漫步指南'})[k]
 doc.replaceChildren();doc.scrollTop=0
 if(k==='places')mapPage()
 else if(k==='guide')guide()
 else if(k==='help'){
  doc.innerHTML='<h3>换一个年代</h3><p>拖动底部时间轴，或用键盘左右键。播放键自动轮换 12 个有资料依据的年代。按 C 对照，左上角选择左侧年代，拖动时间轴切换右侧年代。拖动中线看变化。</p><h3>自由移动</h3><p>拖动画面转头，WASD 行走，Shift 加速，滚轮调视角。右下角可点开此处或本期的人物故事。F 原地升空，Q 降低、E 升高。手机左下方摇杆移动，在画面上滑动转头。V 接回有声漫游，M 打开地图，R 回固定校门机位，G 对准当年入口。H 隐藏界面。按 Esc 退出对照或关闭面板。</p><p>如果切换后脚下出现楼房或河水，镜头会原地升空，按 F 到最近的可站立位置。早期桥未建时可升空过河。导览仅用于了解模型，不作实地导航。</p><h3>设置与资料</h3><div class="tags" id="options"></div><p class="small">地图 © '+link('https://www.openstreetmap.org/copyright','OpenStreetMap contributors')+'，ODbL。ECNU-ICALK 原创代码 MIT，模型与原创渲染 CC BY 4.0。校史、照片与标识等权利归各自原权利人。<br>现有基底保留了部分现代岸线与立面，树木、早期道路与人车均为模拟。2026 年教育发展大楼的立面按设计图近似制作。</p>'
  const o=$('options')
  btn('',engine.low?'提高画质':'轻量画质',()=>{engine.quality();mark();panel(k)},o)
  btn('',updating?'暂停环境动画':'播放环境动画',()=>{updating=!updating;panel(k)},o)
  btn('','资料与依据',()=>panel('sources'),o);btn('','计算机学科小展',museum,o)
 }else catalog(k)
}
import {showComputing} from './computing.js'
function museum(){stop();close();if(!dlg.open)dlg.showModal();showComputing(area,visit);dlg.scrollTop=0}
function locate(q){
 const names=[['教育发展|教发','edu'],['照片|相册','album'],['思群|礼堂|典礼','hall'],['老图书馆','river'],['群贤|文史楼|草坪','green'],['计算机学院|计算机科学与技术学院|理科大楼|双塔','towers'],['计算机楼','computer'],['理科三馆|地理馆','geo'],['文科楼|文科大楼','arts'],['物理楼|格致楼','physics'],['数学|造机','math'],['校门|东门','gate'],['鸟瞰|全景|全貌','air'],['桥|丽娃河','bridge'],['图书馆|逸夫','books'],['华夏路|林荫','street'],['办公','office'],['运动场|共青场','stadium']]
 return names.find(([p])=>new RegExp(p).test(q))?.[1]||''
}
function guide(){
 doc.innerHTML='<p>说出一个地点、人物或年代。导览会检索本地资料，也可以执行移动、换年、对照和场景指令。</p><form id="ask"><input id="q" placeholder="带我去 1951 年的思群堂" autocomplete="off" aria-label="导览问题"><button class="cta">查找</button></form><div class="tags" id="suggest"></div><section id="answers"></section><div id="assistant"></div><hr><h3>计算机学科小展</h3><p>追溯造机组和计算机系的故事。用几行 BASIC 调整楼层与窗数，观察三维建筑如何生成。</p>'
 btn('lab','进入互动小展',museum,doc,'cta')
 const local=['127.0.0.1','localhost'].includes(location.hostname)
 doc.insertAdjacentHTML('beforeend',local?'<p class="small"><label><input type="checkbox" id="ai"> 使用本机大模型归纳资料</label></p>':'<p class="small">当前为离线检索和规则指令。可按源码包说明连接本机大模型。只展示档案中有出处的内容。</p>')
 const answer=$('answers')
 async function ask(q){
  if(!q)return
  if(/现场|三维人物|剧照|3[Dd]人物/.test(q)){
   let a=events.find(x=>film.entryFor(x)>=0&&(q.includes(x.year)||x.who.split('、').some(w=>q.includes(w))))
   film.show(a?film.entryFor(a):film.byEra(player.year));return
  }
  answer.replaceChildren();$('assistant').replaceChildren()
  if(/小展|编程|^basic$/i.test(q)){museum();return}
  const site=locate(q)
  if(site==='album'){panel('album');return}
  const number=q.match(/(?:19|20)\d\d/),decade=q.match(/([三四五六七八九])十年代/)?.[1],year=number?+number[0]:decade?1930+10*'三四五六七八九'.indexOf(decade):/今天|现在|现代/.test(q)?2026:0
  const first=appears[site]||1930
  const t=nearest(year||(player.year<first?2026:player.year))
  const run=/带我|前往|切换|过去|回到|跳到|看看|去看|我想|转到|飞到|^去|^到|走到|进入|展示|对比|对照|俯瞰/.test(q)
  if(/下雨|雨天|秋天|秋色|黄昏|傍晚|日落|晴天|恢复光照|复原天气/.test(q)){
   const mood=/秋/.test(q)?'秋色':/黄昏|傍晚|日落/.test(q)?'黄昏':/雨/.test(q)?'雨天':'晴天'
   document.body.dataset.mood=mood;close();tip(mood+' · 氛围模拟');return
  }
  if(/拆分|分解|隐藏细节|还原细节|恢复细节/.test(q)){
   close();player.pick=/恢复|还原/.test(q)?0:2;mark();tip(player.pick?'暂时隐藏追加的立面与场地细节':'完整细节已恢复');return
  }
  if((run||/^\d{4}年?$/.test(q))&&(site||year)){
   close();if(site)goto(site,t);else setEra(t)
   if(!/对比|对照/.test(q)&&site&&comparison)compare(false)
   if(/对比|对照/.test(q)){
    const both=q.match(/(?:19|20)\d\d/g)
    if(both?.length>1){
     const left=nearest(+both[0]),right=nearest(+both[1])
     if(site)goto(site,right);else setEra(right)
     compare(true,left)
     tip('左侧 '+left+' 年　·　右侧 '+right+' 年　·　拖动中线看变化')
     return
    }
    compare(true)
   }
   if(t<first)tip(t+' 年模型中还没有该建筑，当前查看相同位置。');else if(year&&year!==t)tip('最接近 '+year+' 年的模型档位是 '+t+' 年。')
   return
  }
  const all=[...events,...records],rank=a=>{
   let s=0;const str=[a.title,a.text,a.note,a.where,a.who].join(' ')
   if(year===a.year)s+=11
   if(a.who&&a.who.split('、').some(w=>q.includes(w)))s+=30
   if(site&&a.loc===site)s+=6
   for(let i=0;i<q.length-1;i++)if(str.includes(q.slice(i,i+2)))s++
   return s
  }
  let winners=all.map(a=>[rank(a),a]).filter(r=>r[0]).sort((a,b)=>b[0]-a[0]).slice(0,5).map(r=>r[1])
  if(site)btn('to','前往 '+t+' 年的'+spots[site][0],()=>goto(site,t),answer,'cta')
  if(!winners.length)answer.append('暂未检索到相关记载。可试试校门、群贤堂或人物姓名。')
  for(const [idx,a] of winners.entries()){
   const el=document.createElement('section');el.className='item';el.innerHTML='<b>['+(idx+1)+'] '+a.year+' · '+esc(a.title)+'</b><p>'+esc(a.text||a.note)+'</p>'+link(a.url);if(a.who)btn('','　查看人物与地点',()=>feature(a,true),el)
   answer.append(el)
  }
  if(local&&$('ai')?.checked&&winners.length){
   const dest=$('assistant');answer.before(dest);dest.textContent='本机生成中…'
   try{
    let r=await fetch('/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q,items:winners.map(v=>[v.year,v.title,v.text||v.note])}),signal:AbortSignal.timeout(60000)})
    if(!r.ok)throw Error();dest.textContent='本机模型归纳 · 请以出处为准。 '+(await r.json()).answer
   }catch{dest.textContent='本机模型未连接，已保留原始检索结果。'}
  }
 }
 $('ask').onsubmit=e=>{e.preventDefault();ask($('q').value.trim())}
 for(let t of ['去看思群堂的典礼','带我去1951年思群堂','对比1984年和1995年校门','孟宪承','邵逸夫','去2026年教育发展大楼','切换秋色','黄昏','下雨','恢复光照','隐藏细节','恢复细节'])btn('',t,()=>{$('q').value=t;ask(t)},$('suggest'))
}

start().catch(e=>{
 console.error(e)
 interrupted('三维场景未能启动。请使用支持 WebGL 2 的浏览器，或直接观看影片。')
})
