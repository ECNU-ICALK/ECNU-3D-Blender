// 沪上市区两门纯电公交。比例、轴距和后悬参考申沃 iEV12，线路和配车分别取材。
// 米制，+X 行驶，右侧 -Y 开门。按材质合批，车轮共享网格并按行驶距离滚动。
import * as T from 'three';

const pi = Math.PI,
  tau = pi * 2,
  V = T.Vector3;
const ink = 0x121c21,
  rubber = 0x24272b,
  trim = 0x37434b,
  steel = 0x929da2,
  chrome = 0xd5dadd,
  shell = 0xf3f4ee,
  green = 0x188754,
  lime = 0x88bc41,
  orange = 0xffad35,
  light = 0xe6f8ff;
const batches = {
  paint: { roughness: 0.32, metalness: 0.12 },
  rubber: { roughness: 0.79 },
  metal: { roughness: 0.31, metalness: 0.42 },
  glass: { roughness: 0.13, metalness: 0.14, transparent: true, opacity: 0.63, depthWrite: false },
  amber: { emissive: 0xff7607, emissiveIntensity: 0.83 },
  led: { emissive: 0xccedff, emissiveIntensity: 0.85 },
  red: { emissive: 0xbb120a, emissiveIntensity: 0.7 },
};
function assembly(group) {
  const batch = new Map();
  function add(geo, color, finish = 'paint') {
    if (!batch.has(finish)) batch.set(finish, { p: [], n: [], c: [], i: [] });
    const { p, n, c, i } = batch.get(finish),
      start = p.length / 3,
      rgb = new T.Color(color);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    for (const v of geo.attributes.position.array) p.push(v);
    for (const v of geo.attributes.normal.array) n.push(v);
    const idx = geo.index;
    for (let k = 0; k < geo.attributes.position.count; k++) c.push(rgb.r, rgb.g, rgb.b);
    for (let k = 0; k < (idx ? idx.count : geo.attributes.position.count); k++)
      i.push(start + (idx ? idx.array[k] : k));
  }
  function done() {
    for (const [name, { p, n, c, i }] of batch) {
      const g = new T.BufferGeometry();
      for (const [key, values] of [
        ['position', p],
        ['normal', n],
        ['color', c],
      ])
        g.setAttribute(key, new T.Float32BufferAttribute(values, 3));
      g.setIndex(i);
      const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, ...batches[name] });
      m.name = '公交 · ' + name;
      const mesh = new T.Mesh(g, m);
      mesh.name = m.name;
      group.add(mesh);
    }
  }
  function box(c, x, y, z, w, d, h, f, a = 0) {
    add(new T.BoxGeometry(w, d, h).rotateY(a).translate(x, y, z), c, f);
  }
  function ball(c, x, y, z, w, d, h, f = 'rubber', q = 10) {
    add(new T.SphereGeometry(1, q, 7).scale(w, d, h).translate(x, y, z), c, f);
  }
  function rod(c, a, b, r, f = 'metal', steps = 8, r2 = r) {
    const A = new V(...a),
      B = new V(...b),
      delta = B.clone().sub(A);
    const dir = new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), delta.clone().normalize());
    const mid = A.lerp(B, 0.5);
    add(
      new T.CylinderGeometry(r2, r, delta.length(), steps).applyQuaternion(dir).translate(...mid.toArray()),
      c,
      f,
    );
  }
  function face(c, a, b, d, e, f) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...d, ...e], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    add(g, c, f);
  }
  // 沿水平截面铺设圆角壳体。上下边缘可分别收缩，给顶盖与包围留倒角。
  function hull(c, x, z1, z2, w, d, r, f, inset = 0) {
    const path = [];
    for (let k = 0; k < 4; k++)
      for (let j = 0; j <= 5; j++) {
        const a = (pi / 2) * (k + j / 5),
          cx = (k === 0 || k === 3 ? 1 : -1) * (w / 2 - r) + x,
          cy = (k < 2 ? 1 : -1) * (d / 2 - r);
        path.push([cx + r * Math.cos(a), cy + r * Math.sin(a), z1]);
      }
    const cap = path.map(([u, v]) => [x + (u - x) * (1 - (inset * 2) / w), v * (1 - (inset * 2) / d), z2]);
    for (let j = 0; j < cap.length; j++) {
      let k = (j + 1) % cap.length;
      face(c, path[j], path[k], cap[k], cap[j], f);
    }
    for (const ring of [cap, path]) {
      const g = new T.BufferGeometry(),
        idx = [];
      g.setAttribute('position', new T.Float32BufferAttribute(ring.flat(), 3));
      for (let j = 1; j < ring.length - 1; j++) idx.push(0, j, j + 1);
      g.setIndex(idx);
      add(g, c, f);
    }
  }
  return { add, box, ball, face, rod, hull, done };
}

