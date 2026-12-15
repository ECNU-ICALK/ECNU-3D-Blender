// SPDX-License-Identifier: MIT
// Draw the campus mesh itself, first as a calibrated lattice and then in colour.
// The moving reveal is a visual metaphor, not output from a research system.
import * as T from 'three'
import {createRooms} from './inside/index.js'
import {step} from './kit.js'
export async function create(){
 const rooms=createRooms();await rooms.ready
 const id=42
 const scene=rooms.get(id).scene, camera=new T.PerspectiveCamera(42,1920/900,.035,90)
 const sweep={value:0},wait={value:0}
 const materials=new Set()
 scene.background=new T.Color('#112731')
 scene.traverse(o=>{
  const m=o.material
  if(!m?.uniforms?.room||materials.has(m))return
  materials.add(m);m.uniforms.sweep=sweep;m.uniforms.wait=wait
  m.fragmentShader='uniform float sweep; uniform float wait;\n'+m.fragmentShader.replace('gl_FragColor=vec4(c,',`
   vec3 g=pos*12.;
   vec3 p=abs(fract(g+.5)-.5)/max(1e-4+fwidth(g),vec3(.015));
   vec3 ls=1.-smoothstep(vec3(.4),vec3(1.2),p);
   float lines=dot(abs(n),vec3(max(ls.y,ls.z),max(ls.z,ls.x),max(ls.x,ls.y)));
   float dots=dot(abs(n),vec3(ls.y*ls.z,ls.x*ls.z,ls.x*ls.y));
   float depthShade=dot(c,vec3(.22,.65,.13));
   vec3 scan=vec3(.022,.07,.103)+vec3(.37,.86,.85)*(.13*lines+.42*dots+.58*depthShade);
   float d0=pos.x*.92+pos.y*.42+pos.z*.18-sweep;
   c=mix(c,scan,smoothstep(-.08,.1,d0)*wait)+vec3(.51,.41,.24)*exp(-abs(d0)*22.)*wait;
   gl_FragColor=vec4(c,`)
  m.needsUpdate=true
 })
 return {scene,camera,update(u){
  const p=rooms.track(id,.055+.89*u)
  camera.position.set(p.x,p.y,p.z)
  camera.rotation.set(Math.PI*.5+p.pitch-.025,0,-p.yaw-.11*u,'ZXY')
  camera.fov=p.fov*0.87+3*u;camera.updateProjectionMatrix()
  sweep.value=-5+11*step(.15,.85,u);wait.value=1-step(.78,.90,u)
 }}
}
