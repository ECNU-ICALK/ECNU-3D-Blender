import { participants } from '../../../web/src/life.js';
import { makeFacades } from '../../../web/src/facades.js';
import { groundDetails } from '../../../web/src/groundDetails.js';
import fs from 'node:fs';
import path from 'node:path';
if (process.argv.length !== 3) throw Error('用法：node emit.mjs 新输出目录');
const dest = path.resolve(process.argv[2]);
import route from '../../../web/data/route.json';

const actors = participants(route);
const meta = { geom: [], rigs: [], actors: [] },
  keys = new Map();
let file = fs.openSync(path.join(dest, 'geometry.bin'), 'wx');
function save(ar, Type) {
  let data = new Type(ar);
  fs.writeSync(file, Buffer.from(data.buffer));
}
function geometry(o) {
  if (!o.isMesh) return -1;
  const g = o.geometry,
    m = o.material;
  if (keys.has(g)) return keys.get(g);
  const id = meta.geom.length;
  keys.set(g, id);
  const pos = g.getAttribute('position'),
    col = g.getAttribute('color'),
    N = pos.count;
  if (!g.attributes.normal) g.computeVertexNormals();
  const idx = g.index ? g.index.array : Array.from({ length: N }, (_, i) => i);
  save(pos.array, Float32Array);
  save(g.attributes.normal.array, Float32Array);
  let colors = new Float32Array(4 * N);
  for (let i = 0; i < N; i++)
    colors.set(
      [
        m.color.r * (col ? col.getX(i) : 1),
        m.color.g * (col ? col.getY(i) : 1),
        m.color.b * (col ? col.getZ(i) : 1),
        1,
      ],
      i * 4,
    );
  save(colors, Float32Array);
  save(idx, Uint32Array);
  const light = m.emissive || { r: 0, g: 0, b: 0 };
  meta.geom.push([
    o.name || '部件',
    N,
    idx.length,
    m.name || '涂层',
    m.roughness,
    m.metalness,
    m.opacity,
    [light.r, light.g, light.b].map((v) => v * (m.emissiveIntensity || 0)),
  ]);
  return id;
}
function serialize(root) {
  let parts = [],
    objects = [],
    map = new Map();
  root.traverse((o) => {
    map.set(o, parts.length);
    parts.push({
      name: o.name || '构件',
      parent: o === root ? -1 : map.get(o.parent),
      geom: geometry(o),
      loc: o.position.toArray(),
      scale: o.scale.toArray(),
      rot: o.rotation.toArray(),
    });
    objects.push(o);
  });
  return [parts, objects];
}
meta.static = [serialize(makeFacades())[0], serialize(groundDetails())[0]];
const cache = new Map(),
  startFrame = 779;
for (const [i, a] of actors.entries()) {
  const bus = a.kind === 'bus',
    bike = a.kind === 'bike';
  const key = a.root.name + '-' + a.speed;
  if (!cache.has(key)) {
    const n = Number(a.root.name.split(' · ').at(-1)) - 1 || 0;
    const size = a.root.children[0].scale.x;
    // 与 web/src/people.js 同步。早期脚本的 1.346 * (n % 4) 会造成零步长。
    const L =
      size *
      (bike
        ? Math.PI * 2 * 0.334 * (2.07 + 0.11 * (n % 4))
        : a.kind === 'jog'
          ? 1.92
          : 1.346 + 0.018 * (n % 4));
    const end = bus ? 24 : (L / a.speed) * 24;
    if (!Number.isFinite(end) || end <= 0) throw Error(a.root.name + ' 运动周期异常');
    const [parts, objs] = serialize(a.root);
    const count = bus ? 2 : 24;
    const tracks = parts.map(() => []);
    for (let j = 0; j <= count; j++) {
      const t = ((j / count) * end) / 24,
        d = a.place(t)[4];
      a.pose(d);
      for (let k = 1; k < parts.length; k++) {
        let o = objs[k],
          q = o.quaternion;
        tracks[k].push([
          startFrame + t * 24,
          ...o.position.toArray(),
          q.w,
          q.x,
          q.y,
          q.z,
          ...o.scale.toArray(),
          o.rotation.y,
        ]);
      }
    }
    for (let k = 1; k < parts.length; k++) {
      const tr = tracks[k],
        part = parts[k];
      const delta = tr.at(-1).at(-1) - tr[0].at(-1);
      if (Math.abs(delta) > 5.8) {
        part.spin = [tr[0][11], delta / end];
        continue;
      }
      if (tr.every((row) => row.slice(1).every((v, m) => Math.abs(v - tr[0][m + 1]) < 1e-6)))
        continue;
      part.keys = tr.map((row) => row.slice(0, 11));
    }
    cache.set(key, meta.rigs.length);
    meta.rigs.push(parts);
  }
  let frames = [],
    step = bus ? 2 : bike ? 5 : 11;
  for (let f = 78; f <= 6200; f += step) {
    const [p, hd, pitch, roll] = a.place((f - startFrame) / 24);
    frames.push([f, p.x, p.y, p.z, roll, pitch, hd]);
  }
  meta.actors.push({ kind: a.kind, rig: cache.get(key), frames });
}
fs.closeSync(file);
for (const a of meta.actors) {
  const parts = meta.rigs[a.rig];
  if (a.kind !== 'bus' && !parts.some((p) => p.keys?.length > 1)) throw Error('缺少关节曲线');
}
fs.writeFileSync(
  path.join(dest, 'cast.json'),
  JSON.stringify(meta, (k, v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v)),
);
console.log(
  'Geometry',
  meta.geom.length,
  meta.geom.reduce((s, v) => s + v[2] / 3, 0),
  'triangles',
  meta.rigs.length,
  'rigs',
  meta.actors.length,
  'animated characters',
);
