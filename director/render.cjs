const {chromium}=require('playwright-core'),fs=require('fs'),http=require('http');
(async()=>{
 const [html='../lesson/ECNU-Bell.html',code=process.env.TALL==='1'?'mobileframes':'filmframes',lo,hi]=process.argv.slice(2);

 const tall=process.env.TALL==='1',query='?studio&bell&full&print'+(tall?'&tall':'');
 const list=Array.from({length:2304},(_,i)=>i/24);
 const dir=code+'/';fs.mkdirSync(code,{recursive:true});
 const file=i=>dir+String(i).padStart(5,'0')+'.jpg';
 const job=list.map((a,i)=>[i,a]).filter(([i])=>i>=Number(lo||0)&&i<Number(hi||list.length)&&!fs.existsSync(file(i)));
 const hash=require('crypto').randomBytes(24).toString('hex');
 const start=Date.now();
 let saved=0;
 const srv=http.createServer((req,res)=>{
   if(req.method==='GET'&&req.url==='/'+hash+query){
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
 const p=await b.newPage({viewport:{width:tall?1080:2560,height:tall?1920:1072}});
 p.on('requestfailed',q=>console.log(q.failure().errorText));p.on('pageerror',e=>console.log(e.message));
 await p.goto('http://127.0.0.1:'+srv.address().port+'/'+hash+query,{timeout:78000});
 await p.waitForFunction(()=>window.river,null,{timeout:64000});
 console.log('Ready',job.length);
 await p.evaluate(async ({hash,job})=>{
  const active=[];
  for(let [id,t]of job){
   river.render(t);
   async function post(blob){for(let k=0;k<5;k++){
 try{const r=await fetch('/'+hash+'/'+id,{method:'POST',body:await blob.arrayBuffer(),headers:{'Content-Type':'image/jpeg'}});if(r.ok)return;}catch(e){}
 await new Promise(ok=>setTimeout(ok,75*(k+1)));
 }throw Error('send '+id)}
   const shot=new Promise((accept,fail)=>river.world.toBlob(blob=>{if(!blob)fail('blob');else post(blob).then(accept).catch(fail)},'image/jpeg',.965));
   active.push(shot);if(active.length>=5)await active.shift()
  }
  await Promise.all(active);
 },{hash,job});
 console.log('done',saved,((Date.now()-start)/1000).toFixed(2));
 }finally{await b.close();srv.close()}
})().catch(e=>{console.log(String(e).slice(0,200));process.exitCode=1})
