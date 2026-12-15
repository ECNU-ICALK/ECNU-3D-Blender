// SPDX-License-Identifier: MIT
// Optional companion for the compact ZIP. Reuse the already published campus
// without shipping a second copy of the lighting and scenery in the archive.
const crypto = require('node:crypto')
const fs = require('node:fs/promises')
const path = require('node:path')
const name = 'ECNU-Bell.html'
const file = path.join(__dirname,'../lesson',name)
const url = 'https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/v3.0.0/'+name
function verify(data) {
  const hash = crypto.createHash('sha256').update(data).digest('hex')
  if(hash !== '1632e8ae9dcf5ad3a3c697408f6585efefb5db205179536b959e08e47a6b5326')
    throw new Error('模型与 v3.0.0 发行文件的 SHA-256 不一致。请保留自己的改动，并另用一个目录复现原版。')
}
async function main(){
  try {
    const previous = await fs.readFile(file)
    verify(previous)
    console.log('已有 v3.0.0 校园模型，校验通过。')
    return
  } catch(e) { if(e.code!=='ENOENT') throw e }
  console.log('下载已发布的 v3.0.0 校园模型…')
  const response = await fetch(url, {signal:AbortSignal.timeout(300000)})
  if(!response.ok) throw new Error('HTTP '+response.status)
  const bytes = Buffer.from(await response.arrayBuffer())
  verify(bytes)
  await fs.writeFile(file,bytes,{flag:'wx'})
  console.log('已校验并保存至 ../lesson/'+name)
}
main().catch(e=>{console.error(e.message+'\n也可手动下载至 ../lesson/'+name+'\n'+url);process.exitCode=1})
