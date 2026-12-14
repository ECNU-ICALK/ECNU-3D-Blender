// Procedural foliage atlas. R is leaf lightness, G stores the relief of veins.
// Tree silhouettes come from the planted 3D branches, never camera-facing sprites.
import * as T from 'three';
export function foliage(r) {
  const c = document.createElement('canvas'),
    w = 512;
  c.width = w * 4;
  c.height = w * 2;
  const g = c.getContext('2d');
  function line(x, y, u, v, k, paint = '#907766') {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    g.strokeStyle = paint;
    g.lineWidth = k;
    g.stroke();
  }
  function blade(type, x, y, a, size) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.scale(size, size * (0.73 + r() * 0.39));
    const hue = 109 + 140 * r();
    g.beginPath();
    g.moveTo(0, 0);
    if (type === 0 || type === 5) {
      const l = type === 0 ? 0.63 : 0.52;
      for (let [u, v] of [
        [0.07, -0.18],
        [-0.08, -0.29],
        [0.21, -0.32],
        [0.13, -l],
        [0.34, -0.48],
        [0.39, -0.58],
        [0.45, -0.34],
        [0.54, -0.29],
        [0.75, -0.33],
        [0.7, -0.19],
        [1, 0],
        [0.72, 0.16],
        [0.74, 0.28],
        [0.56, 0.25],
        [0.41, 0.35],
        [0.29, 0.57],
        [0.25, 0.49],
        [0.09, l],
        [0.14, 0.34],
        [-0.08, 0.29],
        [0.1, 0.18],
      ])
        g.lineTo(u + (r() - 0.5) * 0.038, v);
    } else if (type === 3) {
      g.lineTo(0.49, -0.65);
      g.quadraticCurveTo(0.85, -0.55, 1, -0.09);
      g.lineTo(0.83, 0);
      g.lineTo(0.97, 0.06);
      g.quadraticCurveTo(0.87, 0.47, 0.4, 0.61);
    } else {
      const k = type === 2 ? 0.065 : type === 4 ? 0.113 : type === 6 ? 0.249 : 0.29;
      for (let s of [-1, 1])
        for (let i = 0; i <= 24; i++) {
          const f = s === -1 ? i / 24 : 1 - i / 24;
          g.lineTo(f, s * k * Math.sin(f ** 0.86 * Math.PI) ** 0.84 * (type === 6 && i % 2 ? 0.86 : 1));
        }
    }
    g.closePath();
    // Per-leaf translucence, with a shaded root and paler tip.
    const tint=g.createLinearGradient(.06,-.27,.72,.38);
    tint.addColorStop(0,'rgb('+Math.round(hue*.74)+',90,92)');
    tint.addColorStop(.43,'rgb('+Math.round(hue*.94)+',124,108)');
    tint.addColorStop(.52,'rgb('+Math.round(hue*1.06)+',143,98)');
    tint.addColorStop(1,'rgb('+Math.round(hue*1.19)+',176,109)');
    g.fillStyle=tint;
    g.fill();
    g.save();
    g.clip();
    line(-0.02, 0, 0.985, 0, 0.022, '#edffc8');
    if (type !== 2) {
      for (let k of [-1, 1])
        for (let j = 0; j < 4; j++)
          if (type === 0 || type === 3 || type === 5)
            line(0.0, 0, 1, k * (0.28 + j * 0.33), 0.016, '#d2e7ab');
          else line(0.08 + j * 0.165, 0, 0.44 + j * 0.17, 0.27 * k, 0.014, '#dbea9b');
    }
    g.restore();
    g.restore();
  }
  for (let k = 0; k < 8; k++) {
    g.save();
    g.translate((k % 4) * w, Math.floor(k / 4) * w);
    g.beginPath();
    g.rect(4, 4, 504, 504);
    g.clip();
    // More leaf cover at the distant mip levels, without a solid outer edge.
    if(k===7){
      for(let i=0;i<222;i++){
        const a=tau*r(),rad=151*r()**.55;
        blade(7,256+Math.cos(a)*rad,245+Math.sin(a)*rad,a+r()-.5,33+49*r());
      }
    }
    line(250, 3, 263, 441, 5.2);
    for (let j = 0; j < 14; j++) {
      const side = j % 2 ? 1 : -1,
        h = 15 + j * 25.2,
        dx = side * (105 + 88 * r()) * (1 - 0.27 * (j / 14) ** 4),
        dy = 56 + 65 * r();
      line(250 + j, h, 250 + j + dx, h + dy, 3.2);
      const n = k === 2 ? 33 : k === 4 ? 15 : k===0 ? 10 : 9;
      for (let m = 0; m < n; m++) {
        const f = (m + 0.6) / n,
          a = Math.atan2(dy, dx) + (m % 2 ? 1 : -1) * (0.5 + 0.68 * r());
        const size = (k === 2 ? 39 : k === 4 ? 85 : k === 0 ? 39 : 55) * (0.47 + 0.98 * r());
        blade(k, 250 + j + dx * f, h + dy * f, a, size);
      }
    }
    g.restore();
  }
  const tex = new T.CanvasTexture(c);
  tex.flipY = false;
  tex.anisotropy = 4;
  return tex;
}

