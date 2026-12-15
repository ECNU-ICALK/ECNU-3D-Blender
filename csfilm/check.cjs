// SPDX-License-Identifier: MIT
// node check.cjs /path/to/ECNU-CS.html  OR  node check.cjs https://.../csfilm/
const {chromium}=require('playwright-core')
const path=require('node:path'),{pathToFileURL}=require('node:url')
const fs=require('node:fs'),assert=require('node:assert/strict')
const release='https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/ecnu-cs-educhat-2026-12-15/'
const arg=process.argv[2]||path.join(process.env.OUT4||path.join(__dirname,'release'),'ECNU-CS.html')
const url=/^(?:file|https?):/.test(arg)?arg:pathToFileURL(path.resolve(arg)).href
const remote=!url.startsWith('file:'),dir=process.env.SHOTS_DIR
const files=['.mp4','-Share.mp4','-Study.blend','-Source.zip','-Score.wav','.srt','.jpg','.html']
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8')
const points=[...read('chapters.txt').matchAll(/START=(\d+)/g)].map(a=>Number(a[1]))
const shots=JSON.parse(read('shots.json'))
const stories=['educhat','math','metro','dhaka','research']
const storyFrames=['educhat','math','school','dhaka','scanner'].map(id=>shots.find(s=>s.id===id).start)
async function check(){
 const b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-first-run','--disable-background-networking']})
 try{
  const p=await b.newPage({viewport:{width:1360,height:880},reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message.slice(0,210)))
  const wait=(fn,data)=>p.waitForFunction(fn,data,{timeout:55000})
  const goto=target=>p.goto(target,{waitUntil:'domcontentloaded',timeout:65000})
  await goto(url)
  await wait(n=>document.querySelectorAll('#list button').length===n,points.length)
  const ui=await p.evaluate(()=>({
   frames:[...document.querySelectorAll('#list button')].map(b=>+b.dataset.frame),
   starts:[...document.querySelectorAll('[data-at]')].map(b=>Math.round(+b.dataset.at*24)),
   stories:[...document.querySelectorAll('[data-spot]')].map(b=>b.dataset.spot),
   links:[...document.querySelectorAll('a[download]')].map(a=>a.href),
   current:document.querySelector('video').src
  }))
  assert.deepEqual(ui.frames,points)
  assert.deepEqual(ui.stories,stories)
  assert.deepEqual(ui.starts,storyFrames)
  for(const ext of files)assert(ui.links.includes((remote?release:new URL('.',url).href)+'ECNU-CS'+ext),'Missing '+ext)
  assert(ui.current.endsWith(remote?'ECNU-CS-Share.mp4':'ECNU-CS.mp4'))
  await p.evaluate(()=>Promise.all([...document.querySelectorAll('.still img')].map(img=>{img.loading='eager';return img.decode()})))
  assert.equal(await p.evaluate(()=>[...document.querySelectorAll('.still img')].filter(n=>n.naturalWidth===600&&n.naturalHeight===300).length),4)
  if(dir)fs.mkdirSync(dir,{recursive:true})
  for(const width of [1360,1024,936,930,768,676,475,390,320]){
   await p.setViewportSize({width,height:875})
   await wait(w=>document.documentElement.clientWidth===w&&chapters.open===(w>930),width)
   const dimensions=await p.evaluate(()=>[document.documentElement.scrollWidth,document.body.scrollWidth])
   assert.deepEqual(dimensions,[width,width],'Layout at '+width)
   if(dir&&[1360,390,320].includes(width)){
    await p.waitForTimeout(120)
    await p.screenshot({path:path.join(dir,'csfilm-'+width+'.jpg'),fullPage:true,quality:88})
   }
  }
  console.log('OK: 14 chapters, 4 stories + EduChat, 8 downloads, 9 viewport widths')
  assert.equal(storyFrames[0],points[11])
  assert.equal(await p.locator('#educhat a[href="https://github.com/ECNU-ICALK/EduChat"]').count(),1)
  const lamps=p.locator('#lamps button')
  const lightState=()=>lamps.evaluateAll(list=>list.map(b=>Number(b.getAttribute('aria-pressed')==='true')).join(''))
  const display=()=>p.locator('#bits').textContent()
  const equation=()=>p.locator('#equation').textContent()
  assert.deepEqual(await p.locator('.weight').allTextContents(),['128','64','32','16','8','4','2','1'])
  assert.equal(await lightState(),'00110111')
  assert.equal(await display(),'00110111')
  assert(!await p.locator('#equation').isVisible())
  await p.click('#step')
  assert.match(await p.locator('#prompt').textContent(),/相加|加起来/)
  assert(!await p.locator('#equation').isVisible())
  await p.click('#step')
  assert.equal(await equation(),'32 + 16 + 4 + 2 + 1 = 55')
  await lamps.last().click()
  assert.equal(await equation(),'32 + 16 + 4 + 2 = 54')
  await p.keyboard.press('ArrowLeft')
  await p.keyboard.press('Space')
  assert.equal(await display(),'00110100')
  assert.equal(await lightState(),'00110100')
  await p.keyboard.press('Home')
  await p.keyboard.press('Enter')
  assert.equal(await display(),'10110100')
  await p.keyboard.press('End')
  assert(await lamps.last().evaluate(b=>b===document.activeElement))
  // Walk through all possible 8-bit unsigned values, including all off and all on.
  const bad=await p.evaluate(()=>{
   const buttons=[...document.querySelectorAll('#lamps button')]
   for(let n=0;n<256;n++){
    const digits=n.toString(2).padStart(8,'0')
    buttons.forEach((b,i)=>{if(b.querySelector('.digit').textContent!==digits[i])b.click()})
    const sum=+document.querySelector('#equation').textContent.match(/\d+$/)[0]
    if(sum!==n||document.querySelector('#bits').textContent!==digits)return n
   }
   return null
  })
  assert.equal(bad,null)
  assert.equal(await equation(),'128 + 64 + 32 + 16 + 8 + 4 + 2 + 1 = 255')
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.click('#restore')
  assert.equal(await display(),'00110111')
  assert.equal(await lightState(),'00110111')
  assert(!await p.locator('#equation').isVisible())
  console.log('OK: EduChat prompts, keyboard controls, 256 sums and reset')
  assert.equal(await p.locator('#history article').count(),8)
  await p.click('#history summary')
  assert(await p.locator('#history .events').isVisible())
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.click('#history summary')
  await wait(()=>v.readyState>=1)
  const duration=await p.evaluate(()=>v.duration)
  assert(Math.abs(duration-(shots.at(-1).start+shots.at(-1).len)/24)<.1)
  assert.equal(await p.evaluate(()=>v.videoWidth),remote?1280:1920)
  await p.click('#start')
  await wait(()=>!v.paused&&v.currentTime>.1)
  async function chapter(i){
   if(!await p.evaluate(()=>chapters.open))await p.click('#chapters summary')
   await p.locator('#list button').nth(i).click()
   await wait(([i,t])=>v.readyState>=2&&!v.paused&&v.currentTime>t+.08&&v.currentTime<t+4&&selected===i,[i,points[i]/24])
  }
  await chapter(10)
  const before=await p.evaluate(()=>v.currentTime)
  await p.click(remote?'#hd':'#compact')
  await wait(([t,w])=>v.videoWidth===w&&v.readyState>=2&&!v.paused&&v.currentTime>t-.1&&v.currentTime<t+6,[before,remote?1920:1280])
  await p.evaluate(()=>v.pause())
  const paused=await p.evaluate(()=>v.currentTime)
  await p.click(remote?'#compact':'#hd')
  await wait(([t,w])=>v.readyState>=2&&v.videoWidth===w&&v.paused&&Math.abs(v.currentTime-t)<.2,[paused,remote?1280:1920])
  console.log('OK: chapter 11, resolution changes during playback and pause')
  async function story(i){
   await p.locator('[data-spot="'+stories[i]+'"]').click()
   await wait(t=>v.readyState>=2&&!v.paused&&v.currentTime>t+.08&&v.currentTime<t+4,storyFrames[i]/24)
  }
  await story(0)
  assert.equal(await p.locator('#current').textContent(), 'EduChat 会怎么问')
  await p.setViewportSize({width:1360,height:880})
  await wait(()=>chapters.open)
  if(!remote){
   for(let i=0;i<points.length;i++)await chapter(i)
   for(let i=0;i<stories.length;i++)await story(i)
  }else{await chapter(4);await story(2);await story(3)}
  await p.evaluate(()=>v.pause())
  assert(!await p.locator('#notice').isVisible())
  const deepLinks=remote?[['spot=educhat',points[11]]]:[['chapter=11',points[10]],['chapter=12',points[11]],...stories.map((s,i)=>['spot='+s,storyFrames[i]])]
  for(const [q,frame]of deepLinks){
   const u=new URL(url)
   u.search=q
   await goto(u.href)
   await wait(t=>v.readyState>=1&&Math.abs(v.currentTime-t)<.1,frame/24)
  }
  assert.deepEqual(errors,[])
  console.log('OK: story and chapter seeks, film duration '+duration.toFixed(3)+' seconds')
 }finally{await b.close()}
}
check().catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1})
