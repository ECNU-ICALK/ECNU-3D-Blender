import {frameAt} from '../lesson/src/river/track.js'
import fs from 'node:fs'
const list=Array.from({length:2304},(_,i)=>frameAt(i/24))
fs.writeFileSync('frames.json',JSON.stringify(list))
for(let i=0;i<list.length;i+=24*6){const {x,y,yaw,pitch,year,t,hero}=list[i];console.log(t,year,[x,y,yaw,pitch,hero.x,hero.y].map(x=>+x.toFixed(2)))}
