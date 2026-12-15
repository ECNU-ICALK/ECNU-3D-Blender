// SPDX-License-Identifier: MIT
// Two original macro studies. World units approximate millimetres.
// The board is a demonstration of package evolution, not a working schematic.
// No logos, archival images, texture downloads or external model files.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PI = Math.PI,
  tau = PI * 2,
  { sin, cos } = Math;
const mix = T.MathUtils.lerp;
const easing = T.MathUtils.smootherstep;
const vec = (x, y, z) => new T.Vector3(x, y, z);

function draw(w, h, fn, colour = true) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d');
  fn(c, w, h);
  const t = new T.CanvasTexture(cv);
  if (colour) t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// Use the actual depth buffer for the moving plane of focus. Keep all aperture
// samples linear until the final output transform. No frame-to-frame noise.
function throughLens(world, camera, macro) {
  const scene = new T.Scene();
  const buffer = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    samples: 4,
    depthTexture: new T.DepthTexture(1, 1),
  });
  const U = {
    plate: { value: buffer.texture },
    distances: { value: buffer.depthTexture },
    size: { value: new T.Vector2(1, 1) },
    nf: { value: new T.Vector2(camera.near, camera.far) },
    focus: { value: 32 },
    aperture: { value: macro ? 47 : 27 },
    band: { value: macro ? 1.55 : 3.9 },
  };
  const pass = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: U,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `uniform sampler2D plate,distances;
 uniform vec2 size,nf;
 uniform float focus,aperture,band;
 varying vec2 st;
 float blur(vec2 uv){
   float depth=texture2D(distances,uv).x;
   float z=nf.x*nf.y/(nf.y-depth*(nf.y-nf.x));
   return min(13.,aperture*max(abs(z-focus)-band,0.)/z);
 }
 void main(){
   float radius=blur(st);
   vec3 col=texture2D(plate,st).rgb;
   if(radius>.22){
     vec2 v=vec2(1.,0.);
     mat2 rot=mat2(-.73736888,.67549029,-.67549029,-.73736888);
     float total=1.;
     for(int j=0;j<40;j++){
       float a=radius*sqrt((float(j)+.5)/40.);
       vec2 p=st+v*a*(size.y/900.)/size;
       float weight=1.-smoothstep(.15,1.33,a-blur(p));
       col+=texture2D(plate,p).rgb*weight;
       total+=weight;
       v=rot*v;
     }
     col/=total;
   }
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`,
    }),
  );
  pass.frustumCulled = false;
  scene.add(pass);
  scene.onBeforeRender = (renderer, scene, cam, old) => {
    renderer.getDrawingBufferSize(U.size.value);
    buffer.setSize(U.size.value.x, U.size.value.y);
    renderer.setRenderTarget(buffer);
    renderer.render(world, cam);
    renderer.setRenderTarget(old);
  };
  return {
    scene,
    focus(d, a) {
      U.focus.value = d;
      U.aperture.value = a;
    },
    dispose() {
      pass.material.dispose();
      pass.geometry.dispose();
      buffer.dispose();
    },
  };
}

