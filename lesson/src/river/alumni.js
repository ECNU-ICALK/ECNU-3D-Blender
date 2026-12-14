import {director,places,titles,voices} from './short.js'
import {createCard} from './postcard.js'

const names=['毕业合影','手抄卡片','造机小组','国庆舞步','校门口见','两座校园','再走一圈','没举的手']
const arrow='<span aria-hidden="true">↗</span>'
const clock=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
export function reunion({engine,art,root,world,music,quit,walk}){
 const el=document.createElement('div')
 el.id='reunion';el.hidden=true
 root.append(el)
 const q=s=>el.querySelector(s)
 el.innerHTML=`
  <div class="homeShade"></div>
  <div class="alBar">
    <button class="identity" aria-label="回到校友短片封面"><svg width="46" height="28" viewBox="0 0 54 32" stroke="currentColor" fill="none" stroke-width="1.7" aria-hidden="true"><path d="M1 26h5V7h6v19h3a12 12 0 0 1 24 0h3V7h6v19h5M12 14Q27 -2 42 14M3 30h48M6 3h6m30 0h6"/></svg> 丽娃河畔 <b>华东师范大学</b></button>
    <button class="visit">进入三维校园 ${arrow}</button>
  </div>
  <div class="alIntro">
   <div class="eyeline">中北校区　/　校友记忆短片</div>
   <h1>同学，<br>这边<span>！</span></h1>
   <p><span>第一次进校门，<br></span>还记得是谁接过了你的行李吗？</p>
   <button class="cta watch"><svg width="14" height="18" viewBox="0 0 14 18" aria-hidden="true"><path d="M1 1L13 9L1 17Z" fill="currentColor"/></svg> 从头看 <i>01:24</i></button>
  </div>
  <div class="alDates">
   <div class="dateline"><span>选一个年代，听一段回忆</span><small>三维演绎　·　虚构对白　·　合成配音</small></div>
   <div class="eraTabs"></div>
  </div>
  <section class="alScreen" hidden>
   <div class="alDate"><b></b><span></span></div>
   <div class="screenLines" aria-live="polite"></div>
   <div class="alPlayer">
    <button class="pp" aria-label="暂停">Ⅱ</button><span class="at"></span>
    <input class="alSeek" type="range" step=".01" min="0" max="84" aria-label="短片进度"/>
    <button class="volume">有声</button><button class="skip">写卡片</button>
   </div>
   <div class="reply" hidden>
    <div class="eyeline">报到的日子，校门口</div>
    <h2>这一次，轮到你了。</h2>
    <button class="cta respond">同学，这边！ <span>→</span></button>
   </div>
  </section>
  <section class="alMemory" hidden>
   <div class="eyeline"></div><h2></h2>
   <p class="detail"></p>
   <div class="memActions"><button class="cta old">写给老同学</button><button class="walk">去这里走走 ${arrow}</button><button class="replay">重听这段</button></div>
   <a class="alSource" target="_blank" rel="noreferrer">查看史料 ↗</a>
  </section>
  <section class="alFinal" hidden>
    <div class="eyeline">华东师范大学　/　中北校区</div>
    <h2>后来，<br>我也伸出了手。</h2>
    <p>一次试讲，一封回信，或是多等十分钟。<br>新同学来找你，你愿意陪着做哪件事？</p>
    <div class="memActions"><button class="cta next">写给新同学</button><button class="alSend">约老同学回来</button><button class="again">再看一次</button></div>
  </section>
  <section class="alPaper" hidden>
    <div class="paperBody">
     <div class="paperForm">
      <button class="back">‹　返回</button>
      <div class="eyeline">丽娃河畔　 /　 留一张明信片</div>
      <h2>这一次，换你来说。</h2>
      <div class="alFor"><button data-old>给老同学</button><button data-new>给新同学</button></div>
      <label class="write"><span>想说的话 <i data-count></i></span><textarea maxlength="68" rows="4" aria-label="想说的话"></textarea></label>
      <div class="sign"><label>入学年份<select aria-label="入学年份"></select></label><label>署名（选填）<input name="from" maxlength="12" placeholder="名字或昵称"/></label></div>
      <div class="saveRow"><button class="cta" data-save>保存明信片 ↓</button><button class="changePic">换张画面 ↻</button></div>
      <small role="status"></small><small>文字可改，仅在本页生成。图片由你自己保存和转发。</small>
     </div>
     <div class="cardPreview"><canvas aria-label="明信片预览" width="1200" height="1500"></canvas><img hidden alt="明信片保存图"/></div>
    </div>
  </section>`
 const card=createCard(q('.alPaper'))
 let draw,frameRequest=0,shown=0,previous=0,mode='cover',last=0,cur=0,part=-1,choice=4,freeze=0
 let lo=0,hi=84,answered=false,paused=true,muted=false,was='',oldChoice=4,kind=0
 const soundtrack=new Audio(music.startsWith('blob:')?music:'data:audio/mp4;base64,'+music)
 soundtrack.preload='auto'
 const tabs=places.map((entry,i)=>{
   const b=document.createElement('button')
   b.innerHTML='<span>'+entry[2].slice(0,4)+'<i>年代</i></span><strong>'+names[i]+'</strong>'
   b.onclick=()=>{choice=i;start(i)}
   q('.eraTabs').append(b)
   return b
 })
 const is=tag=>mode===tag
 function paint(n){
   shown=Math.max(0,Math.min(n,83.99))
   draw??=director(engine,art)
   draw(shown)
 }
 function set(view){
   mode=view;el.dataset.state=view
   for(const [s,on]of Object.entries({alIntro:is('cover'),alDates:is('cover')||is('memory'),alMemory:is('memory'),alScreen:is('playing')||is('reply'),alFinal:is('final'),alPaper:is('card'),reply:is('reply'),alBar:!is('card'),alPlayer:is('playing'),screenLines:is('playing'),alDate:is('playing')}))q('.'+s).hidden=!on
   tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===choice&&is('memory'))))
   if(is('playing')||is('reply')){
    q('.visit').textContent='退出短片　×'
   }else q('.visit').innerHTML='进入三维校园 '+arrow
 }
 function stop(){
   paused=true;soundtrack.pause();cancelAnimationFrame(frameRequest)
   q('.pp').textContent='▶';q('.pp').setAttribute('aria-label','播放')
 }
 function hide(){
   stop();el.hidden=true;root.classList.remove('alumniActive')
 }
 function enter(i=-1){
   stop();root.classList.add('alumniActive');el.hidden=false
   if(i>=0){choice=i;memory();return}
   set('cover');paint(83.5)
 }
 function memory(){
   stop();set('memory')
   const [question,where,decade,t,,url,fact]=places[choice]
   q('.alMemory .eyeline').textContent=decade+'　 /　'+where
   q('.alMemory h2').textContent=question
   q('.alMemory .detail').textContent=fact
   q('.alSource').href=url
   paint(t)
 }
 function final(){
   stop();set('final');paint(83.8)
 }
 function render(){
   paint(cur)
   const k=Math.min(11,Math.floor(cur/7))
   const before=k===5&&cur<38.38
   q('.alDate b').textContent=before?'1984':titles[k][0]
   q('.alDate span').textContent=before?'中山北路 · 四柱校门':titles[k][1]
   const words=voices.find(([a,b])=>cur>=a&&cur<b)?.[2]||''
   if(q('.screenLines').textContent!==words)q('.screenLines').textContent=words
   q('.alSeek').value=cur;q('.alSeek').style.setProperty('--pct',100*(cur-lo)/(hi-lo)+'%')
   q('.at').textContent=clock(cur-lo)+' / '+clock(hi-lo)
 }
 function tick(n){
  if(paused||!is('playing'))return
  if(soundtrack.error){cur+=Math.min(.2,(n-previous)/1000)}
  else cur=soundtrack.currentTime
  previous=n
  if(part<0&&cur>=74.78&&!answered){stop();cur=74.78;paint(74.76);set('reply');q('.respond').focus({preventScroll:true});return}
  if(cur>=hi-.015||soundtrack.ended){if(part>=0)memory();else final();return}
  if(n-last>=(engine.low?33:24)){last=n;render()}
  frameRequest=requestAnimationFrame(tick)
 }
 function run(){
   cancelAnimationFrame(frameRequest);previous=performance.now();paused=false
   q('.pp').textContent='Ⅱ';q('.pp').setAttribute('aria-label','暂停')
   if(!soundtrack.error)soundtrack.play().catch(e=>{
    if(e.name!=='AbortError'&&!paused){stop();q('.screenLines').textContent='轻点播放，继续旅程。'}
   })
   frameRequest=requestAnimationFrame(tick)
 }
 function start(i){
   stop();part=i;answered=false
   lo=i<0?0:7*(i+1);hi=i<0?84:lo+7
   cur=lo;set('playing');q('.alSeek').min=lo;q('.alSeek').max=hi;q('.alSeek').step='.01'
   soundtrack.currentTime=cur
   render();run()
 }
 function respond(){
   if(!is('reply'))return
   answered=true;cur=74.8;set('playing')
   soundtrack.currentTime=cur;render();run()
 }
 function toggle(){if(paused)run();else stop()}
 function snap(i){
   const image=document.createElement('canvas')
   const t=places[i][3]
   engine.size(false,[1344,754])
   try{
    paint(t)
    image.width=world.width; image.height=world.height
    image.getContext('2d').drawImage(world,0,0)
   }finally{engine.size();paint(t)}
   return image
 }
 function write(next){
   was=mode;freeze=shown;oldChoice=choice;kind=next
   if(is('final')&&next)choice=7
   if(is('playing'))choice=part>=0?part:Math.max(0,Math.min(7,Math.floor(cur/7)-1))
   stop();set('card')
   card.open(choice,kind,snap(choice));q('.alPaper').scrollTop=0
 }
 function closeCard(){
   choice=oldChoice;set(was);paint(freeze)
   if(is('playing')){render();q('.pp').focus({preventScroll:true})}
 }
 q('.alFor').addEventListener('click',e=>{if(e.target.matches('button'))kind=+e.target.hasAttribute('data-new')})
 q('.changePic').onclick=()=>{choice=(choice+1)%8;card.open(choice,kind,snap(choice),true)}
 q('.back').onclick=closeCard
 q('.visit').onclick=()=>{
  if(is('playing')||is('reply')){if(part>=0)memory();else enter();return}
  hide();quit()
 }
 q('.watch').onclick=q('.again').onclick=()=>start(-1)
 q('.identity').onclick=()=>enter()
 q('.old').onclick=q('.alSend').onclick=()=>write(0)
 q('.skip').onclick=q('.next').onclick=()=>write(1)
 q('.walk').onclick=()=>{hide();walk(choice,places[choice][4])}
 q('.respond').onclick=respond
 q('.replay').onclick=()=>start(choice)
 q('.pp').onclick=toggle
 q('.volume').onclick=()=>{muted=!muted;soundtrack.muted=muted;q('.volume').textContent=muted?'静音':'有声'}
 q('.alSeek').oninput=e=>{
   cur=+e.target.value;answered=cur>74.78
   soundtrack.currentTime=cur;render()
 }
 function key(e){
   if(el.hidden||e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return
   if(e.key==='Escape'){if(is('card'))closeCard();else if(is('cover'))q('.visit').click();else enter();return}
   if(e.target.closest('input,select,textarea,button,a'))return
   if(e.key===' '&&!e.repeat){e.preventDefault();if(is('playing'))toggle();else if(is('cover'))start(-1)}
 }
 document.addEventListener('visibilitychange',()=>{if(!el.hidden&&document.hidden&&is('playing'))stop()})
 return {get active(){return !el.hidden},enter,key,resize(){if(!el.hidden)paint(shown)}}
}
