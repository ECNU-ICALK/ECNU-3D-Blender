// 校园行人与骑行者。单位为米，Z 轴向上，X 轴指向前进方向。
// 同一套服装只创建一次网格，各实例保留自己的关节变换。Blender 同样使用这些局部坐标。
import * as T from 'three';

const tau = 2 * Math.PI,
  { sin, cos, sqrt } = Math;
const V = (x, y, z) => new T.Vector3(x, y, z);
const fabric = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.76 });
const alloy = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.39, metalness: 0.23 });
const rgb = new Map(),
  library = new Map();
const dim = (c, f) => new T.Color(c).multiplyScalar(f).getHex();
const ink = 0x21242a,
  rubber = 0x282628,
  metal = 0xbbc2c5,
  graphite = 0x535861,
  bone = 0xefeee6;

// Batch closed lofts, swept tubing, and contoured pieces into a single indexed mesh.
class Part {
  p = [];
  c = [];
  faces = [];
  vertex(x, y, z, tone, ao = 1) {
    let color = rgb.get(tone);
    if (!color) rgb.set(tone, (color = new T.Color(tone)));
    this.p.push(x, y, z);
    this.c.push(color.r * ao, color.g * ao, color.b * ao);
  }
  bridge(a, b, n) {
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      this.faces.push(a + j, a + k, b + k, a + j, b + k, b + j);
    }
  }
  cap(start, end, n) {
    for (let j = 1; j < n - 1; j++)
      this.faces.push(start, start + j + 1, start + j, end, end + j, end + j + 1);
  }
  // Profiles run bottom to top. Each cross section is z, x, y, x-radius, y-radius, ambient factor.
  loft(tone, sections, n = 12, expo = 1) {
    const off = this.p.length / 3;
    for (let i = 0; i < sections.length; i++) {
      const [z, x, y, a, b, shade = 1] = sections[i];
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n,
          u = cos(t),
          v = sin(t);
        this.vertex(
          x + a * Math.sign(u) * Math.pow(Math.abs(u), expo),
          y + b * Math.sign(v) * Math.pow(Math.abs(v), expo),
          z,
          tone,
          shade * (1 + 0.018 * sin(5 * t + i * 0.42)),
        );
      }
      if (i) this.bridge(off + (i - 1) * n, off + i * n, n);
    }
    this.cap(off, this.p.length / 3 - n, n);
  }
  oval(color, x, y, z, a, b, c, n = 10, m = 6) {
    const rings = [];
    for (let i = 0; i <= m; i++) {
      const t = (i / m - 0.5) * (Math.PI - 0.04);
      rings.push([z + c * sin(t), x, y, a * cos(t), b * cos(t), 0.92 + 0.08 * sin(t)]);
    }
    this.loft(color, rings, n);
  }
  tube(color, a, b, r, s = r, n = 7) {
    const start = this.p.length / 3,
      axis = V(...b)
        .sub(V(...a))
        .normalize();
    const e = axis
      .clone()
      .cross(Math.abs(axis.z) < 0.92 ? V(0, 0, 1) : V(1, 0, 0))
      .normalize();
    const f = axis.clone().cross(e);
    for (const [v, d] of [
      [a, r],
      [b, s],
    ])
      for (let i = 0; i < n; i++) {
        const u = d * cos((tau * i) / n),
          w = d * sin((tau * i) / n);
        this.vertex(v[0] + u * e.x + w * f.x, v[1] + u * e.y + w * f.y, v[2] + u * e.z + w * f.z, color);
      }
    this.bridge(start, start + n, n);
    this.cap(start, start + n, n);
  }
  line(color, r, pts, n = 6) {
    for (let i = 1; i < pts.length; i++) this.tube(color, pts[i - 1], pts[i], r, r, n);
  }
  hoop(color, x, y, z, R, r, w = r, count = 36, n = 6, start = 0, end = tau) {
    let off = this.p.length / 3;
    for (let i = 0; i <= count; i++) {
      const a = start + ((end - start) * i) / count;
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n,
          d = R + r * cos(t);
        this.vertex(x + d * cos(a), y + w * sin(t), z + d * sin(a), color);
      }
      if (i) this.bridge(off + (i - 1) * n, off + i * n, n);
    }
  }
  mesh(name, mat = fabric) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    geo.setIndex(this.faces);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, mat);
    mesh.name = name;
    return mesh;
  }
}

const jackets = [
  0xf0eadc, 0x36567f, 0x9d4536, 0x313338, 0x779882, 0xe6e1d4, 0x395c61, 0xaebcce, 0xc5a479, 0xe3daca,
  0xb3bbc2, 0x313d59,
];
const denims = [
  0x42516b, 0x302f33, 0x45494a, 0xa2937f, 0x2e3943, 0x6f7e92, 0xa29680, 0x323a48, 0x2c313a, 0x333739,
  0x4d6277, 0x64594f,
];
const satchels = [
  0x6b5043, 0x242a33, 0xdecdb2, 0x475a48, 0x37343a, 0x583132, 0x25292c, 0x605048, 0x3f5064, 0x334353,
  0xf3ebd8, 0x282933,
];
const heights = [0.951, 1.031, 0.971, 1.013, 0.989, 1.004, 1.046, 0.944, 1.012, 1.039, 0.973, 0.995];
const cycles = [0x419fb0, 0xe7a725, 0x4977aa, 0x385453, 0xe9e5db, 0x774337];

