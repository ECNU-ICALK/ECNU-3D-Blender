// SPDX-License-Identifier: MIT
// Use actual mesh batches at a single moment of the animation, in local coordinates.
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {graduates} from 'campus/sets/memory.js'
import {figure} from 'campus/sets/figure.js'
import {install} from '../shoot/cast.js'
import {create} from '../nature.js'
import {turn} from '../leaf.js'
import {makeAlbum} from './album.js'
import {box,mat} from '../kit.js'
import 'river-boat'
const V=(...x)=>new T.Vector3(...x)
window.river={engine:{scene:new T.Scene()}}
window.extras={T,figure}
install()

function look(scene,from,to,angle){
 const camera=new T.PerspectiveCamera(angle,1920/900,.001,700)
 camera.position.set(...from)
 camera.lookAt(...to)
 return {camera,scene}
}
function base(id){
 if(id==='album')return look(makeAlbum(),[-2.82,1.146,3.15],[-2.43,.37,-.01],32)
 if(['forest','water'].includes(id)){
    const model=create(id,null)
    model.update(id==='forest'?.81:.64)
    return model
 }
 const scene=new T.Scene(),stem=new T.Group()
 stem.rotation.x=-Math.PI/2
 stem.name='美术坐标'
 scene.add(stem)
 if(id==='boat'){
   window.regatta(84.26)
   const boat=river.engine.scene.children[0]
   boat.position.set(0,0,0);boat.rotation.set(0,0,0)
   boat.name='木船与诵读者'
   let n=0
   for(const o of boat.children){
     if(o.isGroup)o.name='师生 '+(++n).toString().padStart(2,'0')
     if(o.geometry?.type==='TubeGeometry'&&o.material.transparent)o.visible=false
   }
   stem.add(boat)
   return look(scene,[-2.33,2.23,2.81],[-.08,.73,-.17],38)
 }
 const raw=graduates(false)
 // Use the existing lower-detail rig setting for the
 // distant rows. Their seating, clothing, colour palette and dimensions stay intact.
 if(id==='summer')for(const node of raw.children.slice()){
   if(!node.userData.figure||node.name.startsWith('前排'))continue
   const next=figure({...node.userData.motion,name:node.name,detail:0})
   next.position.copy(node.position);next.rotation.copy(node.rotation)
   raw.remove(node);raw.add(next)
 }
 const group=id==='summer'?raw:window.cohort(raw,id==='reunion',true)
 group.name=id==='summer'?'1955 年夏 · 首届毕业合影':id==='reunion'?'1990 年夏 · 校友重聚':'今天 · 空位有了主人'
 group.traverse(o=>{if(o.userData.figure){
   const z=o.userData.motion
   if(z.seed===327)o.name='前排 · 蓝灰色上衣的同学'
   if(z.seed===154)o.name='中排 · 红衣同学'
 }})
 const extension=box(stem,mat(0xb9a48c),0,5.05,4.2,25,.51,9)
 extension.name='背景墙'
 stem.add(group)
 if(id==='posed')return look(scene,[.72,1.36,3.04],[-.141,1.342,-.09],34)
 return look(scene,[-3.12,1.705,4.371],[-.54,1.433,-.34],34)
}
const defaultNames={RoundedBox:'圆角件',Plane:'表面',Box:'方形件',Tube:'管线',Cylinder:'圆柱件',Sphere:'气泡',Torus:'圆环',Lathe:'旋转曲面',Ring:'水面',Buffer:'网格'}
// Bake the actual cylindrical leaf deformation as editable morph targets.
async function albumTurn(){
 const board=await turn(async()=>{
   const img=new Image();img.src='hall.jpg';await img.decode();return img
 },{prev:null,next:['oldhall',0,'1930　群贤堂']})
 const {scene,camera}=board
 camera.name='镜位'
 const page=scene.children.find(o=>o.geometry?.attributes.color&&o.material.side===T.FrontSide)
 const back=scene.children.find(o=>o.geometry===page.geometry&&o!==page)
 scene.remove(back)
 const left=scene.children.find(o=>o.position.x===-3&&o.geometry?.type==='PlaneGeometry')
 left.name='扉页 · 桥影'
 page.name='翻页 · 毕业照'
 const coords=[],rotations=[],times=[],poses=[]
 for(let i=0;i<46;i++){
   board.update(i/45)
   times.push(i/24)
   coords.push(...camera.position.toArray())
   rotations.push(...camera.quaternion.toArray())
   if(i>=3&&i<=23)poses.push(page.geometry.attributes.position.clone())
 }
 board.update(0)
 page.geometry.deleteAttribute('color')
 page.geometry.morphAttributes.position=poses
 page.updateMorphTargets()
 const stamps=Array.from({length:22},(_,i)=>(2+i)/24)
 const keys=stamps.flatMap((_,i)=>poses.map((_,j)=>Number(i===j+1)))
 const tracks=[new T.VectorKeyframeTrack(camera.uuid+'.position',times,coords),new T.QuaternionKeyframeTrack(camera.uuid+'.quaternion',times,rotations),new T.NumberKeyframeTrack(page.uuid+'.morphTargetInfluences',stamps,keys)]
 let k=0
 for(const o of scene.children.slice()){
    if(o.material?.transparent){scene.remove(o);continue}
    if(!o.name){
      if(o.geometry?.type==='PlaneGeometry'){
        o.name=o.position.z<0?'木纹书桌':o.position.z>.01?'底片 · 群贤堂':'相纸与题签'
      }else o.name='书封与页边 '+(++k)
    }
    o.material=new T.MeshStandardMaterial({map:o.material.map,color:o.material.color,roughness:.95})
    o.material.name=o.name
 }
 return {scene,camera,animations:[new T.AnimationClip('轻翻相册',-1,tracks)]}
}
window.snapshot=async id=>{
 const {scene,camera,animations=[]}=id==='turn'?await albumTurn():base(id)
 scene.background=scene.environment=scene.fog=null
 camera.name='镜位';camera.updateProjectionMatrix();scene.add(camera)
 let n=0,tris=0
 const remap=new Map(),geo=new WeakMap()
 function walk(root){
   for(const o of root.children.slice()){
    if(!o.visible||o.isLine||o.isSprite||o.isLight||o.isPoints||o.material?.blending===T.AdditiveBlending){root.remove(o);continue}
    if(o.isMesh){
      const m=o.material,k=o.geometry.type.replace('Geometry','')
      if(m.isShaderMaterial){
       if(id==='boat'){
         if(!remap.has(m)){
           const material=new T.MeshStandardMaterial({color:m.uniforms.shade.value,vertexColors:!!m.vertexColors,roughness:.63,side:T.DoubleSide})
           remap.set(m,material)
         }
         o.material=remap.get(m)
       }else if(id==='water'&&k==='Lathe'){
         o.material=new T.MeshPhysicalMaterial({color:0xf0faff,roughness:.055,ior:1.52,transmission:1,thickness:.14})
         o.name='玻璃杯 · 厚底与卷口'
       }else{root.remove(o);continue}
      }
      if(id==='water'&&m.isMeshBasicMaterial&&m.transparent){root.remove(o);continue}
      if(id==='water'&&k==='Ring')o.name='液面 · 波纹'
      if(id==='water'&&k==='Lathe'&&!o.name)o.name='水体'
      if(id==='forest'&&m.map?.image?.width===8192)o.name='胸围尺'
      if(id==='forest'&&m.map?.image?.width===1024&&k==='Plane')o.name='编号牌'
      if(!o.geometry.index){
        if(!geo.has(o.geometry))geo.set(o.geometry,mergeVertices(o.geometry,1e-6))
        o.geometry=geo.get(o.geometry)
      }
      const material=o.material
      if(!material.name&&material.color)material.name=(o.name||defaultNames[k]||k)+' '+material.color.getHexString()
      if(!o.name)o.name=(defaultNames[k]||k)+' '+(++n)
      tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3
    }
    o.userData={}
    walk(o)
   }
 }
 walk(scene);scene.updateMatrixWorld(true)
 const glb=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true,trs:true,animations,maxTextureSize:id==='forest'||id==='turn'?4096:2048})
 const r=await fetch(id,{method:'POST',body:glb})
 if(!r.ok)throw Error('Local save failed')
 return {id,tris,bytes:glb.byteLength}
}
