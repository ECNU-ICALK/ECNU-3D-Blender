// 中北校区草坪、步道与小型设施近景。XY 是由 OpenStreetMap 数据投影的东、北向米数。
// 木椅和喷泉沿用底图中的位置与属性，临时陈设和花境为估算。
export function makeGardens(T) {
  const group = new T.Group(),
    points = [];
  const { PI, cos, sin, hypot } = Math,
    tau = PI * 2;
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const mats = new Map();
  let x = 0,
    y = 0,
    u = 1,
    v = 0,
    vert = [],
    clr = [],
    idx = [],
    seed = 8562;
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const pick = (colors) => colors[Math.floor(rnd() * colors.length)];
  const frame = (X, Y, degrees = 0) => {
    x = X;
    y = Y;
    u = cos((degrees * PI) / 180);
    v = sin((degrees * PI) / 180);
  };
  function add(p, k) {
    if (!mats.has(k)) mats.set(k, new T.Color(k));
    const c = mats.get(k);
    vert.push(x + u * p.x - v * p.y, y + v * p.x + u * p.y, p.z);
    clr.push(c.r, c.g, c.b);
  }
  function face(a, b, c, d, k, back = false) {
    const n = vert.length / 3;
    add(a, k);
    add(b, k);
    add(c, k);
    idx.push(n, n + 1, n + 2);
    if (d) {
      add(d, k);
      idx.push(n, n + 2, n + 3);
    }
    if (back) face(c, b, a, d, k);
  }
  function box(x, y, z, w, l, h, k, rot = 0) {
    const m = cos(rot) * w * 0.5,
      n = sin(rot) * w * 0.5,
      a = -sin(rot) * l * 0.5,
      b = cos(rot) * l * 0.5;
    const ring = (Z) =>
      [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ].map(([r, s]) => V(x + m * r + a * s, y + n * r + b * s, Z));
    const A = ring(z - h * 0.5),
      B = ring(z + h * 0.5);
    face(A[3], A[2], A[1], A[0], k);
    face(...B, k);
    for (let j = 0; j < 4; j++) {
      const i = (j + 1) % 4;
      face(A[j], A[i], B[i], B[j], k);
    }
  }
  function rod(A, B, r, k, sides = 4, r2 = r) {
    const D = B.clone().sub(A).normalize();
    const P = V(0, 0, 0)
        .crossVectors(D, Math.abs(D.z) < 0.9 ? V(0, 0, 1) : V(0, 1, 0))
        .normalize(),
      Q = V(0, 0, 0).crossVectors(D, P);
    const dir = (t) => P.clone().multiplyScalar(cos(t)).addScaledVector(Q, sin(t));
    let d = dir(0);
    for (let j = 1; j <= sides; j++) {
      const e = dir((j * tau) / sides);
      face(
        A.clone().addScaledVector(d, r),
        A.clone().addScaledVector(e, r),
        B.clone().addScaledVector(e, r2),
        B.clone().addScaledVector(d, r2),
        k,
      );
      d = e;
    }
  }
  function paint(x, y, a, b, w, z, k) {
    const d = hypot(a - x, b - y),
      s = (w * 0.5 * (x - a)) / d,
      t = (w * 0.5 * (b - y)) / d;
    face(V(x + t, y + s, z), V(a + t, b + s, z), V(a - t, b - s, z), V(x - t, y - s, z), k);
  }
  function finish(name, camera, look, notes, url) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vert, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(clr, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.76 }),
    );
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    const wp = ([a, b]) => [x + a * u - b * v, y + a * v + b * u].map((n) => +n.toFixed(3));
    const [X, Y] = wp(camera),
      [dx, dy] = wp(look);
    points.push({ name, x: X, y: Y, dx, dy, notes, url });
    frame(0, 0);
    vert = [];
    clr = [];
    idx = [];
  }
  const white = 0xf4f1df,
    steel = 0x526665,
    wire = 0xd8e0d9,
    dark = 0x2b3b37,
    yellow = 0xedbb4c;
  // 南向字牌。按学校公开航拍中的比例构建，面向草坪内部。
  frame(298.75, 146.6, 19.1);
  const iv = 0xfafbfa;
  box(0, 0, 0.094, 9.47, 1.05, 0.15, 0xe8e4d8);
  box(0, 0, 0.174, 9.44, 1.03, 0.038, iv);
  function bar(x, z, X, Z, w) {
    const h = hypot(x - X, z - Z),
      nx = ((Z - z) * 0.5 * w) / h,
      nz = ((x - X) * 0.5 * w) / h;
    const a = [
        V(x + nx, -0.159, z + nz),
        V(X + nx, -0.159, Z + nz),
        V(X - nx, -0.159, Z - nz),
        V(x - nx, -0.159, z - nz),
      ],
      b = a.map((p) => V(p.x, 0.159, p.z));
    face(...a, iv);
    face(...[...b].reverse(), iv);
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      face(a[k], a[j], b[j], b[k], 0xdddcd5);
    }
  }
  box(-4.165, 0, 1.08, 0.368, 0.32, 1.793, iv);
  for (let j = 0; j < 48; j++) {
    const heart = (a, y) =>
      V(
        -2.52 + 0.986 * sin(a) ** 3,
        y,
        1.16 + 0.054 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)),
      );
    const p = (tau * j) / 48,
      q = (tau * (j + 1)) / 48;
    const A = heart(p, -0.18),
      B = heart(q, -0.18),
      C = heart(q, 0.18),
      D = heart(p, 0.18);
    face(V(-2.52, -0.18, 1), B, A, null, 0xe20e28);
    face(V(-2.52, 0.18, 1), D, C, null, 0xc80920);
    face(A, B, C, D, 0xa50a20, true);
  }
  box(-2.52, 0, 0.25, 0.13, 0.24, 0.16, 0xc51624);
  box(-1.09, 0, 1.08, 0.321, 0.315, 1.78, iv);
  for (const z of [0.342, 1.102, 1.815]) box(-0.578, 0, z, 0.704, 0.315, 0.31, iv);
  function arc(x, z, r, a, b) {
    for (let j = 0; j < 17; j++) {
      const p = a + ((b - a) * j) / 17,
        q = a + ((b - a) * (j + 1)) / 17;
      const A = (t, r) => V(x + r * cos(t), -0.16, z + r * sin(t));
      const L = A(p, r - 0.149),
        M = A(p, r + 0.149),
        N = A(q, r + 0.149),
        K = A(q, r - 0.149);
      face(L, M, N, K, iv);
      const move = (p) => p.clone().add(V(0, 0.32, 0));
      face(move(K), move(N), move(M), move(L), iv);
      face(M, move(M), move(N), N, iv, true);
      face(L, K, move(K), move(L), iv, true);
      if (j === 0) face(L, move(L), move(M), M, iv, true);
      if (j === 16) face(K, N, move(N), move(K), iv, true);
    }
  }
  arc(0.755, 1.074, 0.734, 0.825, tau - 0.825);
  box(1.639, 0, 1.08, 0.32, 0.312, 1.78, iv);
  box(2.732, 0, 1.08, 0.32, 0.312, 1.78, iv);
  bar(1.72, 1.86, 2.642, 0.3, 0.299);
  for (const s of [-1, 1]) box(3.786 + 0.552 * s, 0, 1.395, 0.298, 0.32, 1.152, iv);
  arc(3.786, 0.82, 0.552, PI, tau);
  finish(
    '大草坪 · I ♥ ECNU',
    [1, -14],
    [0, 0],
    '参照校方航拍中群贤堂前的白色立体字与红心，按草坪和门廊相对位置估计大小与朝向。陈设可能更换。',
    'https://www.ecnu.edu.cn/__local/7/BE/3C/F2FDF4D9D6048A30EB022CEA0C6_5F03F0F2_D47E5.jpg',
  );
  // 木椅与底图点位匹配。原工程已含夏雨岛东北侧一张木椅，不再添加。
  const benches = [
    ['夏雨岛林下木椅', [[-88.711, 288.304, 110.23, 1]], [-86.01, 291.96]],
    ['夏雨岛东桥外木椅', [[-59.01, 307.79, 120.96, 1]], [-57.45, 312.83]],
    ['丽娃河东岸木椅', [[-12.119, 208.098, 113.44, 1]], [-8.65, 208.2]],
    [
      '共青场河岸长椅',
      [
        [-68.53, 237.15, -59.28, 1],
        [-70.866, 240.95, -59.28, 1],
        [-72.99, 244.465, -59.28, 1],
      ],
      [-74.67, 240.07],
    ],
    [
      '支河西侧木凳',
      [
        [104.717, 187.986, -60.1, 0],
        [100.811, 195.159, -60.1, 0],
      ],
      [99.5, 189.07],
    ],
  ];
  for (const [name, list, view] of benches) {
    for (const [x, y, a, hasBack] of list) {
      frame(x, y, a);
      const warm = [0x895338, 0x966044, 0xa4633e, 0x855032];
      for (let j = 0; j < 6; j++) box(0, (j - 2.5) * 0.083, 0.47, 1.77, 0.071, 0.052, pick(warm));
      if (hasBack)
        for (let j = 0; j < 4; j++)
          box(0, -0.22 - 0.021 * j, 0.618 + j * 0.107, 1.77, 0.058, 0.088, pick(warm));
      for (const s of [-1, 1]) {
        const x = 0.651 * s;
        for (const k of [-1, 1]) {
          box(x, 0.172 * k, 0.062, 0.126, 0.134, 0.096, dark);
          rod(V(x, 0.169 * k, 0.068), V(x, 0.106 * k, 0.442), 0.046, dark, 6);
        }
        box(x, 0, 0.407, 0.074, 0.484, 0.08, steel);
        if (hasBack) {
          rod(V(x, -0.167, 0.301), V(x, -0.327, 0.985), 0.038, steel);
          rod(V(x, -0.231, 0.696), V(x, 0.195, 0.696), 0.031, dark, 7);
          rod(V(x, 0.195, 0.696), V(x, 0.195, 0.484), 0.031, dark, 7);
        }
        for (let j = 0; j < 6; j++) box(x, (j - 2.5) * 0.083, 0.499, 0.017, 0.017, 0.006, steel);
      }
    }
    frame(0, 0);
    finish(
      name,
      view,
      list[Math.floor(list.length / 2)],
      '依据底图标注的棕色三人木椅，' +
        (list[0][3] ? '按有靠背的标注补木条和支架。' : '底图未注明靠背，采用低凳形式。') +
        '椅位按模型树干微调，朝向按河岸估计。',
      'https://www.openstreetmap.org/copyright',
    );
  }
  // 既有双层围墙的真实底图轮廓，内侧水平面与新添盖石分开。
  const rim = [
    [110.443, 102.07],
    [111.672, 98.079],
    [108.004, 96.981],
    [105.794, 98.167],
    [108.347, 103.168],
  ];
  for (let i = 0; i < 5; i++) {
    const [x, y] = rim[i],
      [a, b] = rim[(i + 1) % 5],
      d = hypot(x - a, y - b),
      n = Math.round(d / 0.57);
    face(V(108.9, 100, 0.493), V(a, b, 0.493), V(x, y, 0.493), null, 0x4a7771, true);
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      box(
        x + t * (a - x),
        y + t * (b - y),
        0.666,
        d / n - 0.012,
        0.286,
        0.032,
        pick([0xb99f87, 0xcfae98, 0xcfb7aa]),
        Math.atan2(b - y, a - x),
      );
    }
  }
  for (let j = 0; j < 9; j++) {
    const a = (j * tau) / 8,
      r = j === 8 ? 0 : 1.12,
      h = j === 8 ? 1.02 : 0.6;
    const at = (t) =>
      V(108.91 + (r + 0.3 * t) * cos(a), 100.06 + (r + 0.3 * t) * sin(a), 0.493 + 4 * h * t * (1 - t));
    const p = at(0);
    rod(V(p.x, p.y, 0.481), V(p.x, p.y, 0.61), 0.05, steel, 8);
    for (let i = 0; i < 12; i++)
      rod(at(i / 12), at((i + 1) / 12), 0.018, pick([0xb4d7d0, 0xdeeade, 0xceeaf2]), 5);
    const B = at(1);
    for (let i = 0; i < 15; i++) {
      const u = (tau * i) / 15,
        t = u + 0.389;
      paint(
        B.x + 0.157 * cos(u),
        B.y + 0.157 * sin(u),
        B.x + 0.157 * cos(t),
        B.y + 0.157 * sin(t),
        0.017,
        0.502,
        0x97b4ab,
      );
    }
  }
  finish(
    '图书馆前五边形水池',
    [106, 107.45],
    [108.92, 100.06],
    '沿底图喷泉的五边形池沿补石材分缝、浅水和水弧。喷头数量、形状与出水状态为模拟。',
    'https://www.openstreetmap.org/way/377498823',
  );
  // 停放示意只布置在道路与围网之间。每个轮圈、辐条、车叉和脚踏均可在网格上编辑。
  const bikeURL = 'https://xxgk.ecnu.edu.cn/43/ac/c11952a148396/page.htm';
  frame(173.8, 199.45, 19.95);
  box(0, 0, 0.087, 6.48, 0.088, 0.062, steel);
  box(0, -0.38, 0.087, 6.48, 0.088, 0.062, steel);
  for (let j = 0; j < 9; j++) {
    const x = (j - 4) * 0.743;
    for (const s of [-1, 1]) {
      const t = x + s * 0.062;
      rod(V(t, -0.387, 0.083), V(t, -0.33, 0.31), 0.016, steel, 6);
      rod(V(t, -0.33, 0.31), V(t, -0.086, 0.31), 0.016, steel, 6);
      rod(V(t, -0.086, 0.31), V(t, 0.02, 0.083), 0.016, steel, 6);
    }
    if (j === 2 || j === 6) continue;
    const cyan = [0x65aeba, 0x2483af, 0x75868a, 0xe4ae2d, 0x434949, 0x67bac5, 0x989b9d, 0x235e8a, 0xe9b32f][
      j
    ];
    const w = 0.306 + 0.023 * rnd();
    const C = (dx, dy, z) => V(x + dx, dy, z + 0.05),
      hub = (y) => C(0, y, w);
    for (const y of [-0.14, 0.87]) {
      const P = (r, t) => C(0, y + r * cos(t), w + r * sin(t));
      for (let i = 0; i < 18; i++) {
        const a = (tau * i) / 18,
          b = a + tau / 18;
        rod(P(w, a), P(w, b), 0.023, 0x232a2d, 5);
        rod(P(w - 0.028, a), P(w - 0.028, b), 0.012, 0xa7b6ba);
        rod(P(w - 0.028, a), C(((i % 2) - 0.5) * 0.067, y, w), 0.004, 0x8b9295, 3);
        if (i > 0 && i < 9) rod(P(w + 0.038, a), P(w + 0.038, b), 0.021, cyan);
      }
      rod(C(-0.066, y, w), C(0.066, y, w), 0.028, steel, 6);
    }
    const seat = C(0, 0.157, 0.808 + 0.032 * rnd()),
      crank = C(0, 0.338, 0.28),
      head = C(0, 0.723, 0.743),
      front = C(0, 0.762, 0.601);
    for (const s of [-1, 1]) {
      rod(C(0.056 * s, -0.14, w), seat, 0.017, cyan, 5);
      rod(C(0.056 * s, -0.14, w), crank, 0.016, cyan, 5);
      rod(C(0.056 * s, 0.87, w), front, 0.021, cyan, 6);
      rod(C(0.04 * s, 0.338, 0.28), C(0.04 * s, 0.338 + s * 0.128, 0.28), 0.012, steel);
      box(x + s * 0.106, 0.338 + s * 0.128, 0.33, 0.099, 0.078, 0.026, dark);
    }
    rod(seat, crank, 0.025, cyan, 7);
    rod(crank, front, 0.045, cyan, 7);
    rod(C(0, 0.223, 0.57 + 0.12 * (j % 2)), head, 0.017, cyan, 6);
    rod(front, C(0, 0.661, 1.003), 0.029, steel, 6);
    rod(C(-0.298, 0.664, 1.01), C(0.298, 0.664, 1.01), 0.014, steel, 6);
    for (const s of [-1, 1]) rod(C(s * 0.17, 0.664, 1.01), C(s * 0.303, 0.632, 1.01), 0.021, dark, 6);
    box(x, 0.155, seat.z + 0.018, 0.184, 0.214, 0.053, dark);
    box(x, 0.269, seat.z + 0.016, 0.091, 0.1, 0.036, dark);
    rod(C(0.05, -0.14, w), C(0.05, 0.34, 0.28), 0.035, 0x485054, 5);
    if (j % 3 !== 1) {
      box(x, 0.935, 0.797, 0.327, 0.214, 0.021, dark);
      for (let i = 0; i < 3; i++) {
        const z = 0.813 + i * 0.077;
        for (const s of [-1, 1]) {
          rod(V(x + s * 0.168, 0.829, z), V(x + s * 0.168, 1.049, z), 0.008, dark);
          rod(V(x - 0.168, 0.939 + 0.11 * s, z), V(x + 0.168, 0.939 + 0.11 * s, z), 0.008, dark);
        }
      }
      for (const s of [-1, 1])
        for (let i = -2; i <= 2; i++)
          rod(
            V(x + 0.084 * i, 0.939 + s * 0.11, 0.793),
            V(x + 0.084 * i, 0.939 + s * 0.11, 0.967),
            0.006,
            dark,
          );
      rod(C(0, 0.701, 0.87), C(0, 0.834, 0.79), 0.025, dark);
    }
  }
  finish(
    '河东球场围网外',
    [5.9, 4.73],
    [0, 0.37],
    '沿球场围网与路缘之间的空地，模拟学生单车入架停放。校方资料说明了停放规则，具体车位、款式和数量为示意。',
    bikeURL,
  );
  const floraURL = 'https://houqin.ecnu.edu.cn/c6/ec/c28735a313068/page.htm';
  // 低矮花境。大叶片沿茎交替，五瓣花簇按种植带成块配色。
  function border(x, y, L, w, n) {
    const c = 0x80664f;
    box(x, y, 0.078, L, w, 0.1, c);
    for (const s of [-1, 1]) {
      box(x + s * (L / 2 - 0.036), y, 0.107, 0.083, w, 0.158, 0xc0b5a1);
      box(x, y + s * 0.5 * w, 0.107, L, 0.064, 0.158, 0xc8bda8);
    }
    const hues = [0xee696d, 0xec4f77, 0xcb5273, 0xfaf3ed, 0xeab2c4, 0xcc56a5, 0x9d58a9];
    for (let i = 0; i < n; i++) {
      const xx = x + (0.49 - rnd()) * (L - 0.08),
        yy = y + (0.49 - rnd()) * (w - 0.075),
        z = 0.36 + rnd() * 0.18;
      const P = (a, r, h) => V(xx + r * cos(a), yy + r * sin(a), h);
      const a = tau * rnd(),
        tone = pick([0x4c7531, 0x5c883a, 0x365d2c, 0x668f41]);
      const hue = hues[Math.floor(9 + (4 * (xx - x)) / L + 1.2 * rnd() + 0.6 * sin(xx * 2)) % hues.length];
      rod(V(xx, yy, 0.119), V(xx, yy, z), 0.008, tone, 3);
      for (let j = 0; j < 6; j++) {
        const t = a + 2.4 * j,
          r = 0.1 + 0.082 * rnd(),
          h = 0.22 + j * 0.018;
        face(
          P(t, 0, h - 0.07),
          P(t - 0.51, r * 0.53, h + 0.033),
          P(t, r, h + 0.036),
          P(t + 0.51, r * 0.53, h + 0.033),
          tone,
          true,
        );
      }
      for (let k = 0; k < 5; k++) {
        const t = a + (k * tau) / 5;
        face(
          P(t, 0, z),
          P(t - 0.585, 0.036, z + 0.015),
          P(t, 0.061, z + 0.007),
          P(t + 0.585, 0.036, z + 0.015),
          hue,
          true,
        );
      }
      face(P(a, 0.016, z + 0.016), P(a + 2, 0.016, z + 0.016), P(a + 4, 0.016, z + 0.016), null, 0xffdf8b);
    }
  }
  frame(116.34, 44, 16.4);
  for (const s of [-1, 1]) border(s * 6.03, 0.11, 3.82, 0.48, 87);
  finish(
    '办公楼前花境',
    [2, -6.84],
    [1.8, 0.75],
    '按校后勤花坛养护记录，在现有苏铁绿篱外补低矮五星花与夏花。花期、密度与色块为模拟。',
    floraURL,
  );
  frame(303, 155, 19.1);
  border(8.72, -0.58, 4.45, 0.62, 117);
  border(-17.65, -0.58, 4.45, 0.62, 117);
  finish(
    '群贤堂前庭花境',
    [5.82, -6.13],
    [8.72, -0.58],
    '依据校后勤对群贤堂前花境的记载，将草花分布在门廊正轴两侧，避开中央视线。具体花种和边线按模型估算。',
    floraURL,
  );
  frame(-232, 345, 15);
  border(-6.12, 2.725, 4.49, 0.53, 108);
  finish(
    '河西餐厅东南花坛',
    [-3.26, -1.97],
    [-6.1, 2.7],
    '校后勤曾记录河西食堂东南侧的秋季补种。花带位置按餐厅轮廓估计，季节配色为模拟。',
    'https://houqin.ecnu.edu.cn/_t2004/e0/f5/c10882a123125/page.htm',
  );
  // 铺石只处理门前空地，外围保留行车道及原有侧石。
  function apron(x0, y0, W, L, columns, rows, z, colors) {
    box(x0, y0, z - 0.032, W, L, 0.058, 0x787570);
    for (let i = 0; i < columns; i++) {
      const X = x0 + ((i + 0.5) / columns - 0.5) * W;
      for (let j = 0; j < rows; j++) {
        const Y = y0 + ((j + 0.5) / rows - 0.5) * L;
        box(
          X,
          Y,
          z - 0.014,
          W / columns - 0.012,
          L / rows - 0.012,
          0.03,
          i === 0 || i === columns - 1 ? 0x948f82 : pick(colors),
        );
      }
    }
  }
  function channel(x, y, a, w, z) {
    box(x, y, z, 0.258, w, 0.023, 0x657173, a);
    const n = Math.floor(w / 0.062);
    for (let i = 0; i < n; i++) {
      const l = ((i + 0.5) / n - 0.5) * w;
      box(x - sin(a) * l, y + cos(a) * l, z + 0.014, 0.192, 0.036, 0.009, 0x34403e, a);
    }
  }
  const paving = [0xbeb7ad, 0xb7b0a4, 0xbeb6a8, 0xc6bfb1, 0xbbb6b1];
  frame(258.8, 130, -70.5);
  apron(0, 0.955, 9.16, 3.94, 15, 8, 0.064, paving);
  for (const s of [-1, 1]) channel(s * 4.14, 0.8, 0, 2.9, 0.076);
  finish(
    '思群堂门前广场',
    [0.85, 9.23],
    [0, -1.6],
    '以正面照片的台阶、白柱和门口留空为参照，补入门前分格铺石。石板规格和排水缝为模拟。',
    'https://www.ecnu.edu.cn/info/1426/70396.htm',
  );
  frame(-319.6, 288.5, -74.95);
  apron(0, 2.56, 7.75, 3.82, 13, 7, 0.083, paving);
  for (const s of [-1, 1]) {
    channel(s * 3.43, 2.57, 0, 3.12, 0.093);
    for (let j = 0; j < 13; j++) box(s * 4.11, 0.95 + j * 0.274, 0.085, 0.32, 0.25, 0.138, 0xa19d94);
  }
  finish(
    '枣阳路老校门内侧',
    [-1.41, 9.63],
    [0, -1.04],
    '按四柱老校门内侧的门距收拢石板铺装与边石线，铺砌细部为模拟。',
    'https://www.ecnu.edu.cn/info/1094/64583.htm',
  );
  frame(37.462, 497.555, -9.3);
  for (const s of [-1, 1]) {
    apron(s * 3.52, -9.49, 0.83, 6.71, 3, 11, 0.068, paving);
    channel(s * 2.728, -7.38, 0, 1.72, 0.068);
    for (let j = 0; j < 19; j++) box(s * 2.82, -2 - j * 0.683, 0.075, 0.054, 0.587, 0.015, white);
  }
  for (let i = 0; i < 9; i++) box((i - 4) * 0.608, -4.77, 0.064, 0.288, 1.89, 0.012, 0xe5e3d2);
  finish(
    '金沙江路门 · 光华路北端',
    [0, -16.81],
    [0, -2.1],
    '按原底图北端门区和道路走向补入口边界与铺面。校方于 2025 年发布校门调整通知，改造后的门面和标线仍待核实。',
    'https://www.ecnu.edu.cn/info/1183/70268.htm',
  );
  // 相邻两类投口的颜色、尺度与落点为示意。仅布置于步行边带。
  function bins(x, y) {
    box(x, y, 0.083, 1.14, 0.47, 0.103, 0x555956);
    for (const s of [-1, 1]) {
      const X = x + s * 0.279,
        tone = s < 0 ? 0x285c95 : 0x525453;
      box(X, y, 0.47, 0.521, 0.408, 0.755, dark);
      box(X, y - 0.21, 0.473, 0.453, 0.026, 0.615, tone);
      box(X, y - 0.21, 0.657, 0.133, 0.022, 0.035, white);
      box(X, y, 0.91, 0.495, 0.37, 0.135, 0x242d2f);
      box(X, y, 1.081, 0.57, 0.503, 0.078, dark);
      for (const a of [-1, 1]) box(X + a * 0.231, y, 0.916, 0.047, 0.404, 0.26, 0x535b56);
      for (let j = 0; j < 5; j++) box(X + (j - 2) * 0.054, y - 0.228, 0.327, 0.018, 0.013, 0.111, 0x353f46);
      box(X, y - 0.216, 0.942, 0.374, 0.042, 0.051, tone);
    }
  }
  frame(-232, 345, 15);
  bins(3.71, 3.07);
  finish(
    '河西餐厅外侧步道',
    [1.87, -3.91],
    [4.36, 2.9],
    '参照校方垃圾分类工作记录补双联分类收集箱，箱体和具体投放点均为场景模拟。',
    'https://wmzx.ecnu.edu.cn/4423/list.htm',
  );

  // 三馆草坪外侧石缘和接缝，避开校训碑及中央开阔地。
  frame(-85.424, -59.24, 15.09);
  for (let i = 0; i < 98; i++) {
    const X = (i + 0.5) * 0.77;
    box(X, 0.091, 0.068, 0.756, 0.129, 0.045, pick([0xc6bcae, 0xa7a29a, 0xb5b1a0]));
    if (i % 6 === 0) {
      for (let j = 0; j < 19; j++) {
        const off = X + 0.64 * rnd(),
          y = 0.263 + 0.41 * rnd(),
          h = 0.04 + 0.09 * rnd(),
          k = pick([0x89a155, 0x8ea44e, 0x718c3d]);
        face(V(off - 0.021, y, 0.018), V(off + 0.023, y, 0.018), V(off + 0.047, y + 0.027, h), null, k, true);
        face(
          V(off, y - 0.02, 0.018),
          V(off, y + 0.022, 0.018),
          V(off - 0.038, y + 0.026, h * 0.93),
          null,
          k,
          true,
        );
      }
    }
  }
  finish(
    '三馆前大草坪南缘',
    [42.82, 0.84],
    [13.5, 2.19],
    '循底图中三馆前大草坪的长边细化草坪边石、石缝和低矮草叶，保留中央开放草地。',
    'https://lxs.ecnu.edu.cn/cn/news/list38.psp',
  );
  group.userData.sites = points;
  return group;
}
