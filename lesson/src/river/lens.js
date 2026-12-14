import {flightAt} from './lesson.js'

// Each pair shares one camera and two real model epochs. The times point into
// the film's camera path. Never use the date of an event as a mesh version.
export const views = [
  {id:'gate', place:'中山北路校门', before:1984, after:2026, time:313, listen:304, event:25,
    title:'四根门柱，变成了一道拱',
    text:'1984 年国庆，灯笼挂在四柱门下。1994 年新拱门建成，2021 年修缮时拆去了门楣上的金属网架。'},
  {id:'hall', place:'思群堂', before:1930, after:1951, time:454.2, listen:55, event:8, source:'https://70.ecnu.edu.cn/info/1042/1977.htm',
    title:'草坪西侧，多了一座礼堂',
    text:'1946 年，大夏大学师生回迁上海。五年后，华东师范大学的成立典礼就在思群堂举行。'},
  {id:'west', place:'河西三馆', before:1946, after:1956, time:151, listen:143, event:12, source:'https://www.ecnu.edu.cn/info/1095/58394.htm',
    title:'越过河，望向华夏路尽头',
    text:'把目光放在路的西端。20 世纪 50 年代，河西陆续建起理科教学楼，三馆围合出一片新的校园。'},
  {id:'library', place:'逸夫图书馆', before:1984, after:1995, time:291, listen:271, event:23,
    title:'一本书，在河东有了新家',
    text:'图书馆最初借用群贤堂的教室。1989 年，逸夫图书馆落成。站在同一处，看看屋顶怎样越过树梢。'},
  {id:'science', place:'理科大楼', before:1995, after:2026, time:342, listen:337, event:27,
    title:'两座塔楼，改变了河西的天际线',
    text:'2004 年，物理系和电子科学技术系从物理楼迁入理科大楼。今天，计算机学院也在理科大楼。地图上另有一栋计算机楼。'},
  {id:'river', place:'中北全景', before:1930, after:2026, time:0, listen:0, event:2,
    title:'丽娃河还在这里',
    text:'1930 年，大夏大学迁入中山路校舍。循着河道看两岸，找找群贤堂、通向河西的路和今天的理科大楼。'}
]

