// SPDX-License-Identifier: MIT
import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {create as hardware} from '../hardware.js';
import {create as paper} from '../paper.js';
import {create as metro} from '../metro.js';
import {create as chronicle} from '../chronicle.js';
import {create as imaging} from '../imaging.js';
import {create as chips} from '../chips.js';
const shots={
 analog:[hardware,.72,4.75],
 loupe:[paper,.56,4.5],
 terminal:[chronicle,.83,5.0],
 platform:[metro,.56,4.75],
 imaging:[imaging,.93,8.5],
 chips:[chips,.19,10.5],
 remapped:[chips,.85,10.5]
};
window.snapshot=async function(id){
 const [make,u,seconds]=shots[id];
 const model=make(id==='remapped'?'chips':id,null);model.update(u,seconds*u);
 const {scene,camera}=model;
 scene.fog=null;scene.background=null;scene.environment=null;
 camera.name='Shot_'+id;camera.updateProjectionMatrix();scene.add(camera);
 let n=0,tris=0;
 function walk(root){
  for(const o of root.children.slice()){
   // Don't include the off-camera duplicate instrument row beneath the table.
   if(id==='analog' && o.position.y < -2){root.remove(o);continue}
   if(!o.visible||o.isPoints||o.isSprite||o.isLight||o.isLine||o.material?.isShaderMaterial||
      o.material?.blending===T.AdditiveBlending){root.remove(o);continue}
   if(o.isInstancedMesh){
    const g=new T.Group();o.updateMatrix();o.matrix.decompose(g.position,g.quaternion,g.scale);root.add(g);root.remove(o);
    for(let j=0;j<o.count;j++){
      let m=new T.Mesh(o.geometry,o.material),mat=new T.Matrix4();o.getMatrixAt(j,mat);mat.decompose(m.position,m.quaternion,m.scale);g.add(m);
    }
    walk(g);continue;
   }
   if(o.isMesh){
    // Reindex the original per-material batches without changing the source files.
    if(!o.geometry.index)o.geometry=mergeVertices(o.geometry,1e-6);
    if(id==='analog' && o.geometry.type==='CircleGeometry' && o.material.map)o.name='示波屏';
    if(id==='loupe' && o.material.alphaTest>0 && o.material.map)o.name='打孔纸带';
    if(id==='terminal' && o.material.map && o.material.map.image.width===1130)o.name='荧光屏';
    if(['chips','remapped'].includes(id)){
      if(o.geometry.type==='TubeGeometry')o.name='通信路径';
      if(o.geometry.type==='OctahedronGeometry')o.name='量子比特标记';
      if(o.geometry.type==='SphereGeometry')o.name='传输光点';
      if(o.material.map)o.name='电路板';
    }
    n++;tris+=(o.geometry.index||o.geometry.attributes.position).count/3;
    if(!o.name)o.name=o.geometry.type.replace('Geometry','')+'_'+n;
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(m?.color){for(const c of ["r","g","b"])m.color[c]=Math.min(1,Math.max(0,m.color[c]));if(!m.name)m.name=id+'_'+m.color.getHexString()}
    }
   }
   walk(o);
  }
 }
 walk(scene);scene.updateMatrixWorld(true);
 if(n<2)throw Error('No editable geometry');
 const glb=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true,trs:true,maxTextureSize:id==="loupe"?4096:2048});
 const res=await fetch(id,{method:'POST',body:glb});if(!res.ok)throw Error('Export rejected');
 return {n,tris,bytes:glb.byteLength};
}
