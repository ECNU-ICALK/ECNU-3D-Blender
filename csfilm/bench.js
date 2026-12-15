// SPDX-License-Identifier: MIT
// A teaching demonstrator, not a model of a particular commercial kit.
// The indicator sequence illustrates an 8-bit running sum. No live I/O.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {V,PI,add,mesh,group,box,cylinder,torus,tube,plane,spot,setup,table,canvas,halo,mat,rng} from './kit.js';

const TAU=2*PI;
const green=mat('#135445',.22,.46),solder=mat('#b4c3bb',.88,.25),
  rim=mat('#b4a88c',.78,.33),gold=mat('#dbad6b',.73,.24),iron=mat('#223136',.72,.28),
  chip=mat('#171d22',.1,.57),black=mat('#0a1215',.26,.61),ceramic=mat('#ded2aa',.24,.35),
  paint=mat('#174149',.37,.34),red=mat('#ab3a20',.14,.48),navy=mat('#153757',.22,.43);
const top=(g,m,x,y,z,w,h)=>plane(g,m,x,y,z,w,h,true);
function label(g,x,y,z,w,h,text,bg='#132a31',fg='#f6db9f',size=78){
 const tex=canvas(Math.min(1536,Math.round(128*w/h)),128,(c,W,H)=>{
   c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=fg;c.textAlign='center';
   c.textBaseline='middle';c.font='600 '+size+'px "PingFang SC","Noto Sans CJK SC","Microsoft Yahei",sans-serif';
   c.fillText(text,W/2,H*.509,W-12);
 });
 const m=mat('#ffffff',.16,.48,{map:tex});
 return top(g,m,x,y,z,w,h);
}
function screw(g,x,y,z,r=.083){
 cylinder(g,solder,x,y,z,r,.042,'y',14);
 box(g,black,x,y+.023,z,r*1.44,.005,r*.26).rotation.y=Math.sin(x*3+z)*2;
}
function traces(index){
 return canvas(768,1000,(c,w,h)=>{
   const random=rng(388+index);
   c.fillStyle=['#134939','#123f41','#145348'][index];c.fillRect(0,0,w,h);
   for(let k=0;k<32000;k++){
     c.fillStyle=random()>.51?'#fff0ac0c':'#061b291a';
     c.fillRect(random()*w,random()*h,1+random()*3,2);
   }
   c.beginPath();c.lineWidth=3;c.strokeStyle='#8ccdb0';
   c.strokeRect(16,16,w-32,h-32);
   for(let i=0;i<42;i++){
     let x=48+16*i,z=727+Math.round(random()*4)*24;
     let delta=i<21?1:-1;
     c.strokeStyle=i%5?'#3a826d':'#9c9759';c.lineWidth=3;
     c.beginPath();c.moveTo(x,z); c.lineTo(x,z-36-i%6*12);
     c.lineTo(x+delta*60,z-96-i%6*12);c.lineTo(x+delta*60,524);
     c.lineTo(x+delta*26,490);c.lineTo(x+delta*26,230+i%7*13);c.stroke();
     for(const [a,b] of [[x,z],[x+delta*26,230+i%7*13]]){
       c.beginPath();c.fillStyle='#ceb979';c.arc(a,b,6,0,TAU);c.fill();
       c.beginPath();c.fillStyle='#082b2a';c.arc(a,b,3,0,TAU);c.fill();
     }
   }
   c.fillStyle='#ede8c9';c.font='bold 19px monospace';
   c.fillText('D7',67,650);c.fillText('D0',666,650);
   c.fillText(['ALU','RAM','CTRL'][index],316,219);
   for(let i=0;i<8;i++){
     c.fillText(String(7-i),106+i*78,945);
     c.fillRect(99+i*78,780,28,5);
   }
 });
}
function ic(g,x,z,word,legs=8){
 const a=group(g,x,0,z);
 box(a,black,0,.077,0,1.55,.12,.58,.044);
 box(a,chip,0,.209,0,1.47,.203,.519,.047);
 for(const s of [-1,1])for(let i=0;i<legs;i++){
   const X=1.30*(i/(legs-1)-.5);
   box(a,solder,X,.113,s*.319,.069,.142,.046);
   box(a,solder,X,.185,s*.28,.069,.032,.115);
   box(a,gold,X,.039,s*.356,.085,.026,.109);
 }
 cylinder(a,black,-.633,.311,-.136,.039,.007);
 label(a,.067,.313,0,1.08,.235,word,'#191e20','#afb2a1',71);
}
function contact(g,x,z,color,connected){
 cylinder(g,black,x,.057,z,.134,.085,'y',16);
 cylinder(g,color,x,.142,z,.111,.118,'y',16);
 cylinder(g,gold,x,.205,z,.067,.015,'y',16);
 cylinder(g,black,x,.216,z,.047,.014,'y',16);
 if(connected){
   cylinder(g,gold,x,.253,z,.034,.09,'y',12);
   cylinder(g,color,x,.379,z,.081,.203,'y',16);
   for(let i=0;i<3;i++)cylinder(g,color,x,.405+i*.039,z,.091,.018,'y',16);
 }
}
function mergeParts(root){
 // Static machined pieces are batched by finish, separate from the lamps.
 root.updateMatrixWorld(true);
 const inverse=root.matrixWorld.clone().invert(),batches=new Map();
 root.traverse(o=>{
   if(!o.isMesh||o.userData.lamp||o.material.map)return;
   if(!batches.has(o.material))batches.set(o.material,[]);
   batches.get(o.material).push(o);
 });
 for(const [material,objects] of batches){
   if(objects.length<3)continue;
   const list=objects.map(o=>{
     const g=o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
     g.applyMatrix4(inverse.clone().multiply(o.matrixWorld));return g;
   });
   const merged=mergeGeometries(list);
   if(merged){
     mesh(root,merged,material,0,0,0);
     for(const o of objects)o.removeFromParent();
   }
   list.forEach(g=>g.dispose());
 }
}
export function create(id,env){
 const {scene,camera,eye}=setup(env,32,'#061216',.41);
 scene.fog.density=.009;
 table(scene,'#4a291b');
 const g=group(scene,0,0,0),lights=[];
 box(g,iron,0,.49,0,20.1,.946,9.62,.24);
 box(g,rim,0,.94,0,20.14,.14,9.67,.055);
 box(g,paint,0,1.063,0,19.84,.217,9.41,.09);
 box(g,black,0,1.201,0,19.15,.11,8.5,.04);
 box(g,paint,0,1.266,0,18.94,.079,8.28,.038);
 for(const side of [-1,1]){
   for(const z of [-4.22,4.22]){
     box(g,rim,side*9.54,1.18,z,.52,.106,.57,.045);
     screw(g,side*9.54,1.233,z);
   }
   box(g,rim,side*6.18,.59,4.91,1.01,.7,.136,.064);
   box(g,iron,side*6.18,.66,5,.49,.44,.121,.052);
   box(g,solder,side*6.18,.69,5.08,.54,.15,.095);
   box(g,iron,side*5.1,1.18,-4.47,1.38,.165,.46,.055);
   cylinder(g,solder,side*5.1,1.249,-4.47,.114,1.44,'x',22);
 }
 box(g,black,0,.52,5.52,4.46,.43,.35,.103);
 for(const i of [-1,1])box(g,rim,i*2.21,.55,5.1,.29,.36,1.17,.068);
 const lamps=(p,x,z,color,j,b)=>{
   cylinder(p,black,x,.061,z,.167,.091,'y',22);
   torus(p,rim,x,.114,z,.135,.014,'y');
   const m=mat('#531708',.1,.18,{emissive:new T.Color(color),emissiveIntensity:0});
   const dome=mesh(p,new T.SphereGeometry(.119,16,10),m,x,.138,z);
   dome.userData.lamp=true;
   const h=halo(p,x,.27,z,color,.932,.32);
   lights.push({j,b,m,h});
 };
 // Power and eight pairs of input switches at the left of the case.
 const left=group(g,-7.015,1.322,0);
 box(left,iron,0,.08,0,4.08,.16,7.23,.065);
 label(left,0,.171,-2.97,3.48,.52,'计算机原理实验','#1d3036','#f2dab2',83);
 box(left,black,-1.15,.3,-1.96,.84,.31,.84,.092);
 box(left,red,-1.15,.46,-1.96,.626,.145,.714,.065).rotation.x=-.19;
 label(left,.57,.168,-2.2,1.72,.37,'POWER','#233136','#cfceb0');
 for(let i=0;i<12;i++)box(left,black,i*.26-1.43,.173,2.33,.145,.035,.72,.025);
 for(const s of [-1,1]){
   const a=group(left,0,.173,.68*s);
   box(a,black,0,.066,0,3.54,.117,.96,.053);
   for(let k=0;k<8;k++){
     const x=.405*(k-3.5);
     box(a,iron,x,.125,0,.286,.098,.805);
     box(a,ceramic,x,.217,(((k+3)*9+s)%4>1)?.154:-.154,.275,.129,.412,.04);
   }
 }
 // Linked plug-in boards: trace artwork, packaged logic, test sockets and vias.
 const X=[-2.38,2.24,6.86],panels=[];
 const cableColors=['#da3b25','#e8b73e','#31879a','#e1cda0','#a63a20','#3782b3'].map(c=>mat(c,.055,.337));
 for(let i=0;i<3;i++){
   const p=group(g,X[i],1.536,-.184);panels.push(p);
   box(p,black,0,-.136,0,4.342,.19,6.16,.055);
   box(p,green,0,-.037,0,4.22,.076,6.05,.029);
   top(p,mat('#ffffff',.245,.44,{map:traces(i)}),0,.006,0,4.21,6.035);
   for(let dx of [-1,1])for(let dz of [-1,1]){
     cylinder(p,gold,dx*1.901,.05,dz*2.781,.12,.09,'y',8);
     screw(p,dx*1.901,.108,dz*2.781,.086);
   }
   box(p,rim,0,.067,-2.332,3.38,.09,.834,.04);
   label(p,0,.117,-2.332,3.295,.779,['运算器','存储器','控制器'][i],'#0b2430','#ffefbf',91);
   for(let q=0;q<2;q++)for(let z=0;z<2;z++){
     ic(p,(q-.5)*1.83,-1.108+z*.912,['ALU','MEM','CTL'][i]+'   U'+(1+z*2+q));
   }
   for(let k=0;k<8;k++){
     const x=(k-3.5)*.435;
     lamps(p,x,.759,['#ff6c20','#3cdbbc','#ffad30'][i],i,7-k);
     contact(p,x,1.935,cableColors[(k+i)%6],true);
     cylinder(p,ceramic,x,.112,1.31,.063,.223,'x',10);
     for(const dx of [-.069,.038])cylinder(p,red,x+dx,.112,1.31,.064,.026,'x',10);
   }
 }
 // Patch cords stay below the indicator strip and arch over the front sockets.
 function bridge(i,a,j,b,k,drop){
   const A=X[i]+(a-3.5)*.435,B=X[j]+(b-3.5)*.435;
   const z=1.751,H=2.016;
   const pts=[[A,H,z],[A,H+.26,z+.187],[A+(B-A)*.18,H+.394,z+drop],
      [(A+B)*.5,H+.21,z+drop+.201],[B-(B-A)*.18,H+.4,z+drop],[B,H+.28,z+.19],[B,H,z]];
   tube(g,cableColors[k],pts,.052,43);
 }
 for(let j=0;j<4;j++){
   bridge(0,j+4,1,3-j,j,1.47-j*.268);
   bridge(1,4+j,2,3-j,(j+3)%6,1.6-j*.257);
 }
 for(const side of [0,2])for(let j=0;j<4;j++){
   const k=side===0?j:j+4, x=X[side]+(k-3.5)*.435;
   const z=3.73,sign=side===0?-1:1;
   const q=group(g,x+.52*sign,1.326,z);
   contact(q,0,0,cableColors[(j+side)%6],true);
   tube(g,cableColors[(j+side)%6],[[x,2.01,1.751],[x,2.33,1.94],
     [x+.27*sign,2.45,2.76],[x+.52*sign,2.16,3.58],[x+.52*sign,1.79,z]],.049,30);
 }
 // A row of ceramic capacitors and the rear terminal strip.
 for(let k=0;k<22;k++){
   const x=-4.44+k*.62;
   cylinder(g,k%3?navy:iron,x,1.576,-3.734,.178,.476,'y',20);
   cylinder(g,solder,x,1.825,-3.734,.152,.022,'y',20);
   box(g,iron,x,1.839,-3.734,.194,.008,.029).rotation.y=.78;
 }
 mergeParts(g);
 spot(scene,[-7,14,8],[0,1,0],0xffd8a6,565,.889,true);
 spot(scene,[10,10,-7],[3,1,0],0x94d7ff,421,.97);
 spot(scene,[2,5,11],[1,1,0],0xffae63,105,.98);
 const pilot=add(scene,new T.PointLight(0xff7c26,1.2,3.5,2),-2.4,2.08,.794);
 function update(u,sec){
   const f=.50*u+.50*u*u*(3-2*u);
   // Stop at 1+...+10 before moving in. The next shot reads this same byte.
   const n=1+Math.min(9,Math.floor(u*32));
   const values=[n*(n+1)/2,n*(n-1)/2,1<<(Math.floor(sec*5.6)%8)];
   for(const {j,b,m,h} of lights){
     const on=(values[j]>>b)&1;
     m.emissiveIntensity=on?3.7:.092;
     h.material.opacity=on?.46:0;
   }
   pilot.intensity=1.17+.31*Math.sin(sec*6.9);
   const v=Math.min(1,u*1.49), push=v*v*(3-2*v);
   eye([-5.5+3.34*push,13.5-6.7*push-.22*f,11.2-8.1*push-.25*f],[.24-2.62*push,1.48,.48*push],-.055*(1-push));
 }
 update(0,0);return {scene,camera,update};
}
