/**
 * A conceptual decimal engine in brass, iron and walnut. The instrument is an
 * original cutaway illustration, not a scale reconstruction of a surviving mill.
 * All materials, dial engravings and gear profiles are generated in memory.
 * SPDX-License-Identifier: MIT
 */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PI = Math.PI,
  TAU = 2 * PI,
  RAD = PI / 180;
const { sin, cos, sqrt } = Math;
const smooth = (x, a = 0, b = 1) => T.MathUtils.smootherstep(x, a, b);
const lerp = T.MathUtils.lerp;
const V = (x, y, z) => new T.Vector3(x, y, z);

function texture(w, h, paint, color = true) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'), w, h);
  const t = new T.CanvasTexture(canvas);
  if (color) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Involute spur teeth with shortened addendum, small flank clearance and root arcs.
// Tooth radii are all multiples of the same module in the transmission.
function gearProfile(n, module, cut, finger) {
  const r = n * module * 0.5;
  const pitch = TAU / n,
    base = r * cos(20 * RAD);
  const root = r - 1.23 * module,
    tip = r + 0.94 * module;
  const involute = (a) => Math.tan(a) - a;
  const half = (R) => pitch * 0.237 + involute(20 * RAD) - involute(Math.acos(Math.min(1, base / R)));
  const s = new T.Shape();
  const path = (R, a, start) => s[start ? 'moveTo' : 'lineTo'](R * cos(a), R * sin(a));
  for (let i = 0; i < n; ++i) {
    const a = pitch * i;
    path(root, a - pitch * 0.36, !i);
    const lower = Math.max(root, base);
    if (root < base) path(root + 0.045 * module, a - half(base));
    for (let k = 0; k <= 3; ++k) {
      const R = lerp(lower, tip, k / 3);
      path(R, a - half(R));
    }
    for (let k = 3; k >= 0; --k) {
      const R = lerp(lower, tip, k / 3);
      path(R, a + half(R));
    }
    if (root < base) path(root + 0.045 * module, a + half(base));
    path(root, a + pitch * 0.36);
  }
  s.closePath();
  if (!cut) return s;
  const steps = TAU / cut,
    inner = r * 0.33,
    outer = r * (n >= 28 ? 0.76 : 0.7);
  for (let i = 0; i < cut; ++i) {
    const a = steps * i,
      b = (i + 1) * steps;
    const h = new T.Path();
    if (finger) {
      h.absarc(r * 0.5 * cos(a), r * 0.5 * sin(a), r * 0.145, 0, TAU, true);
    } else {
      const ia = a + 0.21,
        oa = a + 0.084,
        ib = b - 0.21,
        ob = b - 0.084;
      h.moveTo(inner * cos(ia), inner * sin(ia));
      h.absarc(0, 0, inner, ia, ib, false);
      h.lineTo(outer * cos(ob), outer * sin(ob));
      h.absarc(0, 0, outer, ob, oa, true);
      h.closePath();
    }
    s.holes.push(h);
  }
  return s;
}

