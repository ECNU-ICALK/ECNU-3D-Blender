// SPDX-License-Identifier: MIT
import fs from "node:fs";
import { height } from "./heights.js";
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const geo = read("../geo/campus.json"),
  route = read("route.json");
const W = 6600,
  H = 3000,
  Q = 10,
  X = -210,
  Y = -96;
const grid = new Uint8Array(W * H);
const tx = (x) => (x - X) * Q,
  ty = (y) => (y - Y) * Q;
const floorGrid = new Float32Array(W * H).fill(0.065);
const src = new Int32Array(W * H).fill(-2);
const special = read("bridges.json").map((t) => [...t, 4.15]);
const dx = 122.333 - 112.854,
  dy = 181.733 - 177.83,
  d = Math.hypot(dx, dy),
  c = dx / d,
  s = dy / d;
special.push([
  (122.333 + 112.854) * 0.5 - 0.25 * c,
  (181.733 + 177.83) * 0.5 - 0.25 * s,
  c,
  s,
  10.89 * 0.5,
  0.41,
  2.4,
]);
for (const o of geo.water) {
  const rings = [o.pts, ...o.holes].map((ps) => ps.map(([x, y]) => [tx(x), ty(y)]));
  for (let j = 0; j < H; j++) {
    let cy = j + 0.5,
      ints = [];
    for (const ring of rings)
      for (let k = 0, h = ring.length - 1; k < ring.length; h = k++) {
        let [a, b] = ring[h],
          [u, v] = ring[k];
        if (b > cy !== v > cy) ints.push(a + ((cy - b) * (u - a)) / (v - b));
      }
    ints.sort((a, b) => a - b);
    for (let h = 0; h < ints.length; h += 2) {
      let l = Math.max(0, Math.ceil(ints[h] - 0.5)),
        r = Math.min(W, Math.ceil(ints[h + 1] - 0.5));
      if (l < r) {
        grid.fill(1, j * W + l, j * W + r);
        src.fill(-1, j * W + l, j * W + r);
      }
    }
  }
}
function terrain(x1, y1, x2, y2, fun) {
  for (let j = Math.floor(ty(y1)); j < ty(y2); j++)
    for (let i = Math.floor(tx(x1)); i < tx(x2); i++) {
      const x = X + (i + 0.5) / Q,
        y = Y + (j + 0.5) / Q,
        k = i + j * W;
      floorGrid[k] = fun(x, y, k);
    }
}
terrain(-188, 46, -153, 74, height);
for (const [cx, cy, a, b, l, h, w] of special) {
  terrain(cx - l - 4, cy - 14, cx + l + 4, cy + 14, (x, y, k) => {
    const u = Math.abs((x - cx) * a + (y - cy) * b),
      v = Math.abs((y - cy) * a - (x - cx) * b);
    if (u < l + 0.04 && v < w - 0.055) {
      grid[k] = 0;
      src[k] = -2;
    }
    if (w < 3 && u < l && v < w) return Math.max(0.065, 0.061 + h * (1 - (u * u) / (l * l)));
    return height(x, y);
  });
}
// Sutherland-Hodgman clipping in screen-space XY. Interpolating z for every
// boundary handles zero-footprint vertical walls as well as sloped faces.
const poly = () => new Float64Array(36);
const A = poly(),
  B = poly(),
  C = poly(),
  D = poly(),
  E = poly();
