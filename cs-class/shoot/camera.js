// SPDX-License-Identifier: MIT
// World paths use the ECNU-Bell east / north / height coordinates, in metres.
;(()=>{
 const {world,engine,art}=river;
 const mix=(a,b,u)=>a+(b-a)*u;
 const paths={
  oldcs:[2015,230,[-103,-161,32,-49,-125,5,42],[-73,-179,24,-54,-131,6,44]],
  bus:[2015,40.6,[445,95,2.58,401,93,4.44,44],[441,105,2.41,399,89,4.52,42]],

  physics:[1975,142,[-120,-114,24,-72,-177,8,42],[-82,-129,13,-74,-171,9,40]],
  students:[1975,114.7,[50,-8.85,2.12,6,-21.3,1.68,39],[32,-14.16,2.16,-10,-25.96,1.55,38]],
  tower:[2026,382,[-50,-18,36,-195,55,35,45],[-79,53,45,-200,56,38,48]],
  closing:[2026,413,[73,-80,40,-132,35,12,54],[174,-217,143,-85,31,7,49]],

  // year, simulation start, and two [eye xyz, aim xyz, vertical FOV] keys.
  math58:[1956,107,[-69,-21,44,-22,-72,2,44],[-32,-36,21,-21,-74,5,37]],
 };
 // An illustrative B112 seminar. Re-use only anonymous audience and presenter rigs.
 // No claims about the identity of the participants or a specific meeting.
 let animate=null;
 function seminar(p,t){
   const scene=p.scene;
   if(!animate){
     const seats=scene.children.find(o=>o.isInstancedMesh && o.count===144);
     const monitors=scene.children.find(o=>o.isInstancedMesh && o.geometry.attributes.position.count===125420*3);
     if(!seats||!monitors)throw Error('B112 room format differs from ECNU-Bell 3.0');
     const audience=art.kit.get('inaugural'),speaker=art.kit.get('expo');
     const cast=audience.scene.children.find(o=>o.isGroup).children.filter(o=>o.name==='听众');
     const teacher=speaker.scene.children.find(o=>o.isGroup).children.find(o=>o.name==='展位讲解员');
     if(!cast.length||!teacher)throw Error('Anonymous figures missing');
     const bodies=[];
     const matrix=seats.matrix.clone();
     let k=0;
     for(let row=0;row<8;row++)for(let side=0;side<=1;side++){
       const mask=[0x4e,0x3e,0x67,0x29,0x3c,0x17,0x0c,0x33,0x18,0x06,0x23,0x34,0x06,0x02,0x00,0x04][2*row+side];
       for(let j=0;j<8;j++)if(mask & (1<<j)){
         seats.getMatrixAt(row*16+side*8+j,matrix);
         const base=cast[(k*7+row)%cast.length];
         const student=base.clone(true);
         const e=matrix.elements,x=e[12],y=e[13];
         student.position.set(x,y-.015,.002);
         student.scale.setScalar(.96+.04*Math.sin(k*12.5));
         const yaw=Math.PI+.52*Math.atan2(x+.9,6.4-y);
         student.rotation.set(0,0,yaw);
         bodies.push([student,yaw]);scene.add(student);k++;
       }
     }
     const lamp=speaker.scene.children.find(o=>o.isHemisphereLight).clone();
     lamp.intensity=1.55;
     const shine=speaker.scene.children.find(o=>o.isDirectionalLight).clone();
     shine.position.set(-1,-2.6,4);
     shine.color.setHex(0xffede3);shine.intensity=1.35;
     const rim=shine.clone();rim.position.set(1,2,4);rim.intensity=.98;
     rim.color.setHex(0xd5ebff);
     scene.add(lamp,shine,rim);
     teacher.position.set(-1.65,6.37,.012);
     teacher.rotation.set(0,0,.13);
     scene.add(teacher);
     // Remap the stock meeting title to a wordless graph on each display.
     const screen=monitors.material.clone(),phase={value:0};
     monitors.material=screen;
     screen.uniforms.phase=phase;
     screen.fragmentShader='uniform float phase;\n'+screen.fragmentShader.replace('void main(){',`
       float edge2(vec2 p,vec2 a,vec2 b){
         vec2 r=b-a;
         return length(p-a-r*clamp(dot(p-a,r)/dot(r,r),0.,1.));
       }
       void main(){
         vec2 uv;
         if(pos.y>6.9&&pos.x>-2.)uv=(pos.xz-vec2(0.,2.279))/vec2(1.608,1.012);
         else if(pos.y>6.9)uv=(pos.xz-vec2(-5.22,2.405))/vec2(1.048,.592);
         else if(pos.x<0.)uv=(pos.yz-vec2(-1.01,2.386))/vec2(1.003,.572);
         else uv=(pos.yz-vec2(pos.y<0.?-3.388:2.255,2.395))/vec2(1.086,.611);
         if(max(abs(uv.x),abs(uv.y))<1.003){
           vec3 ink=vec3(.035,.116,.176)+vec3(.012,.119,.186)*(.5+.5*uv.y);
           vec2 last=vec2(-.76,-.05);
           for(int j=0;j<12;j++){
             float k=float(j);
             vec2 b=vec2(-.71+1.42*k/11.,(.36+.17*sin(phase*.42+k*.92))*sin(2.36*k+.34));
             float h=smoothstep(.3,.99,cos(phase*1.2-k*.56));
             ink+=vec3(.1,.38,.51)*(1.-smoothstep(.005,.014,edge2(uv,b,last)));
             vec2 delta=(uv-b)*vec2(1.63,1.);
             ink+=mix(vec3(.22,.75,.78),vec3(.96,.59,.17),h)*(1.-smoothstep(.036,.054,length(delta)));
             ink+=.33*vec3(.4,.87,1.)*exp(-42.*dot(delta,delta));
             last=b;
           }
           gl_FragColor=vec4(ink,1.);return;
         }`);
     animate=(pose,now)=>{
       phase.value=now;
       speaker.sync(pose,now);audience.sync(pose,now);
       teacher.rotation.z=.17+.123*Math.sin(.67*now);
       for(let i=0;i<bodies.length;i++){
         const [s,y]=bodies[i];s.rotation.z=y+.014*Math.sin(.94*now+1.7*i);
       }
     };
   }
   animate(p,t-409);
 }

 function indoor(name,u,t){
   const isHall=name==='hall';
   const p=art.rooms.track(isHall?18:43,u);
   if(isHall){
     Object.assign(p,{x:mix(-.21,.18,u),y:mix(-6.52,.39,u),z:mix(1.43,1.56,u),
       yaw:mix(.018,-.075,u),pitch:mix(.019,.052,u),fov:mix(49,42,u)});
     seminar(p,t);
   }
   if(!art.rooms.valid(p))throw Error('Blocked camera in '+name+': '+u);
   return {...p,year:2026,t,focus:isHall?6:3};
 }
 function point(name,f){
   const a=f/192,u=.68*a+.32*(a*a*(3-2*a));
   if(!paths[name])return indoor(name,u,409+f/24);
   const [year,t,A,B]=paths[name];
   const [x,y,z,tx,ty,tz,fov]=A.map((q,i)=>mix(q,B[i],u));
   return {x,y,z,fov,year,t:t+f/24,focus:Math.hypot(tx-x,ty-y,tz-z),
     yaw:Math.atan2(tx-x,ty-y),pitch:Math.atan2(tz-z,Math.hypot(tx-x,ty-y))};
 }
 window.cameraFrame=(name,id)=>{
   for(let i=0;i<2;i++){
     const p=point(name,id+(i===0 ? .125 : .375));
     engine.time(p.t);
     engine.draw(i===0?{...p,save:true}:{...p,dissolve:.5});
   }
   return world;
 };
})();
