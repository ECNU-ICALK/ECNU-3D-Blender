const {chromium}=require('playwright-core'),fs=require('node:fs'),http=require('node:http'),path=require('node:path')
const read=f=>fs.readFileSync(f,'utf8')
;(async()=>{
 const [mode='film',folder='frames',range='']=process.argv.slice(2)
 const html=process.env.STUDIO||'../lesson/ECNU-Bell.html',query='?studio&raw&full'
 const width=+(process.env.W||1920),height=width*9/16
 const ids=range?range.split(',').flatMap(part=>{let [a,b,s]=part.split(':').map(Number);return b?Array.from({length:Math.ceil((b-a)/(s||1))},(_,i)=>a+i*(s||1)):[a]}):Array.from({length:6624},(_,i)=>i)
 const file=n=>folder+'/'+('00000'+n).slice(-5)+'.jpg'
 fs.mkdirSync(folder,{recursive:true})
 const job=ids.filter(n=>!fs.existsSync(file(n))||process.env.FORCE==='1')
 if(!job.length)return
 const accept=new Set(job),hash=require('crypto').randomBytes(24).toString('hex')
 const start=Date.now();let saved=0
 const srv=http.createServer((req,res)=>{
  if(req.method==='GET'&&req.url==='/'+hash+query){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':fs.statSync(html).size});fs.createReadStream(html).pipe(res);return
  }
  if(req.method==='POST'&&req.url.startsWith('/'+hash+'/')&&req.headers['content-type']==='image/jpeg'&&Number(req.headers['content-length'])<5500000){
   const id=Number(req.url.split('/')[2])
   if(accept.has(id)){
    const chunks=[];req.on('data',b=>chunks.push(b));req.on('end',()=>{
     const b=Buffer.concat(chunks);if(b.length<950||b.readUInt16BE(0)!==0xffd8||b.readUInt16BE(b.length-2)!==0xffd9){res.writeHead(400);res.end();return}
     fs.writeFileSync(file(id),b);res.writeHead(200);res.end()
     if(++saved%96===0||saved===1)console.log(id,saved,((Date.now()-start)/1000).toFixed(2))
    });return
   }
  }res.writeHead(404);res.end()
 })
 srv.keepAliveTimeout=120000;srv.headersTimeout=130000;await new Promise(r=>srv.listen(0,'127.0.0.1',r))
 const b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-first-run','--enable-unsafe-swiftshader','--disable-background-networking','--disable-background-timer-throttling']})
 try{
 const p=await b.newPage({viewport:{width,height}})
 p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error'||m.text().startsWith('::'))console.log(m.text().slice(0,285))})
 await p.goto('http://127.0.0.1:'+srv.address().port+'/'+hash+query,{timeout:78000})
 await p.waitForFunction(()=>window.river,null,{timeout:64000})
 const inject=async f=>p.addScriptTag({content:read(f)})
 await inject('walk.js');await inject('regatta.js')
 if(mode==='probe')await inject('probe.js')
 else for(let f of ['track.js','words.js','map.js','graphics.js'])await inject(f)
 console.log('Ready',job.length,width,height,await p.evaluate(()=>[river.world.width,river.world.height,river.engine.low]))
 await p.evaluate(async ({hash,job,mode})=>{
  const active=[]
  for(const id of job){
   const canvas=mode==='probe'?probe(id):movie(id/24,mode)
   async function post(blob){for(let k=0;k<5;k++){
    try{const r=await fetch('/'+hash+'/'+id,{method:'POST',body:await blob.arrayBuffer(),headers:{'Content-Type':'image/jpeg'}});if(r.ok)return}catch(e){}
    await new Promise(ok=>setTimeout(ok,75*(k+1)))
   }throw Error('send '+id)}
   const shot=new Promise((ok,fail)=>canvas.toBlob(blob=>{if(!blob)fail('blob');else post(blob).then(ok).catch(fail)},'image/jpeg',mode==='probe'?.93:.965))
   active.push(shot);if(active.length>=5)await active.shift()
  }
  await Promise.all(active)
 },{hash,job,mode})
 console.log('done',saved,((Date.now()-start)/1000).toFixed(2))
 }finally{await b.close();srv.close()}
})().catch(e=>{console.log(String(e.stack).slice(0,650));process.exitCode=1})
