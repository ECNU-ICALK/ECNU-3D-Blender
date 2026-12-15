// SPDX-License-Identifier: MIT
// Pedestrians use procedural joint positions. Paths are illustrative and do
// not identify historic participants, their clothes or exact queue lengths.
;(()=>{
 const {T,figure,bindMotion,height,makeGuide,makePerson,shade}=extras
 const {sin,cos,PI}=Math
 const cache=new Map()
 const actors=new Set(['gate','gate94','lib89','oldhall','return46','leave'])
 const shades=new Map()
 function materialize(root){
   root.traverse(o=>{
    if(!o.isMesh)return
    if(!shades.has(o.material))shades.set(o.material,shade(o.material.clone(),o.material.name))
    o.material=shades.get(o.material)
    o.castShadow=true;o.receiveShadow=true
   })
 }
 function create(name){
   const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.11,1700)
   const venue={scene,cam,inside:false,inverse:new T.Matrix4(),hole:new T.Vector4(),shadowRefresh:true,deep:.08}
   const light=new T.HemisphereLight(0xf5f2ff,0xad9f8a,1.44)
   light.position.set(0,0,8);scene.add(light)
   const key=new T.DirectionalLight(0xffedbd,2.02)
   key.position.set(-3,-4,6);scene.add(key)
   const edge=new T.DirectionalLight(0xffdbbb,.78)
   edge.position.set(3,4,2.2);scene.add(edge)
   const floor=new T.PlaneGeometry(1,1),dusk=new T.ShaderMaterial({
     transparent:true,depthWrite:false,
     vertexShader:'varying vec2 tc;void main(){tc=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:'varying vec2 tc;void main(){gl_FragColor=vec4(.075,.061,.052,.72*pow(1.-smoothstep(.015,.50,length(tc)),1.48));}'})
   const crew=[]
   function actor(person,x,y,angle,speed,phase=0,bike=false,z=.075){
     const o=person.root
     materialize(o);scene.add(o)
     const shadow=new T.Mesh(floor,dusk);shadow.scale.set(bike?2.25:1.4,bike?.78:.75,1);scene.add(shadow)
     crew.push(t=>{
       const d=t*speed
       o.position.set(x+d*cos(angle),y+d*sin(angle),z)
       o.rotation.z=angle
       person.pose(phase+d,t)
       shadow.position.copy(o.position);shadow.position.z+=.021;shadow.rotation.z=angle
     })
   }
   function student(index,x,y,a,speed,cyc=false){actor(makePerson(index,cyc),x,y,a,speed,index*1.84,cyc)}
   function guide(year,x,y,a,speed,phase=0){actor(makeGuide(year),x,y,a,speed,phase)}
   function queue(i,x,y,rot,mode,standing=true){
    const colors=mode==='old'?[0xcac0a8,0xe0dbca,0x474e4e,0x36516b,0x716654]:[0xccb888,0xd9ded7,0x345962,0x424657,0xb48542,0x773932,0x455f84]
    const f=i%3!==1,book=i%3!==2
    const body=figure({sex:f?'f':'m',height:f?1.594+.057*sin(i):1.711+.055*cos(i),age:20+i%4,hair:f?i%2?'bob':'braid':'side',
      seed:58+i,detail:0,style:f&&mode==='old'?'dress':i%3?'shirt':'mao',coat:colors[i%colors.length],pants:i%2?0x434456:0x3b4541,
      smile:.35,yaw:.32*sin(i*35),pitch:.05*cos(i*37),...(book?{R:[-.157,-.244,.961],Rdir:[.94,.12,-.04],Rgrip:'hold'}:{})})
    if(book){
     const o=new T.Mesh(new T.BoxGeometry(.177,.044,.245),new T.MeshStandardMaterial({color:i%2?0x365666:0x993e24}))
     o.position.set(-.102,-.214,1.013);o.rotation.y=-.15;body.add(o)
    }
    materialize(body)
    const holder=new T.Group();holder.add(body);scene.add(holder)
    body.userData.extra=true
    const move=bindMotion(body,'library')
    const shadow=new T.Mesh(floor,dusk);shadow.scale.set(1.15,.72,1);scene.add(shadow)
    holder.position.set(x,y,.073);shadow.position.set(x,y,.098)
    crew.push(t=>{move(t);holder.rotation.z=rot+.019*sin(i*54.31+t*1.96)})
   }
   if(name==='lib89'){
     for(let i=0;i<14;i++){
       const u=Math.min(i,3),v=Math.max(i-3,0)
       queue(i,94.6+.223*u-.763*v+.142*sin(i*73),116.3-.815*u-.238*v+.115*cos(i*32),i<3?3.42+.165*sin(i):1.87+.25*cos(i*2.76),'library')
     }
     guide(1984,98.94,102.56,1.964,1.16,.4)
     student(6,89.7,103.47,.311,1.29)
   }else if(name==='oldhall'){
     guide(1930,296,139.61,1.866,1.13)
     queue(2,285,153.84,1.84,'old');queue(1,285.88,154.21,4.29,'old')
     queue(3,299.4,156.28,3.68,'old');queue(4,298.57,155.68,.96,'old')
   }else if(name==='return46'){
     guide(1930,276,143.21,3.49,1.12,.55)
     queue(2,265.4,132.3,2.91,'old');queue(1,265.81,133.11,-.45,'old')
     queue(4,265.1,133.54,.48,'old')
   }else if(name==='leave'){
     guide(1930,404.9,71.69,.29,1.006,.92)
     queue(1,400.13,69.77,1.18,'old');queue(2,400.99,69.18,4.1,'old')
   }else{
     const a=-1.304
     // In 1994 the foreground traffic consists of riders; the base scene
     // supplies the passing modern bus, only on the contemporary camera.
     if(name==='gate94'){
       student(3,426.3,116.46,a,4.01,true)
       student(10,429.23,110.29,a,4.35,true)
       student(0,432.1,89.2,a+PI,3.26,true)
       student(4,431.6,85.25,a+PI,3.91,true)
       guide(1995,420.9,99.8,PI+.286,1.34,.22)
       guide(1984,413.3,90.91,.286,1.21,.16)
     }else{
       student(9,422.66,115.89,a,3.67,true)
       student(4,431.51,88.68,a+PI,3.48,true)
       guide(2026,421.7,99.89,PI+.286,1.31,.18)
       student(8,420.78,100.69,PI+.286,1.32)
       student(7,411.46,91.1,.286,1.37)
     }
   }
   return (p,t)=>{
     for(const f of crew)f(t)
     cam.position.set(p.x,p.y,p.z)
     cam.rotation.set(PI/2+p.pitch,0,-p.yaw,'ZXY')
     p.venue=venue
   }
 }
 window.neighbors=(name,p,t)=>{
   if(!actors.has(name))return
   if(!cache.has(name))cache.set(name,create(name))
   cache.get(name)(p,t)
 }
})()
