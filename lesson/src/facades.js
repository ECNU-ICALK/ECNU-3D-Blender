import * as T from 'three';

// All dimensions in metres. Station axes match the existing entrance parents
// in the Blender model. The joints and garden layout are estimates from photographs.
const station = (x, y, z, a) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return ([u, v, h]) => [x + c * u - s * v, y + s * u + c * v, z + h];
};
const gate = station(398.47, 90.55, 0.065, Math.PI / 2 + 0.286);
const hall = station(-159.629, 63.292, 0, Math.PI / 2 + 0.2613);

// Hand-drawn centre lines, set in two columns as on the 2016 alumni stone.
// These reconstruct the inscription, not the calligrapher's exact hand.
const marks = {
  大: '0383 4043342608 43557798',
  夏: '1080 5032 2225 227275 2373 2474 2575 3507 26764619 26478898',
  书: '126265 0585868868 4049 8192',
  店: '4051 1282 121608 4346 4383 2629 268689 2989',
  开: '1271 0483 31352518 6169',
  信: '302203 2229 5051 3292 4383 4585 4749 478689 4989',
  息: '4132 2225 227175 2373 2474 2575 1709 3638477868 4657 7687',
  之: '4051 2382542608 0736 36568798',
  门: '1021 0309 42818969',
  启: '4051 23728424 22251608 3739 377679 3979',
  智: '201102 1141 0343 21231505 2345 5154 51818454 2629 267679 2777 2979',
  慧: '2023 0141 0242 0343 6063 5181 5282 5383 147476 0575 1676 1709 3738497968 4757 7788',
  人: '4043342608 43557798',
  生: '212304 2282 4148 1675 0888',
};
export function makeFacades(ground = () => {}, campus) {
  refineArchitecture(campus);
  const group = new T.Group();
  group.name = '东门街面与理科大楼 · 实拍参照细部';
  let state = 99123;
  const rand = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  const C = (hex, b = 1) => new T.Color(hex).multiplyScalar(b);
  let stationAt = gate;
  let P = [],
    K = [],
    I = [];
  const point = (p, c) => {
    P.push(...stationAt(p));
    K.push(c.r, c.g, c.b);
    return P.length / 3 - 1;
  };
  const quad = (a, b, c, d, col) => {
    const i = point(a, col);
    point(b, col);
    point(c, col);
    point(d, col);
    I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  const cuboid = (x, y, z, w, d, h, c, a = 0) => {
    const co = Math.cos(a),
      si = Math.sin(a);
    const pts = Array.from({ length: 8 }, (_, i) => {
      const dx = ((i & 1) - 0.5) * w,
        dy = (((i >> 1) & 1) - 0.5) * d;
      return [x + co * dx - si * dy, y + si * dx + co * dy, z + (i < 4 ? -0.5 : 0.5) * h];
    });
    for (let f of [
      [0, 1, 5, 4],
      [1, 3, 7, 5],
      [3, 2, 6, 7],
      [2, 0, 4, 6],
      [4, 5, 7, 6],
      [2, 3, 1, 0],
    ])
      quad(...f.map((i) => pts[i]), c);
  };
  function finish(name, roughness = 0.82, metalness = 0) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(K, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const mesh = new T.Mesh(
      g,
      new T.MeshStandardMaterial({ vertexColors: true, roughness, metalness, side: T.DoubleSide }),
    );
    mesh.name = name;
    group.add(mesh);
    P = [];
    K = [];
    I = [];
  }
  const block = (x, y, r) => {
    const p = stationAt([x, y, 0]);
    ground(p[0], p[1], r);
  };

  // East gate. 2021 ECNU photo set, oblique street views 12 and 19.
  // Each local facade starts at its street-left edge. The depth axis points
  // back into the building. The skin covers the old generic window templates.
  const seal = C(0x414044),
    steel = C(0xbbbcb7),
    bronze = C(0x574942);
  function face(x, y, angle) {
    let co = Math.cos(angle),
      si = Math.sin(angle);
    const plane = (u, v, z, w, d, h, c) =>
      cuboid(x + co * u - si * v, y + si * u + co * v, z, w, d, h, c, angle);
    plane.stroke = (a, b, u, v, t, c) => {
      const L = Math.hypot(u, v);
      if (L < 1e-5) return;
      const p = (i, j, k) => {
        const w = a + u * i - (j * v * t) / L;
        return [x + co * w - si * k, y + si * w + co * k, b + v * i + (j * u * t) / L];
      };
      const pts = [p(0, -1, -0.074), p(1, -1, -0.074), p(1, 1, -0.074), p(0, 1, -0.074)];
      const back = [p(0, -1, 0.01), p(1, -1, 0.01), p(1, 1, 0.01), p(0, 1, 0.01)];
      quad(...pts, c);
      for (let j = 0; j < 4; j++) {
        const l = (j + 1) % 4;
        quad(pts[j], back[j], back[l], pts[l], c);
      }
    };
    return plane;
  }
  function panels(box, w, h, n, m, tint) {
    const a = w / n,
      b = h / m;
    box(w / 2, 0.092, h / 2, w, 0.14, h, C(0x706a63));
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        box(
          (i + 0.5) * a,
          0.016,
          (j + 0.5) * b,
          a - 0.013,
          0.032,
          b - 0.013,
          C(tint, (0.91 + 0.115 * rand()) * (j === 0 ? 0.68 : 1)),
        );
      }
    box(w / 2, -0.012, h, w + 0.02, 0.16, 0.086, steel);
    box(w / 2, -0.017, 0.116, w, 0.045, 0.226, bronze);
  }
  // Northern wing. Light grey square stone return seen at the right of the gate.
  const north = face(16.313, -8.626, -Math.PI / 2 + 0.0286);
  const nfront = face(16.536, -16.449, 0.0349);
  panels(north, 7.84, 7.21, 9, 9, 0xbdbdb7);
  panels(nfront, 4.815, 7.21, 6, 9, 0xbdbdb7);
  north(3.91, -0.03, 7.059, 7.82, 0.063, 0.03, bronze);
  nfront(2.4, -0.03, 7.059, 4.8, 0.063, 0.03, bronze);
  // Side-light under each of the two small projecting door canopies.
  for (const s of [-1, 1]) {
    cuboid(s * 12.233, 0, 3.043, 0.118, 2.746, 0.039, seal);
    cuboid(s * 12.233, 0, 3.019, 0.084, 2.691, 0.011, C(0xfff2cd, 1.14));
    for (let y of [-0.92, 0.92]) {
      cuboid(s * 11.085, y, 2.168, 0.035, 0.09, 0.153, steel);
      cuboid(s * 11.085, y, 0.265, 0.035, 0.09, 0.153, steel);
    }
  }
  finish('正门 · 北翼浅石外墙与两侧门廊');
  // 大夏书店。依据校方 64583 号图文中黑色窗框、图形书脊、
  // 悬挑转角和门扇比例估计，近景书架只做陈列剪影。
  const shop = face(21.167, -17.097, -0.7103);
  panels(face(21.179, -16.26, -Math.PI / 2), 0.889, 7.21, 1, 9, 0xbdbdb7);
  const edge = face(23.674, -19.319, 0.369);
  edge(1.337, 0.144, 3.576, 2.79, 0.361, 7.166, C(0xbdbdb7));
  edge(1.337, -0.109, 1.826, 2.529, 0.17, 1.494, C(0x1c2228));
  for (let x of [0.711, 1.96]) {
    edge(x, -0.205, 1.563, 1.17, 0.06, 0.82, C(0xb39468));
    edge(x, -0.205, 2.255, 1.17, 0.06, 0.513, C(0x8b9492));
  }
  edge(1.072, -0.364, 3.94, 3.169, 0.771, 1.296, C(0xcacbc2));
  edge(1.072, -0.35, 5.512, 3.146, 0.736, 1.858, C(0x232d34));
  for (let i = 0; i < 4; i++)
    edge(-0.096 + i * 0.778, -0.746, 5.518, 0.704, 0.07, 1.691, C(0x959f9e, 0.79 + rand() * 0.235));
  edge(1.08, -0.332, 6.815, 3.129, 0.74, 0.743, C(0xc6c9bf));
  for (let j = 0; j < 7; j++) block(23.72 + 0.391 * j, -19.418 + 0.151 * j, 0.244);
  const ink = C(0x232d34),
    lit = C(0xd1c8a6);
  function trade(box, cx, cz, scale) {
    const names = ['大', '夏', '书', '店'];
    for (let i = 0; i < 4; i++) {
      for (let line of marks[names[i]].split(' ')) {
        for (let k = 0; k + 3 < line.length; k += 2) {
          const a = cx + (i - 1.5) * scale * 1.39 + ((line[k] - 4.5) * scale) / 9;
          const b = cz + ((4.5 - line[k + 1]) * scale) / 9;
          const u = ((line[k + 2] - line[k]) * scale) / 9,
            v = ((line[k + 1] - line[k + 3]) * scale) / 9;
          box.stroke(a, b, u, v, scale * 0.047, ink);
        }
      }
    }
    const spines = [
      [0, 0],
      [-0.19, -0.03],
      [0, 0],
      [0.055, 0],
      [-0.06, 0],
      [0.055, 0],
      [-0.2, 0.01],
      [0.15, 0],
      [-0.145, 0],
    ];
    for (let [i, [tilt, h]] of spines.entries()) {
      const x = cx + (i - 4) * scale * 0.825,
        z = cz + 1.642 * scale,
        dx = tilt * scale * 1.26;
      const w = scale * 0.171;
      // Slender projecting book spines, drawn from the public facade.
      box.stroke(x - dx * 0.5, z - 0.875 * scale + h, dx, 1.75 * scale, w, ink);
    }
  }
  trade(nfront, 2.21, 4.326, 0.364);
  trade(north, 4.13, 4.54, 0.397);
  // Keep all display geometry behind the metal frames but clear of the old facade.
  shop(1.68, 0.016, 3.589, 3.45, 0.226, 7.181, C(0xc8c9c2));
  shop(1.702, -0.34, 3.954, 3.652, 0.707, 1.271, C(0xc1c3bd));
  shop(1.702, -0.344, 3.31, 3.656, 0.718, 0.058, C(0xe9e4d7));
  shop(1.708, -0.297, 6.788, 3.651, 0.617, 0.784, C(0xc6c9bf));
  shop(1.695, -0.66, 5.512, 3.588, 0.08, 1.818, ink);
  for (let i = 0; i < 5; i++) {
    const x = 0.266 + 0.713 * i;
    shop(x, -0.71, 5.51, 0.634, 0.043, 1.643, C(0xa7b7b2, 0.77 + rand() * 0.19));
    shop(x, -0.734, 6.259, 0.606, 0.019, 0.046, C(0xe8decb));
  }
  shop(1.601, -0.124, 1.562, 2.632, 0.073, 3.108, ink);
  shop(1.601, -0.17, 1.591, 2.528, 0.024, 2.934, C(0x5a6063));
  for (let z of [0.39, 0.744, 1.111, 1.47, 1.837, 2.2]) {
    let u = 0.406;
    while (u < 2.797) {
      const w = 0.027 + 0.056 * rand(),
        h = 0.178 + rand() * 0.119;
      const c = [0xb4a785, 0xbfa59a, 0x8a9698, 0x746e61, 0xab9d84, 0x615b51][Math.floor(rand() * 6)];
      shop(u + w * 0.45, -0.185, z + h * 0.5, w * 0.91, 0.01, h, C(c, 0.64 + rand() * 0.29));
      u += w;
    }
    shop(1.61, -0.192, z, 2.494, 0.028, 0.046, C(0x7a6653));
  }
  shop(1.601, -0.193, 2.759, 2.45, 0.024, 0.467, C(0xa8b3b0));
  for (let x of [0.329, 0.59, 1.6, 2.621, 2.858])
    shop(x, -0.213, 1.558, 0.068, 0.09, x === 1.6 ? 2.47 : 3.115, ink);
  for (let z of [0.094, 2.481, 3.052]) shop(1.589, -0.226, z, 2.587, 0.118, 0.087, ink);
  for (let x of [1.501, 1.701]) {
    shop(x, -0.307, 1.257, 0.048, 0.058, 0.76, lit);
    for (let z of [0.939, 1.582]) shop(x, -0.265, z, 0.047, 0.044, 0.04, steel);
  }
  for (let x of [0.746, 2.458]) shop(x, -0.297, 2.389, 0.31, 0.073, 0.071, steel);
  shop(1.6, -0.273, 0.056, 2.74, 0.47, 0.125, C(0x898784));
  for (let i = 0; i < 9; i++) block(21.23 + i * 0.313, -17.21 - i * 0.269, 0.278);
  finish('大夏书店 · 书脊招牌、黑框玻璃门及二楼转角窗', 0.47, 0.06);
  // The southern branch building has a grey joint grid, a deep horizontal
  // fascia and tall, green-tinted windows. No present-day tenancy is inferred.
  const flank = face(-21.748, -12.995, Math.PI / 2 - 0.0009);
  const front = face(-40.702, -13.044, 0.0021);
  panels(flank, 7.945, 10.63, 8, 13, 0xada9a2);
  panels(front, 19, 10.63, 19, 13, 0xada9a2);
  function band(box, w) {
    box(w / 2, -0.115, 3.647, w + 0.095, 0.25, 1.321, C(0xc4c3c0));
    for (let z of [2.949, 4.345, 9.361]) {
      box(w / 2, -0.154, z, w + 0.12, 0.331, 0.064, seal);
      box(w / 2, -0.199, z + 0.052, w + 0.124, 0.298, 0.043, steel);
    }
    box(w / 2, -0.082, 10, w + 0.094, 0.178, 1.204, C(0xc2c2be));
  }
  band(flank, 7.945);
  band(front, 19);
  // Skin the curved bay measured from the projected bank footprint.
  for (let i = 0; i < 16; i++) {
    const a = ((i - 8) * Math.PI) / 16,
      b = ((i - 7) * Math.PI) / 16;
    const pt = (q) => [-27.573 + 2.28 * Math.sin(q), -12.92 - 2.28 * Math.cos(q)];
    const [x, y] = pt(a),
      [u, v] = pt(b);
    const arc = face(x, y, (a + b) / 2);
    const w = Math.hypot(u - x, v - y);
    arc(w / 2, 0.1, 5.28, w + 0.01, 0.197, 10.56, seal);
    for (let j = 0; j < 13; j++)
      arc(w / 2, -0.008, 0.408 + 0.816 * j, w - 0.013, 0.035, 0.795, C(0xb1aaa5, 0.92 + rand() * 0.09));
    for (let z of [2.95, 4.35, 9.36, 10.59]) arc(w / 2, -0.042, z, w + 0.03, 0.18, 0.082, steel);
  }
  for (const [part, w] of [
    [flank, 7.945],
    [front, 19],
  ]) {
    for (let u = 0.052; u < w; u += 1) part(u, -0.016, 6.862, 0.016, 0.057, 4.898, seal);
    for (const z of [5.72, 7.29, 8.96]) part(w / 2, -0.018, z, w, 0.062, 0.015, seal);
  }
  for (let j = 0; j < 20; j++) block(-21.625, -12.936 + j * 0.4, 0.24);
  for (let j = 0; j < 18; j++) block(16.43, -8.83 - j * 0.429, 0.27);
  finish('正门 · 南侧临街楼圆弧转角与灰色分格');
  function casement(box, x, z, w, h, glass, n, door = false) {
    box(x, -0.076, z, w + 0.216, 0.159, h + 0.214, seal);
    box(x, -0.159, z, w, 0.014, h, C(glass));
    for (let i = 0; i <= n; i++) box(x - w / 2 + (i * w) / n, -0.18, z, 0.052, 0.063, h + 0.124, C(0x343e40));
    for (let v of [-h / 2, 0.29 * h, h / 2]) box(x, -0.183, z + v, w + 0.088, 0.073, 0.066, C(0x364245));
    box(x, -0.184, z - 0.5 * h - 0.055, w + 0.262, 0.274, 0.085, steel);
    if (door) {
      for (let sign of [-1, 1]) {
        box(x + sign * 0.083, -0.231, 1.305, 0.025, 0.069, 0.684, steel);
        box(x + (sign * w) / 4, -0.195, 1.123, w / 2 - 0.057, 0.014, 0.052, C(0x862c2d));
      }
    } else {
      for (let i = 0; i < 17; i++)
        box(
          x - w / 2 + ((i + 0.5) * w) / 17,
          -0.169,
          z + 0.044,
          0.013,
          0.003,
          h - 0.163,
          C(0x617975, 0.65 + rand() * 0.35),
        );
    }
  }
  for (let u of [2.101, 5.632]) {
    casement(flank, u, 1.49, 2.31, 2.664, 0x24343a, 2, true);
  }
  casement(flank, 3.306, 5.784, 1.93, 2.415, 0x426762, 2);
  for (let u of [1.93, 5.13, 8.33, 17.373]) {
    casement(front, u, 1.49, 2.287, 2.584, 0x324447, 2, true);
    casement(front, u, 5.784, 1.926, 2.415, 0x446765, 2);
  }
  finish('正门 · 南侧灰框青玻璃与窗台', 0.29, 0.225);

  stationAt = hall;
  // Gaskets & the external aluminium pressure caps follow the 1.221 ×
  // 1.324 m grid of the existing 16 × 10 glazed curtain wall. These are
  // profile estimates, not additional doors or openings.
  const rubber = C(0x28343a), cap = C(0xb2b9b9), trimAlloy = C(0x718389);
  for (let i = 0; i <= 16; i++) {
    const x = (i-8)*1.221;
    const base = Math.abs(x)<4.18 ? 6.49 : 3.57;
    cuboid(x,21.401,(base+16.8)*.5,.04,.02,16.8-base,cap);
    for (const sign of [-1,1]) {
      cuboid(x+sign*.035,21.463,(base+16.8)*.5,.015,.048,16.8-base,rubber);
    }
  }
  for (let row=0;row<10;row++) {
    const h=3.562+row*1.324;
    for(let i=-8;i<8;i++){
      if(row<3 && i>=-4 && i<4)continue;
      const x=(i+.5)*1.221;
      cuboid(x,21.418,h,1.163,.018,.033,trimAlloy);
      cuboid(x,21.452,h+.032,1.141,.029,.018,rubber);
    }
  }
  for (let i=0;i<8;i++) {
    const x=(i-3.5)*1.027;
    for(const sign of [-1,1]){
      cuboid(x+sign*.464,21.203,4.922,.022,.027,2.44,rubber);
      cuboid(x,21.158,4.92+sign*1.261,.94,.024,.038,trimAlloy);
    }
    // Backing plates for the two existing pull fixings.
    const hx=x+(i%2===0?1:-1)*.383;
    for(const z of [4.41,5.13])cuboid(hx,21.203,z,.069,.028,.078,cap);
  }
  // Hide the exposed edge of the glass at the existing roof's leading
  // ends; leave the holes in the steel support webs open to the light.
  for(let i=0;i<14;i++)cuboid((i-6.5)*1.24,15.684,7.112,1.23,.018,.031,trimAlloy);
  finish('理科大楼 · 幕墙胶条、压盖及玻璃门拉手底座',.34,.31);
  // Tile joints are now shaded directly on the parapet geometry below.
  const grout = C(0xa4927e);
  for (const side of [-1,1]) {
    for (let x of [5.744, 8.552]) {
      cuboid(side * x, 14.626, 1.629, 0.358, 0.461, 3.274, C(0xc3b39d));
      cuboid(side * x, 14.391, 1.628, 0.014, 0.018, 3.24, grout);
      cuboid(side * x, 14.22, 3.904, 0.026, 0.052, 1.246, C(0x8b7c71));
    }
  }
  finish('理科大楼 · 伸缩缝及平台支柱');
  // Commemorative stone on the grass left of the Science Building stairs.
  // https://sei.ecnu.edu.cn/86/0a/c33170a361994/page.htm
  const stoneX = -7.17,
    stoneY = -1.233,
    base = 0.055;
  const origin = (x, y, z) => [x + stoneX, y + stoneY, z + base];
  block(stoneX, stoneY, 0.77);
  const profile = [
    [-0.06, -0.04, 0.54, 0.225],
    [0, -0.03, 0.635, 0.301],
    [0.106, -0.02, 0.706, 0.356],
    [0.31, -0.022, 0.782, 0.434],
    [0.528, -0.013, 0.784, 0.454],
    [0.754, 0.004, 0.753, 0.436],
    [0.954, 0.015, 0.716, 0.402],
    [1.139, 0.033, 0.627, 0.369],
    [1.344, 0.051, 0.521, 0.315],
    [1.539, 0.075, 0.394, 0.272],
    [1.71, 0.084, 0.284, 0.189],
    [1.805, 0.095, 0.183, 0.136],
    [1.867, 0.102, 0.083, 0.06],
    [1.882, 0.11, 0.003, 0.003],
  ];
  function crossSection(z) {
    let j = 1;
    while (j < profile.length - 1 && z > profile[j][0]) j++;
    const a = profile[j - 1],
      b = profile[j],
      t = (z - a[0]) / (b[0] - a[0]);
    return [1, 2, 3].map((k) => a[k] * (1 - t) + b[k] * t);
  }
  const faceDepth = (x, z, back = false) => {
    const [offset, r, d] = crossSection(z);
    const t = Math.min(1, Math.abs((x - offset) / r));
    const bowl = d * Math.pow(Math.max(0, 1 - Math.pow(t, 2.35)), 0.427);
    return (
      (back ? 1 : -1) * bowl +
      0.048 * z +
      0.012 * Math.sin(13 * x + 3 * z) * Math.sin(z * 11) +
      0.0042 * Math.cos(32 * x + 18 * z) +
      0.00291 * Math.cos(25 * x - 36 * z)
    );
  };
  // Indexed grid lets the boulder normals interpolate continuously over the relief.
  const rows = 94,
    count = 108;
  for (let j = 0; j <= rows; j++) {
    const z = -0.06 + (j * 1.942) / rows;
    const [offset, r] = crossSection(z);
    for (let i = 0; i < count; i++) {
      const t = (i * 2 * Math.PI) / count;
      const x = offset + r * Math.cos(t);
      const y = faceDepth(x, z, i < count / 2);
      const crack = 0.19 * Math.pow(Math.abs(Math.cos(8 * x + 20 * z + 2.5 * Math.sin(9 * x + 2 * z))), 36);
      const light = 0.92 + rand() * 0.184 + 0.06 * Math.sin(9 * z + 5 * x) - crack;
      const v = point(origin(x, y, z), C(0xb6a693, light * Math.min(1, 0.27 + z * 2.62)));
      const u = i === count - 1 ? v - count + 1 : v + 1;
      if (j) I.push(v - count, u - count, u, v - count, u, v);
    }
  }
  finish('理科大楼草坪 · 2004 至 2006 届校友赠石', 0.89);
  // Project the tapered individual strokes onto the relief.
  function writeGlyph(ch, cx, cz, size) {
    const stamp = (x, z) => origin(x, faceDepth(x, z) - 0.0048, z);
    for (let line of marks[ch].split(' ')) {
      for (let k = 0; k < line.length - 2; k += 2) {
        const x1 = ((+line[k] - 4.5) * size) / 9 + cx,
          z1 = ((4.5 - line[k + 1]) * size) / 9 + cz;
        const x2 = ((+line[k + 2] - 4.5) * size) / 9 + cx,
          z2 = ((4.5 - line[k + 3]) * size) / 9 + cz;
        const L = Math.hypot(x2 - x1, z2 - z1);
        if (!L) continue;
        const dx = (x2 - x1) / L,
          dz = (z2 - z1) / L;
        const n = Math.ceil(L / 0.013);
        let last;
        for (let m = 0; m <= n; m++) {
          const f = m / n;
          const w = 0.0051 + 0.0028 * Math.sin((f + 0.13) * Math.PI) + 0.0015 * rand();
          const u = f * (L + 0.004) - 0.002,
            ink = 0.0021 * Math.sin(3.14159 * f);
          const x = x1 + dx * u + ink * dz,
            z = z1 + dz * u - ink * dx;
          const pair = [stamp(x - dz * w, z + dx * w), stamp(x + dz * w, z - dx * w)];
          if (last) quad(last[0], last[1], pair[1], pair[0], C(0xa42324, 0.94 + rand() * 0.106));
          last = pair;
        }
      }
    }
  }
  for (let [col, text] of ['开信息之门', '启智慧人生'].entries()) {
    [...text].forEach((ch, i) =>
      writeGlyph(
        ch,
        col === 0 ? 0.128 - i * 0.002 : -0.121 + i * 0.002,
        1.607 - i * 0.218 - 0.235 * col,
        0.17 + rand() * 0.02,
      ),
    );
  }
  finish('校友赠石 · 开信息之门，启智慧人生', 0.72);

  // A lawn inset and low hedge, kept clear of the stone and existing tree points.
  const turf = [0x63753d, 0x506833, 0x5b7539, 0x455f32];
  const sx = -15.87,
    sy = -4.76;
  const rowsGrass = 17,
    colsGrass = 22;
  for (let j = 0; j <= rowsGrass; j++)
    for (let i = 0; i <= colsGrass; i++) {
      const x = sx + (i * 10.63) / colsGrass,
        y = sy + (j * 9.22) / rowsGrass;
      const edge = i === 0 || j === 0 || i === colsGrass || j === rowsGrass;
      const d = Math.hypot(x - stoneX, y - stoneY);
      const t = point(
        [x, y, edge ? 0.013 : 0.051 + rand() * 0.013],
        C(turf[Math.floor(rand() * 4)], Math.min(1, 0.37 + 0.56 * d)),
      );
      if (i && j) I.push(t - colsGrass - 2, t - colsGrass - 1, t, t - colsGrass - 2, t, t - 1);
    }
  for (let j = 0; j < 12; j++)
    cuboid(-4.881, -4.376 + j * 0.768, 0.011, 0.696, 0.76, 0.047, C(0xc9c4b8, 0.87 + rand() * 0.13));
  for (let i = 0; i < 2800; i++) {
    const x = sx + 0.1 + rand() * 10.4,
      y = sy + 0.12 + rand() * 9.02,
      z = 0.046;
    const l = 0.026 + 0.026 * rand(),
      dx = (rand() - 0.45) * 0.043,
      dy = (rand() - 0.45) * 0.038;
    const k = point([x, y, z], C(0x394e22));
    point([x + 0.016, y - 0.008, z], C(0x485b2c));
    point([x + dx, y + dy, z + l], C(0x99ab54, rand() * 0.4 + 0.6));
    I.push(k, k + 1, k + 2);
  }
  // Dense clipped border with tips of individual leaves and scattered flowers.
  for (let i = 0; i < 19; i++) {
    const x = -14.9 + 0.48 * i,
      y = 2.617;
    block(x, y, 0.398);
    cuboid(x, y, 0.405, 0.495, 0.56, 0.582, C(0x283d1c, 0.81 + rand() * 0.18));
    for (let k = 0; k < 125; k++) {
      const u = x + (rand() - 0.5) * 0.55,
        v = y + (k % 2 ? -0.319 : 0.319) * (k < 91 ? 1 : rand());
      const z = k < 91 ? 0.164 + 0.52 * rand() : 0.669 + rand() * 0.064;
      const a = rand() * 6.283,
        d = 0.043 + 0.041 * rand(),
        p = d * Math.cos(a),
        q = d * Math.sin(a);
      const r = rand() * 0.65 + 0.37;
      quad(
        [u, v, z],
        [u + p * 0.43 - q * 0.41, v + q * 0.43 + p * 0.41, z + 0.024],
        [u + p, v + q, z + 0.073],
        [u + p * 0.43 + q * 0.41, v + q * 0.43 - p * 0.41, z + 0.032],
        C(k < 91 ? 0x4a672f : 0x779541, r),
      );
    }
  }
  for (let i = 0; i < 490; i++) {
    const x = -14.94 + 5.7 * rand(),
      y = 0.73 + 1.134 * rand(),
      z = 0.13 + rand() * 0.143;
    const k = point([x - 0.074, y - 0.025, 0.038], C(0x475a26));
    point([x + 0.074, y + 0.033, 0.038], C(0x486328));
    point([x, y, z], C(0x8b9d46));
    I.push(k, k + 1, k + 2);
    if (i % 3) continue;
    const petal = C([0xe4a139, 0xc35351, 0xd4617a, 0xe9d427][i % 4]);
    const b = point([x, y, z], C(0xe7a83e));
    for (let j = 0; j < 10; j++) {
      const a = (j * Math.PI) / 5,
        r = j % 2 ? 0.023 : 0.044;
      const id = point([x + Math.cos(a) * r, y + Math.sin(a) * r, z + r * 0.55], petal);
      I.push(b, id, j === 9 ? b + 1 : id + 1);
    }
  }
  finish('理科大楼 · 石旁草坪、花带与修剪绿篱');
  return group;
}

