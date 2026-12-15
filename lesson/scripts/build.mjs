import {createHash} from 'node:crypto'
import fs from 'node:fs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const read=f=>fs.readFileSync(f,'utf8')
const data=JSON.parse(read('assets/environment.json'))
for(const n of ['cues','chunks','references','atlas','trees','eras','route','water'])data[n]=JSON.parse(read('assets/'+n+'.json'))
const args=process.argv.slice(2)
const online=args.includes('--pages')
data.online=online
const dir='build/pages'
if(online){
 fs.mkdirSync(dir,{recursive:true})
 for(const n of ['notes.html','ECNU-River.jpg','ECNU-Bell-Poster.jpg','ECNU-Bell-Mobile.jpg'])fs.copyFileSync('../docs/lesson/'+n,dir+'/'+n)
 fs.copyFileSync('src/watch-river.html',dir+'/watch-river.html')
 fs.copyFileSync('src/watch-bell.html',dir+'/watch-bell.html')
 fs.copyFileSync('src/watch.html',dir+'/watch.html')
 data.download={}
}
for(const e of [...data.references.events,...data.references.photos]){
 delete e.file
 delete e.nearFile
}
const files={mesh:'mesh.bin.gz',ao:'ao.bin.gz',leaf:'leaf.bin.gz',blocks:'blocks.gz',music:'lesson.m4a',bell:'bell.m4a',reunion:'reunion.m4a'}
for(const [key,name] of Object.entries(files)){
 const file=fs.readFileSync('assets/'+name)
 if(!online){
  data[key]=file.toString('base64')
  continue
 }
 const digest=createHash('sha256').update(file).digest('hex').slice(0,12)
 const url=key+'-'+digest+(name.endsWith('.m4a')?'.m4a':'.bin')
 fs.writeFileSync(dir+'/'+url,file)
 data.download[key]={url,size:file.length,audio:name.endsWith('.m4a')}
}
const res=await build({entryPoints:['src/app.js'],minify:true,write:false,target:'es2022',bundle:true,legalComments:'inline',format:'iife'})
const credit='<!--\n'+['MIT','Three.js'].map(n=>read('LICENSES/'+n+'.txt')).join('\n').replaceAll('--','- -')+'\nOriginal models: CC BY 4.0 - https://creativecommons.org/licenses/by/4.0/\nMap (c) OpenStreetMap contributors - https://www.openstreetmap.org/copyright\nSky: Poly Haven CC0.\n-->'
const html=read('src/index.html').replace('</head>',()=>credit+'</head>').replace('/*CSS*/',()=>read('src/style.css')+'\n'+read('src/river/show.css')+'\n'+read('src/river/lens.css')+'\n'+read('src/river/alumni.css')+'\n'+read('src/river/foyer.css')).replace('/*JS*/',()=>res.outputFiles[0].text.replaceAll('</script','<\\/script')).replace('DATA_HERE',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
const output=online?dir+'/index.html':args.find(a=>!a.startsWith('--'))||'ECNU-Lesson.html'
fs.writeFileSync(output,html)
console.log(output,(Buffer.byteLength(html)/1048576).toFixed(2),'MiB')
