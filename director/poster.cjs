// node poster.cjs ECNU-Bell.html covers
// npm install --no-save playwright-core
// CHROME can point to a local Chrome/Chromium executable. No network requests.
'use strict'
const {chromium}=require('playwright-core')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')

async function poster({portrait}) {
  const [w,h]=portrait?[1080,1920]:[1920,1080]
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const g=canvas.getContext('2d',{alpha:false})
  const {world,engine,frameAt}=window.river
  engine.size(false,[w,h])

  // The same guide and bookmark as in the last scene, photographed from
  // the opening view of the gate. Each aspect has its own view frustum.
  const t=89.035, p=frameAt(t), a=p.hero
  const camera=portrait
    ? {beta:-.010,head:.345,range:1.99,lift:1.466,tilt:.261,fov:33,turn:-.223,blur:.236}
    : {beta:.198,head:.661,range:2.465,lift:1.351,tilt:.124,fov:32,turn:-.183,blur:.290}
  const forward=-Math.PI+.286+camera.beta
  const yaw=Math.PI/2-forward
  const half=Math.tan(camera.fov*Math.PI/360)*(portrait?1.72:1)
  const ray=forward-Math.atan((2*camera.head-1)*half*w/h)
  Object.assign(p,{x:437.36,y:102.68,z:camera.lift,fov:camera.fov,atmosphere:.03,
                   focus:camera.range,aperture:camera.blur})
  a.x=p.x+camera.range*Math.cos(ray)
  a.y=p.y+camera.range*Math.sin(ray)
  a.heading=ray+camera.turn

  // Warm side light and a narrow edge on the red fabric. All light sources
  // affect the actual 3D geometry before projection.
  const lamps=engine.scene.children.filter(o=>o.isDirectionalLight)
  const fill=lamps.at(-1),rim=lamps.at(-2)
  fill.intensity=2.45;rim.intensity=2.45
  const side=fill.clone()
  side.position.set(2.3,5.5,3.6)
  side.intensity=3.7;side.visible=true
  engine.scene.add(side)
  try {
    // Subpixel antialiasing with the performance frozen between samples.
    for(const [i,[x,y]] of [[-.125,-.375],[.375,-.125],[.125,.375],[-.375,.125]].entries()){
      p.yaw=yaw+x*2*half/h
      p.pitch=camera.tilt+y*2*half/h
      engine.time(t);engine.draw(p)
      g.globalAlpha=1/(i+1)
      g.drawImage(world,0,0,w,h)
    }
  } finally { engine.scene.remove(side);g.globalAlpha=1 }
  function wash(gradient, stops){
    for(const [at,c] of stops)gradient.addColorStop(at,c)
    g.fillStyle=gradient;g.fillRect(0,0,w,h)
  }
  // A warm highlight on the arch, deeper blue shadows in the foreground.
  g.globalCompositeOperation='soft-light'
  wash(g.createLinearGradient(0,0,w*.2,h),[[0,'#93a6c9'],[.37,'#d99c5c8b'],[.67,'#cf94576b'],[1,'#1d4261b7']])
  g.globalCompositeOperation='screen'
  const cx=portrait?w*.84:w*.85,cy=portrait?h*.36:h*.13
  wash(g.createRadialGradient(cx,cy,5,cx,cy,portrait?754:635),[[0,'#ffcc8358'],[.38,'#ffe3a626'],[1,'#ffca6900']])
  g.globalCompositeOperation='source-over'
  wash(g.createLinearGradient(0,h,0,h*.69),[[0,'#06111f81'],[.4,'#0c23302a'],[1,'#1e253000']])
  if(portrait){
    wash(g.createLinearGradient(0,0,0,917),[[0,'#0e2538ed'],[.24,'#12334fbd'],[.58,'#1a425f8d'],[.82,'#30577a1a'],[1,'#344e6200']])
  }else{
    wash(g.createLinearGradient(0,0,1142,90),[[0,'#0a1d2ef9'],[.32,'#0a2234e5'],[.615,'#0a2034b2'],[.87,'#0c1e3136'],[1,'#172d4000']])
  }

  const serif='"Songti SC","STSong","Noto Serif CJK SC","Noto Serif SC","SimSun",serif'
  const sans='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
  function letters(str,x,y,px,space,font,tint,weight){
    g.save()
    g.font=weight+' '+px+'px '+font
    g.fillStyle=tint;g.textAlign='center';g.textBaseline='alphabetic'
    g.shadowColor='#0315246d';g.shadowBlur=12;g.shadowOffsetY=4
    const chars=Array.from(str)
    let i=0
    for(const ch of chars){g.fillText(ch,x+i*(px+space),y);i++}
    g.restore()
  }
  // Ribbon in two tapered folds, echoing the bookmark woven into the bag.
  function ribbon(x,y,scale){
    g.save();g.translate(x,y);g.scale(scale,scale)
    const sat=g.createLinearGradient(0,0,348,0)
    for(const [a,b] of [[0,'#a12b34'],[.18,'#ef5d4c'],[.37,'#ff8563'],[.57,'#c2273c'],[.89,'#ef5046'],[1,'#c62938']])sat.addColorStop(a,b)
    g.fillStyle=sat
    g.beginPath();g.moveTo(0,2)
    g.bezierCurveTo(124,-31,223,29,353,-14)
    g.lineTo(340,-4);g.lineTo(355,2)
    g.bezierCurveTo(242,37,135,-25,0,4)
    g.closePath();g.fill()
    g.restore()
  }
  const ivory='#fff9e9',amber='#ffe8bb'
  if(portrait){
    letters('华东师范大学·中北校区',280,159,42,10,sans,amber,500)
    letters('这一程',294,361,178,8,serif,ivory,800)
    letters('，',831,363,164,0,serif,ivory,800)
    letters('我带你',409,582,187,9,serif,ivory,800)
    ribbon(342,644,1.04)
  }else{
    letters('华东师范大学·中北校区',188,270,41,10,sans,amber,500)
    letters('这一程',237,511,186,10,serif,ivory,800)
    letters('，',803,513,172,0,serif,ivory,800)
    letters('我带你',312,751,196,12,serif,ivory,800)
    ribbon(201,836,1.48)
  }
  const result=canvas.toDataURL('image/jpeg',.965).split(',')[1]
  const mini=document.createElement('canvas')
  mini.width=w/2;mini.height=h/2
  const q=mini.getContext('2d')
  q.imageSmoothingQuality='high';q.drawImage(canvas,0,0,w/2,h/2)
  return {result,preview:mini.toDataURL('image/jpeg',.935).split(',')[1]}
}

async function run(){
  const [src='ECNU-Bell.html',out='covers']=process.argv.slice(2)
  fs.accessSync(src,fs.constants.R_OK)
  fs.mkdirSync(out,{recursive:true})
  const browser=await chromium.launch({
    executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless:true,args:['--no-first-run','--enable-unsafe-swiftshader','--disable-background-networking']
  })
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
    page.on('pageerror',e=>console.error(e.message))
    await page.goto(pathToFileURL(src).href+'?studio&bell&full',{timeout:100000})
    await page.waitForFunction(()=>window.river?.frameAt,null,{timeout:90000})
    await page.evaluate(()=>document.fonts.ready.then(()=>true))
    for(const portrait of [false,true]){
      const {result,preview}=await page.evaluate(poster,{portrait})
      const base=path.join(out,'ECNU-Bell-'+(portrait?'Mobile':'Poster'))
      fs.writeFileSync(base+'.jpg',Buffer.from(result,'base64'))
      fs.writeFileSync(base+'-preview.jpg',Buffer.from(preview,'base64'))
      console.log(base+'.jpg')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