function bike(parts, i) {
  const paint = cycles[i % cycles.length],
    city = i % 3 !== 2;
  const f = new Part(),
    r = 0.334,
    rear = -0.455,
    front = 0.614;
  const drive = [0.03, 0, 0.286],
    saddle = [-0.028, 0, 0.889],
    steering = [0.499, 0, 0.841];
  const hub = [rear, 0, r];
  for (let k = 0; k < 2; k++) {
    const w = new Part();
    w.hoop(rubber, 0, 0, 0, 0.314, 0.02, 0.021, 44, 9);
    w.hoop(metal, 0, 0, 0, 0.29, 0.009, 0.014, 42);
    for (let side of [-1, 1]) {
      w.hoop(graphite, 0, 0.013 * side, 0, 0.29, 0.005, 0.0018, 36, 4);
      w.hoop(0x706e6a, 0, 0.019 * side, 0, 0.317, 0.0015, 0.001, 36, 4);
      w.tube(metal, [0, side * 0.028, 0], [0, side * 0.032, 0], 0.024, 0.024, 10);
    }
    w.tube(graphite, [0, -0.061, 0], [0, 0.061, 0], 0.012, 0.012);
    for (let j = 0; j < 28; j++) {
      const a = (tau * j) / 28,
        s = j % 2 ? 1 : -1;
      w.tube(
        0xa8adb1,
        [0.021 * cos(a + s * 0.95), 0.031 * s, 0.021 * sin(a + s * 0.95)],
        [0.287 * cos(a), 0, 0.287 * sin(a)],
        0.00095,
        0.00095,
        4,
      );
    }
    w.oval(0xf4a734, 0.233, 0, 0, 0.019, 0.008, 0.04, 7, 4);
    parts['wheel' + k] = w.mesh(k ? '前轮' : '后轮', alloy);
    parts['wheel' + k].position.set(k ? front : rear, 0, r);
    if (city) {
      f.hoop(
        dim(paint, 0.87),
        k ? front : rear,
        0,
        r,
        0.355,
        0.004,
        0.032,
        26,
        6,
        k ? 0.95 : 0.28,
        k ? 2.94 : 3.32,
      );
      for (let s of [-1, 1]) {
        f.tube(
          graphite,
          [k ? front : rear, s * 0.05, r],
          [k ? front - 0.337 : rear - 0.351, s * 0.03, r + 0.05],
          0.003,
        );
      }
    }
  }
  f.tube(metal, [0.004, 0, 0.706], saddle, 0.014);
  f.tube(paint, drive, [0, 0, 0.752], 0.023);
  f.tube(graphite, [0, 0, 0.748], [0, 0, 0.784], 0.026);
  f.tube(paint, drive, [0.532, 0, 0.678], 0.029, 0.025, 10);
  if (city)
    f.line(paint, 0.016, [
      [0.005, 0, 0.512],
      [0.177, 0, 0.523],
      [0.468, 0, 0.74],
    ]);
  else f.tube(paint, [0, 0, 0.739], steering, 0.018);
  f.tube(paint, [0.537, 0, 0.671], steering, 0.024);
  f.tube(metal, steering, [0.46, 0, 0.999], 0.014);
  for (let s of [-1, 1]) {
    f.tube(paint, [rear, s * 0.048, r], [0.03, s * 0.031, 0.286], 0.012);
    f.tube(paint, [rear, s * 0.047, r], [0, s * 0.011, 0.725], 0.01);
    f.line(paint, 0.014, [
      [0.535, 0, 0.675],
      [0.54, s * 0.044, 0.636],
      [0.588, s * 0.045, 0.371],
      [front, s * 0.046, r],
    ]);
    f.line(
      metal,
      0.011,
      [
        [0.46, 0, 0.992],
        [0.523, 0, 1.011],
        [0.524, s * 0.155, 1.014],
        [0.439, s * 0.292, 1.039],
      ],
      8,
    );
    f.tube(rubber, [0.506, 0.185 * s, 1.021], [0.437, 0.294 * s, 1.04], 0.016, 0.017, 8);
    f.line(graphite, 0.005, [
      [0.51, 0.183 * s, 1.02],
      [0.526, 0.193 * s, 1.034],
      [0.49, 0.266 * s, 1.06],
    ]);
    f.line(
      ink,
      0.0026,
      [
        [0.516, 0.186 * s, 1.018],
        [0.595, 0.16 * s, 0.896],
        [0.559, 0.1 * s, 0.77],
        [0.514, 0.022 * s, 0.833],
      ],
      5,
    );
    f.line(ink, 0.004, [
      [rear, -0.055, r + 0.042 * s],
      [0.03, -0.055, 0.286 + 0.088 * s],
    ]);
    if (city) {
      f.tube(graphite, [rear - 0.01, s * 0.053, r], [-0.581, s * 0.062, 0.724], 0.006);
      f.tube(graphite, [-0.655, s * 0.06, 0.725], [-0.012, s * 0.032, 0.722], 0.007);
      f.tube(graphite, [-0.316, s * 0.068, 0.725], [rear, s * 0.052, r], 0.006);
    }
  }
  if (city) {
    f.oval(0xa82019, -0.669, 0, 0.716, 0.012, 0.042, 0.018);
    for (let j = 0; j < 6; j++)
      f.tube(graphite, [-0.647 + j * 0.062, -0.06, 0.724], [-0.647 + j * 0.062, 0.06, 0.724], 0.005);
    // Tapered wire basket with rolled rim and headlamp bracket.
    const basket = i % 2 ? 0x353a43 : 0x5b6774;
    for (let j = 0; j <= 5; j++) {
      const v = j / 5,
        a = 0.124 + 0.026 * v,
        b = 0.155 + 0.029 * v,
        h = 0.737 + 0.189 * v;
      f.line(
        basket,
        j === 5 ? 0.006 : 0.0025,
        [
          [0.708 - a, -b, h],
          [0.708 + a, -b, h],
          [0.708 + a, b, h],
          [0.708 - a, b, h],
          [0.708 - a, -b, h],
        ],
        5,
      );
    }
    for (let s of [-1, 1]) {
      for (let j = -4; j <= 4; j++) {
        const v = j / 5;
        f.tube(
          basket,
          [0.708 + 0.124 * v, 0.155 * s, 0.737],
          [0.708 + 0.15 * v, 0.184 * s, 0.926],
          0.002,
          0.002,
          4,
        );
        f.tube(
          basket,
          [0.708 + 0.124 * s, 0.155 * v, 0.737],
          [0.708 + 0.15 * s, 0.184 * v, 0.926],
          0.002,
          0.002,
          4,
        );
      }
      f.tube(graphite, [front, 0.052 * s, r], [0.738, 0.128 * s, 0.737], 0.005);
      f.tube(graphite, [0.517, 0.01 * s, 0.8], [0.58, 0.08 * s, 0.825], 0.008);
    }
    f.loft(
      basket,
      [
        [0.728, 0.708, 0, 0.122, 0.154],
        [0.739, 0.708, 0, 0.126, 0.154],
      ],
      12,
      0.22,
    );
    if (i % 4 === 1)
      f.loft(
        0xb99b79,
        [
          [0.739, 0.73, 0, 0.077, 0.12],
          [0.937, 0.716, 0, 0.072, 0.122],
          [0.945, 0.716, 0, 0.066, 0.107],
        ],
        10,
        0.33,
      );
  }
  f.tube(graphite, [0.548, 0, 0.798], [0.6, 0, 0.798], 0.034);
  f.tube(bone, [0.597, 0, 0.798], [0.607, 0, 0.798], 0.032);
  f.oval(rubber, -0.038, 0, 0.883, 0.103, 0.083, 0.032);
  f.oval(rubber, 0.039, 0, 0.888, 0.088, 0.04, 0.019);
  f.tube(metal, [0.03, -0.085, 0.286], [0.03, 0.085, 0.286], 0.025);
  f.tube(graphite, [rear, -0.047, r], [rear, -0.062, r], 0.043, 0.043, 16);
  parts.frame = f.mesh('通勤自行车', alloy);
  const crank = new Part();
  crank.hoop(graphite, 0, -0.056, 0, 0.084, 0.007, 0.007, 30);
  for (let j = 0; j < 5; j++)
    crank.tube(
      graphite,
      [0, -0.056, 0],
      [0.085 * cos((j * tau) / 5), -0.056, 0.085 * sin((j * tau) / 5)],
      0.011,
      0.007,
    );
  for (let s of [-1, 1]) {
    crank.tube(graphite, [0, 0.077 * s, 0], [0.166 * s, 0.077 * s, 0], 0.014, 0.01);
    crank.tube(metal, [0.166 * s, 0.077 * s, 0], [0.166 * s, 0.149 * s, 0], 0.005);
  }
  parts.crank = crank.mesh('牙盘和曲柄', alloy);
  parts.crank.position.set(...drive);
}

