const {chromium}=require('playwright-core'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),crypto=require('node:crypto')
const film=JSON.parse(fs.readFileSync('shots.json','utf-8')),keys=process.argv[2]||'all',Q=process.argv[3]||'frames',w=Number(process.argv[4])||1920;
const names=keys==='all'?film:keys.split(',').map(k=>film.find(s=>s.id===k||s.i===Number(k)));
const aim=n=>Q+'/'+String(n).padStart(5,'0')+'.jpg'
fs.mkdirSync(Q,{recursive:true})
const which=process.argv[5]?process.argv[5].split(',').map(n=>Number(n)):null
const list=names.map(s=>[s,which?which.map(t=>Math.round(t*(s.len-1))):Array.from({length:s.len},(_,k)=>k).filter(k=>!fs.existsSync(aim(s.start+k))) ]).filter(a=>a[1].length);
const bundle=require('esbuild').buildSync({entryPoints:['studio.js'],bundle:true,nodePaths:process.env.NODE_PATH?.split(path.delimiter)||[],target:'chrome120',write:false,loader:{'.json':'json'},minify:false}).outputFiles[0].contents
const auth='/'+crypto.randomBytes(18).toString('hex')+'/';
const allowed=new Set(list.flatMap(([s,ids])=>ids.map(i=>i+s.start)));
const st=Date.now();let saved=0;
const srv=http.createServer((q,r)=>{
 const url=q.url.slice(auth.length)
 if(!q.url.startsWith(auth)){r.writeHead(404);return r.end()}
 if(q.method==='GET'){
 if(url===''){r.setHeader('Content-type','text/html');return r.end('<!doctype html><meta charset=utf-8><link rel="icon" href="data:,"><body style="margin:0;background:#151515"><script src="film.js"></script>')}
 if(url==='film.js'){r.setHeader('Content-type','text/javascript');return r.end(bundle)}
 if(/^(math58|physics|students|bus|oldcs|tower|labcs|hall|closing|entry|hands|exhibit|demo|gate|room|old|math|river|lab|robots)\/[0-9]{5}\.jpg$/.test(url)){
 let p=path.join(fs.existsSync(path.join('extra',url))?'extra':'campus',url)
 if(fs.existsSync(p)){r.setHeader('Content-type','image/jpeg');return fs.createReadStream(p).pipe(r)}
 }}
 if(q.method==='POST'&&allowed.has(Number(url))&&Number(q.headers['content-length'])<5000000){
 let arr=[];q.on('data',x=>arr.push(x));q.on('end',()=>{
 let b=Buffer.concat(arr);if(b.length<1000||b.readUInt16BE(0)!==0xffd8){r.writeHead(422);r.end();return}
 fs.writeFileSync(aim(Number(url)),b);r.end('ok');saved++
 if(saved%120===0)console.log('rendered',saved,'/',allowed.size, Math.round(saved*1000/(Date.now()-st)*10)/10,'fps')
 });return}
 r.writeHead(404);r.end()
})
;(async()=>{
 if(!list.length)return
 await new Promise(r=>srv.listen(0,'127.0.0.1',r))
 const b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-first-run','--enable-unsafe-swiftshader','--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
 try{
 for (const [s,ids]of list) {
 const p=await b.newPage({viewport:{width:w,height:Math.round(w*9/16)}})
 p.on('pageerror',e=>console.log('ERROR',e.message.slice(0,220)));p.on('console',m=>{if(m.type()==='error')console.log('ERROR',m.text().slice(0,156))})
 await p.goto('http://127.0.0.1:'+srv.address().port+auth)
 await p.evaluate(([s,ids,w])=>window.make(s,ids,w),[s,ids,w])
 await p.close()
 console.log('done',s.i,s.id,ids.length,((Date.now()-st)/1000).toFixed(1))
 }
 }finally{await b.close();srv.close()}
})().catch(e=>{console.error(e.stack.slice(0,800));process.exit(1)})