// 路牌为矢量点阵，左侧为线路号。无需字体、图片或运行环境的字体回退。
const glyph = {
  6: [30, 96, 64, 124, 98, 66, 66, 98, 60],
  7: [127, 3, 6, 6, 12, 12, 24, 24, 24],
  中: [16, 16, 511, 273, 273, 273, 511, 16, 16],
  山: [16, 16, 273, 273, 273, 273, 273, 511, 257],
  公: [68, 68, 130, 130, 273, 32, 68, 130, 253],
  园: [511, 257, 381, 257, 511, 297, 299, 327, 511],
  建: [456, 94, 191, 286, 456, 95, 328, 159, 383],
  德: [136, 319, 136, 319, 501, 191, 128, 149, 215],
  花: [68, 511, 68, 72, 138, 396, 136, 137, 143],
};
function sign(face, side, u, v, z, text, size, color, finish) {
  const width = Array.from(text).reduce((q, ch) => q + (Number(ch) ? 8 : 10), -1);
  let x = -width / 2;
  const p = (a, b) => (side === 0 ? [u + a, v, b] : [v, u + a * side, b]);
  for (const ch of text) {
    let n = Number(ch) ? 7 : 9,
      rows = glyph[ch];
    for (let j = 0; j < rows.length; j++)
      for (let i = 0; i < n; i++) {
        if (!(rows[j] & (1 << (n - i - 1)))) continue;
        const a = (x + i) * size,
          b = z + (3.5 - j) * size,
          s = size * 0.88;
        face(color, p(a, b), p(a + s, b), p(a + s, b + s), p(a, b + s), finish);
      }
    x += n + 1;
  }
}

function makeWheel() {
  const obj = new T.Group(),
    { add, rod, done } = assembly(obj);
  const disk = (c, r, y, l, m = 'metal', n = 32) => rod(c, [0, y - l / 2, 0], [0, y + l / 2, 0], r, m, n);
  const ring = (c, r, t, y, f = 'metal') =>
    add(new T.TorusGeometry(r, t, 6, 32).rotateX(pi / 2).translate(0, y, 0), c, f);
  // 295 级轮胎，独立胎侧、钢圈散热孔与螺母。
  const profile = [
    [0.296, -0.125],
    [0.46, -0.14],
    [0.494, -0.119],
    [0.507, -0.088],
    [0.507, 0.088],
    [0.494, 0.119],
    [0.457, 0.145],
    [0.36, 0.151],
    [0.298, 0.13],
    [0.296, -0.125],
  ];
  add(
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      40,
    ),
    rubber,
    'rubber',
  );
  for (const r of [0.36, 0.444, 0.469]) ring(0x303336, r, 0.005, 0.145, 'rubber');
  disk(steel, 0.307, 0.016, 0.22);
  ring(chrome, 0.297, 0.017, 0.129);
  ring(trim, 0.267, 0.012, 0.127);
  disk(0x65727a, 0.253, 0.121, 0.023);
  disk(steel, 0.186, 0.136, 0.028);
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10,
      x = Math.cos(a),
      z = Math.sin(a);
    rod(ink, [x * 0.221, 0.132, z * 0.221], [x * 0.221, 0.138, z * 0.221], 0.029, 'rubber', 10);
    rod(chrome, [x * 0.15, 0.145, z * 0.15], [x * 0.15, 0.177, z * 0.15], 0.017, 'metal', 6);
  }
  disk(trim, 0.114, 0.155, 0.042);
  disk(chrome, 0.102, 0.181, 0.028);
  ring(steel, 0.085, 0.005, 0.196);
  done();
  return obj;
}

