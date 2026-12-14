// 中北校区运动区和丽娃河近景。XY 是由 OpenStreetMap 数据投影的东、北向米数。
// 设备沿用原工程的场地、球架和标线尺寸，植物群落和鸟的落点是示意。
export function makeGrounds(T) {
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
  const stadiumURL =
    'https://cgxx.ecnu.edu.cn/_cms/content/contentfj/202505/1111/3cdc4e28a6a64fdb9d14f1755025f5d9.pdf';
  const athleticsURL = 'https://lxs.ecnu.edu.cn/52/64/c47809a676452/page.htm';
  // 跑道数字的局部坐标原点在起跑段，避开原来的接力道标记。
  const digits = [
    [
      [-0.17, 0.36],
      [0, 0.7],
      [0, -0.7],
    ],
    [
      [-0.23, 0.46],
      [-0.16, 0.7],
      [0.16, 0.7],
      [0.23, 0.45],
      [0.21, 0.18],
      [-0.23, -0.55],
      [-0.23, -0.7],
      [0.24, -0.7],
    ],
    [
      [-0.22, 0.7],
      [0.22, 0.7],
      [0.2, 0.31],
      [0, 0.06],
      [0.22, -0.1],
      [0.22, -0.49],
      [0.12, -0.7],
      [-0.22, -0.7],
    ],
    [
      [0.11, -0.7],
      [0.11, 0.7],
      [-0.25, -0.18],
      [0.28, -0.18],
    ],
    [
      [0.21, 0.7],
      [-0.21, 0.7],
      [-0.21, 0.04],
      [0.14, 0.04],
      [0.22, -0.18],
      [0.22, -0.51],
      [0.13, -0.7],
      [-0.22, -0.7],
    ],
    [
      [0.17, 0.7],
      [-0.1, 0.7],
      [-0.23, 0.39],
      [-0.23, -0.49],
      [-0.11, -0.7],
      [0.15, -0.7],
      [0.23, -0.45],
      [0.23, -0.12],
      [0.1, 0.03],
      [-0.23, 0.03],
    ],
    [
      [-0.21, 0.7],
      [0.21, 0.7],
      [-0.07, -0.7],
    ],
  ];
  for (const north of [true, false]) {
    if (north) frame(-111.429, 161.21, 14.6);
    else frame(-151.778, -401.95, -1.4575);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const px = 36.52 + 1.22 * i;
        for (const yy of [42.92, -57.06]) {
          const d = digits[i];
          for (let j = 1; j < d.length; j++)
            paint(
              s * (px + d[j - 1][0]),
              s * (yy + d[j - 1][1]),
              s * (px + d[j][0]),
              s * (yy + d[j][1]),
              0.108,
              0.156 + j * 0.0003,
              white,
            );
        }
        for (const y0 of [-35.7, -11.3, 13.09, 37.45])
          paint(s * (px - 0.45), s * y0, s * (px - 0.12), s * y0, 0.076, 0.152, north ? 0x7cced5 : yellow);
      }
      // 两端跳远沙坑。砂面颗粒和刷平痕迹低于周边白色压边。
      box(0, s * 63, 0.143, 9.15, 2.89, 0.025, 0xc9a974);
      for (let j = 0; j < 52; j++) {
        const t = -4.41 + j * 0.17;
        paint(
          t,
          63 * s - 1.33 + rnd() * 0.18,
          t + 0.07,
          63 * s + 1.32 - rnd() * 0.26,
          0.015 + rnd() * 0.045,
          0.16,
          pick([0xb6996c, 0xd9bd89, 0xbca176]),
        );
      }
      for (const a of [-1, 1]) {
        box(a * 6.21, s * 63.8, 0.142, 0.22, 1.41, 0.019, white);
        box(a * 6.36, s * 63.8, 0.144, 0.068, 1.41, 0.018, 0x7d4e36);
        // 原球网背面有网线，两道侧面按三角形收进底框。
        for (let j = 1; j < 11; j++) {
          const t = j / 11;
          rod(
            V(a * 3.66, s * (49.3 + 1.8 * t), 0.17),
            V(a * 3.66, s * (49.3 + 1.8 * t), 2.58 - 2.44 * t),
            0.009,
            wire,
            3,
          );
          rod(
            V(a * 3.66, s * 49.3, 0.14 + t * 2.44),
            V(a * 3.66, s * (51.1 - t * 1.8), 0.14 + 2.44 * t),
            0.009,
            wire,
            3,
          );
        }
        // 投光灯背板、汇线盒及角撑。
        const xx = a * 45.42,
          yy = s * 56.4;
        box(xx + 0.16 * a, yy, 1.16, 0.22, 0.36, 0.61, steel);
        for (const t of [-1, 1]) {
          rod(V(xx, yy, 11.65), V(xx, yy + t * 1.62, 13.22), 0.048, steel, 5);
          rod(V(xx, yy + t * 1.62, 13.22), V(xx, yy + t * 1.62, 14.6), 0.049, steel, 5);
          for (const z of [13.2, 14.5]) box(xx - 0.22 * a, yy + t * 0.74, z + 0.52, 0.43, 0.73, 0.05, steel);
        }
      }
    }
    if (north) {
      // 看台顺应旧模型的三段看台、两组阶梯和七排座位。
      for (const side of [-1, 1]) {
        const x0 = side < 0 ? 48.95 : 49.2,
          cy = side < 0 ? -37.15 : 35.6;
        for (let j = -1; j <= 1; j++) {
          const yy = cy + j * 10.22;
          for (let i = 0; i < 7; i++) {
            const xx = x0 + (i + 0.5) * 0.76,
              zz = 1 + i * 0.45;
            box(xx - 0.19, yy, zz + 0.107, 0.382, 0.69, 0.214, 0xb7b7ae);
            box(xx - 0.343, yy, zz + 0.224, 0.065, 0.69, 0.021, yellow);
            box(xx + 0.034, yy, zz + 0.012, 0.067, 0.69, 0.022, white);
            for (const side2 of [-1, 1]) {
              for (let h = 1; h < 8; h++)
                box(xx - 0.02, yy + side2 * (0.38 + 0.48 * h), zz + 0.128, 0.418, 0.019, 0.018, 0x275577);
            }
          }
          for (const k of [-1, 1]) {
            for (let i = 0; i < 6; i++)
              rod(
                V(x0 + 0.14 + i * 0.92, yy + k * 4.45, 1.15 + i * 0.537),
                V(x0 + 0.14 + i * 0.92, yy + k * 4.45, 2.08 + i * 0.537),
                0.036,
                steel,
              );
            rod(V(x0 + 5.1, yy + k * 4.45, 4.84), V(x0 + 5.1, yy - k * 4.45, 6.75), 0.04, steel);
          }
          for (let k = 0; k < 10; k++)
            box(x0 + 1.7, yy + (k - 4.5) * 0.97, 6.785, 3.69, 0.044, 0.074, 0xa6adae);
        }
      }
    }
    finish(
      north ? '共青场' : '南操场',
      north ? [34, 27.4] : [-38, -35],
      north ? [50, 36] : [-35, -63],
      north
        ? '沿看台七排座位补扶手、踏步与顶棚撑杆，跑道补道号和接力标记。参照场地修缮项目，尺寸与颜色为模拟。'
        : '沿原运动场轮廓补跑道道号、跳远沙坑、球门侧网和灯架。器材位置与样式为模拟。',
      north ? stadiumURL : '',
    );
  }
  const courts = {
    west: [
      [-176.121, 270.7085, 15.96486, 14.34164, 26.98797],
      [-119.918, 286.641, 16.04912, 14.48469, 26.9923],
      [-133.8715, 282.683, 15.95905, 14.40868, 27.00389],
      [-162.0255, 274.7055, 15.96283, 14.78593, 26.98814],
      [-147.8575, 278.7195, 15.95905, 14.49033, 26.99311],
    ],
    east: [
      [164.7835, 178.689, 20.20271, 15.71736, 29.02974],
      [224.235, 200.354, 20.20204, 15.67377, 29.0367],
      [209.391, 194.943, 20.20204, 15.73543, 29.03608],
      [194.523, 189.527, 20.20271, 15.72232, 29.04217],
      [179.6555, 184.111, 20.20388, 15.75222, 29.04312],
    ],
    side: [
      [-203.903, 233.7325, -74.86003, 12.76044, 18.57166],
      [-233.5005, 222.606, 15.06012, 12.81795, 18.4982],
      [-209.234, 182.7915, -75.56476, 12.7564, 18.581],
      [-219.5615, 226.42, 15.06012, 12.81795, 18.4982],
    ],
    tennis: [
      [-120.2209, 367.53344, 17.48715, 14.83103, 26.61776],
      [-106.03714, 372.00206, 17.48715, 14.83103, 26.61776],
      [-91.85338, 376.47069, 17.48715, 14.83103, 26.61776],
      [-77.66962, 380.93931, 17.48715, 14.83103, 26.61776],
      [-63.48586, 385.40794, 17.48715, 14.83103, 26.61776],
      [-49.3021, 389.87656, 17.48715, 14.83103, 26.61776],
      [-19.4795, 382.4355, -8.74868, 16.03692, 32.74128],
      [-3.825, 380.046, -8.74868, 15.44466, 32.72756],
    ],
    volley: [
      [-191.151, 322.109, 16.27184, 13.89082, 19.82617],
      [-199.983, 353.564, 16.27542, 13.88959, 19.82704],
      [-177.4645, 297.102, -74.5101, 9.97928, 18.48982],
    ],
    bird: [
      [-171.6195, 246.826, 15.94946, 9.87513, 21.2286],
      [-151.7115, 252.5085, 15.96059, 10.63099, 21.16142],
      [-161.84637, 249.61206, 15.94946, 10.32789, 21.21518],
    ],
    north: [
      [-113.044, 263.441, 16.49893, 14.68259, 21.3471],
      [-127.1115, 259.4105, 16.12713, 14.54634, 21.34485],
    ],
    extra: [
      [422.398, -65.0825, 19.46007, 14.62539, 25.17999],
      [437.3325, -59.8995, 19.44268, 14.67311, 25.20237],
    ],
  };
  // 篮筐与篮板采用原球架的实际偏移，避免生成第二套重叠的篮板。
  for (const [key, name] of [
    ['east', '河东篮球场'],
    ['west', '共青场北侧篮球场'],
    ['side', '河西半场篮球区'],
  ]) {
    for (const [X, Y, angle, w, h] of courts[key]) {
      frame(X, Y, angle);
      const half = h < 22,
        yLimit = Math.min(14, h * 0.458);
      for (const s of half ? [1] : [1, -1]) {
        const end = s * yLimit,
          b = end - 1.15 * s,
          c = end - 1.44 * s;
        const z = 3.445;
        // 篮板上的白色瞄准框，以及后撑钢架。
        for (const a of [-1, 1]) {
          box(0.275 * a, b - 0.047 * s, z, 0.045, 0.021, 0.447, white);
          box(0, b - 0.048 * s, z + 0.203 * a, 0.58, 0.022, 0.046, white);
          rod(V(0, end + s * 0.32, 2.61), V(a * 0.725, b + 0.054 * s, 3.84), 0.039, steel, 5);
          rod(V(0, end + s * 0.32, 1.05), V(0.48 * a, end + s * 0.32, 0.58), 0.043, dark, 4);
          box(0.382 * a, end + 0.32 * s, 0.644, 0.28, 0.41, 0.026, dark);
        }
        box(0, b - 0.086 * s, 3.155, 0.218, 0.171, 0.068, 0xe95b28);
        for (let n = 0; n < 8; n++) {
          const a = n * PI * 0.25;
          for (const s1 of [-1, 1]) {
            const t = a + (s1 * PI) / 4;
            rod(
              V(0.23 * cos(a), c + 0.23 * sin(a), 3.16),
              V(0.136 * cos(t), c + 0.136 * sin(t), 2.83),
              0.0087,
              wire,
              3,
            );
          }
        }
        // 合理冲撞区和边线短标。
        for (let j = 0; j < 18; j++) {
          const a = (PI * j) / 18,
            t = a + PI / 18;
          paint(
            1.25 * cos(a),
            c - s * 1.25 * sin(a),
            1.25 * cos(t),
            c - s * 1.25 * sin(t),
            0.081,
            0.166,
            white,
          );
        }
        for (const a of [-1, 1]) paint(1.25 * a, c, 1.25 * a, c + 0.44 * s, 0.081, 0.167, white);
      }
    }
    frame(...courts[key][0]);
    finish(
      name,
      [3, 1],
      [0, courts[key][0][4] * 0.458 - 1.4],
      '按底图中' +
        courts[key].length +
        '块场地的位置补篮板瞄准框、篮网交叉绳和篮下弧线。球架样式与标线按模型估算。',
      key === 'west' ? stadiumURL : '',
    );
  }
  // 球网包边采用各项目不同高度，保留原模型球网。
  for (const [key, name] of [
    ['tennis', '北区网球场'],
    ['north', '共青场北侧网球区'],
    ['volley', '河西排球场'],
    ['bird', '共青场北侧羽毛球区'],
    ['extra', '附校运动区'],
  ]) {
    const tennis = key === 'tennis' || key === 'north',
      vb = key === 'volley' || key === 'extra';
    for (const [X, Y, angle, w, h] of courts[key]) {
      frame(X, Y, angle);
      const W = Math.min(w * (vb ? 0.4 : 0.39), tennis ? 5.48 : vb ? 4.5 : 3.05),
        ht = tennis ? 1.12 : vb ? 2.45 : 1.55,
        netTop = ht + 0.1,
        netBottom = netTop - (tennis || vb ? 0.9 : 0.69);
      for (const s of [-1, 1]) {
        const a = s * (W + 0.55);
        box(a, 0, 0.176, 0.249, 0.253, 0.086, steel);
        box(a, 0, ht + 0.214, 0.143, 0.143, 0.045, 0xf6f6e8);
        for (const z of [netBottom + 0.057, netTop - 0.061]) box(a, 0, z, 0.173, 0.166, 0.05, steel);
        if (vb) {
          rod(V(a, 0, 0.215), V(a, 0, 1.82), 0.124, 0x236396, 8);
          for (let i = 0; i < 9; i++)
            rod(
              V(s * W, 0, netTop + i * 0.089),
              V(s * W, 0, netTop + (i + 1) * 0.089),
              0.017,
              i % 2 ? 0xb71d1d : white,
            );
          for (let j = 0; j < 5; j++)
            paint(a + 0.08 * s, (s * h * 0.43) / 3, a + 0.22 * s, (s * h * 0.43) / 3, 0.074, 0.157, white);
        } else if (tennis) {
          for (const d of [-1, 1])
            paint(
              -0.04,
              d * Math.min(h * 0.424, 11.89),
              -0.04,
              d * (Math.min(h * 0.424, 11.89) - 0.18),
              0.071,
              0.164,
              white,
            );
        }
      }
      box(0, 0, netBottom, W * 2 + 1.02, 0.03, 0.042, tennis ? dark : white);
      for (const s of [-1, 1])
        box(s * W, 0, (netTop + netBottom) * 0.5, 0.045, 0.039, netTop - netBottom, white);
      if (tennis) box(0, 0, 0.676, 0.053, 0.054, 1.096, white);
      // 细网线落在原网片之间。
      for (let j = 0; j < 28; j++) {
        const x = -W + ((j + 0.5) * W * 2) / 28;
        rod(V(x, 0, netBottom), V(x, 0, netTop), 0.0085, dark, 3);
      }
    }
    frame(...courts[key][0]);
    finish(
      name,
      [2.4, -7],
      [0, 0],
      '依据底图场地用途和原模型边线补网带、线绳、立柱与支脚。' +
        (vb ? '两侧红白天线表示过网范围。' : '') +
        '分区及用途可能随改造调整。',
      key === 'volley' ? stadiumURL : '',
    );
  }
  const birdURL = 'https://www.ecnu.edu.cn/info/1094/55847.htm';
  const lotusURL = 'https://ieeic.ecnu.edu.cn/e1/48/c4179a516424/page.htm';
  const riverURL = 'https://houqin.ecnu.edu.cn/68/14/c28732a747540/page.htm';
  const green = [0x758b40, 0x729339, 0x447437, 0x4c813c, 0x456333];
  // 河床水面标高为 −1.55 m。植物起于水下，叶片有起伏、折角和放射状叶脉。
  function leaf(X, Y, z, r) {
    const hue = pick(green),
      tilt = rnd() - 0.5,
      phase = rnd() * tau;
    const pos = (a, t) =>
      V(
        X + t * r * cos(a),
        Y + t * r * sin(a),
        z + r * t * (0.26 + tilt * sin(a) + 0.08 * sin(a * 3 + phase)),
      );
    const c = V(X, Y, z);
    rod(V(X - 0.08, Y + 0.1, -1.62), c, 0.011, 0x64874b, 3);
    for (let i = 0; i < 10; i++) {
      const a = phase + i * 0.618,
        b = a + 0.618;
      face(c, pos(a, 1), pos(b, 1), null, i % 3 === 1 ? 0x638739 : hue, true);
      if (i % 2 === 0)
        face(
          pos(a - 0.052, 0.21).add(V(0, 0, 0.003)),
          pos(a, 0.9).add(V(0, 0, 0.003)),
          pos(a + 0.052, 0.21).add(V(0, 0, 0.003)),
          null,
          0x9bab5a,
        );
    }
  }
  function lotus(X, Y, z) {
    rod(V(X - 0.09, Y + 0.014, -1.62), V(X, Y, z), 0.014, 0x507836, 5);
    const phase = tau * rnd();
    for (let j = 0; j < 13; j++) {
      const i = j % 2,
        a = phase + 2.39996 * j,
        k = cos(a),
        l = sin(a);
      const p = (r, w, h) => V(X + r * k - l * w, Y + r * l + k * w, z + h);
      const c = p(0.008, 0, -0.015),
        m = p(0.066 - i * 0.035, 0, 0.014 + i * 0.017);
      const L = p(0.05 - i * 0.02, -0.032, 0.042 + i * 0.022),
        R = p(0.05 - i * 0.02, 0.032, 0.042 + i * 0.022),
        B = p(0.113 - i * 0.056, 0, 0.078 + i * 0.053);
      face(c, L, m, null, 0xf9d6d7, true);
      face(c, m, R, null, 0xfef0e2, true);
      face(m, L, B, null, i ? 0xec8496 : 0xf5adb2, true);
      face(m, B, R, null, i ? 0xe995a6 : 0xf6c5ca, true);
    }
    rod(V(X, Y, z), V(X, Y, z + 0.072), 0.014, yellow, 7, 0.022);
    face(
      V(X - 0.02, Y - 0.02, z + 0.072),
      V(X + 0.02, Y - 0.02, z + 0.072),
      V(X + 0.02, Y + 0.02, z + 0.072),
      V(X - 0.02, Y + 0.02, z + 0.072),
      yellow,
    );
  }
  function patch(X, Y, rot, length, width, n) {
    const s = sin(rot),
      c = cos(rot);
    for (let j = 0; j < n; j++) {
      const a = (rnd() - 0.5) * length,
        b = (rnd() - 0.5) * width;
      const px = X + a * c - b * s,
        py = Y + a * s + b * c;
      leaf(px, py, -1.36 + rnd() * 0.38, 0.19 + 0.173 * rnd());
      if (j % 6 === 0) lotus(px + 0.28, py - 0.065, -0.9 + rnd() * 0.33);
    }
  }
  function reeds(X, Y, rot, len, n, h) {
    const s = sin(rot),
      c = cos(rot);
    for (let j = 0; j < n; j++) {
      const a = (rnd() - 0.5) * len,
        b = (rnd() - 0.5) * 0.88;
      const px = X + a * c - b * s,
        py = Y + a * s + b * c;
      const t = h * (0.4 + 0.66 * rnd()),
        bent = 0.29 * (rnd() - 0.5),
        tilt = 0.29 * (rnd() - 0.5);
      const P = (a, p = 0, q = 0) => V(px + a * bent + p, py + a * tilt + q, -1.59 + a * t);
      rod(P(0), P(1), 0.012, 0x63753b, 3, 0.006);
      if (j % 3 === 0) rod(P(0.9), P(1.05), 0.026, 0xbeae76, 4, 0.009);
      for (let i = 0; i < 4; i++) {
        const z = tau * rnd(),
          s0 = sin(z),
          c0 = cos(z),
          l = 0.235 + rnd() * 0.26,
          w = 0.021 + rnd() * 0.026;
        const b = 0.12 + i * 0.15;
        const m = P(b + 0.24, l * 0.5 * c0 - w * s0, l * 0.5 * s0 + w * c0),
          n = P(b + 0.24, l * 0.5 * c0 + w * s0, l * 0.5 * s0 - w * c0);
        const top = P(b + 0.18, l * c0, l * s0),
          hue = pick(green);
        face(P(b), m, n, null, hue, true);
        face(n, m, top, null, hue, true);
      }
    }
  }
  // 校园观鸟记录提到夏雨岛以北芦苇丛中的黑水鸡。只表现观察到的种类。
  function moorhen(X, Y, angle) {
    frame(X, Y, angle);
    function ell(x, y, z, rx, ry, rz, hue) {
      const p = (a, t) => V(x + rx * cos(t) * cos(a), y + ry * cos(t) * sin(a), z + rz * sin(t));
      for (let i = 0; i < 10; i++) {
        const a = (i * tau) / 10,
          b = a + tau / 10;
        for (let j = -2; j < 2; j++)
          face(p(a, j * 0.53), p(b, j * 0.53), p(b, (j + 1) * 0.53), p(a, (j + 1) * 0.53), hue);
        face(p(a, 1.06), p(b, 1.06), V(x, y, z + rz), null, hue);
        face(p(b, -1.06), p(a, -1.06), V(x, y, z - rz), null, hue);
      }
    }
    ell(0, 0, -1.491, 0.147, 0.084, 0.102, 0x242b32);
    ell(0.112, 0, -1.418, 0.061, 0.055, 0.091, 0x252a2e);
    ell(0.131, 0, -1.35, 0.049, 0.044, 0.052, 0x212628);
    rod(V(0.165, 0, -1.357), V(0.213, 0, -1.369), 0.018, 0xe74921, 6, 0.007);
    rod(V(0.213, 0, -1.369), V(0.227, 0, -1.373), 0.007, yellow, 6, 0.002);
    ell(0.17, 0, -1.329, 0.011, 0.012, 0.024, 0xe43f1d);
    for (const s of [-1, 1]) {
      ell(-0.044, 0.054 * s, -1.46, 0.116, 0.03, 0.058, 0x453c34);
      ell(0.146, 0.04 * s, -1.344, 0.005, 0.005, 0.005, 0xd3ad69);
      rod(V(-0.1, 0.078 * s, -1.49), V(0.025, 0.081 * s, -1.483), 0.006, white, 4);
      face(V(-0.201, 0, -1.39), V(-0.105, 0, -1.48), V(-0.121, 0.053 * s, -1.49), null, 0x1f2528, true);
    }
    for (const r of [0.21, 0.31, 0.46])
      for (let i = 0; i < 21; i++) {
        const a = (tau * i) / 24,
          b = a + 0.24;
        paint(
          -r * 0.42 + r * cos(a),
          r * 0.72 * sin(a),
          -r * 0.42 + r * cos(b),
          r * 0.72 * sin(b),
          0.008,
          -1.535,
          0x697f6c,
        );
      }
    frame(0, 0);
  }
  reeds(-86, 323.8, 0.16, 4.4, 90, 2.24);
  reeds(-80.99, 317.95, -0.77, 3.8, 65, 2.15);
  reeds(-102.7, 311.6, 1.7, 3.1, 46, 1.68);
  moorhen(-81.8, 319.2, 208);
  moorhen(-80.8, 320.6, 126);
  moorhen(-79.6, 317.3, 44);
  finish(
    '夏雨岛北侧芦苇丛',
    [-85.7, 315.15],
    [-81.8, 319.2],
    '校方观鸟记录提到夏雨岛北侧的芦竹、芦苇和黑水鸡。植株、鸟的位置及数量均为模拟。',
    birdURL,
  );
  patch(-80, 261.2, -0.46, 7.8, 3.4, 76);
  patch(-69, 260.3, 0.32, 9.2, 4.6, 79);
  patch(-60, 269, 0.45, 5.8, 3.85, 49);
  patch(-58.88, 284.28, -1.23, 9.6, 3.61, 68);
  patch(-67, 296.5, -1.31, 7.52, 2.68, 47);
  patch(-51.75, 234.4, 0.59, 9.3, 5, 69);
  patch(-34.1, 206.6, 0.48, 9.1, 4.1, 60);
  finish(
    '夏雨岛南端荷塘',
    [-73.6, 266.84],
    [-69, 260.3],
    '从岛南端向丽虹桥方向看。按校方记述补荷塘，叶缘起伏与花瓣开放程度各异，花期和水位为模拟。',
    lotusURL,
  );
  patch(13.79, 37.63, -1.36, 11, 2.66, 69);
  patch(11.58, 49.15, -1.36, 7.18, 3.3, 56);
  patch(26.35, 48.3, 1.03, 4.9, 3.86, 47);
  patch(21.42, 5.6, -1.31, 6.92, 2.94, 49);
  patch(31.41, -29, -1.31, 5.6, 1.73, 46);
  finish(
    '丽虹桥北岸',
    [48, -8.1],
    [24, 26],
    '在桥北侧补带放射叶脉的荷叶，避开原有喷泉、桥拱和水榭。叶丛范围随季节变化。',
    lotusURL,
  );
  reeds(73.17, -88.6, 1.37, 7.6, 57, 1.58);
  reeds(69.09, -65.7, 1.35, 6.33, 52, 1.49);
  patch(72.2, -93, 1.38, 5.62, 2.96, 39);
  finish(
    '逸夫楼西侧河畔',
    [78.3, -88.5],
    [72.9, -87.85],
    '沿逸夫楼西侧河道补滨水植物。依据校方水环境记录定位，具体植株与分布为模拟。',
    riverURL,
  );
  reeds(197.56, 48, -1, 7.8, 58, 1.59);
  patch(201.16, 50.01, -1, 6, 3, 60);
  reeds(172.4, 87.2, -1, 7.8, 48, 1.38);
  patch(139.8, 146.55, -1, 6, 2.5, 40);
  reeds(121.7, 166.53, -1, 7.8, 42, 1.47);
  finish(
    '丽娃支河',
    [206.08, 34.4],
    [199.52, 47.25],
    '从赤水桥向西北侧支河看。按河道折线补水生植物，水位与花期为模拟。',
    riverURL,
  );
  // 模型原桥面为 36 段折线。石板与压顶沿用同一条折线，拱圈灰缝顺原来的 22 段券石排布。
  for (const [name, X, Y, ax, ay, L, W, rise] of [
    ['夏雨岛西桥', -103.607, 300.8215, 0.940278, 0.340407, 11.97, 3.4, 0.47],
    ['夏雨岛东桥', -71.9995, 311.7265, 0.950598, 0.310424, 17.4, 3.4, 0.64],
    ['丽娃支河石桥', 117.36233, 179.68632, 0.924682, 0.38074, 10.89, 4.8, 0.41],
  ]) {
    frame(X, Y, (Math.atan2(ay, ax) * 180) / PI);
    const z = (a) => 0.061 + rise * (1 - (4 * a * a) / L / L),
      n = Math.max(4, Math.round(L / 1.72));
    const joints = [0, 0.41, 0.83, 1.24, 1.45];
    if (W > 4) joints.push(1.86, 2.15);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 36; i++) {
        const a = L * (i / 36 - 0.5),
          b = a + L / 36;
        for (let p = 1; p < joints.length; p++) {
          const yy = s * joints[p - 1],
            yy2 = s * joints[p];
          const A = Math.min(yy, yy2) + 0.006,
            B = Math.max(yy, yy2) - 0.006;
          const l = a + ((p + i) % 2 ? 0.008 : 0),
            r = b - ((p + i) % 2 ? 0 : 0.008);
          const col = pick([0xb1a99e, 0xaca399, 0xbab1a4, 0xb4aca2]);
          face(
            V(l, A, z(l) + 0.006),
            V(r, A, z(r) + 0.006),
            V(r, B, z(r) + 0.006),
            V(l, B, z(l) + 0.006),
            col,
          );
          if ((p + i) % 2) paint(a, A, a, B, 0.012, z(a) + 0.007, 0x877e73);
        }
      }
      for (let i = 0; i <= n; i++) {
        const a = (L - 0.2) * (i / n - 0.5);
        box(a, s * (W / 2 - 0.124), z(a) + 0.127, 0.213, 0.229, 0.103, 0xcac8bb);
        box(a, s * (W / 2 - 0.124), z(a) + 0.775, 0.175, 0.187, 0.06, 0xcac8bb);
        box(a, s * (W / 2 - 0.124), z(a) + 0.929, 0.202, 0.219, 0.028, 0xe6e3d9);
      }
      for (const t of [-0.269, 0, 0.269]) {
        const mid = t * L,
          r = Math.min((t === 0 ? 0.105 : 0.094) * L, 1.86);
        const h = (z(mid) + 1.55) * (t === 0 ? 0.795 : 0.712);
        for (let j = 2; j < 21; j++) {
          const a = (j * PI) / 22,
            dx = cos(a),
            dz = sin(a);
          const y = s * (W * 0.5 + 0.048);
          rod(V(mid + r * dx, y, -1.56 + h * dz), V(mid + r * dx, y, -1.417 + h * dz), 0.009, 0x938d7f);
        }
      }
    }
    finish(
      name,
      [-L * 0.31, 0.25],
      [L * 0.37, -0.6],
      '按桥面原拱度补错缝铺石、栏柱脚、压顶和桥拱分缝。桥位来自底图，石材做法为模型推定。',
      riverURL,
    );
  }
  frame(-96.766, 317.414, (Math.atan2(-0.87994, 0.475085) * 180) / PI);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22 - 0.5) * 3.63,
      b = a + 3.63 / 22,
      x = 0.5 * (a + b),
      z = 0.062 + 0.18 * (1 - (2 * (a * a + b * b)) / (3.63 * 3.63));
    for (const s of [-1, 1]) {
      box(x, 0.65 * s, z + 0.003, 0.031, 0.031, 0.006, steel);
      for (let j = 0; j < 3; j++) {
        const p = x - 0.054 + 0.039 * j;
        paint(
          p,
          s * 0.05,
          p + 0.005,
          s * (0.13 + rnd() * 0.54),
          0.005,
          z + 0.005 - 0.108 * x * (p - x),
          0x69422a,
        );
      }
    }
  }
  finish(
    '夏雨岛木步桥',
    [1.48, 0],
    [-1.2, 0],
    '配合原木桥的 22 块桥面板补接缝、木纹和固定件，构造与尺寸为估算。',
    riverURL,
  );
  group.userData.sites = points;
  return group;
}
