// SPDX-License-Identifier: MIT
// Original stylised train and station. The grey-red identity strip is based on
// the Shanghai Line 17 colour. This is an illustrative set, not a route survey.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {V,PI,TAU,add,step,setup,group,mesh,plane,cylinder,box,torus,tube,mat,canvas,spot,halo,rng} from './kit.js'
const {cos,sin,abs,sqrt,exp,pow}=Math

// Batch scenery by finish in local coordinates. Keep moving parts independent.
function bake(p){
  p.updateWorldMatrix(true,true)
  const inv=p.matrixWorld.clone().invert(),materials=new Map()
  p.traverse(o=>{
    if(!o.isMesh)return
    const m=o.material,g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
    if(!materials.has(m))materials.set(m,[])
    materials.get(m).push(g)
  })
  p.clear()
  for(const [m,g] of materials)mesh(p,g.length>1?mergeGeometries(g):g[0],m)
  return p
}
const steel=mat('#818c98',.74,.35),alloy=mat('#ced1cd',.57,.32),black=mat('#131f24',.13,.41)
const glass=mat('#0b202c',.22,.218,{envMapIntensity:.73})
const body=mat('#f0f0ef',.31,.25),stripe=mat('#ac6251',.23,.29),edge=mat('#854e47',.26,.34)
const shade=mat('#3e4a55',.63,.41),chalk=mat('#dfded4',.21,.56),yellow=mat('#ebad45',.18,.44)
const lit=(c,n=1.13)=>mat(c,.22,.36,{emissive:c,emissiveIntensity:n})
const lamp=lit('#fff3dc',2.5),light=lit('#c0ebff',1.7)
function strut(p,m,a,b,w,d=w){
  const dir=V(...b).sub(V(...a))
  const o=box(p,m,...V(...a).lerp(V(...b),.5).toArray(),w,dir.length(),d)
  o.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize())
  return o
}
function sign(a,b,id=false){
  const map=canvas(id?1024:1152,240,(g,w,h)=>{
    g.fillStyle=id?'#111718':'#fefefc';g.fillRect(0,0,w,h)
    g.textBaseline='middle'
    if(id){
      g.fillStyle='#ff9c38'
      g.textAlign='center';g.font='600 161px "PingFang SC","Microsoft YaHei",sans-serif';g.fillText(a,w/2,126,w-68)
      g.fillStyle='#000b'
      for(let x=0;x<w;x+=7)g.fillRect(x,0,1,h)
      for(let y=0;y<h;y+=7)g.fillRect(0,y,w,2)
    }else{
      g.fillStyle='#a66157';g.fillRect(0,0,265,h);g.fillRect(0,h-16,w,16)
      g.textAlign='center';g.font='700 175px Arial';g.fillStyle='#fff';g.fillText('17',132,129)
      g.textAlign='left';g.fillStyle='#1b2831';g.font='600 104px "PingFang SC","Microsoft YaHei",sans-serif';g.fillText(a,312,85,w-350)
      g.font='500 51px Arial';g.fillText(b,317,176,w-343)
    }
  })
  return mat('#fff',.09,.59,{map,emissive:'#fff',emissiveMap:map,emissiveIntensity:id?1.42:.31})
}
// Body-coordinate patch with y as the vertical axis and u across the curved face.
function patch(p,m,point,n=26,l=12){
  const g=new T.PlaneGeometry(1,1,n,l),pos=g.attributes.position,uv=g.attributes.uv
  for(let j=0;j<pos.count;j++)pos.setXYZ(j,...point(uv.getX(j)*2-1,uv.getY(j)))
  g.computeVertexNormals()
  m.side=T.DoubleSide
  return mesh(p,g,m)
}
function nose(p,windows){
  const taper=v=>Math.max(0,(v-1.56)/2.3)
  const half=v=>1.486-.17*taper(v)**1.6-.05*step(1.33,.69,v)
  const brow=v=>.06-.555*taper(v)**1.66-.18*step(1.47,.69,v)
  const front=(z,y)=>brow(y)+.49*(sqrt(Math.max(0,1-(z/half(y))**2))-1)
  const skin=(a,b,m)=>patch(p,m,(u,v)=>{
    const y=a+(b-a)*v,z=half(y)*sin(-u*PI/2)
    return [front(z,y),y,z]
  })
  skin(.71,1.38,body);skin(1.38,1.43,edge);skin(1.43,1.966,stripe);skin(1.966,3.864,body)
  for(let s of [-1,1]){
    patch(p,body,(u,v)=>{
      const y=.715+v*3.14,q=1-(u+1)*.5
      return [(brow(y)-.485)*(1-q)-q*1.76,y,s*(half(y)*(1-q)+1.50*q)]
    })
    for(let [y,h,m] of [[1.38,.05,edge],[1.43,.536,stripe]])patch(p,m,(u,v)=>{
      const a=y+h*v,q=(u+1)/2
      return [(brow(a)-.486)*(1-q)-q*1.766,a,s*(half(a)*(1-q)+1.50*q+.003)]
    },4,3)
    // Narrow cab-side pane with tapered sill.
    patch(p,black,(u,v)=>[-1.63+(.908-v*.397)*(1+u)/2,2.055+v*1.36,s*(1.512-.079*v)],4,4)
    patch(p,windows,(u,v)=>[-1.553+(.763-v*.357)*(1+u)/2,2.14+v*1.18,s*(1.525-.079*v)],4,4)
  }
  // Radiused corners, windscreen trim, inset LED destination and wipers.
  for(let [m,size,offset] of [[black,1,.014],[glass,.949,.026]]){
    patch(p,m,(u,v)=>{
      const z=-size*u*(1.296-.175*v-.116*pow(2*v-1,10))
      const y=2.719+size*((v-.5)*1.95+(.13-.17*v)*u*u)
      return [front(z,y)+offset,y,z]
    })
  }
  patch(p,sign('西　岑','',true),(u,v)=>{
    const z=-.566*u,y=3.184+.27*v
    return [front(z,y)+.053,y,z]
  },14,5)
  for(const s of [-1,1]){
    const points=(a,b,y)=>Array.from({length:9},(_,j)=>{
      const z=s*(a+(b-a)*j/8),h=y+.028*j/8
      return [front(z,h)+.074,h,z]
    })
    tube(p,black,points(.059,.871,2.04),.018,16)
    tube(p,black,points(.56,.967,1.977),.021,16)
    const bezel=group(p,front(.978,1.578),1.59,.978*s)
    bezel.rotation.y=-.352*s;bezel.rotation.x=-s*.143
    box(bezel,black,.005,0,0,.083,.333,.584,.04)
    box(bezel,steel,.041,0,0,.036,.254,.505,.018)
    for(let k of [-1,1]){
      cylinder(bezel,black,.079,0,k*.112,.115,.058,'x',20)
      cylinder(bezel,k===s?light:lamp,.114,0,k*.112,.078,.022,'x',24)
      torus(bezel,alloy,.121,0,k*.112,.092,.009,'x')
    }
    // Front corner fluting.
    for(let i=0;i<4;i++){
      let y=.926+.045*i
      tube(p,shade,points(.782,1.097,y),.011,9)
    }
  }
  box(p,black,-.021,.913,0,.18,.445,.71,.067)
  box(p,shade,.125,.918,0,.42,.263,.413,.044)
  for(const s of [-1,1])cylinder(p,black,.345,.91,s*.102,.049,.054,'x',14)
  box(p,alloy,-.69,.566,0,.129,.28,2.48,.057)
  box(p,shade,-.714,.436,0,.172,.086,2.48,.028)
}
function coach(){
  const p=new T.Group()
  const tex=canvas(512,256,(g,w,h)=>{
    let c=g.createLinearGradient(0,0,0,h)
    c.addColorStop(0,'#112b39');c.addColorStop(.17,'#274756');c.addColorStop(.43,'#75929b')
    c.addColorStop(.54,'#455d67');c.addColorStop(.56,'#314451');c.addColorStop(1,'#143548')
    g.fillStyle=c;g.fillRect(0,0,w,h)
    g.fillStyle='#efebcb90';g.fillRect(0,39,w,6);g.fillRect(0,54,w,3)
    for(let x of [109,393]){g.fillStyle='#102e39';g.fillRect(x,0,13,h);g.fillStyle='#bac7ba';g.fillRect(x+6,0,3,h)}
    g.fillStyle='#1a2c319a';g.fillRect(0,171,w,85)
    for(let j=0;j<4;j++){g.fillStyle='#c4def212';g.beginPath();g.moveTo(j*250,0);g.lineTo(j*250+150,h);g.lineTo(j*250+13,h);g.fill()}
  })
  const windows=mat('#f8ffff',.26,.195,{map:tex,emissiveMap:tex,emissive:'#c8e1f4',emissiveIntensity:.18})
  nose(p,windows)
  for(let car=0;car<3;car++){
    const front=car===0?-1.708:-23*car-.23,tail=-23*(car+1)+.19,len=front-tail,mid=(front+tail)/2
    box(p,body,mid,2.265,0,len,3.10,3,.15)
    box(p,alloy,mid,3.818,0,len-.05,.21,2.58,.082)
    box(p,shade,mid,.69,0,len,.212,2.69,.062)
    for(let a of [-1,1]){
      const z=1.501*a
      box(p,edge,mid,1.405,z+.005*a,len,.05,.014)
      box(p,stripe,mid,1.696,z+.006*a,len,.54,.014)
      box(p,alloy,mid,3.566,z,len,.041,.012)
      box(p,shade,mid,3.61,z,len,.03,.019)
      if(a<0)continue
      for(let j=0;j<5;j++){
        const x=front-1.38-j*4.59
        box(p,shade,x,2.282,z,1.65,2.276,.055,.025)
        for(let s of [-1,1]){
          const b=x+.401*s
          box(p,body,b,2.271,z+.026,.782,2.239,.051,.023)
          box(p,stripe,b,1.696,z+.053,.782,.54,.014)
          box(p,edge,b,1.405,z+.053,.782,.05,.012)
          box(p,black,b,2.679,z+.059,.597,1.147,.042,.018)
          plane(p,windows,b,2.68,z+.081,.519,1.058)
          box(p,alloy,b,1.297,z+.061,.751,.168,.023)
        }
        box(p,black,x,1.106,z+.03,1.56,.063,.092)
        if(j<4){
          box(p,black,x-2.292,2.652,z+.002,2.52,1.259,.055,.024)
          plane(p,windows,x-2.292,2.664,z+.032,2.404,1.135)
          box(p,black,x-2.29,2.666,z+.038,.043,1.151,.027)
          box(p,alloy,x-2.29,2.22,z+.04,2.402,.018,.021)
        }
      }
      let x=front-.26
      box(p,steel,x,2.189,z+.014,.028,2.46,.034)
    }
    for(let end of [front-2.411,tail+2.863]){
      box(p,black,end,.537,0,3.7,.4,2.18,.085)
      for(let a of [-1,1]){
        const x=end+1.1*a
        cylinder(p,shade,x,.472,0,.435,1.618,'z',22)
        cylinder(p,black,x,.474,.931,.221,.324,'z',16)
        box(p,steel,x,.488,1.126,.251,.213,.125)
      }
      box(p,shade,end,.414,1.183,3.42,.19,.159)
    }
    for(let j=0;j<3;j++){
      box(p,shade,mid-3.12+j*3.15,.426,0,2.95,.473,2.19,.046)
      box(p,alloy,mid-4.6+j*4.6,3.958,0,3.71,.233,1.976,.068)
    }
    for(let j=0;j<4;j++)box(p,j%2?black:shade,tail-.106*j-.053,2.16,0,.106,2.89,2.8)
  }
  bake(p)
  for(let a of [-1,1])halo(p,.076,1.587,.98*a,'#e7f4ff',1.24,.44)
  return p
}
function station(env){
 const {scene,camera,eye}=setup(env,32,'#ffd4b2',.39)
 scene.fog.density=.0168
 scene.fog.color.set('#decfbd')
 const sky=canvas(898,768,(g,w,h)=>{
  let a=g.createLinearGradient(0,0,0,h)
  a.addColorStop(0,'#437494');a.addColorStop(.24,'#98b7cc');a.addColorStop(.46,'#ffe4c4');a.addColorStop(1,'#e3c8b4')
  g.fillStyle=a;g.fillRect(0,0,w,h)
  const R=rng(962)
  for(let i=0;i<930;i++){
   const x=R()*w,y=112+R()*200+sin(x*.023)*29
   g.fillStyle=i%3?'#ffe2c908':'#fff4e110';g.beginPath()
   g.ellipse(x,y,R()*76,1+R()*5,-.117,0,TAU);g.fill()
  }
 })
 scene.background=sky
 const P=group(scene),R=rng(18171)
 const concrete=mat('#716e6a',0,.87),wall=mat('#526775',.5,.47),frame=mat('#bfcad1',.42,.33)
 const side=mat('#9b9d9c',0,.6),ties=mat('#6c7275',.2,.76),base=mat('#51525a',.15,.78)
 // Extend the skyline past the vanishing point.
 const facades=['#9caaae','#8c9499','#aaa095','#d0cbb8'].map(base=>{
   const map=canvas(384,660,(g,w,h)=>{
    const r=rng(96)
    g.fillStyle=base;g.fillRect(0,0,w,h)
    for(let y=8;y<h;y+=34){
     for(let x=5;x<w;x+=48){
      g.fillStyle='#37474f';g.fillRect(x,y,36,25)
      g.fillStyle=r()>.07?(r()>.5?'#5d727a':'#768383'):'#efd0a0';g.fillRect(x+2,y+4,33,21)
      g.fillStyle='#27404c';g.fillRect(x+14,y,1,24)
      g.fillStyle='#eefaff78';g.fillRect(x,y+23,37,2)
     }
    }
   })
   return mat('#ced2d3',.18,.61,{map})
 })
 box(P,base,-27,-12.85,0,224,9.14,196)
 for(let i=0;i<96;i++){
   const x=-41-R()*73,z=i<46?18.7+R()*30:R()*83-48
   if(z<17.9&&z> -11.7)continue
   let h=R()*18+8
   box(P,facades[i%4],x,h/2-8.58,z,7+R()*9,h,8+R()*11)
   box(P,side,x,h-8.45,z,5,.86,5)
 }
 // Urban planting and the service road below the viaduct.
 const random=rng(46007)
 const crown=['#7d8347','#455845','#2f4b48','#56684d','#75815b'].map(c=>mat(c,.02,.85))
 const tarmac=mat('#515a63',0,.86)
 box(P,tarmac,-51,-8.29,12.2,159,.1,6.5)
 for(const a of [-1,1])box(P,concrete,-51,-8.232,12.2+a*3.26,159,.15,.25)
 for(let i=0;i<30;i++)box(P,frame,-117+i*4.3,-8.205,12.2,1.82,.022,.129)
 for(let i=0;i<89;i++){
   let x=-126+random()*108,z=i%2?7.88:16.41,h=2.6+random()*4.41
   cylinder(P,shade,x,h*.43-8,z,.118,h,'y',7)
   for(let j=0;j<6;j++){
     const o=mesh(P,new T.IcosahedronGeometry(.94+random()*.89,0),crown[Math.floor(random()*5)],x+random()*1.83-.915,h-9.44+random()*2.38,z+random()*1.78-.82)
     o.rotation.set(random()*2,random()*2,random()*2)
   }
 }
 for(let i=0;i<9;i++){
   const h=10+random()*16
   box(P,facades[i%4],-139,h*.5-8,-39+i*12,10.2,h,9)
 }
 // Low parapet on the near side, seen obliquely.
 box(P,side,-44,-.173,6.572,117,.76,.27)
 for(let i=0;i<75;i++){
  let x=-84+i*1.08
  if(x< -4){
   box(P,steel,x,.646,6.5,.059,.822,.072)
   box(P,steel,x,.274,6.5,.104,.21,.116)
  }
 }
 for(let j=0;j<3;j++)box(P,steel,-43.96,.35+j*.327,6.5,80,.049,.049)


 for(let j=0;j<47;j++){
   const x=-82+R()*106,z=-29-R()*73,w=R()*7+5,h=R()**2*17+3
   box(P,facades[j%4],x,h/2-8,z,w,h,w)
   for(let n=0;n<Math.floor(h/6.7);n++){
    box(P,wall,x,h-8-.91-n*6.7,z+w/2,w-.48,.19,.032)
    box(P,wall,x+w/2,h-8-.91-n*6.7,z,.032,.19,w-.48)
   }
 }
 for(let j=0;j<265;j++)mesh(P,new T.IcosahedronGeometry(R()*1.75+1.48,1),crown[j%5],-86+R()*104,-2.31+R()*4.119,-13.3-R()*14)
 // Elevated track and the neighbouring westbound track.
 for(let a=0;a<2;a++){
  const z=a*4.5
  box(P,base,-42,-.697,z,170,1.01,4.5)
  box(P,shade,-42,-.224,z,170,.088,1.03)
  for(let i=0;i<145;i++){
   const x=-68+i*.57
   box(P,ties,x,-.159,z,.235,.19,2.23)
   if(x> -12)for(let s of [-1,1])box(P,black,x,-.05,z+s*.748,.196,.073,.26)
  }
  for(let s of [-1,1]){
   box(P,shade,-42,-.021,z+s*.748,170,.116,.089)
   box(P,steel,-42,.04,z+s*.748,170,.021,.109)
   box(P,black,-42,-.069,z+s*.748,170,.03,.175)
  }
 }
 box(P,concrete,-41,-.228,-2.182,60,.751,.135)
 for(let j=0;j<52;j++)box(P,frame,-72+j*1.2,.527,-2.182,.048,1.18,.048)
 for(let y=0;y<=3;y++)box(P,steel,-41,.184+y*.302,-2.182,61,.045,.045)
 // Folded roof and long daylight slot above a screened platform.
 box(P,concrete,9,-.06,-6.97,40,2.352,10.624)
 for(let y of [.219,.28,.39,.736])box(P,black,9,y,-1.603,40,.06,.081)
 for(let j=0;j<21;j++)box(P,steel,-11+2*j,.344,-1.55,.103,.691,.092)
 box(P,yellow,9,1.13,-2.253,40,.039,.157)
 box(P,alloy,9,1.096,-1.685,40,.153,.212)
 box(P,shade,9,1.234,-1.759,40,.14,.096)
 box(P,black,9,3.358,-1.759,40,.163,.096)
 box(P,stripe,9,2.391,-1.755,40,.094,.061)
 const tinted=mat('#6c9eae',.27,.22,{transparent:true,opacity:.185,depthWrite:false})
 for(let j=0;j<=22;j++){
   const x=-11+j*1.78
   box(P,frame,x,2.23,-1.741,.098,2.062,.074)
   box(P,tinted,x+.88,2.27,-1.764,1.73,1.991,.024)
   box(P,yellow,x,2.55,-1.713,.104,.312,.013)
 }
 const label=sign('西岑方向　→','To Xicen')
 for(let k=0;k<7;k++){
  let x=-10.77+k*6.42
  for(let j=0;j<2;j++){
    const a=1-2*j,b=x-.17*a
    strut(P,frame,[b,1.1,-4.81],[b+a*.09,4.112,-4.81],.254,.264)
    strut(P,chalk,[b+a*.09,4.033,-4.81],[x+a*2.376,6.631,-4.81],.258,.235)
    strut(P,chalk,[b+a*.09,4.033,-4.81],[b+a*.32,6.032,-4.81+a*3.96],.26,.229)
    strut(P,frame,[x,5.869,-4.81],[x+a*3.18,6.768,-4.81],.158,.161)
    box(P,steel,x,6.016,-4.82+a*3.53,.154,.13,7.13)
    for(let n=0;n<10;n++){
      const i=(n+.5)*.321
      box(P,n%3?frame:chalk,x+i*a,6.075+i*.29,-4.722,.335,.069,14.338).rotation.z=a*.281
    }
    strut(P,chalk,[x,6.012,-4.9+a*7.3],[x+3.212,6.94,-4.9+a*7.3],.16,.161)
  }
  for(const z of [-3.5,-1.686,.48]){
    box(P,shade,x+3.205,5.765,z,6.418,.089,.112)
    box(P,lamp,x+3.205,5.702,z,5.72,.048,.102)
  }
  if(k%2===0)continue
  const signboard=group(P,x,4.763,-2.291)
  for(const s of [-1,1])cylinder(signboard,steel,s*1.11,.895,0,.017,1.189,'y',8)
  box(signboard,black,0,0,0,3.42,.762,.193)
  plane(signboard,label,0,0,.102,3.29,.679)
 }
 bake(P)
 const train=coach();scene.add(train)
 const t=canvas(256,128,(g,w,h)=>{
  for(let j=0;j<21;j++) {
    g.fillStyle='#010a1199';g.globalAlpha=.14
    g.fillRect(j,j,256-j*2,128-j*2)
  }
 })
 plane(train,new T.MeshBasicMaterial({map:t,transparent:true,opacity:.88,depthWrite:false}),-20,.075,.208,46,4.65,true)

 const sun=add(scene,new T.DirectionalLight('#ffe2bd',1.81),2,8,10)
 sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-21,right:19,bottom:-9,top:12,near:.1,far:50})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,1024);sun.shadow.bias=-.00038;sun.shadow.normalBias=.016
 add(scene,new T.HemisphereLight('#d7edff','#928075',.79))
 spot(scene,[6,4.27,-2.24],[0,2,0],0xffecd9,101,1.25)
 return {scene,camera,update(u,t){
  const x=.6-14.02*(1-u)**1.85
  train.position.x=x
  const k=.54*u+.46*step(0,1,u)
  eye([7.7-1.44*k,2.97-1.06*k,8.24-3.03*k],[x-4.84+k*3.05,2.231-.066*k,-.09-.02*cos(t)],.002*sin(t))
 }}
}
export function create(id,env){
 if(id==='platform')return station(env)
 if(id==='metro')return tunnel(env)
 throw Error('Unknown rail scene '+id)
}