export function makeBus(destination = '中山公园') {
  const root = new T.Group(),
    axle = [],
    { add, box, ball, rod, hull, face, done } = assembly(root);
  root.name = '67路 · 中山北路';
  const wheel = makeWheel();
  const glass = 0x22404b,
    hand = 0xe9a832;
  const axles = [-2.6, 3.3];
  box(ink, 0, 0, 0.493, 11.53, 1.8, 0.51, 'rubber');
  hull(shell, 0, 1.091, 1.175, 11.98, 2.543, 0.18);
  hull(ink, 0, 1.175, 1.209, 11.96, 2.542, 0.18, 'rubber');
  hull(0xb3bcba, 0, 2.628, 2.658, 11.89, 2.47, 0.19);
  hull(ink, 0, 2.66, 2.811, 11.93, 2.535, 0.205, 'rubber');
  hull(shell, 0, 2.81, 2.91, 11.91, 2.53, 0.2, 'paint', 0.079);
  hull(0xa9b4b7, -0.55, 2.91, 2.95, 9.42, 2.18, 0.16, 'metal');
  hull(0xe6eae7, -0.55, 2.95, 3.138, 9.54, 2.23, 0.19);
  hull(shell, -0.55, 3.138, 3.204, 9.54, 2.23, 0.19, 'paint', 0.128);
  for (const x of [-3.92, -3.01, 1.61, 2.52]) {
    rod(trim, [x, 0, 3.205], [x, 0, 3.215], 0.38, 'metal', 28);
    for (let j = -5; j <= 5; j++)
      box(steel, x + j * 0.06, 0, 3.219, 0.018, 2 * Math.sqrt(0.38 ** 2 - (j * 0.06) ** 2), 0.007, 'metal');
  }
  for (const x of [-4.67, -2.32, -0.91, 0.5, 1.05, 3.3]) box(steel, x, 0, 3.205, 0.013, 1.92, 0.005, 'metal');
  for (const s of [-1, 1]) {
    const y = 1.262 * s;
    for (const x of axles) {
      const w = wheel.clone();
      w.name = '滚轮 ' + (x > 0 ? '前' : '后') + (s > 0 ? '左' : '右');
      w.rotation.x = s < 0 ? pi : 0;
      w.rotation.order = 'YXZ';
      w.position.set(x, s * 1.065, 0.507);
      root.add(w);
      axle.push(w);
      rod(ink, [x, s * 0.78, 0.507], [x, s * 0.919, 0.507], 0.49, 'rubber', 36);
      for (let i = 0; i < 24; i++) {
        const point = (j, r) => [x + r * Math.cos((pi * j) / 24), y, 0.504 + r * Math.sin((pi * j) / 24)];
        const top = (j) => [point(j, 0.578)[0], y, 1.1];
        face(shell, point(i, 0.578), top(i), top(i + 1), point(i + 1, 0.578));
        face(trim, point(i, 0.578), point(i, 0.542), point(i + 1, 0.542), point(i + 1, 0.578), 'rubber');
        const back = (j) => [
          x + 0.49 * Math.cos((pi * j) / 24),
          s * 0.918,
          0.507 + 0.49 * Math.sin((pi * j) / 24),
        ];
        face(ink, point(i, 0.542), point(i + 1, 0.542), back(i + 1), back(i), 'rubber');
      }
    }
    for (const [a, b] of [
      [-5.85, -3.178],
      [-2.022, 2.722],
      [3.878, 5.85],
    ]) {
      const x = (a + b) / 2;
      box(shell, x, y * 0.986, 0.675, b - a, 0.05, 0.849);
      box(green, x, s * 1.271, 0.343, b - a, 0.009, 0.16);
      box(lime, x, s * 1.271, 0.46, b - a, 0.009, 0.053);
      box(0x3c4847, x, s * 1.272, 0.256, b - a, 0.009, 0.032, 'rubber');
    }
    // 两段弧形腰线，最深处留给电驱舱散热口。
    for (let i = 0; i < 42; i++) {
      const a = -1.997 + i * 0.111,
        b = a + 0.111;
      if (s < 0 && a < -0.34) continue;
      const point = (x, h) => [x, 1.277 * s, 0.433 + 0.208 * Math.sin((pi * (x + 1.99)) / 4.662) ** 2 + h];
      const under = (x) => [x, 1.277 * s, 0.368];
      face(green, under(a), under(b), point(b, 0), point(a, 0));
      face(lime, point(a, 0.014), point(b, 0.014), point(b, 0.047), point(a, 0.047));
    }
    for (const x of [-5.57, -4.11, -1.57, -0.31, 0.91, 2.36, 4.18, 5.63]) {
      box(steel, x, s * 1.275, 0.673, 0.009, 0.004, 0.81, 'metal');
      box(trim, x - 0.1, s * 1.28, 0.96, 0.108, 0.017, 0.026);
      box(orange, x - 0.05, s * 1.28, 0.395, 0.14, 0.019, 0.045, 'amber');
    }
    for (const x of [-4.98, -4.54])
      for (let j = 0; j < 7; j++) box(trim, x, s * 1.28, 0.588 + j * 0.054, 0.395, 0.014, 0.025, 'metal');
    for (const x of [-2.596, 3.297]) {
      box(ink, x, y, 1.283, 1.185, 0.039, 0.2, 'rubber');
      box(0x41565b, x, s * 1.281, 1.28, 1.125, 0.008, 0.134);
    }
    // 黑色窗带、推拉气窗、侧柱及细窄高亮密封边。
    const columns = [-5.817, -4.412, -3.226, -1.665, -0.334, 1.015, 2.491, 4.151, 5.556, 5.813];
    for (let j = 1; j < columns.length; j++) {
      const a = columns[j - 1],
        b = columns[j],
        w = b - a,
        x = (a + b) / 2;
      box(ink, a, y, 1.93, 0.082, 0.038, 1.49, 'rubber');
      if (s < 0 && (j === 4 || j === 8)) continue;
      const bottom = j === 3 || j === 7 ? 1.386 : 1.207;
      const p = (u, h) => [u, s * 1.261, h];
      face(j % 2 ? glass : 0x233e4b, p(a, bottom), p(b, bottom), p(b, 2.664), p(a, 2.664), 'glass');
      box(trim, x, y, 2.622, w, 0.024, 0.048);
      if (j < 9) {
        box(ink, x, y, 2.26, w, 0.03, 0.046, 'rubber');
        box(ink, x, y, 2.453, 0.026, 0.029, 0.37, 'rubber');
        box(steel, x, s * 1.281, 2.276, w, 0.006, 0.005, 'metal');
        box(0x646d74, x - 0.053, s * 1.284, 2.447, 0.076, 0.02, 0.024);
      }
      box(green, x, s * 1.276, 1.129, w, 0.008, 0.027);
    }
    for (const x of [-5.811, 5.808]) {
      box(ink, x, y, 1.933, 0.126, 0.033, 1.501);
      box(orange, x, s * 1.265, 2.747, 0.13, 0.023, 0.041, 'amber');
    }
    for (const x of [-4.2, -3.3, -2.4, -1.5, -0.6, 0.3, 1.2, 2.1, 3])
      box(trim, x, 1.12 * s, 3.019, 0.73, 0.016, 0.069);
    for (const x of [-4.15, -1.665, 1.015, 2.49, 4.15]) {
      rod(hand, [x, 0.51 * s, 1.175], [x, 0.51 * s, 2.637], 0.019);
      rod(hand, [x, 0.51 * s, 2.36], [x, 1.233 * s, 2.36], 0.015);
    }
    rod(steel, [-5.6, s * 0.865, 1.468], [4.12, s * 0.865, 1.468], 0.017);
    rod(hand, [-5.6, s * 0.495, 2.209], [4.12, s * 0.495, 2.209], 0.019);
    for (let i = 0; i < 19; i++) {
      const x = -5.23 + i * 0.504;
      rod(trim, [x, s * 0.49, 2.21], [x, s * 0.49, 2.078], 0.009);
      add(new T.TorusGeometry(0.063, 0.01, 4, 12).rotateX(pi / 2).translate(x, s * 0.49, 2.025), orange);
    }
    for (let i = 0; i < 12; i++) {
      const x = -5.2 + i * 0.764;
      if (s < 0 && (i === 5 || i === 6)) continue;
      const high = i < 5 || i > 9 ? 0.125 : 0;
      box(0x14647a, x, s * 0.932, 1.274 + high, 0.106, 0.436, 0.49, 'rubber', -0.144);
      box(0x97acac, x, s * 0.932, 1.515 + high, 0.119, 0.425, 0.042);
      if ((i * 7 + s + 1) % 5 >= 2) continue;
      // 车内乘客由窗框遮住下半身，仅表现肩、颈和发型。
      const px = x + 0.196,
        py = s * 0.924,
        pz = 1.625 + high + 0.032 * (i % 3);
      const cloth = [0x5a697c, 0xac826b, 0x546358, 0x303949, 0x906552, 0x888b83][i % 6];
      const skin = [0xd4a583, 0xb8805b, 0xaa7a5e][i % 3],
        hair = [0x241f20, 0x302520, 0x473432, 0x141619][i % 4];
      const sh = pz - 0.188;
      ball(cloth, px - 0.024, py, pz - 0.335, 0.134, 0.178, 0.235);
      rod(cloth, [px - 0.022, py - 0.153, sh], [px - 0.022, py + 0.153, sh], 0.078, 'rubber');
      for (const k of [-1, 1]) {
        const elbow = [px + 0.046, py + k * 0.187, sh - 0.208];
        rod(cloth, [px - 0.021, py + k * 0.153, sh], elbow, 0.069, 'rubber', 8, 0.048);
        rod(skin, elbow, [px + 0.242, py + k * 0.073, sh - 0.237], 0.042, 'rubber', 8, 0.027);
        ball(skin, px + 0.25, py + k * 0.068, sh - 0.228, 0.052, 0.038, 0.03);
        ball(0x342a24, px + 0.09, py + 0.038 * k, pz + 0.002, 0.006, 0.009, 0.005, 'rubber', 6);
      }
      rod(skin, [px, py, pz - 0.182], [px, py, pz - 0.072], 0.055, 'rubber');
      ball(skin, px, py, pz, 0.096, 0.083, 0.124);
      ball(skin, px + 0.092, py, pz - 0.021, 0.017, 0.016, 0.021, 'rubber', 6);
      ball(hair, px - 0.016, py, pz + 0.058, 0.103, 0.091, 0.088);
      ball(hair, px - 0.061, py, pz + 0.026, 0.061, 0.09, 0.097);
      if (i % 3 === 1) ball(hair, px - 0.093, py, pz - 0.064, 0.042, 0.082, 0.153);
      if (i % 3 === 0) ball(hair, px - 0.121, py, pz + 0.067, 0.046, 0.052, 0.065);
      if (i % 2) box(0x2a343a, px + 0.258, py, sh - 0.211, 0.023, 0.082, 0.131, 'rubber', -0.23);
      else box(cloth, px + 0.17, py, sh - 0.321, 0.235, 0.26, 0.15, 'rubber');
    }
  }
  // 双扇内摆门，扶手、下窗、沿边警示灯与踏步。
  for (const [a, b] of [
    [-1.665, -0.334],
    [4.151, 5.556],
  ]) {
    const w = b - a,
      x = (a + b) / 2;
    box(ink, x, -1.299, 0.686, w, 0.029, 0.88, 'rubber');
    box(ink, x, -1.298, 1.186, w, 0.021, 0.19, 'rubber');
    box(ink, x, -1.283, 2.543, w, 0.037, 0.209, 'rubber');
    for (const u of [a, x, b]) {
      box(ink, u, -1.303, 1.394, 0.077, 0.041, 2.265, 'rubber');
      box(steel, u + 0.024, -1.326, 1.394, 0.008, 0.004, 2.245, 'metal');
    }
    for (const p of [x - w / 4, x + w / 4]) {
      box(0x1c383d, p, -1.318, 0.739, w / 2 - 0.129, 0.004, 0.645);
      const g = (q, r) => [p + (q * w) / 4, -1.303, r];
      face(0x152f3d, g(-1, 1.25), g(1, 1.25), g(1, 2.461), g(-1, 2.461), 'glass');
      box(trim, p, -1.319, 1.153, w / 2 - 0.094, 0.014, 0.088, 'rubber');
      box(orange, p, -1.328, 1.154, w / 2 - 0.15, 0.006, 0.043);
      rod(hand, [p - 0.19, -1.212, 1.614], [p + 0.14, -1.212, 1.407], 0.029);
      rod(hand, [p + 0.14, -1.212, 1.407], [p + 0.14, -1.212, 1.065], 0.023);
      rod(0xffac39, [p - 0.142, -1.322, 2.547], [p + 0.142, -1.322, 2.547], 0.018, 'amber');
    }
    box(steel, x, -1.303, 0.244, w, 0.06, 0.039, 'metal');
    box(ink, x, -1.301, 0.286, w, 0.041, 0.045, 'rubber');
    box(orange, x, -1.328, 0.313, w, 0.004, 0.02);
  }
  // 中门附近的无障碍上车标记
  box(0x215999, -0.161, -1.289, 0.927, 0.227, 0.012, 0.218);
  add(new T.TorusGeometry(0.052, 0.007, 5, 18).rotateX(pi / 2).translate(-0.177, -1.3, 0.896), shell);
  rod(shell, [-0.172, -1.303, 0.978], [-0.159, -1.303, 0.91], 0.009);
  rod(shell, [-0.166, -1.303, 0.912], [-0.103, -1.303, 0.912], 0.008);
  rod(shell, [-0.105, -1.303, 0.912], [-0.089, -1.303, 0.869], 0.008);
  ball(shell, -0.18, -1.305, 0.994, 0.017, 0.008, 0.017);
  // 侧向路牌对着人行道，反向班车可传入建德花园。
  if (!['建德花园', '中山公园'].includes(destination)) destination = '中山公园';
  box(ink, 3.322, -1.285, 2.444, 1.491, 0.047, 0.317, 'rubber');
  sign(face, 0, 3.322, -1.312, 2.44, '67' + destination, 0.024, orange, 'amber');
  // 车尾检修盖、散热格栅、牌照槽、贯穿式组合尾灯。
  box(shell, -5.916, 0, 0.677, 0.154, 2.309, 0.84);
  box(ink, -5.925, 0, 1.939, 0.132, 2.322, 1.45, 'rubber');
  box(0x22383f, -5.996, 0, 1.896, 0.012, 2.026, 1.014);
  box(trim, -6.004, 0, 2.411, 0.012, 2.048, 0.018);
  box(green, -5.995, 0, 0.34, 0.02, 2.282, 0.164);
  for (let j = 0; j < 5; j++) box(trim, -5.999, 0, 0.813 + j * 0.047, 0.015, 1.616, 0.022, 'metal');
  sign(face, -1, 0, -6.011, 2.583, '67', 0.026, orange, 'amber');
  for (const s of [-1, 1]) {
    box(0x9d0d18, -6.003, s * 0.956, 0.796, 0.023, 0.171, 0.506);
    box(0xe6171b, -6.021, s * 1.006, 0.796, 0.021, 0.044, 0.428, 'red');
    for (let i = 0; i < 3; i++)
      box(
        [0xffb636, 0xfb7180, 0xe5182e][i],
        -6.021,
        s * 0.927,
        0.638 + i * 0.127,
        0.018,
        0.077,
        0.066,
        i === 0 ? 'amber' : 'red',
      );
  }
  for (const s of [-1, 1]) {
    for (const end of [-1, 1]) {
      const j = end > 0 ? 5.8 : -5.8;
      // 车身端部连续圆弧与黑色 A 柱。
      for (let i = 0; i < 8; i++) {
        const p = (k, z) => [
          j + end * 0.192 * Math.sin((k * pi) / 16),
          s * (1.082 + 0.186 * Math.cos((k * pi) / 16)),
          z,
        ];
        face(shell, p(i, 0.424), p(i + 1, 0.424), p(i + 1, 1.094), p(i, 1.094));
        face(ink, p(i, 1.194), p(i + 1, 1.194), p(i + 1, 2.714), p(i, 2.714), 'rubber');
        face(green, p(i, 0.261), p(i + 1, 0.261), p(i + 1, 0.424), p(i, 0.424));
      }
    }
  }
  // 前围及弧面风挡。带驾驶台、驾驶员、雨刷与外伸式后视镜。
  box(shell, 5.914, 0, 0.638, 0.164, 2.26, 0.756);
  box(green, 5.987, 0, 0.34, 0.032, 2.236, 0.162);
  box(ink, 5.919, 0, 1.076, 0.168, 2.241, 0.223, 'rubber');
  for (const s of [-1, 1]) {
    face(ink, [6.007, 0, 0.853], [6.007, s * 1.103, 0.934], [6.007, s * 1.103, 1.04], [6.007, 0, 1.04]);
    face(
      chrome,
      [6.009, 0, 0.834],
      [6.009, s * 1.103, 0.917],
      [6.009, s * 1.103, 0.938],
      [6.009, 0, 0.856],
      'metal',
    );
    face(
      green,
      [6.013, s * 0.102, 0.779],
      [6.013, s * 0.702, 0.831],
      [6.013, s * 0.702, 0.861],
      [6.013, s * 0.102, 0.811],
    );
    box(steel, 6.013, s * 0.312, 0.461, 0.012, 0.008, 0.394);
    rod(0xa0aaaa, [6.002, s * 0.655, 0.514], [6.018, s * 0.655, 0.514], 0.022, 'metal', 12);
    box(ink, 5.636, s * 1.269, 0.77, 0.228, 0.033, 0.144);
    box(orange, 5.636, s * 1.293, 0.77, 0.198, 0.017, 0.055, 'amber');
  }
  for (let j = 0; j < 3; j++) box(trim, 6.024, 0, 0.314 + j * 0.032, 0.011, 1.143, 0.012);
  rod(chrome, [6.006, 0, 0.821], [6.022, 0, 0.821], 0.075, 'metal', 18);
  rod(green, [6.022, 0, 0.821], [6.024, 0, 0.821], 0.057, 'metal', 18);
  for (let i = -1; i <= 1; i++) box(chrome, 6.028, 0, 0.817 + i * 0.019, 0.006, 0.065, 0.008, 'metal');

  box(trim, 5.577, 0, 1.182, 0.548, 2.304, 0.136, 'rubber');
  box(ink, 5.921, 0, 2.577, 0.145, 2.211, 0.324, 'rubber');
  box(0x213a43, 6.002, 0, 2.426, 0.015, 2.166, 0.026);
  sign(face, 1, -0.036, 6.014, 2.596, '67' + destination, 0.032, orange, 'amber');
  for (let i = 0; i < 18; i++) {
    const point = (k, h) => {
      const y = ((k - 9) * 1.098) / 9;
      return [6.041 - 0.036 * y * y - 0.012 * (h - 1.174), y, h];
    };
    face(0x224054, point(i, 1.183), point(i + 1, 1.183), point(i + 1, 2.416), point(i, 2.416), 'glass');
  }
  const px = 5.028,
    py = 0.63;
  box(ink, px - 0.182, py, 1.455, 0.134, 0.522, 0.483);
  ball(0x3c5775, px, py, 1.382, 0.174, 0.25, 0.268);
  rod(0xba8b6a, [px, py, 1.53], [px, py, 1.717], 0.074, 'rubber');
  ball(0xbc8d6e, px + 0.018, py, 1.743, 0.117, 0.099, 0.142);
  ball(0x292429, px + 0.001, py, 1.807, 0.119, 0.11, 0.097);
  ball(0xc59065, px + 0.127, py, 1.737, 0.016, 0.017, 0.02);
  box(0x85544a, px + 0.129, py, 1.703, 0.006, 0.047, 0.005, 'rubber');
  box(0xf4f0ea, px + 0.166, py + 0.103, 1.438, 0.012, 0.067, 0.04);
  box(ink, px + 0.163, py, 1.412, 0.009, 0.016, 0.146);
  ball(0x282326, px - 0.059, py, 1.759, 0.088, 0.109, 0.095);
  for (const s of [-1, 1]) {
    box(ink, px + 0.124, py + 0.05 * s, 1.776, 0.008, 0.044, 0.008, 'rubber');
    ball(0xb68361, px - 0.009, py + s * 0.102, 1.735, 0.024, 0.017, 0.037);
  }
  box(0x3d4853, 4.624, 0.633, 1.831, 0.013, 1.139, 1.209, 'glass');
  box(trim, 4.625, 0.085, 1.825, 0.034, 0.038, 1.384);
  box(steel, 4.624, 0.643, 2.422, 0.039, 1.138, 0.035);
  box(0x263943, 5.54, 0.559, 1.243, 0.159, 0.798, 0.19, 'rubber', -0.38);
  box(trim, 5.512, -0.182, 1.325, 0.165, 0.219, 0.32, 'rubber', -0.231);
  box(0x3a6b8c, 5.41, -0.182, 1.369, 0.017, 0.161, 0.131, 'rubber', -0.231);
  rod(orange, [5.672, -0.405, 1.167], [5.672, -0.405, 1.702], 0.022);
  box(0x434749, 5.655, -0.405, 1.704, 0.086, 0.171, 0.273, 'rubber', -0.21);
  rod(ink, [5.424, py, 1.176], [5.356, py, 1.365], 0.044);
  add(new T.TorusGeometry(0.206, 0.016, 7, 28).rotateY(-0.53).translate(5.342, py, 1.394), ink, 'rubber');
  for (const s of [1, -1]) {
    ball(ink, px + 0.121, py + s * 0.052, 1.757, 0.008, 0.009, 0.006);
    rod(0x3c5775, [px, py + s * 0.197, 1.513], [px + 0.076, py + s * 0.224, 1.299], 0.061, 'rubber');
    rod(
      0xbc8d6e,
      [px + 0.076, py + s * 0.224, 1.299],
      [5.32, py + s * 0.187, 1.394],
      0.044,
      'rubber',
      10,
      0.031,
    );
    ball(0xb18068, 5.34, py + s * 0.191, 1.407, 0.047, 0.041, 0.041);
    // 组合灯和下雾灯。
    box(ink, 6.002, s * 0.913, 0.722, 0.034, 0.406, 0.295, 'rubber');
    box(steel, 6.023, s * 0.907, 0.732, 0.01, 0.348, 0.198, 'metal');
    for (const y of [0.822, 0.984]) {
      rod(ink, [6.025, s * y, 0.731], [6.034, s * y, 0.731], 0.078, 'rubber', 18);
      rod(light, [6.034, s * y, 0.731], [6.045, s * y, 0.731], 0.055, 'led', 18);
      rod(0xb6ccdb, [6.045, s * y, 0.731], [6.049, s * y, 0.731], 0.036, 'metal', 16);
    }
    box(orange, 6.029, s * 0.946, 0.857, 0.021, 0.289, 0.033, 'amber');
    box(light, 6.024, s * 0.909, 0.595, 0.016, 0.391, 0.022, 'led');
    box(ink, 6.008, s * 0.91, 0.383, 0.023, 0.276, 0.095);
    box(light, 6.024, s * 0.91, 0.388, 0.011, 0.122, 0.04, 'led');
    box(orange, 5.997, s * 1.004, 2.748, 0.021, 0.112, 0.039, 'amber');
    // 两侧雨刷臂和下缘的转轴。
    rod(ink, [6.054, s * 0.511, 1.122], [6.059, s * 0.515 - 0.328, 1.304], 0.012, 'rubber');
    rod(ink, [6.061, s * 0.511 - 0.417, 1.296], [6.061, s * 0.511 + 0.415, 1.325], 0.016, 'rubber');
    // 向前探出的折臂，镜片朝向驾驶员。
    rod(ink, [5.716, s * 1.236, 2.58], [5.888, s * 1.447, 2.513], 0.044, 'rubber');
    rod(ink, [5.888, s * 1.447, 2.513], [6.078, s * 1.49, 2.405], 0.035, 'rubber');
    rod(ink, [6.078, s * 1.49, 2.405], [6.078, s * 1.49, 2.164], 0.026, 'rubber');
    ball(ink, 6.082, s * 1.475, 2.015, 0.097, 0.12, 0.265, 'rubber');
    box(ink, 6.059, s * 1.475, 2.009, 0.152, 0.217, 0.468, 'rubber');
    box(0x86a5b3, 5.979, s * 1.475, 2.051, 0.01, 0.199, 0.315, 'metal');
    box(0x768692, 5.979, s * 1.475, 1.834, 0.01, 0.199, 0.09, 'metal');
    box(light, 6.178, s * 1.475, 2.037, 0.013, 0.123, 0.018, 'led');
  }

  box(ink, 6.007, 0, 0.346, 0.022, 1.233, 0.114, 'rubber');
  for (const s of [1, -1]) {
    box(trim, s * 6.016, 0, 0.556, 0.023, 0.541, 0.182);
    box(0x9fcf61, s * 6.031, 0, 0.556, 0.012, 0.489, 0.149);
    // 仅画牌照反光底与铆钉，不使用真实车辆牌照。
    for (const y of [-0.193, 0.193]) rod(steel, [s * 6.036, y, 0.583], [s * 6.042, y, 0.583], 0.008, 'metal');
  }
  done();
  const pose = (distance) => {
    for (const w of axle) w.rotation.y = distance / 0.507;
  };
  pose(0);
  return { root, pose };
}
