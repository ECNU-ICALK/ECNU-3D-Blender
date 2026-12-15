// SPDX-License-Identifier: MIT
// Camera paths for the 3D model in ECNU-Bell.html, as used in v3.1.0.
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');
const source = process.env.STUDIO || ['', '../../lesson/'].map(prefix=>path.resolve(__dirname,prefix+'ECNU-Bell.html')).find(x=>fs.existsSync(x));
const output = path.resolve(process.argv[2] || path.join(__dirname, '../campus'));
const shots = process.argv[3] ? process.argv[3].split(',') :
  ['bridge','oldhall','leave','return46','found','welcome','class55','lesson61','build72','dance','defense','lib89','gate94','boat','gate','walk','air','back','today','reunion90','approach','invite','posed'];
const frames = process.env.FRAMES ? process.env.FRAMES.split(',').map(Number) :
  Array.from({length:192}, (_,i) => i);
const width = Number(process.env.W) || 1920;
const height = width * 9 / 16;
const label = id => String(id).padStart(5, '0') + '.jpg';
const check = buffer => buffer.length > 1800 && buffer.readUInt16BE(0) === 0xffd8 &&
  buffer.readUInt16BE(buffer.length-2) === 0xffd9;
const exists = file => fs.existsSync(file) && check(fs.readFileSync(file));
if (!fs.existsSync(source) || !fs.statSync(source).isFile()) throw Error('STUDIO must point to ECNU-Bell.html');
if (shots.some(name => !/^[a-z]+[0-9]*$/.test(name)) ||
    frames.some(n => !Number.isInteger(n) || n<0 || n>=192)) throw Error('Invalid range');
async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || (process.platform==='darwin' ?
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : undefined),
    headless: true,
    args:['--no-first-run','--disable-background-networking','--enable-unsafe-swiftshader',
      '--disable-background-timer-throttling']
  });
  try {
    const page = await browser.newPage({viewport:{width,height}});
    page.on('pageerror', e => console.error(e.message));
    const model = pathToFileURL(path.resolve(source));
    model.search = '?studio&raw&full';
    await page.goto(model.href, {timeout: 90000});
    await page.waitForFunction(() => window.river?.art?.rooms, null, {timeout: 85000});
    await page.evaluate(() => river.art.rooms.ready.then(() => {}));
    await page.addScriptTag({content:require('./inject.cjs')(source)});
    for(const file of ['custom.js','hosting.js','cast.js','crowd.js','camera.js'])
      await page.addScriptTag({content:fs.readFileSync(path.join(__dirname, file),'utf8')});
    const dims = await page.evaluate(() => [river.world.width,river.world.height,river.engine.low]);
    if (dims[0] !== width || dims[1] !== height || dims[2]) throw Error('WebGL full-size canvas unavailable: '+dims);
    for (const name of shots) {
      const root = path.join(output,name);
      fs.mkdirSync(root, {recursive:true});
      const start = Date.now();
      const count=192;
      const todo = frames.filter(n => n < count && !exists(path.join(root, label(n))));
      const wanted = new Set(todo);
      await page.exposeFunction('store'+name, (id,b64) => {
        if (!wanted.has(id)) throw Error('Unexpected frame');
        const data=Buffer.from(b64,'base64');
        if (!check(data)) throw Error('Incomplete JPEG');
        fs.writeFileSync(path.join(root,label(id)),data,{flag:'wx'});
        wanted.delete(id);
      });
      await page.evaluate(async ({name,todo})=>{
        const active=[];
        for(const id of todo){
          const canvas=cameraFrame(name,id);
          active.push(new Promise((resolve,reject)=>canvas.toBlob(blob=>{
            if (!blob) return reject(Error('Could not read WebGL frame'));
            const reader=new FileReader();
            reader.onload=()=>window['store'+name](id,reader.result.split(',')[1]).then(resolve,reject);
            reader.onerror=()=>reject(reader.error);
            reader.readAsDataURL(blob);
          },'image/jpeg',.896)));
          if(active.length>=4)await active.shift();
        }
        await Promise.all(active);
      },{name,todo});
      if (wanted.size) throw Error('Missing frames');
      console.log(name,todo.length,((Date.now()-start)/1000).toFixed(2)+'s');
    }
  } finally {await browser.close()}
}
main().catch(e=>{console.error(String(e.stack).slice(0,1200));process.exitCode=1});