export function create(shot, env) {
  if (!['engine', 'gears', 'carry'].includes(shot)) throw Error('Unknown engine shot');
  const detail = shot === 'gears',
    odometer = shot === 'carry';
  const scene = new T.Scene();
  scene.environment = env;
  scene.environmentIntensity = detail ? 0.217 : odometer ? 0.255 : 0.351;
  scene.background = new T.Color(0x061313);
  scene.fog = new T.FogExp2(0x07181c, 0.006);
  const camera = new T.PerspectiveCamera(30, 1920 / 900, 0.08, 85);
  let seed = 270017;
  function rng() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const group = (p, x = 0, y = 0, z = 0) => {
    const g = new T.Group();
    p.add(g);
    g.position.set(x, y, z);
    return g;
  };
  const machine = group(scene);
  const fixed = group(machine);

  const wear = texture(
    512,
    512,
    (c, w, h) => {
      const im = c.createImageData(w, h);
      for (let i = 0; i < im.data.length; i += 4) {
        const grain = 199 + 53 * rng();
        im.data[i] = im.data[i + 1] = im.data[i + 2] = grain;
        im.data[i + 3] = 255;
      }
      c.putImageData(im, 0, 0);
      for (let i = 0; i < 2500; ++i) {
        c.strokeStyle = rng() < 0.5 ? '#18181833' : '#ffffff80';
        c.lineWidth = 0.3 + rng() * 0.6;
        const x = rng() * w,
          y = rng() * h;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 32 * rng(), y + 1.2 * rng());
        c.stroke();
      }
      for (let k = 0; k < 70; ++k) {
        c.strokeStyle = '#34251626';
        c.lineWidth = rng() * 0.42;
        c.beginPath();
        c.arc(w / 2, h / 2, 254 * rng(), rng(), rng() * TAU);
        c.stroke();
      }
    },
    false,
  );
  wear.wrapS = wear.wrapT = T.RepeatWrapping;
  wear.repeat.set(2.7, 2.7);
  const patina = texture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#eee6db';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 570; ++i) {
      const x = rng() * w,
        y = rng() * h,
        r = 0.008 * w + 0.16 * w * rng();
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rng() > 0.56 ? '#7243232c' : '#fffffa17');
      g.addColorStop(1, '#41260a00');
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 57000; ++i) {
      c.strokeStyle = rng() < 0.73 ? '#20130027' : '#faf0d04f';
      c.lineWidth = 0.12 + 0.76 * rng();
      const x = rng() * w,
        y = rng() * h;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 1 + 35 * rng(), y + rng() * 0.9);
      c.stroke();
    }
    for (let i = 0; i < 5400; ++i) {
      c.fillStyle = rng() < 0.78 ? '#3a241942' : '#f3ce916d';
      c.fillRect(w * rng(), h * rng(), 0.5 + 2 * rng(), 0.25 + 1.4 * rng());
    }
    for (let i = 0; i < 700; ++i) {
      c.strokeStyle = '#30150252';
      c.lineWidth = 0.1 + 0.4 * rng();
      const x = rng() * w,
        y = rng() * h;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 18 * rng(), y + 40 * rng());
      c.stroke();
    }
  });
  patina.wrapS = patina.wrapT = T.RepeatWrapping;
  patina.repeat.set(0.75, 0.75);
  const metal = (color, roughness, metalness = 0.88, extra = {}) =>
    new T.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      map: patina,
      roughnessMap: wear,
      ...extra,
    });
  const brass = metal(0xd19a4c, 0.39);
  const gilt = metal(0xf6c972, 0.26);
  const gold = metal(0xefae52, 0.31);
  const copper = metal(0xb15c32, 0.35);
  const bronze = metal(0x825231, 0.44);
  const shadow = metal(0x2f2113, 0.57, 0.59);
  const iron = metal(0x27302e, 0.38, 0.77);
  const enamel = metal(0x0e3835, 0.37, 0.69);
  const steel = metal(0xa7b4b8, 0.28, 0.88);
  const gun = metal(0x55656a, 0.31);
  const black = metal(0x0c0f0e, 0.54, 0.5);
  const woodMap = texture(1024, 512, (c, w, h) => {
    c.fillStyle = '#6d3923';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; ++i) {
      const y = rng() * h;
      c.strokeStyle = rng() < 0.6 ? '#2109044c' : '#e3956050';
      c.lineWidth = 0.23 + 1.4 * rng();
      c.beginPath();
      for (let x = 0; x <= w; x += 10) {
        c.lineTo(x, y + 12 * sin(0.009 * x + 0.012 * y) + 6 * sin(x * 0.026 + 0.031 * y) + rng() * 0.8);
      }
      c.stroke();
    }
  });
  woodMap.wrapS = woodMap.wrapT = T.RepeatWrapping;
  const walnut = new T.MeshStandardMaterial({ map: woodMap, roughness: 0.41, metalness: 0.085 });
  const bearingGold = metal(0xe7bd7b, 0.32);
  const geoCache = new Map();
  function geom(key, make) {
    if (!geoCache.has(key)) geoCache.set(key, make());
    return geoCache.get(key);
  }
  const cube = new T.BoxGeometry(1, 1, 1);
  function mesh(p, geo, m, x = 0, y = 0, z = 0) {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    p.add(o);
    return o;
  }
  function box(p, x, y, z, a, b, c, m, round = 0) {
    if (round)
      return mesh(
        p,
        geom([a, b, c, round].join('/'), () => new RoundedBoxGeometry(a, b, c, 1, round)),
        m,
        x,
        y,
        z,
      );
    const o = mesh(p, cube, m, x, y, z);
    o.scale.set(a, b, c);
    return o;
  }
  function cyl(p, x, y, z, r, h, m, axis = 'y', sides = 32) {
    const o = mesh(
      p,
      geom('c' + sides, () => new T.CylinderGeometry(1, 1, 1, sides)),
      m,
      x,
      y,
      z,
    );
    o.scale.set(r, h, r);
    if (axis === 'z') o.rotation.x = PI / 2;
    if (axis === 'x') o.rotation.z = -PI / 2;
    return o;
  }
  function bead(p, x, y, z, r, t, m, axis = 'z', seg = 48) {
    const o = mesh(
      p,
      geom(['t', r, t, seg].join('/'), () => new T.TorusGeometry(r, t, 5, seg)),
      m,
      x,
      y,
      z,
    );
    if (axis === 'y') o.rotation.x = PI / 2;
    if (axis === 'x') o.rotation.y = PI / 2;
    return o;
  }
  function orb(p, x, y, z, r, m) {
    const o = mesh(
      p,
      geom('orb', () => new T.SphereGeometry(1, 14, 8)),
      m,
      x,
      y,
      z,
    );
    o.scale.setScalar(r);
    return o;
  }
  function screw(p, x, y, z, r, axis = 'z', m = steel) {
    cyl(p, x, y, z, r * 1.12, 0.15 * r, bronze, axis, 16);
    if (axis === 'z') {
      cyl(p, x, y, z + 0.18 * r, r, 0.3 * r, m, 'z', 16);
      box(p, x, y, z + 0.345 * r, 1.73 * r, 0.22 * r, 0.044 * r, black).rotation.z = PI * rng();
    } else {
      cyl(p, x, y + 0.18 * r, z, r, 0.3 * r, m, 'y', 16);
      box(p, x, y + 0.345 * r, z, 1.73 * r, 0.044 * r, 0.22 * r, black).rotation.y = PI * rng();
    }
  }
  const animated = [];
  function makeGear(p, n, mod, height, mat, cut = 6, fillet = 0.006) {
    const r = (n * mod) / 2;
    const g = geom(['gear', n, mod, height, cut, fillet].join('/'), () => {
      const geo = new T.ExtrudeGeometry(gearProfile(n, mod, cut, n < 25), {
        depth: height - fillet * 2,
        steps: 1,
        bevelEnabled: true,
        bevelThickness: fillet,
        bevelSize: fillet,
        bevelSegments: 1,
        curveSegments: n > 25 ? 13 : 6,
      });
      geo.translate(0, 0, -height / 2 + fillet);
      return geo;
    });
    mesh(p, g, mat);
    const top = height * 0.5;
    bead(p, 0, 0, top, r * 0.798, 0.009, gilt);
    cyl(p, 0, 0, 0, 0.28 * r, height + 0.083, mat, 'z');
    cyl(p, 0, 0, top + 0.053, r * 0.22, 0.056, gilt, 'z');
    cyl(p, 0, 0, top + 0.096, r * 0.136, 0.062, gun, 'z', 8);
    cyl(p, 0, 0, top + 0.128, r * 0.102, 0.015, steel, 'z');
    box(p, 0, 0, top + 0.138, r * 0.161, r * 0.023, 0.005, black);
    if (n >= 26) {
      bead(p, 0, 0, top, r * 0.857, 0.008, bronze);
      if (n >= 32) {
        // Etched subdivisions on the rim with a long stroke every fifth tooth.
        const marks = texture(1024, 1024, (ctx, w, h) => {
          ctx.translate(w / 2, h / 2);
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#281908d6';
          ctx.fillStyle = '#311e0aec';
          for (let k = 0; k < n * 4; k++) {
            const fifth = k % 20 === 0,
              tooth = k % 4 === 0;
            ctx.lineWidth = tooth ? 3 : 2;
            ctx.beginPath();
            ctx.moveTo(0, -461);
            ctx.lineTo(0, -461 + (fifth ? 21 : tooth ? 15 : 7));
            ctx.stroke();
            if (fifth) {
              ctx.beginPath();
              ctx.arc(0, -440, 3.5, 0, TAU);
              ctx.fill();
            }
            ctx.rotate(TAU / (n * 4));
          }
        });
        const etching = mesh(
          p,
          new T.PlaneGeometry(2 * r, 2 * r),
          new T.MeshStandardMaterial({
            map: marks,
            transparent: true,
            metalness: 0.08,
            roughness: 0.81,
            depthWrite: false,
          }),
          0,
          0,
          top + 0.001,
        );
        etching.castShadow = false;
      }
      bead(p, 0, 0, top + 0.041, r * 0.243, 0.007, bronze);
      for (let i = 0; i < cut; ++i) {
        const a = (i * TAU) / cut;
        screw(p, 0.814 * r * cos(a), 0.814 * r * sin(a), top + 0.004, 0.027 * r, 'z', bearingGold);
        const strut = box(
          p,
          0.52 * r * cos(a),
          0.52 * r * sin(a),
          top,
          0.49 * r,
          0.049 * r,
          0.026,
          gold,
          0.012,
        );
        strut.rotation.z = a;
      }
    }
  }

  const deckY = 5.36;
  // Meshed gear train. The two pitch circles touch exactly. The sum of
  // tooth phases at the contact point is half a tooth at every frame.
  const gears = group(machine, 0, deckY, 0);
  gears.rotation.x = -PI / 2;
  const module = 0.08;
  function drive(n, angle, parent, mat, x, y) {
    const r = n * module * 0.5;
    if (parent) {
      x = parent.x + cos(angle) * (parent.r + r);
      y = parent.y + sin(angle) * (parent.r + r);
    }
    const phase = parent ? angle + PI - (PI - parent.n * (angle - parent.phase)) / n : 0.232;
    const velocity = parent ? (-parent.velocity * parent.n) / n : 0.49;
    const g = group(gears, x, y, 0);
    const pin = group(gears, x, y, -0.25);
    cyl(pin, 0, 0, -0.02, r * 0.325, 0.14, bronze, 'z');
    cyl(pin, 0, 0, 0.092, r * 0.179, 0.22, steel, 'z');
    makeGear(g, n, module, 0.191, mat, n < 20 ? 4 : n < 34 ? 5 : 6);
    animated.push((t) => {
      g.rotation.z = phase + t * velocity;
    });
    return { x, y, r, n, phase, velocity };
  }
  if (!odometer) {
    const a = drive(40, 0, null, brass, -1.7, 0.14);
    const b = drive(22, 0, a, gold);
    const c = drive(32, 0, b, brass);
    const d = drive(18, PI, a, copper);
    drive(14, -PI / 2, d, gold);
    drive(16, -PI / 2, b, brass);
    drive(13, PI / 2, b, copper);
    drive(16, -1.14, c, gold);
    drive(13, 1.2, c, bronze);
    drive(12, PI / 2, d, brass);
    box(fixed, 0, 4.99, 0, 9.96, 0.2, 4.34, enamel, 0.07);
    box(fixed, 0, 5.097, 0, 9.87, 0.047, 4.25, bronze, 0.017);
    box(fixed, 0, 5.128, 0, 9.74, 0.055, 4.11, iron, 0.012);
    for (let v of [-1, 1]) {
      box(fixed, 0, 5.164, v * 2.016, 9.68, 0.025, 0.03, gilt);
      box(fixed, v * 4.77, 5.164, 0, 0.029, 0.025, 4.045, gilt);
      for (let j = 0; j < 12; ++j)
        screw(fixed, lerp(-4.22, 4.22, j / 11), 5.165, v * 1.921, 0.049, 'y', gold);
    }
    for (let k = -2; k <= 2; k++) {
      const x = k * 1.68;
      box(fixed, x, 5.16, 0, 1.3, 0.016, 3.16, black, 0.007);
      for (let s of [-1, 1]) box(fixed, x + s * 0.66, 5.169, 0, 0.025, 0.011, 3.23, bronze);
    }
  }
  function graduated(light = false) {
    const print = texture(2048, 256, (c, w, h) => {
      c.fillStyle = light ? '#d6ae68' : '#141917';
      c.fillRect(0, 0, w, h);
      for (let j = 0; j < 19000; ++j) {
        c.fillStyle = rng() < 0.5 ? '#12110a0c' : '#fffde819';
        c.fillRect(w * rng(), h * rng(), 1 + 6 * rng(), 1.3);
      }
      const ink = light ? '#211f18' : '#efd9ab';
      c.fillStyle = ink;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = 'bold 140px Georgia,serif';
      for (let j = 0; j < 10; ++j) {
        c.fillText(String(j), (w * (j + 0.5)) / 10, h * 0.51);
        for (let k = 0; k < 5; k++) {
          let x = (w * (j + k / 5)) / 10,
            dy = k === 0 ? 38 : 19;
          c.fillRect(x, 3, 4, dy);
          c.fillRect(x, h - 3 - dy, 4, dy);
        }
      }
      c.fillRect(0, 7, w, 4);
      c.fillRect(0, h - 11, w, 4);
    });
    return new T.MeshStandardMaterial({ map: print, roughness: 0.41, metalness: light ? 0.62 : 0.28 });
  }
  if (!detail && !odometer) {
    box(fixed, 0, 0.073, 0, 11.81, 0.21, 6.4, walnut, 0.08);
    box(fixed, 0, 0.197, 0, 11.56, 0.058, 6.2, gold, 0.021);
    box(fixed, 0, 0.33, 0, 11.33, 0.27, 6.09, walnut, 0.053);
    box(fixed, 0, 0.485, 0, 11.23, 0.073, 5.97, bronze, 0.026);
    box(fixed, 0, 0.539, 0, 11.13, 0.04, 5.84, brass, 0.014);
    box(fixed, 0, 0.603, 0, 10.98, 0.098, 5.72, walnut, 0.027);
    box(fixed, 0, 0.751, 0, 10.1, 0.21, 4.53, enamel, 0.047);
    box(fixed, 0, 0.881, 0, 9.98, 0.08, 4.47, brass, 0.016);
    box(fixed, 0, 0.941, 0, 9.85, 0.09, 4.37, iron, 0.018);
    for (let s of [-1, 1]) {
      for (let x of [-5.23, 5.23]) {
        screw(fixed, x, 0.657, s * 2.61, 0.112, 'y', gold);
      }
      for (let x of [-4.67, 4.67]) {
        const z = s * 1.73;
        cyl(fixed, x, 2.92, z, 0.134, 4.06, iron);
        for (let y of [1.04, 4.802]) {
          const sign = y < 2 ? 1 : -1;
          cyl(fixed, x, y, z, 0.258, 0.136, bronze);
          cyl(fixed, x, y + 0.125 * sign, z, 0.21, 0.12, gold);
          cyl(fixed, x, y + 0.232 * sign, z, 0.184, 0.135, enamel);
          for (let j = 0; j < 3; j++) cyl(fixed, x, y + (0.165 + j * 0.083) * sign, z, 0.192, 0.032, brass);
        }
        for (let j = 0; j < 11; j++) {
          let a = (TAU * j) / 11;
          cyl(fixed, x + 0.132 * cos(a), 2.92, z + 0.132 * sin(a), 0.011, 3.14, brass, 'y', 7);
        }
        cyl(fixed, x, 5.25, z, 0.168, 0.215, gold, 'y', 8);
        cyl(fixed, x, 5.394, z, 0.135, 0.086, iron);
        orb(fixed, x, 5.515, z, 0.118, brass);
      }
    }
    const darkDigits = graduated(),
      lightDigits = graduated(true);
    for (let row = 0; row < 2; row++)
      for (let j = 0; j < 6; j++) {
        const x = 1.43 * (j - 2.5),
          z = row ? -0.82 : 0.82;
        cyl(fixed, x, 2.91, z, 0.117, 4.14, steel);
        cyl(fixed, x, 1.16, z, 0.37, 0.31, bronze);
        cyl(fixed, x, 1.35, z, 0.56, 0.104, gold);
        cyl(fixed, x, 4.745, z, 0.51, 0.277, brass);
        const shaft = group(machine, x, 0, z);
        const phase = rng() * TAU,
          dir = (j + row) % 2 ? 1 : -1;
        for (let i = 0; i < 8; i++) {
          const h = 1.617 + i * 0.393;
          cyl(
            shaft,
            0,
            h,
            0,
            0.579,
            0.266,
            (i + j) % 4 === 1 ? darkDigits : lightDigits,
            'y',
            40,
          ).rotation.y = rng() * TAU;
          cyl(shaft, 0, h - 0.145, 0, 0.625, 0.044, brass, 'y', 40);
          cyl(shaft, 0, h + 0.147, 0, 0.628, 0.054, i % 3 === 1 ? copper : gold, 'y', 40);
          cyl(shaft, 0, h + 0.193, 0, 0.43, 0.048, gun, 'y', 24);
        }
        for (let k = 0; k < 3; k++) {
          const a = (k * TAU) / 3 + phase;
          cyl(
            fixed,
            x + 0.668 * cos(a),
            2.923,
            z + 0.668 * sin(a),
            0.035,
            3.68,
            k === 0 ? gold : gun,
            'y',
            10,
          );
        }
        animated.push((t) => {
          shaft.rotation.y = phase + dir * t * 0.45;
        });
      }
    for (let s of [-1, 1]) {
      for (let y of [1.28, 4.58]) {
        box(fixed, 0, y, s * 1.765, 9.32, 0.115, 0.085, bronze, 0.02);
        box(fixed, 0, y + 0.015, s * 1.813, 9.32, 0.018, 0.016, gold);
        for (let j = 0; j < 7; j++) {
          const x = 1.43 * (j - 3);
          box(fixed, x, y, s * 1.77, 0.182, 0.19, 0.15, brass, 0.028);
          screw(fixed, x, y, s * 1.855, 0.054);
        }
      }
      for (let j = 0; j < 7; j++)
        cyl(fixed, 1.43 * (j - 3), 2.925, s * 1.725, 0.049, 3.69, j % 2 ? gun : gold, 'y', 16);
      for (let y of [1.5, 4.35]) cyl(fixed, s * 4.55, y, 0, 0.065, 3.32, brass, 'z');
    }
    const axle = group(machine, 5.235, 2.7, 0);
    axle.rotation.y = PI / 2;
    cyl(fixed, 0, 2.7, 0, 0.168, 10.91, gun, 'x');
    bead(axle, 0, 0, 0, 1.715, 0.106, brass, 'z', 85);
    bead(axle, 0, 0, 0.085, 1.715, 0.032, gilt, 'z', 85);
    bead(axle, 0, 0, -0.058, 1.69, 0.051, bronze, 'z', 85);
    for (let k = 0; k < 7; k++) {
      let a = (TAU * k) / 7;
      const rod = cyl(axle, 0.967 * cos(a), 0.967 * sin(a), 0, 0.075, 1.444, iron);
      rod.rotation.z = a - PI / 2;
      orb(axle, 1.614 * cos(a), 1.614 * sin(a), 0, 0.094, gold);
    }
    cyl(axle, 0, 0, 0, 0.364, 0.417, bronze, 'z');
    cyl(axle, 0, 0, 0.203, 0.269, 0.13, brass, 'z');
    cyl(axle, 0, 0, 0.292, 0.174, 0.08, gun, 'z', 6);
    cyl(axle, 1.39, 0, 0.227, 0.068, 0.51, steel, 'z');
    cyl(axle, 1.39, 0, 0.553, 0.123, 0.477, walnut, 'z');
    for (let z of [0.317, 0.795]) cyl(axle, 1.39, 0, z, 0.142, 0.052, brass, 'z');
    animated.push((t) => {
      axle.rotation.z = 0.6 + t * 0.49;
    });
    // A pair of vertical eccentric shafts on the near side with sliding forks.
    for (let side of [-1, 1]) {
      const x = side * 3.41,
        z = 2.018;
      const cam = group(machine, x, 2.13, z);
      makeGear(cam, 28, 0.052, 0.095, side > 0 ? brass : copper, 5, 0.006);
      const eccentric = group(machine, x, 2.13, z + 0.139);
      cyl(eccentric, 0, 0, 0, 0.092, 0.109, gilt, 'z');
      screw(eccentric, 0, 0, 0.07, 0.052);
      const rod = box(machine, x, 3.2, z + 0.085, 0.104, 1.73, 0.068, steel, 0.024);
      const fork = group(machine, x, 3.81, z + 0.09);
      box(fork, 0, 0, 0, 0.274, 0.327, 0.15, brass, 0.043);
      screw(fork, 0, 0, 0.08, 0.068);
      cyl(fixed, x, 3.806, z + 0.016, 0.049, 1.542, gun);
      for (let dx of [-0.23, 0.23]) cyl(fixed, x + dx, 3.77, z, 0.029, 1.57, brass, 'y', 12);
      for (let y of [3.054, 4.505]) box(fixed, x, y, z, 0.631, 0.106, 0.184, bronze, 0.028);
      animated.push((t) => {
        const a = side * t * 0.98 + 0.712;
        cam.rotation.z = a;
        const dx = 0.404 * cos(a),
          dy = 0.404 * sin(a),
          dy2 = sqrt(1.73 ** 2 - dx ** 2);
        eccentric.position.x = x + dx;
        eccentric.position.y = 2.13 + dy;
        rod.position.x = x + dx / 2;
        rod.position.y = 2.13 + dy + dy2 / 2;
        rod.rotation.z = Math.asin(dx / 1.73);
        fork.position.y = 2.13 + dy + dy2;
      });
    }
  }

  if (!detail) {
    const cart = group(machine, 0, 2.686, 2.68);
    if (!odometer) {
      for (let s of [-1, 1]) {
        const x = s * 1.939;
        box(fixed, x, 1.762, 2.164, 0.174, 0.112, 1.181, gold, 0.021);
        cyl(fixed, x, 1.368, 2.429, 0.073, 0.719, bronze);
        cyl(fixed, x, 1.073, 2.429, 0.138, 0.137, brass);
        cyl(fixed, x, 1.596, 2.429, 0.11, 0.18, brass);
        box(fixed, x, 0.85, 2.438, 0.417, 0.38, 0.428, enamel, 0.059);
        box(fixed, x, 2.682, 1.83, 0.112, 2.48, 0.086, bronze, 0.018);
      }
    }
    const frame = group(cart);
    const spacing = 1.009,
      zFace = 0.869;
    const wheelRadius = 0.833;
    const digitTex = texture(4096, 512, (c, w, h) => {
      c.fillStyle = '#091313';
      c.fillRect(0, 0, w, h);
      const pitch = w / 10;
      for (let j = 0; j < 10; j++) {
        const offset = j * pitch;
        c.save();
        c.translate(offset + pitch / 2, h / 2);
        c.rotate(-PI / 2);
        c.fillStyle = '#f4d48d';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.shadowColor = 'black';
        c.shadowOffsetX = 0;
        c.shadowOffsetY = 3;
        c.shadowBlur = 4;
        c.font = 'bold 356px Georgia, "Times New Roman", serif';
        c.fillText(j, 0, 12);
        c.fillStyle = '#b28a48';
        c.fillRect(-216, -1, 33, 4);
        c.fillRect(183, -1, 33, 4);
        c.restore();
      }
      for (let i = 0; i < 47000; i++) {
        c.fillStyle = rng() < 0.6 ? '#e6c88808' : '#0000000d';
        c.fillRect(w * rng(), h * rng(), 1 + 10 * rng(), 1.6);
      }
      c.fillStyle = '#c59e59';
      for (let y of [13, h - 16]) c.fillRect(0, y, w, 3);
    });
    const digits = new T.MeshStandardMaterial({ map: digitTex, roughness: 0.404, metalness: 0.23 });
    const drum = new T.CylinderGeometry(wheelRadius, wheelRadius, 0.74, 140, 1, true, -PI / 10);
    drum.rotateZ(-PI / 2);
    cyl(frame, 0, 0, 0, 0.098, 4.849, steel, 'x');
    box(frame, 0, 0, -0.751, 4.535, 1.825, 0.276, iron, 0.059);
    for (let sign of [-1, 1]) {
      box(frame, sign * 2.178, 0, 0.037, 0.247, 1.765, 1.524, enamel, 0.064);
      box(frame, sign * 2.197, 0, 0.797, 0.249, 1.666, 0.053, bronze, 0.012);
      cyl(frame, sign * 2.313, 0, 0, 0.38, 0.097, brass, 'x');
      cyl(frame, sign * 2.391, 0, 0, 0.229, 0.132, gun, 'x', 8);
      for (let y of [-0.497, 0, 0.497]) screw(frame, sign * 2.2, y, 0.84, 0.067);
      box(frame, 0, sign * 0.881, 0.09, 4.61, 0.08, 1.593, brass, 0.037);
      box(frame, 0, sign * 0.677, 0.784, 4.591, 0.315, 0.226, enamel, 0.035);
      box(frame, 0, sign * 0.522, 0.874, 4.612, 0.046, 0.086, brass, 0.019);
      box(frame, 0, sign * 0.824, 0.869, 4.61, 0.053, 0.093, brass, 0.021);
      box(frame, 0, sign * 0.785, 0.901, 4.552, 0.009, 0.01, gold);
      box(frame, 0, sign * 0.561, 0.901, 4.552, 0.009, 0.01, gold);
      for (let j = 0; j <= 4; j++) screw(frame, (j - 2) * spacing, sign * 0.675, 0.904, 0.061, 'z', gilt);
    }
    const drums = [],
      pawls = [];
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * spacing;
      const g = group(cart, x, 0, 0);
      drums.push(g);
      mesh(g, drum, digits);
      cyl(g, 0, 0, 0, wheelRadius - 0.012, 0.732, black, 'x');
      for (let s of [-1, 1]) {
        cyl(g, s * 0.391, 0, 0, 0.838, 0.048, s === 1 ? gold : brass, 'x', 76);
        bead(g, s * 0.381, 0, 0, 0.836, 0.009, gilt, 'x', 80);
        bead(g, s * 0.407, 0, 0, 0.836, 0.009, bronze, 'x', 80);
        box(frame, x + s * 0.365, 0, 0.875, 0.048, 1.023, 0.067, gold, 0.014);
      }
      for (let s of [-1, 1]) {
        box(frame, x, s * 0.401, zFace, 0.74, 0.238, 0.082, bronze, 0.014);
        box(frame, x, s * 0.391, zFace + 0.033, 0.646, 0.166, 0.03, iron, 0.015);
        box(frame, x, s * 0.298, zFace + 0.05, 0.711, 0.029, 0.02, gilt, 0.009);
        for (let dx of [-0.26, 0.26]) screw(frame, x + dx, s * 0.396, zFace + 0.049, 0.031, 'z', brass);
        const notch = mesh(
          frame,
          geom('notch', () => new T.ConeGeometry(0.046, 0.06, 3)),
          gilt,
          x,
          s * 0.341,
          0.935,
        );
        notch.rotation.z = s === 1 ? PI : 0;
      }
      for (let k = 0; k < 10; k++) {
        let a = ((k + 0.5) * TAU) / 10;
        const tooth = box(g, 0.454, -0.781 * sin(a), 0.781 * cos(a), 0.07, 0.086, 0.118, brass, 0.01);
        tooth.rotation.x = a;
      }
      if (i === 3) {
        // Single drive dog on the unit wheel engages its neighbour only once each revolution.
        const dog = box(g, -0.456, 0.199, 0.767, 0.087, 0.13, 0.125, copper, 0.016);
        dog.rotation.x = -0.254;
      }
      const pawl = group(cart, x - 0.507, 0.417, 0.834);
      box(pawl, 0, -0.163, 0.041, 0.063, 0.393, 0.078, brass, 0.02);
      cyl(pawl, 0, -0.345, 0, 0.064, 0.077, copper, 'z', 20);
      screw(frame, x - 0.507, 0.412, 0.94, 0.06, 'z', steel);
      pawls.push(pawl);
      // Individual graduated ticks for place values along the lower guard.
      for (let k = -6; k <= 6; k++)
        box(frame, x + 0.053 * k, -0.692, 0.903, 0.008, k % 3 ? 0.041 : 0.083, 0.006, gilt);
      const nameplate = texture(384, 82, (c, w, h) => {
        c.fillStyle = '#173128';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#eccd88';
        c.font = '51px Georgia,serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(['1 0 0 0', '1 0 0', '1 0', '1'][i], w * 0.5, h * 0.5 + 3);
      });
      const plate = mesh(
        frame,
        new T.PlaneGeometry(0.66, 0.151),
        new T.MeshStandardMaterial({ map: nameplate, roughness: 0.49, metalness: 0.34 }),
        x,
        0.67,
        0.906,
      );
      plate.castShadow = false;
    }
    for (let i = 0; i < 5; i++) box(frame, (i - 2) * spacing, 0, 0.545, 0.157, 1.064, 0.368, black, 0.021);
    const click = (u, t0, t1) => smooth(u, t0, t1) + 0.021 * sin(PI * smooth(u, t1 - 0.05, t1 + 0.048));
    animated.push((t, u) => {
      if (!odometer) u = 0;
      const ones = click(u, 0.361, 0.575),
        tens = click(u, 0.464, 0.649);
      drums[3].rotation.x = (TAU / 10) * (1 - ones);
      drums[2].rotation.x = (-TAU / 10) * tens;
      pawls[3].rotation.z = -0.104 * sin(PI * smooth(u, 0.43, 0.614));
      pawls[2].rotation.z = -0.057 * sin(PI * smooth(u, 0.522, 0.68));
    });
  }
  if (odometer) {
    box(fixed, 0, 2.84, 0.1, 13, 6, 0.2, iron);
    for (let i = -5; i <= 5; i++) {
      const x = 0.731 * i;
      cyl(fixed, x, 2.65, 0.81, 0.225, 5.44, bronze);
      for (let j = 0; j < 10; j++) {
        const y = 0.6 + j * 0.47;
        cyl(fixed, x, y, 0.81, 0.301, 0.312, iron);
        cyl(fixed, x, y + 0.203, 0.81, 0.318, 0.067, brass);
      }
    }
    for (let s of [-1, 1]) {
      cyl(fixed, s * 2.62, 2.64, 1.75, 0.106, 4.16, gold);
      for (let y of [1.77, 3.53]) cyl(fixed, s * 2.62, y, 1.75, 0.179, 0.207, bronze);
      box(fixed, 0, 2.65 + s * 1.097, 2.064, 7.96, 0.132, 0.201, enamel, 0.026);
      box(fixed, 0, 2.65 + s * 1.07, 2.182, 7.96, 0.015, 0.019, gold);
    }
  }
  // Instance repeated screws, collars and shafts without sharing a transform
  // between independently moving elements.
  function batch(p) {
    const sets = new Map();
    for (const o of p.children.slice()) {
      if (o.isGroup) {
        batch(o);
        continue;
      }
      if (!o.isMesh) continue;
      const key = o.geometry.id + '_' + o.material.id;
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push(o);
    }
    for (const objs of sets.values()) {
      if (objs.length < 3) continue;
      const base = objs[0],
        inst = new T.InstancedMesh(base.geometry, base.material, objs.length);
      inst.castShadow = base.castShadow;
      inst.receiveShadow = base.receiveShadow;
      objs.forEach((o, i) => {
        o.updateMatrix();
        inst.setMatrixAt(i, o.matrix);
        p.remove(o);
      });
      p.add(inst);
    }
  }
  batch(machine);

  const ground = new T.MeshStandardMaterial({ color: 0x0b1e1f, roughness: 0.71, metalness: 0.23 });
  // Seamless curved cyclorama behind the display case.
  const path = new T.Shape();
  path.moveTo(0, 0);
  path.lineTo(16, 0);
  path.quadraticCurveTo(26, 0, 26, 12);
  path.lineTo(26, 24);
  const points = path.getPoints(30);
  const positions = [],
    triangles = [];
  for (let i = 0; i < points.length; i++) {
    const { x, y } = points[i];
    positions.push(-40, y - 0.034, 10 - x, 40, y - 0.034, 10 - x);
    const k = i * 2;
    if (i > 0) triangles.push(k - 2, k - 1, k, k - 1, k + 1, k);
  }
  const bg = new T.BufferGeometry();
  bg.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  bg.setIndex(triangles);
  bg.computeVertexNormals();
  const floor = mesh(scene, bg, ground);
  floor.rotation.y = 0.51;
  if (!detail && !odometer) {
    const glow = new T.PointLight(0x33878d, 340, 21, 2);
    glow.position.set(-5, 6, -8);
    scene.add(glow);
  }
  floor.castShadow = false;
  const shade = texture(256, 256, (c, w, h) => {
    const grad = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grad.addColorStop(0, '#000000ec');
    grad.addColorStop(0.67, '#00000083');
    grad.addColorStop(1, '#00000000');
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
  });
  const sh = mesh(
    scene,
    new T.PlaneGeometry(19.34, 11.35),
    new T.MeshBasicMaterial({ transparent: true, map: shade, depthWrite: false }),
    0,
    -0.031,
    0,
  );
  sh.rotation.x = -PI / 2;
  sh.castShadow = sh.receiveShadow = false;
  if (!detail && !odometer) {
    const softbox = new T.PointLight(0xf6d1a3, 41, 14, 2);
    softbox.position.set(6.9, 5.3, 5.32);
    scene.add(softbox);
  }
  scene.add(new T.HemisphereLight(0xffe2b6, 0x514538, 0.165));
  const key = new T.DirectionalLight(0xffddaf, detail ? 2.8 : odometer ? 2.48 : 2.9);
  const origin = odometer ? V(0, 2.7, 2.87) : detail ? V(0, 5.2, 0) : V(0, 2.8, 0);
  const width = odometer ? 3.2 : detail ? 5.24 : 7.45;
  key.position.copy(origin).add(odometer ? V(-8.1, 8.4, 8.4) : V(-9.34, 9.5, 6.61));
  key.target.position.copy(origin);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {
    left: -width,
    right: width,
    top: width,
    bottom: -width,
    near: 1,
    far: 32,
  });
  key.shadow.normalBias = 0.007;
  key.shadow.bias = -0.00007;
  key.shadow.radius = 3;
  scene.add(key, key.target);
  const rim = new T.DirectionalLight(0x74d4e6, detail ? 1.27 : 1.81);
  rim.position.set(6, 5, -8);
  scene.add(rim);
  const lamp = new T.PointLight(0xffb75d, detail ? 9 : odometer ? 27 : 58, 22, 2);
  lamp.position.set(-5, 6.85, 1.5);
  scene.add(lamp);
  const edge = new T.PointLight(0x75d9ed, odometer ? 12 : 48, 18, 2);
  edge.position.set(4, 6, -3);
  scene.add(edge);

  // Gentle optical falloff, strongest in the macro views.
  const edgeFalloff = new T.ShaderMaterial({
    vertexShader: `varying vec2 xy;
      void main(){xy=position.xy;gl_Position=vec4(xy,0.,1.);}`,
    fragmentShader: `varying vec2 xy;
      void main(){vec2 p=xy*vec2(.91,.87);
        gl_FragColor=vec4(.009,.017,.014,.42*smoothstep(.13,1.54,dot(p,p)));}`,
    depthWrite: false,
    transparent: true,
    depthTest: false,
    toneMapped: false,
  });
  const gate = new T.Mesh(new T.PlaneGeometry(2, 2), edgeFalloff);
  gate.frustumCulled = false;
  gate.renderOrder = 999;
  scene.add(gate);
  function update(u, sec = 8 * u) {
    const p = u * 0.62 + 0.38 * smooth(u);
    if (detail) {
      camera.fov = 31;
      camera.position.set(lerp(-3.03, 0.89, p), lerp(7.43, 7.94, p), lerp(2.07, 3.19, p));
      camera.lookAt(lerp(-0.81, 0.12, p), 5.31, lerp(-0.28, 0.01, p));
      lamp.position.set(lerp(-2.8, 1.33, p), 7.13, -1.7);
    } else if (odometer) {
      camera.fov = 25.5;
      camera.position.set(lerp(-0.853, 0.59, p), lerp(3.132, 2.46, p), lerp(9.56, 9.14, p));
      camera.lookAt(0, 2.68, 3.47);
      lamp.position.set(-3.201, 4.044, 6.4);
      edge.position.set(3.54, 3.021, 5.181);
    } else {
      camera.fov = 30.1;
      const a = lerp(0.772, 0.298, p),
        r = lerp(20.68, 18.41, p);
      camera.position.set(r * sin(a), lerp(9.95, 7.54, p), r * cos(a));
      camera.lookAt(0.02, 2.035, 0.005);
    }
    camera.updateProjectionMatrix();
    for (let cb of animated) cb(sec, u);
  }
  update(0, 0);
  return { scene, camera, update };
}
