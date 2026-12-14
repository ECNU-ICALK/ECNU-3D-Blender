import {ensemble} from './river/procession.js';
import {parkingDetail} from './coachwork.js';
import {graduates,welcome} from './sets/memory.js'
import {gateInfo} from './gate.js'
import {buildNew} from './new.js';
import {buildGate} from './gate.js';
import {plantState} from './land.js';
import { populate } from './life';
import { groundDetails } from './groundDetails';
import { makeFacades } from './facades';
import { foliage, buildTree, distantTree } from './foliage';
import * as T from 'three';
import { vert, frag, screen } from './surface';
export const unpack = async (s) => {
  const b = s instanceof Uint8Array ? s : Uint8Array.fromBase64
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
// 顶点以毫米为单位分块存放，先加原点偏移，再转为米。
function loadWorld(b, parts, mat, scene) {
  const fine = [], ordinary = [];
  const get = reader(b);
  for (let [index,a] of parts.entries()) {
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
    tile.userData.lot=index;tile.userData.key=a[8]; (a[7]?fine:ordinary).push(tile);
  }
  let old=-1;
  return (x,y,z,era,eras,pick) => {
    let stamp = era+'_'+pick;
    const allowed = (item) => eras[item.userData.key].includes(era) && !(pick===1 && item.userData.key==='116940017');
    if (old!==stamp) { for(const item of ordinary)item.visible=allowed(item);old=stamp }
    for (const item of fine) {
      const { center, radius } = item.geometry.boundingSphere;
      item.visible = pick!==2 && allowed(item) && (center.x - x) ** 2 + (center.y - y) ** 2 < (176 + radius + z) ** 2;
    }
  };
}
// 复用树种网格和实例矩阵，根据距离切换树叶密度。
// Correspond to the six camera-clearance entries in model/history/lesson.py.
// Only the crowns in the stated model epochs are affected. Trunks keep their positions.
const clearances = [
  [1951,266.9017,135.3932,0.49,0.40], [1956,-18.7567,-49.5233,0.58,0.54],
  [1984,-18.7567,-49.5233,0.48,0.46], [1984,-18.3423,-59.0780,0.22,0.72],
  [1984,-133.4298,-60.9923,0.59,0.54], [1984,-140.7468,-62.8956,0.68,0.73]
]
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
      const g = buildTree(t, w, q, colors, step, makeGeom);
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
      items.push({m,x,y,kind,h:t[7]*sz});
      if (kind != 2) ground(x, y, Math.max(0.13, rad * Math.max(sx, sy) + 0.035),kind);
    }
    const type=t[0].includes('水杉')?'水杉':t[0].includes('垂柳')?'垂柳':'other';
    groups.push({ trees: items, list: groupsL, kind, type });
  }
  const far={};
  for(const type of ['other','水杉','垂柳']){
    const capacity=groups.reduce((n,g)=>n+(g.type===type?g.trees.length:0),0);
    const ob=far[type]=new T.InstancedMesh(distantTree(makeGeom,type),mat,Math.max(1,capacity));
    ob.frustumCulled=false; ob.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(ob)
  }
  let skyHeight = -1000,
    ox = -1000,
    oy = -1000;
  const matrix=new T.Matrix4(), v=new T.Vector3();
  let prev=-1;
  return function update(x,y,z,era) {
    if (prev===era && Math.abs(z - skyHeight) < 8 && (x - ox) ** 2 + (y - oy) ** 2 < 24) return;
    skyHeight = z;prev=era;
    ox = x;
    oy = y;
    for(const ob of Object.values(far))ob.count=0;
    for(const group of groups){
      const farTrees=far[group.type];
      const { list, trees, kind } = group;
      for (let o of list) o.count = 0;
      for (let t of trees) {
        const d2 = (x - t.x) ** 2 + (y - t.y) ** 2;
        if (d2 > (kind === 2 ? (lite ? 1900 : 4096) : (lite ? 5700 : 14700) + Math.min(z * z * 2.3, 23100)))
          {
           if(kind!==2&&d2<(z>80?1850000:125000)){
            let sc=plantState(t.x,t.y,kind,era)*t.h;
            if(sc>.6)farTrees.setMatrixAt(farTrees.count++,matrix.makeRotationZ(t.x*7).scale(v.set(sc*(1+.15*Math.sin(t.y)),sc*(1+.13*Math.cos(t.x)),sc)).setPosition(t.x,t.y,.02))
           }continue;
          }
        let ob = list[d2 < (kind == 2 ? 380 : lite ? 590 : 1350) ? 0 : 1];
        let factor=plantState(t.x,t.y,kind,era);
        if (!factor)continue;
        if (!t.clearance) t.clearance=clearances.filter(([,x,y])=>Math.abs(x-t.x)<.02 && Math.abs(y-t.y)<.02)
        const crown=t.clearance.find(c=>c[0]===era)
        const w=factor*(crown?.[3]??1), h=factor*(crown?.[4]??1)
        ob.setMatrixAt(ob.count++, w===1&&h===1?t.m:matrix.copy(t.m).scale(v.set(w,w,h)));
      }
      for (let o of list) {
        o.instanceMatrix.needsUpdate = true;
        o.visible = !!o.count;
      }
    }
    for(const ob of Object.values(far)){ob.visible=ob.count>0; ob.instanceMatrix.needsUpdate=true}
  };
}
function mountSky(sky, material, scene) {
  const sphere = new T.Mesh(
    new T.SphereGeometry(1430, 60, 44),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { tex: { value: sky }, spin: { value: material ? 0.104 : 0.5 } },
      vertexShader:
        'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}',
      fragmentShader:
        'varying vec3 ray;uniform sampler2D tex; uniform float spin;void main(){vec3 u=normalize(ray);vec2 st=vec2(spin+atan(u.x,u.y)/6.283185307,.5+asin(u.z)/3.1415926536);vec3 rgb=texture2D(tex,st).rgb;gl_FragColor=vec4(mix(vec3(.811,.857,.889),rgb,smoothstep(-.14,.03,u.z)),1.);}',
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
    cam = new T.PerspectiveCamera(61, 1, 0.072, 1780);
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
  const side = lite ? 1536 : 2560;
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
      cut:{value:new T.Vector4()},door:{value:new T.Matrix4()},
      writing: { value: false },
    },
  });
  const u = mat.uniforms;
  u.year={value:2026};
  const gates=new T.Group();scene.add(gates);
  const keys=new Map(), newSchool=buildNew(); gates.add(newSchool);
  for(const [i,year] of [1930,1946,1951,1965,1975,1984,1995,2005,2015].entries()){
    const o=buildGate(year);o.visible=false;gates.add(o);keys.set(year,o)
  }
  let lastYear=0,lastPick=-1;
  function applyYear(era,pick) {
    if(era===lastYear && pick===lastPick)return;
    lastYear=era;lastPick=pick;lastX=9999;
    const gateKey=era===1956?1951:era;
    for(const [yr,g] of keys)g.visible=yr===gateKey
    newSchool.visible=era>=2026;details.visible=era>=2021 && pick!==1;
    u.year.value=era;
  }
  update('加载校舍与路面');
  const detailTiles = loadWorld(await unpack(data.mesh), data.chunks, mat, scene);
  data.mesh = '';
  const park=parkingDetail(scene,mat);
  update('种植沿途林木');
  let grow = loadTrees(await unpack(data.leaf), data.trees, ground, mat, scene, lite);
  data.leaf = '';
  update('布置校门、沿街建筑与校园人车');
  const live = populate(data, scene, sun, lite),
    details = makeFacades(ground,scene);
  details.add(groundDetails(mat));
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
  const dress=(parent,porch=false)=>parent.traverse((o) => {
      if (!o.isMesh || Array.isArray(o.material)) return;
      const m = o.material;
      if (converted.has(m)||m===mat) return;
      converted.add(m);
      const stoneFinish=parent===gates&&Object.hasOwn(m,'onBeforeCompile')?m.onBeforeCompile:null
      if(stoneFinish)m.customProgramCacheKey=()=>"gate-finish"
      else if(porch)m.customProgramCacheKey=()=>"porch-fill"
      m.onBeforeCompile = (s) => {
        if(stoneFinish){
         stoneFinish(s)
         s.uniforms.castDepth=u.mobileDepth
         s.uniforms.castMatrix=u.mobileMatrix
         s.fragmentShader='uniform sampler2D castDepth; uniform mat4 castMatrix;\n'+s.fragmentShader
        }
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
        // Compare on the receiving plane so oblique faces do not shadow themselves.
        vec3 ng=cross(dFdx(qLight),dFdy(qLight));
        vec2 slope=clamp(-ng.xy*sign(ng.z)/max(abs(ng.z),1.e-15),vec2(-2.2),vec2(2.2));
        vec2 grid=vec2(textureSize(sunMap,0));
        vec2 mid=floor(qLight.xy*grid)+.5;
        float lit=0.,totalWeight=0.;
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
          vec2 tap=(mid+vec2(float(i),float(j)))/grid;
          vec2 diff=tap-qLight.xy;
          vec2 falloff=max(vec2(0.),1.5-abs(diff*grid));
          float weight=falloff.x*falloff.y;
          float refDepth=qLight.z+dot(slope,diff);
          lit+=weight*smoothstep(-.00052,-.00017,texture2D(sunMap,tap).r-refDepth);
          totalWeight+=weight;
        }
        lit/=max(totalWeight,.01);
        ${stoneFinish?`
        if(gateLocal.z<.14){
          vec3 uvp=(castMatrix*vec4(globalPoint,1.)).xyz*.5+.5;
          if(all(lessThan(abs(uvp.xy-.5),vec2(.49)))){
           float shade=0.;
           vec2 texel=1./vec2(textureSize(castDepth,0));
           for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
            shade+=step(uvp.z-.00016,texture2D(castDepth,uvp.xy+vec2(float(i),float(j))*texel).r)/9.;
           lit=min(lit,shade);
          }
        }`:''}
        lit=mix(lit,.85,smoothstep(.414,.499,max(abs(qLight.x-.5),abs(qLight.y-.5))));
        outgoingLight=mix(vec3(.805,.853,.88),sRGBTransferOETF(vec4(outgoingLight,1.)).rgb*mix(vec3(${porch?".85,.89,.95":".62,.665,.72"}),vec3(1.),lit),exp(-.0012*length(cameraPosition-globalPoint)));
        #include <opaque_fragment>
      `,
          );
      };
    });
  for(const o of [live.group,details,gates])dress(o)
  let memory=null
  function tableau(mode){
   if(memory){
    scene.remove(memory)
    memory.traverse(o=>{if(o.isMesh){converted.delete(o.material);o.geometry.dispose();o.material.dispose()}})
    memory=null;lastX=9999
   }
   if(!mode)return
   const gate=mode===1952
   const base=gateInfo(1951)
   const x=gate?base.x:-17.90, y=gate?base.y:-61.41, rot=gate?Math.PI/2+.286:Math.PI+.268
   const loc=(a,b)=>[x+a*Math.cos(rot)-b*Math.sin(rot),y+a*Math.sin(rot)+b*Math.cos(rot)]
   memory=gate?welcome(true):graduates(true)
   memory.rotation.z=rot;memory.position.set(x,y,.071)
   memory.userData.era=gate?1951:1956
   const people=[]
   memory.traverse(o=>{
    if(o.userData.figure)people.push(loc(o.position.x,o.position.y))
    if(o.isMesh)o.material=o.material.clone()
   })
   dress(memory,!gate);scene.add(memory);lastX=9999
   const [a,b]=gate?loc(-2.89,-10.55):loc(0,-10.65),[c,d]=loc(0,0)
   return {camera:['',a,b,c,d,gate?-.003:.014,0,gate?39:37],people}
  }
  let train,story=-1
  const sun0=sun.clone(),stageLights=scene.children.filter(o=>o.isDirectionalLight)
  const rim=new T.DirectionalLight(0xffd19b,1.26);rim.position.set(-6,1,4);rim.visible=false;scene.add(rim)
  const bounce=new T.DirectionalLight(0xffe3bf,1.18);bounce.visible=false;scene.add(bounce)
  function dynamic(t,x,y,movie){
    bounce.visible=!!movie
    if(movie)bounce.position.set(x-movie.hero.x-.4,y-movie.hero.y+1,1.65)
    if(movie&&!train){
      train=ensemble(live.group,dress,lite)
      footShadows.add(train.feet)
    }
    train?.move(movie)
    const phase=movie?movie.idx:-1
    if(phase!==story){
      story=phase;lastX=9999
      if(movie){
       const directions=[[-.56,-.67,.57],[-.38,-.74,.68],[.39,.68,.77],[-.68,.25,.52],[.2,-.76,.56],[.52,.49,.76],[-.5,-.7,.64],[-.39,.76,.63]]
       sun.set(...directions[phase]).normalize()
      }else sun.copy(sun0)
      for(const lamp of stageLights)lamp.position.copy(sun)
      rim.visible=!!movie
    }
    live.update(movie?2.77+t:t,x,y);
    for(let [i,a] of live.actors.entries()){
      if(movie && (!a.vehicle || movie.t>2.58) || lastYear<1975 || (a.vehicle && lastYear<2015) || (a.kind==='jog' && lastYear<2005) ||
        (lastYear<1995 && (i%3!==0 || a.root.position.x>369 || a.root.position.x<0)) ||
        (lastYear<2021 && a.root.position.x>374 && !a.vehicle))a.root.visible=false;
    }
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
    past = new T.WebGLRenderTarget(2,2,{depthBuffer:false}),frame = depth(2, 2);
  frame.samples = lite ? 0 : Math.min(2, gl.capabilities.maxSamples);
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: {
        img: { value: frame.texture },printFilm:{value:new T.Vector4()},
        zbuf: { value: frame.depthTexture },
        px: { value: new T.Vector2() },
        past:{value:null},dissolve:{value:1},cinema:{value:new T.Vector4()},near:{value:.11},lens: { value: 0.001 },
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
  function size(mode = false, custom = null) {
    const w = custom?.[0] ?? innerWidth,
      h = custom?.[1] ?? innerHeight,
      ratio = Math.min(
        mode ? 2 : low ? 1.1 : 1.65,
        devicePixelRatio,
        Math.sqrt((mode ? 4100000 : low ? 995000 : 2970000) / (w * h)),
      );
    const a = Math.round(w * ratio),
      b = Math.round(h * ratio);
    cam.aspect = w / h;
    gl.setSize(a, b, false);
    lastMode = +mode;
    if (!mode) {
      frame.setSize(a, b);past.setSize(a,b);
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
  function draw(p, pano=false) {
    const layer=p.venue
    if(layer){
      u.cut.value.copy(layer.hole)
      u.door.value.copy(layer.inverse)
    }else u.cut.value.x=0
    const shot=quad.material.uniforms.cinema.value
    shot.set(p.focus||0,p.aperture||layer?.deep||0,p.t||0,lite?1:0)
    quad.material.uniforms.printFilm.value.set(p.hero?1:0,p.atmosphere||0,p.idx??0,p.t?Math.floor(p.t*24):0)
    if (+pano !== lastMode) size(pano);
    const { x, y, z, yaw, pitch, fov } = p;
    cam.near=layer?.deep>.1?.032:z>80?1.75:z>10?.45:.11;quad.material.uniforms.near.value=cam.near;cam.position.set(x,y,z);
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
    if (!p.scene&&!layer?.inside) {
      let era=p.year||2026, key=p.pick||0;
      if(memory)memory.visible=era===memory.userData.era
      applyYear(era,key);detailTiles(x,y,z,era,data.eras,key);grow(x,y,z,era);park(x,y,z,era);
      dynamic(u.time.value,x,y,p.hero?p:null);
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
    if(!layer?.inside)gl.render(p.scene || scene, cam);
    if(layer){
      gl.autoClear=false
      if(layer.inside)gl.clear(true,true,false)
      const c=layer.cam
      c.fov=cam.fov;c.aspect=cam.aspect;c.near=cam.near;c.updateProjectionMatrix()
      gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap
      gl.shadowMap.autoUpdate=false;gl.shadowMap.needsUpdate=layer.shadowRefresh
      gl.render(layer.scene,c)
      gl.shadowMap.enabled=false;gl.autoClear=true
    }
    quad.material.uniforms.past.value=p.dissolve!=null?past.texture:null
    quad.material.uniforms.dissolve.value=p.dissolve??1
    gl.setRenderTarget(p.save?past:null)
    gl.render(post, ortho)
    if(p.save)gl.setRenderTarget(null)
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
    draw,gl,scene,cam,tableau,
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
      frame.samples = low ? 0 : Math.min(2, gl.capabilities.maxSamples);
      frame.dispose();
      size(false);
    },
  };
}
