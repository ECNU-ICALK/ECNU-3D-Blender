/**
 * 普陀校区教育发展大楼，2025 年竣工。
 * 楼位按 2026 年校图配准。外皮参考学校的设计图和 2023 年报道的鸟瞰效果图。
 * 窗跨、层高、颜色及屋面均为近似值。对应地面多边形见 new.json。
 * 设计图 https://www.ecnu.edu.cn/info/1094/58432.htm
 * 鸟瞰图 https://www.ecnu.edu.cn/info/1426/64090.htm
 * 楼位 https://www.ecnu.edu.cn/info/1183/72663.htm
 * 竣工 https://www.ecnu.edu.cn/info/1183/70268.htm
 */
import * as T from 'three';
export function buildNew() {
  // 坐标在写入顶点时即转成项目坐标，便于离线导出。
  const c = Math.cos(-.155), s = Math.sin(-.155);
  const group = new T.Group();
  group.name = '教育发展大楼';
  const vertices = [], colors = [], cache = new Map();
  const pt = (x,y,z) => [-57.5 + c*x-s*y,473.25+s*x+c*y,z];
  function face(a,b,d,e,color) {
    if(!cache.has(color))cache.set(color,new T.Color(color).toArray());
    const rgb=cache.get(color);
    vertices.push(...a,...b,...d,...a,...d,...e);
    for(let i=0;i<6;i++)colors.push(...rgb);
  }
  function polygon(seq,z,color) {
    const p=seq.map(([x,y])=>new T.Vector2(x,y));
    let t = T.ShapeUtils.triangulateShape(p,[]);
    const v=p.map(({x,y})=>pt(x,y,z)), rgb=new T.Color(color).toArray();
    for(const [a,b,d] of t){vertices.push(...v[a],...v[b],...v[d]);colors.push(...rgb,...rgb,...rgb)}
  }
  // 局部立面从起点到终点，面向室外的一侧为正深度。
  function wall(a,b){
    const w=Math.hypot(b[0]-a[0],b[1]-a[1]), u=(b[0]-a[0])/w, v=(b[1]-a[1])/w;
    const q=(x,z,d)=>pt(a[0]+u*x+v*d,a[1]+v*x-u*d,z);
    function panel(x,y,z,t,d,color){
      face(q(x,z,d),q(y,z,d),q(y,t,d),q(x,t,d),color);
    }
    function slab(x,y,z,t,d,e,color,edge=color,back=false){
      panel(x,y,z,t,e,color);
      face(q(x,t,e),q(y,t,e),q(y,t,d),q(x,t,d),color);
      face(q(y,z,e),q(x,z,e),q(x,z,d),q(y,z,d),edge);
      face(q(x,z,d),q(x,z,e),q(x,t,e),q(x,t,d),edge);
      face(q(y,z,e),q(y,z,d),q(y,t,d),q(y,t,e),edge);
      if (back)panel(y,x,z,t,d,color);
    }
    return {w,panel,slab};
  }
  const stone=0xd4cec1,cut=0xaaa69d, ivory=0xe2ded4, ledge=0xcac7be;
  const mullion=0x54606b,blue=0x4c6270,spandrel=0x708392,shade=0x34444c;
  const shades=[0x607786,0x6f8796,0x597583,0x73868f,0x566e7d,0x8396a2,0x81909a];
  function box(x0,y0,x1,y1,z0,z1,col,top=col){
    const r=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
    for(let i=0;i<4;i++){
      let m=wall(r[i],r[(i+1)%4]);
      m.panel(0,m.w,z0,z1,0,col);
    }
    face(pt(x0,y0,z1),pt(x1,y0,z1),pt(x1,y1,z1),pt(x0,y1,z1),top);
    face(pt(x0,y1,z0),pt(x1,y1,z0),pt(x1,y0,z0),pt(x0,y0,z0),cut);
  }
  function tower(x0,y0,x1,y1,count,height,bays,south) {
    const level=(height-5.2)/(count-1);
    const a=[x0,y0],b=[x1,y0],d=[x1,y1],e=[x0,y1];
    for(const [start,end,inner,side] of [[a,b,!south,0],[d,e,south,1]]){
      const {w,panel,slab}=wall(start,end);
      const width=(w-3.1)/bays;
      const min=.045;
      panel(0,w,min,height,-.35,shade);
      panel(0,1.55,min,height,0,stone);
      panel(w-1.55,w,min,height,0,stone);
      for(let j=0;j<=bays;j++){
        const x=1.55+j*width;
        slab(x-.48,x+.48,min,height,-.37,.02,j%4===1?ledge:stone,cut);
        if(j===bays)continue;
        const l=x+.47,r=x+width-.47;
        for(let i=0;i<count;i++){
          const z=i?5.2+(i-1)*level:0;
          const t=i?z+level:5.2;
          if(t<min)continue;
          const tint=shades[(i*11+j*5+side*2+(south?3:1))%shades.length];
          panel(l,r,z+.05,t-.08,-.247,tint);
          panel(l,r,t-.89,t-.08,-.226,i%4===0?spandrel:blue);
          panel(l+.016,r-.016,t-1.15,t-.9,-.222,mullion);
          panel(l+.016,l+.095,z+.07,t-.15,-.211,shade);
          panel(r-.75,r-.68,z+.07,t-.1,-.18,mullion);
          panel(l,r,z+.08,z+.17,-.176,shade);
          if((i+j+side)%3===0)panel(l+.055,r-.78,t-1.66,t-1.2,-.196,0x9cabb0);
          if(i===0||i===count-1||i%3===0)slab(l,r,t-.22,t,-.296,.15,ledge,cut);
        }
      }
      slab(0,w,height-.54,height+.64,-.38,.07,ivory,cut);
      if(south&&!inner) {
        panel(30,51,0,14.8,.13,stone);
        for(let k=1;k<15;k++)panel(30+k*1.4,30.022+k*1.4,7.95,14.8,.15,cut);
        for(let j=1;j<9;j++)panel(30,51,6.5+j*.9,6.53+j*.9,.14,cut);
      }
    }
    for(const [start,end] of [[e,a],[b,d]]){
      const {w,panel,slab}=wall(start,end);
      panel(0,w,.02,height+.64,0,stone);
      for(let j=0;j<10;j++)panel(j*w/10,j*w/10+.023,.03,height,.01,cut);
      for(let i=0;i<count;i++){
        const z=i?5.2+(i-1)*level:0;
        const t=i?z+level:5.2;
        panel(0,w,t-.035,t,.013,cut);
        panel(w*.46,w*.54,z+.22,t-.31,.02,blue);
        panel(w*.45,w*.46,z+.24,t-.31,.04,shade);
        slab(w*.445,w*.555,t-.31,t-.16,0,.084,cut);
      }
    }
    box(x0+.02,y0+.02,x1-.02,y1-.02,height-.1,height+.62,ledge,0x999991);
    const cx=(x1+x0)*.5;
    box(cx-8,y0+4,cx+8,y1-4,height+.6,height+2.6,cut,ivory);
    for(let x=x0+1;x<x1-1;x+=1.7){
      box(x,y0+.42,x+.152,y1-.42,height+2.68,height+2.92,ledge);
    }
    for(const y of [y0+.42,y1-.63]){
      box(x0+.95,y,x1-.95,y+.18,height+2.37,height+2.68,cut);
      for(let x=x0+1;x<x1-.9;x+=5.1)box(x,y,x+.14,y+.14,height+.6,height+2.39,cut);
    }
  }
  const low=[[-11.5,-26.5],[4.9,-54.6],[30,-34],[10,-34],[10,0],[10,-14]];
  const terrace=[[-11.5,-26.5],[4.9,-54.6],[30,-34],[10,-34],[10,-14]];
  const links=[[10,0],[10,-14],[68,-14],[68,0]];
  const ribbon=(a,b,n,h=15.1)=>{
    const {w,panel,slab}=wall(a,b);
    panel(0,w,.03,h,0,blue);
    for(let j=0;j<4;j++){
      let z=j===0?.05:4.5+(j-1)*3.35, end=j===0?4.5:z+3.35;
      for(let k=0;k<n;k++){
        panel(k*w/n,(k+1)*w/n,z,end,.04,shades[(j*7+k*3+1)%shades.length]);
        panel(k*w/n,k*w/n+.085,z,end,.1,mullion);
      }
      slab(0,w,end-.75,end+.04,-.08,.28,stone,cut);
      panel(0,w,end-.08,end+.024,.29,ivory);
    }
    slab(0,w,14.46,h,-.06,.15,stone,cut);
  };
  for(let i=0;i<2;i++)ribbon(low[i],low[i+1],20);
  ribbon(low[4],low[5],9);
  ribbon(low[5],low[0],15);
  ribbon(links[2],links[3],8);
  polygon(terrace,15.08,0x849864);
  polygon(links,15.08,0xc7cbbe);
  for(let x=10;x<68;x+=2.32)box(x,-14,x+.1,0,15.08,15.27,ivory);
  // 分体式南北楼的窗间实墙与压顶，沿街立面和入口面分别处理。
  tower(0,0,80,19,12,42.4,16,false);
  tower(10,-34,79,-14,11,40.2,14,true);
  const entry=wall([39,-36.6],[60,-36.6]), {panel,slab}=entry;
  panel(0,21,.06,7.96,0,blue);
  for(let i=0;i<14;i++){
    let col=[0x6f8988,0x7a9496,0x6d8180,0x859797,0x526e74][i%5];
    panel(i*1.5,(i+1)*1.5,.15,5.33,.017,col);
    panel(i*1.5,(i+1)*1.5,5.34,7.94,.02,0xb5c6bf);
    panel(i*1.5,i*1.5+.07,.08,7.94,.06,mullion);
  }
  for(let i=0;i<14;i++){
    const x=i*1.5;
    panel(x+.075,x+1.5,2.81,3.22,.032,i%3===0?0x819390:0x8b9d99);
    panel(x+.075,x+1.5,.09,.34,.043,shade);
    panel(x+.075,x+1.48,7.77,7.89,.046,0xe4dbc5);
    if(i===5||i===6||i===7||i===8){
      panel(x+.08,x+1.43,.34,2.64,.066,0x4b6063);
      slab(x+.12,x+1.42,2.58,2.69,.064,.17,mullion,cut);
      const a=x+(i%2===1?1.25:.22);
      slab(a,a+.068,.88,1.64,.084,.22,ivory,cut);
    }
    panel(x+.08,x+1.43,1.02,1.14,.069,0x9cafaf);
    panel(x+.09,x+1.43,5.64,5.86,.065,0x91a6a9);
  }
  for(const x of [39,60])box(x-.08,-36.59,x+.08,-33.96,.09,8.1,spandrel);
  for(const h of [2.7,5.35,7.96])slab(0,21,h,h+.12,0,.15,mullion);
  box(38.9,-36.73,60.1,-33.95,8,8.18,ledge);
  for(let x=6;x<=15;x+=1.5)slab(x-.049,x+.049,.13,2.74,0,.129,ivory);
  slab(4.8,16.2,4.45,4.78,-.25,4.35,mullion,cut,true);
  for(let i=0;i<16;i++)slab(5+i*.71,5.08+i*.71,4.394,4.455,0,4.26,ivory,ivory);
  // 南楼前广场做一层齐平的石材面，遮住早年此处的零碎旧路。
  polygon([[4.9,-54.6],[28,-68],[67,-61],[81,-39],[78,-31],[37,-31]],.111,0xbdb9b0);
  for(const x of [36,39,60,63])box(x,-56,x+.38,-34,.109,.114,0x959898);
  box(37.3,-38.89,61.7,-34,.104,.169,0xc5c5bf);
  box(38.3,-38.23,60.7,-34,.149,.235,ivory);
  // 建筑接地沿线抬高，覆盖旧版底图的院内步道。
  polygon([[-11.8,-26.6],[4.91,-54.96],[30,-34.38],[38.9,-34.38],[38.9,-36.95],[60.1,-36.95],[60.1,-34.38],[79.35,-34.38],[79.35,-13.7],[68.3,-13.7],[68.3,-.28],[80.32,-.28],[80.32,19.31],[-.31,19.31],[-.31,-.31],[9.72,-.31],[9.72,-13.9]],.122,cut);
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geom.computeVertexNormals();geom.computeBoundingSphere();
  const mesh=new T.Mesh(geom,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh.name='教育发展大楼 · 设计图参照';
  mesh.castShadow=mesh.receiveShadow=true;
  group.add(mesh);
  return group;
}