const clamp = n => Math.max(0, Math.min(100,n))
const number = i => String(i+1).padStart(2,'0')
export function createLens({root,world,engine,events,back,walk,listen}) {
  const parent=document.createElement('section')
  parent.id='lens';parent.hidden=true
  parent.setAttribute('aria-label','时光对照')
  parent.innerHTML=`
    <canvas aria-hidden="true"></canvas>
    <div class="lensTint"></div>
    <div class="seam"><b aria-hidden="true">‹　›</b></div>
    <input type="range" min="0" max="100" step="1" value="50" aria-label="拖动分界线，对照两个年代">
    <div class="lensNav"><button id="lensBack">‹　回到片头</button><button id="lensPlay" aria-pressed="false">▷　六处连看</button><button id="lensShare">复制链接　↗</button></div>
    <div class="lensDates"><div><strong></strong><span>年</span></div><div><strong></strong><span>年</span></div></div>
    <div class="lensDock"><div class="lensInfo">
      <div><small></small><h2></h2><p></p></div>
      <div class="lensActions"><button id="lensListen">听这段故事</button><button id="lensWalk">在这里漫步　↗</button></div>
    </div>
    <div id="lensStops" role="group" aria-label="选择对照地点"></div>
    <div class="lensNote"><span>拖动中线看变化　·　建筑和植被含推定</span><a target="_blank" rel="noreferrer">查阅史料 ↗</a></div>
    </div>`
  root.append(parent)
  const q=s=>parent.querySelector(s)
  const slide=q('input'),canvas=q('canvas'),ctx=canvas.getContext('2d',{alpha:false})
  let index=0, raf=0, flash=0, cycling=false, cursor=0, tick=0, total=0
  const stops=views.map(({place},i)=>{
    const b=document.createElement('button')
    b.innerHTML='<span>'+number(i)+'</span>'+place
    b.onclick=()=>open(i)
    q('#lensStops').append(b)
    return b
  })
  function update(percent){
    const t=clamp(Math.round(percent))
    slide.value=t
    parent.style.setProperty('--split',t+'%')
    parent.classList.toggle('allEarlier',t>91);parent.classList.toggle('allLater',t<9)
    const {before,after}=views[index]
    slide.setAttribute('aria-valuetext',before+' 年 '+t+'%，'+after+' 年 '+(100-t)+'%')
  }
  function resize(){
    if(parent.hidden)return
    const {before,after,time}=views[index]
    const p=flightAt(time)
    engine.time(time)
    // Freeze both sides on the same tick, including the water and passers-by.
    canvas.width=world.width;canvas.height=world.height
    engine.draw({...p,year:before,t:time})
    ctx.drawImage(world,0,0)
    engine.draw({...p,year:after,t:time})
  }
  function open(i=0,pos,advance=false){
    if(!advance)pause()
    index=i
    const v=views[i]
    parent.hidden=false
    root.classList.add('lensMode')
    q('small').textContent=number(i)+'　/　'+v.place
    q('h2').textContent=v.title
    q('p').textContent=v.text
    q('a').href=v.source||events[v.event].url
    q('#lensListen').textContent=i===5?'从片头听起':'听这段故事'
    q('#lensShare').textContent='复制链接　↗'
    q('#lensShare').hidden=location.protocol==='file:'
    parent.querySelectorAll('strong').forEach((n,k)=>n.textContent=k?v.after:v.before)
    stops.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
    resize()
    cancelAnimationFrame(raf)
    if(pos!=null||matchMedia('(prefers-reduced-motion:reduce)').matches)update(pos??50)
    else {
      const start=performance.now()
      function glide(now){
        const t=Math.min(1,(now-start)/1480)
        update(50+46*(1-t)**3)
        if(t<1)raf=requestAnimationFrame(glide)
      }
      glide(start)
    }
    if(!parent.contains(document.activeElement))slide.focus({preventScroll:true})
  }
  function pause(){
    cycling=false
    cancelAnimationFrame(raf)
    q('#lensPlay').setAttribute('aria-pressed','false')
    q('#lensPlay').textContent='▷　六处连看'
  }
  function sweep(now){
    if(!cycling)return
    // Count only visible time. A hidden tab must not skip the next station.
    if(tick && !document.hidden)cursor+=Math.min(100,now-tick)
    tick=now
    const ease=t=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,t)))
    if(cursor<6900)update(100-100*ease((cursor-1350)/4250))
    else update(50*ease((cursor-6900)/950))
    if(cursor>=8200){
      if(++total===views.length){pause();return}
      cursor=tick=0;open((index+1)%views.length,100,true)
    }
    raf=requestAnimationFrame(sweep)
  }
  function toggle(){
    if(cycling){pause();return}
    cancelAnimationFrame(raf)
    q('#lensPlay').setAttribute('aria-pressed','true')
    q('#lensPlay').textContent='Ⅱ　暂停连看'
    total=tick=cursor=0;cycling=true
    raf=requestAnimationFrame(sweep)
  }
  q('#lensPlay').onclick=toggle
  function hide(){
    pause()
    cancelAnimationFrame(raf);clearTimeout(flash)
    parent.hidden=true;root.classList.remove('lensMode')
    canvas.width=canvas.height=1
  }
  function close(){hide();back()}
  function key(e){
    if(e.key==='Escape')close()
    if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)toggle()}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault()
      open((index+(e.key==='ArrowDown'?1:-1)+views.length)%views.length)
    }
  }
  slide.onpointerdown=pause
  slide.oninput=()=>{pause();update(+slide.value)}
  q('#lensBack').onclick=close
  q('#lensWalk').onclick=()=>{
    const v=views[index]
    hide();walk({...flightAt(v.time),year:v.after},v.before,+slide.value)
  }
  q('#lensListen').onclick=()=>{
    hide();listen(views[index].listen)
  }
  q('#lensShare').onclick=async()=>{
    pause()
    const url=new URL(location.href)
    url.search='';url.hash=''
    url.searchParams.set('lens',views[index].id)
    url.searchParams.set('cut',slide.value)
    try {
      await navigator.clipboard.writeText(url.href)
      q('#lensShare').textContent='已复制链接 ✓'
      clearTimeout(flash);flash=setTimeout(()=>q('#lensShare').textContent='复制链接　↗',2200)
    } catch { window.prompt('复制这个机位的链接',url.href) }
  }
  return {get active(){return !parent.hidden},open,resize,key,hide}
}
