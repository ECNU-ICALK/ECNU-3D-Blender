// SPDX-License-Identifier: MIT
// Coordinates use the original campus ENU frame, in metres.
;(()=>{
  const {world,engine,art} = river;
  const mix = (a,b,u) => a+(b-a)*u;
  const interiors = {room:15, lab:40, robots:42};
  // [east, north, height, target east, target north, target height, vertical FOV].
  const cameras = {
    math:[[20,-12,31,-22,-73,6,42],[-31,-45,12,-41,-76,8,39]],
    old:[[65,-57,37,20,-19,1,44],[56,-23,21,-34,-34,3,44]],
    gate:[[-145,67.5,4.9,-181,57.1,7,51],[-165.4,61.6,5.64,-185,56.8,6.5,46]],
    river:[[79,-115,57,-62,60,5,57],[151,-205,133,-49,63,5,53]],
  };
  // A camera spline in the local coordinates of the removable sets.
  // Control points are eye xyz, focus target xyz, vertical field of view.
  const inserts={
    hands:[162,[
      [.62,-1.43,1.45,.36,.21,1.05,31],
      [.39,-.87,1.29,.055,.065,.923,37],
      [-.13,-.62,1.24,-.267,.107,.852,37],
      [-.56,-.61,1.23,-.297,.121,.862,30]]],
    exhibit:[120,[
      [-.74,-5.39,1.88,.09,.5,1.48,37],
      [-.43,-4.31,1.79,.25,.66,1.51,36],
      [.27,-3.43,1.62,.41,.81,1.47,36],
      [.62,-2.93,1.48,.43,.83,1.47,38]]],
    demo:[174,[
      [-.08,-2.13,1.48,-.24,.16,1.16,36],
      [-.18,-1.68,1.46,-.265,.11,1.105,36],
      [-.47,-1.27,1.46,-.32,.045,.981,31],
      [-.77,-.57,1.24,-.181,-.05,.86,27]]]
  };
  // Remove only the six rows of type on the educational example supplied
  // with the museum model. The historical problem itself is undocumented.
  // Dimensions follow tty() and expo() in lesson/src/sets/lab.js.
  const cleared=new WeakSet();
  function blankPracticePage(scene){
    if(cleared.has(scene))return;
    const a=.93-Math.PI,C=Math.cos(a),S=Math.sin(a),c=Math.cos(-.191),s=Math.sin(-.191);
    let faces=0;
    for(const mesh of scene.children){
      if(!mesh.isMesh||!mesh.geometry.index)continue;
      const g=mesh.geometry,p=g.attributes.position;
      const onLetter=new Uint8Array(p.count);
      let count=0;
      for(let i=0;i<p.count;i++){
        const z=p.getZ(i)-.717-.263;
        if(z<.029||z>.172)continue;
        const x=p.getX(i)-.078,y=p.getY(i)+.225;
        const u=C*x+S*y,v=-S*x+C*y+.034-.049;
        if(Math.abs(u)<.09&&Math.abs(c*v+s*z+.0017)<.00020){
          onLetter[i]=1;count++;
        }
      }
      if(!count)continue;
      const idx=g.index.array,out=[];
      for(let i=0;i<idx.length;i+=3){
        if(onLetter[idx[i]]&&onLetter[idx[i+1]]&&onLetter[idx[i+2]])faces++;
        else out.push(idx[i],idx[i+1],idx[i+2]);
      }
      g.setIndex(out);
    }
    if(faces<10)throw Error('Unexpected exhibition geometry. Verify that the practice page is blank.');
    cleared.add(scene);
  }
  function insert(name,frame) {
    const [count,[a,b,c,d]]=inserts[name];
    const f=frame/count,u=f*.61+.39*f*f*(3-2*f),v=1-u;
    const [i,j,k,l,m,n,fov]=a.map((x,h)=>x*v*v*v+3*b[h]*u*v*v+3*c[h]*u*u*v+d[h]*u*u*u);
    const math=name==='hands',[e,h,w,y0]=math?[-43.35,-74.21,8.24,-5]:[-77.4,-158.5,.18,-6];
    const angle=Math.PI+.268,C=Math.cos(angle),S=Math.sin(angle);
    const x=e+C*i-S*(j-y0),y=h+S*i+C*(j-y0),z=w+k;
    const dx=C*(l-i)-S*(m-j),dy=S*(l-i)+C*(m-j),dz=n-k;
    const t=(math?181:name==='exhibit'?203:208)+frame/24;
    const p={x,y,z,yaw:Math.atan2(dx,dy),pitch:Math.atan2(dz,Math.hypot(dx,dy)),fov,
      focus:Math.hypot(dx,dy,dz),year:1975,t};
    const venue=art.venue(t,p);
    if(!math)blankPracticePage(venue.scene);
    return {...p,venue};
  }
  function pose(name,frame) {
    if(name in inserts)return insert(name,frame);
    // 1975 is the available campus model closest to both 1972 and 1979.
    const historical=name==='math'||name==='old';
    const f=frame/(historical?144:240);
    const u=.7*f+.3*f*f*(3-2*f);
    if(name==='entry'){
      // Third-floor workshop. Begin at the threshold to keep the edges of
      // the removable classroom set out of view. Figures are generic extras.
      const tau=frame/174,t=mix(173.81,180.77,tau),p=art.frame(t);
      p.pitch-=.022*tau*tau;
      p.fov-=1.6*(1-tau);
      return {...p,year:1975,t,venue:art.venue(t,p)};
    }
    if(name in interiors){
      const p=art.rooms.track(interiors[name], .045+.91*u);
      if(name==='robots'){
        p.yaw+=u*.115;
        p.fov+=u*3;
        p.pitch-=.022;
      }
      if(name==='lab'){
        p.fov+=5+u*7;
        p.pitch-=.030+.168*u+.05*Math.sin(Math.PI*u);
        p.yaw+=.034*u;
      }
      if(!art.rooms.valid(p)) throw Error('Interior camera blocked: '+name+' '+frame);
      return {...p,year:2026,focus:4.2,t:413+frame/24};
    }
    const [a,b]=cameras[name];
    const [x,y,z,tx,ty,tz,fov]=a.map((v,i)=>mix(v,b[i],u));
    return {x,y,z,yaw:Math.atan2(tx-x,ty-y),pitch:Math.atan2(tz-z,Math.hypot(tx-x,ty-y)),
      focus:Math.hypot(tx-x,ty-y,tz-z),year:historical?1975:2026,fov,t:(historical?164:name==='gate'?385:380)+frame/24};
  }
  window.cameraFrame=(name,id)=>{
    // Two temporal samples at a 180-degree shutter.
    for(let i=0;i<2;i++){
      const p=pose(name,id+(i===0?.125:.375));
      engine.time(p.t);
      engine.draw(i===0?{...p,save:true}:{...p,dissolve:.5});
    }
    return world;
  };
})();