// A forward travelling shot. Place the camera in the space in front of the
// train, and let the lights slide past in pairs. This is a cinematic railway
// environment with no driver, console, route map or operational equipment.
function tunnel(env){
  const {scene,camera,eye}=setup(env,52,'#070e18',.085)
  scene.fog=new T.FogExp2('#0d1d26',.025)
  const at=d=>.00155*(d-46)**2 + .021*d + 1.39*sin((d-18)*.046)
  const path=(d,x,y)=>[at(d)+x,y,-d]
  const tubeWall=group(scene),trim=group(scene),floor=group(scene),lamps=group(scene)
  const R=rng(20316),N=48,ty=1.895,r=2.94
  const warm=lit('#ffcd89',2.63),blue=lit('#d5f5ff',3.04),pipe=mat('#677982',.43,.42),
    rail=mat('#889aa3',.29,.36),dark=mat('#19222a',.24,.61),curb=mat('#3d494c',.16,.81),
    track=mat('#343842',.03,.77), amber=mat('#a37648',.14,.49)
  // Build one continuous system of curving pipes and rails.
  function strip(parent,m,x,y,w,h){
    const vs=[],uv=[],ix=[]
    let i=0
    for(let k=0;k<105;k++){
      let d=-6+2*k
      for(let [a,b] of [[-.5,-.5],[-.5,.5],[.5,.5],[.5,-.5],[-.5,-.5]]){
        vs.push(...path(d,x+w*a,y+h*b));uv.push(i%5/4,d*.34);i++
      }
      if(k<104)for(let j=0;j<4;j++){
        const t=i-5+j
        ix.push(t,t+5,t+1,t+1,t+5,t+6)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
    g.computeVertexNormals()
    m.side=T.DoubleSide;mesh(parent,g,m)
  }
  // Curved segmented lining with repeating bolt recesses, damp stains and
  // transverse joints. Distinct colour casts on opposing sides of the bore.
  const wallMap=canvas(1600,1024,(g,W,H)=>{
    g.fillStyle='#acad9d';g.fillRect(0,0,W,H)
    for(let j=0;j<33;j++){
      const x=R()*W
      let c=g.createLinearGradient(x,0,x+134,0)
      c.addColorStop(0,'#32231b00');c.addColorStop(.45,'#362c201b');c.addColorStop(1,'#35221800')
      g.fillStyle=c;g.fillRect(x,0,134,H)
    }
    for(let j=0;j<34000;j++){
      g.fillStyle=j%2?'#f0eee626':'#130e0740';g.fillRect(R()*W,R()*H,R()*2,R()*14)
    }
    for(let k=0;k<8;k++){
      const y=128*k
      g.fillStyle='#403830';g.fillRect(0,y,W,2)
      g.fillStyle='#dbd8c6';g.fillRect(0,y+2,W,1.8)
      for(let n=-1;n<9;n++){
        let x=(k%2)*100+n*200
        g.fillStyle='#292e2a';g.fillRect(x,y,2.25,128)
        g.fillStyle='#d1cfc8';g.fillRect(x+2,y,1.66,122)
        for(let dx of [43,158])for(let dy of [12,117]){
          g.fillStyle='#444339';g.fillRect(x+dx-5,y+dy-3,10,6)
          g.fillStyle='#ddd9cc';g.fillRect(x+dx-4,y+dy+3,8,2)
          g.fillStyle='#928e7e';g.fillRect(x+dx-2,y+dy-2,4,4)
        }
      }
    }
  })
  wallMap.wrapS=wallMap.wrapT=T.RepeatWrapping
  const concrete=mat('#c5c6c2',.025,.88,{map:wallMap,vertexColors:true,side:T.DoubleSide})
  const g=new T.BufferGeometry(),vs=[],uv=[],ix=[],colors=[]
  function illumination(a,d){
    const glow=(side,phase)=>exp(-2.8*(1-side*cos(a-.21*side)))*(1.1+cos(TAU*(d-phase)/10.5))**1.34
    let c=glow(1,1.75),b=glow(-1,7)
    return [.112+c*.55+b*.18,.143+c*.36+b*.33,.156+c*.16+b*.44]
  }
  for(let k=0;k<=350;k++){
    const d=k*.6-6
    for(let j=0;j<=N;j++){
      const a=j*TAU/N
      vs.push(...path(d,r*cos(a),ty+r*sin(a)))
      colors.push(...illumination(a,d))
      uv.push(j/N,d/10.5)
      const n=k*(N+1)+j
      if(j<N&&k<350)ix.push(n,n+1,n+N+1,n+1,n+N+2,n+N+1)
    }
  }
  for(let [name,arr,size] of [['position',vs,3],['color',colors,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
  g.setIndex(ix);g.computeVertexNormals();mesh(tubeWall,g,concrete)
  strip(floor,track,0,-.25,4.52,.31)
  for(let s of [-1,1]){
    strip(floor,curb,1.985*s,.166,.59,.622)
    strip(floor,dark,s*.75,.017,.135,.142)
    strip(floor,rail,s*.75,.10,.098,.038)
    strip(floor,amber,s*1.787,.461,.061,.046)
    for(let j=0;j<7;j++){
      const h=1.269+.095*j
      strip(trim,j===2?amber:j>3?pipe:dark,s*2.599,h,.068,.065)
    }
    strip(trim,pipe,2.714*s,2.142,.132,.074)
    strip(trim,shade,2.717*s,2.798,.06,.105)
    strip(trim,steel,2.692*s,2.886,.074,.055)
    strip(trim,steel,2.239*s,3.596,.048,.094)
    for(let j=0;j<54;j++){
      const d=j*3.894
      box(trim,dark,...path(d,s*2.70,1.503),.161,1.116,.089)
      box(trim,pipe,...path(d,s*2.58,1.506),.061,.931,.096)
      box(trim,dark,...path(d,s*2.747,2.492),.116,.762,.119)
    }
    for(let j=0;j<19;j++){
      const d=10.5*j+(s===1?1.75:7),a=group(lamps,...path(d,s*2.687,2.463))
      a.rotation.y=-Math.atan((at(d+1)-at(d-1))*.5)
      a.rotation.z=-s*.164
      box(a,dark,0,0,0,.158,.208,2.052)
      box(a,s===1?warm:blue,-s*.093,0,0,.056,.094,1.927)
      for(const n of [-1,1])box(a,steel,-s*.085,0,n*.913,.088,.121,.039)
      halo(scene,...path(d,s*2.55,2.441),s>0?'#ffc282':'#8fd7f3',2.51,.47)
    }
  }
  strip(trim,pipe,.021,4.638,.134,.067)
  strip(trim,steel,.88,4.561,.096,.076)
  strip(trim,steel,-.88,4.561,.096,.076)
  for(let j=0;j<281;j++){
    const d=j*.716-4
    box(floor,curb,...path(d,0,-.065),2.118,.092,.249)
    for(let s of [-1,1])box(floor,shade,...path(d,.75*s,-.008),.272,.049,.185)
  }
  bake(trim);bake(floor);bake(lamps)
  const flood=spot(scene,[0,1.27,.32],[0,.17,-8],0xffe2b8,151,.95)
  const lightA=spot(scene,[0,2,.4],[0,2,-12],0xffd496,205,.735)
  const lightB=spot(scene,[0,2,.4],[0,2,-12],0xbfe9ff,212,.735)
  add(scene,new T.HemisphereLight(0xcbdfe9,0x917b66,.73))
  return {scene,camera,update(u,t){
    const d=7+83*u-2*sin(PI*u),h=1.767+.031*sin(2.1*t)+.009*sin(21.18*t)
    const s=.132*cos(1.33*t)+.004*sin(10.7*t)
    const j=1.75+10.5*Math.round((d+5)/10.5)
    const ap=.5+.5*cos((j-d-5)*TAU/10.5),bp=1-ap
    eye(path(d,s,h),path(d+22,.15,1.558+.06*sin(2.7*t)),.007*sin(2.3*t))
    flood.position.set(...path(d-.71,0,1.42));flood.intensity=92;flood.target.position.set(...path(d+6.35,0,.44))
    for(const [lamp,side,a] of [[lightA,1,ap],[lightB,-1,bp]]){
      lamp.position.set(...path(d-.29,.73*side,1.942));lamp.target.position.set(...path(d+10.3,1.126*side,1.82))
      lamp.intensity=135+26*a
    }
  }}
}
