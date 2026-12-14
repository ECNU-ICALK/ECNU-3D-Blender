import * as T from 'three'
import {reels} from '../sets/reels.js'
import {bake} from '../sets/batch.js'
import {surround,portals} from '../sets/surround.js'
import {bindMotion} from '../sets/lifeMotion.js'
import {local,sites,stages,position} from './path.js'
const v=(...a)=>new T.Vector3(...a)
export function layout(id){
 const r=reels.find(x=>x.id===id)
 const root=r.group(id==='graduates'||id==='welcome')
 if(portals[id])root.add(surround(id))
 return root
}
const toneCache=new Map()
export function shade(m,key){
 const skin=key.endsWith('skin'),fabric=key.endsWith('cloth'),hair=key.endsWith('silk'),eye=key.endsWith('glass')
 m.customProgramCacheKey=()=>skin?'epidermis':fabric?'linen':hair?'hair':eye?'iris':'historic'
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 localP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localP=position;')
  s.fragmentShader='varying vec3 localP;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 g=localP;
  float fre=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
  ${skin?`
    // Approximate soft diffuse light in shadow with a warm grazing return.
    vec3 subsurface=diffuseColor.rgb*vec3(1.,.62,.47);
    float shadow=1.-smoothstep(.085,.40,dot(outgoingLight,vec3(.23,.64,.13)));
    outgoingLight+=subsurface*(.056+.143*shadow+.131*fre);
    outgoingLight+=vec3(.016,.011,.009)*fre;
    // Microvariation fades before its wavelength falls below a screen pixel.
    float m=1.-smoothstep(.001,.0035,length(fwidth(g)));
    float pores=fract(sin(dot(floor(g*965.),vec3(43.2,73.7,128.1)))*4321.);
    outgoingLight*=1.+m*.042*(pores-.5);
  `:fabric?`
    vec2 p=vec2(g.z*2180.,(g.x+g.y*.81)*2330.);
    float weave=sin(p.x+sin(210.*g.x))*sin(p.y);
    outgoingLight*=1.+weave*.067*(1.-smoothstep(.8,3.26,length(fwidth(p))));
    outgoingLight+=vec3(.009,.0095,.011)*fre;
  `:hair?`
    outgoingLight=outgoingLight*1.24+vec3(.009,.006,.004)*fre;
  `:eye?`
    outgoingLight+=diffuseColor.rgb*.12;
  `:''}
  // PBR is linear here. The shared campus buffer already contains display RGB.
  vec3 L=max(vec3(0.),outgoingLight);
  vec3 F=clamp((L*(1.76*L+.07))/(L*(1.78*L+.72)+.123),0.,1.);
  outgoingLight=sRGBTransferOETF(vec4(mix(F,L/(L+vec3(1.)),.40),1.)).rgb;
  #include <opaque_fragment>`)
 }
 return m
}
function build(id,lite){
 const group=layout(id),actors=[],scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.075,1780)
 cam.up.set(0,0,1)
 const indoor=!!portals[id],hall=id==='inaugural',lab=id==='workshop'
 group.updateMatrixWorld(true)
 group.traverse(o=>{if(o.userData.figure)actors.push(o)})
 const cast=new T.Group();scene.add(cast)
 // All actors in this edition are fictitious students, volunteers or staff.
 // Members of the distant audience share a baked mesh to keep the scene responsive.
 let j=0
 for(const o of actors){
  if(hall&&o.name==='听众'&&++j%5!==1)continue
  cast.attach(o);o.userData.extra=true
  o.traverse(a=>{if(a.isMesh){
   if(!toneCache.has(a.material))toneCache.set(a.material,shade(a.material.clone(),a.material.name))
   a.material=toneCache.get(a.material);a.receiveShadow=a.castShadow=true
  }})
 }
 const motion=bindMotion(cast,id),parts=bake(group).out
 const buckets=new Map()
 for(const p of parts){
  let m=p.meta,key=JSON.stringify([m.r,m.m,m.glow,m.energy,m.opacity])
  let bin=buckets.get(key)||[];bin.push(p);buckets.set(key,bin)
 }
 for(const bin of buckets.values()){
  const m=bin[0].meta
  let nv=0,nf=0
  for(const a of bin){nv+=a.xyz.length;nf+=a.idx.length}
  const pos=new Float32Array(nv),colors=new Float32Array(nv),normals=new Float32Array(nv),faces=new Uint32Array(nf)
  let base=0,h=0
  for(const {xyz,nor,rgb,idx} of bin){
   pos.set(xyz,base);colors.set(rgb,base);normals.set(nor,base)
   for(let i of idx)faces[h++]=i+base/3
   base+=xyz.length
  }
  const g=new T.BufferGeometry()
  for(const [name,a] of [['position',pos],['color',colors],['normal',normals]])g.setAttribute(name,new T.BufferAttribute(a,3))
  g.setIndex(new T.BufferAttribute(faces,1))
  const mat=shade(new T.MeshStandardMaterial({vertexColors:true,roughness:m.r,metalness:m.m,emissive:m.glow,emissiveIntensity:m.energy,side:T.DoubleSide,transparent:m.opacity<1,opacity:m.opacity}),'prop')
  const o=new T.Mesh(g,mat);o.receiveShadow=true;o.castShadow=m.opacity>.8&&!m.glow;scene.add(o)
 }
 function direct(pos,c,e){
  const l=new T.DirectionalLight(c,e);l.position.set(...pos);l.target.position.set(0,0,1.3);scene.add(l,l.target);return l
 }
 function lamp(pos,aim,c,e,spread=1.3){
  let l=new T.SpotLight(c,e,0,spread,.68,2)
  l.position.set(...pos);l.target.position.set(...aim);scene.add(l,l.target);return l
 }
 function point(pos,c,e,r){const l=new T.PointLight(c,e,r,2);l.position.set(...pos);scene.add(l);return l}
 function shadow(l,near=.21,far=19){
  l.castShadow=true;l.shadow.mapSize.setScalar(lite?1024:2048)
  l.shadow.normalBias=.003;l.shadow.bias=-.000092;l.shadow.radius=2
  Object.assign(l.shadow.camera,{near,far});l.shadow.camera.updateProjectionMatrix()
 }
 const hemi=new T.HemisphereLight(indoor?0xacc2e2:0xc9deff,0x9e7563,lab?.18:hall?.265:indoor?.415:1.25)
 hemi.position.set(0,0,10);scene.add(hemi)
 let practical=null;const bulbs=[]
 // Soft contact under shoes in addition to the directional shadow.
 if(!indoor){
   const m=new T.ShaderMaterial({depthWrite:false,transparent:true,
     vertexShader:'varying vec2 tc;void main(){tc=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:'varying vec2 tc;void main(){gl_FragColor=vec4(.076,.067,.05,.57*pow(1.-smoothstep(.0,.5,length(tc)),1.36));}'})
   const geom=new T.PlaneGeometry(1.152,.607)
   for(const a of actors){const o=new T.Mesh(geom,m);o.position.copy(a.position);o.position.z+=.023;scene.add(o)}
 }
 if(indoor){
  const y=sites[id][4],h=sites[id][5]
  point([0,y-2.8,h+3.38],0xffe6c7,34,10)
  point([0,y+.93,h+2.96],0xffd49d,8,6)
  direct([6,-3,4],0x94b8ea,lab?.093:.25)
  if(hall){
   shadow(lamp([-3.2,-3.48,4.65],[0,-.25,1.53],0xffc68b,90,1.04))
   lamp([2.88,1.35,4.19],[-.04,-.21,1.23],0xffc889,131)
   lamp([.1,-5.36,4.9],[0,-1.67,4.83],0xffcf87,80)
   for(let s of [-1,1]){point([s*4,-8,2.87],0x9dbad8,43,11);point([s*2.61,1.67,2.38],0xffb174,11,5)}
  }else if(lab){
   shadow(lamp([-1.62,-.687,2.46],[-.26,.34,1.19],0xffca89,6.5,1.24))
   practical=point([-1.093,-.006,1.16],0xffa14b,2.32,2.46)
   lamp([-3.396,.921,2.623],[-.381,.5,1.14],0x45bfff,28)
   lamp([2.18,1.66,2.766],[-.78,.456,.89],0xffc576,21)
   point([2.34,1.012,2.512],0x83d1d4,5.4,4)
   point([.645,-.03,.916],0x74f8d2,.115,.69)
  }else{
   shadow(lamp([-2.67,-1.851,3.2],[.06,-.13,1.31],0xffce99,32))
   lamp([2.04,.72,2.98],[-.4,-.24,1.22],0xffc281,28)
   point([1.72,-2.35,1.986],0x87c9ff,5.1,6)
   if(id==='visit83')point([.02,.153,2.58],0xffde9e,2.5,4.1)
   if(id==='defense')point([-.41,-3.72,2.69],0xffdbb2,11,5.3)
  }
 }else{
  const source=direct([-4.3,-5.81,7.18],0xffdfaa,2.12)
  Object.assign(source.shadow.camera,{left:-7,right:7,bottom:-7,top:7})
  shadow(source,.3,30);source.shadow.bias=-.00028;source.shadow.normalBias=.01
  direct([3.38,2.2,3.75],0xffdeb3,1.97)
 }
 if(indoor){
  const num=hall?560:170
  const xyz=new Float32Array(num*3)
  let seed=1999,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<num;i++){xyz[i*3]=(rand()-.5)*(hall?9:5);xyz[i*3+1]=1-rand()*(hall?15:4);xyz[i*3+2]=.15+rand()*3}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(xyz,3))
  const material=new T.ShaderMaterial({uniforms:{t:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:'uniform float t;varying float bright;void main(){vec3 p=position;float a=t*.41+position.y*73.;p.x+=.085*sin(a);p.z+=.062*cos(a*1.73);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(1.3+1.7/(-v.z),1.,6.);bright=(.08+.15*cos(a)*cos(a))*smoothstep(.32,.71,-v.z);}',
   fragmentShader:'varying float bright;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.79,.47,(1.-smoothstep(.03,.47,d))*bright);}'})
  bulbs.push(material.uniforms.t);scene.add(new T.Points(g,material))
 }
 const inverse=new T.Matrix4().makeRotationZ(sites[id][3]);inverse.setPosition(...position(id,[0,0,0])).invert()
 const bounds=portals[id]
 const hole=new T.Vector4(bounds?bounds.half-.09:0,sites[id][4],sites[id][5],bounds?.H||0)
 let lastShadow=-4
 return {scene,cam,inverse,hole,indoor,dispose(){
  scene.traverse(o=>{o.geometry?.dispose();if(o.material&&!o.material.name.startsWith('人物'))o.material.dispose();o.shadow?.dispose()})
 },sync(p,t){
  let a=local(id,[p.x,p.y,p.z])
  motion(t);if(practical)practical.intensity=2.32+.041*Math.cos(t*8.23)+.022*Math.sin(12.7*t)
  for(const b of bulbs)b.value=t
  cam.position.set(...a);cam.rotation.set(Math.PI/2+p.pitch,0,-p.yaw-sites[id][3],'ZXY')
  const shadowRefresh=Math.abs(t-lastShadow)>.14
  if(shadowRefresh)lastShadow=t
  const d=a[1]-sites[id][4]
  const within=indoor&&Math.abs(a[0])<bounds.half-.12&&a[2]>bounds.z&&a[2]<bounds.H-.06&&a[1]<3.4
  return {scene,cam,inverse,hole,shadowRefresh,inside:within&&d>.48&&Math.abs(p.yaw+sites[id][3]-Math.round((p.yaw+sites[id][3])/6.2831853)*6.2831853)<1.22,deep:within?T.MathUtils.smoothstep(d,-2,1.4):0}
 }}
}
export function sets(lite){
 const cache=new Map()
 function get(id){
  if(!cache.has(id)){
   if(cache.size>=(lite?2:7)){let prev=cache.keys().next().value;cache.get(prev).dispose();cache.delete(prev)}
   cache.set(id,build(id,lite))
  }
  return cache.get(id)
 }
 return {get,select(t,p){
  const a=stages.find(([id,start,end])=>t>=start&&t<end)
  if(!a)return null
  return get(a[0]).sync(p,t-a[1])
 }}
}