// Existing reconstruction coordinates are quantised to a millimetre. In the
// original export the dark hairlines on the soffit and the lettering panel
// shared depth with the stone. Keep the original profiles and all lettering.
// Replace their overlapping line meshes with footprint-filtered joints.
const masonry = `
 if(k==6 && facadeKind>1.5){
   vec2 delta=p.xy-vec2(398.47,90.55);
   vec2 gateUV=vec2(dot(delta,vec2(-.282117,.959380)),dot(delta,vec2(-.959380,-.282117)));
   float u=abs(gateUV.x),v=abs(gateUV.y),h=p.z-.065;
   vec3 nn=vec3(abs(dot(n.xy,vec2(-.282117,.959380))),abs(dot(n.xy,vec2(-.959380,-.282117))),an.z);
   if(u<6.01&&v<2.114&&h>7.70&&h<12.601) {
     vec2 tile=vec2(gateUV.x/1.0,(h-7.8)/.6);
     bool inside=nn.y<.8;
     if(inside){
       float arc=asin(clamp(gateUV.x/6.,-.8,.8))*6.;
       tile=vec2(arc/.93,gateUV.y/1.05);
     }
     float joint=stoneJoint(tile,vec2(.009,.011));
     c*=1.-.255*joint;
     if(!inside){
       float ring=length(vec2(min(4.8,u),h-4.2))-6.;
       c*=1.-.102*(1.-smoothstep(.006,.083,ring));
       c*=.985+.027*noise2(floor(tile)*11.31);
     }
   }else if(u>5.98&&u<11.12&&v<5.045&&h>0.&&h<15.01){
     if(nn.y>.94&&v>4.986){
       vec2 tile=vec2((u-7.84)/.94667,h/.6);
       c*=1.-.179*stoneJoint(tile,vec2(.008,.012));
     }
   }
 }
`
const filmGlass = `
 if(k==3&&facadeKind>.5&&facadeKind<1.5){
   // Baked UVs derive from each existing opening, so the reveal appears only
   // inside an actual glazed rectangle. The glass retains the campus probe.
   vec2 atEdge=min(tc,1.-tc);
   vec2 df=max(fwidth(tc),vec2(.001));
   float gasket=1.-min(smoothstep(.017-df.x*.6,.017+df.x*.6,atEdge.x),
                       smoothstep(.021-df.y*.6,.021+df.y*.6,atEdge.y));
   float recess=1.-smoothstep(.015,.111,min(atEdge.x,atEdge.y));
   float dust=.95+.05*smoothstep(.01,.2,tc.y);
   float near=1.-smoothstep(.09,.34,max(df.x,df.y));
   rgb=mix(rgb, rgb*(dust-.175*recess-.39*gasket)+vec3(.04,.053,.057)*gasket,near);
   rgb+=vec3(.047,.056,.068)*near*smoothstep(.91,.982,tc.y)*(1.-gasket);
 }
 if(facadeKind>3.5 && k==0){
   // bstairs.py uses 102 x 55 mm split tile with 2 mm mortar.
   vec2 q=p.xy-vec2(-159.629,63.292);
   vec2 site=vec2(dot(q,vec2(-.258337,.966055)),dot(q,vec2(-.966055,-.258337)));
   vec2 uv=vec2(abs(dot(n.xy,vec2(-.258337,.966055)))>.7?site.y:site.x,p.z);
   uv/=vec2(.102,.055);
   uv.x+=.5*mod(floor(uv.y),2.);
   float edge=stoneJoint(uv,vec2(.011,.021));
   rgb*=1.-edge*.315;
   rgb*=.978+.037*noise2(floor(uv)*7.49);
 }
 if(facadeKind>2.5 && facadeKind<3.5 && k==0){
   // Distant off-campus context masses only. Soft, estimated bays follow
   // their existing envelopes. They are not surveyed window positions.
   vec2 tile=tc;
   vec2 aa=clamp(fwidth(tile),.006,.47);
   vec2 d=abs(fract(tile)-.5);
   vec2 bands=1.-smoothstep(vec2(.276,.247)-aa*.48,vec2(.276,.247)+aa*.48,d);
   float f=bands.x*bands.y;
   float t=noise2(floor(tile)*7.16);
   vec3 pane=vec3(.205,.263,.304)*(.73+.48*t)+.206*rgb;
   rgb=mix(rgb,pane,f*.66);
   rgb*=1.-.097*stoneJoint(tile,vec2(.022,.029));
 }
`
const joints = `
float stoneJoint(vec2 uv,vec2 width){
 vec2 distToEdge=abs(fract(uv+.5)-.5);
 vec2 aa=max(fwidth(uv),vec2(.0002));
 vec2 band=1.-smoothstep(width-.61*aa,width+.61*aa,distToEdge);
 band*=min(vec2(1.),2.*width/aa);
 return max(band.x,band.y);
}
`
function refineArchitecture(campus) {
  if(!campus)return;
  const landmarks=new Set(['116940017','113655498','375944085','5699952','375969083']);
  const shared = new Map();
  for(const mesh of campus.children){
    const key=mesh.userData.key, g=mesh.geometry;
    if(!key||!g?.attributes.paint||g.index)continue;
    const gate=key==='y2021'&&g.attributes.position.count>100000;
    const context=key==='y1995'&&g.boundingSphere?.radius>1000;
    if(!gate&&!context&&!landmarks.has(key))continue;
    const base=mesh.material;
    if(!base.vertexShader.includes('vpaint=paint;')||
       !['void main(){','vec3 light=','vec3 rgb=c*light+spec;'].every(part=>base.fragmentShader.includes(part))) continue;
    if(!shared.has(base)){
      // Keep references to all scene uniforms including shadows and probes.
      const varying='varying float facadeKind;\n';
      const vs='attribute float detailKind;\n'+varying+base.vertexShader.replace('vpaint=paint;', 'vpaint=paint;facadeKind=detailKind;');
      const fs=varying+base.fragmentShader.replace('void main(){',joints+'void main(){')
        .replace('vec3 light=',masonry+'vec3 light=')
        .replace('vec3 rgb=c*light+spec;','vec3 rgb=c*light+spec;'+filmGlass);
      shared.set(base,new T.ShaderMaterial({uniforms:base.uniforms,side:base.side,vertexShader:vs,fragmentShader:fs}));
    }
    const {position,paint}=g.attributes, xyz=position.array,raw=paint.array;
    const kind=new Uint8Array(position.count);
    const uv=gate?null:context?new Float32Array(position.count*2):new Uint16Array(position.count*2);
    const keep=gate?[]:null;
    for(let i=0;i<position.count;i+=3) {
      const j=i*3, k=raw[i*4+3], red=raw[i*4];
      if(gate){
        if(k===6&&(red===137||red===103)){
          const dx=xyz[j]-398.47,dy=xyz[j+1]-90.55;
          const u=-.282117*dx+.959380*dy, v=-.959380*dx-.282117*dy;
          if(Math.abs(u)<6.013&&Math.abs(v)<2.12&&xyz[j+2]>7.76&&xyz[j+2]<12.68)continue;
          if(red===137&&Math.abs(u)<11.1&&Math.abs(v)<5.04)
            for(let l=i*4;l<(i+3)*4;l+=4){raw[l]=205;raw[l+1]=201;raw[l+2]=192;}
        }
        keep.push(i,i+1,i+2);
        if(k===6)kind.fill(2,i,i+3);
        continue;
      }
      if(key==='116940017'&&k===0&&red===214&&raw[i*4+1]===198&&raw[i*4+2]===174){
        kind.fill(4,i,i+3);continue;
      }
      if(context?k!==0:k!==3)continue;
      // A vertical rectangular pane is a pair of right triangles. Each has
      // two distinct horizontal endpoints and two height values.
      const x=xyz[j],y=xyz[j+1],z=xyz[j+2];
      const x1=xyz[j+3],y1=xyz[j+4],z1=xyz[j+5];
      const x2=xyz[j+6],y2=xyz[j+7],z2=xyz[j+8];
      const bottom=Math.min(z,z1,z2), top=Math.max(z,z1,z2),height=top-bottom;
      if(context?(height<26||bottom>1):(height<.5||height>5.1))continue;
      const lx=Math.min(x,x1,x2),ly=Math.min(y,y1,y2),dx=Math.max(x,x1,x2)-lx,dy=Math.max(y,y1,y2)-ly;
      if(context&&Math.hypot(lx+dx*.5,ly+dy*.5)<605)continue;
      const width=Math.hypot(dx,dy);
      if(context?width<5:(width<.49||width>3.21))continue;
      if((x!==x1||y!==y1)&&(x!==x2||y!==y2)&&(x1!==x2||y1!==y2))continue;
      const xmax=context?Math.max(2,Math.round(width/3)):65535;
      const ymax=context?Math.round(height/3.4):65535;
      for(let a=i;a<i+3;a++){
        const b=3*a;
        uv[2*a]=Math.round(xmax*(dx>dy?(xyz[b]-lx)/dx:(xyz[b+1]-ly)/dy));
        uv[2*a+1]=Math.round(ymax*(xyz[b+2]-bottom)/height);
        kind[a]=context?3:1;
      }
    }
    if(!kind.some(v=>v))continue;
    if(gate)g.setIndex(keep);
    if(uv)g.setAttribute('uv',new T.BufferAttribute(uv,2,!context));
    g.setAttribute('detailKind',new T.BufferAttribute(kind,1));
    mesh.material=shared.get(base);
  }
}
