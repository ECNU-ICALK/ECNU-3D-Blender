// Local ENU frame in metres. Distances are arc lengths, including the turns.
import * as T from 'three';
import { height } from './heights.js';
import { makePerson } from './people.js';
import { makeBus } from './bus.js';
import branches from './paths.json';
const { abs, cos, sin, atan2, hypot, min, max, PI } = Math;
const V = (x, y, z = 0) => new T.Vector3(x, y, z);
const mod = (d, L) => ((d % L) + L) % L;
function smooth(p) {
  p = min(1, max(0, p));
  return p * p * (3 - 2 * p);
}
function circuit(points, w, lo, hi, main = false) {
  const nodes = points.map(([x, y]) => V(x, y));
  const ss = [0];
  for (let i = 1; i < nodes.length; i++) ss.push(ss[i - 1] + nodes[i].distanceTo(nodes[i - 1]));
  hi = hi || ss.at(-1) - 2;
  function at(d) {
    d = max(0, min(d, ss.at(-1)));
    let k = 1;
    while (ss[k] < d && k < ss.length - 1) k++;
    return nodes[k - 1].clone().lerp(nodes[k], (d - ss[k - 1]) / (ss[k] - ss[k - 1]));
  }
  function center(d) {
    if (!main) return at(d);
    const p = V();
    for (let j = -12; j <= 12; j++) p.addScaledVector(at(d + j * 0.5), (13 - Math.abs(j)) / 169);
    return p;
  }
  function course(d, side) {
    const n = center(d + 1)
      .sub(center(d - 1))
      .normalize();
    let spread = w;
    if (main) {
      // The stone bollards at the entrance leave two narrow gaps for cycles.
      const gate = 1 - smooth((abs(d - 16) - 2) / 9);
      spread += ((side === 1 ? 2.46 : 2.23) - w) * gate;
      // Maintain a separate walking lane through the bends and tree islands.
      const narrow = w < 1.5 ? 0.83 : 1.96;
      const taper = Math.min(
        smooth((abs(d - 289) - 13) / 9),
        smooth((abs(d - 342) - 9) / 8),
        smooth((abs(d - 570) - 13) / 9),
        smooth((abs(d - 674) - 6) / 6),
      );
      spread = Math.min(spread, narrow + (spread - narrow) * taper);
    }
    return center(d).addScaledVector(V(n.y, -n.x), spread * side);
  }
  const nodes2 = [];
  for (const side of [1, -1]) {
    const end = side === 1 ? hi : lo;
    for (let s = side === 1 ? lo : hi; side * (end - s) > 0.2; s += side * 0.38) nodes2.push(course(s, side));
    const f = at(end + 0.45)
      .sub(at(end - 0.45))
      .normalize()
      .multiplyScalar(side);
    const h = V(f.y, -f.x);
    for (let i = 0; i < 20; i++) {
      let a = (i * PI) / 20;
      nodes2.push(
        at(end)
          .addScaledVector(f, w * sin(a))
          .addScaledVector(h, w * cos(a)),
      );
    }
  }
  // Local smoothing rounds each kerb independently; the table below restores uniform speed.
  let p = nodes2;
  for (let i = 0; i < 9; i++)
    p = p.map((v, k) =>
      v
        .clone()
        .multiplyScalar(0.44)
        .addScaledVector(p[mod(k - 1, p.length)], 0.28)
        .addScaledVector(p[(k + 1) % p.length], 0.28),
    );
  p.push(p[0]);
  const ar = [0];
  for (let i = 1; i < p.length; i++) ar[i] = ar[i - 1] + p[i].distanceTo(p[i - 1]);
  const L = ar.at(-1);
  function position(d) {
    d = mod(d, L);
    let l = 0,
      r = p.length - 1;
    while (r - l > 1) {
      const k = (r + l) >> 1;
      if (ar[k] > d) r = k;
      else l = k;
    }
    const v = p[l].clone().lerp(p[r], (d - ar[l]) / (ar[r] - ar[l]));
    v.z = height(v.x, v.y);
    return v;
  }
  return { L, position };
}
// The curb-side southbound lane of Zhongshan Rd, offset from the map centreline.
function busPosition(d) {
  const y = 121.3 - mod(d + 74, 250) + 74;
  const x = 433.5 - (y - 98.29) * (y > 98.29 ? 0.24541 : 0.28113);
  return V(x, y, 0.082);
}
export function participants(route) {
  const people = [];
  const bus = makeBus();
  people.push({
    ...bus,
    vehicle: true,
    kind: 'bus',
    speed: 6.3,
    place(t) {
      const d = 6.3 * t;
      const p = busPosition(d / 1.034);
      return [p, atan2(-1, p.y > 98 ? 0.24541 : 0.28113), 0, 0, d];
    },
  });
  function add(path, i, cycling, offset, speed, drift = 0) {
    const actor = makePerson(i, cycling);
    const { position, L } = path;
    const kind = cycling ? 'bike' : 'walk';
    people.push({
      ...actor,
      kind,
      speed,
      place(t) {
        const d = t * speed,
          phase = offset + d;
        const p = position(phase);
        const k = cycling ? 0.54 : 0.24,
          a = position(phase - k),
          b = position(phase + k);
        const u = b.clone().sub(a),
          hd = atan2(u.y, u.x);
        let lean = 0;
        if (cycling) lean = 0.12 * Math.tanh(((p.x - a.x) * (b.y - p.y) - (p.y - a.y) * (b.x - p.x)) * 5.5);
        const off = drift + 0.046 * sin(0.65 * phase + i * 7.4);
        p.x += sin(hd) * off;
        p.y -= cos(hd) * off;
        p.z = height(p.x, p.y) + 0.003;
        return [p, hd, -atan2(u.z, hypot(u.x, u.y)), -lean, d + 1.519 * i];
      },
    });
  }
  const ride = circuit(route, 1.08, 6.2, 679, true),
    walk = circuit(route, 2.25, 30.5, 689, true);
  const riders = [
    6, 73, 151, 208, 312, 349, 399, 459, 565, 584, 650, -48, -114, -170, -239, -331, -393, -451, -505, -567,
    -627,
  ];
  riders.forEach((s, i) => add(ride, (i * 5 + 1) % 12, true, s, 3.82));
  const foot = [
    6, 26, 27.7, 85, 137, 162, 211, 257, 317, 318.8, 393, 429, 500, 547, 580, 615, 641, -23, -51, -102, -137,
    -180, -247, -306, -359, -360.7, -431, -456, -516, -566, -628, -652,
  ];
  foot.forEach((s, i) => add(walk, (i * 7 + 2) % 12, false, s, 1.34, [2, 9, 25].includes(i) ? -0.16 : 0));
  branches.forEach((pts, i) => {
    if (i === 15) return;
    const bike = i % 3 !== 1,
      path = circuit(pts, bike ? 1.38 : 1.04, 2.3, 0);
    const cycle = bike
      ? circuit(pts, 0.58, 2.75, Math.hypot(pts.at(-1)[0] - pts[0][0], pts.at(-1)[1] - pts[0][1]) - 2.75)
      : path;
    add(path, (3 * i + 5) % 12, false, path.L * 0.28, 1.26);
    add(cycle, (7 * i + 3) % 12, bike, cycle.L * 0.74, bike ? 3.21 : 1.26);
  });
  // Gongqing field and south field. Match the slightly flattened arcs of the Blender lanes.
  const fields = [
    [-111.429, 161.21, (14.6 * PI) / 180],
    [-151.778, -401.9495, -0.02543745],
  ];
  fields.forEach(([x, y, a], i) => {
    for (let j = 0; j < 4; j++) {
      const u = 0.77 + 1.22 * j,
        points = [];
      for (const side of [1, -1])
        for (let n = 0; n <= 60; n++) {
          const dx = side * (35.75 + u) * cos((n * PI) / 60),
            dy = side * (48.8 + (30.4 + u) * sin((n * PI) / 60));
          points.push(V(x + dx * cos(a) - dy * sin(a), y + dx * sin(a) + dy * cos(a), 0.116));
        }
      points.push(points[0]);
      const curve = new T.CurvePath();
      points.slice(1).forEach((v, k) => curve.add(new T.LineCurve3(points[k], v)));
      const L = curve.getLength(),
        speed = 2.47 + 0.115 * j;
      const runner = makePerson((i * 5 + j * 3 + 1) % 12, false, true);
      people.push({
        ...runner,
        speed,
        kind: 'jog',
        place(t) {
          const d = speed * t,
            h = mod(d + [25, 148, 176, 337][j], L);
          const p = curve.getPoint(h / L),
            f = curve.getPoint(mod(h + 0.6, L) / L).sub(curve.getPoint(mod(h - 0.6, L) / L));
          return [p, atan2(f.y, f.x), 0, 0, d];
        },
      });
    }
  });
  return people;
}
export function setPose(actor, t) {
  const [p, heading, pitch, roll, d] = actor.place(t);
  actor.root.position.copy(p);
  actor.root.rotation.set(roll, pitch, heading, 'ZYX');
  actor.pose(d);
}
export function populate(data, scene, sun, lite) {
  const actors = participants(data.route);
  const group = new T.Group();
  scene.add(group);
  const hemi = new T.HemisphereLight(0xf0f5ff, 0xaba596, 1.75);
  hemi.position.set(0, 0, 1);
  const key = new T.DirectionalLight(0xffefd8, 2.08);
  key.position.copy(sun);
  scene.add(hemi, key);
  for (const a of actors) group.add(a.root);
  return {
    group,
    actors,
    update(t, x, y) {
      for (const a of actors) {
        const [p, h, tilt, bank, d] = a.place(t);
        const dist = (p.x - x) ** 2 + (p.y - y) ** 2;
        a.root.visible = dist < (a.vehicle ? 13900 : lite ? 3600 : 8500);
        if (!a.root.visible) continue;
        a.root.position.copy(p);
        a.root.rotation.set(bank, tilt, h, 'ZYX');
        a.pose(d);
      }
    },
  };
}
