import { populate } from './life';
import { groundDetails } from './groundDetails';
import { makeFacades } from './facades';
import { foliage } from './foliage';
import * as T from 'three';
import { vert, frag, screen } from './surface';
export const unpack = async (s) => {
  const b = Uint8Array.fromBase64
    ? Uint8Array.fromBase64(s)
    : Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
};
// 所有二进制数组都从 4 字节边界开始。
function reader(buf) {
  let off = 0;
  return (type, n) => {
    let arr = new type(buf, off, n);
    off = (off + arr.byteLength + 3) & ~3;
    return arr;
  };
}
function makeGeom(pos, cs, uv = null) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('paint', new T.BufferAttribute(cs, 4, true));
  if (uv) g.setAttribute('uv', new T.BufferAttribute(uv, 2, true));
  return g;
}
function growTree(t, w, q, colors, step) {
  const [name, , , nw, nq, pal] = t;
  const plane = name.includes('悬铃木');
  let num = nw * 3 + Math.ceil(nq / step) * 6,
    p = new Float32Array(num * 3),
    c = new Uint8Array(num * 4),
    uv = new Uint8Array(num * 2);
  let off = 0;
  for (; off < nw * 3; off++) {
    for (let k = 0; k < 3; k++) {
      p[off * 3 + k] = w[off * 3 + k] * 0.001;
      c[off * 4 + k] = pal[0][k];
    }
    c[off * 4 + 3] = plane ? 14 : 13;
  }
  let order = [0, 1, 2, 0, 2, 3];
  const grow = Math.min(2.94, 1.07 * Math.pow(step, 0.379));
  for (let i = 0; i < nq; i += step) {
    const col = pal[colors[i]],
      base = i * 12;
    for (let j of order) {
      for (let k = 0; k < 3; k++) {
        const d = (q[base + k] + q[base + 6 + k]) * 0.5;
        p[off * 3 + k] = 0.001 * (d + grow * (q[base + 3 * j + k] - d));
        c[off * 4 + k] = col[k];
      }
      c[off * 4 + 3] = 12;
      // Each quarter of the atlas is drawn from a different leaf silhouette.
      const treeType = plane
        ? 0
        : name.includes('水杉')
          ? 2
          : name.includes('银杏')
            ? 3
            : name.includes('垂柳')
              ? 4
              : name.includes('枫香')
                ? 5
                : name.includes('榉树')
                  ? 6
                  : 1;
      const row = treeType >> 2,
        colID = treeType % 4;
      uv[off * 2] = Math.round((colID + (j == 1 || j == 2 ? 0.988 : 0.012)) * 63.75);
      uv[off * 2 + 1] = Math.round((row + (j > 1 ? 0.986 : 0.014)) * 127.5);
      off++;
    }
  }
  return makeGeom(p, c, uv);
}
// 顶点以毫米为单位分块存放，先加原点偏移，再转为米。
function loadWorld(b, parts, mat, scene) {
  const fine = [];
  const get = reader(b);
  for (let a of parts) {
    const [n, m, sm, x, y, z, big] = a,
      pts = get(sm ? Uint16Array : Int32Array, n * 3),
      idx = get(big ? Uint32Array : Uint16Array, m * 3),
      col = get(Uint32Array, m);
    let p = new Float32Array(m * 9),
      c = new Uint32Array(m * 3);
    for (let j = 0; j < m * 3; j++) {
      const i = idx[j];
      p[j * 3] = (pts[i] + x) * 0.001;
      p[j * 3 + 1] = (pts[n + i] + y) * 0.001;
      p[j * 3 + 2] = (pts[n * 2 + i] + z) * 0.001;
      c[j] = col[(j / 3) | 0];
    }
    const g = makeGeom(p, new Uint8Array(c.buffer));
    g.computeBoundingSphere();
    const tile = new T.Mesh(g, mat);
    scene.add(tile);
    if (a[7]) fine.push(tile);
  }
  return (x, y, z) => {
    for (const item of fine) {
      const { center, radius } = item.geometry.boundingSphere;
      item.visible = (center.x - x) ** 2 + (center.y - y) ** 2 < (176 + radius + z) ** 2;
    }
  };
}
// 复用树种网格和实例矩阵，根据距离切换树叶密度。
function loadTrees(b, data, ground, mat, scene, lite) {
  const get = reader(b),
    groups = [];
  for (let t of data) {
    const [, kind, count, nw, nq, , rad] = t;
    let instances = get(Float32Array, count * 7),
      w = get(Int16Array, nw * 9),
      q = get(Int16Array, nq * 12),
      colors = get(Uint8Array, nq);
    const groupsL = [lite ? 3 : 1, lite ? 12 : 6].map((step) => {
      const g = growTree(t, w, q, colors, step);
      const o = new T.InstancedMesh(g, mat, count);
      o.frustumCulled = false;
      o.instanceMatrix.setUsage(T.DynamicDrawUsage);
      scene.add(o);
      return o;
    });
    const items = [];
    for (let j = 0; j < count; j++) {
      let [x, y, z, sx, sy, sz, a] = instances.subarray(7 * j, 7 * j + 7);
      // 校方照片中校训碑前是低矮绿岛，剔除三株自动排布的乔木。
      if (
        [
          [-5.804, -21.947],
          [-8.947, -28.952],
          [-11.156, -17.939],
        ].some(([a, b]) => Math.hypot(x - a, y - b) < 0.025)
      )
        continue;
      if (kind !== 2) {
        // Vary the crown of each instance, with a broader plane canopy along Huaxia Rd.
        const seed = Math.sin(5.188 * x + 1.43 * y),
          f = Math.sin(y * 7.375 + x);
        const wide = t[0].includes('悬铃木') && x > 11 && x < 397 && Math.abs(y - 0.2915 * x + 25.7) < 11;
        sx *= (wide ? 1.24 : 1) + 0.089 * seed;
        sy *= (wide ? 1.23 : 1) + 0.085 * f;
        sz *= 1 + 0.077 * seed - 0.03 * f;
      }
      const m = new T.Matrix4()
        .makeRotationZ(a)
        .scale(new T.Vector3(sx, sy, sz))
        .setPosition(x, y, z);
      items.push({ m, x, y });
      if (kind != 2) ground(x, y, Math.max(0.13, rad * Math.max(sx, sy) + 0.035));
    }
    groups.push({ trees: items, list: groupsL, kind });
  }
  let skyHeight = -1000,
    ox = -1000,
    oy = -1000;
  return function update(x, y, z) {
    if (Math.abs(z - skyHeight) < 8 && (x - ox) ** 2 + (y - oy) ** 2 < 24) return;
    skyHeight = z;
    ox = x;
    oy = y;
    for (const group of groups) {
      const { list, trees, kind } = group;
      for (let o of list) o.count = 0;
      for (let t of trees) {
        const d2 = (x - t.x) ** 2 + (y - t.y) ** 2;
        if (d2 > (kind === 2 ? (lite ? 1900 : 4096) : (lite ? 5700 : 14700) + Math.min(z * z * 2.3, 23100)))
          continue;
        let ob = list[d2 < (kind == 2 ? 380 : lite ? 590 : 1350) ? 0 : 1];
        ob.setMatrixAt(ob.count++, t.m);
      }
      for (let o of list) {
        o.instanceMatrix.needsUpdate = true;
        o.visible = !!o.count;
      }
    }
  };
}
function mountSky(sky, material, scene) {
  const sphere = new T.Mesh(
    new T.SphereGeometry(340, 60, 44),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { tex: { value: sky }, spin: { value: material ? 0.104 : 0.5 } },
      vertexShader:
        'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}',
      fragmentShader:
        'varying vec3 ray;uniform sampler2D tex; uniform float spin;void main(){vec3 u=normalize(ray);vec2 st=vec2(spin+atan(u.x,u.y)/6.283185307,.5+asin(u.z)/3.1415926536);vec3 rgb=texture2D(tex,st).rgb;gl_FragColor=vec4(rgb,1.);}',
    }),
  );
  sphere.frustumCulled = false;
  scene.add(sphere);
  return sphere;
}
export async function renderer(canvas, data, ground, update) {
  const gl = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  let cx = gl.getContext(),
    ext = cx.getExtension('WEBGL_debug_renderer_info'),
    name = ext ? cx.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
  let lite =
    (/SwiftShader|llvmpipe|software/i.test(name) || innerWidth < 690 || location.search.includes('lite')) &&
    !location.search.includes('full');
  const scene = new T.Scene(),
    pan = new T.Scene(),
    cam = new T.PerspectiveCamera(61, 1, 0.072, 380);
  cam.up.set(0, 0, 1);
  const loader = new T.TextureLoader();
  const sky = await loader.loadAsync('data:image/jpeg;base64,' + data.sky);
  sky.wrapS = T.RepeatWrapping;
  const ao = new T.DataTexture(new Uint8Array(await unpack(data.ao)), 3300, 1500, T.RedFormat);
  ao.minFilter = T.LinearFilter;
  ao.magFilter = T.LinearFilter;
  ao.needsUpdate = true;
  data.ao = '';
  const probes = await Promise.all(
    Object.entries(data.probes).map(async ([key, blob]) => {
      const tex = await loader.loadAsync('data:image/jpeg;base64,' + blob);
      tex.wrapS = T.RepeatWrapping;
      let [, x, y, , a, b] = data.cam[key];
      return { x, y, tex, yaw: Math.atan2(a, b) };
    }),
  );
  data.probes = {};
  const ball = mountSky(sky, true, scene),
    globe = mountSky(null, false, pan);
  const sun = new T.Vector3(0.61, -0.668, 0.913).normalize(),
    lcam = new T.OrthographicCamera(-48, 48, 48, -48, 0.3, 236);
  const side = lite ? 1536 : 3072;
  let seed = 988;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  }
  const grain = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 * 4 }, () => rand() * 255),
    256,
    256,
    T.RGBAFormat,
  );
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.generateMipmaps = true;
  grain.minFilter = T.LinearMipMapLinearFilter;
  grain.magFilter = T.LinearFilter;
  grain.needsUpdate = true;
  let depth = (w, h) =>
    new T.WebGLRenderTarget(w, h, { depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) });
  const sunRT = depth(side, side);
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      ao: { value: ao },
      probe: { value: probes[0].tex },
      bearing: { value: probes[0].yaw },
      sun: { value: sun },
      sky: { value: sky },
      leaves: { value: foliage(rand) },
      time: { value: 0 },
      mobileDepth: { value: null },
      mobileMatrix: { value: new T.Matrix4() },
      grain: { value: grain },
      lightmat: { value: new T.Matrix4() },
      dd: { value: 1 / side },
      shmap: { value: null },
      writing: { value: false },
    },
  });
  const u = mat.uniforms;
  update('加载校舍与路面');
  const detailTiles = loadWorld(await unpack(data.mesh), data.chunks, mat, scene);
  data.mesh = '';
  update('种植沿途林木');
  let grow = loadTrees(await unpack(data.leaf), data.trees, ground, mat, scene, lite);
  data.leaf = '';
  update('布置校门、沿街建筑与校园人车');
  const live = populate(data, scene, sun, lite),
    details = makeFacades(ground);
  details.add(groundDetails());
  scene.add(details);
  const footShadows = new T.Group();
  scene.add(footShadows);
  const shadePlane = new T.PlaneGeometry(1, 1, 6, 6);
  const shadeMat = new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    vertexShader: `varying vec2 coord;
    void main(){coord=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 coord;
    void main(){float a=dot(coord,coord);
    gl_FragColor=vec4(.035,.027,.019,.62*exp(-a*19.)*(1.-smoothstep(.15,.25,a)));}`,
  });
  for (const a of live.actors) {
    const shade = new T.Mesh(shadePlane, shadeMat);
    shade.scale.set(...(a.vehicle ? [16.8, 4.96, 1] : a.kind === 'bike' ? [2.99, 0.94, 1] : [1.33, 0.92, 1]));
    a.shadow = shade;
    footShadows.add(shade);
  }
  const movingScene = new T.Scene(),
    movingMap = depth(lite ? 1024 : 2048, lite ? 1024 : 2048);
  const mc = new T.OrthographicCamera(-23, 23, 23, -23, 0.1, 114);
  mc.up.set(0, 0, 1);
  const depthMat = new T.MeshBasicMaterial({ side: T.DoubleSide });
  movingScene.overrideMaterial = depthMat;
  // The background is shaded directly in display RGB. Match the linear PBR materials
  // to it and sample the same static shadow map on moving clothes and bodywork.
  const converted = new Set();
  for (const parent of [live.group, details])
    parent.traverse((o) => {
      if (!o.isMesh) return;
      const m = o.material;
      if (converted.has(m)) return;
      converted.add(m);
      m.onBeforeCompile = (s) => {
        s.uniforms.sunMap = u.shmap;
        s.uniforms.sunProj = u.lightmat;
        s.vertexShader =
          'varying vec3 globalPoint;\n' +
          s.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\n globalPoint=(modelMatrix*vec4(transformed,1.)).xyz;',
          );
        s.fragmentShader =
          'varying vec3 globalPoint;uniform sampler2D sunMap;uniform mat4 sunProj;\n' +
          s.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
        vec3 qLight=(sunProj*vec4(globalPoint,1.)).xyz*.5+.5;
        float lit=0.;
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)lit+=step(qLight.z-.00044,texture2D(sunMap,qLight.xy+vec2(float(i),float(j))*.00038).r)/9.;
        lit=mix(lit,.85,smoothstep(.414,.499,max(abs(qLight.x-.5),abs(qLight.y-.5))));
        outgoingLight=mix(vec3(.805,.853,.88),sRGBTransferOETF(vec4(outgoingLight,1.)).rgb*mix(vec3(.62,.665,.72),vec3(1.),lit),exp(-.0012*length(cameraPosition-globalPoint)));
        #include <opaque_fragment>
      `,
          );
      };
    });
  function dynamic(t, x, y) {
    live.update(t, x, y);
    for (const a of live.actors) {
      const o = a.shadow;
      o.visible = a.root.visible;
      if (!o.visible) continue;
      o.position.copy(a.root.position);
      o.position.z += a.vehicle ? 0.017 : 0.021;
      o.rotation.set(0, a.root.rotation.y, a.root.rotation.z, 'ZYX');
    }
    const target = new T.Vector3(x, y, 1);
    mc.position.copy(target).addScaledVector(sun, 63);
    mc.lookAt(target);
    mc.updateMatrixWorld();
    u.mobileMatrix.value.multiplyMatrices(mc.projectionMatrix, mc.matrixWorldInverse);
    movingScene.add(live.group);
    gl.setRenderTarget(movingMap);
    gl.render(movingScene, mc);
    gl.setRenderTarget(null);
    scene.add(live.group);
    u.mobileDepth.value = movingMap.depthTexture;
  }
  const post = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2),
    frame = depth(2, 2);
  frame.samples = lite ? 0 : Math.min(4, gl.capabilities.maxSamples);
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: {
        img: { value: frame.texture },
        zbuf: { value: frame.depthTexture },
        px: { value: new T.Vector2() },
        lens: { value: 0.001 },
      },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: screen,
    }),
  );
  post.add(quad);
  let low = lite,
    lastMode = -1,
    lastX = 9999,
    lastY = 9999;
  function size(mode = false) {
    const w = innerWidth,
      h = innerHeight,
      ratio = Math.min(
        mode ? 2 : low ? 1.1 : 1.65,
        devicePixelRatio,
        Math.sqrt((mode ? 4100000 : low ? 995000 : 2590000) / (w * h)),
      );
    const a = Math.round(w * ratio),
      b = Math.round(h * ratio);
    cam.aspect = w / h;
    gl.setSize(a, b, false);
    lastMode = +mode;
    if (!mode) {
      frame.setSize(a, b);
      quad.material.uniforms.px.value.set(1 / a, 1 / b);
    }
  }
  function cast(x, y) {
    let target = new T.Vector3(x, y, 3);
    lcam.up.set(0, 0, 1);
    lcam.position.copy(target).addScaledVector(sun, 123);
    lcam.lookAt(target);
    lcam.updateMatrixWorld();
    u.lightmat.value.multiplyMatrices(lcam.projectionMatrix, lcam.matrixWorldInverse);
    footShadows.visible = ball.visible = live.group.visible = false;
    u.writing.value = true;
    u.shmap.value = null;
    gl.setRenderTarget(sunRT);
    gl.render(scene, lcam);
    gl.setRenderTarget(null);
    u.shmap.value = sunRT.depthTexture;
    u.writing.value = false;
    footShadows.visible = ball.visible = live.group.visible = true;
    lastX = x;
    lastY = y;
  }
  // 全景使用球面贴图。步行时绘制几何模型，再做屏幕空间后处理。
  function draw(p, pano) {
    if (+pano !== lastMode) size(pano);
    const { x, y, z, yaw, pitch, fov } = p;
    cam.position.set(x, y, z);
    cam.rotation.set(Math.PI * 0.5 + pitch, 0, -yaw, 'ZXY');
    cam.fov =
      cam.aspect < 1
        ? Math.min(
            108,
            (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * Math.min(1.72, 1 / cam.aspect)),
          )
        : fov;
    cam.updateProjectionMatrix();
    if (pano) {
      gl.render(pan, cam);
      return;
    }
    if (!p.scene) {
      detailTiles(x, y, z);
      grow(x, y, z);
      dynamic(u.time.value, x, y);
      let m = Infinity;
      for (let pr of probes) {
        let dist = (x - pr.x) ** 2 + (y - pr.y) ** 2;
        if (dist < m) {
          m = dist;
          u.probe.value = pr.tex;
          u.bearing.value = pr.yaw;
        }
      }
      if ((x - lastX) ** 2 + (y - lastY) ** 2 > 150) cast(x, y);
    }
    quad.material.uniforms.lens.value = (2 * Math.tan((fov * Math.PI) / 360)) / frame.height;
    gl.setRenderTarget(frame);
    gl.render(p.scene || scene, cam);
    gl.setRenderTarget(null);
    gl.render(post, ortho);
  }
  let ticket = 0;
  async function picture(id, before) {
    let num = ++ticket;
    if (!id) return;
    let tex = await loader.loadAsync('data:image/jpeg;base64,' + data.panos[id]);
    if (ticket != num) {
      tex.dispose();
      return false;
    }
    if (before) before();
    let slot = globe.material.uniforms.tex;
    if (slot.value) slot.value.dispose();
    tex.wrapS = T.RepeatWrapping;
    tex.anisotropy = 4;
    slot.value = tex;
    return true;
  }
  return {
    draw,
    time(t) {
      u.time.value = t;
    },
    size,
    picture,
    get low() {
      return low;
    },
    quality() {
      low = !low;
      frame.samples = low ? 0 : Math.min(4, gl.capabilities.maxSamples);
      frame.dispose();
      size(false);
    },
  };
}
