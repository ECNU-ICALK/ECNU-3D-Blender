// SPDX-License-Identifier: MIT
// Run from this directory. Only the local browser page may post binary models.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const {randomBytes}=require('node:crypto');
const folder=path.join(__dirname,'build');
fs.mkdirSync(folder,{recursive:true});
const names=process.argv.slice(2);
const route='/'+randomBytes(18).toString('hex')+'/';
const shots=names.length?names:['bench','printout','books','lamp','ride','lecture','return','database','hotline','airport','platform','training','solved','scanner','imaging','answer'];
const body=require('esbuild').buildSync({
 entryPoints:[path.join(__dirname,'snapshot.js')],bundle:true,write:false,target:'chrome120',
 nodePaths:[path.join(__dirname,'node_modules'),...(process.env.NODE_PATH?.split(path.delimiter)||[])]
}).outputFiles[0].contents;
const server=http.createServer((req,res)=>{
 if(!req.url.startsWith(route)){res.writeHead(404);return res.end()}
 const id=req.url.slice(route.length);
 if(req.method==='GET'&&!id){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><script src="stage.js"></script>')}
 if(req.method==='GET'&&id==='stage.js'){res.setHeader('Content-Type','text/javascript');return res.end(body)}
 if(req.method==='POST'&&shots.includes(id)&&/^[a-z]+$/.test(id)&&+req.headers['content-length']<200000000){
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