function face(parts, i, skin, hair, slim) {
  const h = new Part(),
    shadow = dim(skin, 0.71),
    lid = dim(skin, 0.41);
  // The local origin is the base of the skull. Cheeks, brow and chin follow
  // separate cross sections to keep the profile readable from either side.
  h.loft(
    skin,
    [
      [0.009, 0.056, 0, 0.019, 0.024, 0.72],
      [0.018, 0.045, 0, 0.045, 0.046, 0.88],
      [0.045, 0.023, 0, 0.072, 0.063, 0.94],
      [0.068, 0.014, 0, 0.08, 0.069],
      [0.087, 0.011, 0, 0.086, 0.072],
      [0.101, 0.008, 0, 0.085, 0.073, 0.94],
      [0.112, 0.006, 0, 0.085, 0.074, 0.84],
      [0.133, 0.005, 0, 0.092, 0.075],
      [0.174, -0.001, 0, 0.092, 0.074],
      [0.201, -0.003, 0, 0.073, 0.061],
      [0.222, -0.011, 0, 0.04, 0.036],
      [0.226, -0.015, 0, 0.014, 0.013],
    ],
    16,
    0.92,
  );
  h.loft(
    skin,
    [
      [0.073, 0.095, 0, 0.005, 0.011, 0.64],
      [0.078, 0.097, 0, 0.012, 0.015, 0.82],
      [0.083, 0.098, 0, 0.015, 0.013],
      [0.089, 0.1, 0, 0.014, 0.009],
      [0.098, 0.095, 0, 0.012, 0.008],
      [0.128, 0.091, 0, 0.005, 0.008],
    ],
    12,
  );
  h.oval(dim(skin, 0.7), 0.094, 0, 0.05, 0.005, 0.021, 0.004);
  h.oval(0xa66255, 0.096, 0, 0.053, 0.004, 0.019, 0.0028);
  if (i % 3 !== 1)
    h.line(dim(skin, 0.52), 0.0013, [
      [0.093, -0.022, 0.055],
      [0.1, 0, 0.051],
      [0.093, 0.022, 0.055],
    ]);
  for (let s of [-1, 1]) {
    h.oval(skin, -0.005, 0.073 * s, 0.094, 0.017, 0.012, 0.027);
    h.oval(shadow, -0.003, 0.083 * s, 0.094, 0.01, 0.003, 0.015);
    h.oval(shadow, 0.086, 0.031 * s, 0.105, 0.004, 0.014, 0.005, 10, 5);
    h.oval(0xf0dcca, 0.087, 0.031 * s, 0.106, 0.003, 0.011, 0.0038, 10, 5);
    h.oval(lid, 0.103, 0.009 * s, 0.077, 0.002, 0.003, 0.0015, 7, 4);
    h.line(
      lid,
      0.0012,
      [
        [0.092, 0.019 * s, 0.106],
        [0.09, 0.031 * s, 0.11],
        [0.083, 0.042 * s, 0.108],
        [0.079, 0.047 * s, 0.107],
      ],
      5,
    );
    h.oval(ink, 0.09, 0.031 * s, 0.106, 0.0016, 0.0039, 0.004, 8, 5);
    h.oval(0xfff2e3, 0.0915, 0.03 * s, 0.1075, 0.0008, 0.0009, 0.0008, 5, 3);
    h.line(hair, slim ? 0.002 : 0.0029, [
      [0.095, 0.014 * s, 0.123],
      [0.09, 0.035 * s, 0.126],
      [0.075, 0.054 * s, 0.121],
    ]);
    if ([1, 3, 7, 10].includes(i)) {
      const rim = [];
      for (let j = 0; j <= 14; j++) {
        const a = (j / 14) * tau,
          y = 0.034 + 0.028 * cos(a);
        rim.push([0.107 - 0.2 * y, y * s, 0.105 + 0.02 * sin(a)]);
      }
      h.line(graphite, 0.00185, rim, 4);
      h.tube(graphite, [0.095, 0.06 * s, 0.113], [-0.012, 0.078 * s, 0.116], 0.0017);
      h.tube(graphite, [0.105, 0.009 * s, 0.111], [0.105, 0, 0.111], 0.0016);
    }
  }
  // Hairline, temples and overlapping swept locks.
  const dark = dim(hair, 0.77);
  h.loft(
    hair,
    [
      [0.046, -0.058, 0, 0.021, 0.036],
      [0.082, -0.061, 0, 0.037, 0.061],
      [0.144, -0.035, 0, 0.074, 0.083],
      [0.17, -0.009, 0, 0.106, 0.086],
      [0.207, -0.011, 0, 0.094, 0.076],
      [0.236, -0.017, 0, 0.061, 0.054],
      [0.247, -0.022, 0, 0.018, 0.019],
    ],
    16,
  );
  for (let s of [-1, 1]) {
    h.loft(
      hair,
      [
        [0.091, 0.018, 0.072 * s, 0.007, 0.004],
        [0.151, 0.021, 0.067 * s, 0.044, 0.016],
        [0.19, 0.005, 0.055 * s, 0.068, 0.027],
        [0.216, -0.014, 0.047 * s, 0.046, 0.013],
      ],
      10,
    );
  }
  if (![3, 6, 8, 9, 11].includes(i))
    for (let j = -4; j < 5; j++) {
      const u = j / 4,
        x = 0.093 - 0.035 * u * u,
        y = 0.063 * u,
        z = 0.166 - 0.016 * sin(j * 0.56 + i * 2.1);
      h.loft(
        j % 2 ? hair : dark,
        [
          [z, x, y, 0.005, 0.003],
          [z + 0.019, x - 0.004, y - 0.004, 0.013, 0.013],
          [0.211, x - 0.034, y - 0.012, 0.025, 0.017],
          [0.234 - 0.016 * u * u, x - 0.06, 0.62 * y, 0.023, 0.008],
        ],
        8,
      );
    }
  if (slim) {
    if (i % 2 === 0) {
      h.oval(dark, -0.099, 0, 0.125, 0.04, 0.051, 0.044);
      h.oval(satchels[i], -0.13, 0, 0.118, 0.015, 0.036, 0.033);
      h.loft(
        hair,
        [
          [-0.11 - 0.028 * i, -0.184, 0.02, 0.01, 0.015],
          [-0.065, -0.162, 0.019, 0.034, 0.045],
          [0.012, -0.156, 0.012, 0.041, 0.043],
          [0.086, -0.161, 0.005, 0.039, 0.042],
          [0.128, -0.142, 0, 0.024, 0.028],
        ],
        11,
      );
    } else {
      h.loft(
        hair,
        [
          [-0.072, -0.088, 0, 0.027, 0.076],
          [0.035, -0.077, 0, 0.037, 0.091],
          [0.122, -0.051, 0, 0.054, 0.087],
          [0.191, -0.043, 0, 0.041, 0.065],
        ],
        14,
      );
    }
  }
  if (i === 3 || i === 8 || i === 11) {
    const color = i === 8 ? 0xcbc5b6 : 0x334053;
    h.loft(
      color,
      [
        [0.14, -0.006, 0, 0.118, 0.092],
        [0.158, -0.003, 0, 0.122, 0.095],
        [0.213, -0.007, 0, 0.109, 0.091],
        [0.247, -0.009, 0, 0.068, 0.056],
        [0.254, -0.014, 0, 0.023, 0.019],
      ],
      14,
    );
    h.oval(color, 0.108, 0, 0.151, 0.085, 0.089, 0.008, 14, 4);
    h.oval(color, -0.013, 0, 0.255, 0.01, 0.01, 0.006);
    h.oval(bone, 0.112, 0, 0.183, 0.003, 0.015, 0.01);
  }
  parts.head = h.mesh('面部和发型');
  parts.head.geometry.scale(slim ? 0.97 : 1.017, 0.946 + 0.027 * (i % 5), 0.963 + 0.017 * (i % 4));
}

