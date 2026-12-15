// SPDX-License-Identifier: MIT
// Original, procedural field studies. Tag and notebook are illustrative props.
import * as T from 'three';
import {
  V,
  PI,
  TAU,
  step,
  mat,
  rng,
  add,
  group,
  mesh,
  box,
  cylinder,
  torus,
  tube,
  plane,
  canvas,
  paperTexture,
  wood,
  halo,
  setup,
} from './kit.js';
const { sin, cos } = Math,
  mix = T.MathUtils.lerp;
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
    band: { value: macro ? 0.045 : 3.7 },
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
   return min(15.,aperture*max(abs(z-focus)-band,0.)/z);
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

function key(s, pos, to, w, strength, shade = 0xffdfad) {
  const l = add(s, new T.DirectionalLight(shade, strength), ...pos);
  l.target = add(s, new T.Object3D(), ...to);
  l.castShadow = true;
  l.shadow.mapSize.set(2048, 2048);
  Object.assign(l.shadow.camera, { left: -w, right: w, top: w, bottom: -w, near: 0.01, far: w * 22 });
  l.shadow.normalBias = 0.0009 * w;
  l.shadow.bias = -0.000027;
  l.shadow.radius = 3;
}
function noiseField(rand) {
  const a = Float32Array.from({ length: 65536 }, () => rand());
  const at = (x, y) => a[(x & 255) + ((y & 255) << 8)];
  return (x, y) => {
    const u = Math.floor(x),
      v = Math.floor(y),
      xx = step(0, 1, x - u),
      yy = step(0, 1, y - v);
    return mix(mix(at(u, v), at(u + 1, v), xx), mix(at(u, v + 1), at(u + 1, v + 1), xx), yy);
  };
}
function barkTexture(rand, noise) {
  const m = canvas(1024, 2048, (c, w, h) => {
    const d = c.createImageData(w, h),
      a = d.data;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let k = (y * w + x) * 4;
        const bend = noise(x / 110, y / 227) * 82 + noise(x / 33, y / 104) * 18;
        const u = x + bend + noise(x / 9, y / 20) * 5,
          v = y + 0.084 * x;
        const A = noise(u * 0.042, v * 0.009),
          B = noise(u * 0.098, v * 0.025),
          C = noise(u * 0.27, v * 0.056),
          D = noise(x * 0.23, y * 0.27),
          L = noise(x * 0.02, y * 0.025);
        const ridge =
          step(0.18, 0.52, A * 0.78 + 0.22 * B) * 0.62 + step(0.17, 0.61, B * 0.69 + C * 0.31) * 0.38;
        const speck = rand() * 55;
        const moss = step(0.5, 0.682, noise(x / 135, y / 147) * 0.54 + L * 0.298 + D * 0.162);
        const lichen = step(0.71, 0.789, L * 0.53 + D * 0.31 + rand() * 0.16);
        const t = 11 + ridge * 76 + C * 43 + D * 25 + speck - 34 + lichen * 82;
        a[k] = t * (0.89 - moss * 0.235);
        a[k + 1] = t * (0.714 + moss * 0.052) + lichen * 22;
        a[k + 2] = t * (0.55 - moss * 0.261) + lichen * 29;
        a[k + 3] = 255;
      }
    c.putImageData(d, 0, 0);
    for (let i = 0; i < 4300; i++) {
      const x = rand() * w,
        y = rand() * h;
      c.strokeStyle = rand() < 0.52 ? '#160f0a84' : '#faf0bd54';
      c.lineWidth = 0.25 + rand() * 1.9;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 2, y + 12 * rand());
      c.lineTo(x - 1, y + 15 + rand() * 20);
      c.stroke();
    }
  });
  m.wrapT = m.wrapS = T.RepeatWrapping;
  m.anisotropy = 8;
  return m;
}
function leafySpray(rand) {
  // A feathered spray for the understorey. Individual leaf silhouettes follow
  // secondary stems, with a central vein on every hand-shaped blade.
  return canvas(768, 512, (c, w, h) => {
    c.translate(0, 435);
    c.rotate(-0.44);
    for (let k = 0; k < 12; k++) {
      const x = 48 + k * 52,
        y = -28 * sin(k * 0.21),
        side = k % 2 ? 1 : -1;
      c.save();
      c.translate(x, y);
      c.rotate(side * (0.61 + rand() * 0.48));
      const len = 228 * (1 - (0.45 * k) / 12) * (0.75 + rand() * 0.4);
      c.strokeStyle = '#707841';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(len, 0);
      c.stroke();
      for (let i = 1; i < 8; i++) {
        c.save();
        c.translate((i * len) / 8, 0);
        c.rotate((i % 2 === 0 ? 1 : -1) * (0.53 + rand() * 0.61));
        c.scale(0.72 + rand() * 0.76, 0.65 + rand() * 0.55);
        const g = c.createLinearGradient(0, -17, 0, 21);
        const dark = rand();
        g.addColorStop(0, dark < 0.35 ? '#20421e' : '#5d8b26');
        g.addColorStop(0.49, dark < 0.4 ? '#43601b' : '#9fb744');
        g.addColorStop(0.56, '#4b651e');
        g.addColorStop(1, '#587930');
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(24, -17, 42, -24, 82, 4);
        c.bezierCurveTo(48, 7, 24, 28, 0, 0);
        c.fill();
        c.strokeStyle = '#cfda8493';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(73, 3);
        c.stroke();
        c.restore();
      }
      c.restore();
    }
    c.strokeStyle = '#6b6d32';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(340, -54, 685, -10);
    c.stroke();
  });
}
function forest(env) {
  const { scene: s, camera, eye } = setup(env, 38, 0xa9c0c5, 0.119),
    lens = throughLens(s, camera, true);
  const rand = rng(11772),
    noise = noiseField(rand);
  s.fog = new T.FogExp2(0x456e75, 0.062);
  const bark = barkTexture(rand, noise);
  const barkMat = mat(0xd6cbc4, 0.01, 0.91, { map: bark, bumpMap: bark, bumpScale: 0.0093 });
  // A cambium with taper, grooves, slight lean and low buttresses.
  function trunk(radius, height, divs, seg, hero) {
    const geometry = new T.CylinderGeometry(radius, radius, height, divs, seg, true);
    const pos = geometry.attributes.position,
      uv = geometry.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const a = uv.getX(i) * TAU,
        y = pos.getY(i) + height * 0.5;
      const r =
        radius *
          (1 -
            0.052 * (y - 1.3) +
            0.027 * sin(5 * a + y * 1.3) +
            0.026 * sin(9 * a + 0.94 * y) +
            0.18 * Math.pow(Math.max(0, 1 - y), 3) * (2 + sin(8 * a))) +
        (hero ? 0.0022 : 0.003) *
          (sin(a * 35 + y * 5) + 0.45 * sin(a * 67 - y * 10) + 0.51 * sin(a * 80 + y * 22)) +
        0.0027 * (noise(a * 15, y * 24) - 0.5);
      pos.setXYZ(i, r * sin(a) + 0.016 * (y - 1.3), y, r * cos(a));
      uv.setXY(i, a / TAU + 0.5, y / (radius * TAU * 2));
    }

    geometry.computeVertexNormals();
    return geometry;
  }
  const g = group(s, 0.04, 0, 0);
  const stem = mesh(g, trunk(0.157, 3.35, 208, 205, true), barkMat);
  stem.rotation.y = 0.03;
  const woodLite = mat(0x897363, 0, 0.95, { map: bark, bumpMap: bark, bumpScale: 0.01 });
  const farTrunks = trunk(0.162, 9, 20, 18, false);
  const sprig = leafySpray(rand),
    foliage = mat(0xf8fbcc, 0, 0.793, {
      map: sprig,
      alphaTest: 0.35,
      side: T.DoubleSide,
      emissiveMap: sprig,
      emissive: 0x172717,
    });
  const panel = new T.PlaneGeometry(1, 1);
  const leafMats = [foliage, foliage.clone(), foliage.clone()];
  leafMats[1].color.set(0x376945);
  leafMats[2].color.set(0xb7b665);
  const leaves = [];
  function branch(x, y, z, w, a = rand() * PI, yaw = (rand() - 0.5) * 1.83) {
    const obj = mesh(s, panel, leafMats[Math.floor(rand() * 3)], x, y, z);
    obj.scale.set(w, w * 0.67, 1);
    obj.rotation.set((rand() - 0.5) * 0.65, yaw, a);
    if (rand() < 0.2) leaves.push([obj, a, rand() * TAU]);
    return obj;
  }
  for (let i = 0; i < 126; i++) {
    const x = (rand() - 0.54) * 24,
      z = -1.19 - rand() * 17;
    if (z > -4 && Math.abs(x) < 0.49) continue;
    const size = 0.34 + rand() ** 2 * 1.59;
    const o = mesh(s, farTrunks, woodLite, x, -0.22, z);
    o.scale.set(size, 0.84 + rand() * 0.3, size);
    o.rotation.set((rand() - 0.5) * 0.26, TAU * rand(), (rand() - 0.5) * 0.35);
    if (i < 46) {
      const h = 1.6 + rand() * 2.3,
        d = rand() < 0.5 ? -1 : 1;
      tube(
        s,
        woodLite,
        [
          [x, h, z],
          [x + d * 0.87, h + 0.42, z],
          [x + d * 1.8, h + 0.6, z + 0.39],
        ],
        0.028 * size,
        8,
      );
    }
  }
  for (let i = 0; i < 310; i++) {
    const z = -1.1 - 17 * rand(),
      x = (rand() - 0.54) * 19;
    branch(x, 1.85 + rand() * 3.04, z, 0.7 + 2.11 * rand());
    branch(x, rand() * 0.74, z, 1.14 + rand() * 1.37);
  }
  for (let i = 0; i < 79; i++)
    branch(
      (rand() - 0.5) * 6,
      0.22 + 0.55 * rand(),
      -0.66 - 1.97 * rand(),
      0.429 + rand() * 0.68,
      0.3 + rand() * 2.5,
    );
  for (let i = 0; i < 21; i++)
    branch((rand() - 0.5) * 4, 1.86 + 1.18 * rand(), -1.47 - 2.5 * rand(), 0.76 + 0.81 * rand());
  const twigs = mat(0x36240f, 0, 0.755);
  tube(
    s,
    twigs,
    [
      [-1.41, 1.31, -0.37],
      [-1.17, 1.562, -0.28],
      [-0.828, 1.674, -0.17],
      [-0.624, 1.889, -0.147],
    ],
    0.008,
    14,
  );
  for (let i = 0; i < 4; i++)
    branch(-1.13 + i * 0.149, 1.612 + i * 0.09, -0.212, 0.276 + rand() * 0.152, 0.14 + 0.12 * i, 0.17);
  for (let i = 0; i < 6; i++)
    branch(0.729 - 0.135 * i, 1.272 - i * 0.025, -0.23, 0.264 + rand() * 0.07, 0.8, 0.522);
  tube(
    s,
    twigs,
    [
      [0.314, 1.128, -0.23],
      [0.615, 1.167, -0.221],
      [0.81, 1.311, -0.18],
      [1.4, 1.423, -0.25],
    ],
    0.01,
    14,
  );

  plane(s, mat(0x182a19, 0, 1), 0, -0.018, -6, 60, 60, true);
  // Bay leaves nearest the lens have a folded midrib and their own geometry.
  const lamina = canvas(512, 168, (c, w, h) => {
    const fill = c.createLinearGradient(0, 0, 0, h);
    fill.addColorStop(0, '#629346');
    fill.addColorStop(0.45, '#8dac39');
    fill.addColorStop(0.51, '#314a16');
    fill.addColorStop(1, '#466d24');
    c.fillStyle = fill;
    c.fillRect(0, 0, w, h);
    c.lineWidth = 1.63;
    c.strokeStyle = '#aebf655f';
    for (let i = 0; i < 14; i++) {
      for (const side of [-1, 1]) {
        const a = 20 + i * 34,
          b = 84 * side;
        c.beginPath();
        c.moveTo(a, 84);
        c.quadraticCurveTo(a + 39, 84 + b * 0.777, a + 119, 84 + b);
        c.stroke();
      }
    }
    c.fillStyle = '#c1c970';
    c.fillRect(0, 82, w, 3.4);
    for (let i = 0; i < 3100; i++) {
      c.fillStyle = i % 2 === 0 ? '#0c1b0c42' : '#f3efae42';
      c.fillRect(w * rand(), h * rand(), rand() * 7, rand() * 2.04);
    }
  });
  const blade = mat(0xf7ffcb, 0.016, 0.44, {
    map: lamina,
    emissiveMap: lamina,
    emissive: 0x273421,
    side: T.DoubleSide,
  });
  const green = new T.PlaneGeometry(1, 1, 18, 4),
    verts = green.attributes.position;
  for (let i = 0; i < verts.count; i++) {
    const u = green.attributes.uv.getX(i),
      v = green.attributes.uv.getY(i) - 0.5;
    const b = Math.pow(sin(PI * u), 0.79) * 0.42;
    verts.setXYZ(i, u, b * v, Math.abs(v) * b * 0.252 + 0.095 * sin(PI * u) + v * u * 0.139);
  }
  green.computeVertexNormals();
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    const o = mesh(s, green, blade, -1.079 + 0.378 * t, 1.595 + 0.198 * t + 0.03 * t * t, -0.104);
    o.scale.setScalar(0.129 + 0.172 * rand());
    const a = (i % 2 ? 1 : -1) * (0.349 + rand() * 0.45) + 0.473;
    o.rotation.set(rand() - 0.56, rand() - 0.69, a, 'ZXY');
    leaves.push([o, a, 2 * rand()]);
  }
  // Brushed aluminium tag with an etched, illustrative sample number.
  const metal = canvas(1024, 550, (c, w, h) => {
    c.fillStyle = '#e5e3df';
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 6400; j++) {
      c.fillStyle = rand() < 0.5 ? '#33301d28' : '#ffffff7c';
      c.fillRect(w * rand(), h * rand(), w * 0.33 * rand(), rand());
    }
    c.textAlign = 'center';
    c.font = 'bold 231px "Courier New",monospace';
    c.fillStyle = '#fffbe8';
    c.fillText('073', 515, 421);
    c.fillStyle = '#21252a';
    c.fillText('073', 512, 417);
    c.lineWidth = 4;
    c.strokeStyle = '#3b373475';
    c.beginPath();
    c.roundRect(27, 25, w - 54, h - 50, 40);
    c.stroke();
    for (let i = 0; i < 4200; i++) {
      c.fillStyle = rand() < 0.45 ? '#432c1940' : '#c0ab8450';
      c.fillRect(rand() * w, rand() * h, rand() * 4, rand() * 4);
    }
  });
  const mount = group(g, 0, 1.424, 0.167);
  mount.rotation.set(-0.087, -0.057, -0.061);
  const aluminum = mat(0xa9a99f, 0.82, 0.294);
  box(mount, aluminum, 0, 0, 0, 0.119, 0.064, 0.003, 0.00145);
  plane(
    mount,
    mat(0xadaea3, 0.82, 0.422, { map: metal, bumpMap: metal, bumpScale: 0.00056 }),
    0,
    0,
    0.00157,
    0.116,
    0.0614,
  );
  const nail = mat(0x4d3423, 0.83, 0.403);
  cylinder(mount, nail, 0, 0.019, -0.009, 0.0023, 0.025, 'z', 28);
  torus(mount, aluminum, 0, 0.019, 0.002, 0.0053, 0.0011);
  cylinder(mount, nail, 0, 0.019, 0.004, 0.0044, 0.0031, 'z', 36);
  box(mount, mat(0x141610), 0, 0.019, 0.0056, 0.006, 0.00069, 0.0004).rotation.z = 0.624;
  // Graduation pitch is calibrated to the arc length of the tape in metres.
  const rad = 0.164,
    length = TAU * rad;
  const tape = canvas(8192, 180, (c, w, h) => {
    c.fillStyle = '#eccb76';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#44311a18';
    for (let y = 1; y < h; y += 3) c.fillRect(0, y, w, 0.71);
    for (let i = 0; i < Math.ceil(length * 1000); i++) {
      const x = (i * w) / length / 1000;
      c.fillStyle = i % 100 === 0 ? '#8d2516' : '#211809';
      c.fillRect(x, 0, i % 10 === 0 ? 3.49 : 1.6, i % 10 === 0 ? 59 : i % 5 === 0 ? 41 : 23);
      c.fillRect(x, h - 17, 1.58, 17);
      if (i % 10 === 0) {
        c.font = 'bold 63px "Arial Narrow",sans-serif';
        c.textAlign = 'center';
        c.fillText(String((i / 10) % 100), x, 127, 66);
      }
    }
  });
  const band = mesh(
    g,
    new T.CylinderGeometry(rad, rad, 0.0232, 160, 1, true),
    mat(0xffffff, 0, 0.588, { map: tape }),
    0,
    1.3,
    0,
  );
  band.rotation.y = -2.358;
  band.rotation.z = 0.008;
  const bPos = band.geometry.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const a = TAU * band.geometry.attributes.uv.getX(i),
      v = a - 2.388;
    const r = 0.1631 + 0.0041 * sin(5 * v + 1.3 * 1.3) + 0.0033 * sin(9 * v + 0.94 * 1.3);
    bPos.setX(i, r * sin(a));
    bPos.setZ(i, r * cos(a));
  }
  band.geometry.computeVertexNormals();
  const clip = group(g, 0.106, 1.302, 0.126);
  clip.rotation.y = 0.69;
  box(clip, mat(0xa67438, 0.86, 0.284), 0, 0, 0, 0.019, 0.027, 0.005, 0.0012);
  for (let x of [-1, 1]) cylinder(clip, nail, x * 0.0045, 0, 0.003, 0.002, 0.002, 'z', 14);
  const nearLight = add(s, new T.PointLight(0xffdeb4, 1.281, 1.54, 2), -0.39, 1.728, 0.48);
  key(s, [-1.03, 2.51, 0.91], [0, 1.39, 0], 0.624, 2.96);
  add(s, new T.DirectionalLight(0x86dfce, 1.718), 3, 4, -4);
  add(s, new T.HemisphereLight(0xfff4bf, 0x3a513c, 0.33));
  const glow = halo(s, -0.746, 1.821, -0.88, 0xffdf8f, 2.98, 0.55);
  const fl = halo(s, -1.51, 2.133, -4.4, 0xfff4ce, 2.86, 0.92);
  const dust = [];
  for (let i = 0; i < 280; i++) dust.push(2 * rand() - 1, 0.66 + 1.57 * rand(), 0.6 - rand() * 3);
  const dustGeo = new T.BufferGeometry();
  dustGeo.setAttribute('position', new T.Float32BufferAttribute(dust, 3));
  const flecks = add(
    s,
    new T.Points(
      dustGeo,
      new T.PointsMaterial({
        color: 0xffecb8,
        transparent: true,
        depthWrite: false,
        opacity: 0.62,
        size: 0.0023,
      }),
    ),
  );
  function update(u, sec = 6 * u) {
    const t = 0.49 * u + 0.51 * step(0, 1, u),
      p = sec * 3.3;
    eye(
      [mix(-0.25, 0.019, t), mix(1.504, 1.428, t) + 0.005 * sin(p), mix(1.44, 0.575, t)],
      [mix(-0.142, 0.021, t), mix(1.411, 1.364, t), 0.149],
      0.008 * sin(1.81 * sec),
    );
    flecks.position.set(0.019 * sec, 0.017 * sec, 0.048 * sin(sec));
    nearLight.intensity = 0.58 + 0.11 * sin(sec);
    glow.material.opacity = 0.324 + 0.079 * sin(0.953 * sec);
    for (let [leaf, a, phase] of leaves) leaf.rotation.z = a + 0.017 * sin(2.12 * sec + phase);
    lens.focus(camera.position.distanceTo(V(0.04, 1.39, 0.164)), mix(12, 17.8, t));
  }
  update(0);
  return { scene: lens.scene, camera, update };
}
export function create(id, env) {
  return id === 'forest' ? forest(env) : water(env);
}
// River and morning haze seen beyond the window. A low-contrast, invented
// shoreline avoids assigning a particular building to a real field station.
function riverHorizon(s) {
  const stage = new T.ShaderMaterial({
    uniforms: { t: { value: 0 } },
    vertexShader: `varying vec3 wp;
 void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader: `varying vec3 wp;uniform float t;
 float hash(vec2 v){vec3 p=fract(v.xyx*vec3(0.1031,0.1119,.0973));
 p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0)),f.x),mix(hash(i+vec2(0.,1)),hash(i+vec2(1)),f.x),f.y);}
 float fb(vec2 p){return .54*n(p)+.26*n(p*2.13+12.)+.131*n(p*4.31)+.07*n(p*8.6);}
 void main(){
  vec3 rd=wp-cameraPosition;vec2 p=rd.xy/(-rd.z);
  p.y+=.128;vec2 sun=vec2(-.267,.057);
  vec3 amber=vec3(1.,.567,.235);
  float d=length(p-sun);
  float halo=exp(-d*6.);
  float cloud=fb(vec2(9.*p.x+t*.015,52.*p.y));
  vec3 sky=mix(vec3(1.21,.983,.637),vec3(.199,.447,.626),smoothstep(-.02,.159,p.y));
  sky*=.783+.388*cloud;
  sky+=amber*(2.3*halo+2.1*exp(-d*24.)+22.*(1.-smoothstep(.012,.014,d)));
  float h=p.y+.019;
  float skyline=fb(vec2(p.x*19.,7.3))*.036-.006+fb(vec2(p.x*90.,4.))*.006;
  float skyline2=fb(vec2(p.x*55.,5.3))*.014+fb(vec2(p.x*218.,4.))*.009-.008;
  vec3 col=mix(sky,vec3(.234,.341,.354)+1.23*amber*halo,step(h,skyline));
  col=mix(col,vec3(.104,.202,.219)+amber*.811*halo,step(h,skyline2));
  if(h<0.){
   float v=-h;
   vec2 q=vec2(p.x*91.,v*1235.)/(1.+v*7.);
   float a=fb(q+vec2(.389*t,-1.29*t)),b=fb(q*1.8+vec2(-.554*t,-1.868*t));
   float ripple=.68*a+.32*b;
   float spread=abs(p.x-sun.x+.184*(b-.5));
   float glint=pow(max(.0,ripple-.235),2.)*24.*exp(-spread*38.);
   col=mix(vec3(.26,.412,.477),vec3(.052,.176,.213),smoothstep(0.,.222,v))*(.353+ripple*1.233);
   col+=vec3(.47,.803,.893)*smoothstep(.58,.8,ripple)*.22;
   col+=amber*(.514*exp(-spread*10.)+glint+6.5*smoothstep(.565,.755,a)*exp(-spread*28.));
   col+=.22*vec3(.89,.96,.94)*exp(-v*32.);
  }
  gl_FragColor=vec4(col*.681,1.);
 }`,
  });
  const panorama = plane(s, stage, 0, 0, -123, 289, 160);
  panorama.receiveShadow = false;
  return stage;
}
function benchNotes(s, rand) {
  const p = group(s, -13.97, 0.021, 0.78);
  p.rotation.y = -0.217;
  const paper = mat(0xdcc4a4, 0.021, 0.853);
  const bookCover = mat(0x183a37, 0.1, 0.66);
  box(p, bookCover, 0, 0.13, 0, 11.3, 0.211, 16.12, 0.078);
  for (let i = 0; i < 13; i++)
    box(p, paper, 0.09 * rand(), 0.238 + i * 0.028, 0.13 * rand(), 10.92, 0.023, 15.76);
  const page = canvas(768, 1104, (c, w, h) => {
    paperTexture(c, w, h, '#f0e5c6');
    c.fillStyle = '#345259';
    c.font = '550 73px "Songti SC",serif';
    c.fillText('长江口', 109, 141);
    c.fillStyle = '#516656';
    c.font = '400 40px "Songti SC",serif';
    c.fillText('观 测 笔 记', 108, 223);
    c.lineWidth = 3;
    c.strokeStyle = '#6b6f4f';
    c.beginPath();
    c.moveTo(96, 251);
    c.lineTo(696, 251);
    c.stroke();
    for (let x = 97; x < 700; x += 24) ((c.fillStyle = '#597a842d'), c.fillRect(x, 286, 1, 750));
    for (let y = 286; y < 1044; y += 24) ((c.fillStyle = '#597a8445'), c.fillRect(97, y, 600, 1));
    // A freehand ripple study, not a map or field measurement.
    for (let j = 0; j < 4; j++) {
      c.strokeStyle = '#355363a7';
      c.lineWidth = 1.81;
      c.beginPath();
      for (let k = 0; k < 137; k++) {
        c.lineTo(
          110 + k * 4.2,
          523 - 68 * sin(k * 0.087 + 0.3 * j) - 24 * sin(k * 0.047) + 24 * j + 2 * rand(),
        );
      }
      c.stroke();
    }
    c.strokeStyle = '#ae4c31';
    c.lineWidth = 1.76;
    c.beginPath();
    c.arc(616, 153, 50, 0, TAU);
    c.stroke();
    c.beginPath();
    c.moveTo(553, 153);
    c.lineTo(678, 153);
    c.moveTo(616, 90);
    c.lineTo(616, 215);
    c.stroke();
  });
  plane(p, mat(0xffffff, 0, 0.8, { map: page }), 0.12, 0.597, 0.05, 10.91, 15.76, true);
  const wire = mat(0xaf9970, 0.86, 0.279);
  for (let i = 0; i < 22; i++) torus(p, wire, -5.329, 0.353, i * 0.669 - 7.01, 0.448, 0.05);
  const pencil = group(p, 3.66, 0.968, 1.36);
  pencil.rotation.y = 0.305;
  const m = mat(0x2b5352, 0.13, 0.43);
  cylinder(pencil, m, 0, 0, 0, 0.338, 12.9, 'z', 6);
  cylinder(pencil, wire, 0, 0, 6.31, 0.348, 0.84, 'z', 18);
  cylinder(pencil, mat(0x602d24), 0, 0, 7.08, 0.32, 0.766, 'z');
  for (const pz of [5.999, 6.144, 6.462, 6.589]) torus(pencil, wire, 0, 0, pz, 0.341, 0.025);
  mesh(pencil, new T.ConeGeometry(0.332, 1.51, 12), mat(0xc08755), 0, 0, -7.2).rotation.x = -PI / 2;
  mesh(pencil, new T.ConeGeometry(0.101, 0.476, 10), mat(0x15181a), 0, 0, -7.81).rotation.x = -PI / 2;
}
function rippleLight(s) {
  const m = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 p;
   void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;uniform float time;
   void main(){
    vec2 a=vec2(p.x+1.25,p.y-.45);
    a.x+=a.y*.516;
    a.x*=.92;a.y*=.52;
    float d=length(a);
    float phi=atan(a.x,a.y);
    float r=d+.124*sin(9.*phi+time)+.06*sin(13.*phi+1.6*time);
    float f=pow(max(0.,cos(2.4*(r-3.1))),3.)*.589*exp(-.255*pow(abs(d-3.),2.));
    f+=1.65*exp(-abs(r-3.36)*8.);
    f+=.72*exp(-abs(r-2.88)*5.);
    float streak=exp(-.32*abs(a.y))*exp(-1.25*abs(a.x-.471));
    gl_FragColor=vec4(vec3(1.,.549,.182)*(f+streak),.412*(1.-smoothstep(4.,6.,d)));
   }`,
  });
  const o = plane(s, m, 1.4, 0.011, 0.809, 28, 28, true);
  o.receiveShadow = false;
  return m;
}
function water(env) {
  // Centimetres. The section of the tumbler includes the heavy, slightly
  // rounded foot and a rolled lip. The meniscus is its own animated surface.
  const { scene: s, camera, eye } = setup(env, 24.4, 0xc6e5ec, 0.267),
    lens = throughLens(s, camera, false),
    rand = rng(805);
  s.fog = null;
  const sky = riverHorizon(s),
    desk = wood('#6b3f28'),
    paint = mat(0x204446, 0.1, 0.386),
    brass = mat(0xeac274, 0.88, 0.226);
  const shelf = box(s, desk, 0, -1.429, 2, 86, 2.84, 32, 0.146);
  shelf.receiveShadow = true;
  box(s, paint, 0, 0.483, -12.9, 88, 0.97, 2.37, 0.119);
  box(s, brass, 0, 0.955, -12.257, 88, 0.114, 0.196, 0.034);
  box(s, paint, 16.654, 15.55, -13.233, 1.544, 32, 2.279, 0.13);
  box(s, brass, 15.928, 15.55, -12.342, 0.146, 32, 0.163, 0.04);
  box(s, paint, -21.225, 15.55, -13.04, 1.583, 32, 2.25, 0.13);
  // Narrow edge of the second casement.
  box(s, paint, 18.44, 15.55, -13.243, 0.83, 32, 2.77, 0.055);
  benchNotes(s, rand);
  // Fresnel-weighted surface of the clear wall. The thin glass is rendered
  // separately from the transmissive water to keep the moving meniscus visible through the glass.
  const glass = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.FrontSide,
    vertexShader: `varying vec3 point,N;
  void main(){point=position;N=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 point,N;
  float line(float x,float p,float k){return exp(-abs(x-p)*k);}
  void main(){
   vec3 v=normalize(cameraPosition-point),n=normalize(N);
   float f=1.-max(dot(n,v),0.);
   vec3 r=reflect(-v,n);
   float x=dot(normalize(point.xz),normalize(vec2(cameraPosition.z,-cameraPosition.x)) );
   float a=atan(r.x,r.z);
   float h=point.y;
   float fres=pow(f,2.);
   float sides=.174+(.55*line(abs(x),.94,31.)+.53*line(abs(x),.821,18.));
   float foot=max(1.-smoothstep(.08,1.34,h),smoothstep(10.36,10.451,h));
   float reflection=.015+.78*fres+sides*.392+.78*foot;
   vec3 c=vec3(.024,.047,.052)*(1.13+.51*r.y);
   c+=vec3(.421,.711,1.03)*(.58*line(a,1.267,5.)+1.64*line(a,1.92,19.)+1.11*line(a,2.173,49.));
   c+=vec3(1.77,1.354,.768)*(.93*line(a,-1.47,10.)+3.98*line(a,-2.33,28.)+.421*line(a,-.64,14.));
   c+=vec3(1.234,1.1,.832)*foot*(.48*line(h,.483,5.)+1.14*line(h,.831,13.)+1.618*line(h,10.427,69.));
   c+=vec3(.757,.806,1.01)*pow(f,6.);
   reflection+=.43*line(h,1.08,29.)+.215*line(h,7.408,22.);
   gl_FragColor=vec4(c,clamp(reflection,0.,.972));
  }`,
  });
  const waterMat = new T.MeshPhysicalMaterial({
    color: 0xe9fdff,
    roughness: 0.023,
    transmission: 0.977,
    thickness: 5.41,
    ior: 1.333,
    attenuationColor: 0x9ae2ed,
    attenuationDistance: 39.5,
    clearcoat: 0.054,
    clearcoatRoughness: 0.028,
    side: T.FrontSide,
  });
  const makeVessel = (section, m) => {
    const obj = mesh(
      s,
      new T.LatheGeometry(
        section.map(([r, y]) => new T.Vector2(r, y)),
        160,
      ),
      m,
    );
    obj.castShadow = false;
    return obj;
  };
  makeVessel(
    [
      [0.003, 0.183],
      [2.421, 0.164],
      [2.78, 0.118],
      [2.865, 0.018],
      [2.975, 0.011],
      [3.072, 0.05],
      [3.119, 0.147],
      [3.145, 0.279],
      [3.165, 0.646],
      [3.208, 1.776],
      [3.649, 10.264],
      [3.649, 10.381],
      [3.642, 10.423],
      [3.612, 10.454],
      [3.571, 10.469],
      [3.539, 10.453],
      [3.504, 10.42],
      [3.49, 10.38],
      [3.488, 10.26],
      [2.996, 1.47],
      [2.94, 1.207],
      [2.877, 1.135],
      [2.728, 1.054],
      [2.42, 1.008],
      [0.002, 1.008],
    ],
    glass,
  );
  makeVessel(
    [
      [0.004, 1.032],
      [2.489, 1.032],
      [2.718, 1.077],
      [2.858, 1.156],
      [2.945, 1.324],
      [3.295, 7.317],
      [3.303, 7.521],
    ],
    waterMat,
  );
  const rippleGeo = new T.RingGeometry(0.0001, 3.303, 128, 38);
  rippleGeo.rotateX(-PI / 2);
  const flat = waterMat.clone();
  flat.thickness = 1.38;
  flat.roughness = 0.112;
  flat.ior = 1.333;
  flat.transmission = 0.667;
  flat.color.set(0x9dd1d3);
  const top = mesh(s, rippleGeo, flat, 0, 7.305, 0);
  top.castShadow = false;
  const highlight = new T.MeshPhysicalMaterial({
    color: 0xf5f6f7,
    roughness: 0.035,
    transmission: 0.854,
    thickness: 0.28,
    metalness: 0.015,
    ior: 1.54,
    envMapIntensity: 1.83,
  });
  for (const [y, r, t] of [
    [10.434, 3.566, 0.045],
    [7.458, 3.285, 0.032],
    [1.02, 2.732, 0.056],
    [0.145, 3.037, 0.049],
    [0.224, 3.079, 0.018],
  ]) {
    const ring = mesh(s, new T.TorusGeometry(r, t, 12, 142), highlight, 0, y, 0);
    ring.rotation.x = PI / 2;
    ring.castShadow = false;
  }
  // Tiny bubbles stay close to the wall of the glass.
  const bubbleGeo = new T.SphereGeometry(1, 10, 7);
  for (let i = 0; i < 64; i++) {
    const a = rand() * TAU,
      y = 1.491 + Math.pow(rand(), 2) * 5.72,
      r = 2.971 + (y - 1.449) * 0.054;
    const b = mesh(s, bubbleGeo, highlight, sin(a) * r, y, cos(a) * r);
    b.castShadow = false;
    b.scale.setScalar(0.008 + 0.057 * Math.pow(rand(), 3));
  }
  const photo = canvas(256, 256, (c, w, h) => {
    const f = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    f.addColorStop(0, '#160d0af6');
    f.addColorStop(0.396, '#160d0ae0');
    f.addColorStop(0.501, '#110c09fb');
    f.addColorStop(0.583, '#0809077a');
    f.addColorStop(1, '#180f0b00');
    c.fillStyle = f;
    c.fillRect(0, 0, w, h);
  });
  const shade = new T.MeshBasicMaterial({ map: photo, transparent: true, depthWrite: false, opacity: 0.961 });
  plane(s, shade, 0, 0.004, 0, 11.82, 11.82, true).receiveShadow = false;
  const caustic = rippleLight(s);
  const rim = new T.PointLight(0xffd38c, 182, 45, 2);
  add(s, rim, -8.1, 12.32, -7.24);
  const edge = add(s, new T.PointLight(0x86dcff, 116, 40, 2), 9.46, 13, 2.2);
  key(s, [-9, 9.94, -21], [0, 2, 0], 19, 2.59, 0xffce8a);
  add(s, new T.HemisphereLight(0xffdfbb, 0x658b91, 0.184));
  const p = rippleGeo.attributes.position;
  function update(u, sec = 7 * u) {
    const t = u * 0.57 + step(0, 1, u) * 0.43;
    eye(
      [mix(4.78, -1.972, t), mix(13.88, 12.06, t), mix(37.99, 33.193, t)],
      [mix(-2.817, -1.033, t), 5.414, 0],
      -0.006 * cos(3 * t),
    );
    sky.uniforms.t.value = sec;
    caustic.uniforms.time.value = sec * 1.732;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k),
        z = p.getZ(k),
        r = Math.sqrt(x * x + z * z);
      const s1 = (0.071 * sin(5.89 * Math.hypot(x - 0.635, z + 1.231) - 4.74 * sec)) / (1 + 0.31 * r);
      const s2 = 0.024 * sin(3.42 * r - 4.1 * sec + 1.76 * z) * sin(x * 2.28 + 1.27 * sec);
      p.setY(k, (s1 + s2) * (1 - 0.48 * t) + 0.179 * Math.pow(r / 3.303, 41));
    }
    p.needsUpdate = true;
    rippleGeo.computeVertexNormals();
    lens.focus(camera.position.distanceTo(V(0, 5.1, 0.63)), 13.2);
  }
  update(0);
  return { scene: lens.scene, camera, update };
}
