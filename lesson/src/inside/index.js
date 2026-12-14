import * as T from 'three';
import encoded from './mesh.js';
import {exhibits} from './stories.js';
export {exhibits};
const cam = {
  143: [2.95, 0.15, 1.526, -0.750708, -0.606081, -0.262874],
  142: [0.33, -3.25, 1.41, -0.213526, 0.954863, -0.206503],
  "15": [
    -2.22,
    -12.644,
    1.562,
    0.312468,
    0.949319,
    -0.034027
  ],
  "16": [
    2.627,
    -3.079,
    1.615,
    -0.426519,
    -0.904127,
    -0.025219
  ],
  "17": [
    -0.025,
    -12.85,
    1.485,
    0.016067,
    0.999848,
    -0.006702
  ],
  "18": [
    -0.71,
    -6.87,
    1.54,
    0.062358,
    0.995193,
    0.075518
  ],
  "19": [
    -5.25,
    -6.51,
    1.84,
    0.528491,
    0.848909,
    -0.00712
  ],
  "20": [
    1.047,
    5.36,
    1.61,
    -0.498753,
    -0.866498,
    -0.020654
  ],
  "40": [
    -0.549,
    -3.741,
    1.557,
    0.03527,
    0.998715,
    -0.036386
  ],
  "41": [
    2.933,
    -3.477,
    1.49,
    -0.79843,
    0.598872,
    -0.062141
  ],
  "42": [
    -1.662,
    -3.316,
    1.407,
    0.693832,
    0.711944,
    -0.108324
  ],
  "43": [
    2.974,
    -3.726,
    1.64,
    -0.494468,
    0.868124,
    -0.043147
  ]
};
const layerOf = (i) => ({ 15: 0, 16: 0, 17: 0, 18: 3, 19: 3, 20: 3, 40: 4, 41: 4, 42: 5, 43: 5, 142: 5, 143: 5 })[i];
export function createRooms() {
  let worldData = false;
  const world = Array.from({ length: 6 }, () => new T.Scene());
  const material = (glass, layer) =>
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms:{ room:{value:layer} },
      transparent: glass,
      depthWrite: !glass,
      forceSinglePass: true,
      vertexShader: `
attribute vec4 srgb;
varying vec4 shade;
varying vec3 pos;
void main(){
 vec4 q=vec4(position,1.);
 #ifdef USE_INSTANCING
  q=instanceMatrix*q;
 #endif
 vec4 wp=modelMatrix*q;pos=wp.xyz;shade=srgb;
 gl_Position=projectionMatrix*viewMatrix*wp;
}`,
      fragmentShader: `
uniform float room;
varying vec4 shade;
varying vec3 pos;
void main(){
 vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));vec3 v=cameraPosition-pos;float d=length(v);v/=d;
 // Broad overhead bounce and soft side light. Input colours have already
 // been converted to sRGB by the Blender exporter.
 float lit=clamp(shade.a*2.65,0.,1.);
 vec3 P=pos+vec3(0.,room<1.?7.6:0.,0.);
 vec3 tint=room==4.?vec3(.77,.88,1.):vec3(1.,.88,.72);
 vec3 axis=vec3(.1,room==3.?3.8:0.,3.65)-P;
 vec3 dir=normalize(axis);
 float zen=clamp(.5+.5*n.z,0.,1.);
 float sky=.92+.078*zen-.18*smoothstep(.5,3.15,P.z);
 vec3 overhead=tint*.39*max(.0,dot(dir,n))/(1.+.031*dot(axis,axis));
 float side=max(0.,dot(n,normalize(vec3(-.82,-.46,.51))));
 float edge=smoothstep(1.8,room==3.?6.9:4.75,abs(P.x));
 vec3 fill=mix(vec3(.455,.49,.56),vec3(.68,.73,.77),zen)+vec3(.16,.19,.23)*side;
 vec3 irradiance=(fill+overhead)*sky*(1.-.31*edge);
 vec3 c=shade.rgb*(irradiance+vec3(.51,.46,.39)*lit)+vec3(.021,.017,.016);
 vec3 r=reflect(-v,n);
 float highlights=pow(max(.0,dot(r,dir)),18.)*.13;
 float gloss=pow(max(.0,dot(r,normalize(vec3(-.4,.45,1.)))),32.)*.057;
 float fresnel=pow(1.-max(.0,dot(n,v)),4.);
 c+=tint*highlights+vec3(.78,.89,1.)*(gloss+.066*fresnel);
 if(abs(n.z)>.98&&pos.z<1.45){
   c+=.009*sin(pos.x*2.)*cos(pos.y*2.1);
   c*=mix(.82,1.,smoothstep(.1,.78,pos.z));
 }
 c+=.018*vec3(.83,.99,1.);
 c=mix(c,vec3(.77,.848,.91),smoothstep(16.,95.,d)*.49);
 gl_FragColor=vec4(c,${glass ? '.115+.18*pow(1.-abs(dot(n,v)),3.)' : '1.'});
}`,
    });
  const solids = world.map((_,i) => material(false,i));
  const glass = world.map((_,i) => material(true,i));
  const blocks = {};
  const boundsList = [
    [-3.36, -13.67, 3.66, -1.7],
    null,
    null,
    [-6.5, -7.5, 6.5, 7.5],
    [-3.4, -4, 3.4, 4],
    [-5.3, -4.25, 5.3, 4.25],
  ];
  function extras(z) {
    const s = world[z];
    s.background = new T.Color(0xd5dce0).convertLinearToSRGB();
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const ctx = c.getContext('2d');
    const rr = boundsList[z];
    const bounds = [rr[0] - 0.27, rr[1] - 0.27, rr[2] - rr[0] + 0.54, rr[3] - rr[1] + 0.54];
    const [x0, y0, dx, dy] = bounds;
    for (const [a, b, e, f] of blocks[z]) {
      let x = ((a - x0) * 1024) / dx,
        y = ((y0 + dy - f) * 1024) / dy,
        ww = ((e - a) * 1024) / dx,
        hh = ((f - b) * 1024) / dy;
      ctx.fillStyle = '#18110b98';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#180e0ad9';
      ctx.fillRect(x, y, ww, hh);
      ctx.shadowBlur = 24;
      ctx.fillStyle = '#18110b5d';
      ctx.fillRect(x, y, ww, hh);
    }
    const sh = new T.Mesh(
      new T.PlaneGeometry(dx, dy),
      new T.MeshBasicMaterial({
        map: new T.CanvasTexture(c),
        transparent: true,
        opacity: 0.54,
        depthWrite: false,
      }),
    );
    sh.position.set(x0 + dx / 2, y0 + dy / 2, z === 1 ? 0.28 : 0.006);
    s.add(sh);
  }
  // 室内数据按需解码。前四字节为头部长度，接下来是网格目录与碰撞框。
  async function decode() {
    const compressed = Uint8Array.fromBase64 ? Uint8Array.fromBase64(encoded) : Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    const bf = await new Response(
      new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip')),
    ).arrayBuffer();
    const n = new DataView(bf).getUint32(0, true);
    const header = JSON.parse(new TextDecoder().decode(new Uint8Array(bf, 4, n)));
    Object.assign(blocks, header.obs);
    let ptr = 4 + Math.ceil(n / 4) * 4;
    for (const [z, nv, nf, ms] of header.mesh) {
      let co = new Int32Array(bf, ptr, nv * 3);
      ptr += nv * 12;
      let id = new Int32Array(bf, ptr, nf * 3);
      ptr += nf * 12;
      const rgba = new Uint32Array(bf, ptr, nf);
      ptr += nf * 4;
      let ng = 0;
      for (let i = 0; i < nf; i++) if (rgba[i] >>> 24 === 252) ng++;
      for (let gl = 0; gl <= 1; gl++) {
        let cnt = gl ? ng : nf - ng;
        if (!cnt) continue;
        const geom = new T.BufferGeometry(),
          v = new Float32Array(cnt * 9),
          col = new Uint32Array(cnt * 3);
        let k = 0;
        for (let i = 0; i < nf; i++) {
          if ((rgba[i] >>> 24 === 252) !== !!gl) continue;
          for (let j = 0; j < 3; j++) {
            const ix = id[3 * i + j] * 3;
            v[k * 3] = co[ix] * 0.0001;
            v[k * 3 + 1] = co[ix + 1] * 0.0001;
            v[k * 3 + 2] = co[ix + 2] * 0.0001;
            col[k] = rgba[i];
            k++;
          }
        }
        geom.setAttribute('position', new T.BufferAttribute(v, 3));
        geom.setAttribute('srgb', new T.BufferAttribute(new Uint8Array(col.buffer), 4, true));
        let m = new T.InstancedMesh(geom, gl ? glass[z] : solids[z], ms.length);
        ms.forEach((a, i) => m.setMatrixAt(i, new T.Matrix4().set(...a)));
        m.computeBoundingSphere();
        world[z].add(m);
      }
    }
    for (let z of [0, 3, 4, 5]) extras(z);
    worldData = true;
  }

  function can(layer, x, y) {
    let [x1, y1, x2, y2] = boundsList[layer];
    if (x < x1 + 0.131 || x > x2 - 0.131 || y < y1 + 0.131 || y > y2 - 0.131) return false;
    return !blocks[layer].some(
      ([x1, y1, x2, y2]) => x > x1 - 0.175 && x < x2 + 0.175 && y > y1 - 0.175 && y < y2 + 0.175,
    );
  }
  function slide(p, dx, dy) {
    const l = layerOf(p.id);
    let count = Math.ceil(Math.hypot(dx, dy) / 0.05);
    for (let j = 0; j < count; j++) {
      if (can(l, p.x + dx / count, p.y)) p.x += dx / count;
      if (can(l, p.x, p.y + dy / count)) p.y += dy / count;
    }
    return p;
  }
  // Control points in the same local Z-up frame as the Blender-derived mesh.
  // A dolly moves only within an aisle. Changing rooms requires a dissolve.
  const routes = {
    // x, y, z, yaw, pitch, vertical FOV
    18: [[.09,-6.61,1.64,.01,.04,53],[-.04,-3.98,1.58,0,-.013,49],[.013,-1.72,1.58,0,-.02,46]],
    15: [[-2.20,-11.42,1.59,.48,-.15,54],[-2.18,-10.48,1.64,.66,-.18,49],[-2.04,-9.75,1.61,.78,-.19,46]],
    40: [[-.08,-3.53,1.65,.18,.16,56],[.69,-3.36,1.61,.13,.27,51],[1.27,-3.28,1.58,.015,.19,46]],
    42: [[ -1.45,-3.36,1.54,.51,-.165,47],[-1.16,-3.42,1.51,.40,-.234,45],[-1.02,-3.44,1.38,.33,-.19,43]],
    43: [[2.991,-3.31,1.66,-.635,-.09,52],[2.898,-2.63,1.62,-.94,-.18,48],[2.952,-2.08,1.51,-1.04,-.23,45]],
  };
  const fovs = {15:55,16:59,17:49,18:54,19:60,20:60,40:60,41:57,42:51,43:56,142:41,143:56};
  const poses = {};
  function prepare(){
    for(const e of exhibits){
      poses[e.id] = e.cameras.map(i => {
        const [x,y,z,a,b,c] = cam[i];
        const l=layerOf(i);
        if(!can(l,x,y)) throw new Error('室内机位受阻 '+i);
        return {id:e.id, scene:world[l], x,y,z, t:180, focus:4, yaw:Math.atan2(a,b)+(i===40?.18:0), pitch:Math.asin(c), fov:fovs[i]};
      });
    }
  }
  function get(id, viewIndex=0){
    if(!worldData) throw new Error('请先 await rooms.ready');
    const pose=poses[id]?.[viewIndex];
    if(!pose) throw new RangeError('室内机位不存在 '+id+'/'+viewIndex);
    return {...pose};
  }
  function track(id, u){
    const p=get(id);
    const [a,b,c]=routes[id];
    let s=Math.max(0,Math.min(u,1));
    s=s*s*(3-2*s);
    const t=1-s;
    for(const [i,k] of ['x','y','z','yaw','pitch','fov'].entries()){
      p[k]=t*t*t*p[k]+3*t*t*s*a[i]+3*t*s*s*b[i]+s*s*s*c[i];
    }
    return p;
  }
  const ready=decode().then(prepare);
  async function enter(id,viewIndex=0){
    await ready;
    return get(id,viewIndex);
  }
  return {ready,get,enter,track,slide,valid: p=>can(layerOf(p.id),p.x,p.y)};
}
