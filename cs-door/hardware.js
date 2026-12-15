import * as T from 'three'
import {V,PI,TAU,step,rng,add,mesh,group,mat,glow,box,cylinder,torus,tube,plane,canvas,tag,halo,spot,setup,lights,table,wood,paperTexture} from './kit.js'
const dark=mat('#101417',.4,.4),steel=mat('#918e81',.7,.32),knob=mat('#151311',.2,.38),silver=mat('#d2ccac',.78,.33),brass=mat('#b78245',.76,.29),paint=mat('#3b5254',.25,.35),grey=mat('#6d7a73',.24,.48)
const red=mat('#a9391e',.15,.37),cream=mat('#d5b071',.08,.38),wire=mat('#28433f',.11,.34),orange=glow('#ffba65'),green=glow('#74ecbd')
function batch(stage){
 // Static meshes with identical material and geometry share a single draw call.
 const keys=new Map()
 stage.updateMatrixWorld(true)
 const inv=stage.matrixWorld.clone().invert()
 stage.traverse(o=>{
  if(!o.isMesh||o.material.transparent||o.isInstancedMesh||o.geometry.type==='TubeGeometry')return
  const g=o.geometry
  if(!['BoxGeometry','CylinderGeometry','TorusGeometry','SphereGeometry'].includes(g.type))return
  let k=o.material.uuid+g.type+JSON.stringify(g.parameters)
  if(!keys.has(k))keys.set(k,[]);keys.get(k).push(o)
 })
 keys.forEach(items=>{
  if(items.length<3)return
  const c=items[0],m=new T.InstancedMesh(c.geometry,c.material,items.length)
  items.forEach((o,i)=>{m.setMatrixAt(i,inv.clone().multiply(o.matrixWorld));o.removeFromParent()})
  stage.add(m);m.receiveShadow=true;m.castShadow=c.castShadow
 })
}
function tubes(env){
 const {scene,camera,eye}=setup(env,31,'#081820',.17)
 lights(scene);table(scene)
 const frame=group(scene),lathe=v=>new T.LatheGeometry(v.map(x=>new T.Vector2(...x)),40)
 box(frame,paint,0,.31,0,15,.58,12,.135)
 const glass=new T.MeshPhysicalMaterial({color:'#c5e2eb',transparent:true,opacity:.32,metalness:.56,roughness:.14,clearcoat:1,clearcoatRoughness:.15,depthWrite:false,envMapIntensity:1.2})
 const film=new T.MeshStandardMaterial({color:'#b9a490',metalness:.77,roughness:.44,side:T.DoubleSide})
 const stem=lathe([[.316,.36],[.332,.46],[.334,1.32],[.32,1.415],[.28,1.467],[.1,1.531],[.055,1.586],[.023,1.655],[0,1.671]])
 const g=lathe([[.273,1.365],[.264,1.4],[.2,1.439],[.09,1.476],[.02,1.49]])
 let a=rng(128),flames=[]
 for(let j=-4;j<4;j++)for(let k=-6;k<=6;k++){
  const o=group(frame,k*1.09,.58,j*1.37)
  cylinder(o,steel,0,.046,0,.43,.12)
  cylinder(o,knob,0,.23,0,.379,.31)
  torus(o,brass,0,.355,0,.36,.017,'y')
  mesh(o,stem,glass);mesh(o,g,film)
  for(const x of [-.272,.29]){
    const gt=mat('#ceeaf2',.52,.25,{transparent:true,opacity:.53,depthWrite:false})
    tube(o,gt,[[x,.419,x<0?.174:.147],[x,1.05,x<0?.174:.147],[x,1.366,x<0?.168:.136],[x*.68,1.467,.12]],.009,12)
  }
  torus(o,silver,0,.438,0,.323,.017,'y')
  for(const x of [-.189,.189])cylinder(o,steel,x,.87,.05,.017,1.008,'y',10)
  for(let i of [-1,1]){
   cylinder(o,steel,i*.09,.906,0,.012,.94,'y',8)
   cylinder(o,knob,0,.865+i*.33,0,.243,.039,'y',24)
  }
  for(let i of [-1,0,1])cylinder(o,orange,.04*i,.871,0,.012,.83,'y',8)
  for(let i=0;i<7;i++)torus(o,brass,0,.571+i*.093,0,.101,.008,'y')
  const b=halo(o,0,.872,.132,'#ff6517',1.22,.76)
  flames.push([b,a(),j,k])
 }
 for(let j=-1;j<=1;j++)add(scene,new T.PointLight(0xff5702,3.6,3.3),j*2.7,1.4,2)
 batch(frame)
 return {scene,camera,update(u,t){
  const k=step(0,.87,u)
  for(let [b,r,j,i] of flames)b.material.opacity=(.42+r*.43+.068*Math.sin(t*5+r*10))*(.1+.9*step(-.012,.16,u-(i+5)*.038-j*.026))
  eye([-1.7+3.1*u,2.36+1.74*k,7.1+.86*u],[0,1.5,2.82-u*2],-.073+.12*u)
 }}
}
function instrument(p,x,y,z,word,phase=.85){
 const base=group(p,x,y,z)
 box(base,dark,0,0,0,1.24,.9,.19,.079)
 const dial=canvas(384,256,(c,w,h)=>{
  paperTexture(c,w,h,'#e2d1a6')
  c.save();c.translate(192,260)
  for(let j=-25;j<=25;j++){
   c.save();c.rotate(j*.026);c.fillStyle=j>17?'#a6311b':'#292221'
   c.fillRect(-1,-201,2,j%5===0?23:11)
   if(j%10===0){c.font='18px Georgia';c.textAlign='center';c.fillText(50+2*j,0,-209)}
   c.restore()
  }
  c.restore();c.textAlign='center';c.font='bold 34px Georgia';c.fillStyle='#392c23';c.fillText(word,192,177)
  c.strokeStyle='#812c21';c.lineWidth=4;c.beginPath();c.moveTo(192,235);c.lineTo(65+phase*245,84);c.stroke()
 })
 plane(base,mat('white',.08,.48,{map:dial}),0,0,.102,1.06,.727)
 cylinder(base,knob,0,-.324,.15,.096,.05,'z')
}
function crossbar(p,x,y,rows,cols,mode){
 let root=group(p,x,y,.145)
 box(root,dark,0,0,-.12,cols*.286+.22,rows*.318+.18,.145,.06)
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const a=group(root,.286*(i-(cols-1)*.5),.318*(j-(rows-1)*.5),0)
  if(mode===1){
   cylinder(a,steel,0,0,-.038,.105,.035,'z',20)
   cylinder(a,knob,0,0,.036,.087,.121,'z',16)
   a.rotation.z=Math.sin(i*763.4+j*920.76)*2.2
   box(a,cream,0,.044,.106,.016,.08,.014)
  }else if(mode===2){
   cylinder(a,brass,0,0,-.028,.077,.08,'z',12)
   const side=((i*13+j*4)%9>3?-1:1)
   cylinder(a,silver,0,.056*side,.099,.026,.226,'z',10).rotation.x=-side*.53
  }else{
   cylinder(a,(i%4===0?brass:steel),0,0,0,.092,.092,'z',16)
   cylinder(a,knob,0,0,.05,.062,.063,'z',16)
  }
 }
}
function rack(id,env){
 const {scene,camera,eye}=setup(env,32,'#081419',.28)
 const cn=id==='rackCN',panel=group(scene)
 const body=cn?grey:mat('#252726',.49,.34),sides=cn?paint:steel
 const rand=rng(44)
 const lightSet=[]
 box(panel,dark,0,-.11,0,88,.18,52)
 for(let i=-2;i<=2;i++){
  const p=group(panel,i*4.24,0,0)
  box(p,body,0,4.52,-.84,4.18,9.02,1.62,.061)
  for(let h of [-2,2])box(p,sides,h,4.5,.01,.118,9,.21)
  for(let k of [.28,1.31,3.12,4.73,6.64,8.28,8.92])box(p,sides,0,k,0,4.1,.045,.056)
  for(let k=0;k<18;k++)box(p,knob,(k-8.5)*.192,.77,.01,.084,.62,.06)
  for(let j of [-1,1])instrument(p,j*.807,7.59,.134,j<0?'V':'mA',rand())
  tag(p,cn?'运   算   控   制             '+(i+3):'A C C U M U L A T O R     '+String(i+8).padStart(2,'0'),cn?'#e0dfc5':'#d1c7a8',0,8.566,.062,2.7,.29)
  for(let j=0;j<12;j++){
   const x=(j-5.5)*.295
   cylinder(p,brass,x,6.872,.089,.081,.071,'z')
   let a=cylinder(p,glow('#ffac38'),x,6.872,.163,.065,.108,'z',16);a.material=a.material.clone();lightSet.push([a.material,rand()])
   if(rand()>.73)halo(p,x,6.872,.242,'#f57621',.42,.35)
  }
  crossbar(p,0,5.72,4,12,cn?0:1)
  crossbar(p,0,3.94,3,12,2);crossbar(p,0,2.25,4,12,0)
  for(let j=0;j<9;j++){
   const x=.286*((j*5)%12-5.5),b=x+((j%2===0)?1:-1)*1.144
   const y=2.25+.318*(j%4-1.5),h=cn?5.72+.318*(j%4-1.5):2.25+.318*((j+2)%4-1.5)
   const a=cn?.6:1.1+rand()*.7
   const m=[red,wire,knob,cream][j%4]
   tube(p,m,[[x,y,.208],[x,y,.48],[x+.19,(y+h)*.5-a,.72+.48*rand()],[b,h,.44],[b,h,.18]],.039,24)
   for(const [X,Y] of [[x,y],[b,h]])cylinder(p,m,X,Y,.282,.071,.222,'z',12)
  }
 }
 batch(panel)
 spot(scene,[-4,10,6],[0,4,0],0xffc48e,380,1,true);spot(scene,[7,6,4.1],[.5,4,0],0x73bed4,255,1.12)
 return{scene,camera,update(u,t){
  lightSet.forEach(([m,z],j)=>m.color.setHex((Math.sin(1.1*t+z*7+j*.05)+Math.cos(j)>-.1)?0xffb64e:0x733619))
  if(cn)eye([6.2-4.1*u,4.51+.77*u,9.72+1.6*u],[.85-u*1.6,4.35,.12],.006)
  else eye([-3.04+2.76*u,4.2-1.2*u,4.73+u*1.84],[.48+.48*u,3.36+.43*u,.28],-.107+.045*u)
 }}
}
function screen(id,env){
 const baby=['baby','bits'].includes(id)
 const {scene,camera,eye}=setup(env,33,'#0b1516',.29);lights(scene);table(scene)
 const panel=group(scene)
 const x=baby?0:-1.3,y=2.22
 const green=mat('#26433f',.24,.42)
 box(panel,baby?black:grey,0,2.07,-1.75,11,4.04,3.49,.12)
 for(let i of [-1,1]){
  box(panel,dark,i*5.18,.158,-1.47,.373,.295,2.92,.04)
  box(panel,steel,i*5.27,2.11,.11,.12,3.75,.23,.04)
  for(let j of[.55,3.65])cylinder(panel,brass,i*5.27,j,.249,.046,.07,'z')
 }
 box(panel,baby?paint:green,x,2.04,.174,4.07,3.88,.54,.12)
 for(let i of[-1,1])for(let j of[-1,1])cylinder(panel,silver,x+1.82*i,2.09+j*1.698,.465,.074,.05,'z')
 cylinder(panel,dark,x,y,.45,1.68,.32,'z',96)
 torus(panel,steel,x,y,.62,1.572,.075)
 torus(panel,knob,x,y,.651,1.446,.092)
 const map=canvas(640,640,()=>{})
 const face=mesh(panel,new T.CircleGeometry(1.391,96),new T.MeshBasicMaterial({map,toneMapped:false}),x,y,.689)
 const glow1=halo(panel,x,y,.722,'#54f8b0',3,.14)
 tag(panel,baby?'S T O R E   /   3 2 × 3 2':'X    /    Y      ·      t','#d1c7aa',x,.394,.49,2,.18)
 const rand=rng(8474),grid=Array.from({length:1024},()=>rand()>.76)
 const variants=baby?[-3.59,3.59]:[-4.383,2.99]
 for(const [i,b]of variants.entries()){
  instrument(panel,b-(baby?.4:0),3.295,.123,i?'mA':'V',.42+i*.22)
  if(baby)instrument(panel,b+.883,3.295,.123,i?'V':'mA',.26+i*.54)
  const cols=baby?8:(i===0?5:13)
  crossbar(panel,b,1.359,5,cols,baby?1:0)
  if(!baby)for(let j=0;j<(i?9:3);j++){
   let x1=b+.286*((j*3)%cols-(cols-1)/2),x2=b+.286*((j*5+1)%cols-(cols-1)/2)
   const m=[red,cream,knob,wire][j%4]
   tube(panel,m,[[x1,1.995,.19],[x1,1.995,.59],[x1+.25*(x2-x1),.49+rand()*.84,1.184],[x2,.723,.689],[x2,.723,.192]],.041)
  }
 }
 for(let j of [-1,1])for(let k=-1;k<2;k++){
  const p=group(panel,k*3.65-1,5.35-9.2*(j===1),-2.89)
  box(p,paint,0,0,-.5,3.6,2.5,1.981,.058)
  instrument(p,-.76,.463,.467,'V',rand());instrument(p,.76,.463,.467,'V',rand())
  crossbar(p,0,-.735,2,11,1)
 }
 spot(scene,[.84,4.1,6],[0,2.2,0],0x97c7c9,60,1.03)
 batch(panel)
 const g=map.image.getContext('2d')
 return{scene,camera,update(u,t){
  let col=g.createRadialGradient(320,320,1,320,320,339)
  col.addColorStop(0,'#144942');col.addColorStop(.85,'#052321');col.addColorStop(1,'#061011');g.fillStyle=col;g.fillRect(0,0,640,640)
  g.lineWidth=1;g.strokeStyle='rgba(108,254,203,.13)'
  if(!baby)for(let i=0;i<20;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,640);g.moveTo(0,i*32);g.lineTo(640,i*32);g.stroke()}
  g.save();g.shadowColor='#21efad';g.shadowBlur=10;g.strokeStyle='#78ffc6';g.fillStyle='#b0ffbe'
  if(baby){
   const line=Math.trunc(t*8)%32
   for(let i=0;i<1024;i++){
    const row=Math.floor(i/32),c=i%32
    const x=111+c*13.48,y=126+row*12.49
    g.globalAlpha=row===line?1:.5+.15*Math.sin(i*.05+4*t)
    const on=grid[i]!==((row===line||row===(line+31)%32)&&Math.sin(i*74.1)>.42)
    if(on)g.fillRect(x,y,9.2,2.98)
    else g.fillRect(x,y,2.2,2.3)
   }
  }else{
   g.lineWidth=3.5; g.beginPath()
   for(let i=0;i<600;i++){
    const v=(i-70)/516, a=v*18-1.35*t
    const j=319+170*Math.cos(a)*Math.exp(-v*1.28)+35*Math.cos(3.1*v+t)
    if(!i)g.moveTo(i,j);else g.lineTo(i,j)
   }
   g.stroke()
   const b=(t*.58)%1;g.fillStyle='#d4ffe7';g.beginPath();g.arc(70+b*516,319+170*Math.cos(b*18-1.35*t)*Math.exp(-b*1.28)+35*Math.cos(3.1*b+t),5,0,TAU);g.fill()
  }
  g.restore()
  g.fillStyle='rgba(4,9,12,.16)';for(let j=0;j<640;j+=4)g.fillRect(0,j,640,1)
  map.needsUpdate=true
  if(id==='baby')eye([-5.21+4.3*u,2.71+u*.14,9.26-1.65*u],[0,2.2,.5],-.025)
  if(id==='bits')eye([.12+1.04*u,2.42,5.21-u*.875],[.235*u,2.25,.51],.023)
  if(id==='analog')eye([6.6-3.54*u,3.19+u*1.48,8.52+.5*u],[.77-u*.6,2.03,.47],.024)
  if(id==='scope')eye([-2.19+1.1*u,2.87-.46*u,5.99-u*.37],[x+.52-.32*u,2,.39],-.03)
 }}
}
function aisle(env){
 const {scene,camera,eye}=setup(env,43,'#041117',.163)
 const rack=group(scene);scene.fog.density=.064
 box(rack,mat('#1c3136',.55,.24),0,-.15,-13,40,.3,48)
 const lamps=[glow('#95dae0'),glow('#ffbb68'),glow('#163039'),glow('#70c8a1')],rnd=rng(48487)
 for(let i=0;i<11;i++){
  const z=4-i*2.84
  box(rack,glow('#bcf1ff'),0,6.25,z,1.69,.055,.33)
  if(i%2===0)add(scene,new T.PointLight(0x91d8ee,34,9),0,5.88,z)
  for(const k of [-1,1]){
   const cabinet=group(rack,k*3.7,0,z);cabinet.rotation.y=-k*PI/2
   box(cabinet,dark,0,3,0,2.76,6,2.055)
   for(let n=0;n<12;n++){
    const a=group(cabinet,0,.43+n*.463,1.07)
    box(a,mat1,0,0,0,2.47,.39,.2)
    for(let t=0;t<8;t++)box(a,black,-.92+.234*t,0,.13,.17,.284,.08)
    for(let t=0;t<4;t++)box(a,lamps[Math.floor(rnd()*4)],.97+.09*(t%2),Math.floor(t/2)*.111-.067,.108,.052,.047,.023)
   }
   for(let s of [-1,1])box(cabinet,steel,1.286*s,3,1.018,.036,5.88,.089)
   box(cabinet,glow('#57cdeb'),0,.094,1.086,2.63,.035,.038)
   box(rack,mat1,k*1.75,.009,z,3.41,.018,2.79)
   box(rack,lamps[0],k*2.154,.023,z,.032,.014,2.58)
  }
 }
 batch(rack)
 return{scene,camera,update(u){eye([.22*Math.cos(u*5),2.18+u*.76,4.69-u*10.41],[0,3,-13-u*7],-.046+.05*u)}}
}
const black=mat('#050609',.21,.47),mat1=mat('#344249',.47,.34)
export function create(id,env){
 if(id==='tubes')return tubes(env)
 if(id==='rackCN'||id==='panel')return rack(id,env)
 if(id==='aisle')return aisle(env)
 return screen(id,env)
}
