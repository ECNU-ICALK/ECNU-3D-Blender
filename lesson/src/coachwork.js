// Only fully and unambiguously matched cars from the static campus mesh.
// Half-open triangle ranges are local to the compressed mesh chunks.
import * as T from 'three';
import parking from './parking.json' with {type:'json'};
import sedan from './coachwork.json' with {type:'json'};
const color = hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16));
export function parkingDetail(scene,material) {
  for (const [chunk,ranges] of Object.entries(parking.slices)) {
    const g=scene.children.find(o=>o.userData.lot===+chunk)?.geometry;
    if(!g||g.index)throw Error('停车区模型索引不匹配');
    const count=g.attributes.position.count/3, erased=new Uint8Array(count),keep=[];
    for(const [a,b]of ranges)erased.fill(1,a,b);
    for(let i=0;i<count;i++)if(!erased[i])keep.push(3*i,3*i+1,3*i+2);
    g.setIndex(keep);
  }
  const pos=[],paint=[];
  for(const [k,a,...v]of sedan.polygons){
    const [,hex,id]=sedan.mats[k],rgb=color(hex);
    for(let j=1;j<v.length;j++)for(const i of [a,v[j-1],v[j]]){
      pos.push(...sedan.vertices[i]);paint.push(...rgb,id)
    }
  }
  const model=new T.BufferGeometry();
  model.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  model.setAttribute('paint',new T.Uint8BufferAttribute(paint,4,true));
  const mesh=new T.InstancedMesh(model,material,parking.rows.length);
  mesh.name='停放车辆 · 分色车身和轮组';mesh.frustumCulled=false;scene.add(mesh);
  const rows=parking.rows.map(([x,y,z,a,name])=>{
    const tint=new T.Color().fromArray(color(sedan.palette[name]).map(c=>c/255));
    return [x,y,new T.Matrix4().makeRotationZ(a).setPosition(x,y,z),tint]
  });
  let lastX=1e6,lastY=1e6,high=-1;
  return function update(x,y,z,era){
    mesh.visible=era>=2005;
    if(!mesh.visible||Math.abs(z-high)<8&&Math.hypot(lastX-x,lastY-y)<5)return;
    lastX=x;lastY=y;high=z;
    mesh.count=0;
    const radius=z>85?1500:265+z;
    for(const [a,b,m,c] of rows)if((a-x)**2+(b-y)**2<radius**2){
      mesh.setColorAt(mesh.count,c);mesh.setMatrixAt(mesh.count++,m);
    }
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.instanceMatrix.needsUpdate=true;
  }
}
