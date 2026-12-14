// 重新生成离线返程方向图，在 web/ 下执行 node scripts/return-grid.mjs。
// 碰撞图及树木与渲染器一致，SVG 仅作路径偏好，不改变可通行范围。
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { course } from '../src/path.js';
import { makeFacades } from '../src/facades.js';
import { height } from '../src/heights.js';

const data = (name) => readFileSync(new URL('../data/' + name, import.meta.url));

export function campus() {
  const road = course(JSON.parse(data('route.json')), gunzipSync(data('block.bin.gz')));
  const bytes = gunzipSync(data('leaf.bin.gz'));
  let off = 0;
  // 与 renderer.js 的 loadTrees 相同，忽略地被与校训碑前移除的三株乔木。
  for (const [name, kind, count, nw, nq, , radius] of JSON.parse(data('trees.json'))) {
    for (let j = 0; j < count; j++, off += 28) {
      if (kind === 2) continue;
      const x = bytes.readFloatLE(off),
        y = bytes.readFloatLE(off + 4);
      if (
        [
          [-5.804, -21.947],
          [-8.947, -28.952],
          [-11.156, -17.939],
        ].some(([a, b]) => Math.hypot(x - a, y - b) < 0.025)
      )
        continue;
      const wide = name.includes('悬铃木') && x > 11 && x < 397 && Math.abs(y - 0.2915 * x + 25.7) < 11;
      const sx = bytes.readFloatLE(off + 12) * ((wide ? 1.24 : 1) + 0.089 * Math.sin(5.188 * x + 1.43 * y));
      const sy = bytes.readFloatLE(off + 16) * ((wide ? 1.23 : 1) + 0.085 * Math.sin(y * 7.375 + x));
      road.plant(x, y, Math.max(0.13, radius * Math.max(sx, sy) + 0.035));
    }
    off = (off + nw * 18 + nq * 25 + 3) & ~3;
  }
  makeFacades(road.plant);
  return road;
}

// 40 厘米一格，原点在 10 厘米精细网格的格心，避免沿格子边界采样。
const step = 0.4,
  x0 = -369.95,
  y0 = -649.95,
  W = 2250,
  H = 3000,
  N = W * H;
const xOf = (i) => x0 + (i % W) * step,
  yOf = (i) => y0 + Math.floor(i / W) * step;
const index = (x, y) => Math.round((x - x0) / step) + Math.round((y - y0) / step) * W;

// 参考底图中线和路宽计算通行代价。靠近道路中心的代价略低。
function roadCost() {
  const cost = new Uint8Array(N).fill(16);
  for (let [, line, width] of data('map.svg')
    .toString()
    .matchAll(/<path d="M([^"]+)" fill="none" stroke="#(?:fffdf4|f8f7ea)" stroke-width="([\d.]+)"/g)) {
    const pts = line.split(' ').map((z) => z.split(',').map(Number));
    const radius = Number(width) / 2;
    for (let j = 1; j < pts.length; j++) {
      const [a, b] = pts[j - 1],
        u = pts[j][0] - a,
        v = pts[j][1] - b,
        l = Math.max(1, Math.ceil(Math.hypot(u, v) / step));
      for (let k = 0; k <= l; k++) {
        const x = a + (u * k) / l,
          y = -b - (v * k) / l;
        for (
          let ix = Math.max(0, Math.ceil((x - radius - x0) / step));
          ix < W && x0 + ix * step <= x + radius;
          ix++
        )
          for (
            let iy = Math.max(0, Math.ceil((y - radius - y0) / step));
            iy < H && y0 + iy * step <= y + radius;
            iy++
          ) {
            let f = ((x0 + ix * step - x) ** 2 + (y0 + iy * step - y) ** 2) / radius ** 2;
            let i = ix + iy * W;
            if (f <= 1) cost[i] = Math.min(cost[i], 10 + Math.round(3 * f));
          }
      }
    }
  }
  return cost;
}

