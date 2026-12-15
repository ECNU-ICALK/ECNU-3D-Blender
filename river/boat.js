// A free interpretation of a reading on Suzhou Creek's tributary, October 2015.
// Coordinates in metres. Local bow is +Y. The campus water mesh is at -1.550.
import * as T from 'three'
import {figure} from './sets/figure.js'
const {sin,cos,PI}=Math
const V=(...a)=>new T.Vector3(...a)
function build(){
 const boat=new T.Group()
 const paint=(c,v=false)=>new T.ShaderMaterial({
  uniforms:{shade:{value:new T.Color(c)}},vertexColors:v,side:T.DoubleSide,
  vertexShader:`uniform vec3 shade;varying vec3 tint;
   void main(){vec3 n=normalize(mat3(modelMatrix)*normal);
   vec3 c=${v?'color':'shade'};float a=.54+.34*n.z+.55*max(0.,dot(n,normalize(vec3(.63,-.8,1.2))));
   tint=pow(max(c*a,vec3(.0001)),vec3(.462))*vec3(1.,.967,.914)+vec3(.018,.032,.036);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:'varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}'
 })
 const mesh=(p,geo,col,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,paint(col));p.add(m);m.position.set(x,y,z);return m}
 const box=(p,x,y,z,w,h,d,c)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z)
 const wide=s=>.88*Math.sqrt(Math.max(.01,1-s*s*.996))*(1-.06*s)
 const keel=(s,h,side)=>[wide(s)*side*(.52+.48*h),s*2.95,-.295+.725*h+Math.pow(s,4)*.19]
 for(let side of [-1,1]){
  const layers=[[-.1,.39,0x253d46],[.39,.46,0xeed49c],[.46,.67,0x772515],[.67,.69,0x2c140a],[.69,.89,0xb54624],[.89,.94,0xe0b06f],[.94,1,0x4a251b]]
  for(const [lo,hi,c] of layers){
   const pos=[],idx=[]
   for(let i=0;i<=60;i++){
    const s=2*i/60-1;pos.push(...keel(s,lo,side),...keel(s,hi,side))
    const k=i*2;if(i)idx.push(k-2,k-1,k,k-1,k+1,k)
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
   mesh(boat,g,c)
  }
  for(const y of [-1,1])box(boat,0,2.95*y,.24,.112,.03,.73,0x582215)
  const rail=new T.CatmullRomCurve3(Array.from({length:41},(_,i)=>V(...keel(i/20-1,1,side))))
  mesh(boat,new T.TubeGeometry(rail,50,.043,7,false),0xd08f56)
 }
 for(let i=-16;i<=16;i++)box(boat,0,i*.169,.055,wide(i*.169/2.95)*1.66,.165,.03,i%2?0x99532d:0xb06131)
 for(let y of [-1.75,-.6,.6,1.75])box(boat,0,y,.457,wide(y/2.95)*1.88,.345,.067,0x854628)
 const figures=[]
 for(const [i,[x,y,ang,col,sex,read]] of [
   [-.28,-1.75,PI-.24,0xc06234,'f',true],[.28,-1.75,PI+.26,0x41536d,'m',false],
   [.22,-.6,PI-.27,0xe7dbae,'f',true],[-.24,.6,.3,0x366663,'m',false],
   [-.25,1.75,-.26,0x324362,'m',false],[.26,1.75,.3,0xb2312b,'f',true]
 ].entries()){
   const g=new T.Group();boat.add(g);g.position.set(x,y,.055);g.rotation.z=ang
   const h=figure({detail:1,seed:23+i*11,sex,age:i==3?46:22,style:'coat',coat:col,shirt:0xf8edd3,pants:0x262d39,pose:'sit',pitch:read?.21:.02,lean:.04,yaw:read?0:-.14,...(read?{R:[-.15,-.352,.875],L:[.15,-.352,.875]}:{})})
   h.traverse(o=>{if(o.isMesh)o.material=paint(0xffffff,true)})
   g.add(h)
   if(read)for(const k of [-1,1]){
    const p=box(g,.083*k,-.366,.915,.168,.019,.23,0xfaf1d8)
    p.rotation.x=.38;p.rotation.z=k*.175
    const q=box(g,.083*k,-.377,.915,.171,.006,.24,0x931e27)
    q.rotation.copy(p.rotation)
   }
   figures.push(g)
 }
 const mirrored=boat.clone(true),time={value:0}
 // Reflect actual geometry about the water plane, ripple it and project to the surface.
 mirrored.traverse(o=>{if(o.isMesh){
   const mat=o.material=o.material.clone()
   mat.uniforms.clock=time;mat.transparent=true;mat.depthWrite=false
   mat.vertexShader='uniform float clock;'+mat.vertexShader.replace('gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);',`
    vec3 w=(modelMatrix*vec4(position,1.)).xyz;
    vec3 v=cameraPosition;w.z=-3.10-w.z;
    vec3 hit=mix(v,w,(-1.54-v.z)/(w.z-v.z));
    hit.xy+=vec2(.038,.026)*sin(hit.yx*36.+clock*3.);
    gl_Position=projectionMatrix*viewMatrix*vec4(hit,1.);`)
   mat.fragmentShader='varying vec3 tint;void main(){gl_FragColor=vec4(tint*vec3(.51,.64,.67),.34+.15*sin(gl_FragCoord.y*1.78));}'
 }})
 for(let k of [-1,1]){
  for(let j=0;j<6;j++){
    let curve=new T.CatmullRomCurve3(Array.from({length:33},(_,i)=>{
      const f=i/32,u=f*9-j*.46
      return V(k*(.34+.58*Math.sqrt(f*6.)+j*.068+.014*sin(i*2.77)),1.9-u,.012)
    }))
    let o=new T.Mesh(new T.TubeGeometry(curve,45,.009+(6-j)*.002,4,false),new T.MeshBasicMaterial({color:0xe2e5c3,transparent:true,opacity:.25,depthWrite:false}))
    boat.add(o)
  }
 }
 return (t)=>{
  const root=window.river.engine.scene
  if(!boat.parent)root.add(boat,mirrored)
  for(let g of [boat,mirrored]){
   g.visible=t>=82&&t<89
   g.position.set(30-.19*(t-82),17+.63*(t-82),-1.55+.019*Math.sin(t*1.6))
   g.rotation.set(.006*Math.sin(t*2.09),.018*Math.cos(t*1.42),.294+.022*Math.sin(t*.67))
  }
  figures.forEach((f,i)=>{f.rotation.x=.018*sin(1.56*t+i);f.rotation.y=.02*cos(t*.9-i*4.1)})
  time.value=t
 }
}
let animate
window.regatta=t=>{if(t>=82&&t<89||animate)(animate??=build())(t)}
