// SPDX-License-Identifier: MIT
// Run from this directory. Only the local browser page may post binary models.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const {randomBytes}=require('node:crypto');
const folder=path.join(__dirname,'build');
fs.mkdirSync(folder,{recursive:true});
const names=process.argv.slice(2);
const route='/'+randomBytes(18).toString('hex')+'/';
const shots=names.length?names:['boat','summer','reunion','posed','forest','water','album','turn'];
const lesson=path.resolve(process.env.LESSON||path.join(__dirname,'../../lesson'))
const campus=path.join(lesson,'src')
const river=path.resolve(process.env.RIVER||path.join(lesson,'../river'))
const read=p=>fs.readFileSync(p,'utf8')
async function main(){
 // Browser only in-memory adaptations. The originals remain unchanged.
 const compiled=await require('esbuild').build({
  entryPoints:[path.join(__dirname,'snapshot.js')],bundle:true,write:false,target:'chrome120',
  nodePaths:[path.join(__dirname,'node_modules'),path.join(lesson,'node_modules'),...(process.env.NODE_PATH?.split(path.delimiter)||[])],
  plugins:[{name:'local-projects',setup(b){
    b.onResolve({filter:/^campus\//},args=>({path:path.join(campus,args.path.slice(7))}))
    b.onResolve({filter:/^river-boat$/},()=>({path:path.join(river,'boat.js')}))
    b.onLoad({filter:/boat\.js$/},({path:p})=>({contents:read(p),resolveDir:campus}))
    b.onLoad({filter:/nature\.js$/},({path:p})=>({contents:read(p).replaceAll('scene: lens.scene','scene: s')}))
    b.onLoad({filter:/cast\.js$/},({path:p})=>({
      contents:'export function install(){'+read(p).replace('function cohort(root,reunion,posed){','window.cohort=function cohort(root,reunion,posed){')+'\n}'
    }))
  }}]
 })
 if(shots.includes('turn')&&!fs.existsSync(path.resolve(__dirname,'../campus/oldhall/00000.jpg')))
   throw Error('缺少群贤堂三维底片。请先在 witness/ 执行 npm run base 和 npm run campus -- oldhall。')
 const body=compiled.outputFiles[0].contents
const server=http.createServer((req,res)=>{
 if(!req.url.startsWith(route)){res.writeHead(404);return res.end()}
 const id=req.url.slice(route.length);
 if(req.method==='GET'&&id==='hall.jpg'){
   const file=path.resolve(__dirname,'../campus/oldhall/00000.jpg')
   if(!fs.existsSync(file)){res.writeHead(404);return res.end()}
   res.setHeader('Content-Type','image/jpeg');return fs.createReadStream(file).pipe(res)
 }
 if(req.method==='GET'&&!id){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><script src="stage.js"></script>')}
 if(req.method==='GET'&&id==='stage.js'){res.setHeader('Content-Type','text/javascript');return res.end(body)}
 if(req.method==='POST'&&shots.includes(id)&&/^[a-z]+$/.test(id)&&+req.headers['content-length']<350000000){
  const pieces=[];req.on('data',x=>pieces.push(x));req.on('end',()=>{
   const glb=Buffer.concat(pieces);
   if(glb.readUInt32LE(0)!==0x46546c67){res.writeHead(422);return res.end()}
   fs.writeFileSync(path.join(folder,id+'.glb'),glb);res.end('ok');
  });return;
 }
 res.writeHead(404);res.end();
});
server.listen(0,'127.0.0.1',async()=>{
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-first-run','--disable-background-networking']});
  for(const stage of shots){
   const page=await browser.newPage();page.on('pageerror',e=>console.error(e.message.slice(0,180)));
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+route);
    console.log(stage,await page.evaluate(id=>window.snapshot(id),stage));
   }catch(e){console.error(stage,String(e.stack).slice(0,420));process.exitCode=1}
   finally{await page.close()}
  }
 }finally{if(browser)await browser.close();server.close()}
});

}
main().catch(err=>{console.error(err.message);process.exitCode=1})
