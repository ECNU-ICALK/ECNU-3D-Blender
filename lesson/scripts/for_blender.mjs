// Run after stage.mjs. This file exports the same camera as the interactive lesson.
// Existing fully editable teaching exhibits in ECNU-Time.blend provide the mesh data.
import {projection,periods,venues,roomIndex,roomTimes,stops,lengthSec,sections,notes,exhibits} from '../src/river/lesson.js'
import {sites,stages as original} from '../src/river/path.js'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const dest=path.resolve(process.env.LESSON_DATA||'build/blend')
fs.mkdirSync(dest,{recursive:true})
// Canvas shadows only affect WebGL. Blender uses the existing room area lights.
globalThis.document={createElement(){return {getContext(){return {fillRect(){}}}}}}
const take=projection({low:true})
await take.rooms.ready
const fps=24
const offset=[-200,52,-48]
const frames=Array.from({length:fps*lengthSec},(_,i)=>{
 const t=i/fps,idx=roomIndex(t),{x,y,z,yaw,pitch,fov,focus,year}=take.frame(t)
 const a=idx<0?[0,0,0]:offset
 const result={x:x+a[0],y:y+a[1],z:z+a[2],yaw,pitch,fov,focus,year,room:idx}
 if(!Object.values(result).every(Number.isFinite))throw Error('bad camera at '+t)
 return result
})
const rooms=exhibits.map((e,i)=>({id:e.id,start:roomTimes[i],end:roomTimes[i+1],title:e.title,src:e.src,summary:e.summary}))
const output={fps,frames,sites,stages:venues,periods,original,stops,rooms,offset,sections,notes}
fs.writeFileSync(path.join(dest,'lesson.json'),JSON.stringify(output))
console.log('Lesson camera',frames.length,'frames,',rooms.length,'indoor tracks')