function generate() {
  const road = campus(),
    cost = roadCost();
  const dir = new Uint8Array(N),
    distance = new Int32Array(N).fill(0x7fffffff);
  const buckets = [];
  let last = 0;
  function offer(i, d, way) {
    if (distance[i] <= d) return;
    distance[i] = d;
    dir[i] = way;
    (buckets[d] ??= []).push(i);
    last = Math.max(last, d);
  }
  const level = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const x = xOf(i),
      y = yOf(i);
    if (
      !road.open(x, y) ||
      !road.open(x - 0.041, y - 0.041) ||
      !road.open(x + 0.041, y - 0.041) ||
      !road.open(x - 0.041, y + 0.041) ||
      !road.open(x + 0.041, y + 0.041)
    ) {
      cost[i] = 0;
      continue;
    }
    level[i] = height(x, y);
    // 对物体边缘加小幅惩罚，减少导航时贴树或贴墙走的情况。
    if (
      !road.open(x - 0.45, y) ||
      !road.open(x + 0.45, y) ||
      !road.open(x, y - 0.45) ||
      !road.open(x, y + 0.45)
    )
      cost[i] += 8;
  }
  console.log('Grid ready');
  // 多源 Dijkstra。9 代表接入主线，1 至 8 记录朝向父节点的方向。
  for (let s = 0; s <= road.total; s += 0.16) {
    const [x, y] = road.pos(s),
      i = index(x, y);
    if (cost[i] && road.clear(xOf(i), yOf(i), x, y)) offer(i, 0, 9);
  }
  const next = [1, -1, W, -W, 1 + W, -1 - W, 1 - W, -1 + W];
  let reached = 0;
  for (let d = 0; d <= last; d++) {
    let q = buckets[d];
    if (!q) continue;
    for (const i of q) {
      if (distance[i] !== d) continue;
      reached++;
      const x = xOf(i),
        y = yOf(i);
      for (let n = 0; n < 8; n++) {
        const j = i + next[n];
        if (!cost[j] || distance[j] <= d) continue;
        const c = d + Math.round((cost[i] + cost[j]) * (n < 4 ? 0.5 : Math.SQRT1_2));
        if (distance[j] <= c) continue;
        const a = xOf(j),
          b = yOf(j);
        if (n >= 4 && (!cost[index(a, y)] || !cost[index(x, b)])) continue;
        if (Math.abs(level[i] - level[j]) > 0.35) continue;
        if (
          !road.open((x + a) / 2, (y + b) / 2) ||
          !road.open((3 * x + a) / 4, (3 * y + b) / 4) ||
          !road.open((x + 3 * a) / 4, (y + 3 * b) / 4)
        )
          continue;
        if ((level[i] !== Math.fround(0.065) || level[j] !== Math.fround(0.065)) && !road.clear(x, y, a, b))
          continue;
        offer(j, c, 1 + (n ^ 1));
      }
    }
    buckets[d] = null;
  }
  // 游程压缩。低四位是方向，高四位是连续长度减一。若高四位为 15，再加后一个字节。
  const packed = [];
  for (let i = 0; i < N; ) {
    let end = i + 1;
    while (end < N && end - i < 271 && dir[end] === dir[i]) end++;
    packed.push(Math.min(15, end - i - 1) * 16 + dir[i]);
    if (end - i >= 16) packed.push(end - i - 16);
    i = end;
  }
  const encoded = { W, H, x0, y0, step, runs: Buffer.from(packed).toString('base64') };
  writeFileSync(new URL('../src/return-grid.json', import.meta.url), JSON.stringify(encoded) + '\n');
  console.log('Reachable cells', reached, 'bytes', packed.length);
}
// 不改变数据的复测命令：node scripts/return-grid.mjs --check
// 在围网内等分离区域，界面需要先征得用户同意，再切换到附近起点。
function check() {
  const road = campus();
  const places = JSON.parse(readFileSync(new URL('../src/atlas.json', import.meta.url)));
  let direct = 0;
  const separated = [];
  for (const place of places) {
    if (!place.walk) continue;
    let [x, y] = place.walk;
    let points = road.join(x, y);
    if (points) direct++;
    else {
      const nearby = road.exit(x, y);
      if (!nearby || !road.landing(...nearby)) throw Error('无法找到接回位置 ' + place.name);
      [x, y] = nearby;
      points = road.join(x, y);
      if (!points) throw Error('附近起点不能接回 ' + place.name);
      separated.push(place.name);
    }
    for (const stepLength of [0.06, 0.047, 0.031]) {
      let a = x,
        b = y;
      for (const [u, v] of points) {
        const dx = u - a,
          dy = v - b,
          length = Math.hypot(dx, dy),
          startX = a,
          startY = b;
        // 按实际自动步行的最大步长和两种更短步长检查每一段，包括最后一步。
        for (let d = 0; d < length; ) {
          d = Math.min(d + stepLength, length);
          const nx = startX + (dx * d) / length,
            ny = startY + (dy * d) / length;
          if (!road.can(a, b, nx, ny)) throw Error('路段受阻 ' + place.name + ' ' + nx + ' ' + ny);
          a = nx;
          b = ny;
        }
      }
      if (road.near(a, b).d > 1e-5) throw Error('终点偏离主线 ' + place.name);
    }
  }
  console.log('直接接回', direct, '需切换起点', separated.length);
  if (separated.length) console.log(separated.join('、'));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--check')) check();
  else generate();
}
