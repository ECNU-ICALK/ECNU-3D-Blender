// SPDX-License-Identifier: MIT
import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {create as paper} from '../paper.js';
import {create as brass} from '../brass.js';
import {create as silicon} from '../silicon.js';
import {create as retro} from '../retro.js';
import {create as hardware} from '../hardware.js';
const shots={abacus:[paper,.29],carry:[brass,.8],engine:[brass,.39],tape:[paper,.48],processor:[silicon,.56],pc:[retro,.37],tubes:[hardware,.39]};
window.snapshot=async function(id){
 const [make,u]=shots[id];
 const model=make(id,null);model.update(u,6.5*u);
 let {scene,camera}=model;
 if(id==='processor'){
   // The macro lens uses a full-screen pass. Capture its 3D input scene.
   const fake={getDrawingBufferSize:v=>v.set(1920,900),setRenderTarget(){},render:world=>{scene=world}};
   scene.onBeforeRender(fake,scene,camera,null);
 }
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
 const glb=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true,trs:true,maxTextureSize:1536});
 const res=await fetch(id,{method:'POST',body:glb});if(!res.ok)throw Error('Export rejected');
 return {n,tris,bytes:glb.byteLength};
}