function clothing(parts, i, skin, slim, running) {
  const chest = new Part(),
    shirt = jackets[i],
    pants = denims[i],
    bag = satchels[i],
    shade = dim(shirt, 0.7),
    width = slim ? 0.91 : 1;
  const zipped = i % 3 !== 0,
    pack = !running && i !== 3 && i !== 8,
    hood = i % 4 === 1;
  chest.loft(
    pants,
    [
      [-0.09, -0.02, 0, 0.074, 0.117, 0.65],
      [-0.044, -0.021, 0, 0.129, 0.161, 0.8],
      [0.019, -0.007, 0, 0.129, 0.158],
      [0.103, -0.005, 0, 0.097, 0.138, 0.69],
    ],
    14,
    0.83,
  );
  chest.loft(
    shirt,
    [
      [-0.009, -0.003, 0, 0.138, 0.183, 0.76],
      [0.001, -0.003, 0, 0.138, 0.185, 0.86],
      [0.039, -0.004, 0, 0.14, 0.179],
      [0.051, -0.003, 0, 0.133, 0.171, 0.88],
      [0.073, -0.003, 0, 0.132, 0.165],
      [0.156, 0.002, 0, 0.117 * width, 0.157 * width],
      [0.243, 0.003, 0, 0.115 * width, 0.157 * width],
      [0.346, 0.011, 0, 0.124, 0.169 * width],
      [0.401, 0.01, 0, 0.121, 0.182 * width],
      [0.472, 0.001, 0, 0.111, 0.204 * width],
      [0.506, -0.003, 0, 0.094, 0.181 * width],
      [0.532, -0.005, 0, 0.074, 0.103],
      [0.542, -0.003, 0, 0.067, 0.079, 0.77],
    ],
    22,
    0.79,
  );
  chest.loft(
    skin,
    [
      [0.517, 0.005, 0, 0.06, 0.061, 0.68],
      [0.562, 0.007, 0, 0.054, 0.052, 0.82],
      [0.64, 0.026, 0, 0.052, 0.05, 0.72],
    ],
    12,
  );
  chest.loft(
    shade,
    [
      [0.523, 0, 0, 0.077, 0.092],
      [0.532, 0, 0, 0.077, 0.087],
      [0.547, 0, 0, 0.067, 0.07],
    ],
    14,
  );
  if (hood) {
    chest.oval(shade, -0.117, 0, 0.453, 0.089, 0.164, 0.105);
    chest.oval(shirt, -0.071, 0, 0.506, 0.097, 0.142, 0.066);
  }
  if (zipped) {
    chest.line(shade, 0.004, [
      [0.125, 0, 0.001],
      [0.131, 0, 0.047],
      [0.12 * width, 0, 0.176],
      [0.12 * width, 0, 0.242],
      [0.136, 0, 0.346],
      [0.132, 0, 0.401],
      [0.115, 0, 0.472],
      [0.068, 0, 0.539],
    ]);
    chest.oval(metal, 0.129, 0, 0.443, 0.004, 0.006, 0.012, 7, 4);
  }
  for (let s of [-1, 1]) {
    chest.line(shade, 0.0028, [
      [0.081, 0.132 * s, 0.067],
      [0.095, 0.088 * s, 0.151],
    ]);
    if (hood)
      chest.line(bone, 0.0025, [
        [0.069, 0.039 * s, 0.532],
        [0.12, 0.039 * s, 0.455],
        [0.136, 0.032 * s, 0.368],
      ]);
    if (pack) {
      const y = 0.114 * s * width;
      const strap = [
        [-0.144, y, 0.387],
        [-0.084, y, 0.503],
        [-0.013, y, 0.539],
        [0.047, y, 0.532],
        [0.084, y, 0.509],
        [0.105, y, 0.475],
        [0.117, y, 0.418],
        [0.124, y, 0.374],
        [0.12, y, 0.332],
        [0.093, y * 1.16, 0.281],
        [0.061, y * 1.35, 0.24],
        [0.006, y * 1.54, 0.191],
        [-0.065, y * 1.36, 0.134],
        [-0.164, y, 0.094],
      ];
      // Wide continuous shoulder webbing transitioning to the waist strap.
      const off = chest.p.length / 3;
      for (let j = 0; j < strap.length; j++) {
        const v = V(...strap[j]),
          t = V(...strap[Math.min(j + 1, strap.length - 1)])
            .sub(V(...strap[Math.max(j - 1, 0)]))
            .normalize();
        let w = j < 10 ? V(-0.36 * s, 1, 0) : V(0, 1, -s * (j - 9));
        w.addScaledVector(t, -w.dot(t)).normalize();
        const n = t.clone().cross(w),
          span = j < 10 ? 0.023 : 0.013;
        for (const [a, b] of [
          [1, 0],
          [0.92, 0.78],
          [0.68, 1],
          [-0.68, 1],
          [-0.92, 0.78],
          [-1, 0],
          [-0.9, -1],
          [0.9, -1],
        ]) {
          const q = v
            .clone()
            .addScaledVector(w, span * a)
            .addScaledVector(n, 0.008 * b);
          chest.vertex(q.x, q.y, q.z, bag, Math.abs(a) > 0.75 ? 0.81 : 1);
        }
        if (j) chest.bridge(off + (j - 1) * 8, off + j * 8, 8);
      }
      chest.cap(off, off + (strap.length - 1) * 8, 8);
      for (let h of [0.353, 0.367])
        chest.tube(ink, [0.121, y + s * 0.024, h], [0.139, y - s * 0.024, h], 0.005);
    }
  }
  if (pack) {
    chest.loft(
      bag,
      [
        [0.056, -0.175, 0, 0.043, 0.116, 0.58],
        [0.071, -0.176, 0, 0.077, 0.138, 0.76],
        [0.132, -0.182, 0, 0.079, 0.14],
        [0.383, -0.169, 0, 0.075, 0.136],
        [0.458, -0.152, 0, 0.061, 0.107],
        [0.481, -0.139, 0, 0.04, 0.068],
      ],
      16,
      0.66,
    );
    chest.loft(
      dim(bag, 0.83),
      [
        [0.1, -0.25, 0, 0.018, 0.097],
        [0.12, -0.257, 0, 0.034, 0.117],
        [0.243, -0.248, 0, 0.034, 0.116],
        [0.255, -0.243, 0, 0.028, 0.104],
      ],
      12,
      0.45,
    );
    chest.tube(ink, [-0.286, -0.091, 0.216], [-0.286, 0.091, 0.216], 0.003);
    chest.tube(metal, [-0.291, 0.071, 0.217], [-0.293, 0.072, 0.196], 0.003);
    chest.loft(
      i % 2 ? 0x987355 : 0xdbceb1,
      [
        [0.315, -0.246, 0, 0.006, 0.024],
        [0.339, -0.246, 0, 0.004, 0.024],
      ],
      8,
      0.32,
    );
    chest.line(dim(bag, 0.7), 0.006, [
      [-0.15, -0.046, 0.461],
      [-0.156, -0.027, 0.498],
      [-0.156, 0.027, 0.498],
      [-0.15, 0.046, 0.461],
    ]);
    if (i % 3 === 0) {
      chest.tube(0x798999, [-0.172, -0.144, 0.155], [-0.172, -0.144, 0.313], 0.032, 0.028);
      chest.tube(ink, [-0.172, -0.144, 0.313], [-0.172, -0.144, 0.331], 0.021);
      chest.oval(bag, -0.172, -0.145, 0.159, 0.058, 0.04, 0.076);
    }
  }
  if (i === 3 || i === 6 || i === 8) {
    chest.loft(
      dim(shirt, 1.15),
      [
        [0.295, 0.108, 0.068, 0.007, 0.025],
        [0.306, 0.119, 0.068, 0.005, 0.034],
        [0.375, 0.121, 0.068, 0.005, 0.034],
      ],
      10,
      0.41,
    );
    chest.tube(satchels[i], [0.126, 0.039, 0.373], [0.126, 0.094, 0.373], 0.003);
  }
  parts.body = chest.mesh('衣装和书包');
}

