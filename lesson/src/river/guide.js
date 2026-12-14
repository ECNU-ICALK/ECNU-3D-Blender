import {jaw} from './speech.js'
// A fictional student across seven generations. The burgundy bookmark ties
// their belongings together. Wardrobe is interpretive, not a uniform record.
import * as T from 'three'
import {figure} from '../sets/figure.js'
const {sin,cos,PI,hypot}=Math, V=(...p)=>new T.Vector3(...p)
const mix=(a,b,u)=>a+(b-a)*u
const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u)
const costumes={
 // hair, cut, shirt, trousers, bag, binding, lining
 1930:['bob','mao',0x80a5b3,0x252b42,0x344363,0x9e7941,0xf2daae],
 1951:['braid','mao',0x526281,0x344055,0xb29a63,0x64462d,0xdac18c],
 1965:['braid','mao',0x7b825b,0x425343,0x6b763c,0x424022,0xafa167],
 1984:['wave','shirt',0xffefd5,0x38567e,0xa65a2d,0x572d1c,0xf1ae68],
 1995:['bob','shirt',0x308f94,0x24385a,0xa63134,0x20263b,0xffe5b9],
 2015:['bun','blouse',0x567ba1,0x2c3643,0xcb872f,0x563428,0xffdb91],
 2027:['side','blouse',0xaf263c,0x535565,0xf6e3bc,0x927954,0xffe4ac],
 2026:['bun','shirt',0x284363,0x354d65,0xd5c8ad,0x29454f,0xe78939]
}
function meshOf(parent,name,g,metal=false){
 const m=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:metal?.35:.765,metalness:metal?.54:0})
 const o=new T.Mesh(g,m);o.name=m.name=name;o.castShadow=o.receiveShadow=true
 parent.add(o);return o
}
// Indexed, coloured geometry. Keep the number of draw calls independent of
// the number of piped seams, fasteners, edges and folded pages.
function luggage(top,year,base,trim,accent){
 const early=year<1995||year===2027,book=year===1930,brass=0xd9a263,thread=0xe0c599
 const bins=[[],[]]
 function add(g,hex,x=0,y=0,z=0,rot=0,metal=false){
  g.rotateY(rot);g.translate(x,y,z)
  bins[+metal].push([g,new T.Color(hex)])
 }
 function bead(c,x,y,z,a,b=a,d=a,metal=false){
  add(new T.SphereGeometry(1,12,7).scale(a,b,d),c,x,y,z,0,metal)
 }
 function line(c,r,...path){
  const spl=new T.CatmullRomCurve3(path.map(p=>V(...p)))
  add(new T.TubeGeometry(spl,Math.max(2,4*(path.length-1)),r,6),c)
 }
 // Superelliptic cross-sections, with a slight unevenness at the edges.
 function pad(c,x,y,z,w,d,h,r=.014,roll=0){
  const pos=[],ix=[],n=28
  r=Math.min(w*.42,h*.37,d*.50,r)
  for(let j=0;j<=10;j++)for(let i=0;i<n;i++){
   const a=2*PI*i/n,b=(Math.min(4,j)-4+Math.max(j-6,0))*PI/8
   const edge=j<5?-1:j>5?1:0
   const p=u=>Math.sign(u)*Math.abs(u)**.45
   const rx=w/2-r*(1-cos(b)),ry=d/2-r*(1-cos(b))
   pos.push(rx*p(cos(a)),ry*p(sin(a)),edge*(h/2-r)+r*sin(b))
   if(j){const q=j*n+i,l=j*n+(i+1)%n;ix.push(q-n,l-n,l,q-n,l,q)}
  }
  for(let i=1;i<n-1;i++)ix.push(0,i+1,i,10*n,10*n+i,10*n+i+1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals()
  add(g,c,x,y,z,roll)
 }
 // Broad webbing, woven edge binding and a centre ridge under the light.
 function strap(c,w,path){
  const spl=new T.CatmullRomCurve3(path.map(a=>V(...a))),pts=spl.getPoints(30)
  const edge=[[],[]],p=[],f=[]
  pts.forEach((a,i)=>{
   const v=spl.getTangent(i/30)
   const b=V(1,0,0).addScaledVector(v,-v.x).normalize()
   for(let k=0;k<2;k++){
    const q=a.clone().addScaledVector(b,(k-.5)*w).toArray()
    p.push(...q);edge[k].push(q)
   }
   if(i){const j=i*2;f.push(j-2,j,j+1,j-2,j+1,j-1)}
  })
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(f);g.computeVertexNormals()
  add(g,c)
  for(const e of edge)add(new T.TubeGeometry(new T.CatmullRomCurve3(e.map(p=>V(...p))),35,.0026,5),trim)
 }
 const C=early?.043:0,H=early?.969:1.145,W=early?.34:.30
 const D=early?.117:.157,Y=.120+D/2,F=Y+D/2
 const BH=early?.271:.415
 if(early){
  // Cross-body satchel. The strap continues round the chest and up
  // over the shoulder without a change of winding at its apex.
  strap(trim,.037,[[C-.101,.179,H+.072],[-.074,.148,1.131],[-.096,.126,1.264],[-.107,.114,1.348],[-.113,.084,1.398],[-.113,.025,1.432],[-.113,-.015,1.432],[-.106,-.089,1.399],[-.075,-.134,1.339],[-.045,-.156,1.276],[.056,-.144,1.185],[.143,-.11,1.103],[.179,-.03,1.059],[.184,.095,H+.057],[.153,.178,H+.017]])
 }else for(const s of [-1,1]){
  strap(base,.046,[[.073*s,.165,1.31],[.096*s,.123,1.377],[.107*s,.069,1.419],[.109*s,.028,1.433],[.109*s,-.012,1.435],[.106*s,-.07,1.414],[.105*s,-.114,1.37],[.105*s,-.142,1.293],[.117*s,-.139,1.23],[.151*s,-.089,1.13],[.17*s,.002,1.058],[.14*s,.163,.977]])
  line(trim,.01,[s*.119,.15,1.02],[s*.15,.17,.961],[s*.153,.25,.969])
 }
 const bag=new T.Group();bag.name='随身物件 · '+year;top.add(bag)
 if(year===2027){
  pad(base,C,Y,H,.305,.114,.351,.023)
  pad(trim,C,Y+.002,H+.16,.308,.116,.008)
  for(const side of [-1,1]){
   const x=C+side*.084
   pad(base,x,F,H+.014,.032,.009,.291)
   line(trim,.0013,[x-.013,F+.006,H-.126],[x-.013,F+.006,H+.154])
  }
  line(base,.012,[C-.086,F,H+.15],[C-.063,F-.038,H+.212],[C+.062,F-.038,H+.212],[C+.086,F,H+.15])
  for(const z of [H-.035,H-.051])line(0xad3842,.003,[C-.062,F+.006,z],[C-.028,F+.008,z+.006],[C+.023,F+.008,z-.006],[C+.062,F+.006,z])
 }else if(book){
  for(let i=0;i<3;i++){
   const y=.144+i*.037,c=[0x835238,0x476662,base][i]
   pad(0xf2dbaf,C,y,H,.286,.033,.227,.004)
   pad(c,C,y+.018,H,.30,.006,.24,.002)
   pad(c,C-.147,y,H,.014,.042,.241)
   for(let k=-1;k<=1;k++)line(thread,.0009,[C+.143,y+k*.008,H-.11],[C+.143,y+k*.008,H+.11])
  }
  for(const s of [-1,1])pad(trim,C+s*.094,.175,H,.022,.137,.245)
  pad(trim,C,.181,H,.306,.14,.032)
  pad(0xf3e5bd,C-.034,.238,H+.063,.044,.004,.076)
  for(let i=0;i<4;i++)pad(base,C-.04,.241,H+.082-i*.013,.012,.002,.004)
 }else{
  pad(trim,C,Y-.014,H-.008,W+.004,D-.014,BH,.033)
  pad(base,C,Y,H,W,D,BH,early?.021:.051)
  const flap=early||year===2015,zn=H+(early?.069:.126)
  if(flap){
   pad(base,C,Y+.014,zn,W+.008,D+.017,.153,.026)
   line(trim,.0038,[C-W*.48,F+.001,zn-.061],[C-W*.37,F+.021,zn-.075],[C,F+.024,zn-.076],[C+W*.37,F+.021,zn-.075],[C+W*.48,F+.001,zn-.061])
   line(accent,.0012,[C-W*.42,F+.018,zn-.065],[C,F+.025,zn-.068],[C+W*.42,F+.018,zn-.065])
   if(year===2015){
    pad(base,0,Y,1.329,.326,.117,.066,.03)
    line(trim,.013,[-.061,Y,1.32],[-.035,Y,1.397],[.035,Y,1.397],[.061,Y,1.32])
   }
  }else{
   line(trim,.012,[-.042,Y,1.315],[-.032,Y,1.39],[.032,Y,1.39],[.042,Y,1.315])
   for(const d of [0,.009])line(d?accent:trim,d?.002:.005,[-.148,Y+d,1.05],[-.147,Y+d,1.256],[-.126,Y+d,1.339],[0,Y+d,1.35],[.126,Y+d,1.339],[.147,Y+d,1.256],[.148,Y+d,1.05])
   for(const s of [-1,1]){
    line(trim,.003,[.141*s,F-.025,.992],[.143*s,F-.023,1.28],[.116*s,F-.018,1.326],[.054*s,F-.017,1.345],[0,F-.017,1.347])
    pad(trim,.149*s,Y-.013,1.174,.011,.03,.053)
    bead(accent,.147*s,Y+.006,1.152,.004,.005,.006)
   }
   pad(trim,0,F+.001,1.052,.257,.081,.178,.032)
   pad(year===1995?base:trim,0,F+.024,1.037,.253,.05,.141,.022)
   line(accent,.003,[-.128,F+.026,1.109],[-.084,F+.047,1.111],[.09,F+.047,1.111],[.128,F+.026,1.109])
   pad(accent,-.073,F+.052,1.087,.012,.008,.048,.004,-.18)
   pad(trim,0,F+.001,1.233,.067,.011,.041)
   for(let k=-1;k<=1;k++)line(accent,.002,[k*.014-.009,F+.008,1.228],[k*.014,F+.008,1.237],[k*.014+.009,F+.008,1.228])
   if(year===1995)for(let k=0;k<3;k++)pad(accent,.023+k*.026,F+.05,1.034,.012,.004,.073,.001,.45)
   if(year===2026){
    pad(0x77979a,.157,Y,1.103,.065,.067,.245,.032)
    pad(trim,.157,Y,1.229,.063,.063,.026,.013)
    pad(base,.155,Y,1.036,.078,.087,.142,.017)
    pad(trim,.155,Y,1.096,.081,.09,.011)
   }
  }
  if(flap)for(const s of [-1,1]){
   const x=C+s*.096
   pad(trim,x,F+.024,zn-.04,.027,.009,.188)
   pad(brass,x,F+.031,zn-.081,.036,.009,.029)
   pad(trim,x,F+.039,zn-.081,.023,.006,.018)
   bead(brass,x,F+.031,zn-.111,.005,.004,.005,true)
   for(let i=0;i<9;i++)pad(thread,x-.009,F+.029,zn+.038-i*.011,.0011,.0015,.006)
  }
  if(year===1965){
   const pts=[]
   for(let i=0;i<=10;i++){const a=i*PI/5,r=i%2?.012:.028;pts.push([C+sin(a)*r,F+.026,zn+cos(a)*r])}
   line(0xa72224,.003,...pts)
  }
  if(year===1984)for(const s of [-1,1]){
   pad(base,C+s*.072,F,H-.068,.13,.029,.095)
   line(trim,.0017,[C+s*.015,F+.011,H-.043],[C+s*.021,F+.014,H-.103],[C+s*.113,F+.014,H-.103],[C+s*.134,F+.01,H-.043])
  }
 }
 const K=C-.092,B=F+(book?.02:year===2027?.014:year===2015?.014:early?.042:.055),Z=H+(early?.006:-.034)
 bead(brass,K,B-.007,Z,.013,.012,.013,true)
 pad(0x8e2933,K,B-.005,Z-.009,.029,.01,.027)
 for(const side of [-1,1])bead(thread,K+.009*side,B+.002,Z-.01,.0022)
 for(const [i,list] of bins.entries()){
  const p=[],n=[],c=[],f=[]
  for(const [g,col]of list){
   const off=p.length/3,{position:a,normal:b}=g.attributes
   for(let j=0;j<a.count;j++){
    const x=a.getX(j),y=a.getY(j),z=a.getZ(j)
    const l=.85+.06*sin(x*134+z*81)+.04*sin(z*302-x*176)+.08*b.getZ(j)
    p.push(x,y,z);n.push(b.getX(j),b.getY(j),b.getZ(j));c.push(l*col.r,l*col.g,l*col.b)
   }
   for(const k of g.index.array)f.push(off+k)
   g.dispose()
  }
  const g=new T.BufferGeometry()
  for(const [k,a]of Object.entries({position:p,normal:n,color:c}))g.setAttribute(k,new T.Float32BufferAttribute(a,3))
  g.setIndex(f);meshOf(bag,i?'铜扣':'书袋与肩带',g,!!i)
 }
 const ribbon=new T.BufferGeometry(),P=[],Q=[],I=[],N=34,U=[-1,-.81,-.72,0,.72,.81,1]
 for(let j=0;j<=N;j++)for(let k=0;k<U.length;k++){
  const i=P.length/3,a=U.length
  P.push(0,0,0);Q.push(...new T.Color(k===1||k===5?0xf68e63:k===3?0xec233c:0x940d28).toArray())
  if(k&&j)I.push(i-a-1,i-a,i,i-a-1,i,i-1)
 }
 ribbon.setAttribute('position',new T.Float32BufferAttribute(P,3));ribbon.setAttribute('color',new T.Float32BufferAttribute(Q,3));ribbon.setIndex(I)
 const tail=meshOf(bag,'绛红书签',ribbon);tail.userData.deform=true;tail.frustumCulled=false
 return (t,a)=>{
  const p=ribbon.attributes.position
  for(let j=0;j<=N;j++){
   const v=j/N,q=4.7*t-7*v,s=.29*sin(q)+.47*sin(q*.76)*v
   for(let k=0;k<U.length;k++){
    const u=U[k],w=u*.018
    p.setXYZ(j*U.length+k,K+.042*v*sin(q*.61)+.021*sin(a)*v+w*cos(s),B+.112*v+.058*v*sin(q*.73)+w*sin(s),Z-.262*v-.017*Math.abs(u)*v**17+.011*cos(q)*v)
   }
  }
  p.needsUpdate=true;ribbon.computeVertexNormals()
 }
}
function swish(group){
 const h=new T.Group();group.add(h)
 // The base of the ponytail follows the head, the ends are free to swing.
 h.position.set(0,.073,.117)
 for(let i=0;i<=8;i++){
  const a=i*.786,r=i?.026:0,x=sin(a)*r,y=cos(a)*r
  const curve=new T.CatmullRomCurve3([[0,0,0],[x,.05+y,.007],[x,.076+y,-.063],[x*.88,.089+y,-.152],[x*.42-.007,.105+y*.5,-.24]].map(p=>V(...p)))
  const g=new T.TubeGeometry(curve,24,i?.014:.027,8)
  const p=g.attributes.position,c=[]
  for(let j=0;j<p.count;j++){
   const u=Math.floor(j/9)/24,b=curve.getPointAt(u)
   const radius=.78+.27*sin(u*PI)-.76*u**4
   p.setXYZ(j,mix(b.x,p.getX(j),radius),mix(b.y,p.getY(j),radius),mix(b.z,p.getZ(j),radius))
   c.push(...new T.Color(i%2?0x39251f:0x30201b).multiplyScalar(.8+.18*sin(j*3)).toArray())
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals()
  meshOf(h,'马尾 · '+i,g)
 }
 const tie=new T.TorusGeometry(.031,.008,8,22).rotateX(PI/2).translate(0,.021,0)
 const cols=[]
 for(let i=0;i<tie.attributes.position.count;i++)cols.push(.57,.031,.055)
 tie.setAttribute('color',new T.Float32BufferAttribute(cols,3))
 meshOf(h,'绒发圈',tie);return h
}
function foot(u,dip,s,seed){
 const v=(u+1)%1,q=(v-.5)*2
 // During stance the shoe's displacement cancels the incoming path distance.
 const y=q<=0?1.32*(v-.25):.33*(1-2*ease(q))+.66*q*(q-1)*(2*q-1)
 const z=q<=0?0:.098*sin(q*PI)**1.34
 const a=.902+dip-.095-z
 const bend=Math.sqrt(Math.max(.0004,.408**2-(a*a+y*y)/4))/hypot(a,y)
 return {y:y-.029*sin(seed*5+s),z,ky:.5*y-a*bend+.032,kz:.5*(dip+z)-y*bend}
}
export function makeGuide(era){
 const year=costumes[era]?+era:2026
 const [hair,style,coat,pants,base,trim,accent]=costumes[year]
 const root=new T.Group(),stage=new T.Group(),pack=new T.Group(),head=new T.Group()
 root.name='带路的同学 · '+(year===2027?'接棒':year)
 root.add(stage);stage.rotation.z=PI/2;stage.add(pack,head)
 const seed=year===2027?5:8
 const options={name:'青年学生',detail:2,height:1.7,build:.978,sex:'f',seed,age:21,style,hair,coat,pants,hairColor:0x2b1d19,
  smile:.77,voice:true,mouth:.039,shoes:year>=2015?0xe5e0cf:year===1995?0x325474:0x342825,Rgrip:'open',sleeves:year===1995?'short':'long',
  R:[-.26,-.114,.805],Rdir:[-.06,-.34,-.94],L:[.273,-.09,.793]}
 const body=figure(options);stage.add(body)
 const midway=figure({...options,R:[-.491,-.236,1.115],Rdir:[-.644,-.733,.077]})
 const wave=figure({...options,R:[-.515,-.228,1.534],Rdir:[-.185,.077,.979]})
 const rig=body.userData.rig
 const surfaces=body.children.map(obj=>{
  obj.material=obj.material.clone()
  obj.userData.deform=true;obj.frustumCulled=false
  const k=obj.name.split(' · ')[1]
  const cuts=rig.map(r=>3*(r[k]||0))
  const {position:p,normal:n}=obj.geometry.attributes
  const col=obj.geometry.attributes.color
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
   if(k==='cloth'){
    if(z>.94){
     // The final knit and fine shirt weave are vertex shading only.
     const fibre=year===2027?.1*sin(x*307+z*8)+.038*sin(z*399):.045*sin(z*393+x*232)
     let shade=.99+fibre
     if(j*3<cuts[0]&&y>0&&year>=1995&&year!==2027)shade*=1-.32*ease((1.418-z)*10)
     col.setXYZ(j,col.getX(j)*shade,col.getY(j)*shade,col.getZ(j)*shade)
    }
    if(year===1984&&z<.5)p.setX(j,x+(x-.098*Math.sign(x))*.31*ease((.51-z)/.43))
   }else if(k==='leather'&&z<.11&&year>=1995&&z<=.0211)col.setXYZ(j,.44,.427,.363)
  }
  const arm=g=>{
   if(cuts[1]===cuts[0])return []
   const a=g.getObjectByName(obj.name).geometry.attributes
   return ['position','normal'].map(key=>a[key].array.slice(cuts[0],cuts[1]))
  }
  // Store sparse displacements in the head's rest space. Mouth topology is
  // provided by figure(), so no vertices on the hands or hair are affected.
  const face=[],mouth=body.userData.mouthRig
  const glass=k==='glass',skin=k==='skin'
  if(skin||glass)for(let i=cuts[2]/3;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)-1.58
   if(y>-.046)continue
   const width=.964*(1+sin(4.1*seed)*.044)
   const q=(Math.abs(x)-(.0317*width+cos(3*seed)*.002))/.0147
   const line=(.00046+.0011*sin(seed))*q+.00039*Math.sign(x)*cos(seed)-.0014*Math.max(0,1-q*q)
   const lid=(line-z)*(glass?1:ease((.014-Math.abs(z))/.008)*ease((1.24-Math.abs(q))/.24))
   const m=i-mouth.begin,lip=skin&&m>=0&&m<mouth.weights.length?mouth.weights[m]:0
   const cheek=skin&&lip===0?ease((.03-Math.abs(x))/.011)*ease((.021-Math.abs(z+.065))/.012)*(z<-.065?-.23:.085):0
   if(lid||lip||cheek)face.push(i*3,lid,lip+cheek,glass?.00062:0)
  }
  const P=p.array.slice()
  return {p,n,P,N:n.array.slice(),cuts,M:arm(midway),W:arm(wave),face,rest:face.length?P.slice():P}
 })
 for(const g of [midway,wave])for(const o of g.children)o.geometry.dispose()
 const ribbon=luggage(pack,year,base,trim,accent)
 const pony=year===2027?swish(head):null
 function pose(distance,t,turn=0){
  const u=distance/1.32-Math.floor(distance/1.32),a=u*2*PI
  const up=ease(turn),show=ease((turn-.08)/.92)
  const dip=-.012-.053*cos(a)**2+.002*sin(3*t)
  const side=-.022*sin(a),yaw=-.089*cos(a)-.937*up
  const S=sin(yaw),C=cos(yaw),gaze=yaw-1.304*ease(turn*1.38)+.053*sin(1.9*t)
  const nod=.035*sin(a*2-.4)+.077*up+.017*sin(t*2.4),nc=cos(nod),ns=sin(nod)
  const hc=cos(gaze),hs=sin(gaze),legs=[foot(u,dip,-1,seed),foot(u+.5,dip,1,seed)]
  const swinging=[.344*cos(a)*(1-show),-.335*cos(a)]
  const sn=swinging.map(sin),cs=swinging.map(cos)
  const high=show>.5,blend=high?2*show-1:2*show
  const waveAngle=.137*sin(t*9.8)*show**3,wl=sin(waveAngle),wc=cos(waveAngle)
  pack.position.set(side,.0015*sin(a*2),dip+.004+.002*sin(2*a-.8));pack.rotation.z=yaw
  head.position.set(side,0,dip+1.525);head.rotation.set(nod,0,gaze,"ZXY")
  if(pony){pony.rotation.y=.14*sin(a-1.2);pony.rotation.x=.066*sin(2*a-.8)}
  ribbon(t,a)
  let blink=0
  for(const at of [3.46,12.57,17.11,23.34,28.69,36.34,42.13,45.49,49.85,53.23,56.1,62.64,73.17,78.18,80.35,88.39,90.23]){
    const dt=t-at
    blink=Math.max(blink,ease(1-Math.abs(dt)/(dt<0?.074:.126)))
  }
  const amount=.0092*jaw(t)
  for(const {p,n,P,N,cuts:[r,l,h],M,W,face,rest} of surfaces){
   for(let j=0;j<face.length;j+=4){
     const i=face[j]
     P[i+1]=rest[i+1]+blink*face[j+3]
     P[i+2]=rest[i+2]+blink*face[j+1]+amount*face[j+2]
   }
   const pos=p.array,nor=n.array
   for(let i=0;i<P.length;i+=3){
    let x=P[i],y=P[i+1],z=P[i+2],nx=N[i],ny=N[i+1],nz=N[i+2],s=S,c=C
    if(i>=h){
     s=hs;c=hc
     const old=y,back=ny
     y=nc*old-ns*(z-1.525);z=1.525+ns*old+nc*(z-1.525)
     ny=nc*back-ns*nz;nz=ns*back+nc*nz
    }
    else if(i>=r){
     const k=i<l?0:1
     if(!k&&show>0){
      const j=i-r
      x=mix(high?M[0][j]:x,high?W[0][j]:M[0][j],blend)
      y=mix(high?M[0][j+1]:y,high?W[0][j+1]:M[0][j+1],blend)
      z=mix(high?M[0][j+2]:z,high?W[0][j+2]:M[0][j+2],blend)
      nx=mix(high?M[1][j]:nx,high?W[1][j]:M[1][j],blend)
      ny=mix(high?M[1][j+1]:ny,high?W[1][j+1]:M[1][j+1],blend)
      nz=mix(high?M[1][j+2]:nz,high?W[1][j+2]:M[1][j+2],blend)
      if(z>1.31){
       const amt=ease((z-1.31)/.17)*ease((-x-.247)/.15)
       const dx=x+.515,dz=z-1.31
       x+=amt*((wc-1)*dx+wl*dz);z+=amt*((wc-1)*dz-wl*dx)
      }
     }
     const sy=sn[k],cy=cs[k],v=y
     y=cy*v-sy*(z-1.352);z=1.352+sy*v+cy*(z-1.352)
     const m=ny;ny=m*cy-nz*sy;nz=m*sy+nz*cy
    }else if(z<1.225){
     const torso=ease((z-.82)/.405)
     s=sin(yaw*torso);c=cos(yaw*torso)
     if(z<.904){
      const f=legs[x<0?0:1],b=ease((.91-z)/.41),d=ease((.5-z)/.37)
      const w=Math.min(1,Math.max(0,(.91-z)/.41)),q=Math.min(1,Math.max(0,(.5-z)/.38))
      y+=mix(b,w,.74)*f.ky+mix(d,q,.74)*(f.y-f.ky)
      z+=mix(b,w,.74)*(f.kz-dip)+mix(d,q,.74)*(f.z-f.kz)
      x-=side*d
     }
    }
    pos[i]=side+c*x-s*y;pos[i+1]=s*x+c*y;pos[i+2]=z+dip
    const norm=i>=r&&i<l&&show>0?1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1):1
    nor[i]=(c*nx-s*ny)*norm;nor[i+1]=(s*nx+c*ny)*norm;nor[i+2]=nz*norm
   }
   p.needsUpdate=n.needsUpdate=true
  }
 }
 pose(0,0);return {root,pose}
}