export function create(shot, env) {
  if (shot !== 'circuit' && shot !== 'processor') throw new Error('Unknown silicon shot');
  const board = shot === 'circuit',
    world = new T.Scene();
  world.environment = env;
  world.environmentIntensity = board ? 0.235 : 0.23;
  world.background = new T.Color(0x071820);
  world.fog = new T.FogExp2(0x041115, board ? 0.0075 : 0.0025);
  const camera = new T.PerspectiveCamera(23, 1920 / 900, 0.9, 165);
  const lens = throughLens(world, camera, board);
  let seed = 3971;
  const rng = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const mat = (color, metalness = 0, roughness = 0.5, extra = {}) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, ...extra });
  const mesh = (parent, geo, material, x = 0, y = 0, z = 0) => {
    const obj = new T.Mesh(geo, material);
    parent.add(obj);
    obj.position.set(x, y, z);
    obj.castShadow = obj.receiveShadow = true;
    return obj;
  };
  const group = (parent, x = 0, y = 0, z = 0) => {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  };
  const box = (p, m, x, y, z, w, h, d, r = 0) =>
    mesh(p, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), m, x, y, z);
  const cyl = (p, m, x, y, z, r, h, n = 48) => mesh(p, new T.CylinderGeometry(r, r, h, n), m, x, y, z);
  const lathe = (p, m, x, y, z, shape, n = 48) =>
    mesh(
      p,
      new T.LatheGeometry(
        shape.map(([a, b]) => new T.Vector2(a, b)),
        n,
      ),
      m,
      x,
      y,
      z,
    );
  const deck = (p, m, x, y, z, w, d) => {
    const f = mesh(p, new T.PlaneGeometry(w, d), m, x, y, z);
    f.rotation.x = -PI / 2;
    f.castShadow = false;
    return f;
  };
  const cable = (p, m, r, points) => {
    const c = new T.CatmullRomCurve3(points.map((v) => vec(...v)));
    return mesh(p, new T.TubeGeometry(c, 20, r, 12), m);
  };
  const scuff = draw(
    512,
    512,
    (c, w, h) => {
      const data = c.createImageData(w, h);
      for (let i = 0; i < data.data.length; i += 4) {
        const v = 160 + 95 * rng();
        data.data.set([v, v, v, 255], i);
      }
      c.putImageData(data, 0, 0);
      for (let j = 0; j < 6200; j++) {
        const x = rng() * w,
          y = rng() * h;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 51 * rng(), y + 1.1 * rng() - 0.5);
        c.strokeStyle = rng() < 0.7 ? '#2b261325' : '#ffffff93';
        c.lineWidth = 0.16 + 0.66 * rng();
        c.stroke();
      }
    },
    false,
  );
  const finish = { roughnessMap: scuff, bumpMap: scuff, bumpScale: 0.017 };
  const gold = mat(0xffac42, 0.966, 0.29, finish);
  const goldBright = mat(0xffc460, 0.963, 0.278, finish);
  const bronze = mat(0x8e531c, 0.83, 0.37, finish);
  const nickel = mat(0x9da6af, 0.92, 0.342, finish);
  const solder = mat(0x9da1a3, 0.85, 0.42, finish);
  const black = mat(0x141b1e, 0.115, 0.621, finish);
  const dim = mat(0x343e42, 0.34, 0.4, finish);
  const ceramic = mat(0xe1dacc, 0.089, 0.65, { ...finish, bumpScale: 0.047 });
  const glue = mat(0xbeb4a2, 0.07, 0.61, finish);

  const occlusion = draw(256, 256, (c, w, h) => {
    const f = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    f.addColorStop(0, '#050301ff');
    f.addColorStop(0.4, '#020201bc');
    f.addColorStop(0.78, '#00020138');
    f.addColorStop(1, '#00000000');
    c.fillStyle = f;
    c.fillRect(0, 0, w, h);
  });
  const shadow = (p, x, z, w, d, alpha = 0.8, y = 0.009) => {
    const m = new T.MeshBasicMaterial({
      map: occlusion,
      transparent: true,
      opacity: alpha,
      depthWrite: false,
    });
    deck(p, m, x, y, z, w, d).receiveShadow = false;
  };

  // A stamped lead. The flat shoulder bends through 90 degrees and narrows
  // before reaching the plated hole. Smooth normals along the bend.
  function leadGeometry(wide, thin, h, shoulder) {
    const profile = [
      [0, 0, wide],
      [0.17, 0, wide],
    ];
    for (let j = 1; j <= 9; j++) {
      const t = (j * PI) / 18;
      profile.push([0.17 + 0.27 * sin(t), 0.27 * (1 - cos(t)), wide]);
    }
    profile.push(
      [0.44, shoulder, wide],
      [0.44, shoulder + 0.18, thin],
      [0.44, h - 0.13, thin],
      [0.44, h, thin * 0.71],
    );
    const pos = [],
      idx = [],
      thick = 0.093;
    profile.forEach(([d, y, w], i) => {
      const angle = i === 0 ? 0 : i <= 10 ? (Math.max(0, i - 1) * PI) / 18 : PI / 2;
      for (const [side, face] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        pos.push((side * w) / 2, -y + thick * face * cos(angle), d + thick * face * sin(angle));
      }
      if (i)
        for (let k = 0; k < 4; k++) {
          const a = 4 * i + k,
            b = 4 * i + ((k + 1) % 4);
          idx.push(a - 4, a, b, b, b - 4, a - 4);
        }
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
  function legs(p, rows, h, isGold) {
    const g = leadGeometry(isGold ? 1.33 : 1.19, 0.458, h, isGold ? 1.67 : 1.31);
    const m = (isGold ? goldBright : nickel).clone();
    m.side = T.DoubleSide;
    for (let row of [-1, 1])
      for (let j = 0; j < rows; j++) {
        const x = (j - (rows - 1) / 2) * 2.54;
        const finger = mesh(p, g, m, x, h, row * 3.37);
        if (row < 0) finger.rotation.y = PI;
        if (isGold) {
          box(p, gold, x, h + 0.17, row * 3.398, 1.74, 1.48, 0.22, 0.069);
          box(p, goldBright, x, h + 0.018, row * 3.536, 1.35, 0.31, 0.129, 0.043);
          shadow(p, x, row * 3.81, 1.51, 0.91, 0.98);
        } else joint(p, x, row * 3.81);
      }
  }
  // Ceramic stack with a keyed pin-one notch. The metal cap and the grey
  // fan-out lines refer to the early white, side-brazed C4004 package.
  function wafer(p, m, y, h, w, d, notch = 0, bevel = 0.04) {
    const s = new T.Shape(),
      a = w / 2,
      b = d / 2,
      r = 0.29;
    s.moveTo(-a + r, -b);
    s.lineTo(a - r, -b);
    s.quadraticCurveTo(a, -b, a, -b + r);
    s.lineTo(a, b - r);
    s.quadraticCurveTo(a, b, a - r, b);
    s.lineTo(-a + r, b);
    s.quadraticCurveTo(-a, b, -a, b - r);
    if (notch) {
      s.lineTo(-a, notch);
      s.absarc(-a, 0, notch, PI / 2, -PI / 2, true);
    }
    s.lineTo(-a, -b + r);
    s.quadraticCurveTo(-a, -b, -a + r, -b);
    const g = new T.ExtrudeGeometry(s, {
      depth: h,
      curveSegments: 18,
      bevelSegments: 3,
      bevelSize: bevel,
      bevelThickness: bevel,
    });
    g.rotateX(-PI / 2);
    mesh(p, g, m, 0, y, 0);
  }
  function mark(p, label, x, y, z, w, d, colour, face = 'bold 192px monospace') {
    const map = draw(1024, 256, (c, W, H) => {
      c.font = face;
      c.fillStyle = colour;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(label, W / 2, H * 0.544, W * 0.958);
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = 'rgba(0,0,0,.33)';
      for (let i = 0; i < 14000; i++) c.fillRect(rng() * W, rng() * H, 1 + 2 * rng(), 1 + rng());
    });
    deck(
      p,
      new T.MeshBasicMaterial({ map, color: 0xffffff, transparent: true, depthWrite: false }),
      x,
      y,
      z,
      w,
      d,
    );
  }
  function processor() {
    const p = group(world);
    wafer(p, ceramic, 3.087, 0.798, 20.31, 6.76, 0.857, 0.071);
    wafer(p, glue, 3.952, 0.052, 20.301, 6.744, 0.864, 0.008);
    wafer(p, ceramic, 4.083, 1.135, 20.27, 6.76, 0.84, 0.076);
    legs(p, 8, 4.02, true);
    const routes = draw(2048, 684, (c, w, h) => {
      c.scale(w / 20.16, h / 6.68);
      c.translate(10.08, 3.34);
      c.lineJoin = 'round';
      c.lineCap = 'butt';
      c.strokeStyle = '#4643439e';
      c.lineWidth = 0.335;
      for (const sign of [-1, 1])
        for (let i = 0; i < 8; i++) {
          const x = (i - 3.5) * 2.54;
          c.beginPath();
          c.moveTo(x, sign * 3.333);
          const k = Math.abs(i - 3.5);
          const edge = (3.54 - k) * 0.558 + 0.218;
          c.lineTo(x, sign * (edge + 0.284));
          c.lineTo(x - Math.sign(x) * 0.38, sign * edge);
          c.lineTo(x * 0.263, sign * edge);
          c.stroke();
        }
    });
    deck(
      p,
      mat(0xffffff, 0.1, 0.51, { map: routes, transparent: true, depthWrite: false }),
      0,
      5.296,
      0,
      20.16,
      6.68,
    );
    cyl(p, goldBright, -8.027, 5.315, 2.337, 0.454, 0.061, 72);
    cyl(p, bronze, -8.027, 5.336, 2.337, 0.399, 0.035, 72);
    cyl(p, gold, -8.027, 5.362, 2.337, 0.371, 0.026, 72);
    box(p, gold, -1.27, 5.313, -2.886, 0.524, 0.078, 0.959, 0.026);
    wafer(p, bronze, 5.329, 0.021, 7.993, 5.156, 0, 0.048);
    wafer(p, goldBright, 5.391, 0.066, 7.875, 5.048, 0, 0.059);
    wafer(p, gold, 5.535, 0.244, 7.523, 4.684, 0, 0.119);
    const capTexture = draw(1024, 640, (c, w, h) => {
      c.fillStyle = '#ffe9bf';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 7400; i++) {
        c.fillStyle = rng() < 0.5 ? '#a4742833' : '#f7eddb69';
        c.fillRect(rng() * w, rng() * h, 2 + rng() * 110, 0.9 * rng());
      }
      for (let i = 0; i < 34; i++) {
        const x = rng() * w,
          y = rng() * h;
        c.strokeStyle = '#74501a3b';
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 33 + 146 * rng(), y + 63 * rng());
        c.lineWidth = 0.76 * rng();
        c.stroke();
      }
    });
    const face = mat(0xffac43, 0.895, 0.48, { ...finish, map: capTexture, bumpScale: 0.014 });
    deck(p, face, 0, 5.901, 0, 7.321, 4.525);
    mark(p, 'C4004', 0, 5.912, 0, 7.94, 2.034, '#271a12', 'bold 217px "Courier New", monospace');
    const leather = scuff.clone();
    leather.repeat.set(28, 28);
    leather.needsUpdate = true;
    const stage = mat(0x0c171d, 0.24, 0.594, { bumpMap: leather, bumpScale: 0.074 });
    deck(p, stage, 0, 0, 0, 240, 240);
    shadow(p, 0, 0, 35, 15, 0.83);
    shadow(p, 0, 0, 25, 9.5, 0.96);
    // Sparse dust in the falloff of the light.
    const dots = [];
    for (let i = 0; i < 504; i++) dots.push((rng() - 0.5) * 60, 0.013, (rng() - 0.5) * 46);
    const d = new T.BufferGeometry();
    d.setAttribute('position', new T.Float32BufferAttribute(dots, 3));
    p.add(
      new T.Points(
        d,
        new T.PointsMaterial({
          color: 0xe3d8b2,
          transparent: true,
          opacity: 0.102,
          size: 0.026,
          depthWrite: false,
        }),
      ),
    );
  }
  // Placements and drawing share a coordinate system: every solder joint
  // lands on the corresponding printed pad, including all three can leads.
  const IC = [9.48, 31.94, -31.83].flatMap((x) => [-27, -14, -1, 12, 25].map((z) => [x, z]));
  const cans = [-6.64, -16.82].flatMap((x) => [-20, -10, 0, 15, 25].map((z) => [x, z]));
  const R = [-11.79, -1.64, 20.7].flatMap((x) => [-24, -12, 0, 12, 24].map((z) => [x, z]));
  const pins = [
    [-1.27, 0.04],
    [0, 1.27],
    [1.27, 0.04],
  ];
  function boardFace() {
    return draw(3456, 2496, (c, w, h) => {
      c.fillStyle = '#0c4034';
      c.fillRect(0, 0, w, h);
      c.translate(w / 2, h / 2);
      c.scale(36, 36);
      c.lineJoin = 'round';
      c.lineCap = 'round';
      const dot = (x, z, r, col) => {
        c.beginPath();
        c.arc(x, z, r, 0, tau);
        c.fillStyle = col;
        c.fill();
      };
      const route = (points, width = 0.32) => {
        c.beginPath();
        for (const [x, z] of points) c.lineTo(x, z);
        c.strokeStyle = '#0b2618';
        c.lineWidth = width + 0.125;
        c.stroke();
        c.strokeStyle = '#55754a';
        c.lineWidth = width;
        c.stroke();
        c.strokeStyle = '#8e9d5f95';
        c.lineWidth = width * 0.44;
        c.stroke();
      };
      const pad = (x, z, r = 0.726) => {
        dot(x, z, r + 0.108, '#172e22');
        dot(x, z, r, '#c69a48');
        dot(x, z, r * 0.84, '#a07131');
        dot(x, z, r * 0.54, '#18201a');
      };
      const silk = (label, x, z, sz = 0.81) => {
        c.fillStyle = '#e1d8b8';
        c.font = 'bold ' + sz + 'px monospace';
        c.textAlign = 'center';
        c.fillText(label, x, z);
      };
      const outline = (x, z, w, d, r = 0.12) => {
        c.strokeStyle = '#d6d1ae';
        c.lineWidth = 0.093;
        c.beginPath();
        c.roundRect(x - w / 2, z - d / 2, w, d, r);
        c.stroke();
      };
      let ident = 1;
      for (let [x, z] of IC) {
        for (let sign of [-1, 1]) {
          for (let j = 0; j < 7; j++) {
            const a = x + (j - 3) * 2.54;
            const b = z + sign * 3.81;
            route([
              [a, b],
              [a, b + sign * (0.78 + 0.11 * (j % 2))],
              [a + 0.74, b + sign * 1.52],
              [a + 0.74, z + sign * 6.06],
              [a, b + sign * 2.99],
              [a, z + sign * 9.19],
            ]);
            if (sign > 0) pad(a + 0.74, z + sign * 6.06, 0.334);
            if (j % 2 === 0)
              route([
                [a, b],
                [a, b - sign * 2],
                [a - 0.69, b - sign * 2.69],
                [a - 0.69, z],
              ]);
            pad(a, b);
          }
        }
        outline(x, z, 18.48, 9.28);
        silk('U' + ident++, x - 8.199, z + 5.565);
        dot(x - 8.62, z + 3.816, 0.228, '#ded9bd');
      }
      for (let [x, z] of cans) {
        const base = z - 4.35;
        for (let i = 0; i < 3; i++) {
          const [dx, dz] = pins[i],
            a = x + dx,
            b = z + dz;
          route([
            [a, b],
            [a, base + 2 + i * 0.578],
            [a - 0.7, base + 1.3 + i * 0.578],
            [x - 4.08, base + 1.3 + i * 0.578],
          ]);
          pad(a, b, 0.529);
        }
        for (let k = 0; k < 3; k++) {
          const b = z + 2.196 + k * 0.7;
          route(
            [
              [x - 1.27 + k * 1.27, z + (k === 1 ? 1.27 : 0)],
              [x - 1.27 + k * 1.27, b - 1.118],
              [x + k * 1.27, b + 0.152],
              [x + 3.1, b + 0.152],
              [x + 3.75, b + 0.802],
              [x + 3.75, b + 4.7],
            ],
            0.251,
          );
          pad(x + 3.75, b + 0.802, 0.268);
        }
        c.strokeStyle = '#e9dbb8';
        c.lineWidth = 0.113;
        c.beginPath();
        c.arc(x, z, 2.991, 1.27, tau + 0.427);
        c.stroke();
        silk('Q' + (x < -10 ? 2 : 1) + (3 + Math.floor(z / 10)), x + 2.034, z + 2.472, 0.97);
        silk('E', x - 1.26, z + 1.28, 0.7);
        silk('B', x, z + 2.3, 0.7);
        silk('C', x + 1.26, z + 1.28, 0.7);
      }
      let id = 10;
      for (const [x, z] of R) {
        for (const s of [-1, 1]) {
          route(
            [
              [x, z + 4.92 * s],
              [x + 1, z + 4.92 * s],
              [x + 2, z + 5.92 * s],
              [x + 3.46, z + 5.92 * s],
            ],
            0.228,
          );
          pad(x, z + 4.92 * s);
        }
        outline(x, z, 2.472, 7.74);
        silk('R' + id++, x + 1.123, z + 6.09);
      }
      for (let i = 0; i < 19000; i++) {
        c.fillStyle = rng() < 0.5 ? '#ebda9828' : '#16221130';
        c.fillRect(96 * rng() - 48, 69 * rng() - 34.5, rng() * 0.4, 0.024);
      }
    });
  }
  const solderShape = [
    [0.556, 0.01],
    [0.591, 0.074],
    [0.576, 0.142],
    [0.479, 0.19],
    [0.31, 0.25],
    [0.235, 0.37],
    [0.226, 0.443],
    [0.197, 0.44],
  ];
  function joint(p, x, z) {
    lathe(p, solder, x, 0, z, solderShape, 24);
  }
  function ic(x, z) {
    const g = group(world, x, 0, z);
    shadow(g, 0, 0, 26, 11, 0.88);
    shadow(g, 0, 0, 19, 9, 0.86);
    legs(g, 7, 2.26, false);
    box(g, black, 0, 1.627, 0, 18.008, 1.218, 6.547, 0.339);
    box(g, dim, 0, 2.242, 0, 18.116, 0.182, 6.817, 0.064);
    wafer(g, black, 2.517, 0.899, 17.89, 6.23, 0.957, 0.223);
    cyl(g, dim, -7.178, 3.647, 1.721, 0.488, 0.031, 40);
    cyl(g, black, -7.178, 3.668, 1.721, 0.413, 0.013);
    mark(g, '7400', 0, 3.651, -0.083, 12.04, 3.345, '#dbd3b6', 'bold 224px "Courier New", monospace');
  }
  const shellMap = draw(1536, 384, (c, w, h) => {
    c.fillStyle = '#eee9df';
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.fillStyle = '#34291d';
    c.font = 'bold 125px monospace';
    c.fillText('NPN', w / 2, h * 0.548);
    c.font = '81px monospace';
    c.fillText('2N2222', w / 2, h * 0.82);
    for (let i = 0; i < 7600; i++) {
      c.fillStyle = rng() < 0.5 ? '#38312b16' : '#fffffc67';
      c.fillRect(rng() * w, rng() * h, rng() * 50, rng());
    }
  });
  const shell = mat(0xc5ccd1, 0.918, 0.359, { ...finish, map: shellMap });
  function transistor(x, z) {
    const g = group(world, x, 0, z);
    shadow(g, 0, 0, 8.4, 8.4, 0.86);
    const neck = 3.147 + rng() * 0.31;
    for (const [dx, dz] of pins) {
      joint(g, dx, dz);
      cyl(g, goldBright, dx, neck * 0.5, dz, 0.217, neck, 32);
      cyl(g, black, dx, neck - 0.078, dz, 0.42, 0.17);
    }
    lathe(
      g,
      nickel,
      0,
      neck,
      0,
      [
        [0, 0],
        [2.587, 0],
        [2.739, 0.046],
        [2.776, 0.14],
        [2.776, 0.263],
        [2.693, 0.34],
        [2.39, 0.371],
        [2.347, 0.57],
      ],
      80,
    );
    cyl(g, bronze, 0, neck + 0.292, 0, 2.771, 0.045, 80);
    const tab = group(g);
    tab.rotation.y = -PI * 0.25;
    box(tab, nickel, 0, neck + 0.169, 2.817, 0.859, 0.272, 0.867, 0.069);
    const s = mesh(g, new T.CylinderGeometry(2.316, 2.316, 3.722, 112, 1, true), shell, 0, neck + 2.343, 0);
    s.rotation.y = PI - 0.106 + (rng() - 0.5) * 0.268;
    lathe(
      g,
      nickel,
      0,
      neck,
      0,
      [
        [2.316, 4.18],
        [2.316, 4.214],
        [2.301, 4.313],
        [2.256, 4.408],
        [2.147, 4.494],
        [1.996, 4.531],
        [0, 4.531],
      ],
      96,
    );
    for (const r of [2.033, 1.951, 1.911]) {
      const ridge = mesh(g, new T.TorusGeometry(r, 0.011, 6, 72), nickel, 0, neck + 4.53, 0);
      ridge.rotation.x = PI / 2;
    }
  }
  const body = mat(0xac7144, 0.093, 0.447, finish);
  const bands = [mat(0x833822), black, mat(0x992014), gold];
  function resistor(x, z) {
    const g = group(world, x, 0, z);
    shadow(g, 0, 0, 4.8, 12, 0.62);
    for (const side of [-1, 1]) {
      joint(g, 0, side * 4.92);
      cable(g, nickel, 0.196, [
        [0, 1.69, side * 2.819],
        [0, 1.69, side * 4.074],
        [0, 1.62, side * 4.62],
        [0, 1.33, side * 4.88],
        [0, 0.799, side * 4.92],
        [0, 0.163, side * 4.92],
      ]);
    }
    const shape = [
      [0.002, -3.26],
      [0.8, -3.257],
      [1.044, -3.05],
      [1.081, -2.823],
      [1.064, -2.42],
      [0.953, -2.107],
      [0.937, -1.88],
      [0.937, 1.88],
      [0.953, 2.107],
      [1.064, 2.42],
      [1.081, 2.823],
      [1.044, 3.05],
      [0.8, 3.257],
      [0.002, 3.26],
    ];
    lathe(g, body, 0, 1.69, 0, shape, 32).rotation.x = PI / 2;
    for (let j = 0; j < 4; j++)
      cyl(g, bands[j], 0, 1.69, [-1.686, -0.799, 0.107, 1.617][j], 0.95, 0.438, 36).rotation.x = PI / 2;
  }
  if (board) {
    const map = boardFace();
    deck(world, mat(0xffffff, 0.211, 0.487, { map, bumpMap: map, bumpScale: 0.061 }), 0, 0, 0, 96, 69.333);
    for (const pos of IC) ic(...pos);
    for (const pos of cans) transistor(...pos);
    for (const pos of R) resistor(...pos);
  } else processor();
  const key = new T.DirectionalLight(0xffca91, board ? 1.813 : 1.514);
  key.position.set(-17, 32, 16);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const span = board ? 24 : 14;
  Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 88 });
  key.shadow.bias = -0.00013;
  key.shadow.normalBias = 0.021;
  key.shadow.radius = 3.4;
  const strip = new T.PointLight(0xffbd71, board ? 297 : 218, 50, 2);
  const blue = new T.PointLight(0x56c8f8, board ? 522 : 356, 52, 2);
  const back = new T.DirectionalLight(0x8ccae6, board ? 1.31 : 0.75);
  back.position.set(7, 14, -21);
  const bounce = new T.PointLight(0xffe1ad, board ? 56 : 44, 27, 2);
  world.add(bounce, key, strip, back, blue, new T.HemisphereLight(0xffdfae, 0x2e4a58, 0.08));

  function update(u) {
    const t = 0.49 * u + 0.51 * easing(u, 0, 1),
      p = 0.18 * u + 0.82 * easing(u, 0.086, 0.876);
    const aim = board
      ? vec(mix(-7.67, 9.11, p), mix(4.031, 2.303, p), mix(0.39, -1.17, t))
      : vec(mix(-1.116, -0.42, t), mix(2.626, 2.782, t), 0);
    const angle = board ? mix(-0.356, 0.265, t) : mix(-0.532, 0.208, t);
    const tilt = board ? mix(0.396, 0.991, p) : mix(0.537, 1.127, t);
    const radius = board ? mix(29.7, 47.69, p) : mix(44.66, 37.57, t);
    camera.position
      .copy(aim)
      .add(vec(radius * sin(angle) * cos(tilt), radius * sin(tilt), radius * cos(angle) * cos(tilt)));
    camera.lookAt(aim);
    bounce.position.set(board ? aim.x - 4.6 : mix(-15, 12, t), board ? 6.6 : 2.3, board ? 10 : 10.7);
    strip.position.set(board ? aim.x - 6 : mix(-16, 12, t), board ? 14 : 14, board ? 7 : 5);
    blue.position.set(board ? aim.x + 8 : 13, board ? 12 : 16, -11);
    const focalPoint = board
      ? vec(aim.x + mix(0.61, 0, p), mix(5.7, 3.591, p), mix(2.22, -1, p))
      : vec(0, 4.499, 0.547);
    const dir = vec(0, 0, -1).applyQuaternion(camera.quaternion);
    lens.focus(focalPoint.sub(camera.position).dot(dir), board ? mix(48, 46, p) : 39);
  }
  update(0);
  return { scene: lens.scene, camera, update, dispose: lens.dispose };
}
