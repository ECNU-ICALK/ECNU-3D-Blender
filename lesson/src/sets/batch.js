// Bake only object transformations. The geometry stays fully three-dimensional.
// Retain independent characters so the Blender version can be edited.
import * as T from 'three'
export function bake(group){
 group.updateMatrixWorld(true)
 const map=new Map(),people=new Map()
 function collect(p,part){
  if(p.userData.figure){people.set(p,people.size);part='人物 '+String(people.size).padStart(2,'0')+' · '+p.name}
  if(!p.visible)return
  if(p.isMesh){
   const m=p.material,g=p.geometry
   if(Array.isArray(m))throw Error('material list '+p.name)
   if(!g.attributes.normal)g.computeVertexNormals()
   const glow=m.emissive?.getHex()||0,energy=m.emissiveIntensity||0
   const meta={part,r:Math.round((m.roughness??.75)*10)/10,m:m.metalness||0,glow,energy:glow?energy:0,opacity:m.transparent?m.opacity:1}
   const k=JSON.stringify(meta);if(!map.has(k))map.set(k,{meta,items:[],n:0,nf:0})
   const loc=map.get(k)
   const n=p.isInstancedMesh?p.count:1
   for(let j=0;j<n;j++){
    let mat=p.matrixWorld.clone()
    if(p.isInstancedMesh){let a=new T.Matrix4();p.getMatrixAt(j,a);mat.multiply(a)}
    loc.items.push([g,m,mat])
    loc.n+=g.attributes.position.count;loc.nf+=g.index?.count||g.attributes.position.count
   }
  }
  for(const sub of p.children)collect(sub,part)
 }
 for(const o of group.children)collect(o,o.isGroup&&o.name?o.name:'布景 · '+group.name)
 let out=[]
 const pos=new T.Vector3(),norm=new T.Vector3(),cc=new T.Color(),normalMat=new T.Matrix3()
 for(const {meta,items,n,nf}of map.values()){
  let xyz=new Float32Array(n*3),rgb=new Float32Array(n*3),nor=new Float32Array(n*3),idx=new Uint32Array(nf)
  let v=0,f=0
  for(const [g,m,M] of items){
   const {position:a,normal:b,color:c}=g.attributes
   normalMat.getNormalMatrix(M)
   for(let j=0;j<a.count;j++){
    pos.fromBufferAttribute(a,j).applyMatrix4(M).toArray(xyz,3*(j+v))
    norm.fromBufferAttribute(b,j).applyNormalMatrix(normalMat).toArray(nor,3*(j+v))
    cc.copy(m.color)
    if(c&&m.vertexColors){cc.r*=c.getX(j);cc.g*=c.getY(j);cc.b*=c.getZ(j)}
    cc.toArray(rgb,3*(j+v))
   }
   const nc=g.index?.count||a.count,flip=M.determinant()<0
   for(let j=0;j<nc;j++){let h=flip?(j%3===1?j+1:j%3===2?j-1:j):j;idx[f++]=v+(g.index?g.index.array[h]:h)}
   v+=a.count
  }
  if(nf)out.push({meta,xyz,rgb,nor,idx})
 }
 return {out,people:people.size}
}
