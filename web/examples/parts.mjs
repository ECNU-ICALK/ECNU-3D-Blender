// 在 Node.js 中重建局部外观，按米、Z 向上输出带顶点颜色的 PLY，方便在 Blender 里单独研究。
// 地理位置与轮廓 © OpenStreetMap contributors (ODbL)。建筑构件属于模型近似。
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as T from 'three';
import { makeDistinct } from './distinct.js';
import { makeHalls } from './halls.js';
import { makeGardens } from './gardens.js';
import { makeGrounds } from './grounds.js';

function ply(part) {
  const vertices = [],
    colors = [];
  const point = new T.Vector3(),
    rgb = new T.Color(),
    hue = new T.Color();
  part.updateMatrixWorld(true);
  part.traverse((obj) => {
    if (!obj.isMesh) return;
    const {
      index,
      attributes: { position, color },
    } = obj.geometry;
    for (let j = 0; j < (index?.count ?? position.count); j++) {
      const i = index ? index.getX(j) : j;
      point.fromBufferAttribute(position, i).applyMatrix4(obj.matrixWorld);
      vertices.push(...point);
      rgb.copy(obj.material.color);
      if (color) rgb.multiply(hue.fromBufferAttribute(color, i));
      rgb.convertLinearToSRGB();
      for (const v of rgb) colors.push(Math.round(T.MathUtils.clamp(v, 0, 1) * 255));
    }
  });
  if (!vertices.length || !vertices.every(Number.isFinite) || vertices.length % 9) throw Error(part.name);
  const n = vertices.length / 3;
  const head = Buffer.from(
    [
      'ply',
      'format binary_little_endian 1.0',
      'comment ECNU-ICALK / ECNU-3D-Blender, CC BY 4.0. Map (c) OpenStreetMap contributors, ODbL.',
      'element vertex ' + n,
      'property float x',
      'property float y',
      'property float z',
      'property uchar red',
      'property uchar green',
      'property uchar blue',
      'element face ' + n / 3,
      'property list uchar int vertex_indices',
      'end_header',
      '',
    ].join('\n'),
  );
  const b = Buffer.alloc(n * 15 + (n / 3) * 13);
  let at = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 3; j++) at = b.writeFloatLE(vertices[i * 3 + j], at);
    for (let j = 0; j < 3; j++) at = b.writeUInt8(colors[i * 3 + j], at);
  }
  for (let i = 0; i < n; i += 3) {
    at = b.writeUInt8(3, at);
    for (let j = 0; j < 3; j++) at = b.writeInt32LE(i + j, at);
  }
  return Buffer.concat([head, b]);
}

const term = process.argv[2];
const dir = resolve('build', 'parts');
let found = 0;
for (const make of [makeDistinct, makeHalls, makeGrounds, makeGardens]) {
  const group = make(T);
  for (const part of group.children) {
    if (!term) {
      console.log(part.name);
      continue;
    }
    if (term !== '--all' && !part.name.includes(term)) continue;
    mkdirSync(dir, { recursive: true });
    const out = resolve(dir, part.name.replace(/[\\/]/g, '-') + '.ply');
    writeFileSync(out, ply(part));
    found++;
    console.log(out);
  }
}
if (term && !found) throw Error('没有匹配的部件，请省去关键词查看名称。');
