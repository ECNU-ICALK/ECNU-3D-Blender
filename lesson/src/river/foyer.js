import {frameAt,starts,eras,duration,point} from './track.js'
import {picture} from './bellPicture.js'
import lines from './bellLines.json'

const symbols={
 play:'<path fill="currentColor" stroke="none" d="M6.5 3v18L21 12Z"/>',
 pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
 walk:'<circle cx="14" cy="4" r="1.7"/><path d="M5 12l3-4 5-1 3 5 4 1M13 7l-2.5 7 5 3 1 5M10.5 14l-2 4-4 3"/>',
 compare:'<path d="M12 2v20M9 5H3v14h6m6 0h6V5h-6M9 12H5m10 0h4"/>',
 back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 volume:'<path d="M3 9v6h4l5 4V5L7 9zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>',
 silent:'<path d="M3 9v6h4l5 4V5L7 9zM16 10l5 5m-5 0 5-5"/>',
 film:'<rect x="2" y="5" width="20" height="14" rx="2"/><path fill="currentColor" stroke="none" d="M10 8v8l6-4Z"/>',
 expand:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
 lesson:'<path d="M12 6c-2-2-7-2-10-1v14c4-1 8-1 10 1 2-2 6-2 10-1V5c-3-1-8-1-10 1zm0 0v14"/>',
 list:'<path d="M4 6h1m3 0h12M4 12h1m3 0h12M4 18h1m3 0h12"/>',
 cut:'<path d="M3 12h18M8 7l-5 5 5 5m8 0 5-5-5-5"/>'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+symbols[k]+'</svg>'
// The final student takes over at the campus gate in the same model year.
// The extra chapter is a narrative beat, not a fictitious historical era.
const handover=84,marks=[...starts,handover],heads=['序',...eras.slice(1),'尾声']
const labels=['问路','大夏校门','开学典礼','初来报到','单车铃声','新拱门','丽娃河畔','理科大楼','接棒']
const pad=n=>String(n).padStart(2,'0')
const clock=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60))
const resumeAt=t=>t>0?'&resume='+Math.min(t,duration-.04).toFixed(3):''
function destination(t){
 if(t>=handover)return 'gate'
 if(t>=69.5)return 'towers'
 if(t>=62)return 'bridge'
 if(t>=53.75)return 'street'
 return 'gate'
}
const route=(t,y)=>'?spot='+destination(t)+'&year='+y+'&return=bell'+resumeAt(t)
const years=eras.slice(1)
const chapters=marks.map((s,i)=>'<button data-chapter="'+i+'"><b>'+heads[i]+'</b><span>'+labels[i]+'</span><time>'+clock(s)+'</time></button>').join('')
const options=years.map(y=>'<option value="'+y+'">'+y+' 年</option>').join('')

