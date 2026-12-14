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
  function open(x, y) {
    if (x < -368 || y < -648 || x >= 528 || y >= 548) return false;
    const w = 4500,
      k = Math.floor((y + 650) * 5) * w + Math.floor((x + 370) * 5);
    if (x > -209 && x < 449 && y > -95 && y < 203 && near(x, y).d < 66) {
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
  function join(x, y) {
    const n = near(x, y),
      dest = [n.x, n.y];
    if (clear(x, y, ...dest)) return [dest];
    // 用 A* 在局部网格中绕开障碍，沿可直达方向合并多余的拐点。
    const cells = 520,
      center = cells * 260 + 260,
      step = 0.44;
    const idx = (i, j) => i + j * cells,
      coord = (k) => [x + ((k % cells) - 260) * step, y + (((k / cells) | 0) - 260) * step];
    const last = new Int32Array(cells * cells),
      visited = new Uint8Array(cells * cells),
      cost = new Float32Array(cells * cells).fill(Infinity),
      q = [];
    function push(node) {
      let i = q.length;
      while (i) {
        let parent = (i - 1) >> 1;
        if (q[parent][0] <= node[0]) break;
        q[i] = q[parent];
        i = parent;
      }
      q[i] = node;
    }
    function pop() {
      let first = q[0],
        node = q.pop();
      if (q.length) {
        let i = 0;
        while (2 * i + 1 < q.length) {
          let j = 2 * i + 1;
          if (j + 1 < q.length && q[j][0] > q[j + 1][0]) j++;
          if (q[j][0] >= node[0]) break;
          q[i] = q[j];
          i = j;
        }
        q[i] = node;
      }
      return first[1];
    }
    push([0, center]);
    cost[center] = 0;
    for (let z = 0; q.length && z < 47000; z++) {
      let k = pop();
      if (visited[k]) continue;
      visited[k] = 1;
      let [a, b] = coord(k);
      if (dist(a, b, ...dest) < 2 && clear(a, b, ...dest)) {
        let pts = [dest];
        while (k !== center) {
          pts.push(coord(k));
          k = last[k];
        }
        let m = pts.length - 1,
          ans = [];
        while (m >= 0) {
          let l = Math.max(0, m - 42);
          while (l < m && !clear(x, y, ...pts[l])) l++;
          ans.push(pts[l]);
          [x, y] = pts[l];
          m = l - 1;
        }
        return ans;
      }
      for (let di = -1; di <= 1; di++)
        for (let dj = -1; dj <= 1; dj++) {
          let v = k + idx(di, dj),
            cost2 = cost[k] + (di && dj ? 1.41421356 : 1) * step;
          if (visited[v] || cost[v] <= cost2 || v < 0 || v >= cells * cells) continue;
          let [u, w] = coord(v);
          if (Math.abs(u - a) > 0.6 || !open(u, w) || !clear(a, b, u, w)) continue;
          cost[v] = cost2;
          last[v] = k;
          push([cost2 + dist(u, w, ...dest) * 1.08, v]);
        }
    }
    return null;
  }
  function landing(x, y) {
    if (!open(x, y)) return false;
    const cell = Math.floor((y + 650) * 5) * 4500 + Math.floor((x + 370) * 5);
    return full[cell] === 0;
  }
  return { total, seg, pos, near, plant, open, can, clear, join, landing };
}
