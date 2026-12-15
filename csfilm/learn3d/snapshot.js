// SPDX-License-Identifier: MIT
import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {create as bench} from '../bench.js';
import {create as printer} from '../printer.js';
import {create as memories} from '../memories.js';
import {create as year} from '../millenium.js';
import {create as metro} from '../metro.js';
import {create as contest} from '../contest.js';
import {create as chronicle} from '../chronicle.js';
import {create as imaging} from '../imaging.js';
import {create as educhat} from '../educhat.js';
const shots={
 bench:[bench,1,6.25],printout:[printer,.91,4.75],books:[memories,.21,6],
 lamp:[memories,.22,5],ride:[memories,.39,6],lecture:[memories,.21,7],
 return:[memories,.78,4.75],database:[chronicle,.76,7.5],
 hotline:[year,.56,7],airport:[year,.56,7.5],platform:[metro,.56,6.25],
 training:[contest,.78,7],solved:[contest,.92,8],
 scanner:[imaging,.2,7.5],imaging:[imaging,.93,8],
 answer:[educhat,.96,6.75],
};
window.snapshot=async function(id){
 const [make,u,seconds]=shots[id];
 const model=make(id,null);model.update(u,seconds*u);
 const {scene,camera}=model;
 scene.fog=null;scene.background=null;scene.environment=null;
 camera.name='Shot_'+id;camera.updateProjectionMatrix();scene.add(camera);
 let n=0,tris=0;
 function walk(root){
  for(const o of root.children.slice()){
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
    if(o.userData.lamp)o.name='Light_'+(n+1);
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
 const glb=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true,trs:true,maxTextureSize:["imaging","answer"].includes(id)?2048:id==="printout"?1792:1120});
 const res=await fetch(id,{method:'POST',body:glb});if(!res.ok)throw Error('Export rejected');
 return {n,tris,bytes:glb.byteLength};
}