function limbs(parts, i, skin, slim, s, cycling) {
  const short = i % 3 === 0,
    shirt = jackets[i],
    pants = denims[i],
    shade = dim(pants, 0.69);
  const upper = new Part(),
    lower = new Part(),
    thigh = new Part(),
    shin = new Part(),
    shoe = new Part();
  const w = slim ? 0.909 : 1;
  upper.loft(
    short ? skin : shirt,
    [
      [-0.327, 0, 0, 0.035, 0.036],
      [-0.294, 0, 0, 0.047, 0.046, 0.82],
      [-0.269, 0, 0, 0.052, 0.048],
      [-0.203, 0.006, 0, 0.053, 0.05, 0.95],
      [-0.138, 0.005, 0, 0.057, 0.053],
      [-0.066, 0, 0, 0.065, 0.065],
      [-0.012, 0, 0, 0.066, 0.06],
      [0.02, 0, 0, 0.051, 0.046],
    ],
    10,
  );
  upper.loft(
    shirt,
    [
      [short ? -0.184 : -0.245, 0, 0, 0.061, 0.059, 0.77],
      [short ? -0.171 : -0.223, 0.002, 0, 0.067, 0.064],
      [-0.132, 0.004, 0, 0.064, 0.064, 0.86],
      [-0.056, 0, 0, 0.072, 0.07],
      [0, 0, 0, 0.07, 0.069],
      [0.044, 0, 0, 0.048, 0.053],
      [0.058, 0, 0, 0.016, 0.026],
    ],
    12,
  );
  if (i === 0 || i === 6 || i === 11) {
    for (let j = 0; j < 2; j++) {
      const h = -0.152 + j * 0.017;
      upper.loft(
        i === 0 ? 0x355067 : bone,
        [
          [h, 0.004, 0, 0.067, 0.066],
          [h + 0.007, 0.004, 0, 0.067, 0.066],
        ],
        12,
      );
    }
  }
  lower.loft(
    short ? skin : shirt,
    [
      [-0.266, 0, 0, short ? 0.026 : 0.039, 0.035],
      [-0.229, 0, 0, short ? 0.029 : 0.042, 0.039],
      [-0.131, 0.002, 0, short ? 0.038 : 0.049, 0.041],
      [-0.072, 0.004, 0, short ? 0.044 : 0.055, 0.047],
      [-0.023, 0, 0, 0.047, 0.047],
      [0.012, 0, 0, 0.044, 0.042],
      [0.035, 0, 0, 0.024, 0.023],
    ],
    10,
  );
  if (!short)
    lower.loft(
      dim(shirt, 0.77),
      [
        [-0.267, 0, 0, 0.033, 0.037],
        [-0.238, 0, 0, 0.039, 0.04],
        [-0.232, 0, 0, 0.042, 0.041],
      ],
      10,
    );
  if (s > 0 && i % 2)
    lower.loft(
      ink,
      [
        [-0.273, 0, 0, 0.037, 0.036],
        [-0.252, 0, 0, 0.038, 0.037],
      ],
      10,
    );
  lower.oval(skin, 0, 0, -0.282, 0.027, 0.028, 0.048, 9, 5);
  lower.oval(skin, 0.008, 0, -0.319, 0.029, cycling ? 0.038 : 0.028, 0.041, 10, 5);
  lower.oval(skin, 0.028, -0.013 * s, -0.313, 0.017, 0.017, 0.037, 8, 5);
  for (let j = 0; j < 4; j++) {
    const y = (j - 1.5) * 0.015;
    if (cycling) {
      lower.oval(dim(skin, 0.91), 0.012, y, -0.339, 0.021, 0.009, 0.016, 7, 4);
      lower.oval(dim(skin, 0.88), -0.013, y, -0.34, 0.015, 0.008, 0.011, 7, 4);
    } else
      lower.tube(skin, [0.008, y, -0.332], [0.024, y, -0.374 + 0.004 * Math.abs(j - 1)], 0.009, 0.007, 7);
  }
  thigh.loft(
    pants,
    [
      [-0.481, 0, 0, 0.036, 0.039],
      [-0.456, 0.002, 0, 0.064, 0.059],
      [-0.425, 0, 0, 0.073, 0.067],
      [-0.386, 0.003, 0, 0.07, 0.063, 0.9],
      [-0.305, 0.004, 0, 0.077 * w, 0.071 * w],
      [-0.214, 0.003, 0, 0.087 * w, 0.081 * w],
      [-0.114, 0, 0, 0.094 * w, 0.08 * w],
      [-0.054, -0.006, 0, 0.098 * w, 0.084 * w],
      [0.008, -0.01, 0, 0.086 * w, 0.079 * w],
      [0.032, 0, 0, 0.057, 0.059, 0.83],
    ],
    12,
  );
  thigh.line(shade, 0.0023, [
    [-0.023, s * 0.086 * w, 0],
    [-0.014, s * 0.086 * w, -0.116],
    [0, s * 0.08 * w, -0.215],
    [0.004, s * 0.066, -0.387],
  ]);
  shin.loft(
    pants,
    [
      [-0.406, -0.009, 0, 0.056, 0.052],
      [-0.389, -0.006, 0, 0.058, 0.056],
      [-0.369, 0.001, 0, 0.053, 0.049, 0.75],
      [-0.348, -0.004, 0, 0.056, 0.052],
      [-0.303, -0.006, 0, 0.051, 0.048, 0.93],
      [-0.182, -0.012, 0, 0.064, 0.058],
      [-0.116, -0.011, 0, 0.068, 0.06],
      [-0.042, 0.001, 0, 0.06, 0.057, 0.87],
      [0.01, 0.004, 0, 0.066, 0.061],
      [0.045, 0.002, 0, 0.034, 0.039],
    ],
    11,
  );
  shin.loft(
    bone,
    [
      [-0.46, 0, 0, 0.038, 0.036],
      [-0.388, 0, 0, 0.042, 0.038],
    ],
    9,
  );
  shoe.loft(
    bone,
    [
      [-0.028, 0, 0, 0.038, 0.041],
      [0.017, 0, 0, 0.038, 0.037],
      [0.036, 0, 0, 0.027, 0.028],
    ],
    9,
  );
  const upperColor = i % 3 === 0 ? 0x3c474e : bone;
  shoe.loft(
    0xc8c4b8,
    [
      [-0.089, 0.059, 0, 0.13, 0.047],
      [-0.078, 0.059, 0, 0.137, 0.05],
      [-0.062, 0.057, 0, 0.136, 0.05],
    ],
    12,
    0.57,
  );
  shoe.loft(
    upperColor,
    [
      [-0.063, 0.056, 0, 0.133, 0.049],
      [-0.037, 0.054, 0, 0.125, 0.047],
      [-0.023, 0.031, 0, 0.096, 0.046],
      [-0.006, 0.004, 0, 0.065, 0.044],
      [0.015, 0, 0, 0.052, 0.043],
    ],
    12,
    0.68,
  );
  for (let j = 0; j < 3; j++)
    shoe.tube(
      dim(upperColor, 0.68),
      [0.052 + j * 0.018, -0.027, -0.001 - j * 0.006],
      [0.055 + j * 0.018, 0.027, -0.001 - j * 0.006],
      0.003,
    );
  shoe.line(jackets[(i + 2) % 12], 0.006, [
    [-0.018, 0.043 * s, -0.032],
    [0.013, 0.047 * s, -0.047],
    [0.087, 0.048 * s, -0.032],
  ]);
  if (cycling) {
    shoe.loft(
      ink,
      [
        [-0.102, 0.077, 0, 0.044, 0.047],
        [-0.085, 0.077, 0, 0.044, 0.047],
      ],
      8,
      0.27,
    );
    shoe.tube(0xf8b243, [0.047, s * 0.047, -0.095], [0.106, s * 0.047, -0.095], 0.004);
  }
  const name = s === 1 ? '左' : '右';
  for (const [key, o, id] of [
    ['arm', upper, '上臂'],
    ['wrist', lower, '前臂与手'],
    ['thigh', thigh, '大腿'],
    ['shin', shin, '小腿'],
    ['shoe', shoe, '运动鞋'],
  ])
    parts[key + s] = o.mesh(name + id);
}

