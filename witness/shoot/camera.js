// SPDX-License-Identifier: MIT
// ECNU coordinates are east, north, elevation, in metres.
// A camera track lists eye XYZ, aim XYZ and vertical FOV. Students are fictional.
;(()=>{
 const {engine,art,world}=river
 const {T,sites,position,height,createDance}=extras
 const {sin,cos,PI,hypot,atan2}=Math
 const mix=(a,b,u)=>a+(b-a)*u
 const ease=u=>u*u*(3-2*u)
 const gate=[[445,94,1.68,406,89,4.78,40],[442,102,1.64,398,91,5.5,39]]
 const paths={
  bridge:[2026,369.6,1,[46,-6.19,1.63,37,8,-1.2,49],[40,-7.55,1.63,29,16,1.1,48]],
  oldhall:[1930,19,1,[303,122,1.68,276,158,4.7,38],[300,132,1.65,285,177,7.6,35]],
  leave:[1930,33,.85,[417.5,75.5,1.66,407,70,2.54,41],[424.6,78,1.61,408,72,2.7,39]],
  return46:[1946,57.7,1,[295,135,1.66,257,121,3.54,39],[285,136.5,1.66,254,129,6.3,37]],
  found:[1951,68,1,[.33,-14.6,.58,-1.5,0,2.13,48],[-.19,-9.52,.58,.15,0,2.18,49],'inaugural',5],
  welcome:[1951,96,1,[1.43,-9.12,1.63,-.06,-1.22,2.26,42],[.055,-3.83,1.6,.24,-1,1.65,52],'welcome',2],
  class55:[1956,122,.44,[-1.29,-6.19,1.57,-.29,.42,2.47,45],[.01,-7.73,1.53,0,.57,2.08,40],'graduates',4],
  lesson61:[1965,161,0,[-1.15,-5.34,1.21,-1.75,.39,1.33,46],[-.90,-5.16,1.22,.45,.24,1.5,44],'defense',2],
  build72:[1975,173,.57,[.56,-3.74,1.59,.53,.71,1.44,43],[.08,-1.14,1.46,-.23,.12,1.01,42],'workshop',4],
  dance:[1984,233,1,[-1.25,-3.56,1.58,.04,1.22,1.39,55],[-.14,3.76,1.59,1.45,5.71,1.2,57],'dance'],
  defense:[1984,246,0,[.16,-5.85,1.25,-.85,-1.7,1.01,40],[-.03,-5.7,1.33,.5,.391,1.54,39],'defense',3],
  lib89:[1995,291.2,1,[93,94,1.63,93,117.4,5.6,51],[97.16,102,1.67,94.4,117.4,3.72,54]],
  gate94:[1995,40,1,...gate],gate:[2026,40,1,...gate],
  walk:[2026,415,1,[101,7.86,1.7,77,.5,1.05,49],[91,5.1,1.7,60,-4,2.42,48]],
  air:[2026,410,0,[51,-79,51,-65,56,8,52],[217,-300,243,26,43,5,50]],
  back:[2026,360,1,[43,-7.05,1.63,85,-.1,1.67,47],[49,-5.75,1.64,84,1,1.38,47]],
  today:[2026,407,1,[-.23,-6.6,1.52,1.15,5,1.86,49],[.03,-.07,1.54,-1.28,6.22,1.72,45]],
  boat:[2015,227,0,[-.24,-1.82,1.25,.06,.36,1.04,59],[-.19,-1.58,1.28,.19,1.67,1.15,52]],
 }
 paths.reunion90=[1995,...paths.class55.slice(1)]
 paths.invite=[2026,421,.74,[-.94,-6.63,1.63,.32,-.2,1.33,45],[-.31,-1.69,1.535,-.293,-.18,1.13,50],'graduates',4]
 paths.approach=[2026,413,.38,[-.43,-8.38,1.604,.18,-.63,1.39,41],[-1.16,-6.45,1.646,.31,-1.30,1.43,46],'graduates',4]
 paths.posed=[2026,429,.018,[-.051,-7.74,1.55,-.043,.57,1.32,35],[.01,-7.73,1.53,0,.57,1.31,35],'graduates',4]
 let dance,deck
 function boatAt(u){
   const root=engine.scene,start=root.children.length
   window.regatta(82+.01+6.97*u)
   if(!deck){
     deck=root.children[start]
     const f=deck.children.filter(o=>o.isGroup)
     for(const mirror of [deck,root.children[start+1]])mirror.children.filter(o=>o.isGroup).forEach(o=>{if(o.position.y< -1.2)o.visible=false})
     deck.updateMatrixWorld(true)
   }
   deck.updateMatrixWorld(true)
   return point=>new T.Vector3(...point).applyMatrix4(deck.matrixWorld).toArray()
 }
 function point(name,id){
   const [year,start,walk,A,B,layer,shift]=paths[name],sec=id/24,v=sec/8,u=.56*v+.44*ease(v),t=start+sec
   let [x,y,z,a,b,c,fov]=A.map((k,j)=>mix(k,B[j],u))
   if(name==='dance'){
     x=-1.33+1.23*ease(Math.max(0,Math.min(1,(u-.485)/.28)))
     a+=1.24*sin(2*PI*u);c+=.12*sin(PI*u)
   }
   if(name==='class55'||name==='reunion90'){
     const settle=ease(Math.min(1,1.42*u))
     ;[x,y,z,a,b,c,fov]=A.map((k,j)=>mix(k,B[j],settle))
   }
   if(name==='invite'){
     const q=ease(Math.min(1,sec/3.06)),step=ease(Math.max(0,Math.min(1,(sec-4.59)/3.39)))
     x=-1.16+.47*q+.39*step;y=-6.45+3.21*q+1.27*step
     a=.31+.16*q-.764*step;b=-1.30+1.16*step;c=1.43+.122*q-.704*step
     z=1.646-.046*q-.17*step
     fov=46+5*step
   }
   if(name==='build72')c+=.17*sin(PI*u)
   if(name==='defense')c+=.14*sin(PI*u)
   if(name==='boat'){a+=.34*sin(2*PI*u);c-=.14*sin(PI*u)}
   if(name==='bridge')a-=3.1*sin(1.4*PI*u)
   if(name==='today')a+=1.08*sin(2*PI*u)
   if(name==='found'){a-=1.92*sin(2*PI*u);c+=.43*sin(PI*u)}
   if(name==='welcome'){a+=.64*sin(1.8*PI*u);c-=.2*sin(1.8*PI*u)}
   const yaw=atan2(a-x,b-y)
   const stride=sec*5.4
   const side=.027*sin(stride)*walk+.008*cos(1.63*sec)
   x+=side*cos(yaw);y-=side*sin(yaw)
   z+=.019*sin(2*stride+.35)*walk+.0065*sin(2.03*sec)
   if(name==='bridge'||name==='back')z+=height(x,y)
   let place=q=>q
   if(layer==='dance')place=([i,j,k])=>[i-92,j+168,k+.15]
   else if(layer)place=q=>position(layer,q)
   else if(name==='boat')place=boatAt(v)
   if(name!=='boat'&&deck)regatta(95)
   const [X,Y,Z]=place([x,y,z]),[dx,dy,dz]=place([a,b,c]).map((k,j)=>k-[X,Y,Z][j])
   const p={x:X,y:Y,z:Z,fov,t,focus:hypot(dx,dy,dz),year,yaw:atan2(dx,dy)+.0025*sin(sec*2.12),pitch:atan2(dz,hypot(dx,dy))+.0013*sin(sec*2.2)}
   if(layer==='dance'){
     dance??=createDance({low:false,time(){},draw:q=>{dance.venue=q.venue}})
     dance(v*7)
     p.venue=dance.venue
     p.venue.cam.position.set(x,y,z)
     p.venue.cam.rotation.set(PI/2+p.pitch,0,-p.yaw,'ZXY')
   }else if(layer){
     p.venue=name==='approach'?window.indoor('invite',layer,p,0,shift):window.indoor(name,layer,p,sec,shift)
   }
   if(name==='today'){
     const room=art.rooms.track(18,u)
     Object.assign(p,{scene:room.scene,id:room.id})
     if(!art.rooms.valid(p))throw Error('Blocked B112 pose')
     seminar(p,t)
   }
   if(name==='reunion90')p.t+=170
   window.neighbors(name,p,sec)
   return p
 }
 window.cameraFrame=(name,f)=>{
   window.clearWalkway=['reunion90','invite','approach','lib89','posed'].includes(name)
   for(let i=0;i<2;i++){
     const p=point(name,f+.125+.25*i)
     engine.time(p.t)
     if(name.startsWith("gate"))p.t+=280
     engine.draw(i===0?{...p,save:true}:{...p,dissolve:.5})
   }
   return world
 }
})()
