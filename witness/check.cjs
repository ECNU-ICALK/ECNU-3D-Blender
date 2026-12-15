// SPDX-License-Identifier: MIT
// node check.cjs [local HTML path | URL]. Optional OUT3 and SHOTS_DIR.
const {chromium}=require('playwright-core'),path=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict')
const local=path.join(process.env.OUT3||__dirname,'ECNU-Witness.html')
const target=process.argv[2]||(fs.existsSync(local)?local:path.join(__dirname,'index.html'))
const url=/^(?:file|https?):/.test(target)?target:pathToFileURL(path.resolve(target)).href
const remote=!url.startsWith('file:')
const dir=process.env.SHOTS_DIR
const release='https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/witness-album-2026-12-15/'
const ext=['.mp4','-Share.mp4','-Study.blend','-Source.zip','-Score.wav','.srt','.jpg','.html']
const points=[0, 429, 1050, 1611, 1940, 2326, 2847, 3359, 4079, 4484, 4916, 5646, 6269]
async function main(){
 const b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-first-run','--disable-background-networking']})
 try{
   const p=await b.newPage({viewport:{width:1360,height:890},reducedMotion:'reduce'})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message.slice(0,240)))
   const wait=(fn,arg)=>p.waitForFunction(fn,arg,{timeout:55000})
   await p.goto(url,{waitUntil:'domcontentloaded',timeout:65000})
   await wait(()=>document.querySelectorAll('#list button').length===13)
   const ui=await p.evaluate(()=>({
     points:[...document.querySelectorAll('#list button')].map(b=>+b.dataset.frame),
     urls:[...document.querySelectorAll('a[download]')].map(a=>a.href),
     current:document.querySelector('video').src
   }))
   assert.deepEqual(ui.points,points)
   for(const suffix of ext)assert(ui.urls.includes((remote?release:new URL('.',url).href)+'ECNU-Witness'+suffix),'Missing link '+suffix)
   assert(ui.current.endsWith('ECNU-Witness-Share.mp4'),'720p should load first')
   await p.evaluate(()=>Promise.all([...document.querySelectorAll('.photo img')].map(img=>img.decode())))
   assert(await p.evaluate(()=>[...document.querySelectorAll('.photo img')].length===3&&[...document.querySelectorAll('.photo img')].every(n=>n.naturalWidth===960&&n.naturalHeight===540&&n.src.startsWith('data:image/webp;base64,'))))
   if(dir)fs.mkdirSync(dir,{recursive:true})
   for(const width of [1360,1024,920,810,390,320]){
     await p.setViewportSize({width,height:870})
     await wait(w=>document.documentElement.clientWidth===w&&document.getElementById('chapters').open===(w>910),width)
     const state=await p.evaluate(()=>[document.documentElement.scrollWidth<=innerWidth,document.querySelector('#chapters').open])
     assert.deepEqual(state,[true,width>910],'Layout width '+width)
     if(dir&&[1360,390].includes(width)){
       await p.setViewportSize({width,height:await p.evaluate(()=>document.documentElement.scrollHeight)})
       await p.waitForTimeout(180)
       await p.screenshot({path:path.join(dir,'witness-'+width+'.jpg'),quality:89})
     }
   }
   await p.locator('#t55').click()
   for(const [key,id]of [['ArrowRight','t90'],['ArrowRight','tnow'],['ArrowRight','t55'],['ArrowLeft','tnow'],['Home','t55'],['End','tnow']]){
     await p.keyboard.press(key)
     assert.equal(await p.evaluate(()=>document.querySelector('[role=tab][aria-selected=true]').id),id)
     assert.equal(await p.evaluate(()=>document.activeElement.id),id)
     assert.equal(await p.locator('.photo img:visible').count(),1)
   }
   await p.locator('#t90').click()
   assert.equal(await p.locator('#picture').getAttribute('aria-labelledby'),'t90')
   console.log('OK 13 chapters, 8 downloads, 6 viewport widths, 3 embedded images, keyboard and click')
   await wait(()=>v.readyState>=1)
   const duration=await p.evaluate(()=>v.duration)
   if(!process.env.WITNESS_FIXTURE)assert(Math.abs(duration-7152/24)<.35,'Unexpected length '+duration)
   assert.equal(await p.evaluate(()=>v.videoWidth),1280)
   await p.click('#start')
   await wait(()=>!v.paused&&v.currentTime>.1)
   async function chapter(i){
     if(!await p.evaluate(()=>chapters.open))await p.click('summary')
     await p.locator('#list button').nth(i).click()
     await wait(([i,t])=>v.readyState>=2&&!v.paused&&v.currentTime>t+.06&&v.currentTime<t+4&&selected===i,[i,points[i]/24])
   }
   await chapter(4)
   assert(await p.locator('#context').textContent())
   const photographs=[1940, 3632, 6445]
   for(const i of (remote?[1]:[0,1,2])){
     await p.locator('[role=tab]').nth(i).click()
     await p.click('#scene')
     await wait(t=>v.readyState>=2&&!v.paused&&v.currentTime>t+.06&&v.currentTime<t+5,photographs[i]/24)
   }
   console.log('OK photo links and chapter notes')
   const before=await p.evaluate(()=>v.currentTime)
   await p.click('#hd')
   await wait(t=>v.videoWidth===1920&&v.readyState>=2&&!v.paused&&v.currentTime>t-.1&&v.currentTime<t+5,before)
   await p.evaluate(()=>v.pause())
   const paused=await p.evaluate(()=>v.currentTime)
   await p.click('#compact')
   await wait(t=>v.readyState>=2&&v.videoWidth===1280&&v.paused&&Math.abs(v.currentTime-t)<.2,paused)
   console.log('OK 720p to 1080p while playing, back to 720p while paused')
   await p.setViewportSize({width:1360,height:890})
   await wait(()=>chapters.open)
   if(!remote)for(let i=0;i<13;i++)await chapter(i)
   else {await chapter(7);await chapter(12)}
   await p.evaluate(()=>v.pause())
   assert(!await p.locator('#notice').isVisible())
   assert.deepEqual(errors,[])
   console.log('OK chapter seeks, video duration',duration.toFixed(3))
 }finally{await b.close()}
}
main().catch(e=>{console.error(e.stack.slice(0,480));process.exitCode=1})
