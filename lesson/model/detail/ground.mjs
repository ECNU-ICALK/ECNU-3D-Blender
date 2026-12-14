import {groundDetails} from '../../src/groundDetails.js'
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
const results=[]
for (const item of groundDetails().children) {
 if(!/路侧细草|侧沟篦子/.test(item.name))continue
 const g=item.geometry
 const digits = (a,n=5)=>Array.from(a,x=>+x.toFixed(n))
 results.push([item.name,digits(g.attributes.position.array),digits(g.attributes.color.array,4),Array.from(g.index.array)])
}
fs.mkdirSync('build/blend',{recursive:true})
fs.writeFileSync('build/blend/ground.json.gz',gzipSync(JSON.stringify(results)))
console.log(results.map(([n,p])=>[n,p.length/3]))
