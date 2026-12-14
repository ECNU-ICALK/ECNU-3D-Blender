import {tallFrame,tallPicture} from './bellMobile.js'
import {picture} from './bellPicture.js'
import {frameAt} from './track.js'
import {portrait} from './portrait.js'
import {reunion} from './alumni.js'
import {master as exportFilm} from './screen.js'
import {director as makeShort} from './short.js'
import {projection,lengthSec,notes,stops,sections,lastAt,flightAt,roomIndex,roomTimes,exhibits} from './lesson.js'
import {createLens,views} from './lens.js'
import {traceAt} from './traces.js'
import {stories,eventsAt,documentedClips,reference,landmarks} from './threads.js'
import {makeChart} from './cartography.js'
import paths from '../paths.json' with {type:'json'}
import newSite from '../new.json' with {type:'json'}
const clamp=(n,l=0,h=1)=>Math.max(l,Math.min(h,n)),pad=n=>String(n).padStart(2,'0')
const clock=t=>Math.floor(t/60)+':'+pad(Math.floor(t%60))
const qs=new URLSearchParams(location.search),studio=qs.has('studio'),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
const atStop=t=>Math.max(0,stops.findLastIndex(s=>s.time<=t))
const storeKey='ecnu.lesson.v1'
const read=()=>{try{return clamp(+localStorage.getItem(storeKey)||0,0,lengthSec)}catch{return 0}}
const remember=t=>{try{localStorage.setItem(storeKey,t)}catch{}}
const button=(id,text)=>'<button type="button" id="'+id+'">'+text+'</button>'
const icon=d=>'<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
const play='<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 3L21 12L6 21Z"/></svg>'
const pause=icon('M8 5v14m8-14v14')
const compass=icon('M9 4 3 6v15l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v15M15 6v15')
const wave='<svg viewBox="0 0 54 20" width="50" height="20" stroke="currentColor" fill="none"><path d="M1 8Q7 2 15 8T30 8T46 8L53 6 M8 14Q13 10 20 14T34 14T47 14"/></svg>'
const turn=icon('M5 8h11a5 5 0 0 1 0 10h-4M9 4 5 8l4 4')
const sound=icon('M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6m3-9q6 6 0 12')
const closeIcon=icon('M5 5l14 14M5 19 19 5')
const goLink=(url,label)=>'<a target="_blank" rel="noreferrer" href="'+url+'">'+label+' ↗</a>'
export function theatre({root,events,engine,esc,world,begin,leave,music,data}){
 const art=projection(engine),$=id=>root.querySelector('#'+id)
 let open=false,playing=false,cover=true,pose=null,drawer='',again=false,quiet=false
 let t=0,speed=1,raf=0,prior=0,lastDraw=0,stamp=-1,down=null,held=new Set(),offset={},branch=null,resumable=read(),audio,voiced=true
 let card=-1,cut=-1,initial=0
 const captions=data.cues||notes.map(([t,s],i)=>[t,notes[i+1]?.[0]||lengthSec,s])
 root.innerHTML=`
 <div id="book"><button id="alumniBack">校友短片 · 同学，这边！</button>
  ${button('openLens',icon('M3 4h18v16H3zM12 1v22M8 9l-3 3 3 3m8-6 3 3-3 3')+'今昔对照')}<div id="imprint">${wave} 华东师范大学 <i></i> 中北校区</div>
  <div id="coverCopy"><small>丽 娃 河 畔　 /　 时 空 漫 游</small>
   <h1>一堂课有多远<span>？</span></h1>
   <p>从群贤堂前的草坪，到数学馆三楼的电路板。<br>沿丽娃河走一趟，听一所大学的故事。</p>
   <div id="beginRow">${button('startLesson',play+'开启有声漫游')}${button('resumeLesson','')}${button('openRoute',compass+'选一站出发')}</div>
   <div class="spec">7 分 52 秒　 ·　 10 站　 ·　 可随时离开镜头自由行走</div>
  </div>
  <div id="bookfoot"><span>1930 — 2026　 /　 三维校史演绎</span>${button('introCampus','直接进入今天的校园　↗')}</div>
 </div>
 <div id="guideUI">
  <div class="barTop">${button('homeBook',wave+'丽娃河畔')}<div id="barActions">
   ${button('mapOpen',compass+'路线')}${button('music',sound+'旁白')}${button('quiet','沉浸')}${button('outside','校园漫步 ↗')}</div></div>
  <button id="location" title="打开时空路线"><span id="mini"></span><span id="mapTitle"></span></button>
  <div id="storyHead"><div><small id="chapter"></small><h2 id="subject"></h2></div></div>
  <div id="speech"></div><button id="trace" hidden><i></i><span></span></button>
  <div id="footPanel">
   <div class="transport">
   ${button('rolling',play)}<span id="counter"></span>${button('speed','1×')}<span id="fill"></span>
   ${button('thread','故事')}${button('parallel','今昔对照')}${button('free','自由看')}${button('expand',icon('M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6'))}
   </div>
   <div id="scrub"><input type="range" id="track" aria-label="行程进度" min="0" max="${lengthSec}" step=".01"><div id="ticks"></div></div>
  </div>
  <div id="pad">${['w','a','s','d'].map((k,i)=>'<button data-move="'+k+'">'+'↑←↓→'[i]+'</button>').join('')}</div>
  <div id="how"></div>
 </div>
 ${button('wake','显示控制')}${button('backTrail',turn+'接回原来的故事')}
 <div id="veil" hidden></div>
 <section id="journey" class="overlay" hidden><div class="titleRow"><div><small>丽娃河畔　 /　 十站漫游</small><h2>从哪里出发？</h2></div>${button('closeMap',closeIcon)}</div>
 <div class="columns"><div><div id="chart"></div><div id="explain"><i></i>所处位置　 ·　 点地图到现场，点列表从本章开头听</div>
 <div id="teaser"></div></div><div id="stopList"></div></div></section>
 <section id="reading" class="overlay" hidden><div class="titleRow"><small id="tagline"></small>${button('closeRead',closeIcon)}</div><article></article></section>
 <section id="endCard" class="overlay" hidden><small>丽娃河畔　 /　 尾声</small><h2>下一堂课，去哪里？</h2><p>回到思群堂的门前，或找个感兴趣的地方，看看它过去的模样。</p><div>${button('again','回到片头')}${button('endMap',compass+'沿图寻访')}${button('endWalk','去思群堂前走走　↗')}</div></section>
 <canvas id="soft" hidden></canvas>`
 const lens=createLens({root,world,engine,events,
   back(){showBook();$('openLens').focus({preventScroll:true})},
   listen(sec){branch=null;go(sec,true,false)},
   walk(view,oldYear,split){
     open=false;playing=false;cancelAnimationFrame(raf);held.clear();audio?.pause()
     root.hidden=true;document.body.classList.remove('reel')
     document.body.style.setProperty('--cut',clamp(split,5,95)+'%')
     leave(view,oldYear)
   }
 })
 $('openLens').onclick=()=>lens.open()
 let alumniReturn=-1
 const alumni=studio?null:reunion({engine,art,root,world,music:data.reunion,
  quit(){showBook()},
  walk(i,sec){
   branch=null
   if(roomIndex(sec)>=0){go(sec,false,false);look();return}
   go(sec,false,false);alumniReturn=i
   document.getElementById('showFilm').textContent='回到短片'
   exit()
  }
 })
 $('alumniBack').onclick=()=>alumni.enter()
 const nav={paths,newSite,water:data.water,atlas:data.atlas,eras:data.eras,stops}
 const mini=makeChart($('mini'),{...nav,mini:true})
 const chart=makeChart($('chart'),{...nav,onSelect:i=>{branch=null;go(landmarks[i])}})
 let spot
 function markDetail(){
  const pin=$('trace')
  spot=playing||cover||drawer||quiet||!open?null:traceAt(t,engine.cam)
  pin.hidden=!spot
  if(!spot)return
  pin.style.left=spot.x*100+'%';pin.style.top=spot.y*100+'%'
  pin.classList.toggle('reverse',spot.x>.51)
  pin.querySelector('span').textContent=spot.name+'  ›'
 }
 $('trace').onclick=()=>{
   const q=spot
   if(!q)return
   panel('reading')
   $('tagline').textContent=q.r.date+'　 /　 '+q.r.title
   const el=root.querySelector('#reading article')
   const basis=q.r.id==='visit83'&&q.name==='倾听的人'?'展板根据校史照片重绘。讲解员与参观者均为虚构角色。':q.text
   el.innerHTML='<h2>'+esc(q.name)+'</h2><p>'+esc(basis)+'</p><p class="fine">'+esc(q.r.basis)+'</p>'+goLink(q.url||events[q.r.event].url,'查阅出处')+'<p>'+button('traceNext','循着线索看另一段故事　→')+'</p>'+button('finishRead','回到镜头')
   $('traceNext').onclick=readStory;$('finishRead').onclick=()=>dismiss(true)
 }
 function mapPose(p){return p?.scene?{x:stops.at(-1).x,y:stops.at(-1).y,yaw:0,year:2026}:p}
 function tip(s,d=3200){
  clearTimeout(tip.id);$('how').textContent=s;$('how').style.opacity=1;tip.id=setTimeout(()=>$('how').style.opacity=0,d)
 }
 function ui(){
  markDetail()
  root.classList.toggle('cover',cover);root.classList.toggle('muted',!voiced)
  root.classList.toggle('look',!!pose);root.classList.toggle('plain',quiet)
  $('rolling').innerHTML=playing?pause:play;$('rolling').setAttribute('aria-label',playing?'暂停':'播放')
  $('music').innerHTML=sound+(voiced?'有声':'静音')
  $('music').setAttribute('aria-pressed',String(voiced))
  $('free').textContent=pose?'回到镜头':'自由看'
  $('backTrail').hidden=!branch||!!drawer||quiet||cover
  $('resumeLesson').hidden=resumable<3||resumable>lengthSec-2
  $('resumeLesson').innerHTML=turn+'续听 '+clock(resumable)
  $('startLesson').innerHTML=play+(resumable>=3&&resumable<lengthSec-2?'从头听':'开启有声漫游')
  $('expand').title='切换全屏';$('expand').setAttribute('aria-label','全屏')
  for(const name of ['closeRead','closeMap'])$(name).setAttribute('aria-label','返回故事')
 }
 function soundSync(){
  if(!open||cover||!playing||!voiced||!music||document.hidden||drawer){audio?.pause();return}
  if(!audio){
   audio=new Audio(music.startsWith('blob:')?music:'data:audio/mp4;base64,'+music)
   audio.onended=()=>{if(playing&&t>lengthSec-2)finish()}
  }
  audio.playbackRate=speed;audio.currentTime=t
  audio.play().catch(e=>{if(e.name!=='AbortError'&&playing){voiced=false;ui();tip('浏览器暂停了声音，点右上角重新开启。')}})
 }
 function transport(en){
  playing=en;prior=0;ui();soundSync()
 }
 function reset(){pose=null;held.clear();offset={};down=null}
 function freeze(){
  if(reduce||studio||root.hidden)return
  const a=$('soft');a.width=world.width;a.height=world.height
  // The buffer is not preserved between frames. Draw a fresh frame before copying.
  if(cover)art.draw(initial||365)
  else art.draw(t,pose,offset)
  a.getContext('2d').drawImage(world,0,0)
  a.hidden=false;a.getAnimations().forEach(n=>n.cancel())
  a.animate([{opacity:1},{opacity:0}],{duration:590,easing:'ease-in-out'}).onfinish=()=>a.hidden=true
 }

 function describe(i){
  const s=stops[i];$('teaser').textContent=s.question
  chart.update(mapPose(pose||art.frame(cover?365:t)),atStop(t),i)
 }
 for(const [i,s] of stops.entries()){
  const b=document.createElement('button')
  b.style.setProperty('--at',s.time/lengthSec*100+'%')
  b.textContent=s.name;b.title=s.year+' · '+s.title;b.onclick=()=>jump(i)
  $('ticks').append(b)
  const r=document.createElement('button')
  r.innerHTML='<i>'+pad(i+1)+'</i><span>'+s.name+'<small>'+s.title+'</small></span><em>'+s.year+'</em>'
  r.onclick=()=>jump(i);r.onmouseenter=()=>describe(i);r.onfocus=()=>describe(i)
  $('stopList').append(r)
 }
 function metadata(p){
  const i=atStop(t),j=lastAt(sections,t),[_,year,where]=sections[j],r=roomIndex(t)
  if(card!==i||cut!==j){
   card=i;cut=j
   $('chapter').textContent=pad(i+1)+'　/　'+stops[i].title
   $('subject').innerHTML='<em>'+year+'</em><span>'+where+'</span>'
   $('mapTitle').textContent='查看路线　↗'
   $('thread').textContent=r>=0?'看展项':'沿途故事'
   $('parallel').textContent=r>=0?'换个位置':'今昔对照'
   Array.from($('ticks').children).forEach((b,n)=>b.classList.toggle('now',n===i))
   Array.from($('stopList').children).forEach((b,n)=>b.classList.toggle('now',n===i))
  }
  const [s,end,txt]=captions[lastAt(captions,t)]
  const phrase=t>=s&&t<=end?txt:''
  if(phrase!==$('speech').textContent)$('speech').textContent=phrase
  $('track').value=t
  root.style.setProperty('--travel',t/lengthSec*100+'%')
  const sec=Math.floor(t)
  if(sec!==stamp){
   stamp=sec;$('track').setAttribute('aria-valuetext',clock(t)+'，'+stops[i].name);$('counter').textContent=clock(t)+' / '+clock(lengthSec)
   if(!branch&&!cover){remember(t);resumable=t}
  }
  mini.update(mapPose(p),i);markDetail()
 }
 function render(){
  const p=art.draw(t,pose,offset)
  if(!studio)metadata(p)
 }
 function dismiss(resume=false){
  for(const s of ['reading','journey','veil','endCard'])$(s).hidden=true
  drawer=''
  if(resume&&again&&!cover)transport(true)
  else ui()
 }
 function panel(name){
  if(!drawer)again=playing
  held.clear();playing=false;audio?.pause()
  dismiss();drawer=name;ui()
  $('veil').hidden=$(name).hidden=false;$(name).scrollTop=0
  if(name==='journey')describe(atStop(t))
 }
 function go(dest,en=true,soft=true){
  if(soft)freeze()
  dismiss();reset();quiet=false;cover=false;t=clamp(dest,0,lengthSec)
  stamp=card=cut=-1;render();transport(en)
 }
 function jump(i){
  const s=stops[i]
  branch=null;go(s.time)
 }
 function back(){
  if(!branch)return
  const old=branch;branch=null;go(old.t,old.play)
 }
 function look(){
  if(pose){freeze();reset();render();ui();return}
  transport(false);pose=art.frame(t)
  pose.yaw+=offset.yaw||0;pose.pitch+=offset.pitch||0;pose.fov+=offset.fov||0;offset={};ui()
  tip(matchMedia('(pointer:coarse)').matches?'滑动环顾，方向键移动':'拖动环顾　·　W A S D 移动'+(pose.scene?'':'　·　Q E 升降')+'　·　空格继续')
 }
 function finish(){
  if(branch){back();return}
  t=lengthSec;render();remember(0);resumable=0;quiet=false;transport(false);panel('endCard')
 }
 function activePlay(){
  if(drawer){dismiss(true);return}
  if(cover){go(0);return}
  if(pose){go(t,true);return}
  if(t>=lengthSec){go(0);return}
  transport(!playing)
 }
 function showBook(){
  if(!cover)freeze()
  dismiss();reset();branch=null;cover=true;quiet=false;initial=365;transport(false)
  art.draw(initial)
 }
 function exit(compare=false,entry=0){
  const p=pose||art.frame(cover?373:t)
  const i=atStop(t),[,,,,,time,year,now]=stories[i]
  let view=compare?{...flightAt(time),year:now}:entry?flightAt(entry):p.scene?flightAt(388):p
  if(!compare&&!entry&&!cover&&!pose&&p===view)view={...view,yaw:p.yaw+(offset.yaw||0),pitch:p.pitch+(offset.pitch||0)}
  if(!cover&&!branch&&t<lengthSec-.1){resumable=t;remember(t)}
  open=false;playing=false;cancelAnimationFrame(raf);held.clear();audio?.pause()
  root.hidden=true;document.body.classList.remove('reel');dismiss()
  leave({...view},compare?year:0)
 }
 function readStory(){
  const i=atStop(t),r=roomIndex(t),e=exhibits[r],s=stops[i],a=stories[i]
  panel('reading');$('tagline').textContent=r>=0?e.tag:'沿途拾遗　 /　 '+s.name
  const article=root.querySelector('#reading article')
  const sources=s.refs.map(n=>goLink(events[n].url,esc(events[n].title))).concat(reference[i].map(([title,url])=>goLink(url,title)))
  article.innerHTML=r>=0?
   '<h2>'+e.title+'</h2><p>'+e.summary+'</p>'+e.detail.map(([h,d])=>'<h3>'+h+'</h3><p>'+d+'</p>').join('')+'<div id="positions">'+e.views.map((name,k)=>button('spot'+k,name)).join('')+'</div><p>'+goLink(e.src,'学院资料')+'</p>':
   '<h2>'+a[0]+'</h2><p>'+a[1]+'</p>'+button('follow',a[4]+'　→')+button('sideCompare','今昔对照')+
   '<div class="archive"><h3>查阅资料</h3>'+goLink(a[2],'延伸阅读')+sources.join('')+'</div>'
  if(r>=0)e.views.forEach((name,k)=>$('spot'+k).onclick=()=>{freeze();dismiss();pose={...art.rooms.get(e.id,k),year:2026};offset={};render();ui();tip('拖动环顾，点播放接回镜头')})
  else{
   $('sideCompare').textContent=a[8]+'　'+a[6]+' ⇄ '+a[7]
   $('sideCompare').onclick=()=>exit(true)
   $('follow').onclick=()=>{branch??={t,play:again};branch.limit=[304,471.8,326,163.8,434.65,304,359,45,153,92][i];go(a[3])}
  }
  article.insertAdjacentHTML('beforeend','<p class="fine">画面为三维演绎，师生均为虚构角色。建筑取相邻模型年份，室内和展台含艺术推定。北京展览与闵行校区通过回忆和讲述呈现。</p>'+button('finishRead','回到行程'))
  $('finishRead').onclick=()=>dismiss(true)
 }
 function show(i=-1){
  if(!open){
   begin();open=true;root.hidden=false;document.body.classList.add('reel')
   if(studio){
    if(qs.has('bell')){
     const tall=qs.has('tall'), camera=tall?tallFrame:frameAt
     const print=qs.has('print'),exportCanvas=print?document.createElement('canvas'):world
     if(print){exportCanvas.width=world.width;exportCanvas.height=world.height}
     window.river={engine,world:exportCanvas,lengthSec:96,frameAt,render(t){
       if(print){
         const p=camera(t+.125/24);p.save=true
         engine.time(p.t);engine.draw(p)
       }
       const p=camera(t+(print?.375/24:0))
       if(print)p.dissolve=.5
       engine.time(p.t);engine.draw(p)
       if(print)(tall?tallPicture:picture)(exportCanvas,world,t)
       return p
     }};return
    }
    const draw=makeShort(engine,art);window.river={...(qs.has('raw')?{render:draw,world}:qs.has('vertical')?portrait(world,draw):exportFilm(world,draw)),art,engine,lengthSec:84};return}
   if(i===-2&&alumniReturn>=0){showBook();alumni.enter(alumniReturn);alumniReturn=-1;document.getElementById('showFilm').textContent='接着听'}
   else if(i===-2){if(cover||t>=lengthSec-.1)showBook();else go(t,true,false)}
   else if(i>=0){alumniReturn=-1;document.getElementById('showFilm').textContent='接着听';go(eventsAt[i],true,false)}
   else if(qs.has('time'))go(+qs.get('time')||0,!qs.has('pause'),false)
   else {
    showBook()
    const idx=views.findIndex(v=>v.id===qs.get('lens'))
    if(idx<0&&!qs.has('lesson'))alumni.enter()
    if(idx>=0){
      lens.open(idx,qs.has('cut')&&Number.isFinite(+qs.get('cut'))?+qs.get('cut'):null)
      if(qs.has('tour')&&!reduce)$('lensPlay').click()
    }
   }
   prior=0;raf=requestAnimationFrame(loop)
  }else if(i>=0)go(eventsAt[i])
 }
 function loop(n){
  if(!open)return
  raf=requestAnimationFrame(loop)
  if(document.hidden||drawer||alumni?.active||lens.active||n-lastDraw<(cover?65:engine.low?33:16))return
  const dt=prior?clamp((n-prior)/1000,0,.15):0;prior=n;lastDraw=n
  if(cover){
   if(!reduce){initial=365.1+.72*Math.sin(n*.00021);art.draw(initial)}
   return
  }
  if(playing){
   t=audio&&voiced&&!audio.paused&&audio.readyState>1?audio.currentTime:t+dt*speed
   if(branch&&t>branch.limit){back();return}
   if(t>=lengthSec-.01){finish();return}
   if(!down)for(const k of ['yaw','pitch','fov'])offset[k]=(offset[k]||0)*Math.exp(-dt*2.12)
  }else if(!pose||!held.size)return
  if(pose){
   const a=k=>+held.has(k),v=(a('shift')?2.9:1)*dt*(pose.scene?1.23:clamp(pose.focus*.33,.85,23))
   const u=v*(a('d')-a('a')),b=v*(a('w')-a('s')),co=Math.cos(pose.yaw),si=Math.sin(pose.yaw)
   const dx=co*u+si*b,dy=-si*u+co*b
   if(pose.scene)art.rooms.slide(pose,dx,dy)
   else{pose.x+=dx;pose.y+=dy;pose.z=clamp(pose.z+v*(a('e')-a('q')),.34,430)}
  }
  render()
 }
 function key(e){
  if(e.altKey||e.metaKey||e.ctrlKey)return
  if(alumni?.active){alumni.key(e);return}
  if(lens.active){lens.key(e);return}
  const k=e.key.toLowerCase()
  if(k==='escape'){
   if(drawer)dismiss(true)
   else if(quiet){quiet=false;ui()}
   else if(pose)look()
   else if(branch)back()
   else showBook()
   return
  }
  if(drawer)return
  if(k===' '&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&e.target.id!=='rolling'&&e.target.id!=='startLesson')return
  if(k===' '){e.preventDefault();if(!e.repeat)activePlay();return}
  if(k==='m'&&!e.repeat)panel('journey')
  if(cover)return
  if(k==='arrowleft'||k==='arrowright'){e.preventDefault();branch=null;go(t+(k==='arrowleft'?-5:5),playing,false)}
  if(k==='h'&&!e.repeat){quiet=!quiet;ui()}
  if(k==='p'&&!e.repeat)readStory()
  if(k==='v'&&!e.repeat)look()
  if(k==='c'&&!e.repeat){if(roomIndex(t)>=0)readStory();else exit(true)}
  if(['w','a','s','d','q','e','shift'].includes(k)){if(!pose)look();held.add(k)}
 }
 $('homeBook').onclick=$('again').onclick=showBook
 $('startLesson').onclick=()=>go(0)
 $('resumeLesson').onclick=()=>go(resumable)
 $('introCampus').onclick=()=>exit(false,373)
 $('endWalk').onclick=()=>exit(false,457)
 $('mapOpen').onclick=$('openRoute').onclick=$('location').onclick=$('endMap').onclick=()=>panel('journey')
 $('closeMap').onclick=$('closeRead').onclick=$('veil').onclick=()=>dismiss(true)
 $('rolling').onclick=activePlay
 $('speed').onclick=()=>{speed=({1:1.25,1.25:1.5,1.5:.8,.8:1})[speed];$('speed').textContent=speed+'×';soundSync()}
 $('free').onclick=look
 $('music').onclick=()=>{voiced=!voiced;ui();soundSync()}
 $('quiet').onclick=$('wake').onclick=()=>{quiet=!quiet;ui()}
 $('outside').onclick=()=>exit()
 $('parallel').onclick=()=>roomIndex(t)>=0?readStory():exit(true)
 $('thread').onclick=readStory;$('backTrail').onclick=back
 $('expand').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>$('quiet').click())}
 $('track').oninput=()=>{transport(false);reset();branch=null;t=+$('track').value;render();ui()}
 $('track').onchange=()=>$('track').blur()
 for(const b of $('pad').children){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.add(b.dataset.move)}
  b.onlostpointercapture=()=>held.delete(b.dataset.move)
 }
 root.onpointerdown=e=>{if(e.target!==root||cover||drawer)return;root.setPointerCapture(e.pointerId);down=[e.clientX,e.clientY]}
 root.onpointermove=e=>{
  if(!down)return
  const dx=(down[0]-e.clientX)*.0037,dy=(e.clientY-down[1])*.0037
  down=[e.clientX,e.clientY]
  if(pose){pose.yaw+=dx;pose.pitch=clamp(pose.pitch+dy,-1.51,1.51)}
  else{offset.yaw=clamp((offset.yaw||0)+dx,-2.4,2.4);offset.pitch=clamp((offset.pitch||0)+dy,-.86,.86)}
  if(!playing)render()
 }
 root.onlostpointercapture=()=>down=null
 root.onwheel=e=>{
  if(cover||drawer)return
  e.preventDefault()
  if(pose)pose.fov=clamp(pose.fov+e.deltaY*.021,15,85)
  else offset.fov=clamp((offset.fov||0)+e.deltaY*.021,-22,28)
  if(!playing)render()
 }
 window.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()))
 window.addEventListener('blur',()=>{held.clear();down=null})
 window.addEventListener('resize',()=>{if(!open||studio)return;if(alumni?.active)alumni.resize();else if(lens.active)lens.resize();else if(cover)art.draw(initial);else render()})
 document.addEventListener('visibilitychange',()=>{prior=0;soundSync()})
 async function prepare(phase){
  await art.rooms.ready
  if(studio)return
  const stops=engine.low?[102]:[74,102,128,182,395]
  for(const [i,sec] of stops.entries()){
   phase.textContent='准备沿途场景　'+(i+1)+' / '+stops.length
   await new Promise(ok=>setTimeout(ok,12));art.draw(sec)
  }
 }
 return {show,prepare,key,resume(){show(-2)},entryFor(e){const i=events.indexOf(e);return documentedClips.has(i)?i:-1},byEra:y=>[...documentedClips].reduce((a,i)=>Math.abs(events[i].year-y)<Math.abs(events[a].year-y)?i:a),
  atCampus(p){
   if(cover||roomIndex(t)>=0||flightAt(t).year!==p.year)return null
   const f=flightAt(t)
   if(Math.hypot(p.x-f.x,p.y-f.y)>80)return null
   return art.venue(t,p)
  }}
}
