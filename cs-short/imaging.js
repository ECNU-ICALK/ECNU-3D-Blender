// SPDX-License-Identifier: MIT
// Entirely synthetic demonstration phantom, no scans or patient imagery.
import * as T from 'three'
import {PI,TAU,step,rng,add,mesh,group,mat,glow,box,cylinder,tube,plane,canvas,tag,halo,spot,setup,wood} from './kit.js'

function workstation(display) {
 const tex=canvas(1600,864,()=>{})
 const g=tex.image.getContext('2d'), rand=rng(357)
 const mint='#6cf0d9',gold='#ffd898',milk='#e9f7fc'
 const phantom=canvas(620,620,(c,w,h)=>{
  c.translate(w/2,h/2)
  function disk(x,y,r,color) {
   c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  }
  for(let [r,col] of [[292,'#a5a7b0'],[288,'#101216'],[281,'#53555c'],[271,'#19191d'],[265,'#bdbdc1'],[262,'#72737b']])disk(0,0,r,col)
  for(let i=0;i<11;i++) {
   const t=-PI/2+TAU*i/11,x=205*Math.cos(t),y=205*Math.sin(t)
   disk(x,y,41,'#25262c');disk(x,y,38.5,'#b2b2b5');disk(x,y,36.5,'#111118')
   let v=39+18*((i*4)%11)
   disk(x,y,31.5,'rgb('+v+','+v+','+(v+5)+')')
  }
  disk(0,0,155,'#24262a');disk(0,0,151,'#b1b2ba');disk(0,0,148,'#2c2e35')
  for(let i=0;i<6;i++){
   c.rotate(PI/3)
   for(let j=0;j<5;j++){
    let r=2+i*1.5
    for(let k=0;k<=j;k++){
     let y=-124+(4-j)*2.16*r
     disk((k-j/2)*2.37*r,y,r,'#dddfe5')
    }
   }
  }
  const image=c.getImageData(0,0,w,h)
  for(let p=0;p<w*h;p++) {
   const n=(rand()+rand()+rand()-1.5)*29
   if(image.data[p*4+3])for(let j=0;j<3;j++)image.data[p*4+j]+=n
  }
  c.putImageData(image,0,0)
 }).image
 const order=Array.from({length:100},(_,j)=>[j,Math.abs(j-49.5)*(.22+rand())])
 order.sort((a,b)=>a[1]-b[1])
 const ranks=[];order.forEach(([k],i)=>ranks[k]=i)
 function text(s,x,y,size,col=milk){
  g.fillStyle=col;g.font='500 '+size+'px "PingFang SC",sans-serif'
  g.fillText(s,x,y)
 }
 function block(x,y,w,h,c) {g.fillStyle=c;g.fillRect(x,y,w,h)}
 function paint(u){
  const a=step(.13,.64,u), count=Math.round(75-45*a)
  const bg=g.createLinearGradient(0,0,1600,864);bg.addColorStop(0,'#123640');bg.addColorStop(.4,'#0a212e');bg.addColorStop(1,'#040b16')
  block(0,0,1600,864,bg);block(54,94,1492,2,'#33636d');block(811,137,2,668,'#315767')
  text('磁共振成像    /    采样与重建示意',54,66,37)
  text('模拟体模    ·    非患者影像',1175,65,31,'#9dbec9')
  text('采样率',74,175,40,mint)
  text('重建示意',888,175,40,mint)
  text(count===75?'75%':'75%   →   '+count+'%',335,179,50,gold)
  block(72,218,666,302,'#06131e')
  for(let i=0;i<100;i++){
   const y=219+3*i
   block(74,y,662,2,ranks[i]<count?mint:'#213643')
  }
  text('相对降幅',76,599,42,milk)
  text(Math.round((75-count)/75*100)+'%',313,601,55,gold)
  const b=step(.44,.85,u)
  g.save();g.translate(1195,502)
  const radius=290
  g.fillStyle='#040b11';g.fillRect(-radius,-radius,radius*2,radius*2)
  for(let r=-240;r<=240;r+=60){
   block(-radius,r,radius*2,1,'#26414a');block(r,-radius,1,radius*2,'#26414a')
  }
  // Wipe on the reconstructed phantom only after the sampling example is visible.
  g.save()
  g.beginPath();g.rect(-radius,-radius,2*radius,2*radius*b);g.clip()
  g.drawImage(phantom,-radius,-radius,radius*2,radius*2)
  g.restore()
  if(b<1)block(-radius,-radius+2*radius*b,radius*2,2,mint)
  for(let j=0;j<4;j++){g.rotate(PI/2);block(-radius,-radius,33,3,milk);block(-radius,-radius,3,33,milk)}
  g.restore();tex.needsUpdate=true
 }
 plane(display,new T.MeshBasicMaterial({map:tex,toneMapped:false}),0,0,.023,1.04,.5616)
 return paint
}

