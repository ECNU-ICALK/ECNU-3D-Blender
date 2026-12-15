// Standalone period set, built in centimetres. All graphics and materials are
// generated locally. The terminal examples are illustrations for this film.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const { PI, cos, sin, max, min } = Math;
const V = (x, y, z) => new T.Vector3(x, y, z);
const sat = (x) => Math.max(0, Math.min(1, x));
function step(a, b, x) {
  const f = sat((x - a) / (b - a));
  return f * f * (3 - 2 * f);
}
const lerp = (a, b, t) => a + (b - a) * t;
function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d');
}
function map(c, repeat = false) {
  const t = new T.CanvasTexture(c.canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}

// TV glass has a bowed surface. The raster follows it instead of floating above.
function glassGeometry() {
  const p = [],
    uv = [],
    idx = [],
    W = 72,
    H = 56;
  for (let j = 0; j <= H; j++)
    for (let i = 0; i <= W; i++) {
      const s = i / W,
        t = j / H,
        x = s * 2 - 1,
        y = t * 2 - 1;
      const a = x * (1 - 0.016 * y * y - 0.04 * y ** 12),
        b = y * (1 - 0.02 * x * x - 0.063 * x ** 14);
      p.push(a * 13.25, b * 9.55, 0.97 * (1 - 0.58 * a * a - 0.42 * b * b));
      uv.push(s, t);
      const k = i + (W + 1) * j;
      if (i * j) idx.push(k - W - 2, k - W - 1, k, k - W - 2, k, k - 1);
    }
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function terminal(shot) {
  const c = canvas(1120, 810),
    mapTex = map(c),
    pat = canvas(2, 4);
  pat.fillStyle = 'rgba(0,8,4,.25)';
  pat.fillRect(0, 2, 2, 1);
  pat.fillStyle = 'rgba(1,12,6,.07)';
  pat.fillRect(0, 3, 2, 1);
  const raster = c.createPattern(pat.canvas, 'repeat');
  const type = (txt, x, y, sz = 45, color = '#89ff9f', weight = 600) => {
    c.font = weight + ' ' + sz + 'px Menlo,monospace';
    c.fillStyle = color;
    c.shadowBlur = sz >= 100 ? 28 : 12;
    c.shadowColor = '#40d85c';
    c.fillText(txt, x, y);
    c.shadowBlur = 1;
    c.fillText(txt, x, y);
  };
  const title = (txt, y, sz = 47, color = '#96ffbc') => type(txt, 94, y, sz, color);
  function update(u, t) {
    const bg = c.createRadialGradient(530, 380, 20, 560, 420, 645);
    bg.addColorStop(0, '#143829');
    bg.addColorStop(0.72, '#0e261d');
    bg.addColorStop(1, '#050f0b');
    c.fillStyle = bg;
    c.fillRect(0, 0, 1120, 810);
    c.shadowBlur = 0;
    if (shot === 'wrong' || shot === 'answer') {
      const v = shot === 'wrong' ? '66' : '55';
      const y = 574;
      c.textAlign = 'center';
      type(v, 553, y, 430, '#7aff91', 500);
      c.textAlign = 'left';
      if (t % 1.16 < 0.63) type('_', 844, 541, 105, '#67fc95');
    } else if (shot === 'web') {
      const first = u < 0.52;
      title('WORLD WIDE WEB', 148, 53);
      title('─────────────────────────────', 212, 49, '#488f6d');
      if (first) {
        title('Hypertext index', 287, 46);
        title('[1]  What is a link?', 377, 47, '#a0ffe4');
        title('[2]  Browse by subject', 451);
        title('[3]  Find a document', 525);
        if (u > 0.29) {
          c.fillStyle = '#afff92';
          c.fillRect(91, 389, 575, 3);
        }
        title('Select > ' + (u > 0.42 ? '1' : ''), 678);
        if (t % 1 < 0.52) type('_', u > 0.42 ? 375 : 349, 678);
      } else {
        title('[1]  What is a link?', 300, 47, '#a0ffe4');
        title('A link lets you follow', 396, 46);
        title('a reference from one', 461, 46);
        title('document to another.', 526, 46);
        title('[B]  Back to index', 671);
        if (t % 1 < 0.52) type('_', 617, 671);
      }
    } else {
      const intro = shot === 'pc';
      // The final digit is corrected in the second shot, before the return key.
      const code = [
        '10 S=0',
        intro || u < 0.331 ? '20 FOR I=1 TO 11' : '20 FOR I=1 TO 10',
        '30 S=S+I',
        '40 NEXT I',
        '50 PRINT S',
      ];
      let n = intro ? ((u + 0.023) / 0.91) * 52 : 100;
      for (let i = 0; i < code.length; i++) {
        const a = code[i],
          line = a.slice(0, Math.max(0, n));
        const edit = !intro && i === 1 && u > 0.21 && u < 0.451;
        title(edit ? line.slice(0, -1) : line, 145 + i * 78, 67);
        if (edit) {
          const x = 94 + (a.length - 1) * 40.35;
          c.fillStyle = '#a2ffc0';
          c.fillRect(x, 166, 41, 69);
          type(a.at(-1), x, 223, 67, '#082e17');
        }
        if (n >= 0 && n < a.length && t % 0.7 < 0.4) type('_', 94 + line.length * 40, 145 + i * 78, 67);
        n -= a.length;
      }
      if (intro && u > 0.851 && t % 0.78 < 0.51) type('_', 94, 566, 67);
      if (!intro && u > 0.36) {
        const count = min(3, max(0, Math.floor((u - 0.36) / 0.036) + 1));
        const l = 'RUN'.slice(0, count);
        title(l, 566, 67, '#a9ffd3');
        if (u < 0.48) type('_', 94 + count * 40, 566, 67);
      }
      if (!intro && u >= 0.48) {
        title('55', 688, 98, '#c1ffad');
        if (t % 1 < 0.6) type('_', 232, 683, 63);
      }
    }
    c.shadowBlur = 0;
    // low-persistence phosphor, raster and a narrow rolling refresh band
    c.fillStyle = raster;
    c.fillRect(0, 0, 1120, 810);
    const scan = 1060 * ((t * 0.31 + 0.13) % 1) - 120;
    const g = c.createLinearGradient(0, scan - 120, 0, scan + 110);
    g.addColorStop(0, '#8fffbd00');
    g.addColorStop(0.63, '#8fffbd0a');
    g.addColorStop(1, '#8fffbd00');
    c.fillStyle = g;
    c.fillRect(0, 0, 1120, 810);
    // Window glints are reflected on the outside of the glass.
    c.save();
    c.globalCompositeOperation = 'screen';
    c.filter = 'blur(5px)';
    const drift = 54 * u;
    for (let j = -1; j < 9; j++) {
      const h = 48 * j;
      c.fillStyle = 'rgba(173,211,219,' + (0.044 - j * 0.003) + ')';
      c.beginPath();
      c.moveTo(838 + drift, h - 24);
      c.quadraticCurveTo(988 + drift, h + 13, 1135, h + 101);
      c.lineTo(1135, h + 129);
      c.quadraticCurveTo(954 + drift, h + 23, 838 + drift, h + 4);
      c.fill();
    }
    c.restore();
    mapTex.needsUpdate = true;
  }
  return [mapTex, update];
}

export function create(shot, env) {
  let seed = 195803;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1920 / 900, 0.4, 650);
  scene.background = new T.Color(0x0c1519);
  scene.fog = new T.FogExp2(0x081619, 0.0026);
  scene.environment = env;
  scene.environmentIntensity = 0.107;
  const geom = new Map(),
    std = (color, roughness = 0.66, metalness = 0.025, params = {}) =>
      new T.MeshStandardMaterial({ color, roughness, metalness, ...params });
  function group(o, x = 0, y = 0, z = 0) {
    const p = new T.Group();
    p.position.set(x, y, z);
    o.add(p);
    return p;
  }
  function put(o, g, m, x, y, z, cast = true) {
    const obj = new T.Mesh(g, m);
    obj.castShadow = cast;
    obj.receiveShadow = cast;
    obj.position.set(x, y, z);
    o.add(obj);
    return obj;
  }
  function box(o, m, x, y, z, w, h, d, r = 0) {
    const key = [w, h, d, r].join(':');
    if (!geom.has(key))
      geom.set(key, r ? new RoundedBoxGeometry(w, h, d, r > 0.29 ? 3 : 1, r) : new T.BoxGeometry(w, h, d));
    return put(o, geom.get(key), m, x, y, z);
  }
  function cyl(o, m, x, y, z, r, r0, h, k = 28) {
    const key = 'c' + [r, r0, h, k].join(':');
    if (!geom.has(key)) geom.set(key, new T.CylinderGeometry(r, r0, h, k));
    return put(o, geom.get(key), m, x, y, z);
  }
  function line(o, m, r, ...ps) {
    const curve = new T.CatmullRomCurve3(ps.map((p) => V(...p)));
    return put(o, new T.TubeGeometry(curve, max(18, ps.length * 3), r, 8, false), m, 0, 0, 0);
  }
  function sheet(o, m, x, y, z, w, h, top = false) {
    const s = put(o, new T.PlaneGeometry(w, h), m, x, y, z, false);
    if (top) s.rotation.x = -PI / 2;
    return s;
  }
  function print(o, x, y, z, w, h, txt, ink = '#302f26', top = false) {
    const a = canvas(max(36, Math.round((96 * w) / h)), 96);
    a.fillStyle = ink;
    a.textAlign = 'center';
    a.textBaseline = 'middle';
    a.font = 'bold 72px Menlo, monospace';
    a.fillText(txt, a.canvas.width / 2, 53, a.canvas.width * 0.97);
    return sheet(o, std(0xffffff, 0.73, 0, { map: map(a), transparent: true, depthWrite: false }), x, y, z, w, h, top);
  }
  const paper = std(0xc1bba6),
    ebony = std(0x151514),
    caseDark = std(0x252726, 0.4, 0.14);
  const gray = std(0x746f64),
    coffee = std(0x3a251d),
    alum = std(0xbbbbac, 0.29, 0.82);
  const brass = std(0xb68a46, 0.3, 0.84),
    wire = std(0x1b1c1d, 0.72, 0.04);
  const black = std(0x070806),
    glass = std(0x050706, 0.86, 0.02),
    red = std(0xc2492c);
  const led = (col, power) => std(col, 0.32, 0.03, { emissive: col, emissiveIntensity: power });
  const pilot = led(0x8ffc56, 2.1),
    amber = led(0xff5a23, 1.6);
  function grain(plastic = false) {
    const a = canvas(1024, 1024),
      data = a.createImageData(1024, 1024),
      p = data.data;
    for (let y = 0; y < 1024; y++)
      for (let x = 0; x < 1024; x++) {
        let v = plastic ? 174 + 46 * random() : 122 + (random() - 0.5) * 42 + 12 * sin(y * 0.8 + x * 0.015);
        let i = 4 * (x + 1024 * y);
        p[i] = p[i + 1] = p[i + 2] = v;
        p[i + 3] = 255;
      }
    a.putImageData(data, 0, 0);
    let tex = map(a, true);
    tex.colorSpace = T.NoColorSpace;
    return tex;
  }
  const speckle = grain(true);
  const abs = (color) => std(color, 0.68, 0, { bumpMap: speckle, bumpScale: 0.019 });
  const cream = abs(0xcac4ad),
    shell = abs(0xb3ad9a),
    tan = abs(0xa89f88);
  function screw(o, x, y, z, r = 0.15) {
    cyl(o, alum, x, y, z, r, r, 0.09, 12).rotation.x = PI / 2;
    const a = group(o, x, y, z + 0.049);
    a.rotation.z = random() * 2;
    box(a, black, 0, 0, 0, r * 1.6, r * 0.21, 0.012);
  }
  // Warm oiled walnut, end wear and irregular grain.
  function walnut() {
    const a = canvas(2048, 1024);
    a.fillStyle = '#704733';
    a.fillRect(0, 0, 2048, 1024);

    for (let i = -25; i < 1080; i++) {
      let n = i + (random() - 0.5) * 4;
      a.beginPath();
      for (let x = 0; x <= 2048; x += 8) {
        let y =
          n +
          6 * sin(x * 0.0037 + i * 0.016) +
          3.65 * cos(i * 0.042 - x * 0.014) +
          1.35 * sin(x * 0.0041 + i * 0.095) * sin(x * 0.017) +
          0.38 * random();
        a.lineTo(x, y);
      }
      a.lineWidth = 0.4 + random() * 3.3;
      a.strokeStyle =
        (i % 7 === 0 || random() < 0.3 ? 'rgba(212,134,75,' : 'rgba(42,17,10,') + (0.025 + random() * 0.32) + ')';
      a.stroke();
    }
    for (let i = 0; i < 50000; i++) {
      a.fillStyle = random() < 0.5 ? '#f6cc970f' : '#230b021a';
      a.fillRect(2048 * random(), 1024 * random(), random() * 15, random() * 1.25);
    }
    return std(0xb4937c, 0.44, 0.015, { map: map(a), bumpMap: grain(), bumpScale: 0.04 });
  }
  const wood = walnut();
  box(scene, wood, 0, -2.4, 1, 211, 4.8, 113, 0.6);
  function shadow(o, x, y, z, w, h, v = 0.7) {
    const a = canvas(128, 128),
      g = a.createRadialGradient(64, 64, 7, 64, 64, 64);
    g.addColorStop(0, 'rgba(16,6,0,' + v + ')');
    g.addColorStop(0.56, 'rgba(16,6,0,' + v * 0.75 + ')');
    g.addColorStop(1, 'rgba(16,6,0,0)');
    a.fillStyle = g;
    a.fillRect(0, 0, 128, 128);
    return sheet(
      o,
      new T.MeshBasicMaterial({ map: map(a), transparent: true, depthWrite: false }),
      x,
      y,
      z,
      w,
      h,
      true,
    );
  }
  const pc = group(scene, 0, 0, -6);
  shadow(pc, 0, 0.04, 1, 83, 65, 0.9);
  for (const x of [-21, 21]) for (const z of [-15, 15]) cyl(pc, ebony, x, 0.34, z, 1.27, 1.22, 0.68);
  box(pc, tan, 0, 1.06, 0, 52.4, 0.78, 39, 0.14);
  box(pc, shell, 0, 7.15, -0.42, 52.55, 11.35, 39.04, 0.26);
  box(pc, gray, 0, 6.91, 19.35, 52.5, 11.65, 0.64, 0.22);
  box(pc, cream, 0, 6.91, 20.05, 52.8, 12, 1.21, 0.31);
  // recessed vent grille
  box(pc, tan, -16.85, 6.9, 20.68, 17, 10.14, 0.13, 0.12);
  for (let i = 0; i < 29; i++) {
    box(pc, black, -16.85, 2.38 + i * 0.32, 20.761, 15.85, 0.16, 0.052);
    box(pc, cream, -16.85, 2.28 + i * 0.32, 20.823, 15.9, 0.135, 0.19, 0.022);
  }
  box(pc, caseDark, -21.02, 9.3, 21.01, 6.9, 3.8, 0.2, 0.086);
  print(pc, -21, 9.66, 21.13, 6.1, 1.62, 'PC  /  81', '#d0c9b4');
  print(pc, -21, 8.52, 21.14, 5.85, 0.51, 'PERSONAL SYSTEM', '#afa78f');
  for (let j = 0; j < 14; j++) box(pc, ebony, 26.3, 5.8, -15.75 + j * 0.62, 0.075, 5.4, 0.26, 0.03);
  for (let x of [-7.78, 25.75]) for (let y of [1.74, 12.03]) screw(pc, x, y, 20.71);
  for (let j = 0; j < 2; j++) {
    const f = group(pc, 1.07 + 16.16 * j, 6.96, 20.77);
    box(f, ebony, 0, 0, 0, 15.75, 9.27, 0.46, 0.15);
    box(f, caseDark, 0, 0, 0.296, 15.41, 8.98, 0.31, 0.14);
    box(f, black, 0, 0.3, 0.47, 14.11, 1.3, 0.16, 0.08);
    box(f, gray, 0, 0.14, 0.545, 13.24, 0.11, 0.11);
    for (let k = 0; k < 5; k++) box(f, ebony, 1.16, -3.65 + k * 0.26, 0.472, 11.9, 0.12, 0.08, 0.03);
    box(f, ebony, 0, -0.54, 0.684, 3.28, 3.05, 0.52, 0.22);
    box(f, caseDark, 0, -0.71, 1.02, 3.03, 2.7, 0.33, 0.16).rotation.x = 0.16;
    for (let k = 0; k < 3; k++) box(f, gray, 0, -1.55 + k * 0.28, 1.154, 2.37, 0.045, 0.054);
    box(f, j === 0 ? amber : red, -5.95, -3, 0.606, 1.45, 0.39, 0.32, 0.135);
    print(f, 5.98, 2.81, 0.48, 1.1, 0.85, j ? 'B' : 'A', '#aaa393');
    for (let x of [-7.23, 7.23]) for (let y of [-3.96, 3.96]) screw(f, x, y, 0.46, 0.116);
  }
  // Display on its inset pedestal
  shadow(pc, 0, 12.93, 0.2, 51, 44, 0.62);
  box(pc, gray, 0, 13.36, 0, 29, 1.08, 25, 0.34);
  box(pc, shell, 0, 14.04, 0, 30, 0.89, 26, 0.29);
  const m = group(pc, 0, 27.91, 0.45);
  m.rotation.x = -0.045;
  box(m, shell, 0, 0.22, -4.28, 32.8, 24.29, 24.88, 1.7);
  box(m, tan, 0, 0.2, 5, 34.5, 26.08, 6.65, 0.95);
  box(m, cream, 0, 0, 10.3, 36.2, 27.8, 8.03, 1.15);
  box(m, gray, 0, 0, 11.97, 36.3, 27.8, 0.27, 0.11);
  box(m, cream, 0, 0, 14.52, 36.62, 28.02, 4.72, 1.04);
  box(m, tan, -0.3, 0.52, 16.86, 30.8, 22.74, 0.64, 0.32);
  box(m, caseDark, -0.3, 0.52, 17.23, 30.27, 22.38, 0.91, 0.46);
  box(m, ebony, -0.3, 0.52, 17.57, 29.69, 21.88, 1.14, 0.57);
  box(m, glass, -0.3, 0.52, 17.99, 27.53, 20.05, 0.86, 0.43);
  const [phosphor, refresh] = terminal(shot);
  const screen = put(
    m,
    glassGeometry(),
    new T.MeshBasicMaterial({ map: phosphor, toneMapped: false }),
    -0.3,
    0.52,
    18.495,
    false,
  );
  const spill = new T.PointLight(0x63ffac, 77, 35, 1.5);
  spill.position.set(0.3, -5.5, 22);
  m.add(spill);
  for (let i = 0; i < 22; i++) {
    box(m, ebony, 16.42, 7.24, -12 + i * 0.76, 0.08, 5.45, 0.32, 0.052);
    box(m, caseDark, -16.42, 7.24, -12 + i * 0.76, 0.08, 5.45, 0.32, 0.052);
  }
  for (let i = 0; i < 35; i++) box(m, caseDark, -11.95 + i * 0.71, 12.426, -5.2, 0.25, 0.041, 13.3, 0.02);
  for (let i = 0; i < 26; i++) box(m, gray, -8.38 + i * 0.53, -12.21, 16.93, 0.22, 1.2, 0.1, 0.025);
  box(m, ebony, -13.4, -12.18, 16.89, 5.15, 1.55, 0.16, 0.07);
  print(m, -13.45, -12.16, 17.04, 4.44, 0.8, 'MONOCHROME', '#d4caad');
  box(m, ebony, 12, -12.18, 16.87, 8, 1.43, 0.16, 0.049);
  for (let x of [9.28, 11.49, 13.8]) {
    cyl(m, gray, x, -12.15, 17.14, 0.532, 0.55, 0.58, 28).rotation.x = PI / 2;
    cyl(m, ebony, x, -12.15, 17.43, 0.429, 0.439, 0.06, 24).rotation.x = PI / 2;
    box(m, alum, x + 0.09, -11.92, 17.48, 0.06, 0.25, 0.04).rotation.z = -0.48;
  }
  cyl(m, pilot, 16.76, -11.25, 16.91, 0.235, 0.235, 0.16).rotation.x = PI / 2;
  // Keycaps share a printed atlas. Each key has a tapered skirt, curved
  // shoulders and a dished top, with independently driven travel.
  const KB = group(scene, 0.6, 1.66, 33.8);
  KB.rotation.order = 'YXZ';
  KB.rotation.x = 0.107;
  KB.rotation.y = 0.032;
  shadow(scene, 0, 0.04, 33, 72, 29, 0.78);
  box(KB, tan, 0, 0.06, 0, 48.8, 1.26, 16.8, 0.42);
  box(KB, shell, 0, 0.82, -0.17, 48.82, 1.11, 16.69, 0.36);
  box(KB, cream, 0, 1.38, 0, 49.03, 0.82, 17.37, 0.37);
  box(KB, gray, -0.4, 1.811, 0.53, 46.41, 0.19, 11.25, 0.09);
  box(KB, ebony, -0.4, 1.913, 0.53, 46.24, 0.09, 11.08, 0.031);
  line(
    scene,
    wire,
    0.195,
    [20, 3, 24.26],
    [22, 2.3, 22.64],
    [26.8, 0.3, 20.65],
    [30, 0.32, 16],
    [29.2, 0.2, -10],
    [27, 0.38, -26],
    [25, 0.5, -30],
    [19, 6, -29],
  );
  let coil = [];
  for (let k = 0; k < 370; k++) {
    const a = (k * 2 * PI) / 18;
    coil.push([29.5 + 0.66 * cos(a), 0.88 + 0.66 * sin(a), 9.8 - 0.033 * k]);
  }
  line(scene, wire, 0.245, ...coil);
  const atlas = canvas(2048, 1024),
    keys = [],
    caps = [];
  atlas.fillStyle = '#fff';
  atlas.fillRect(0, 0, 2048, 1024);
  atlas.textAlign = 'center';
  atlas.textBaseline = 'middle';
  atlas.font = 'bold 27px Menlo, monospace';
  const capMap = map(atlas),
    capM = std(0xffffff, 0.66, 0.02, { map: capMap, vertexColors: true });
  function key(x, z, w, legend, alt = false) {
    const id = caps.length,
      cx = (id % 16) * 128 + 64,
      cy = Math.floor(id / 16) * 128 + 64;
    const col = new T.Color(alt ? 0xbcb6a8 : 0xf2edda);
    atlas.fillStyle = '#231f16';
    atlas.font = 'bold ' + (legend.length > 2 ? 25 : 33) + 'px Menlo, monospace';
    atlas.fillText(legend, cx, cy + 6, 88);
    const p = [],
      uv = [],
      idx = [],
      colors = [],
      edges = 16;
    const rings = [
      [0, 0, 0.14],
      [0.48, 0.053, 0.16],
      [1.02, 0.164, 0.18],
      [1.11, 0.19, 0.21],
      [1.159, 0.25, 0.21],
      [1.18, 0.34, 0.18],
      [1.128, 0.5, 0.12],
      [1.107, 0.65, 0.07],
    ];
    for (let j = 0; j < rings.length; j++) {
      const [h, d, r] = rings[j];
      const ww = w / 2 - d,
        dd = 0.99 - d;
      for (let n = 0; n < edges; n++) {
        const q = n >> 2,
          angle = (q * PI) / 2 + ((n % 4) * PI) / 6;
        const xx = (ww - r) * [1, -1, -1, 1][q] + cos(angle) * r,
          zz = (dd - r) * [1, 1, -1, -1][q] + sin(angle) * r;
        p.push(xx, h, zz);
        colors.push(col.r, col.g, col.b);
        uv.push(j < 4 ? 0.002 : (cx + (xx * 113) / w) / 2048, j < 4 ? 0.993 : 1 - (cy + zz * 55) / 1024);
        if (j) {
          const a = j * edges + n,
            b = j * edges + ((n + 1) % edges);
          idx.push(a - edges, a, b, b, b - edges, a - edges);
        }
      }
    }
    const st = (rings.length - 1) * edges;
    for (let n = 1; n < edges - 1; n++) idx.push(st, st + n + 1, st + n);
    let g = new T.BufferGeometry();
    g.setIndex(idx);
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    const ob = put(KB, g, capM, x, 1.94, z);
    caps.push(ob);
    keys.push({ ob, legend, id });
  }
  const rows = [
    ['Esc', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', ['Back', 1.85]],
    [['Tab', 1.38], 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '|'],
    [['Ctrl', 1.64], 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", ['Enter', 2.22]],
    [['Shift', 2], 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', ['Shift', 2.85]],
    [
      ['Alt', 1.28],
      ['', 11.66],
      ['Caps', 1.91],
    ],
  ];
  for (let row = 0; row < 5; row++) {
    const z = -3.77 + 2.14 * row;
    key(-22.46, z, 1.935, 'F' + (row * 2 + 1), true);
    key(-20.36, z, 1.935, 'F' + (row * 2 + 2), true);
    let x = -18.93;
    for (let k of rows[row]) {
      let [v, s] = Array.isArray(k) ? k : [k, 1];
      let w = s * 2.098;
      key(x + w * 0.5, z, w - 0.12, v, v.length > 1);
      x += w;
    }
    for (let j = 0; j < 4; j++) {
      const num = [
        'Num',
        'Scr',
        '-',
        '+',
        '7',
        '8',
        '9',
        '*',
        '4',
        '5',
        '6',
        '<',
        '1',
        '2',
        '3',
        '>',
        '0',
        '.',
        'Del',
        'End',
      ][row * 4 + j];
      key(13.89 + j * 2.13, z, 1.97, num, num.length > 1 || row === 0);
    }
  }
  print(KB, -20, 1.824, -6.7, 5.62, 0.65, 'KEYBOARD   /   01', '#4a4239', true);
  for (let j = 0; j < 3; j++) {
    box(KB, caseDark, 16.4 + j * 2.12, 1.83, -6.8, 0.83, 0.078, 0.42, 0.036);
    box(KB, j ? gray : pilot, 16.4 + j * 2.12, 1.88, -6.8, 0.52, 0.078, 0.18, 0.03);
  }

  // Engineering desk, with paper, books, disk jackets, soft desk lamp.
  function manual(x, y, z, angle, scale = 1) {
    const a = canvas(538, 724);
    a.fillStyle = '#eadfbb';
    a.fillRect(0, 0, 538, 724);
    a.fillStyle = '#635648';
    a.font = '900 37px Helvetica';
    a.fillText('PROGRAM  NOTES', 48, 73);
    a.fillRect(48, 90, 431, 3);
    a.font = 'bold 18px Menlo';
    a.fillText('No.   07     /     COMPUTATION', 48, 129);
    a.lineWidth = 2;
    a.strokeStyle = '#887355';
    a.strokeRect(51, 163, 425, 235);
    for (let j = 0; j < 16; j++)
      for (let k = 0; k < 10; k++) {
        a.fillRect(64 + 25 * j, 177 + 21 * k, 2, 2);
      }
    a.strokeStyle = '#793026';
    a.lineWidth = 4;
    a.beginPath();
    for (let j = 0; j < 401; j++) a.lineTo(j + 62, 282 + 61 * sin(0.047 * j) * sin(0.021 * j));
    a.stroke();
    for (let i = 0; i < 16; i++) a.fillRect(51, 454 + i * 11, 250 + random() * 174, 2.3);
    const f = group(scene, x, y, z);
    f.rotation.y = angle;
    f.scale.setScalar(scale);
    box(f, coffee, 0, 0.075, 0, 22, 0.15, 29.8, 0.06);
    for (let i = 0; i < 7; i++)
      box(f, paper, 0.25 * random(), 0.222 + 0.1 * i, 0.25 * random(), 21, 0.1, 28.79, 0.025).rotation.y =
        0.051 * random();
    const top = sheet(f, std(0xffffff, 0.8, 0, { map: map(a) }), 0, 0.886, 0, 20.6, 28.45, true);
    top.receiveShadow = true;
    return f;
  }
  const notes = manual(-39, 0, 28, 0.17);
  box(notes, tan, -4, 0.97, 10, 8.5, 0.08, 4.5);
  for (let i = 0; i < 2; i++) {
    const q = group(notes, 4 + i * 2, 1.18, 1);
    q.rotation.y = i * 0.1 + 0.18;
    cyl(q, i ? red : brass, 0, 0, 0, 0.367, 0.367, 14, 8).rotation.x = PI / 2;
    cyl(q, paper, 0, 0, -8, 0.367, 0.061, 2, 8).rotation.x = PI / 2;
    cyl(q, ebony, 0, 0, -9.12, 0.062, 0, 0.28, 8).rotation.x = PI / 2;
  }
  function disk(x, y, z, angle) {
    const q = group(scene, x, y, z);
    q.rotation.y = angle;
    box(q, caseDark, 0, 0, 0, 13.28, 0.213, 13.28, 0.09);
    cyl(q, ebony, 0, 0.12, 0, 1.92, 1.92, 0.051);
    cyl(q, gray, 0, 0.153, 0, 1.62, 1.62, 0.048);
    cyl(q, alum, 0, 0.184, 0, 1.28, 1.28, 0.048);
    cyl(q, ebony, 0, 0.215, 0, 1, 1, 0.048);
    box(q, ebony, 0, 0.16, 4.16, 1.26, 0.11, 3.73, 0.054);
    box(q, paper, -1.45, 0.17, -4.24, 8.86, 0.07, 2.94, 0.035);
    print(q, -2, 0.225, -4.1, 6.82, 0.87, 'BASIC   /   03', '#343329', true);
    box(q, red, -1.45, 0.22, -5.18, 8.7, 0.08, 0.412, 0.04);
  }
  disk(38, 0.16, 29, -0.21);
  disk(40, 0.6, 33, 0.35);
  // Turned ceramic cup and handle
  const cup = group(scene, 44, 0, 10);
  const porcelain = std(0xa09b80, 0.25, 0.04);
  const wall = [
    [0, 0],
    [3.3, 0.07],
    [3.6, 0.21],
    [3.72, 0.6],
    [4.06, 9.04],
    [4.03, 9.27],
    [3.88, 9.38],
    [3.7, 9.27],
    [3.68, 9.04],
    [3.38, 0.9],
    [0, 0.86],
  ];
  put(
    cup,
    new T.LatheGeometry(
      wall.map(([x, y]) => new T.Vector2(x, y)),
      64,
    ),
    porcelain,
    0,
    0,
    0,
  );
  cyl(cup, coffee, 0, 8.09, 0, 3.7, 3.69, 0.1, 48);
  line(cup, porcelain, 0.548, [3.5, 7.9, 0], [6, 7.8, 0], [6.94, 6.04, 0], [5.9, 3.17, 0], [3.5, 2.39, 0]);
  cyl(cup, caseDark, 0, 8.33, 0, 4.05, 4.01, 0.115, 64);
  shadow(scene, 44, 0.07, 10, 16, 15, 0.75);
  function bookstand(x, z, n) {
    const paints = [std(0x4f2320), std(0x704121), std(0x173d3b), std(0x1a3036), std(0x5b361c)];
    for (let k = 0; k < n; k++) {
      const q = group(scene, x, 0, z + random() * 3);
      const w = 2.61 + 2.16 * random(),
        h = 23 + 11 * random(),
        d = 14 + 4 * random(),
        col = paints[Math.floor(random() * paints.length)];
      box(q, paper, 0, h * 0.5, 0, w - 0.31, h - 0.81, d - 0.32, 0.07);
      for (let a of [-1, 1]) box(q, col, a * (w * 0.5 - 0.08), h * 0.5, -0.24, 0.16, h, d + 0.49, 0.062);
      box(q, col, 0, h * 0.5, d * 0.5, w, h, 0.55, 0.27);
      for (let sy of [2.32, 2.72, h - 3.5, h - 4]) box(q, brass, 0, sy, d * 0.5 + 0.284, w * 0.97, 0.066, 0.041);
      for (let j = 0; j < 6; j++)
        box(q, brass, 0, h - 6.21 - 0.67 * j, d * 0.5 + 0.3, w * (0.32 + random() * 0.31), 0.18, 0.03);
      x += w + 0.34;
    }
  }
  bookstand(-78, -39, 12);
  bookstand(45, -28, 7);
  box(scene, std(0x193638, 0.83), 0, 34, -60, 249, 147, 3);
  const sash = group(scene, 10, 44, -54);
  const daylight = led(0x78d4e1, 0.52);
  box(sash, daylight, 0, 3, 0, 128, 89, 0.55);
  for (let k = 0; k < 22; k++) {
    box(sash, std(0x132e2b), 0, -39 + k * 3.93, 2, 133, 4.08, 1.12, 0.18).rotation.x = -0.56;
  }
  for (let x of [-64, -30, 19, 64]) box(sash, caseDark, x, 2, 3.4, 2.5, 91, 3, 0.12);
  box(sash, coffee, 0, 2, 4.46, 132, 1.4, 2.11);
  const lamp = group(scene, -43, 0, -2);
  const enamel = std(0x133b35, 0.29, 0.5);
  cyl(lamp, caseDark, 0, 0.55, 0, 7.35, 7.51, 1.1, 48);
  cyl(lamp, enamel, 0, 1.27, 0, 5.5, 7.3, 0.8, 48);
  cyl(lamp, brass, 0, 2, 0, 2, 2, 0.91, 32);
  cyl(lamp, brass, 0, 16.5, 0, 0.56, 0.56, 28.62);
  for (let y of [3.2, 5, 28, 30.2]) cyl(lamp, enamel, 0, y, 0, 0.94, 0.94, 0.7);
  line(lamp, brass, 0.56, [0, 29, 0], [0.2, 32, 0], [3.1, 33.2, 0], [8, 32, 0], [9.2, 29.3, 0]);
  const shade = group(lamp, 9.2, 27, 0);
  shade.rotation.z = 0.31;
  cyl(shade, enamel, 0, 0.14, 0, 4.3, 9.83, 7.14, 64);
  cyl(shade, brass, 0, 4.13, 0, 2.2, 3.1, 0.87, 48);
  cyl(shade, brass, 0, -3.51, 0, 9.83, 9.95, 0.29, 64);
  cyl(shade, led(0xffd98c, 4.56), 0, -3.74, 0, 9.52, 9.52, 0.19, 64);
  shadow(scene, -43, 0.04, -2, 28, 26, 0.62);
  const bulb = new T.PointLight(0xffb060, 2180, 69, 1.55);
  bulb.position.set(1.71, -5, 1.45);
  shade.add(bulb);
  function spot(col, pos, target, intensity, angle, cast) {
    const light = new T.SpotLight(col, intensity, 360, angle, 0.59, 1.73);
    light.position.set(...pos);
    light.target.position.set(...target);
    if (cast) {
      light.castShadow = true;
      light.shadow.mapSize.set(2048, 2048);
      light.shadow.normalBias = 0.064;
      light.shadow.bias = -0.000055;
      light.shadow.camera.near = 2;
      light.shadow.camera.far = 215;
    }
    scene.add(light, light.target);
    return light;
  }
  spot(0xffd290, [-53, 62, 56], [-3, 22, 4], 6678, 0.875, true);
  spot(0x44d8f6, [36, 55, -38], [6, 14, 6], 9613, 0.9, true);
  spot(0xffb86e, [43, 40, 72], [12, 25, 2], 546, 0.75, false);
  // A small scattering halo at the lamp and desk lamp dust.
  function halo(o, x, y, z, w, h, color, opacity) {
    const a = canvas(128, 128);
    const g = a.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [n, c] of [
      [0, '#ffffffe8'],
      [0.24, '#ffffff74'],
      [0.54, '#ffffff30'],
      [1, '#ffffff00'],
    ])
      g.addColorStop(n, c);
    a.fillStyle = g;
    a.fillRect(0, 0, 128, 128);
    const sp = new T.Sprite(
      new T.SpriteMaterial({
        map: map(a),
        color,
        opacity,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    o.add(sp);
    sp.position.set(x, y, z);
    sp.scale.set(w, h, 1);
    return sp;
  }
  halo(m, 16.76, -11.25, 17.27, 2, 2, 0xaaff44, 0.42);
  halo(pc, -4.89, 3.99, 21.88, 3.72, 1.33, 0xff6325, 0.55);
  halo(shade, 1, -4.07, 5.2, 36, 31, 0xffb353, 0.27);
  halo(shade, 3, -4.22, 7.6, 14, 6, 0xffab44, 0.31);
  const dustGeo = new T.BufferGeometry();
  const pts = [];
  for (let i = 0; i < 86; i++) pts.push(-34 + (random() - 0.55) * 29, random() * 36 + 1, random() * 29 - 3);
  dustGeo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  const dust = new T.Points(
    dustGeo,
    new T.PointsMaterial({
      color: 0xffbd7e,
      size: 0.22,
      transparent: true,
      opacity: 0.31,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  scene.add(dust);
  // Consolidate static pieces into material batches for efficient offline renders.
  scene.updateMatrixWorld(true);
  const bucket = new Map();
  scene.traverse((o) => {
    if (!o.isMesh || o.material.transparent || o === screen || o.material === capM) return;
    let a = bucket.get(o.material);
    if (!a) {
      a = [];
      bucket.set(o.material, a);
    }
    a.push(o);
  });
  for (let [mat, list] of bucket) {
    if (list.length < 2) continue;
    let verts = 0,
      tri = 0;
    for (let s of list) {
      verts += s.geometry.attributes.position.count;
      tri += s.geometry.index?.count || s.geometry.attributes.position.count;
    }
    const pos = new Float32Array(verts * 3),
      norm = new Float32Array(verts * 3),
      tex = new Float32Array(verts * 2),
      idx = new Uint32Array(tri);
    let i = 0,
      j = 0;
    for (let s of list) {
      const g = s.geometry.clone().applyMatrix4(s.matrixWorld);
      const len = g.attributes.position.count;
      pos.set(g.attributes.position.array, i * 3);
      norm.set(g.attributes.normal.array, i * 3);
      tex.set(g.attributes.uv.array, i * 2);
      if (g.index) for (let q of g.index.array) idx[j++] = q + i;
      else for (let q = 0; q < len; q++) idx[j++] = q + i;
      i += len;
      s.removeFromParent();
      g.dispose();
    }
    const all = new T.BufferGeometry();
    all.setAttribute('position', new T.BufferAttribute(pos, 3));
    all.setAttribute('normal', new T.BufferAttribute(norm, 3));
    all.setAttribute('uv', new T.BufferAttribute(tex, 2));
    all.setIndex(new T.BufferAttribute(idx, 1));
    put(scene, all, mat, 0, 0, 0);
  }
  const entry =
    shot === 'desktop'
      ? [
          ['1', 0.036],
          ['0', 0.331],
          ['R', 0.36],
          ['U', 0.396],
          ['N', 0.432],
          ['Enter', 0.475],
        ]
      : [
          ['1', 0.05],
          ['0', 0.1],
          ['S', 0.18],
          ['I', 0.24],
          ['1', 0.29],
          ['0', 0.34],
          ['S', 0.389],
          ['I', 0.413],
          ['S', 0.54],
          ['X', 0.61],
          ['T', 0.67],
          ['5', 0.712],
          ['P', 0.757],
          ['S', 0.847],
          ['Enter', 0.881],
        ];
  const update = (u, t = 8 * u) => {
    refresh(u, t);
    dust.position.set(0.78 * sin(0.33 * t), 0.67 * t, -0.24 * t);

    amber.emissiveIntensity = 0.04 + 1.78 * (sin(27.2 * t) > 0.28 && sin(5.3 * t) > 0.11 ? 1 : 0);
    spill.intensity = 95 + 8 * sin(4 * t);
    keys.forEach((k) => {
      let y = 0;
      for (let [v, p] of entry)
        if (k.legend === v) y = max(y, step(p - 0.025, p - 0.002, u) * (1 - step(p + 0.013, p + 0.04, u)));
      k.ob.position.y = 1.94 - 0.48 * y;
    });
    let eye, target, fov;
    if (shot === 'pc') {
      eye = [lerp(56, 20, u), lerp(35, 30, u), lerp(125, 109, u)];
      target = [-1, 18.1, 9];
      fov = 31.15;
    } else if (shot === 'desktop') {
      const q = step(0.025, 0.26, u);
      eye = [lerp(-10, 10.5, q) + 9 * u, lerp(11.7, 28, q) + 1.8 * u, lerp(59.2, 62.6, q) - 5 * u];
      target = [lerp(0, -0.5, q), lerp(5.1, 28.72, q), lerp(33.52, 12.7, q)];
      fov = lerp(25, 26, q);
    } else if (shot === 'web') {
      eye = [lerp(-14, 9.1, u), lerp(27.5, 31.3, u), lerp(57, 54, u)];
      target = [-0.5, 28.74, 13.2];
      fov = 28;
    } else if (shot === 'wrong') {
      eye = [lerp(23, 11.2, u), lerp(25, 30, u), lerp(57, 44, u)];
      target = [-0.35, 28.52, 13.52];
      fov = 24.2;
    } else {
      eye = [lerp(-13.5, -2, u), lerp(31.1, 28.3, u), lerp(44, 37.4, u)];
      target = [-0.23, 28.57, 13.52];
      fov = 29.6;
    }
    camera.position.set(...eye);
    camera.lookAt(...target);
    camera.fov = fov;
    camera.updateProjectionMatrix();
  };
  update(0, 0);
  return { scene, camera, update };
}
