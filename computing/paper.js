import * as T from 'three'
import {V,PI,TAU,step,rng,add,mesh,group,mat,glow,box,cylinder,torus,tube,plane,canvas,tag,halo,spot,setup,lights,table,wood,paperTexture} from './kit.js'
const gold=mat('#d9a366',.8,.27),brnz=mat('#ab6d32',.7,.35),black=mat('#172126',.45,.37),enamel=mat('#335052',.36,.36),silver=mat('#aba794',.8,.29)
function screw(p,x,y,z,r=.066,front=false){
 cylinder(p,silver,x,y,z,r,.03,front?'z':'y',20)
 const a=box(p,black,x,y+(front?0:.016),z+(front?.016:0),r*1.5,front?.012:.003,front?.003:.013)
 if(front)a.rotation.z=1.35*Math.sin(x*9+y)
 else a.rotation.y=Math.sin(x*15-z)
}
function abacus(id,env){
 const {scene,camera,eye}=setup(env,32);lights(scene);table(scene)
 const frame=wood('#68361d'),p=group(scene,0,.36,0);p.rotation.y=-.114
 const beads=wood('#55230c'),b2=wood('#793914')
 for(const s of [-1,1]){
  box(p,frame,s*7.05,0,0,.55,.66,8.4,.08)
  box(p,frame,0,0,4.07*s,14.5,.66,.54,.08)
  for(const e of [-1,1]){
   box(p,brnz,6.93*e,.343,3.98*s,.76,.024,.64,.012);screw(p,6.93*e,.37,3.98*s)
  }
 }
 const rail=-1.32
 box(p,frame,0,.055,rail,13.72,.62,.38,.042)
 const shape=[[.127,-.362],[.291,-.324],[.395,-.22],[.465,-.095],[.478,-.03],[.478,.049],[.443,.16],[.361,.27],[.259,.327],[.12,.362],[.12,-.36]].map(([x,y])=>new T.Vector2(x,y))
 const gem=new T.LatheGeometry(shape,48),bank=[]
 for(let c=-6;c<=6;c++){
  const x=c*1.044
  cylinder(p,brnz,x,.07,0,.107,7.7,'z')
  if(c%3===0)cylinder(p,gold,x,.372,rail,.055,.016)
  for(let i=0;i<7;i++){
   const isUpper=i<2
   const base=isUpper?-3.436+i*.727:3.437-(6-i)*.727
   const active=isUpper?base+.836:base-1.292
   const o=mesh(p,gem,(c+i)%3?beads:b2,x,.08,base);o.rotation.x=PI/2
   bank.push({o,c,i,base,active})
  }
 }
 const print=mat('#fff',0,.82,{map:canvas(600,780,(g,w,h)=>{
  paperTexture(g,w,h,'#dac28f');g.strokeStyle='#763112';g.lineWidth=2
  for(let i=0;i<8;i++)g.strokeRect(42+i*64,52,64,680)
  g.fillStyle='#331909';g.font='44px "Songti SC"'
  Array.from('九退一進十').forEach((s,j)=>g.fillText(s,499,126+j*65))
 })})
 plane(scene,print,-7.6,.025,-.25,6,8,true).rotation.z=.21
 return {scene,camera,update(u){
  const close=id==='beads',a=close?step(.22,.52,u):0,b=close?step(.53,.75,u):0
  for(const {o,c,i,base,active}of bank){
   const f=c===0&&(i===1||i>=2&&i<=5)?1-a:c===-1&&i===2?b:0
   o.position.z=base+(active-base)*f
  }
  if(close)eye([1.42-1.65*u,10.8-1.1*u,3.6],[-.45,.3,.14-.32*u],-.04)
  else eye([-4.6+4.3*u,12-1.2*u,11.2-3.6*u],[.04,.29,.03],.02)
 }}
}
function ribbon(env,id){
 const {scene,camera,eye}=setup(env,34);lights(scene);table(scene,'#53342b')
 const base=group(scene,0,0,0)
 box(base,black,0,.215,0,16,.4,7,.16);box(base,enamel,0,.84,0,15.9,1.2,6.95,.23)
 box(base,black,0,1.464,0,13.8,.11,3.54,.04)
 const amber=glow('#ffcf81',1.5)
 box(base,amber,0,1.531,0,12.9,.045,2.64)
 for(const s of [-1,1]){
  box(base,silver,0,1.62,s*1.428,13.7,.17,.14,.045)
  for(let i=-3;i<=3;i++)screw(base,i*2,1.718,s*1.428,.049)
  for(const x of [-7,7]){screw(base,x,1.445,s*2.5,.122)}
  for(const x of [-5.95,5.95]){
   box(base,enamel,x,1.865,1.88*s,1.06,1.1,.56,.11)
   cylinder(base,gold,x,2.14,2.2*s,.25,.12,'z');screw(base,x,2.14,s*2.29,.12,true)
  }
 }
 const spins=[]
 for(const x of [-5.96,5.96]){
  const h=group(base,x,2.18,0);spins.push(h)
  cylinder(h,black,0,0,0,.522,3.45,'z',60)
  for(let i=-8;i<=8;i++)torus(h,i%3?brnz:silver,0,0,.157*i,.513,.024)
 }
 const texture=canvas(4096,400,(g,w,h)=>{
  paperTexture(g,w,h,'#d8b984')
  const msg='10 S=0 20 FOR I=1 TO 10 30 S=S+I 40 NEXT I 50 PRINT S 60 END '
  for(let i=0;i<102;i++){
   const n=msg.charCodeAt(i%msg.length)
   for(let j=0;j<9;j++){
    let bit=j<5?7-j:8-j
    if(j===5||n&(1<<bit)){
     g.beginPath();g.arc(22+40*i,40+40*j,j===5?6:12,0,TAU)
     g.globalCompositeOperation='destination-out';g.fill();g.globalCompositeOperation='source-over'
    }
   }
  }
 })
 const tape=plane(base,mat('#ffebd1',.05,.9,{map:texture,side:T.DoubleSide,alphaTest:.46}),0,1.636,0,26.6,2.598,true)
 tape.castShadow=true
 for(const s of [-1,1]){
  for(const i of [-1,1]){const p=group(base,i*4.68,1.48,s*2.15)
   for(let q=-1;q<=1;q++){const a=box(p,black,.3*q,.11,0,.18,.17,.8,.04);a.rotation.y=-.12}
  }
 }
 for(let i=0;i<5;i++){
  const col=i<2?'#ffad49':'#194348'
  cylinder(base,brnz,i*.44-3.4,1.508,2.4,.154,.132)
  cylinder(base,glow(col),i*.44-3.4,1.605,2.4,.092,.062)
  if(i<2)halo(base,i*.44-3.4,1.662,2.4,col,.76,.4)
 }
 tag(base,'READER   /   08', '#c9cab4',2.42,1.45,2.405,3.55,.43,true)
 for(let i=0;i<19;i++)box(base,black,4.06+i*.144,.83,3.482,.053,.668,.024,.009)
 const lamp=new T.PointLight(0xffad47,2.4,4);add(base,lamp,0,1.78,0)
 const hood=group(base,-2.68,1.49,0)
 for(let j of [-1,1])box(hood,black,0,.33,j*1.54,.82,.99,.29,.05)
 box(hood,enamel,0,.8,0,.83,.39,3.38,.06)
 box(hood,gold,.367,.81,0,.041,.29,3.39)
 for(let i=0;i<3;i++)screw(hood,0,1.008,-1.16+1.16*i,.074)
 // Reel and spool in the background.
 for(const s of [-1,1]){
  const p=group(base,s*8.99,2.16,-2.86)
  cylinder(p,silver,0,0,0,3.01,.19,'z',88)
  cylinder(p,brnz,0,0,.18,2.79,.21,'z',88)
  for(let i=0;i<22;i++)torus(p,black,0,0,.312,1+i*.079,.013)
  for(let i=0;i<6;i++){const bar=group(p);bar.rotation.z=i*PI/3;box(bar,silver,1.47,0,.36,2.8,.26,.09,.035)}
  cylinder(p,gold,0,0,.48,.5,.32,'z');spins.push(p)
 }
 const close=id==='loupe',title=id==='title'
 if(title)base.rotation.y=.23
 return{scene,camera,update(u,sec){
  tape.position.x=4.4-(close?3.3:8.5)*step(-.2,1.25,u)
  for(const [k,o] of spins.entries())o.rotation.z=tape.position.x*(k<2?-1.91:.36)
  if(title)eye([4.2+u,9.2-u,5.6],[1.2,1,.1],-.48)
  else if(close)eye([2.77-u*2,5.12,-.88+u*1.4],[.3,1.54,0],-.048)
  else if(id==='reader')eye([6-2*u,6.24+u,5.35-u*1.9],[.65,1.62,.1],.12)
  else eye([-4.8+u*5.74,9+u*1.75,10.2-u*3],[0,1.19,0],.02)
 }}
}
function loom(env){
 const {scene,camera,eye}=setup(env,33);lights(scene);table(scene)
 const wood0=wood('#74401f'),gold2=mat('#e7c485',.4,.48),pine=mat('#387071',.2,.58)
 const p=group(scene,0,0,0)
 for(let i of [-1,1]){
  box(p,wood0,i*5.48,2.9,0,.6,6.1,5.89,.09)
  cylinder(p,brnz,i*5.89,4.4,0,.24,.7,'x')
  box(p,brnz,i*5.48,6,0,.6,.12,5.94,.02)
 }
 cylinder(p,wood0,0,3.82,-1.42,.88,11.5,'x')
 cylinder(p,brnz,0,1.42,1.38,.64,11.4,'x')
 const sets=[]
 const pattern=canvas(1250,480,(g,w,h)=>{
  paperTexture(g,w,h,'#dec38e');g.globalCompositeOperation='destination-out'
  for(let x=0;x<36;x++)for(let y=0;y<12;y++){
   if(Math.abs(Math.abs(x%12-5.5)-Math.abs(y-5.5))<.95||Math.abs(x%6-2.5)+Math.abs(y%6-2.5)<2.1){
    g.beginPath();g.arc(57+x*32.33,39+y*36.5,10.7,0,TAU);g.fill()
   }
  }
 })
 for(let i=0;i<5;i++){
  const a=group(p,0,0,0);sets.push(a)
  const card=plane(a,mat('#fff',.07,.69,{map:pattern,alphaTest:.37,side:T.DoubleSide}),0,0,0,8.8,2.28)
  card.castShadow=true
  for(const k of [-1,1])for(const s of [-1,1])torus(a,brnz,k*4.22,s*1.15,.03,.14,.032,'x')
 }
 const strings=[]
 for(let i=0;i<72;i++){
  const x=(i-35.5)*.129,o=group(p,x,3.8,-2.43);strings.push(o)
  cylinder(o,(i%4<2)?gold2:pine,0,1,0,.018,8)
  torus(o,gold,0,1,0,.058,.014)
 }
 const shuttle=group(p,0,1.64,2.08)
 box(shuttle,wood0,0,0,0,2.36,.21,.32,.12);cylinder(shuttle,brnz,0,.1,0,.1,1.4,'x')
 for(let j=0;j<4;j++)box(p,wood0,0,2.1,.22-j*.35,11,.45,.15)
 return{scene,camera,update(u,sec){
  for(let i=0;i<5;i++){
   let o=sets[i],t=sec*.47+i,v=(t%5)*2.29-4.52
   o.position.y=v+1.8;o.position.z=1.84-.063*(v-1)*(v-1)
   o.rotation.x=Math.atan(-.126*(v-1))
  }
  strings.forEach((o,n)=>o.position.y=3.82+.46*Math.sin(sec*6.4+n*.4))
  shuttle.position.x=3.21*Math.sin(sec*2.5)
  eye([4.3-3*u,4.6+.9*u,9.36+.97*u],[0,3.79+.54*u,0],.047)
 }}
}
function analysis(env){
 const {scene,camera,eye}=setup(env,31);lights(scene);table(scene)
 const sheet=group(scene,.72,.04,0);sheet.rotation.y=.11
 const map=canvas(1500,1920,(g,w,h)=>{
  paperTexture(g,w,h,'#dbc79f');g.fillStyle='#302318';g.textAlign='center'
  g.font='42px Georgia';g.fillText('S K E T C H    O F    T H E    A N A L Y T I C A L    E N G I N E',w/2,119)
  g.font='italic 127px Georgia';g.fillText('Note G.',w/2,320)
  g.font='italic 61px Georgia';g.fillText('On the calculation of Bernoulli numbers',w/2,435)
  const h0=553
  g.lineWidth=2;g.strokeStyle='#7c674a'
  for(let i=0;i<12;i++)g.strokeRect(121,h0+96*i,w-242,96)
  for(let i=0;i<5;i++)g.strokeRect(121+251.6*i,h0,251.6,96*12)
  g.font='italic 47px Georgia'
  const row=[' n ',' 2n ','2n − 1','2n + 1','B']
  for(let k=0;k<5;k++){
   g.fillText(row[k],246+k*251.6,617)
   for(let i=1;i<12;i++){
    let v=[i,2*i,2*i-1,2*i+1,'B'+String(2*i-1).replace(/[0-9]/g,j=>'₀₁₂₃₄₅₆₇₈₉'[+j])][k]

    g.fillText(v,246+k*251.6,617+96*i)
   }
  }
  g.font='36px Georgia';g.fillText('1 8 4 3      ·      A. A. L.       /       S T U D Y',w/2,1823)
 })
 box(sheet,mat('#bc9562'),0,.026,0,11,.11,14,.03)
 plane(sheet,mat('#fff',0,.9,{map}),0,.091,0,11,14,true)
 const pen=group(sheet,4.95,.28,-1.26);pen.rotation.y=-.2
 cylinder(pen,black,0,0,0,.149,7.1,'z')
 for(const i of [-1,1])cylinder(pen,gold,0,0,i*3.49,.163,.25,'z')
 mesh(pen,new T.ConeGeometry(.146,.81,24),gold,0,0,3.96).rotation.x=PI/2
 const g=group(scene,-4.9,.42,-3.71)
 cylinder(g,brnz,0,0,0,1.46,.68);cylinder(g,black,0,.34,0,.34,.16)
 for(let j=0;j<33;j++){const a=group(g);a.rotation.y=j*TAU/33;box(a,brnz,1.47,0,0,.212,.62,.125,.024)}
 for(let j=0;j<8;j++)cylinder(g,black,1.01*Math.sin(j*PI/4),.342,1.01*Math.cos(j*PI/4),.194,.024)
 return{scene,camera,update(u){eye([1.52+.65*u,9.25+.55*u,2-.53*u],[.33+.74*u,.1,-4.13+2.91*u],-.14+.07*u)}}
}
function turing(env){
 const {scene,camera,eye}=setup(env,29);lights(scene);table(scene)
 const tape=group(scene,0,0,0)
 box(scene,black,0,.35,0,32,.7,4.8,.07)
 const digits='1011001001101001111010100010000101'
 const tex=canvas(4096,208,(g,w,h)=>{
  paperTexture(g,w,h,'#e7d3a8')
  for(let i=0;i<32;i++){
   g.strokeStyle='#42300e';g.strokeRect(128*i,5,128,198)
   g.fillStyle='#111e1b';g.font='100px Georgia';g.textAlign='center';g.fillText(digits[i],64+128*i,140)
  }
 })
 plane(tape,mat('#fff',0,.51,{map:tex}),0,.73,0,32,1.625,true)
 for(let f of [-1,1]){
  cylinder(scene,silver,0,1.01,f*1.52,.141,32,'x')
  box(scene,gold,0,1.23,f*1.52,.94,.7,.63,.076)
  box(scene,black,0,1.43,f*1.19,1.29,.43,.51,.05)
  for(let k of [-1,1]){
   box(scene,brnz,k*.562,1.48,0,.12,.28,2.69,.03)
   screw(scene,k*.561,1.64,f*1.18)
  }
 }
 const f=box(scene,glow('#ff9a33'),0,.75,-.65,.96,.016,.038)
 const a=halo(scene,0,1.1,-.92,'#ffbd45',1.6,.26)
 return{scene,camera,update(u,sec){
  const path=[0,1,2,3,2,3,4,5,6,7,6,7,8],t=u*(path.length-1.00001),i=Math.floor(t)
  tape.position.x=4.5-path[i]-(path[i+1]-path[i])*step(.11,.53,t-i)
  a.material.opacity=.56-.37*step(0,.56,t-i)
  eye([2.92-3.72*u,6.78+1.84*u,4.34-3.05*u],[0,.85,0],.118-.208*u)
 }}
}
export function create(id,env){
 if(['abacus','beads'].includes(id))return abacus(id,env)
 if(id==='loom')return loom(env)
 if(id==='ada')return analysis(env)
 if(id==='turing')return turing(env)
 return ribbon(env,id)
}