// All geometry below is shared by the existing instances. The branch scaffold,
// position, scale, period and camera clearances still come from the Blender data.
const tau=2*Math.PI
function randomFor(s){
  let n=s>>>0
  return ()=> (n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296
}
const mix=(a,b,u)=>a.map((x,k)=>x+(b[k]-x)*u)
const add=(a,b,u=1)=>a.map((x,k)=>x+b[k]*u)
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
const unit=a=>a.map(x=>x/(Math.hypot(...a)||1))
const shade=(c,s,t=0)=>[c[0]*(s+t),c[1]*s,c[2]*(s-t*.43)]
const clamp=x=>Math.max(0,Math.min(1,x))
function plantMesh(makeGeom){
  const p=[],paint=[],uv=[]
  const byte=x=>Math.min(255,Math.max(0,Math.round(x)))
  function vertex(a,c,k,u=0,v=0){
    p.push(a[0],a[1],a[2]);paint.push(byte(c[0]),byte(c[1]),byte(c[2]),k);uv.push(byte(u),byte(v))
  }
  // A tapered branch with a real cross section, also used for thin rootlets.
  function limb(a,b,r,s,c,k=13,faces=3){
    const d=unit(sub(b,a)),x=unit(cross(d,Math.abs(d[2])<.8?[0,0,1]:[1,0,0])),y=cross(d,x)
    const ring=i=>add(x.map(z=>z*Math.cos(i*tau/faces)),y,Math.sin(i*tau/faces))
    let m=add(a,x,r),n=add(b,x,s)
    const low=shade(c,.88)
    for(let i=1;i<=faces;i++){
      const h=ring(i),u=add(a,h,r),v=add(b,h,s)
      vertex(m,low,k);vertex(u,low,k);vertex(v,c,k)
      vertex(m,low,k);vertex(v,c,k);vertex(n,c,k)
      m=u;n=v
    }
  }
  // Each spray is folded diagonally and tipped towards its growing end.
  function spray(a,b,c,d,t,col,flip){
    const u=63.75*(t%4), v=(t>>2)*127.5
    const u0=u+(flip?62.6:1.15),u1=u+(flip?1.15:62.6)
    const lo=shade(col,.84,-.038),hi=shade(col,1.05,.018)
    vertex(a,lo,12,u0,v+1.9);vertex(b,lo,12,u1,v+1.9);vertex(c,hi,12,u1,v+125.6)
    vertex(c,hi,12,u1,v+125.6);vertex(d,hi,12,u0,v+125.6);vertex(a,lo,12,u0,v+1.9)
  }
  return {vertex,limb,spray,done:()=>makeGeom(new Float32Array(p),new Uint8Array(paint),new Uint8Array(uv))}
}
function species(name){
  return ['悬铃木','香樟','水杉','银杏','垂柳','枫香','榉树'].findIndex(word=>name.includes(word))
}
export function buildTree(t,w,q,colors,step,makeGeom){
  const [name,kind,,nw,nq,pal,radius,H]=t
  const mesh=plantMesh(makeGeom),r=randomFor(Math.floor(H*912013)),fine=step<=3
  const type=Math.max(0,species(name)),wood=type===0?14:13
  const point=(arr,i)=>[arr[i]*.001,arr[i+1]*.001,arr[i+2]*.001]
  const anchors=[]
  for(let i=0;i<nw*9;i+=3){
    const v=point(w,i)
    // The full broadleaf scaffold consists of a trunk with buttresses and nine
    // limbs. Re-sweep only its thickest triangular shafts through the original
    // attachment points. This leaves the trunk and all outer fork sockets intact.
    const offset=i/9-88,section=Math.floor(offset/49)
    if(fine&&nw===529&&offset>=0&&offset-section*49<18)continue
    mesh.vertex(v,pal[0],wood)
    if(fine&&i%18===0&&v[2]>.28*H)anchors.push(v)
  }
  if(fine&&nw===529){
    const ring=(index,upper)=>{
      const p0=9*index+(upper?6:0)
      const a=point(w,p0),b=point(w,p0+18),c=point(w,p0+36)
      const center=mix(mix(a,b,.5),c,1/3)
      return {p:center,r:Math.hypot(...sub(a,center))}
    }
    for(let i=0;i<9;i++){
      const trunk=88+i*49
      const branch=[ring(trunk,false),ring(trunk,true),ring(trunk+6,true),ring(trunk+12,true)]
      const axis=unit(sub(branch[1].p,branch[0].p)),lateral=unit(cross(axis,[0,0,1]))
      const sweep=(r()-.5)*.48
      const knots=[]
      for(let j=0;j<3;j++){
        const a=branch[j],b=branch[j+1]
        knots.push(a)
        if(j===0){
          const bow=add(mix(a.p,b.p,.32),lateral,sweep*.62)
          bow[2]+=.075
          knots.push({p:bow,r:a.r*.97})
        }
        const mid=add(mix(a.p,b.p,j===0?.68:.52),lateral,j===0?sweep:r()*.092-.046)
        mid[2]+=(r()-.4)*.16
        knots.push({p:mid,r:b.r+(a.r-b.r)*.29})
      }
      knots.push(branch[3])
      let prev
      for(let j=0;j<knots.length;j++){
        const {p,r:radius}=knots[j]
        const z=unit(sub(knots[Math.min(j+1,knots.length-1)].p,knots[Math.max(0,j-1)].p))
        const x=unit(cross(z,lateral)),y=cross(z,x)
        const next=[]
        for(let k=0;k<6;k++){
          const a=k*tau/6,rad=radius*(.83+.22*r())
          next.push(add(add(p,x,Math.cos(a)*rad),y,Math.sin(a)*rad))
        }
        if(prev)for(let k=0;k<6;k++){
          const l=(k+1)%6
          for(const node of [prev[k],prev[l],next[l],prev[k],next[l],next[k]])
            mesh.vertex(node,pal[0],wood)
        }
        prev=next
        if(j>2)anchors.push(p)
      }
      // Fine side shoots occupy the shade between the main limbs and the canopy.
      const side=i%2===0?1:-1,p=knots[2].p
      const tip=add(add(p,lateral,side*(.28+.57*r())),axis,.43+.31*r())
      tip[2]+=.24
      const fork=add(mix(p,tip,.55),axis,.1)
      mesh.limb(p,fork,.034,.022,pal[0],13,4)
      mesh.limb(fork,tip,.022,.006,pal[0])
      const twin=add(add(fork,lateral,-side*.25),axis,.39)
      mesh.limb(fork,twin,.017,.004,pal[0])
      for(const end of [tip,twin]){
        const d=add(end,axis,.32)
        d[2]+=.18
        mesh.spray(add(end,lateral,-.16),add(end,lateral,.16),add(d,lateral,.16),add(d,lateral,-.16),type,pal[2],i%2)
      }
    }
  }
  if(fine&&nw){
    // Furrows from the stem base into the existing planting pit. Limit the
    // radius so the secondary rootlets cannot encroach on the walking lanes.
    for(let i=0;i<5;i++){
      const a=tau*(i+r()*.64)/5,h=[Math.cos(a)*radius,Math.sin(a)*radius,0]
      const P=u=>h.map(n=>n*u)
      const A=add(P(.86),[0,0,radius*(.83+r())])
      const M=add(P(1.46),[-h[1]*.15,h[0]*.15,.076])
      const Z=add(P(2.03+.35*r()),[-h[1]*.4,h[0]*.4,-.04])
      mesh.limb(A,M,radius*.39,radius*.17,shade(pal[0],.78),wood,4)
      mesh.limb(M,Z,radius*.18,.006,shade(pal[0],.95),wood)
    }
  }
  // Low, crossed turf rosettes are confined to existing shrub locations.
  if(kind===2&&fine){
    for(let i=0;i<7;i++){
      const a=i*2.4+.43*r(),u=Math.cos(a),v=Math.sin(a),radius=.37+.14*r()
      const start=[u*radius,v*radius,.006]
      const color=shade(pal[2],.79+r()*.39)
      for(let j=0;j<4;j++){
        const q=a+(r()-.5)*2.5,w=.009+r()*.014,h=.074+r()*.139
        const d=[-Math.sin(q)*w,Math.cos(q)*w,0]
        const tip=add(start,[Math.cos(q)*h*.46,Math.sin(q)*h*.46,h])
        mesh.vertex(sub(start,d),shade(color,.59),11)
        mesh.vertex(add(start,d),shade(color,.62),11)
        mesh.vertex(tip,shade(color,1.21),11)
      }
    }
  }
  const growth=step===1?.826:step===3?1.26:step===6?1.77:2.19
  const stalks=[]
  for(let i=0;i<nq;i+=step){
    // Stratified selection avoids aliasing a fixed leaf order on every limb.
    const index=Math.min(nq-1,i+Math.floor(r()*step)),j=12*index
    const v0=point(q,j),v1=point(q,j+3),v2=point(q,j+6),v3=point(q,j+9)
    const center=mix(v0,v2,.5)
    const d=sub(v1,v0),e=sub(v3,v0),n=unit(cross(d,e))
    const length=Math.hypot(...e)
    const k=growth*(.79+.36*r())*(kind===0?1.06:1)
    const fold=length*k*(.053+.130*r())*(r()>.5?-1:1)
    const tip=length*k*(r()-.5)*.29
    const a=add(mix(center,v0,k),n,fold)
    const b=mix(center,v1,k)
    const c=add(mix(center,v2,k),n,fold+tip)
    const h=add(mix(center,v3,k),n,tip)
    if(type===4||kind===2)for(const v of [a,b,c,h])v[2]=Math.max(.008,v[2])
    const open=clamp(center[2]/H),tone=.91+.19*open+.16*(r()-.5)
    const col=shade(pal[colors[index]],tone,.12*r()-.108)
    mesh.spray(a,b,c,h,type,col,r()>.5)
    if(fine&&anchors.length&&i%Math.max(step,step*Math.round(nq/(23*step)))===0)stalks.push([mix(a,b,.5),col])
  }
  for(const [tip,col] of stalks){
    // Grow the smaller forks from existing woody nodes, not from the sky.
    let base,dist=type===2?1.55:5.2
    for(const v of anchors){
      const d=(v[0]-tip[0])**2+(v[1]-tip[1])**2+(v[2]-tip[2])**2
      if(d<dist){dist=d;base=v}
    }
    if(!base||dist<.10)continue
    const bend=add(mix(base,tip,.53),[(r()-.5)*.23,(r()-.5)*.23,.04+r()*.08])
    mesh.limb(base,bend,.024,.013,pal[0])
    mesh.limb(bend,tip,.014,.004,pal[0])
    if(step===1){
      const end=add(bend,[(r()-.5)*.62,(r()-.5)*.62,.09+r()*.21])
      mesh.limb(bend,end,.009,.0024,pal[0])
      for(let i=0;i<4;i++){
        const a=tau*r(),u=[Math.cos(a),Math.sin(a),.85*r()-.44],v=[-u[1],u[0],.34]
        const start=mix(bend,end,(i+.76)*.25),L=(.052+.079*r())*(type===2?.56:1)
        const mid=add(start,u,L*.52),finish=add(start,u,L)
        const W=L*(type===4||type===2?.075:.29)
        for(const side of [-1,1]){
          const edge=add(mid,v,side*W)
          edge[2]+=L*.09
          mesh.vertex(start,shade(col,.8),11);mesh.vertex(edge,col,11);mesh.vertex(finish,shade(col,1.17),11)
        }
      }
    }
  }
  return mesh.done()
}

// A few dozen small overlapping sprays instead of a solid spherical shell.
// At 120+ metres these preserve the different negative spaces between branches.
export function distantTree(makeGeom,name=''){
  const m=plantMesh(makeGeom),r=randomFor(61351)
  const fir=species(name)===2,willow=species(name)===4
  const wood=fir?[91,71,55]:[111,101,84],inside=fir?[41,69,46]:[53,85,38]
  const crown=fir?[67,98,54]:willow?[84,122,48]:[76,108,45]
  const axis=[.016,.009,fir?.96:.65]
  m.limb([0,0,-.012],axis,.021,.008,wood)
  const count=fir?19:15
  for(let i=0;i<count;i++){
    const level=i/(count-1),a=2.39996*i+.45*r(),x=Math.cos(a),y=Math.sin(a)
    const width=fir?.14*(1-level*.86):(.18+.085*r())*(1-level**2)
    const z=fir?.24+.727*level:.49+.39*level+.05*(r()-.5)
    const base=[.014,.005,fir?z+.065:.24+level*.24]
    const point=[width*x,width*y,z]
    if(i%2===0)m.limb(base,point,fir?.009:.013,.003,wood)
    // Small shaded cores at the forks stop the crown disappearing at mip levels.
    const h=fir?.108-.056*level:.141
    const l=fir?.098-.057*level:.143
    const mid=point.map((v,k)=>k<2?v*.73:v)
    const high=add(mid,[0,0,h]),low=add(mid,[0,0,-h])
    const ring=j=>add(mid,[Math.cos(j*tau/5)*l,Math.sin(j*tau/5)*l,r()*.023-.011])
    let b=ring(0),first=b
    for(let j=1;j<=5;j++){
      const c=j===5?first:ring(j)
      for(const top of [high,low]){
        m.vertex(top,top===low?shade(inside,.73):crown,11)
        m.vertex(b,inside,11);m.vertex(c,inside,11)
      }
      b=c
    }
    for(let j=0;j<4;j++){
      const angle=r()*tau,w=.82*l*(.72+.43*r())
      const u=[-Math.sin(angle)*w,Math.cos(angle)*w,.27*w*(r()-.5)]
      const start=mix(mid,point,.35)
      const v=willow?[.032*x,.032*y,-.31-.23*r()]:[Math.cos(angle)*l,Math.sin(angle)*l,h*(.27+1.63*r())]
      const heel=add(start,v,willow?0:-.62),tip=add(start,v,willow?1:.90)
      const face=shade(crown,.91+r()*.23+.11*level)
      m.spray(sub(heel,u),add(heel,u),add(tip,u),sub(tip,u),7,face,j%2===1)
    }
  }
  return m.done()
}