export function create(id,env){
 const near=id==='imaging'
 const {scene,camera,eye}=setup(env,near?29:30,'#162835',.21)
 const white=mat('#d7e4e7',.12,.33),stone=mat('#8a9ea6',.36,.36),ink=mat('#152937',.32,.29),trim=mat('#274656',.43,.29),silver=mat('#bdcace',.79,.22),teal=mat('#198f9a',.49,.24),pad=mat('#78a8ab',.02,.66),warm=glow('#ffe9bd'),blue=glow('#8af1fd'),black=mat('#0c151e',.17,.43),oak=wood('#79553e')
 const rear=mat('#567380',.24,.55)
 box(scene,stone,0,-.08,0,14,.16,14)
 for(let i=-5;i<7;i++){
  box(scene,rear,i,.0001,0,.003,.0001,12);box(scene,rear,0,.0001,i,12,.0001,.003)
 }
 for(let side of [-1,1]){
  box(scene,rear,side*4.6,1.72,0,.15,3.44,13)
  for(let i=0;i<9;i++){
   box(scene,trim,side*4.52,1.72,-3+i, .031,3.3,.009)
   box(scene,white,side*4.48,.17,-3+i, .09,.27,.968)
  }
  box(scene,warm,side*4.46,3,-.3,.1,.036,10)
 }
 for(let j=-6;j<=6;j++) {
  const l=j<-1
  box(scene,l?oak:rear,j*.83,1.7,-3.55,.822,3.4,.15,.006)
  if(l)for(let k=0;k<9;k++)box(scene,oak,j*.83-.36+k*.09,1.72,-3.44,.064,3.4,.08,.006)
 }
 for(let [y,w,c]of [[.09,.16,trim],[.19,.016,blue],[3,.035,warm],[3.15,.24,ink]])box(scene,c,0,y,-3.365,9.2,w,.15)
 box(scene,rear,0,3.43,0,10,.16,12)
 for(let x of [-3.1,-1.5,.1,1.7,3.3]){
  box(scene,trim,x,3.35,0,1.2,.05,8)
  box(scene,warm,x,3.32,0,.84,.03,7.92)
 }
 const scanner=group(scene,.85,1.13,-.68)
 scanner.name='Magnetic_resonance_scanner'
 function shell(m,pts){
  const g=new T.LatheGeometry(pts.map(([r,d])=>new T.Vector2(r,d)),144)
  const o=mesh(scanner,g,m,0,0,0);o.rotation.x=PI/2
  return o
 }
 shell(white,[[.38,-.79],[.46,-.91],[.94,-.86],[1.025,-.76],[1.06,-.69],[1.06,.56],[1.058,.63],[1.042,.68],[1.015,.716],[.96,.745],[.88,.77],[.8,.78],[.68,.784],[.58,.77],[.542,.73],[.50,.684],[.41,.655],[.37,.62],[.355,.55],[.355,-.69],[.38,-.79]])
 shell(trim,[[1.061,.21],[1.061,.232],[1.064,.232],[1.064,.21],[1.061,.21]])
 shell(teal,[[.69,.786],[.66,.788],[.625,.788],[.578,.778],[.546,.746],[.501,.69],[.467,.676]])
 shell(ink,[[.47,.678],[.444,.669],[.408,.67],[.388,.65],[.365,.592],[.353,.55],[.353,.348]])
 shell(blue,[[.594,.787],[.579,.783],[.558,.767]])
 shell(blue,[[.367,.604],[.356,.576],[.35,.544],[.35,.526]])
 shell(trim,[[.354,-.425],[.354,-.452]])
 box(scanner,stone,0,-.863,0,1.54,.39,1.31,.13)
 box(scanner,trim,0,-1.063,0,1.38,.134,1.22,.042)
 for(let side of [-1,1]){
  const pos=side*.815
  const button=group(scanner,pos,.034,.782)
  button.rotation.y=side*.175
  box(button,ink,0,0,0,.224,.335,.042,.019)
  box(button,trim,0,.06,.023,.19,.156,.009,.004)
  for(let i=0;i<3;i++){
   box(button,blue,-.027+i*.013,.061+i*.031,.029,.105+i*.026,.005,.002)
   cylinder(button,i===0?blue:white,-.062+i*.062,-.116,.026,.014,.008,'z')
  }
  box(button,silver,0,-.056,.027,.135,.032,.01,.004)
  halo(button,-.062,-.116,.034,0x66eef9,.078,.19)
 }
 tag(scanner,'M  R','#384951',0,.848,.784,.23,.09)
 const bed=group(scene,.85,0,.93)
 box(bed,trim,0,.065,.12,.653,.124,1.765,.03)
 box(bed,stone,0,.158,.125,.704,.145,1.82,.055)
 box(bed,white,0,.38,.11,.49,.49,1.45,.121)
 box(bed,trim,0,.584,0,.648,.155,1.96,.038)
 box(bed,white,0,.69,0,.706,.18,2.134,.073)
 for(let s of [-1,1]){
  box(bed,teal,.35*s,.688,.02,.011,.026,1.89,.004)
  box(bed,blue,.352*s,.693,.024,.008,.004,1.86)
  box(bed,silver,.314*s,.776,0,.033,.036,1.99,.012)
 }
 const carriage=group(bed,0,.812,0)
 box(carriage,white,0,0,0,.568,.064,2.175,.013)
 box(carriage,pad,0,.044,0,.516,.077,2.136,.034)
 box(carriage,white,0,.112,-.779,.38,.078,.411,.037)
 const desk=group(scene,-1.64,0,.255)
 desk.name='Reconstruction_workstation'
 box(desk,oak,0,.724,0,1.94,.055,.83,.018)
 for(let x of [-.847,.847])box(desk,ink,x,.35,0,.059,.7,.696,.023)
 box(desk,ink,0,.767,-.15,.42,.029,.26,.015)
 box(desk,silver,0,.928,-.205,.089,.34,.072,.014)
 const panel=group(desk,0,1.21,-.134);panel.rotation.x=-.05
 box(panel,black,0,0,0,1.077,.602,.045,.009)
 box(panel,blue,.482,-.291,.023,.014,.002,.001)
 const draw=workstation(panel)
 box(desk,black,0,.778,.22,.555,.043,.174,.009)
 for(let j=0;j<5;j++)for(let k=0;k<16;k++)box(desk,trim,(k-7.5)*.032,.802,.163+j*.03,.029,.01,.026)
 box(desk,stone,.388,.779,.236,.073,.056,.109,.021)
 spot(scene,[-2,3.23,1.52],[.42,1,.39],0xffddaf,19,.99,true)
 spot(scene,[2.86,3,-.69],[.89,.55,-.95],0x66beff,29,1)
 spot(scene,[-2.77,2.91,-2.6],[-2.83,.85,-3.25],0xffbc74,17,.9)
 spot(scene,[-.03,3.22,-1.66],[.26,1.21,-3.41],0x9ce8ff,28,1)
 add(scene,new T.PointLight(0x61d7ff,.29,1.22),.85,1.19,-.275)
 add(scene,new T.PointLight(0x76d8ff,.054,.7),-1.64,1.001,.22)
 let texReady=false
 return {scene,camera,update(u){
  const t=.46*u+.54*step(-.1,1.1,u)
  carriage.position.z=-.22*step(.15,1,u)
  if(near){
   draw(u)
   eye([-1.972+.245*t,1.303-.044*t,1.54-.132*t],[-1.633,1.19+.011*t,.117])
  }else{
   if(!texReady){draw(0);texReady=true}
   eye([2.76-1.52*t,1.56-.32*t,4.96-.57*t],[.242-.07*t,1.041+.05*t,-.057])
  }
 }}
}
