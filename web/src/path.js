import field from './return-grid.json' with { type: 'json' };
import { height } from './heights.js';
export const dist = (x, y, a, b) => Math.hypot(x - a, y - b);
export const clamp = (x, a, b) => Math.min(Math.max(x, a), b);
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function course(r, block) {
  const seg = [0];
  for (let i = 1; i < r.length; i++) {
    seg.push(seg[i - 1] + dist(r[i - 1][0], r[i - 1][1], r[i][0], r[i][1]));
  }
  const total = seg.at(-1);
  function pos(s) {
    s = clamp(s, 0, total);
    let i = 1;
    while (i < seg.length - 1 && seg[i] < s) i++;
    let f = (s - seg[i - 1]) / (seg[i] - seg[i - 1]),
      [x, y] = r[i - 1],
      [a, b] = r[i];
    return [x + (a - x) * f, y + (b - y) * f];
  }
  function near(x, y) {
    let d = 1e9,
      res;
    for (let i = 1; i < r.length; i++) {
      const [a, b] = r[i - 1],
        [u, v] = r[i],
        l = seg[i] - seg[i - 1],
        f = clamp(((u - a) * (x - a) + (v - b) * (y - b)) / (l * l), 0, 1),
        px = a + (u - a) * f,
        py = b + (v - b) * f,
        ds = (x - px) ** 2 + (y - py) ** 2;
      if (ds < d) {
        d = ds;
        res = { s: seg[i - 1] + l * f, x: px, y: py, d: Math.sqrt(d) };
      }
    }
    return res;
  }
  // Preserve the 10 cm collision grid beside the guided route. The 20 cm grid
  // covers the whole footprint, including water, building walls and the sports grounds.
  const fine = block.subarray(0, 19800000),
    full = block.subarray(19800000);
  function plant(x, y, radius) {
    for (const [map, X, Y, W, H, Q] of [
      [fine, 210, 96, 6600, 3000, 10],
      [full, 370, 650, 4500, 6000, 5],
    ]) {
      const a = (x + X) * Q,
        b = (y + Y) * Q,
        r = radius * Q;
      for (let j = Math.max(0, Math.floor(b - r)); j <= Math.min(H - 1, b + r); j++)
        for (let i = Math.max(0, Math.floor(a - r)); i <= Math.min(W - 1, a + r); i++)
          if ((i + 0.5 - a) ** 2 + (j + 0.5 - b) ** 2 <= r * r) map[j * W + i] = 1;
    }
  }
  // 精细网格仅在导览线 66 米内有效。先按 16 米方格筛选可能接近的线段，
  // 避免每个碰撞采样都扫描全线。最终仍对线段做精确投影。
  const bands = new Map();
  function inBand(x, y) {
    const i = Math.floor(x / 16),
      j = Math.floor(y / 16),
      key = i + 64 * j;
    let candidates = bands.get(key);
    if (!candidates) {
      candidates = [];
      for (let k = 1; k < r.length; k++) {
        const [a, b] = r[k - 1],
          u = r[k][0] - a,
          v = r[k][1] - b,
          q = u * u + v * v;
        const dx = i * 16 + 8 - a,
          dy = j * 16 + 8 - b;
        const f = clamp((dx * u + dy * v) / q, 0, 1);
        if ((dx - u * f) ** 2 + (dy - v * f) ** 2 < 78 ** 2) candidates.push({ a, b, u, v, q });
      }
      bands.set(key, candidates);
    }
    for (const { a, b, u, v, q } of candidates) {
      const dx = x - a,
        dy = y - b,
        f = clamp((dx * u + dy * v) / q, 0, 1);
      if ((dx - u * f) ** 2 + (dy - v * f) ** 2 < 66 ** 2) return true;
    }
    return false;
  }
  function open(x, y) {
    if (x < -368 || y < -648 || x >= 528 || y >= 548) return false;
    const w = 4500,
      k = Math.floor((y + 650) * 5) * w + Math.floor((x + 370) * 5);
    if (x > -209 && x < 449 && y > -95 && y < 203 && inBand(x, y)) {
      const z = Math.floor((y + 96) * 10) * 6600 + Math.floor((x + 210) * 10);
      for (let j = -2; j <= 2; j++)
        for (let i = -2; i <= 2; i++) if (i * i + j * j <= 6 && fine[z + j * 6600 + i]) return false;
      return true;
    }
    return !(full[k] || full[k + 1] || full[k - 1] || full[k - w] || full[k + w]);
  }
  function can(x, y, a, b) {
    return open(a, b) && Math.abs(height(x, y) - height(a, b)) < 0.229;
  }
  function clear(x, y, a, b) {
    let k = Math.ceil(Math.hypot(x - a, y - b) / 0.073),
      old = height(x, y);
    for (let i = 1; i <= k; i++) {
      const xx = x + ((a - x) * i) / k,
        yy = y + ((b - y) * i) / k,
        h = height(xx, yy);
      if (!open(xx, yy, false) || Math.abs(h - old) > 0.227) return false;
      old = h;
    }
    return true;
  }
  // 每个可达格存一个朝主线走的方向，网格已含树木。生成见 scripts/return-grid.mjs。
  // 第一次接回时才解包，不占用常规游览的初始化时间。
  const { W, H, x0, y0, step } = field;
  const offsets = [0, 1, -1, W, -W, W + 1, -W - 1, 1 - W, W - 1];
  let flow;
  function loadFlow() {
    if (flow) return;
    flow = new Uint8Array(W * H);
    const bytes = atob(field.runs);
    let cursor = 0;
    for (let i = 0; i < bytes.length; i++) {
      const code = bytes.charCodeAt(i);
      let len = (code >> 4) + 1;
      if (len === 16) len += bytes.charCodeAt(++i);
      flow.fill(code & 15, cursor, cursor + len);
      cursor += len;
    }
    if (cursor !== flow.length) throw Error('返程网格长度错误');
  }
  const point = (i) => [x0 + (i % W) * step, y0 + Math.floor(i / W) * step];
  // 仅在步行者附近找能直达的方向格。被围网完全隔开的场地返回 null。
  function nearestCell(x, y, radius, accessible) {
    loadFlow();
    const u = (x - x0) / step,
      v = (y - y0) / step;
    let nearest = -1,
      best = Infinity;
    for (let b = Math.max(0, Math.floor(v) - radius); b <= Math.min(H - 1, Math.ceil(v) + radius); b++) {
      for (let a = Math.max(0, Math.floor(u) - radius); a <= Math.min(W - 1, Math.ceil(u) + radius); a++) {
        const i = b * W + a,
          d = (u - a) ** 2 + (v - b) ** 2;
        if (!flow[i] || d >= best) continue;
        if (!accessible(...point(i))) continue;
        nearest = i;
        best = d;
      }
    }
    return nearest;
  }
  // 仅供界面提示附近可接回的另一处起点。绝不把跨过围栏的直线当作步行路线。
  function exit(x, y) {
    let i = nearestCell(
      x,
      y,
      100,
      (a, b) => landing(a, b) && open(a - 0.2, b) && open(a + 0.2, b) && open(a, b - 0.2) && open(a, b + 0.2),
    );
    return i < 0 ? null : point(i);
  }
  // 捷径的两侧稍留余量，降低擦过栅栏尖角、树干和台阶边缘的可能。
  function corridor(x, y, a, b) {
    const n = Math.ceil(Math.hypot(x - a, y - b) / 0.045);
    let px = x,
      py = y;
    for (let k = 1; k <= n; k++) {
      const u = x + ((a - x) * k) / n,
        v = y + ((b - y) * k) / n;
      if (
        !can(px, py, u, v) ||
        !open(u - 0.033, v - 0.033) ||
        !open(u - 0.033, v + 0.033) ||
        !open(u + 0.033, v - 0.033) ||
        !open(u + 0.033, v + 0.033)
      )
        return false;
      px = u;
      py = v;
    }
    return true;
  }
  function join(x, y) {
    const n = near(x, y);
    if (n.d <= 18 && corridor(x, y, n.x, n.y)) return [[n.x, n.y]];
    let i = nearestCell(x, y, 4, (a, b) => corridor(x, y, a, b));
    if (i < 0) return null;
    const raw = [];
    while (flow[i] && raw.length < 6000) {
      const p = point(i);
      raw.push(p);
      if (flow[i] === 9) {
        const t = near(...p);
        raw.push([t.x, t.y]);
        break;
      }
      i += offsets[flow[i]];
    }
    if (flow[i] !== 9) return null;
    // 在局部窗口内选择可见的远一点的折点。每次先试最长直段，再二分缩短。
    const goals = [];
    for (let j = 0; j < raw.length; ) {
      let aim = Math.min(raw.length - 1, j + 58);
      while (aim > j && !corridor(x, y, ...raw[aim])) aim = j + ((aim - j) >> 1);
      if (aim === j && !corridor(x, y, ...raw[j])) return null;
      goals.push(raw[aim]);
      [x, y] = raw[aim];
      j = aim + 1;
    }
    return goals;
  }
  function landing(x, y) {
    if (!open(x, y)) return false;
    const cell = Math.floor((y + 650) * 5) * 4500 + Math.floor((x + 370) * 5);
    return full[cell] === 0;
  }
  return { total, seg, pos, near, plant, open, can, clear, join, exit, landing };
}