// 两段式逆向运动学。肢体静止时从关节向局部 -Z 轴延伸。
// 已知肩膀和握把位置，用余弦定理求肘部位置，bias 控制关节弯曲方向。膝关节同理。
const basis = new T.Matrix4(),
  ex = V(),
  ey = V(),
  ez = V(),
  up = V(0, 1, 0);
function bonePlace(piece, a, b) {
  ez.subVectors(a, b).normalize();
  ex.crossVectors(up, ez).normalize();
  ey.crossVectors(ez, ex);
  piece.quaternion.setFromRotationMatrix(basis.makeBasis(ex, ey, ez));
  piece.position.copy(a);
}
function hinge(a, c, first, second, bias, top, lower) {
  const axis = c.clone().sub(a),
    length = axis.length();
  axis.multiplyScalar(1 / length);
  const slide = (length * length + first * first - second * second) / (2 * length);
  const bend = sqrt(Math.max(0, first * first - slide * slide));
  const joint = a
    .clone()
    .addScaledVector(axis, slide)
    .addScaledVector(bias.addScaledVector(axis, -bias.dot(axis)).normalize(), bend);
  bonePlace(top, a, joint);
  bonePlace(lower, joint, c);
}

function wardrobe(i, cycling, slim, running) {
  const pieces = {};
  const skin = [0xdbac8a, 0xc58a6c, 0xe0b194, 0xd09b7b, 0xd5a185, 0xe2b69d][i % 6];
  const hair = [0x26201e, 0x1c1b1d, 0x3a2b26, 0x242121][i % 4];
  if (cycling) bike(pieces, i);
  face(pieces, i, skin, hair, slim);
  clothing(pieces, i, skin, slim, running);
  for (let side of [-1, 1]) limbs(pieces, i, skin, slim, side, cycling);
  return pieces;
}