function clip(p, n, q, axis, edge, sign) {
  let l = n - 3,
    m = 0;
  for (let k = 0; k < n; l = k, k += 3) {
    let p0 = p[l + axis],
      p1 = p[k + axis],
      b0 = (p0 - edge) * sign >= 0,
      b1 = (p1 - edge) * sign >= 0;
    if (b0 !== b1) {
      const t = (edge - p0) / (p1 - p0);
      q[m++] = p[l] + t * (p[k] - p[l]);
      q[m++] = p[l + 1] + t * (p[k + 1] - p[l + 1]);
      q[m++] = p[l + 2] + t * (p[k + 2] - p[l + 2]);
    }
    if (b1) {
      q[m++] = p[k];
      q[m++] = p[k + 1];
      q[m++] = p[k + 2];
    }
  }
  return m;
}
const fname = process.argv[2];
const bin = fs.readFileSync(fname);
if (bin.length % 36) throw Error("Truncated triangles");
const T = new Float32Array(bin.buffer, bin.byteOffset, bin.length / 4);
console.time("Triangles");
let count = 0;
for (let k = 0; k < T.length; k += 9) {
  const minZ = Math.min(T[k + 2], T[k + 5], T[k + 8]),
    maxZ = Math.max(T[k + 2], T[k + 5], T[k + 8]);
  if (minZ > 5.525 || maxZ < 0.376) continue;
  for (let v = 0; v < 9; v += 3) {
    A[v] = tx(T[k + v]);
    A[v + 1] = ty(T[k + v + 1]);
    A[v + 2] = T[k + v + 2];
  }
  const xx = Math.min(A[0], A[3], A[6]),
    xx1 = Math.max(A[0], A[3], A[6]);
  const yy = Math.min(A[1], A[4], A[7]),
    yy1 = Math.max(A[1], A[4], A[7]);
  if (xx >= W || xx1 < 0 || yy >= H || yy1 < 0) continue;
  if (
    minZ > 2.016 &&
    xx > tx(-153) &&
    !(xx < tx(68) && xx1 > tx(16) && yy < ty(5) && yy1 > ty(-25)) &&
    !(xx < tx(228) && xx1 > tx(196) && yy < ty(51) && yy1 > ty(22)) &&
    !(xx < tx(129) && xx1 > tx(106) && yy < ty(194) && yy1 > ty(165))
  )
    continue;
  let lo = Math.max(0, Math.floor(yy)),
    hi = Math.min(H - 1, Math.floor(yy1));
  for (let j = lo; j <= hi; j++) {
    let n = clip(A, 9, B, 1, j, 1);
    if (!n) continue;
    n = clip(B, n, C, 1, j + 1, -1);
    if (!n) continue;
    let l = C[0],
      r = l;
    for (let v = 3; v < n; v += 3) {
      l = Math.min(l, C[v]);
      r = Math.max(r, C[v]);
    }
    let start = Math.max(0, Math.floor(l)),
      stop = Math.min(W - 1, Math.floor(r));
    for (let i = start; i <= stop; i++) {
      const index = j * W + i;
      if (grid[index]) continue;
      const lb = floorGrid[index] + 0.32,
        ub = floorGrid[index] + 1.95;
      if (maxZ < lb || minZ > ub) continue;
      let nn = clip(C, n, D, 0, i, 1);
      if (!nn) continue;
      nn = clip(D, nn, E, 0, i + 1, -1);
      if (!nn) continue;
      let z = E[2],
        Z = z;
      for (let t = 5; t < nn; t += 3) {
        z = Math.min(z, E[t]);
        Z = Math.max(Z, E[t]);
      }
      if (z <= ub && Z >= lb) {
        grid[index] = 1;
        src[index] = k / 9;
        count++;
      }
    }
  }
}
console.timeEnd("Triangles");
const hits = new Map();
let nearest = 100,
  nclear = 0,
  closest = [],
  samples = 0;
for (let j = 1; j < route.length; j++) {
  const [a, b] = route[j - 1],
    [u, v] = route[j];
  const n = Math.ceil(Math.hypot(a - u, b - v) * 30);
  for (let k = 0; k <= n; k++) {
    const x = a + ((u - a) * k) / n,
      y = b + ((v - b) * k) / n;
    let cx = tx(x),
      cy = ty(y);
    let blocked = false;
    for (let iy = Math.floor(cy) - 10; iy <= Math.floor(cy) + 10; iy++)
      for (let ix = Math.floor(cx) - 10; ix <= Math.floor(cx) + 10; ix++) {
        const idx = iy * W + ix;
        if (!grid[idx]) continue;
        const dist =
          Math.hypot(
            Math.max(0, Math.abs(ix + 0.5 - cx) - 0.5),
            Math.max(0, Math.abs(iy + 0.5 - cy) - 0.5),
          ) / Q;
        let id = src[idx];
        if (dist < nearest) {
          nearest = dist;
          closest = [j - 1, x, y, id];
        }
        if (dist <= 0.34) {
          blocked = true;
          if (!hits.has(id))
            hits.set(id, [
              j - 1,
              x,
              y,
              ix / Q + X,
              iy / Q + Y,
              dist,
              id < 0 ? "water" : Array.from(T.subarray(id * 9, id * 9 + 9)),
            ]);
        }
      }
    samples++;
    if (!blocked) nclear++;
  }
}
console.log({
  nTri: T.length / 9,
  nBlockedGeometry: count,
  samples,
  nclear,
  nearest,
  closest,
  hits: hits.size,
});
if (hits.size) console.log(Array.from(hits).slice(0, 10));
fs.writeFileSync("block.bin", grid, { flag: "wx" });
fs.writeFileSync("blocked.json", JSON.stringify(Array.from(hits), null, 1), { flag: "wx" });
if (hits.size) throw new Error("The route has obstructions. Inspect blocked.json.");
