// 按照片与现有底图分段建立正面构件。各立面由地理底图端点定义，尺寸均为模型估算。
// d 向外，z 向上。以独立墙段为基准，避免用主楼包围盒覆盖真实折角。
export function makeHalls(T) {
  const root = new T.Group();
  root.name = '场馆、书院与食堂 · 分栋立面';
  const base = new T.BoxGeometry(),
    unit = new T.CylinderGeometry(1, 1, 1, 16);
  const sphere = new T.SphereGeometry(1, 10, 6);
  const mats = new Map();
  const stone = 0xe4e0d7,
    chalk = 0xf1efeb,
    tin = 0xaba9a0,
    silver = 0x999f9f,
    grey = 0xc6c8c5,
    slate = 0x515457,
    ink = 0x253136,
    black = 0x192125,
    terracotta = 0xad6047,
    brown = 0x764639,
    old = 0x90563f,
    red = 0x913c2c,
    gold = 0xe0b969,
    plinth = 0x948774,
    green = 0x384a2c;
  const glass = [0x425c65, 0x31444e, 0x415058, 0x384a52, 0x475e6a, 0x4d5358];
  let seq = 0,
    building,
    cx,
    cy,
    az,
    c,
    s;
  function begin(name) {
    building = new T.Group();
    building.name = name;
    root.add(building);
  }
  function station(x, y, deg) {
    cx = x;
    cy = y;
    az = (deg * Math.PI) / 180;
    c = Math.cos(az);
    s = Math.sin(az);
  }
  function wall(x, y, X, Y) {
    station((x + X) / 2, (y + Y) / 2, (Math.atan2(Y - y, X - x) * 180) / Math.PI);
    return Math.hypot(Y - y, X - x);
  }
  function put(ge, x, d, z, w, b, h, color, rotation = 0, kind = 0) {
    const key = color + kind * 0x1000000;
    if (!mats.has(key)) {
      const ma = new T.MeshStandardMaterial({
        color,
        roughness: [0.8, 0.23, 0.36][kind],
        metalness: [0.015, 0.22, 0.56][kind],
      });
      ma.name = ['墙面', '玻璃', '金属'][kind];
      mats.set(key, ma);
    }
    let m = new T.Mesh(ge, mats.get(key));
    m.position.set(cx + x * c + d * s, cy + x * s - d * c, z);
    m.rotation.set(0, -rotation, az, 'ZYX');
    m.scale.set(w, b, h);
    m.castShadow = m.receiveShadow = true;
    building.add(m);
    return m;
  }
  function box(x, d, z, w, b, h, col, kind = 0) {
    return put(base, x, d, z, w, b, h, col, 0, kind);
  }
  function beam(x1, z1, x2, z2, d, w, b, col, kind = 0) {
    return put(
      base,
      (x1 + x2) * 0.5,
      d,
      (z1 + z2) * 0.5,
      Math.hypot(x2 - x1, z2 - z1) + w * 0.35,
      b,
      w,
      col,
      Math.atan2(z2 - z1, x2 - x1),
      kind,
    );
  }
  function post(x, d, z, r, h, col, kind = 0) {
    const m = put(unit, x, d, z, r, h, r, col, 0, kind);
    m.rotateX(Math.PI / 2);
    return m;
  }
  const strokes = {
    图: '0009 008089 0989 4123 32624426 3366 4556 3758',
    书: '126265 0585868868 404928 8192',
    馆: '201103 123223 232837 5152 43428283 4449 44747545 47787848',
  };
  // 题名以手绘中心线概括，避免依赖本机字体或把实拍转作贴图。
  function sign(word, x, d, z, size, spacing, col) {
    for (let i = 0; i < word.length; i++) {
      const u = x + (i - (word.length - 1) / 2) * spacing;
      for (const run of strokes[word[i]].split(' ')) {
        for (let j = 2; j < run.length; j += 2) {
          const point = (k) => [
            u + ((Number(run[k]) - 4) * size) / 9,
            z + ((4.5 - Number(run[k + 1])) * size) / 9,
          ];
          beam(...point(j - 2), ...point(j), d, size * 0.074, size * 0.096, col, 2);
        }
      }
    }
  }
  function pane(x, d, z, w, h, cols = 3, rows = 2, frame = ink, sill = false) {
    box(x, d, z, w, 0.067, h, glass[++seq % glass.length], 1);
    for (let j = 0; j <= cols; j++)
      box(
        x + (j / cols - 0.5) * w,
        d + 0.053,
        z,
        j === 0 || j === cols ? 0.072 : 0.043,
        0.058,
        h + 0.06,
        frame,
        2,
      );
    for (let j = 0; j <= rows; j++)
      box(x, d + 0.056, z + (j / rows - 0.5) * h, w, 0.065, j === 0 || j === rows ? 0.075 : 0.044, frame, 2);
    if (sill) box(x, d + 0.054, z - h * 0.5 - 0.075, w + 0.24, 0.23, 0.105, stone);
  }
  function drain(x, d, h, col = grey) {
    post(x, d, h * 0.5 + 0.12, 0.061, h - 0.08, col);
    for (let z = 0.5; z < h; z += 2.2) post(x, d, z, 0.078, 0.072, slate, 2);
  }
  function band(w, z, body, light, detail) {
    box(0, 0.365, z, w, 0.265, 0.36, body);
    box(0, 0.514, z + 0.145, w + 0.09, 0.075, 0.102, light);
    box(0, 0.54, z - 0.137, w + 0.05, 0.12, 0.054, detail);
  }
  function doors(x, d, z, w, n) {
    pane(x, d, z + 1.319, w, 2.606, n, 1, ink);
    for (let i = 0; i < n / 2; i++) {
      const u = x + (((i + 0.5) * 2) / n - 0.5) * w;
      for (const k of [-1, 1]) box(u + k * 0.104, d + 0.12, z + 1.178, 0.032, 0.079, 0.686, silver, 2);
    }
    box(x, d + 0.096, z + 1.08, w, 0.057, 0.067, stone);
  }
  // 沿卷棚屋面原有的抛物线曲率放置边框和纵向扣缝。柱跨直接取两侧底图坐标。
  begin('游泳馆');
  const arcs = 21,
    radius = 15.895;
  station(128.56, 297.78, 20.62);
  for (let j = 0; j < arcs; j++) {
    const l = ((2 * j) / arcs - 1) * radius,
      r = ((2 * (j + 1)) / arcs - 1) * radius;
    const h = (x) => 13.073 - 4 * (x / radius) ** 2;
    for (const i of [-3, -2, -1, 0, 1, 2, 3]) beam(l, h(l), r, h(r), i * 9.755, 0.111, 0.117, silver, 2);
    box(l, 0, h(l), 0.041, 58.76, 0.053, slate, 2);
  }
  for (const [x, y, a] of [
    [145.24, 304.03, 110.61],
    [111.71, 291.51, 290.62],
  ]) {
    station(x, y, a);
    box(0, 0.143, 0.85, 57.55, 0.353, 0.33, tin);
    box(0, 0.211, 3.229, 57.55, 0.273, 0.154, stone);
    box(0, -0.958, 6.829, 57.87, 2.353, 0.288, grey);
    box(0, -0.126, 7.61, 57.859, 0.67, 1.217, grey);
    box(0, 0.253, 8.134, 57.992, 0.114, 0.115, silver, 2);
    for (let i = 0; i < 6; i++) {
      const u = (i - 2.5) * 9.319;
      pane(u, 0.197, 2.081, 8.735, 2.087, 7, 2, slate);
      box(u, -0.399, 4.914, 8.898, 0.123, 3.398, 0x314853, 1);
      for (let k = 0; k <= 6; k++) box(u + (k - 3) * 1.48, -0.316, 4.881, 0.078, 0.17, 3.433, silver, 2);
      for (let k = 0; k < 7; k++) box(u, -0.239, 5.441 + k * 0.182, 8.821, 0.127, 0.081, grey, 2);
      box(u, 0.321, 7.602, 9.299, 0.058, 0.864, 0xaeb6b9, 2);
    }
    for (let j = -3; j <= 3; j++) {
      box(j * 9.319, 0.171, 4.036, 0.536, 0.558, 5.93, grey);
      box(j * 9.319, 0.328, 1.368, 0.598, 0.375, 0.58, tin);
      box(j * 9.319, 0.398, 6.672, 0.64, 0.327, 0.425, stone);
    }
    for (let j = -2; j <= 2; j++) post(j * 9.319 + 0.409, 0.324, 4.078, 0.076, 6.124, slate, 2);
  }
  for (const [x, y, a] of [
    [138.55, 271, 20.47],
    [118.4, 324.55, 200.47],
  ]) {
    station(x, y, a);
    box(0, 0.198, 0.926, 35.9, 0.345, 0.124, tin);
    box(0, 0.145, 3.298, 35.878, 0.446, 0.146, grey);
    for (let j = 0; j < 4; j++) {
      const u = (j - 1.5) * 8.518;
      pane(u, 0.215, 2.083, 8.043, 2.096, 7, 2, slate);
      pane(u, -0.36, 5.012, 8.083, 3.191, 6, 3, silver);
    }
    for (let i = -2; i <= 2; i++) box(i * 8.51, 0.045, 4.112, 0.423, 0.6, 6.266, grey);
    box(0, 0.181, 7.876, 31.152, 0.73, 1.644, grey);
    for (let i = -10; i <= 10; i++) box(i * 1.463, 0.581, 7.843, 0.03, 0.049, 1.594, silver, 2);
    for (let i = -6; i <= 6; i++) {
      let u = i * 2.039;
      const z = 12.615 - 4 * (u / radius) ** 2;
      box(u, 0.652, (z + 9.024) * 0.5, 1.896, 0.117, z - 9.024, 0x394c55, 1);
      box(u, 0.741, (z + 9.024) * 0.5, 0.048, 0.091, z - 9.024, tin, 2);
      box(u, 0.744, 9.483, 1.896, 0.088, 0.049, grey, 2);
    }
  }
  // 活动中心。东侧两道伸出的玻璃段以入口为轴，六层主体沿原有斜边。
  begin('大学生活动中心');
  wall(12.853, 319.149, 1.412, 348.84);
  for (let j = 3; j <= 5; j++) {
    let z = 1.811 + j * 3.39;
    for (let i = -2; i <= 2; i++) pane(i * 6.124, 0.616, z, 5.671, 1.706, 5, 2, silver);
    box(0, 0.533, z - 1.209, 30.94, 0.555, 0.331, stone);
  }
  for (let i = 0; i <= 5; i++) box((i - 2.5) * 6.124, 0.411, 15.209, 0.419, 0.74, 10.23, tin);
  band(31.893, 20.121, stone, grey, slate);
  wall(13.5, 326.4, 5.7, 346.7);
  box(0, 0.145, 9.194, 21.936, 0.377, 1.42, stone);
  box(0, 0.472, 9.982, 21.978, 0.297, 0.135, grey);
  for (const side of [-1, 1]) {
    box(side * 7.189, 0.318, 4.574, 7.442, 0.231, 7.986, 0xafa890);
    box(side * 3.24, 0.456, 4.61, 0.417, 0.638, 8.044, stone);
  }
  for (const e of [
    [12.548, 328.939, 11.157, 332.798],
    [8.213, 340.459, 6.736, 344.284],
  ]) {
    let w = wall(...e);
    pane(0, 0.484, 4.446, w - 0.187, 7.981, 4, 6, ink);
    for (let j = 0; j <= 2; j++) box(0, 0.568, 2.843 * j + 2.793, w + 0.042, 0.179, 0.134, silver, 2);
    for (const s of [-1, 1]) box(s * (w * 0.5 - 0.054), 0.576, 4.395, 0.097, 0.244, 8.247, grey);
  }
  station(9.625, 336.61, 111.075);
  doors(0, 0.318, 0.417, 2.847, 4);
  pane(0, 0.355, 5.715, 5.515, 4.712, 6, 4, slate);
  box(0, 0.856, 3.245, 5.564, 1.604, 0.219, tin, 2);
  for (let i = -2; i <= 2; i++) box(i * 1.035, 0.785, 3.13, 0.058, 1.577, 0.111, slate, 2);
  // 老图书馆。三格题名独立，钢窗上部保留多段横梃。
  begin('老图书馆');
  const oldWidth = wall(11.605, 183.44, 74.772, 206.103);
  box(0, 0.418, 5.463, oldWidth, 0.179, 10.998, chalk);
  box(0, 0.531, 0.379, oldWidth, 0.324, 0.749, tin);
  for (let i = -9; i <= 9; i++) {
    const x = i * 3.465;
    const key = Math.abs(i) < 2;
    for (let j = 0; j < 3; j++) {
      const z = (j + 0.556) * 3.72;
      if (j === 0 && key) {
        doors(x, 0.83, 0.389, 2.725, 4);
        continue;
      }
      pane(x, key ? 0.821 : 0.557, z, key ? 2.956 : 2.29, 2.745, 4, 3, brown, true);
      box(x, key ? 0.944 : 0.689, z + 0.334, key ? 2.956 : 2.292, 0.078, 0.091, brown);
    }
    if (key) {
      box(x, 0.866, 7.674, 3.119, 0.222, 1.441, stone);
      for (let sign of [-1, 1]) {
        const u = x + sign * 1.243;
        for (let z of [7.277, 7.685, 8.095]) {
          box(u, 1.013, z, 0.381, 0.077, 0.052, tin);
          box(u + sign * 0.167, 1.025, z + 0.089, 0.041, 0.069, 0.211, tin);
          box(u - sign * 0.167, 1.025, z - 0.086, 0.041, 0.069, 0.211, tin);
          box(u, 1.027, z + 0.077, 0.038, 0.071, 0.165, tin);
        }
      }
    }
  }
  for (let i = 0; i <= 19; i++) {
    let x = (i - 9.5) * 3.465,
      key = Math.abs(x) < 6;
    box(x, key ? 0.954 : 0.596, 5.671, key ? 0.31 : 0.274, key ? 0.561 : 0.38, 10.79, brown);
    if (key) box(x, 1.241, 5.672, 0.147, 0.085, 10.781, stone);
  }
  sign('图书馆', 0, 1.093, 7.67, 1.076, 3.465, ink);
  band(oldWidth, 10.978, stone, grey, brown);
  box(0, 0.874, 3.536, 10.766, 1.205, 0.375, grey);
  box(0, 1.46, 3.737, 10.823, 0.226, 0.117, brown);
  // 俊秀楼。门位由平台轮廓决定，尖出屋顶的墙肋和圆形窗间柱依据校庆照片。
  begin('俊秀楼');
  const jw = wall(18.064, 372.989, 48.905, 367.911);
  box(0, 0.304, 8.593, jw, 0.339, 16.7, 0xc7cbc4);
  box(-14.052, 0.57, 8.542, 2.748, 0.606, 17.009, 0xb8bdb9);
  const pitch = 6.852;
  for (let j = 1; j < 5; j++) {
    const z = (j + 0.519) * 3.39;
    for (let i = 0; i < 4; i++) {
      let x = (i - 1.5) * pitch + 1.18;
      pane(x, 0.579, z, 6.327, 1.934, 9, 1, ink);
      for (let k of [-1, 1]) {
        post(x + k * 1.1, 0.941, z, 0.14, 2.173, chalk);
        post(x + k * 1.1, 0.941, z - 1.037, 0.169, 0.129, tin);
        post(x + k * 1.1, 0.941, z + 1.03, 0.168, 0.096, tin);
      }
      box(x, 0.654, z + 0.637, 6.337, 0.124, 0.057, slate, 2);
    }
    box(1.18, 0.774, z - 1.271, 27.682, 0.673, 0.522, stone);
    box(1.18, 1.125, z - 0.965, 27.702, 0.065, 0.138, tin, 2);
    box(1.18, 1.126, z - 1.153, 27.715, 0.044, 0.074, grey);
    box(1.18, 0.728, z + 1.083, 27.685, 0.676, 0.247, stone);
  }
  for (let i = -2; i <= 2; i++) {
    const x = 1.18 + i * pitch;
    box(x, 0.761, 8.74, 0.59, 0.94, 17.302, stone);
    for (let k of [-1, 1]) box(x + k * 0.197, 1.241, 8.863, 0.087, 0.182, 17.335, grey);
  }
  station(25.65, 371.044, -9.17);
  doors(-3.481, -0.288, 0.69, 7.215, 6);
  pane(4.019, -0.158, 2.217, 6.854, 1.529, 5, 1, slate);
  box(0, 0.065, 3.37, 17.462, 2.196, 0.529, silver, 2);
  box(0, 1.17, 3.364, 17.504, 0.113, 0.464, grey, 2);
  for (let i = -7; i <= 7; i++) box(i * 1.121, 1.241, 3.366, 0.016, 0.023, 0.447, slate, 2);
  for (let i = -3; i <= 3; i++) post(2.2 * i, 0.851, 3.075, 0.12, 0.078, chalk);
  // 逸夫楼。朝东门厅上方有通透连廊，左边弧形墙沿实际多边形的折点。
  begin('逸夫楼 · 学术交流中心');
  station(112.614, -98.241, 105.94);
  pane(0, -0.884, 3.923, 9.143, 7.231, 9, 6, ink);
  box(0, -0.791, 0.512, 9.228, 0.203, 0.243, tin);
  doors(0, 1.017, 0.44, 3.915, 4);
  for (let s of [-1, 1]) {
    box(s * 2.21, 0.497, 1.826, 0.53, 1.078, 2.86, plinth);
    box(s * 2.21, 1.063, 1.84, 0.543, 0.135, 2.884, grey);
    put(sphere, s * 0.888, 1.106, 2.79, 0.195, 0.221, 0.23, red);
    post(s * 0.888, 1.106, 2.478, 0.019, 0.189, gold, 2);
  }
  box(0, 0.401, 3.542, 5.358, 1.353, 0.774, plinth);
  box(0, 1.097, 3.161, 5.379, 0.103, 0.059, gold, 2);
  for (let i = -3; i <= 3; i++) {
    box(i * 1.812, 0.213, 9.919, 0.261, 5.19, 0.241, grey);
    for (let j = 0; j < 2; j++)
      box(i * 1.812 - 0.846, 0.328 + j * 1.693, 9.702, 2.425, 0.104, 0.11, stone).rotateZ(0.808);
  }
  box(0, 2.81, 9.837, 13.966, 0.275, 0.813, stone);
  const curve = [
    [107.99, -92.77],
    [108.83, -91.49],
    [109.27, -90.6],
    [110.5, -87.7],
    [111.4, -83.3],
    [111.4, -79.6],
    [110.7, -75.6],
  ];
  for (let j = 1; j < curve.length; j++) {
    const w = wall(...curve[j - 1], ...curve[j]);
    box(0, 0.513, 6.897, w + 0.241, 0.347, 13.333, 0xc9cac2);
    box(0, 0.658, 13.743, w + 0.345, 0.39, 0.247, tin);
    box(0, 0.727, 13.072, w + 0.215, 0.278, 0.142, stone);
    if (j >= 4) pane(0, 0.785, 4.03, w - 0.27, 4.84, 2, 3, grey);
  }
  // 两岸食堂。实拍中的题名参照竖排布置，笔画用模型几何表示。
  Object.assign(strokes, {
    河: '0112 0314 0725 3181 717959 3336 33555636',
    东: '0181 41333484 444929 2608 6678',
    西: '0080 30342415 505566 1218 12727818',
    食: '4003 4083 4243 232918 23666626 2464 365788 7766',
    堂: '1012 4042 8072 0204 028284 23555525 4658 2676 0888',
  });
  function title(word, u, d, z, h, col) {
    for (let i = 0; i < word.length; i++) sign(word[i], u, d, z - i * (h * 1.307), h, 0, col);
  }
  begin('河东食堂');
  wall(252.584, 195.071, 306.291, 214.751);
  const sand = 0xd1b692;
  for (const side of [-1, 1]) {
    let x = side * 14.291;
    box(x, 0.556, 6.511, 22.692, 0.157, 12.897, sand);
    for (let i = -3; i <= 3; i++) {
      let u = x + i * 3.034;
      pane(u, 0.704, 3.835, 2.318, 6.167, 2, 4, slate);
      pane(u, 0.71, 10.082, 2.073, 2.54, 2, 1, slate);
      for (let j of [-1, 1]) box(u + j * 1.227, 0.915, 3.747, 0.173, 0.592, 6.994, stone);
    }
    box(x, 0.755, 7.421, 22.798, 0.795, 0.292, stone);
    box(x, 0.742, 12.776, 22.752, 0.761, 0.254, tin);
  }
  // 两端附体在主楼前凸约 2 米。立柱与顶部窄窗均贴合东侧转角。
  for (let k of [1, -1]) {
    let w = k === 1 ? wall(307.063, 212.644, 312.15, 214.507) : wall(248.173, 191.379, 253.261, 193.252);
    box(0, 0.364, 5.132, w + 0.099, 0.356, 10.235, sand);
    for (let z of [5.424, 8.578])
      for (let x of [-1.771, -0.488]) pane(x * k, 0.592, z, 0.753, 1.842, 1, 1, brown);
    for (let j = 1; j < 13; j++) box(0, 0.552, j * 0.776, w, 0.016, 0.013, 0xb3967b);
    doors(-1.029 * k, 0.621, 0.187, 2.744, 2);
    box(-0.909 * k, 1.126, 3.742, 3.673, 1.622, 0.231, plinth);
    if (k === 1) title('河东食堂', 1.434, 0.659, 9.246, 0.65, stone);
  }
  wall(278.147, 200.237, 283.31, 202.133);
  doors(0, 0.256, 0.145, 4.394, 4);
  box(0, 0.682, 3.274, 5.767, 1.415, 0.228, slate);
  // 河西食堂。根据带窗和环形挑檐的照片将前缘分为连续弧段；
  // 附加于原矩形楼体的浅弧只表示入口形态，不改变室内布局。
  begin('河西食堂');
  const hexi = [-240.09, 347.172, 14.54];
  station(...hexi);
  const ochre = 0xcbb171;
  box(0, 0.459, 5.08, 25.013, 0.241, 10.054, ochre);
  doors(0, 0.69, 0.18, 7.567, 6);
  for (const k of [-1, 1]) {
    pane(k * 5.076, 0.677, 1.781, 2.61, 2.61, 2, 1, ink);
    post(k * 4.467, 1.371, 1.781, 0.244, 3.365, silver, 2);
    box(k * 8.352, 0.726, 5.117, 3.025, 0.624, 10.142, ochre);
    pane(k * 7.864, 1.143, 5.686, 0.77, 7.893, 1, 8, slate);
  }
  for (const i of [-3, -1, 1, 3]) {
    post(i * 1.196, 1.372, 3.177, 0.022, 0.439, brown);
    put(sphere, i * 1.196, 1.372, 2.813, 0.293, 0.274, 0.266, 0xa72529);
    post(i * 1.196, 1.372, 2.58, 0.114, 0.065, gold, 2);
    post(i * 1.196, 1.372, 2.358, 0.034, 0.377, red);
  }
  title('河西食堂', 9.069, 1.184, 9.34, 0.659, stone);
  let phi = (hexi[2] * Math.PI) / 180;
  const edge = (u) => {
    const shift = 2.105 - 1.134 * (u / 7) ** 2;
    return [
      hexi[0] + Math.cos(phi) * u + Math.sin(phi) * shift,
      hexi[1] + Math.sin(phi) * u - Math.cos(phi) * shift,
    ];
  };
  for (let i = -6; i < 6; i++) {
    let w = wall(...edge(i * 1.166), ...edge((i + 1) * 1.166));
    box(0, -0.536, 3.742, w + 0.045, 1.135, 0.826, ochre);
    box(0, 0.071, 3.388, w + 0.037, 0.096, 0.136, tin);
    pane(0, 0.035, 5.064, w - 0.04, 1.807, 1, 1, ink);
    box(0, -0.09, 6.614, w + 0.054, 0.289, 1.31, ochre);
    pane(0, -0.237, 8.535, w - 0.05, 2.32, 1, 1, ink);
    if (i % 2 === 0) {
      box(-w * 0.5, -0.223, 8.545, 0.163, 0.428, 2.524, sand);
      box(-w * 0.5, 0.09, 10.146, 0.188, 1.892, 0.239, sand);
    }
    box(0, 0.992, 10.161, w + 0.087, 0.166, 0.283, ochre);
    box(0, -0.431, 9.887, w + 0.084, 0.315, 0.28, sand);
  }
  // 丽娃餐厅三组门分别依其原始玻璃段中心设置。入口上方金属板与把手是外观近似。
  begin('丽娃餐厅');
  station(-51.062, -294.23, 0.256);
  for (let i of [-1, 0, 1]) {
    let x = i * 6.017;
    pane(x, 0.484, 2.075, 4.874, 3.327, 6, 3, ink);
    doors(x, 0.645, i === 0 ? 0.497 : 0.342, 3.5, 4);
    for (let s of [-1, 1]) box(x + s * 2.553, 0.545, 2.095, 0.216, 0.183, 3.424, tin);
    box(x, 2.807, 4.061, 6.01, 0.137, 0.492, silver, 2);
    for (let k = -2; k <= 2; k++) {
      box(x + k * 1.082, 1.482, 3.808, 0.055, 2.634, 0.084, slate, 2);
      post(x + k * 1.082, 2.224, 3.71, 0.075, 0.043, chalk);
    }
  }
  box(0, 2.864, 4.327, 18.172, 0.182, 0.081, stone);
  box(0, 2.871, 3.847, 18.166, 0.173, 0.046, slate);
  for (let i = -3; i <= 3; i++) pane(i * 5.626, 0.463, 5.592, 5.02, 1.759, 5, 2, slate);
  band(42.46, 7.301, grey, stone, tin);
  return root;
}