// 用累计行进距离驱动步态和踩踏，不随帧率改变。轮子转角等于行进距离除以半径。
// 行走时，接地脚相对身体向后移动，正好抵消前进速度。另一个半周期抬脚向前。
export function makePerson(index, cycling = false, running = false) {
  const i = ((index % 12) + 12) % 12,
    slim = [0, 2, 4, 5, 7, 10].includes(i);
  const key = i + (running ? 24 : cycling ? 12 : 0),
    size = heights[i];
  if (!library.has(key)) library.set(key, wardrobe(i, cycling, slim, running));
  const root = new T.Group(),
    model = new T.Group(),
    p = {};
  root.name = (running ? '慢跑' : cycling ? '骑行' : '步行') + ' · ' + (i + 1);
  model.name = '比例';
  model.scale.setScalar(size);
  root.add(model);
  for (const [k, m] of Object.entries(library.get(key))) model.add((p[k] = m.clone()));
  const stride = running ? 1.92 : 1.346 + 0.018 * (i % 4),
    gear = 2.07 + 0.11 * (i % 4);
  function pose(distance) {
    const d = distance / size;
    const t = d / (cycling ? 0.334 * gear : stride / tau) + i * 2.207;
    if (cycling) {
      p.crank.rotation.y = t;
      p.wheel0.rotation.y = p.wheel1.rotation.y = d / 0.334;
    }
    const rise = running
      ? 0.939 + 0.045 * cos(2 * t + 0.44)
      : cycling
        ? 0.973 + 0.002 * cos(2 * t)
        : 0.934 - 0.018 * cos(2 * t);
    const lean = running
      ? 0.157 + 0.021 * cos(2 * t)
      : cycling
        ? 0.338 + 0.037 * (i % 3) + 0.009 * sin(2 * t)
        : 0.05 + 0.014 * cos(t * 2);
    const drift = cycling ? 0.008 * cos(t) : 0.021 * sin(t);
    const winding = cycling ? 0.018 * sin(t) : -0.096 * cos(t);
    const base = V(cycling ? -0.023 : 0, drift, rise);
    p.body.position.copy(base);
    p.body.rotation.set(-drift * 1.35, lean, winding, 'ZXY');
    const local = (x, y, z) => V(x, y, z).applyQuaternion(p.body.quaternion).add(base);
    p.head.position.copy(local(0.017, 0, 0.583));
    p.head.rotation.set(
      -drift,
      cycling ? 0.082 : 0.036 + 0.017 * sin(t * 2),
      0.096 * sin(0.247 * t + 1.6 * i) + 0.37 * winding,
      'ZXY',
    );
    for (let s of [-1, 1]) {
      const hip = V((cycling ? 0 : s * 0.016 * cos(t)) + base.x, drift + s * 0.091, rise);
      const shoe = p['shoe' + s],
        arm = p['arm' + s],
        hand = p['wrist' + s];
      const u = (((t / tau + (s < 0 ? 0.5 : 0)) % 1) + 1) % 1;
      if (cycling) {
        const angle = 0.104 + 0.155 * s * cos(t + 0.48);
        const x = 0.03 + s * 0.166 * cos(t),
          z = 0.286 - s * 0.166 * sin(t);
        shoe.rotation.y = angle;
        // Keep the pedal axle fixed to the point under the ball of the foot.
        shoe.position.set(
          x - 0.077 * cos(angle) + 0.095 * sin(angle),
          s * 0.12,
          z + 0.077 * sin(angle) + 0.095 * cos(angle),
        );
      } else {
        if (running) {
          // Stance occupies 36% of the stride. Behind the hip, the heel lifts and
          // comes through tucked under the knee before the next foot strike.
          const w = Math.max(0, (u - 0.36) / 0.64);
          const x = u <= 0.36 ? stride * (0.18 - u) : -0.346 * cos(Math.PI * w) - 0.14 * sin(2 * Math.PI * w);
          const a =
            u <= 0.36 ? -0.09 + (0.37 * u) / 0.36 : 0.28 - 0.37 * w + 0.94 * sin(Math.PI * w) * (1.25 - w);
          const z = 0.089 * cos(a) + Math.max(0.189 * sin(a), -0.07 * sin(a)) + 0.185 * sin(Math.PI * w);
          shoe.position.set(x, s * 0.096, z);
          shoe.rotation.y = a;
        } else {
          const swing = u >= 0.5,
            w = swing ? 2 * u - 1 : 2 * u;
          const angle = swing ? 0.45 * sin(Math.PI * w) + 0.18 * cos(Math.PI * w) : -0.18 * cos(Math.PI * w);
          const x = swing ? -stride * 0.25 * cos(Math.PI * w) : stride * (0.25 - u);
          const ground = 0.089 * cos(angle) + Math.max(0.189 * sin(angle), -0.07 * sin(angle));
          shoe.position.set(x, s * 0.096, ground + (swing ? 0.083 * sin(Math.PI * w) : 0));
          shoe.rotation.y = angle;
        }
      }
      hinge(hip, shoe.position, 0.443, 0.444, V(1, 0.025 * s, 0), p['thigh' + s], p['shin' + s]);
      const shoulder = local(0, s * (slim ? 0.165 : 0.18), 0.469);
      let wrist;
      if (cycling) wrist = V(0.471, s * 0.24, 1.034);
      else if (running) {
        const k = -s * cos(t + 0.39);
        wrist = shoulder.clone().add(V(0.195 + 0.257 * k, 0.085 * s, -0.272 + 0.127 * k));
      } else {
        const swing = -s * 0.423 * cos(t);
        wrist = shoulder
          .clone()
          .add(
            V(
              0.052 + 0.525 * sin(swing),
              s * (0.044 + 0.013 * sin(t * 2)),
              -0.552 * cos(swing) + 0.027 * sin(swing),
            ),
          );
      }
      hinge(shoulder, wrist, 0.302, cycling ? 0.319 : 0.268, V(-1, s * 0.19, 0), arm, hand);
    }
  }
  pose(0);
  return { root, pose };
}
