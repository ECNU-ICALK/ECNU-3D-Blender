// Independent consistency checks for the published tour. These verify the data
// model, not the truth of every date. See docs/楼宇分期.md for the evidence.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {years} from '../src/times.js'
import {gateInfo} from '../src/gate.js'
import {stops,flightAt,sections,periods,notes,lengthSec,venues,roomTimes} from '../src/river/lesson.js'
import {landmarks,eventsAt,documentedClips,stories} from '../src/river/threads.js'
import {views} from '../src/river/lens.js'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const read=file=>fs.readFileSync(file,'utf8')
const json=file=>JSON.parse(read(file))
const load=name=>json('assets/'+name+'.json')
const increasing=rows=>rows.every((n,i)=>Number.isFinite(n)&&(!i||n>rows[i-1]))
const atlas=load('atlas'),eras=load('eras'),dates=json('model/ages/dates.json')
const buildings=new Map(atlas.map(r=>[r.key,r]))
assert.equal(buildings.size,atlas.length)
assert.ok(increasing(years))
for(const r of atlas) {
  assert.ok([r.x,r.y,r.age,...r.walk,...r.poly.flat()].every(Number.isFinite),r.name)
  assert.ok(r.poly.length>=3 && r.walk.length>=5,r.key)
}
for (const [key,seq] of Object.entries(eras)) {
  assert.ok(seq.length && increasing(seq) && seq.every(y=>years.includes(y)),key)
}
let sourced=0
for(const [key,[y,basis]] of Object.entries(dates)){
  const b=buildings.get(key)
  const known=basis==='证据'
  assert.equal(b.age,y,b.name)
  assert.equal(b.known,known,b.name)
  sourced+=Number(known)
  if(key!=='375893612')assert.equal(eras[key][0],years.find(a=>a>=y),b.name)
}
assert.equal(sourced,16);assert.equal(Object.keys(dates).length,85)
const math=buildings.get('116941145'),science=buildings.get('116940017')
assert.equal(science.name,'理科大楼')
assert.equal(buildings.get('116941142').name,'计算机楼')
assert.ok(Math.hypot(science.x-math.x,science.y-math.y)>100)
for(const [idx,key] of [[0,'113655498'],[1,'375944085'],[3,'116941145'],[4,'114518352'],[6,'5699952'],[9,'116940017']]){
  const p=buildings.get(key)
  assert.ok(Math.hypot(stops[idx].x-p.x,stops[idx].y-p.y)<.1,p.name)
}
for(const [i,y] of [[2,1951],[7,1995]]){
  const p=gateInfo(y)
  assert.ok(Math.hypot(p.x-stops[i].x,p.y-stops[i].y)<.01,stops[i].name)
}
const trunk=gateInfo(1930),gate=gateInfo(1951)
assert.ok(Math.abs(Math.hypot(trunk.x-gate.x,trunk.y-gate.y)-20)<.001)
console.log('Atlas:',atlas.length,'footprints,',sourced,'dated references,',85-sourced,'estimated')
const mesh=gunzipSync(fs.readFileSync('assets/mesh.bin.gz'))
let offset=0,triangles=0
function consume(n){const from=offset;offset+=Math.ceil(n/4)*4;assert.ok(offset<=mesh.length);return mesh.byteOffset+from}
for (const [n,m,small,x,y,z,big,,key] of load('chunks')){
  assert.ok(eras[key]?.length>0,key)
  assert.ok([n,m,x,y,z].every(Number.isSafeInteger) && n>0 && m>0,key)
  consume(3*n*(small?2:4))
  const T=big?Uint32Array:Uint16Array
  const idx=new T(mesh.buffer,consume(3*m*T.BYTES_PER_ELEMENT),3*m)
  for(const i of idx)if(i>=n)throw Error('Invalid vertex index in '+key)
  consume(4*m);triangles+=m
}
assert.equal(offset,mesh.length)
console.log('Checked mesh offsets and all indices for',triangles,'triangles')
const refs=load('references'),cues=load('cues')
for(const r of [...refs.records,...refs.photos,...refs.events]){
  assert.ok(Number.isInteger(r.year)&&r.year>=1800&&r.year<=years.at(-1),r.title)
  assert.ok(['https:','http:'].includes(new URL(r.url).protocol),r.title)
  assert.ok(!('file' in r||'nearFile' in r),r.title)
}
for(const times of [stops.map(s=>s.time),sections.map(s=>s[0]),periods.map(s=>s[0]),roomTimes,landmarks,notes.map(n=>n[0])]){
  assert.ok(increasing(times)&&times[0]>=0&&times.at(-1)<lengthSec)
}
for(const [i,s] of stops.entries()){
  const t=landmarks[i],p=flightAt(t)
  assert.ok(t>=s.time&&t<(stops[i+1]?.time??lengthSec),s.name)
  // The landmark itself, not just the chapter clock, must be in front of the camera.
  const dx=s.x-p.x,dy=s.y-p.y
  const angle=Math.abs(Math.atan2(dx*Math.cos(p.yaw)-dy*Math.sin(p.yaw),dx*Math.sin(p.yaw)+dy*Math.cos(p.yaw)))
  const halfWidth=Math.atan(16/9*Math.tan(p.fov*Math.PI/360))
  assert.ok(angle<halfWidth,s.name+' target outside horizontal field')
  assert.ok(s.refs.every(n=>refs.events[n]))
  assert.ok([stories[i][6],stories[i][7]].every(y=>years.includes(y)))
}
for(const i of documentedClips)assert.ok(refs.events[i]&&eventsAt[i]>=0&&eventsAt[i]<lengthSec)
for(const [j,row] of venues.entries())assert.ok(row[1]<row[2]&&row[1]>=(venues[j-1]?.[2]??0))
for(const v of views){
  assert.ok(years.includes(v.before)&&years.includes(v.after)&&v.before<v.after)
  assert.ok(v.listen>=0&&v.listen<lengthSec&&v.time>=0&&v.time<lengthSec&&refs.events[v.event])
}
const watch=read('src/watch.html')
assert.deepEqual(JSON.parse(watch.match(/const stations=(.*)/)[1]),stops.map(s=>[s.time,s.name,s.title,s.question]))
const pad=n=>String(n).padStart(2,'0')
const stamp=t=>'00:'+pad(Math.floor(t/60))+':'+pad(Math.floor(t%60))+','+String(Math.round(t*1000)%1000).padStart(3,'0')
const srt=cues.map(([a,b,text],i)=>[i+1,stamp(a)+' --> '+stamp(b),text,'',''].join('\n')).join('')
assert.equal(watch.match(/id="captions">([\s\S]*?)<\/script>/)[1].trim(),srt.trim())
for(const [i,[t,text]]of notes.entries()){
  assert.equal(cues[2*i][0],t);assert.equal(cues[2*i][2]+cues[2*i+1][2],text)
}
console.log('Verified',views.length,'comparisons,',stops.length,'chapter views and',cues.length,'subtitles')

