import * as T from 'three';

// Ground dressing in the unchanged Blender metre grid. The intervals below
// follow sampled curb, asphalt, grass and paving faces, excluding side streets,
// both bridge decks and all zebra crossings. The fallen leaves are simulated.
export function groundDetails(streetMaterial) {
  const group = new T.Group();
  group.name = '华夏路 · 路面与草坪近景';
  let seed = 37619;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const range = (a, b) => a + (b - a) * random();
  const sample = (a) => a[Math.floor(random() * a.length)];
  const color = (hex, t = 1) => new T.Color(hex).multiplyScalar(t);
  const tau = 2 * Math.PI;
  const geometry = () => ({ p: [], k: [], tri: [] });
  const add = (g, v, c) => {
    g.p.push(...v);
    g.k.push(c.r, c.g, c.b);
    return g.p.length / 3 - 1;
  };
  function quad(g, a, b, c, d, s, t = s) {
    const i = add(g, a, s);
    add(g, b, s);
    add(g, c, t);
    add(g, d, t);
    g.tri.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  function bake(g, name, road=false) {
    if (!g.p.length) return;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(g.p, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(g.k, 3));
    geo.setIndex(g.tri);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    if(road&&streetMaterial){
      const a=[],col=new T.Color();
      for(let i=0;i<g.k.length;i+=3){
        col.fromArray(g.k,i).convertLinearToSRGB();
        a.push(Math.round(col.r*255),Math.round(col.g*255),Math.round(col.b*255),col.r>.60?10:1)
      }
      geo.setAttribute('paint',new T.Uint8BufferAttribute(a,4,true))
    }
    const mesh = new T.Mesh(
      geo,
      road&&streetMaterial?streetMaterial:new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.93,
        side: T.DoubleSide,
      }),
    );
    mesh.name = name;
    group.add(mesh);
  }
  const point = (s, t, z) => [
    398.47 - 0.960111341 * s - 0.279617977 * t,
    90.55 - 0.279617977 * s + 0.960111341 * t,
    z,
  ];
  // The outline is one side of a plane-tree leaf, from petiole to tip.
  // Five lobes, marginal teeth and a shallow midrib valley break up the silhouette.
  const half = [
    [0.12, 0.18],
    [0.1, 0.35],
    [0.19, 0.32],
    [0.24, 0.437],
    [0.29, 0.378],
    [0.29, 0.216],
    [0.51, 0.377],
    [0.536, 0.468],
    [0.562, 0.417],
    [0.692, 0.492],
    [0.685, 0.401],
    [0.753, 0.419],
    [0.694, 0.32],
    [0.704, 0.278],
    [0.586, 0.154],
    [0.76, 0.171],
    [0.746, 0.128],
    [0.842, 0.132],
    [0.826, 0.098],
  ];
  const shades = [
    0xb08b45, 0x977039, 0x9c844d, 0xa98042, 0xb79552, 0x977647, 0xaba055, 0x7f8139, 0x98804f, 0x9e753d,
    0x6d773d, 0x879344,
  ];
  function leaf(g, s, t, z) {
    const L = range(0.084, 0.178),
      w = range(0.82, 1.17),
      a = random() * tau;
    const c = Math.cos(a),
      d = Math.sin(a),
      curl = range(0.024, 0.103);
    const tint = sample(shades),
      light = range(0.868, 1.264);
    const skew = range(-0.095, 0.095),
      twist = range(-0.064, 0.064);
    // None of the tips are flat. The petiole and vein ribbons follow the same curvature.
    const local = (u, v, lift = 0) => {
      const x = (u - 0.46) * L,
        y = (v * w + skew * (u - 0.4)) * L;
      const up = curl * ((u - 0.42) ** 2 * 1.6 + 2.21 * v * v) + Math.abs(v) * 0.046 + twist * v * u;
      return point(s + c * x - d * y, t + d * x + c * y, z + 0.0013 + L * up + lift);
    };
    const center = add(g, local(0.398, 0), color(tint, light * 0.58));
    const outline = [[0, 0], ...half.map(([x, y]) => [x, -y]), [1, 0], ...half.slice().reverse()];
    for (let j = 0; j < outline.length; j++) {
      let [x, y] = outline[j];
      if (y) {
        x += range(-0.018, 0.018);
        y *= range(0.933, 1.076);
      }
      const id = add(g, local(x, y), color(tint, light * range(0.68, 1.26)));
      g.tri.push(center, id, j === outline.length - 1 ? center + 1 : id + 1);
    }
    const stem = color(0x654d30, light);
    quad(g, local(-0.34, -0.008), local(0, -0.008), local(0, 0.008), local(-0.34, 0.008), stem);
    const rib = color(0xc8a162, light * 0.86);
    // Fan triangulation uses straight segments, so interpolate veins on the
    // actual faces and taper them toward each tip.
    const root = new T.Vector3(...local(0.398, 0));
    for (const k of [4, 10, 20, 30, 36]) {
      const tip = new T.Vector3().fromArray(g.p, (center + 1 + k) * 3);
      const dir = tip.clone().sub(root);
      const side = new T.Vector3(-dir.y, dir.x, 0).normalize().multiplyScalar(L * 0.0065);
      const A = root.clone();
      A.z += 0.00065;
      const B = tip.lerp(root, 0.152);
      B.z += 0.00065;
      const j = add(g, A.clone().add(side).toArray(), rib);
      add(g, A.sub(side).toArray(), rib);
      add(g, B.toArray(), rib);
      g.tri.push(j, j + 1, j + 2);
    }
  }
  // Placement is clumped along the low side of the curb, with gaps of a few
  // metres between clusters and a much smaller number blown into the road.
  for (const [lo, hi] of [
    [28.8, 67.2],
    [68.1, 108.8],
    [120, 166.3],
    [208, 224],
    [235.25, 239.5],
  ]) {
    const g = geometry();
    for (const side of [-1, 1]) {
      for (let i = lo + 0.62; i < hi - 0.56; i += range(1.03, 3.47)) {
        const count = 1 + Math.floor(5 * random() ** 1.52);
        for (let j = 0; j < count; j++) {
          const s = i + range(-0.46, 0.46);
          const t = side * (3.698 - 0.735 * random() ** 2.38);
          leaf(g, s, t, 0.055);
        }
      }
      for (let i = lo + 0.2; i < hi; i += range(1.41, 4.78)) leaf(g, i, side * range(4.32, 5.14), 0.032);
      for (let i = lo + 0.4; i < hi; i += range(6.136, 15.7)) leaf(g, i, side * range(1.046, 2.86), 0.055);
    }
    bake(g, '悬铃木 · 零落卷叶 · ' + Math.round(lo) + ' m');
  }

  // Fine grass only where the source mesh contains a lawn or understory.
  // Leaning, two-segment blades have a dark crown and paler tip.
  function clump(g, s, t, z) {
    const size = range(0.036, 0.107),
      seed = range(0, tau);
    const hue = sample([0x768745, 0x829442, 0x4b783e, 0x6e822f, 0x809041]);
    const bottom = color(0x263b1a),
      high = color(hue, range(0.79, 1.23));
    for (let i = 0; i < 7; i++) {
      const phi = seed + i * 2.39996 + range(-0.256, 0.256);
      const a = Math.cos(phi),
        b = Math.sin(phi),
        r = size * range(0.14, 0.84);
      const w = range(0.0016, 0.0048),
        h = size * range(0.58, 1.1);
      const x = s + range(-0.027, 0.027),
        y = t + range(-0.027, 0.027);
      const pt = (distance, height, spread) =>
        point(x + a * distance - b * spread, y + b * distance + a * spread, z + height);
      const k = add(g, pt(0, -0.004, -w), bottom);
      add(g, pt(0, -0.004, w), bottom);
      add(g, pt(r * 0.274, 0.61 * h, 0.67 * w), high);
      add(g, pt(r * 0.274, 0.61 * h, -0.67 * w), high);
      add(g, pt(r, h, 0), high);
      g.tri.push(k, k + 1, k + 2, k, k + 2, k + 3, k + 3, k + 2, k + 4);
    }
  }
  for (const [lo, hi, sign, z] of [
    [43, 108, 1, 0.011],
    [121, 151, 1, 0.007],
    [121, 151, -1, 0.007],
    [153, 170, -1, 0.006],
    [153, 170, 1, 0.006],
    [207, 224, -1, 0.007],
    [207, 239, 1, 0.007],
  ]) {
    const g = geometry();
    for (let j = lo + 0.33; j < hi - 0.4; j += range(0.48, 1.695)) {
      const t = z > 0.01 ? range(5.738, 6.105) : range(5.463, 6.072);
      const count = 2 + Math.floor(6 * random());
      for (let k = 0; k < count; k++) clump(g, j + range(-0.31, 0.31), sign * (t + range(-0.109, 0.104)), z);
    }
    // Uneven taller tufts on the verified grass strip, interspersed with
    // shorter blades. Keep crosswalks, bridges and paving clear.
    for (let j=lo+.4; j<hi-.5; j+=range(.21,.73)) {
      const t=z>.01?range(5.76,6.10):range(5.59,6.01);
      const n=3+Math.floor(random()*5);
      for(let k=0;k<n;k++) clump(g,j+range(-.18,.18),sign*(t+range(-.084,.084)),z);
    }
    bake(g, '华夏路 · 路侧细草 · ' + lo + ' m / ' + (sign > 0 ? '北' : '南'));
  }

  // Measured offsets on the model, in millimetres from the nominal axis.
  // These compensate for the small changes of heading in the mapped street.
  const curbProfile = [
    [29, -14.5],
    [48, -20.5],
    [72, -24.5],
    [94, -27.5],
    [108, -30.5],
    [120, -33.5],
    [141, -40.5],
    [166, -48.5],
    [208, -54.5],
    [222, -59.5],
    [235, -45.5],
    [239, -33.5],
  ];
  function curb(s, sign, delta, lift = 0.167) {
    let i = 1;
    while (i < curbProfile.length - 1 && curbProfile[i][0] < s) i++;
    const [x, a] = curbProfile[i - 1],
      [y, b] = curbProfile[i];
    const shift = 0.001 * (a + ((s - x) * (b - a)) / (y - x));
    return point(s, sign * (3.94 + delta) + shift, lift);
  }
  for (const [lo, hi] of [
    [29, 109],
    [120, 167],
    [208, 224],
    [235, 239],
  ]) {
    const edge = geometry();
    const grout = color(0x7b6948);
    for (let side of [-1, 1]) {
      for (let s = lo + range(0.053, 0.643); s < hi; s += 0.94) {
        const s1 = s + 0.009;
        quad(
          edge,
          curb(s, side, -0.084),
          curb(s, side, 0.082),
          curb(s1, side, 0.082),
          curb(s1, side, -0.084),
          grout,
        );
        // Small chips in the yellow paint concentrate at the arrises.
        if (random() > 0.7) continue;
        for (let j = 0; j < 5; j++) {
          const length = range(0.005, 0.056),
            t = range(-0.059, 0.042),
            dx = range(-0.106, 0.13);
          const ash = color(sample([0x8f805e, 0x998c71, 0xc49746]), range(0.72, 1.18));
          const k = add(edge, curb(s + dx, side, t, 0.1676), ash);
          add(edge, curb(s + dx + 0.006, side, t + range(0.004, 0.018), 0.1676), ash);
          add(edge, curb(s + dx + length, side, t - 0.003, 0.1676), ash);
          edge.tri.push(k, k + 1, k + 2);
        }
      }
    }
    bake(edge, '华夏路 · 黄漆缘石分缝与磨损 · ' + lo + ' m');
  }

  // Model-space detail study. These locations are illustrative. No survey
  // or inventory of actual inlets is implied. Keep clear of public crossings.
  const slots=geometry();
  for(const side of [-1,1])for(const pos of [35,53.15,74,94,124,144,161,212]) {
    const s=pos+(side===1?0:2.6);
    const iron=color(0x52514d),black=color(0x1c1c1b),rim=color(0x777572);
    const patch=(lo,hi,a,b,z,c)=>{
      const at=(i,j)=>curb(s+i,side,j,z);
      quad(slots,at(lo,a),at(lo,b),at(hi,b),at(hi,a),c)
    }
    patch(-.34,.34,-.451,-.118,.057,color(0x676765));
    patch(-.323,.323,-.443,-.125,.058,rim);
    patch(-.314,.314,-.436,-.13,.059,iron);
    patch(-.295,.295,-.421,-.147,.0605,black);
    for(let k=0;k<=12;k++){
      const u=-.29+.04825*k;
      patch(u-.009,u+.009,-.42,-.146,.062,iron);
      patch(u-.009,u-.007,-.42,-.146,.0627,rim);
    }
    patch(-.304,.304,-.295,-.272,.063,iron);
    for(let j of [-.307,.301])for(let k of [-.424,-.154])patch(j-.004,j+.004,k-.004,k+.004,.064,black)
  }
  bake(slots,'华夏路 · 侧沟篦子（位置为演绎）');
  // The western island photograph shows a straight arrow in the opposing
  // lane and a transverse white stop bar adjoining the existing right-turn
  // arrow. Do not infer words from the indistinct markings in the tree view.
  const marking = geometry();
  const paint = color(0xe6e0cd, 0.871),
    center = color(0xe4c566, 0.92);
  const street = (s, t, z = 0.069) => [
    0.267 + 0.97814326 * s - 0.2079321 * t,
    -19.458 + 0.2079321 * s + 0.97814326 * t,
    z,
  ];
  const stripe = (a, b, u, v, c, z = 0.069) =>
    quad(marking, street(a, u, z), street(b, u, z), street(b, v, z), street(a, v, z), c);
  stripe(4.67, 7.81, -0.071, 0.071, center, 0.068);
  stripe(1.581, 1.733, 0.075, 3.682, paint);
  stripe(7.739, 10.145, -2.076, -1.854, paint);
  const p = add(marking, street(10.14, -2.38), paint);
  add(marking, street(11.315, -1.965), paint);
  add(marking, street(10.14, -1.55), paint);
  marking.tri.push(p, p + 1, p + 2);
  bake(marking, '校训碑前 · 返向直行箭头与横线',true);
  // The gate paving in the old mesh extended below the bus lane. Resume the
  // mapped road surface at its west edge and preserve the paint between lanes.
  const lane = geometry();
  const X = (y) => 436.847 - (y - 98.29) * (y > 98.29 ? 0.24541 : 0.28113);
  const pt = (y, x, z = 0.082) => [X(y) + x, y, z];
  function strip(y, v, l, r, col, z = 0.082) {
    quad(lane, pt(y, l, z), pt(y, r, z), pt(v, r, z), pt(v, l, z), col);
  }
  for (let j = -67; j < 191; j += 0.75) {
    const y = Math.min(j + 0.75, 191);
    for (let x = -5.65; x < 5.64; x += 0.565) strip(j, y, x, x + 0.565, color(0x606164, range(0.987, 1.01)));
    strip(j, y, -5.35, -5.23, color(0xd5d1bd), 0.088);
    for (let x of [-1.87, 1.87]) if ((j + 70) % 7.5 < 3.6) strip(j, y, x, x + 0.139, color(0xe5e4da), 0.089);
  }
  bake(lane, '中山北路 · 校门外地面车道',true);
  return group;
}
