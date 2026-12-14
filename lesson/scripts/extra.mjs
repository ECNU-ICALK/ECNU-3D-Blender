import fs from 'node:fs'
import {buildNew} from '../src/new.js'
const o=buildNew()
o.updateMatrixWorld(true)
const out=[]
o.traverse(m=>{if(!m.isMesh)return;const g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrixWorld);
for(let k of ['position','color']){const a=g.attributes[k];console.log(k,a.count,a.itemSize);out.push(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))}})
fs.writeFileSync('newbuilding.bin',Buffer.concat(out))
