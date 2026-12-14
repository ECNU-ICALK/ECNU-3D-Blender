// 校方实拍可辨认的正面构件。各立面由地理底图端点定义，尺寸均为模型估算。
// d 向外，z 向上。以独立墙段为基准，避免用主楼包围盒覆盖真实折角。
export function makeDistinct(T) {
  const root = new T.Group();
  root.name = '院系建筑 · 实拍立面';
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
    体: '301203 2229 3383 6069 635537 6387 4777',
    育: '4051 0181 413214 1463 6384 2529 25757969 2676 2777',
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
  // 图书馆。低层门厅依两段真实折线划分，避开入口前的台阶。
  begin('图书馆');
  wall(87.11, 114.86, 104.61, 120.43);
  box(0, 0.29, 8.02, 18.49, 0.63, 2.03, chalk);
  for (let j = -8; j <= 8; j++) box(j * 1.029, 0.609, 8.02, 0.013, 0.012, 1.98, grey);
  box(0, 0.51, 7.003, 18.66, 0.27, 0.105, tin);
  sign('图书馆', 1.76, 0.725, 8.07, 1.06, 3.87, ink);
  box(-7.35, -0.02, 3.53, 3.54, 0.67, 7.02, chalk);
  for (let j = 1; j < 13; j++) box(-7.36, 0.32, j * 0.548, 3.5, 0.014, 0.017, grey);
  post(6.92, -0.12, 3.88, 0.45, 6.45, chalk);
  post(6.92, -0.12, 0.862, 0.51, 0.21, tin);
  for (const e of [
    [90.53, 118.86, 97.01, 120.89],
    [97.01, 120.89, 99.7, 124.53],
  ]) {
    const w = wall(...e);
    pane(0, 0.19, 3.94, w - 0.073, 6.05, Math.round(w / 1.09), 5, ink);
    box(0, 0.26, 2.85, w, 0.175, 0.158, ink);
    for (let i = -1; i <= 1; i++) {
      box((i * w) / 3, 0.291, 1.9, 0.061, 0.046, 1.94, black, 2);
      box((i * w) / 3 + 0.096, 0.354, 1.92, 0.034, 0.058, 0.53, silver, 2);
    }
  }
  for (const e of [
    [98.72, 126.58, 105.56, 128.72],
    [103.61, 134.78, 110.39, 136.94],
    [108.51, 142.78, 113.08, 144.25],
  ]) {
    let w = wall(...e);
    box(0, 0.362, 3.55, w, 0.16, 7.03, stone);
    pane(0, 0.48, 2.1, w - 0.45, 2.34, 5, 1, ink);
    pane(0, 0.48, 5.65, w - 0.45, 2.11, 5, 1, ink);
    box(0, 0.535, 6.1, w - 0.37, 0.044, 0.102, ink);
  }
  function redStacks(edge, rows, bays, z0, h, cap, capRows = 1) {
    const w = wall(...edge),
      pitch = (w - 0.58) / bays;
    box(0, 0.41, z0 + rows * h * 0.5, w, 0.138, rows * h, terracotta);
    for (let i = 0; i < bays; i++) {
      const u = pitch * (i + 0.5 - bays / 2);
      for (let j = 0; j < rows; j++) {
        let z = z0 + (j + 0.71) * h;
        pane(u, 0.546, z, pitch - 0.57, h * 0.438, Math.max(4, Math.floor(pitch / 0.84)), 1);
        box(u, 0.611, z + h * 0.095, pitch - 0.58, 0.057, 0.055, ink, 2);
      }
      if (capRows) pane(u, 0.755, z0 + rows * h + cap * 0.51, pitch - 0.52, 1.4, 7, 1, slate);
    }
    for (let i = 0; i <= bays; i++) {
      box(pitch * (i - bays / 2), 0.63, z0 + rows * h * 0.5, 0.55, 0.415, rows * h, rows > 4 ? grey : old);
    }
    box(0, 0.502, z0 + rows * h + cap * 0.5, w + 0.2, 0.406, cap, stone);
    box(0, 0.628, z0 + rows * h, w + 0.24, 0.274, 0.105, plinth);
  }
  redStacks([47.12, 106.83, 85.76, 119.09], 3, 7, 0.04, 3.335, 2.95);
  redStacks([72.5, 148.88, 97.95, 156.97], 6, 4, 10.38, 3.077, 3.75);
  wall(68.73, 144.99, 73.29, 146.44);
  box(0, 0.258, 25.5, 4.77, 0.53, 27.085, grey);
  pane(-0.81, 0.56, 24.3, 2.6, 23.8, 2, 19, slate);
  box(0, 0.564, 37.96, 4.88, 0.31, 2.27, stone);
  // 文科楼北面。连续竖肋与深色层间板，顶部为带状玻璃冠楼。
  begin('文科大楼');
  for (const e of [
    [253.82, -16.98, 220.06, -26.98, 11],
    [272.01, -16.86, 255.27, -21.82, 5],
    [224.21, -40.87, 247.08, -34.09, 7],
    [250.61, -38.24, 276.15, -30.68, 8],
  ]) {
    const w = wall(...e.slice(0, 4)),
      n = e[4],
      pitch = (w - 0.32) / n;
    box(0, 0.667, 29.05, w, 0.144, 50.15, brown);
    for (let i = 0; i < n; i++) {
      let x = (i + 0.5 - n * 0.5) * pitch;
      for (let j = 1; j < 18; j++) {
        let z = (j + 0.51) * 3;
        box(x, 0.757, z, pitch - 0.6, 0.076, 1.865, glass[(i + j) % glass.length], 1);
        box(x, 0.82, z, 0.054, 0.065, 1.889, slate, 2);
        box(x, 0.82, z + 0.528, pitch - 0.621, 0.075, 0.068, ink, 2);
      }
    }
    for (let i = 0; i <= n; i++) {
      let x = (i - n * 0.5) * pitch;
      box(x, 0.908, 29.64, 0.684, 0.565, 50.79, plinth);
      for (const k of [-1, 1]) box(x + k * 0.363, 1.116, 29.64, 0.143, 0.234, 51.18, stone);
      for (let j = 2; j < 18; j++) box(x, 1.21, j * 3, 0.89, 0.231, 0.216, tin);
      box(x, 1.108, 54.6, 0.967, 0.351, 0.945, grey);
    }
    box(0, 1.151, 45.08, w + 0.59, 0.412, 1.1, grey);
    box(0, 1.326, 45.73, w + 0.64, 0.224, 0.126, stone);
  }
  station(253.2, -28.12, 0);
  for (const [i, h, r, col] of [
    [58.04, 2.13, 8.75, grey],
    [60, 2, 8.497, 0x386477],
    [62, 2.07, 8.78, grey],
    [63.11, 0.165, 8.82, tin],
  ]) {
    const m = post(0, 0, i, r, h, col, i === 60 ? 1 : 0);
    m.geometry = new T.CylinderGeometry(1, 1, 1, 64);
  }
  for (let j = 0; j < 64; j++) {
    let a = (Math.PI * 2 * j) / 64;
    post(8.493 * Math.cos(a), 8.493 * Math.sin(a), 60, 0.047, 2.078, black, 2);
    if (j % 8 === 1) post(6.3 * Math.cos(a), 6.3 * Math.sin(a), 63.73, 0.061, 1.54, silver, 2);
  }
  // 体育馆。沿正门朝北的立面轴放置石框，低墙的体育主题浮雕采用独立几何。
  begin('体育馆');
  station(356.5, 57.69, 195.19);
  box(0, 0.16, 3.64, 21.3, 0.23, 5.89, 0x968e84);
  box(0, 0.21, 6.38, 21.6, 0.37, 0.182, stone);
  for (let i = -6; i <= 6; i++) box(i * 1.56, 0.282, 3.61, 0.021, 0.014, 5.39, plinth);
  for (let j = 1; j <= 4; j++) box(0, 0.289, 0.75 + j * 1.12, 21.19, 0.015, 0.021, plinth);
  for (const [x, z, X, Z, w] of [
    [-9, 5.13, -5.74, 3.99, 0.214],
    [-5.74, 3.99, -4.08, 4.33, 0.262],
    [-4.08, 4.33, -2.11, 3.69, 0.31],
    [-7.53, 2.14, -4.27, 4.46, 0.53],
    [-6.7, 2.35, -4.75, 3.3, 0.357],
    [-4.75, 3.3, -1.9, 3.78, 0.523],
    [-2.33, 5.27, 0.68, 3.81, 0.49],
    [0.68, 3.81, -1.22, 2.16, 0.594],
    [-2.21, 5.22, -1.32, 3.43, 0.493],
    [-1.32, 3.43, -3.31, 2, 0.46],
    [0.61, 3.94, 3.89, 4.82, 0.416],
    [2.91, 4.61, 5.12, 4.21, 0.502],
    [3.1, 4.54, 4.02, 2.22, 0.437],
    [4.02, 2.22, 6.17, 1.84, 0.39],
    [6.3, 4.88, 6.94, 3.66, 0.323],
    [6.94, 3.66, 9.5, 4.9, 0.456],
    [6.94, 3.66, 7.88, 2.32, 0.434],
    [1.5, 6.22, 8.72, 5.45, 0.149],
  ])
    beam(x, z, X, Z, 0.406, w, 0.21, grey);
  for (let i = 0; i < 4; i++)
    beam(-9, 5.03 - 0.09 * i, -5.39, 3.72 - 0.09 * i, 0.567, 0.052, 0.07, silver, 2);
  for (let i = 0; i < 15; i++)
    beam(
      7 + i * 0.22,
      2.96 + (i % 2) * 0.12,
      7 + (i + 1) * 0.22,
      2.96 + ((i + 1) % 2) * 0.12,
      0.467,
      0.068,
      0.095,
      stone,
      2,
    );
  for (const [x, z, r] of [
    [-9.17, 5.01, 0.234],
    [-8.45, 4.78, 0.18],
    [-8.85, 2.81, 0.203],
    [-2.77, 5.69, 0.367],
    [-1.88, 4.19, 0.32],
    [-3.28, 4.84, 0.192],
    [4.37, 4.89, 0.25],
    [7.52, 4.6, 0.45],
  ])
    put(sphere, x, 0.439, z, r, r * 0.97, r, silver, 0, 2);
  box(0, 0.85, 0.26, 21, 1.34, 0.53, plinth);
  box(0, 0.832, 0.58, 20.87, 1.21, 0.2, green);
  for (let i = -5; i <= 5; i++) {
    let x = i * 1.88;
    post(x, 0.91, 1, 0.138, 0.84, brown);
    for (let j = 0; j < 11; j++) {
      let a = (j * Math.PI * 2) / 11 + i * 1.749,
        l = 0.658 + 0.14 * Math.cos(a);
      let m = put(
        sphere,
        x + Math.cos(a) * 0.34,
        0.94 + Math.sin(a) * 0.38,
        1.39 + 0.17 * Math.cos(3 * a),
        l,
        0.126,
        0.073,
        [0x36452b, 0x3f5a2c, 0x577242][j % 3],
      );
      m.rotation.set(0, 0.16 + 0.43 * Math.cos(6 * a), az - a, 'ZYX');
    }
  }
  wall(368.95, 51.98, 348.67, 46.47);
  pane(0, 0.431, 12.36, 32.64, 9.94, 29, 6, silver);
  wall(364.78, 53.15, 351.7, 49.62);
  const rose = 0xc4a697;
  box(0, 0.078, 15.88, 13.64, 0.684, 3.2, rose);
  for (let i = -6; i <= 6; i++) box(i, 0.426, 15.89, 0.015, 0.021, 3.15, plinth);
  for (let i = 0; i < 3; i++) box(0, 0.423, 15.07 + i * 0.8, 13.56, 0.025, 0.019, plinth);
  sign('体育馆', 0, 0.54, 15.89, 0.94, 2.51, gold);
  for (const u of [-6, 6]) box(u, 0.171, 10.88, 1.52, 0.72, 7.18, rose);
  pane(0, 0.51, 10.73, 10.51, 6.8, 13, 3, ink);
  for (const u of [-3.4, 3.4]) box(u, 0.657, 10.98, 0.381, 0.324, 7.03, rose);
  box(0, 1.25, 12.88, 10.67, 2.07, 0.165, tin, 2);
  for (let i = -2; i <= 2; i++) post(2.09 * i, 2, 12.773, 0.122, 0.081, chalk);
  wall(391.24, 53.98, 328.7, 37.01);
  pane(0, 0.505, 20.15, 57.77, 2.96, 61, 2, silver);
  for (let i = -5; i <= 5; i++) box(i * 5.286, 0.716, 20.32, 0.48, 0.372, 4.47, stone);
  // 老理科三馆。主楼原件已有山花和缠枝脊饰，在此补立面分缝、雨水管和檐下阴影。
  begin('理科三馆 · 地理馆');
  station(-169, -65.3, 90 + (0.26 * 180) / Math.PI);
  for (const side of [-1, 1]) {
    for (const u of [11.3, 26.72, 41.17]) {
      drain(0.5 + u * side, 7.996, 12.6, stone);
      beam(0.5 + u * side, 0.355, 0.5 + u * side + 0.318 * side, 0.176, 8.116, 0.143, 0.105, grey);
    }
    for (const z of [4.46, 8.521, 12.333]) {
      box(26.39 * side + 0.575, 7.759, z, 31.51, 0.146, 0.081, tin);
      box(26.39 * side + 0.575, 7.819, z + 0.074, 31.51, 0.137, 0.094, stone);
    }
    for (let i = 0; i < 8; i++)
      box(side * (10.68 + (i + 0.5) * 3.95) + 0.49, 7.91, 12.35, 0.178, 0.245, 0.429, stone);
    drain(side * 9.883, 10.835, 16.631, grey);
    for (let j = 0; j < 11; j++) box(side * 9.712, 10.538, 0.963 + j * 1.342, 0.969, 0.039, 0.02, tin);
  }
  // 沿各楼的实际折点分别铺设正立面窗墙，留出门廊的前凸部分。
  function courtWing(edge, n) {
    const w = wall(...edge),
      pitch = w / n;
    box(0, 0.431, 5.6, w + 0.024, 0.16, 11.06, stone);
    box(0, 0.51, 0.486, w, 0.181, 0.824, tin);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5 - n * 0.5) * pitch;
      let width = Math.min(pitch * 0.621, 2.38);
      box(u, 0.517, 5.835, width + 0.285, 0.119, 10.13, 0x86827e);
      for (let j = 0; j < 3; j++) {
        let z = (j + 0.543) * 3.72;
        pane(u, 0.605, z, width, 2.36, 3, 3, silver, true);
        if (j !== 2) {
          box(u, 0.641, z + 1.859, width + 0.204, 0.138, 0.981, chalk);
          for (const k of [-1, 1]) {
            box(u, 0.725, z + 1.859 + 0.323 * k, width * 0.75, 0.071, 0.063, grey);
            box(u + width * 0.365 * k, 0.722, z + 1.868, 0.064, 0.058, 0.677, grey);
            beam(u - 0.21, z + 1.86, u, z + 1.86 + 0.186 * k, 0.73, 0.054, 0.051, tin);
            beam(u + 0.21, z + 1.86, u, z + 1.86 + 0.186 * k, 0.73, 0.054, 0.051, tin);
          }
        }
      }
    }
    band(w, 10.975, stone, chalk, tin);
    box(0, 0.547, 11.207, w + 0.33, 0.37, 0.124, slate);
    for (const k of [-1, 1]) drain(k * (w / 2 - 0.313), 0.737, 10.98, grey);
  }
  // 院侧山墙和小门厅。尺寸根据各自的基座扣除出檐宽度。
  function gable(e) {
    const w = wall(...e),
      rise = (w + 0.9) * 0.235;
    box(0, 0.445, 3.774, w + 0.079, 0.226, 7.294, chalk);
    box(0, 0.715, 2.828, w * 0.745, 0.798, 0.528, stone);
    for (const k of [-1, 1]) {
      box(k * (w / 2 - 0.482), 0.567, 3.723, 0.487, 0.55, 7.391, stone);
      box(k * 1.31, 0.621, 1.591, 0.291, 0.313, 2.474, tin);
      box(k * 1.555, 0.613, 1.638, 0.134, 0.355, 2.411, stone);
    }
    pane(0, 0.635, 1.43, 2.348, 2.421, 4, 3, ink);
    for (const k of [-1, 1]) box(k * 0.082, 0.775, 1.359, 0.025, 0.056, 0.465, gold, 2);
    for (let i = -1; i <= 1; i++) pane(i * w * 0.248, 0.592, 5.364, 1.455, 2.431, 3, 3, silver, true);
    band(w, 7.325, stone, chalk, tin);
    for (const k of [-1, 1]) {
      beam(0, 7.44 + rise - 0.342, k * (w * 0.5 - 0.146), 7.44, 0.529, 0.24, 0.17, red);
      beam(0, 7.44 + rise - 0.106, k * (w * 0.5 + 0.464), 7.335, 0.658, 0.164, 0.205, chalk);
      beam(0, 7.44 + rise + 0.048, k * (w * 0.5 + 0.517), 7.471, 0.681, 0.133, 0.241, slate);
    }
    pane(0, 0.56, 8.164, 1.575, 0.663, 4, 2, brown);
    box(0, 0.588, 7.44 + rise + 0.158, 0.754, 0.588, 0.549, ink);
    for (const k of [-1, 1]) {
      const p = [
        [0, 0.334],
        [0.376, 0.334],
        [0.376, -0.13],
        [0.141, -0.13],
        [0.141, 0.14],
        [0.247, 0.14],
      ];
      for (let j = 1; j < p.length; j++)
        beam(
          p[j - 1][0] * k,
          7.54 + rise + p[j - 1][1],
          p[j][0] * k,
          7.54 + rise + p[j][1],
          0.905,
          0.04,
          0.049,
          chalk,
        );
    }
  }
  begin('理科三馆 · 北翼');
  courtWing([-212.41, -28.31, -185.83, -21.19], 7);
  courtWing([-177.9, -19.06, -144.49, -10.11], 9);
  gable([-184.73, -25.29, -176.79, -23.18]);
  begin('理科三馆 · 南翼');
  courtWing([-120.33, -103.07, -152.13, -111.54], 9);
  courtWing([-160.69, -113.82, -188.46, -121.21], 7);
  gable([-154.08, -104.27, -162.64, -106.55]);
  // 化学馆。浅色入口，玻璃门后退，外侧四根柱子的位置取自底图。
  begin('化学馆');
  wall(-72.61, 0.59, -60.26, 4);
  box(0, 0.354, 6.031, 12.693, 0.245, 6.243, chalk);
  for (const u of [-6.219, -3.54, 3.54, 6.219]) box(u, 0.426, 4.596, 0.53, 0.912, 9.162, stone);
  for (const z of [4.621, 7.813]) {
    for (let j = -2; j <= 2; j++)
      pane(
        [-4.87, -2.015, 0, 2.015, 4.87][j + 2],
        0.499,
        z,
        j === 0 ? 2.047 : 1.362,
        1.925,
        j === 0 ? 4 : 2,
        1,
        ink,
        true,
      );
    for (let j = 0; j < 2; j++) {
      box(0, 0.583, z + (0.517 - j) * 1.339, 11.896, 0.069, 0.04, ink, 2);
    }
    box(0, 0.574, z - 1.154, 12.412, 0.186, 0.074, grey);
  }
  box(0, 0.413, 2.866, 12.471, 0.325, 0.304, stone);
  pane(0, 0.256, 1.389, 11.08, 2.577, 13, 6, ink);
  pane(0, 0.471, 1.357, 5.82, 2.533, 4, 1, black);
  box(0, 0.568, 1.106, 5.843, 0.08, 0.115, 0xc49044);
  for (const k of [-1, 1]) box(k * 0.136, 0.578, 1.264, 0.049, 0.083, 0.875, silver, 2);
  box(0, 0.643, 9.078, 13.416, 0.904, 0.189, plinth);
  box(0, 0.719, 9.26, 14.077, 1.063, 0.173, stone);
  for (const [e, n] of [
    [[-94.63, -2.77, -72.61, 0.59], 6],
    [[-60.26, 4, -7.64, 21.23], 15],
  ]) {
    // 衬底为直线墙，端点需要回到主楼轴网，保留正厅伸出的两侧墙。
    let an = (15.43 * Math.PI) / 180;
    if (n === 6) {
      e[2] = -73.952;
      e[3] = e[1] + (e[2] - e[0]) * Math.tan(an);
    } else {
      e[0] = -61.596;
      e[1] = e[3] - (e[2] - e[0]) * Math.tan(an);
    }
    const w = wall(...e),
      pitch = w / n;
    box(0, 0.329, 4.477, w, 0.155, 8.744, stone);
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < n; i++) {
        let x = (i + 0.5 - n * 0.5) * pitch;
        pane(x, 0.512, 1.529 + 2.943 * j, Math.min(pitch * 0.595, 2.135), 1.861, 3, 2, slate, true);
      }
      box(0, 0.435, 0.39 + 2.943 * j, w, 0.221, 0.095, tin);
    }
    band(w, 8.657, tin, stone, slate);
    for (let i = 1; i < n; i += 5) drain((i - n / 2) * pitch, 0.642, 8.727, grey);
  }
  // 格致楼（原物理楼）。照片上的中央花格、几何山墙和砖砌竖线。
  begin('格致楼（原物理楼）');
  wall(-69.54, -167.32, -81.38, -170.41);
  box(0, 0.415, 8.68, 11.96, 0.417, 10.362, old);
  box(0, 0.427, 14.227, 10.936, 0.337, 1.734, old);
  box(0, 0.418, 15.227, 7.639, 0.364, 0.638, old);
  box(0, 0.41, 15.824, 4.161, 0.371, 0.641, old);
  for (const k of [-1, 1]) {
    for (let i = 0; i < 10; i++)
      box(k * (2.226 + i * 0.162), 0.41, 15.522 + (10 - i) * 0.023, 0.173, 0.345, (10 - i) * 0.049, old);
    beam(k * 3.914, 15.528, k * 2.047, 16.032, 0.515, 0.11, 0.35, stone);
    box(k * 4.358, 0.52, 15.069, 2.917, 0.497, 0.124, stone);
    box(k * 4.03, 0.667, 13.964, 0.399, 0.13, 1.333, stone);
    box(k * 1.534, 0.678, 14.419, 0.321, 0.161, 0.293, stone);
  }
  box(0, 0.548, 16.147, 4.3, 0.485, 0.115, stone);
  put(sphere, 0, 0.656, 14.672, 0.771, 0.086, 0.753, stone);
  box(0, 0.73, 14.675, 0.29, 0.146, 2.046, stone);
  for (let j = 0; j < 3; j++) {
    const z = 5.173 + j * 3.39;
    box(0, 0.664, z, 3.81, 0.183, 2.166, black);
    for (let i = -5; i <= 5; i++) box(i * 0.381, 0.813, z, 0.132, 0.158, 2.181, terracotta);
    for (let i = 0; i <= 6; i++) box(0, 0.823, z + (i - 3) * 0.357, 3.939, 0.162, 0.105, terracotta);
    for (const k of [-1, 1]) pane(k * 4.08, 0.754, z, 1.872, 2.095, 4, 2, ink, true);
  }
  function brickPier(x, h) {
    box(x, 0.53, h / 2, 0.677, 0.47, h, old);
    for (const k of [-1, 1]) {
      box(x + k * 0.244, 0.778, h / 2, 0.125, 0.135, h - 0.124, terracotta);
      box(x + k * 0.326, 0.788, h - 0.711, 0.126, 0.151, 0.607, stone);
    }
    box(x, 0.574, h + 0.019, 0.812, 0.599, 0.139, stone);
    box(x, 0.781, h - 0.37, 0.366, 0.187, 0.138, tin);
  }
  for (const k of [-1, 1]) {
    brickPier(k * 2.54, 14.764);
    brickPier(k * 5.571, 14.716);
  }
  const t = wall(-69.4, -163, -83.85, -166.78);
  box(0, 0.146, 3.295, t + 0.136, 0.576, 0.879, old);
  box(0, 0.305, 2.864, t + 0.29, 0.795, 0.11, brown);
  box(0, 0.419, 3.781, t + 0.218, 0.275, 0.144, terracotta);
  for (const i of [-1, 1]) {
    box(i * 5.657, 0.11, 1.479, 0.87, 0.71, 2.771, old);
    box(i * 5.657, 0.111, 0.22, 0.981, 0.893, 0.38, stone);
    box(i * 5.657, 0.112, 0.488, 1.148, 0.994, 0.124, stone);
    box(i * 2.336, -0.221, 1.453, 0.51, 0.49, 2.743, brown);
  }
  pane(0, -3.497, 1.485, 10.315, 2.631, 15, 3, ink);
  for (const [edge, n] of [
    [[-2.16, -152.17, -68.93, -169.64], 20],
    [[-80.77, -172.73, -128.34, -185.17], 14],
  ]) {
    const w = wall(...edge),
      pitch = w / n;
    box(0, 0.354, 6.769, w, 0.176, 13.379, 0x985c47);
    box(0, 0.517, 0.419, w, 0.321, 0.621, plinth);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5 - n / 2) * pitch;
      for (let l = 0; l < 4; l++) pane(x, 0.511, 1.941 + 3.39 * l, pitch * 0.59, 1.974, 3, 2, ink, true);
      box(x, 0.563, 13.073, 0.543, 0.072, 0.373, stone);
    }
    for (let j = 0; j <= n; j++) brickPier((j - n / 2) * pitch, 13.675);
    box(0, 0.53, 13.584, w, 0.395, 0.113, stone);
  }
  return root;
}