export function foyer({world,engine,data,videoHref}){
 const root=document.createElement('section')
 root.id='foyer'
 root.setAttribute('aria-label','这一程，我带你 · 导演版')
 const crest=document.querySelector('.mark svg').outerHTML
 root.innerHTML=`
  <canvas id="bellScreen" aria-label="校园影片画面"></canvas>
  <section id="coverBell">
   <div class="bellTop">
    <div class="bellBrand">${crest}<span>华东师范大学<i></i>中北校区</span></div>
    <div class="bellNav"><a href="?lesson" title="十站长版校史 · 参观教学楼和实验室">${icon('lesson')}十站校史</a><button data-compare>${icon('compare')}年代对照</button><a data-walk>${icon('walk')}自由漫步</a></div>
   </div>
   <div class="bellStory">
    <div class="bellKicker">校友记忆<i></i>导演版</div>
    <h1>这一程，<br>我带你</h1>
    <p id="bellLine">还记得，谁带你走进了这扇门？</p>
    <div class="bellStartRow">
     <button id="bellStart">${icon('play')}<span>开始播放</span></button>
     <span id="bellLength">${clock(duration)}</span>
     <a id="bellVideo">${icon('film')}直接看视频</a>
    </div>
   </div>
   <div id="bellChapters">
    <div class="bellSmall"><span>选一段记忆</span><span>史料参照 · 情境演绎 · 合成配音</span></div>
    <div class="bellRail">${chapters}</div>
    <a class="bellCredit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">地图 © OpenStreetMap contributors</a>
   </div>
  </section>
  <section id="bellPlayer" hidden>
   <div class="bellTop">
    <button id="bellHome" aria-label="返回片头">${icon('back')}<span>这一程，我带你</span></button>
    <div class="bellNav"><button data-compare>${icon('compare')}年代对照</button><a data-walk>${icon('walk')}自由漫步</a></div>
   </div>
   <div id="bellTouch"></div>
   <div id="bellBar">
    <div id="bellScrub">
     <div>${marks.slice(1).map(s=>'<i style="left:'+s/duration*100+'%"></i>').join('')}</div>
     <input type="range" min="0" max="${duration}" step="0.04" value="0" aria-label="影片进度">
    </div>
    <div class="bellControls">
     <button id="bellPlay" aria-label="暂停">${icon('pause')}</button>
     <output id="bellClock">00:00 / ${clock(duration)}</output>
     <button id="bellIndex" aria-controls="bellList" aria-expanded="false">${icon('list')}<span>章节</span></button>
     <button id="bellSound" aria-label="静音">${icon('volume')}</button>
     <button id="bellCC" aria-pressed="true" title="切换字幕">字幕</button>
     <button id="bellExpand" aria-label="全屏">${icon('expand')}</button>
    </div>
   </div>
   <div id="bellList" class="bellRail">${chapters}</div>
   <div id="bellSpeech" class="srBell" aria-live="polite"></div>
  </section>
  <section id="bellMirror" hidden>
   <div id="bellPair">
    <canvas></canvas><canvas></canvas>
    <div class="bellCut"><span>${icon('cut')}</span></div>
    <input type="range" min="1" max="99" step=".1" value="50" aria-label="左右对照分界线">
   </div>
   <div class="bellTop"><button id="bellBack">${icon('back')}返回</button><a id="bellRoam">${icon('walk')}进入校园</a></div>
   <div class="bellPick">
    <select aria-label="左侧年份">${options}</select>
    <div><b>中山北路校门</b><span id="bellTip">切换年份，左右拖动分界线</span></div>
    <select aria-label="右侧年份">${options}</select>
   </div>
  </section>
  <div id="bellNotice" role="status" hidden></div>
 `
 document.body.append(root)
 const $=id=>root.querySelector('#'+id)
 $('bellVideo').href=videoHref
 const poster=$('coverBell'),player=$('bellPlayer'),mirror=$('bellMirror'),canvas=$('bellScreen')
 const seek=$('bellScrub').querySelector('input'),slider=$('bellPair').querySelector('input')
 const views=[...mirror.querySelectorAll('canvas')],pick=[...mirror.querySelectorAll('select')]
 const walk=root.querySelectorAll('[data-walk]'),buttons=root.querySelectorAll('[data-chapter]')
 const audio=new Audio()
 if(data.bell)audio.src=data.online?data.bell:'data:audio/mp4;base64,'+data.bell
 audio.preload='auto'
 let time=0,cc=true,playing=false,screen='home',before,chapter=-1,drag=false
 let runAfter=false,latest=0,silent=!data.bell,zero=0,uiTimer,playId=0,seekID=0
 function walkTo(t,y){
  for(const a of walk){
   a.href=route(t,y)
   const location={gate:'中山北路校门',towers:'理科大楼',bridge:'丽虹桥',street:'华夏路'}[destination(t)]
   a.title=y+' 年 · '+location
   a.setAttribute('aria-label','自由漫步，前往'+a.title)
  }
 }
 function notify(text){
  $('bellNotice').textContent=text;$('bellNotice').hidden=false
  clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('bellNotice').hidden=true,4300)
 }
 function present(mode){
  screen=mode
  root.dataset.scene=mode
  poster.hidden=mode!=='home';player.hidden=mode!=='player';mirror.hidden=mode!=='mirror'
  canvas.hidden=mode==='mirror'
  root.classList.remove('bellQuiet','bellMenu')
  $('bellIndex').setAttribute('aria-expanded','false')
  clearTimeout(uiTimer)
 }
 // The live poster uses the red jumper and the gesture of the closing shot.
 // Recompose the same 3D scene for the screen instead of cropping a still.
 function cover(){
  const t=89.33,p=frameAt(t),a=p.hero
  const narrow=innerWidth/innerHeight<1.05
  const range=narrow?2.70:2.26,az=narrow?.221:.26
  const [x,y]=point(a.x,a.y,a.heading,-range*Math.cos(az),range*Math.sin(az))
  engine.size(false)
  p.x=x;p.y=y;p.z=a.z+1.42;p.focus=range;p.aperture=.42
  p.yaw=Math.PI/2-a.heading-az-(narrow?.11:Math.atan(.123*innerWidth/innerHeight*2*Math.tan(.29)))
  p.pitch=narrow?.024:.049;p.fov=narrow?28:34
  engine.time(t);engine.draw(p)
  canvas.width=world.width;canvas.height=world.height
  canvas.getContext('2d').drawImage(world,0,0)
 }
 function home(ended=false){
  pause();present('home')
  if(ended||time>=duration-.04){
   time=0;chapter=-1;seek.value=0
   $('bellClock').textContent=clock(0)+' / '+clock(duration)
   for(const b of buttons)b.classList.remove('activeBell')
  }
  $('bellStart').querySelector('span').textContent=time?'继续播放':ended?'再看一遍':'开始播放'
  $('bellLine').textContent=ended?'这一回，换你带路了。':'还记得，谁带你走进了这扇门？'
  $('bellLength').textContent=time?clock(time)+' / '+clock(duration):clock(duration)
  walkTo(0,2026);cover()
 }
 function movieSize(){
  // External text keeps dialogue readable on small screens and clear of
  // the transport bar when the full-height picture leaves no letterbox.
  const narrow=matchMedia('(max-width:650px) and (orientation:portrait), (max-aspect-ratio:4/5)').matches
  root.classList.toggle('bellExternal',narrow||innerWidth<=950||(innerHeight-innerWidth*67/160)/2<Math.max(94,.06*innerHeight+72))
  const w=Math.max(1,Math.round(Math.min(innerWidth,innerHeight*160/67,engine.low?1180:1940)))
  engine.size(false,[w,w*67/160])
  canvas.width=2560;canvas.height=1072
 }
 function draw(t){
  if(screen!=='player')return
  time=Math.min(duration,Math.max(0,t))
  const p=frameAt(time)
  engine.time(time);engine.draw(p)
  picture(canvas,world,time,cc&&!root.classList.contains('bellExternal'))
  if(!drag)seek.value=time
  seek.setAttribute('aria-valuetext',clock(time)+' / '+clock(duration))
  $('bellScrub').style.setProperty('--done',(100*time/duration)+'%')
  $('bellClock').textContent=clock(time)+' / '+clock(duration)
  const text=cc?lines.find(a=>time>=a[0]&&time<a[1])?.[2]||'':''
  if($('bellSpeech').textContent!==text)$('bellSpeech').textContent=text
  const index=time>=handover?marks.length-1:p.idx
  if(chapter!==index){
   chapter=index
   $('bellIndex').querySelector('span').textContent=(chapter?heads[chapter]+' · ':'')+labels[chapter]
   for(const b of buttons)b.classList.toggle('activeBell',Number(b.dataset.chapter)===chapter)
  }
  walkTo(time,p.year)
 }
 function rearm(){
  root.classList.remove('bellQuiet')
  clearTimeout(uiTimer)
  if(playing&&!drag&&!root.classList.contains('bellMenu'))uiTimer=setTimeout(()=>{
   if(!matchMedia('(max-width:650px) and (orientation:portrait), (max-aspect-ratio:4/5)').matches)root.classList.add('bellQuiet')
  },2600)
 }
 function updateToggle(){
  const b=$('bellPlay'),label=playing?'暂停':'播放'
  b.innerHTML=icon(playing?'pause':'play')
  b.setAttribute('aria-label',label);b.title=label+'（空格）';rearm()
 }
 function pause(){
  playId++
  playing=false;audio.pause()
  if(seekID)cancelAnimationFrame(seekID)
  seekID=0;updateToggle()
 }
 function run(){
  if(time>=duration-.05)draw(0)
  playing=true
  const id=++playId
  zero=performance.now()-time*1000
  if(!silent){
   try{
    audio.currentTime=time
    audio.play().catch(failed)
   }catch{failed()}
  }
  function failed(){
   if(id!==playId)return
   silent=true;audio.pause();zero=performance.now()-time*1000
   $('bellSound').disabled=true;$('bellSound').innerHTML=icon('silent')
   notify('当前浏览器无法播放音轨，已切换为无声播放。')
  }
  updateToggle()
  function tick(now){
   if(!playing||id!==playId)return
   const t=silent?(now-zero)/1000:audio.currentTime
   if(t>=duration||(!silent&&audio.ended)){home(true);return}
   if(now-latest>=1000/25&&Math.abs(t-time)>.003){draw(t);latest=now}
   requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
 }
 function openAt(t){
  pause()
  if(screen!=='player'){present('player');movieSize()}
  toggleList(false);draw(t);run()
 }
 function toggleList(on){
  root.classList.toggle('bellMenu',on)
  $('bellIndex').setAttribute('aria-expanded',String(on))
  rearm()
 }
 function toggle(){if(screen==='home')openAt(time);else if(playing)pause();else run()}
 function jump(s){const on=playing;pause();draw(s);if(on&&time<duration-.05)run()}
 function compare(){
  before=screen;pause();present('mirror')
  pick[0].value=chapter>0&&eras[chapter]&&eras[chapter]!==2026?eras[chapter]:1984
  pick[1].value=2026;slider.value=50
  mirror.style.setProperty('--boundary','50%')
  sizePair()
 }
 function sizePair(){
  engine.size(false)
  setView(0);setView(1)
 }
 function setView(i){
  // Both eras share one camera, including the historical shift of the gate.
  const year=+pick[i].value,r=views[i]
  const shifted=pick.some(s=>+s.value===1930)
  const yaw=shifted?-2.114:-1.857
  const fov=innerWidth<innerHeight?(shifted?58:40):(shifted?43:34)
  $('bellTip').textContent=shifted?'大夏校门偏南，拖动中线对照':'切换年份，左右拖动分界线'
  engine.time(0);engine.draw({year,x:435.5,y:101.3,z:1.82,yaw,pitch:.118,fov})
  r.width=world.width;r.height=world.height
  r.getContext('2d').drawImage(world,0,0)
  $('bellRoam').href='?spot=gate&year='+pick[1].value+'&versus='+pick[0].value+'&return=bell'+resumeAt(time)
 }
 function back(){
  if(before==='home'){home();return}
  present('player');movieSize();draw(time)
 }
 for(const [i,s] of pick.entries())s.onchange=()=>{
  if(pick[0].value===pick[1].value)pick[1-i].value=s.value==='2026'?'1984':'2026'
  slider.value=pick[1].value==='1930'?17:50
  slider.oninput()
  sizePair()
 }
 slider.oninput=()=>mirror.style.setProperty('--boundary',slider.value+'%')
 $('bellBack').onclick=back
 for(const b of root.querySelectorAll('[data-compare]'))b.onclick=compare
 for(const b of buttons)b.onclick=()=>openAt(marks[+b.dataset.chapter])
 $('bellStart').onclick=toggle
 $('bellPlay').onclick=toggle
 $('bellTouch').onclick=()=>{
  if(root.classList.contains('bellMenu'))toggleList(false)
  else if(root.classList.contains('bellQuiet'))rearm()
  else toggle()
 }
 $('bellHome').onclick=()=>home()
 $('bellIndex').onclick=()=>{
  if(!root.classList.contains('bellMenu'))pause()
  toggleList(!root.classList.contains('bellMenu'))
 }
 $('bellSound').onclick=()=>{
  audio.muted=!audio.muted
  $('bellSound').innerHTML=icon(audio.muted?'silent':'volume')
  $('bellSound').setAttribute('aria-label',audio.muted?'打开声音':'静音')
 }
 $('bellCC').onclick=()=>{cc=!cc;$('bellCC').setAttribute('aria-pressed',String(cc));draw(time)}
 if(!document.fullscreenEnabled)$('bellExpand').hidden=true
 $('bellExpand').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen()}
  catch{notify('当前浏览器不支持全屏播放。')}
 }
 seek.onpointerdown=()=>{drag=true;runAfter=playing;pause()}
 seek.oninput=()=>{
  if(!drag){jump(+seek.value);return}
  if(!seekID)seekID=requestAnimationFrame(()=>{seekID=0;draw(+seek.value)})
 }
 const release=()=>{
  if(!drag)return
  drag=false;pause();draw(+seek.value);if(runAfter&&time<duration-.05)run()
 }
 window.addEventListener('pointerup',release)
 window.addEventListener('pointercancel',release)
 window.addEventListener('blur',()=>{if(drag){runAfter=false;release()}})
 player.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')rearm()})
 player.addEventListener('focusin',rearm)
 player.addEventListener('pointerdown',e=>{if(e.target!==$('bellTouch'))rearm()})
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  if(e.key==='Escape'){
   if(screen==='mirror')back()
   else if(root.classList.contains('bellMenu'))toggleList(false)
   else if(screen==='player')home()
   return
  }
  if(screen==='mirror')return
  if(e.key===' '){
   if(e.target.matches('button:focus-visible,a:focus-visible'))return
   e.preventDefault();if(!e.repeat)toggle()
  }
  if(screen!=='player')return
  rearm()
  if(e.target===seek&&['Home','End'].includes(e.key))return
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();jump(time+(e.key==='ArrowLeft'?-5:5))}
  if(e.key.toLowerCase()==='c')$('bellCC').click()
  if(e.key.toLowerCase()==='m')$('bellSound').click()
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause()})
 window.addEventListener('pagehide',pause)
 window.addEventListener('resize',()=>{
  if(screen==='home')cover()
  else if(screen==='mirror')sizePair()
  else{movieSize();draw(time);rearm()}
 })
 const resume=Number(new URLSearchParams(location.search).get('resume'))
 if(resume>0&&resume<duration){
  present('player');movieSize();draw(resume);updateToggle()
 }else home()
}
