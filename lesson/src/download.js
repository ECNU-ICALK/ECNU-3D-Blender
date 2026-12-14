// 独立网页内嵌所有数据。在线版按文件加载，避免把大网格转换成 Base64 文本。
export async function download(data, phase, opening) {
  // A static host may return 200 for a Range request. Chrome reports an
  // unseekable soundtrack on these hosts. Give each tour a local blob instead.
  const enabled = opening ? ['bell'] : ['music', 'reunion']
  const entries = Object.entries(data.download).filter(([name, asset]) =>
    !asset.audio || enabled.includes(name))
  const total = entries.reduce((sum, [, value]) => sum + value.size, 0)
  let received = 0
  const update = n => {
    received += n
    phase.textContent = '载入校园与旁白　' + Math.floor(100 * received / total) + '%'
  }
  await Promise.all(entries.map(async ([key, {url, size, audio}]) => {
    const result = await fetch(url)
    if (!result.ok) throw new Error(key + ' / HTTP ' + result.status)
    const bytes = new Uint8Array(size)
    let offset = 0
    const reader = result.body.getReader()
    for (;;) {
      const {done, value} = await reader.read()
      if (done) break
      bytes.set(value, offset)
      offset += value.length
      update(value.length)
    }
    if (offset !== size) throw new Error(key + ' incomplete')
    data[key] = audio ? URL.createObjectURL(new Blob([bytes], {type: 'audio/mp4'})) : bytes
  }))
  delete data.download
}
