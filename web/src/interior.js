import * as T from 'three';
export const layerOf = (i) => ({ 15: 0, 16: 0, 17: 0, 18: 3, 19: 3, 20: 3, 40: 4, 41: 4, 42: 5, 43: 5 })[i];
export function interiors(data) {
  let worldData = false,
    loading = null,
    world = Array.from({ length: 6 }, () => new T.Scene());
  const material = (glass) =>
    new T.ShaderMaterial({
      side: T.DoubleSide,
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
varying vec4 shade;
varying vec3 pos;
void main(){
 vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));vec3 v=cameraPosition-pos;float d=length(v);v/=d;
 float diffuse=.83+.102*n.z+.095*dot(n,normalize(vec3(-.45,-.71,.55)))+.072*abs(dot(n,v));
 float lit=clamp(shade.a*2.65,0.,1.);
 vec3 c=shade.rgb*(diffuse+lit*.34)+vec3(.012);
 float sp=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.14,.45,1.)))),24.);
 c+=sp*.053;
 if(abs(n.z)>.98&&pos.z<1.45)c+=.014*sin(pos.x*2.)*cos(pos.y*2.1);
 c*=1.-.04*min(1.,abs(n.z)*abs(pos.z-1.4));
 c=mix(c,vec3(.77,.848,.91),smoothstep(20.,127.,d)*.69);
 gl_FragColor=vec4(c,${glass ? '.115+.18*pow(1.-abs(dot(n,v)),3.)' : '1.'});
}`,
    });
  const solids = material(false),
    glass = material(true);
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
    const raw = atob(data.inside);
    delete data.inside;
    const compressed = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) compressed[i] = raw.charCodeAt(i);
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
        let m = new T.InstancedMesh(geom, gl ? glass : solids, ms.length);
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
  function slide(i, p, dx, dy) {
    let l = layerOf(i);
    let count = Math.ceil(Math.hypot(dx, dy) / 0.05);
    for (let j = 0; j < count; j++) {
      if (can(l, p.x + dx / count, p.y)) p.x += dx / count;
      if (can(l, p.x, p.y + dy / count)) p.y += dy / count;
    }
  }
  async function enter(i) {
    if (!worldData) {
      if (!loading) loading = decode();
      await loading;
    }
    const l = layerOf(i);
    let [, x, y] = data.cam[i];
    if (!can(l, x, y)) {
      outer: for (let radius = 0.02; radius < 2; radius += 0.025)
        for (let j = 0; j < 24; j++) {
          let u = x + Math.sin((Math.PI * j) / 12) * radius,
            v = y + Math.cos((Math.PI * j) / 12) * radius;
          if (can(l, u, v)) {
            x = u;
            y = v;
            break outer;
          }
        }
    }
    if (!can(l, x, y)) throw Error('No floor');
    return { x, y, z: 1.573, scene: world[l] };
  }
  return { enter, slide };
}
