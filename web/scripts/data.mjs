// HTML 中的 store 是纯 JSON。导出时只读取数据，不执行网页里的脚本。
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const fields = ['cam', 'route', 'chunks', 'trees', 'refs', 'indoorRef'];
const assets = {
  mesh: 'mesh.bin.gz',
  leaf: 'leaf.bin.gz',
  inside: 'inside.bin.gz',
  block: 'block.bin.gz',
  ao: 'ao.bin.gz',
  sky: null,
  map: 'map.svg',
};
const images = ['panos', 'sm', 'probes'];
const read = (file) => readFileSync(file, 'utf8');

function check(data) {
  for (const key of [...fields, ...Object.keys(assets), ...images]) {
    if (!data[key]) throw Error('缺少资源 ' + key);
  }
  const ids = Object.keys(data.panos);
  for (const key of images) {
    for (const id of Object.keys(data[key])) {
      if (!/^\d+$/.test(id) || !data[key][id].startsWith('/9j/')) throw Error('无效图片 ' + key + '/' + id);
    }
  }
  for (const id of ids) {
    if (!data.sm[id] || data.cam[id]?.length !== 8) throw Error('缺少缩略图或相机 ' + id);
  }
  if (!data.panos[74] || !data.probes[61] || !data.route?.length)
    throw Error('缺少校园鸟瞰、沿途反射贴图或路线');
  // 早期导览的相机表还包含未发布的机位。仅保留当前全景和反射贴图所需的编号。
  for (const id of Object.keys(data.cam)) {
    if (!(id in data.panos) && !(id in data.probes)) delete data.cam[id];
  }
  return data;
}

function fromHtml(path) {
  const text = read(path);
  const tag = /<script\b[^>]*\bid\s*=\s*["']store["'][^>]*>/i.exec(text);
  if (!tag) throw Error('这个文件不含导览数据。请使用完整的单文件 HTML。');
  const start = tag.index + tag[0].length;
  const end = text.indexOf('</script>', start);
  if (end < 0) throw Error('导览文件不完整。');
  return check(JSON.parse(text.slice(start, end)));
}

// 用源码中的可编辑模型、路线和标记覆盖导览数据。全景与贴图只在内存中复用。
export function loadData(dir, html) {
  const embedded = fromHtml(html);
  const data = {};
  for (const key of fields) data[key] = JSON.parse(read(join(dir, key + '.json')));
  for (const [key, file] of Object.entries(assets))
    data[key] = file ? readFileSync(join(dir, file), 'base64') : embedded[key];
  for (const key of images) data[key] = embedded[key];
  // 楼宇目录的模型预览可随版本更新。旧版没有预览时保留完整区位图。
  data.album = embedded.album || {};
  for (const [key, image] of Object.entries(data.album)) {
    if (!/^[a-z0-9_-]+$/i.test(key) || !/^\/9j\/[a-zA-Z0-9+/]*={0,2}$/.test(image))
      throw Error('无效模型预览 ' + key);
  }
  return check(data);
}
