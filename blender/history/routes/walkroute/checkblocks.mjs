// SPDX-License-Identifier: MIT
// Independent smoke tests on the grid and the actual exported sharp features.
import fs from "node:fs";
import { strict as assert } from "node:assert";
import { height } from "./heights.js";
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const grid = fs.readFileSync("block.bin");
const objects = read("../walk/trilog.json");
const mesh = fs.readFileSync("../walk/tri.bin");
const floats = new Float32Array(mesh.buffer, mesh.byteOffset, mesh.length / 4);
assert.equal(grid.length, 6600 * 3000);
assert.equal(floats.length / 9, objects.at(-1)[1]);
const cell = (x, y) => grid[Math.floor((x + 210) * 10) + 6600 * Math.floor((y + 96) * 10)];
const ground = (x, y) => height((Math.floor(x * 10) + 0.5) / 10, (Math.floor(y * 10) + 0.5) / 10);
const groups = [
  "东门 | 划线与石球",
  "华夏路 · 路灯",
  "小汽车",
  "校训碑 · 石材分格",
  "理科大楼东入口 · 花岗石大阶梯",
  "理科大楼东入口 · 蓝色幕墙",
];
for (const name of groups) {
  let expected = 0,
    actual = 0,
    n = 0;
  for (const [a, b, key] of objects) {
    if (!key.includes(name)) continue;
    n++;
    // Every face vertex firmly within the blocking height must sit in a blocked cell.
    // Also inspect the middle of each long edge where poles pass all the way through.
    for (let i = a * 9; i < b * 9; i += 3) {
      const j = i % 9 === 6 ? i - 6 : i + 3,
        h = height(floats[i], floats[i + 1]) + 1.15;
      if ((floats[i + 2] - h) * (floats[j + 2] - h) >= 0) continue;
      const t = (h - floats[i + 2]) / (floats[j + 2] - floats[i + 2]);
      const x = floats[i] * (1 - t) + floats[j] * t,
        y = floats[i + 1] * (1 - t) + floats[j + 1] * t;
      if (x < -210 || x >= 450 || y < -96 || y >= 204 || Math.abs(ground(x, y) + 1.15 - h) > 0.55)
        continue;
      expected++;
      actual += cell(x, y);
    }
    for (let i = a * 9; i < b * 9; i += 3) {
      const x = floats[i],
        y = floats[i + 1],
        z = floats[i + 2] - ground(x, y);
      if (x < -210 || x >= 450 || y < -96 || y >= 204 || z < 0.5 || z > 1.75) continue;
      expected++;
      actual += cell(x, y);
    }
  }
  console.log(name, n, actual, expected);
  assert.equal(actual, expected);
  assert.ok(expected > 0);
}
const br = read("bridges.json");
const dx = 122.333 - 112.854,
  dy = 181.733 - 177.83,
  d = Math.hypot(dx, dy),
  c = dx / d,
  s = dy / d;
br.push([
  (122.333 + 112.854) * 0.5 - 0.25 * c,
  (181.733 + 177.83) * 0.5 - 0.25 * s,
  c,
  s,
  10.89 * 0.5,
  0.41,
]);
for (const [cx, cy, a, b, l, h] of br) {
  let clear = 0;
  const local = (u, v) => cell(cx + u * a - v * b, cy + u * b + v * a);
  for (let u = -l - 2; u <= l + 2; u += 0.05) {
    for (let v = -1.5; v <= 1.5; v += 0.1) {
      assert.equal(local(u, v), 0);
      clear++;
    }
  }
  for (let v of [-6, 6]) assert.equal(local(0, v), 1);
  console.log("Bridge", cx, cy, "clear:", clear);
}
console.log(
  "Grid blocked (water included)",
  grid.reduce((a, b) => a + b, 0),
);
