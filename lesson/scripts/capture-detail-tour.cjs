const {chromium}=require('playwright-core'),fs=require('fs'),http=require('http');
(async()=>{
 const [html='ECNU-Lesson.html',code='build/cut',lo,hi]=process.argv.slice(2);

 const list=Array.from({length:1344},(_,i)=>i/24);
 const dir=code+'/';fs.mkdirSync(code,{recursive:true});
 const file=i=>dir+String(i).padStart(5,'0')+'.jpg';
 const job=list.map((a,i)=>[i,a]).filter(([i])=>(!process.env.PROOF||[12,48,87].includes(i%96))&&i>=Number(lo||0)&&i<Number(hi||list.length)&&!fs.existsSync(file(i)));
 const hash=require('crypto').randomBytes(24).toString('hex');
 const start=Date.now();
 let saved=0;
 const srv=http.createServer((req,res)=>{
   if(req.method==='GET'&&req.url==='/'+hash+'?studio&full&raw'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':fs.statSync(html).size});fs.createReadStream(html).pipe(res);return
   }
   if(req.method==='POST'&&req.url.startsWith('/'+hash+'/')&&req.headers['content-type']==='image/jpeg'&&Number(req.headers['content-length'])<3500000){
     const id=Number(req.url.split('/')[2]);
     if(Number.isInteger(id)&&id>=0&&id<list.length){
      let chunks=[];req.on('data',b=>chunks.push(b));req.on('end',()=>{
       const b=Buffer.concat(chunks);if(b.length<7800||b.readUInt16BE(0)!==65535-39){res.writeHead(400);res.end();return}
       fs.writeFileSync(file(id),b);res.writeHead(200);res.end();
       if(++saved%120===0||saved===1)console.log(id,saved,((Date.now()-start)/1000).toFixed(2));
      });return
     }
   }
   res.writeHead(404);res.end()
 });
 srv.keepAliveTimeout=120000;srv.headersTimeout=130000;await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-first-run','--enable-unsafe-swiftshader','--disable-background-networking','--disable-background-timer-throttling']});
 try{
 const p=await b.newPage({viewport:{width:1920,height:1080}});
 p.on('requestfailed',q=>console.log(q.failure().errorText));p.on('pageerror',e=>console.log(e.message));
 await p.goto('http://127.0.0.1:'+srv.address().port+'/'+hash+'?studio&full&raw',{timeout:78000});
 await p.waitForFunction(()=>window.river,null,{timeout:64000});
 console.log('Ready',job.length);
 await p.evaluate(async ({hash,job})=>{
  const screen=document.createElement('canvas')
  screen.width=1920;screen.height=1080
  const ctx=screen.getContext('2d')
  const lines=[
   ['丽娃河畔','华东师范大学 · 中山北路校区'],
   ['到站了','中山北路　/　67 路公交情境模拟'],
   ['校门口见','门楣、石材拼缝与拱顶'],
   ['同学，这边！','迎新　/　人物与动作演绎'],
   ['走进华夏路','树影落在骑行的人身上'],
   ['低头看一眼','黄漆缘石、落叶与模拟排水细部'],
   ['抬头看树','悬铃木　/　树皮与分枝'],
   ['图书馆前','红砖、窗框与玻璃门厅'],
   ['丽娃河','水面倒影与丽虹桥'],
   ['理科大楼','从树梢看向东入口'],
   ['走进门厅','台阶、雨篷与玻璃幕墙'],
   ['计算机学院','理科大楼 B112 会议室'],
   ['还记得那支舞吗？','1982　/　共青操场的集体舞演绎'],
   ['我们校门口见','今天　/　又一届同学来了']
  ]
  const glaze=ctx.createLinearGradient(0,655,0,1080)
  glaze.addColorStop(0,'rgba(5,18,24,0)');glaze.addColorStop(1,'rgba(5,15,23,.76)')
  function paintFrame(t){
    const i=Math.min(13,t/4|0),q=t/4-i,s=.58*q+.42*q*q*(3-2*q)
    const cam=(x,y,z,a,b,pitch,fov,time,focus=10)=>{
      river.engine.time(time)
      river.engine.draw({x,y,z,yaw:Math.atan2(a-x,b-y),pitch,fov,t:time,focus,year:2026})
    }
    const axis=(d,b,z,pitch,fov,time,turn=0)=>cam(
      398.47-.96011134*d-.27961798*b,90.55-.27961798*d+.96011134*b,z,
      398.47-.96011134*(d+12)-.27961798*(b+turn),90.55-.27961798*(d+12)+.96011134*(b+turn),pitch,fov,time)
    switch (i){
      case 0:river.art.draw(.86+4.3*s);break
      case 1:cam(427.5-.56*s,102.4+1.1*s,1.51,431.27+1.5*s,116.4-10*s,.004,56,.1+2.19*q);break
      case 2:cam(429-6*s,97.1+1.25*s,2.34-.68*s,398.47,90.55,.091+.063*s,47.1+4*s,323+q*4);break
      case 3:river.render(74.90+3.98*q);break
      case 4:axis(35+8*s,-.39,1.61,-.041+.11*s,52,313.6+q*4);break
      case 5:axis(50.11+2.04*s,3.12-.28*s,.63+.095*s,-.33+.218*s,59,339+q*4,1.6);break
      case 6:axis(76+4.2*s,-4.63,1.64,.099+.434*s,57,336+q*4,-.75);break
      case 7:cam(90.2+.63*s,94.85+3.35*s,1.87,98.5,119,.133+.086*s,58,315+q*4);break
      case 8:river.art.draw(363.48+3.84*s);break
      case 9:river.art.draw(381.35+4.24*s);break
      case 10:river.art.draw(385.59+4*s);break
      case 11:river.art.draw(394.5+4.5*s);break
      case 12:river.render(30.36+3.96*q);break
      case 13:river.render(79.66+4.32*q);break
    }
    ctx.drawImage(river.world,0,0,1920,1080)
    ctx.save()
    const f=Math.min(1,q*12,(1-q)*9)
    ctx.globalAlpha=f
    ctx.fillStyle=glaze;ctx.fillRect(0,618,1920,462)
    ctx.fillStyle='#e6c78f';ctx.fillRect(99,873,54,4)
    ctx.font='600 56px "Songti SC",serif'
    ctx.fillStyle='#fffaf0';ctx.fillText(lines[i][0],95,952)
    ctx.font='400 28px "PingFang SC",sans-serif'
    ctx.fillStyle='#f9f6ee';ctx.fillText(lines[i][1],99,1007)
    ctx.font='500 23px "PingFang SC",sans-serif';ctx.textAlign='right'
    ctx.fillStyle='#ffe9bc';ctx.fillText('三维重建    /    '+String(i+1).padStart(2,'0')+'  —  14',1818,1007)
    ctx.restore()
    if(t<.5||t>55){ctx.fillStyle='rgba(4,13,16,'+Math.max(1-t*2,t-55)+')';ctx.fillRect(0,0,1920,1080)}
  }

  const active=[];
  for(let [id,t]of job){
   paintFrame(t);
   async function post(blob){for(let k=0;k<5;k++){
 try{const r=await fetch('/'+hash+'/'+id,{method:'POST',body:await blob.arrayBuffer(),headers:{'Content-Type':'image/jpeg'}});if(r.ok)return;}catch(e){}
 await new Promise(ok=>setTimeout(ok,75*(k+1)));
 }throw Error('send '+id)}
   const shot=new Promise((accept,fail)=>screen.toBlob(blob=>{if(!blob)fail('blob');else post(blob).then(accept).catch(fail)},'image/jpeg',.94));
   active.push(shot);if(active.length>=5)await active.shift()
  }
  await Promise.all(active);
 },{hash,job});
 console.log('done',saved,((Date.now()-start)/1000).toFixed(2));
 }finally{await b.close();srv.close()}
})().catch(e=>{console.log(String(e).slice(0,200));process.exitCode=1})