// The year in the upper caption is the subject being narrated, while the
// model may have to use an adjacent era. Check the first subtitle, not a
// nearby convenient frame, so a stale date never passes at the cut.
for (const [t,expected] of [[26,'1930'],[35.5,'1933'],[46,'1937'],[56,'1946'],
  [73,'1951'],[94,'1952'],[123,'1955'],[144,'1957'],[154,'1961'],[165,'1972'],
  [195,'1974'],[205,'1974'],[222,'1979'],[233,'1982'],[242,'1982'],[261,'约1983'],
  [272,'1986'],[294,'1989'],[297.32,'1992'],[316,'1994'],[320.31,'2021'],
  [327,'1994'],[338,'2004'],[349,'2006'],[360,'2015'],[381,'2023'],[446,'2026']]){
  assert.ok(cues.some(row=>row[0]===t),'missing cue at '+t)
  assert.equal(sections.findLast(row=>row[0]<=t)[1],expected,'story date at '+t)
}
console.log('Checked year labels against 28 spoken cues')

// Check every procedural placement and make sure the browser and Blender
// agree on the exact six tree/period pairs that were adjusted for visibility.
const trees=load('trees'), leaves=gunzipSync(fs.readFileSync('assets/leaf.bin.gz'))
const clearances=JSON.parse(read('src/renderer.js').match(/const clearances = (\[[\s\S]*?\n\])/)[1])
const source=read('model/history/lesson.py').match(/clearance = \[([\s\S]*?)\n\]/)[1]
const corrections=[...source.matchAll(/\((\d+),'[^']+',([-\d.]+),([-\d.]+),([.\d]+),([.\d]+)\)/g)].map(row=>row.slice(1).map(Number))
assert.deepEqual(clearances,corrections)
assert.equal(corrections.length,6)
const hits=corrections.map(()=>0)
// Three original zero-scale rows mark the low planting bed by the motto stone.
const disabled=[[-5.804,-21.947],[-8.947,-28.952],[-11.156,-17.939]]
let pos=0,placements=0,skipped=0
for(const [species,,count,nw,nq] of trees){
 const values=new Float32Array(leaves.buffer,leaves.byteOffset+pos,count*7)
 assert.ok(values.every(Number.isFinite),species)
 for(let j=0;j<values.length;j+=7){
  if(disabled.some(([x,y])=>Math.hypot(x-values[j],y-values[j+1])<.025)){
   assert.ok(values.subarray(j+3,j+6).every(n=>n===0));skipped++;continue
  }
  for(let k=3;k<6;k++)assert.ok(values[j+k]>0,species)
  for(const [i,[,x,y]] of corrections.entries()){
   if(Math.abs(values[j]-x)<.02&&Math.abs(values[j+1]-y)<.02)hits[i]++
  }
 }
 for(const width of [count*28,nw*18,nq*24,nq])pos+=4*Math.ceil(width/4)
 placements+=count
}
assert.equal(pos,leaves.length)
assert.ok(hits.every(n=>n===1),JSON.stringify(hits))
assert.equal(skipped,disabled.length)
console.log('Vegetation:',placements-skipped,'usable placements,',skipped,'disabled,',hits.length,'period-specific camera clearances')
