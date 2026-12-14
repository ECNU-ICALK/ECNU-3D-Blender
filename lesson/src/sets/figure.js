/*
 * 三维校史人物。色彩和具体五官是美术推定。手的位置以人物所在坐标系的米数给出，
 * 原点在脚或座椅中心的地面，+Z 向上，脸朝 -Y。不是从人像照片投影出的纹理。
 */
import * as T from 'three'
const {sin,cos,PI,sqrt,abs,pow,max,min,exp}=Math
const turn=PI*2, V=(...x)=>new T.Vector3(...x), pwr=(x,e)=>Math.sign(x)*pow(abs(x),e),
  mix=(a,b,t)=>a+(b-a)*t, clamp=t=>max(0,min(1,t)), sq=x=>x*x, bell=(x,y)=>exp(-x*x-y*y)
const shades=new Map()
function tone(c){
  if(typeof c!=='number')return c
  if(!shades.has(c))shades.set(c,new T.Color(c))
  return shades.get(c)
}
function blend(a,b,t){return tone(a).clone().lerp(tone(b),clamp(t))}
function tint(a,t){return tone(a).clone().multiplyScalar(t)}
const mat={}
function material(k){
 if(!mat[k]){
  const [roughness,metalness]={skin:[.64,0],cloth:[.887,0],silk:[.565,.014],leather:[.37,.12],glass:[.25,.03],brass:[.3,.55]}[k]
  mat[k]=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,side:T.DoubleSide})
  mat[k].name='人物 · '+k
 }
 return mat[k]
}
class Cutter {
 constructor(res){this.meshes={};this.map=a=>a;this.res=res;this.use('cloth')}
 use(k){this.cur=this.meshes[k]??=( {pos:[],col:[],idx:[]} )}
 add(p,c,l=1){
  const {pos,col}=this.cur,a=tone(c)
  pos.push(...this.map(p));col.push(a.r*l,a.g*l,a.b*l)
  return pos.length/3-1
 }
 grid(n,m,fn,loop=false,flip=false,end=false){
  const {pos,idx}=this.cur,base=pos.length/3,w=n+!loop
  for(let j=0;j<=m;j++)for(let i=0;i<w;i++){
   const b=this.add(...fn(i/n,j/m,i,j))
   if(j===m||i===n)continue
   const r=i<n-1||!loop?b+1:b+1-n
   if(flip)idx.push(b,b+w,r,r,b+w,r+w)
   else idx.push(b,r,b+w,r,r+w,b+w)
  }
  if(end)for(let i=1;i+1<n;i++){
   const o=base+w*m
   if(flip)idx.push(base,base+i,base+i+1,o,o+i+1,o+i)
   else idx.push(base,base+i+1,base+i,o,o+i,o+i+1)
  }
 }
 loft(c,profile,n=this.res,e=1,f=null){
  this.grid(n,profile.length-1,(t,v,i,j)=>{
   const [z,x,y,a,b,l=1]=profile[j],an=t*turn
   const q=[x+a*pwr(sin(an),e),y-b*pwr(cos(an),e),z]
   return f?f(q,an,j,l):[q,c,l]
  },true,false,true)
 }
 oval(c,x,y,z,a,b,h,n=this.res,m=max(3,n>>1),e=1){
  let list=[]
  for(let i=0;i<=m;i++){
   let u=(i/m-.5)*(PI-.002)
   list.push([z+h*pwr(sin(u),e),x,y,a*pow(cos(u),e),b*pow(cos(u),e),.94+.059*sin(u)])
  }
  this.loft(c,list,n,e)
 }
 // Sections [centre, width, depth, brightness]. Parallel transport avoids kinks at elbows.
 sweep(c,list,n=this.res,axis=[1,0,0],e=1,warp=null){
  let prev=V(...axis),basis=[]
  for(let i=0;i<list.length;i++){
   let z=V(...list[min(i+1,list.length-1)][0]).sub(V(...list[max(0,i-1)][0])).normalize()
   if(abs(prev.dot(z))>.998)prev=abs(z.z)<.8?V(0,0,1):V(0,1,0)
   let y=z.clone().cross(prev).normalize()
   prev=y.clone().cross(z)
   basis.push([prev,y])
  }
  this.grid(n,list.length-1,(q,v,i,j)=>{
   const [p,w,h=w,l=1]=list[j],[x,y]=basis[j],A=pwr(cos(q*turn),e)*w,B=pwr(sin(q*turn),e)*h
   const [r,light]=warp?warp(q*turn,v,j,p):[1,1]
   return [[p[0]+(x.x*A+y.x*B)*r,p[1]+(x.y*A+y.y*B)*r,p[2]+(x.z*A+y.z*B)*r],c,l*light]
  },true,false,true)
 }
 line(c,pts,r,n=5){
  this.sweep(c,pts.map((a,i)=>[a,Array.isArray(r)?r[i]:r]),n,[0,0,1])
 }
 bake(g){
  for(const [k,{pos,col,idx}]of Object.entries(this.meshes)){
   if(!idx.length)continue
   const a=new T.BufferGeometry()
   a.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   a.setAttribute('color',new T.Float32BufferAttribute(col,3))
   a.setIndex(idx);a.computeVertexNormals()
   const mesh=new T.Mesh(a,material(k));mesh.name=material(k).name
   mesh.castShadow=mesh.receiveShadow=true;g.add(mesh)
  }
 }
}
// Scale-independent displacements are measured from a horizontal slice through the eyes.
function portrait(b,o,s){
 const {f,d,old,skin,seed}=s,lo=d===0,hi=d>1,style=o.hair||(f?'bob':'side')
 const smile=clamp(o.smile??(.09+.09*sin(seed*2))),open=clamp(o.mouth??0)
 const gray=clamp(o.gray??(old*old*.74)),base=blend(o.hairColor??0x201b19,0xada9a2,gray*gray*.85)
 const width=(o.faceWidth??1)*(f?.964:1)*(1+sin(4.1*seed)*.044),chin=1+.066*sin(2.7*seed)-.068*f+.016*old
 const profile=[ // z, half width, front and back
 [-.115,.006,-.088,-.062],[-.112,.022,-.097,-.034],[-.105,.035,-.102,-.016],
 [-.093,.048*chin,-.102,.003],[-.081,.058*chin,-.101,.018],[-.066,.064*chin,-.104,.036],
 [-.047,.070-.002*f,-.104,.064],[-.023,.075,-.101,.082],[-.008,.074,-.097,.090],
 [.005,.073,-.098,.092],[.017,.073,-.102,.092],[.035,.074,-.101,.091],
 [.054,.074,-.096,.089],[.072,.071,-.086,.083],[.086,.061,-.071,.071],
 [.099,.044,-.052,.054],[.106,.029,-.036,.040],[.110,.014,-.016,.020],[.111,.003,-.005,.009]]
 function cross(z){
  let i=1;while(i<profile.length-1&&z>profile[i][0])i++
  let a=profile[i-1],u=profile[i],t=clamp((z-a[0])/(u[0]-a[0]))
  function spline(k){
   const left=profile[max(i-2,0)],right=profile[min(i+1,profile.length-1)]
   let dx=u[0]-a[0]
   const da=(u[k]-left[k])*dx/(u[0]-left[0]),db=(right[k]-a[k])*dx/(right[0]-a[0])
   return mix(a[k],u[k],t*t*(3-2*t))+t*(1-t)*((1-t)*da-t*db)
  }
  return [spline(1)*width,spline(2),spline(3)]
 }
 const eye=.0317*width+cos(3*seed)*.0020, nose=(f?.848:.97)*(1+.12*sin(seed)), tip=.034+.0038*sin(seed*1.1)
 function shape(x,z){
  const a=abs(x)
  const hollow=bell((a-eye)/.021,z/.014)
  const wing=bell((a-.012)/.0058,(z+tip+.0035)/.006)
  const lip=bell(a/.020,(z+.065)/.010)
  const cheek=bell((a-.041)/.021,(z+.022)/.025)
  const crease=bell((a-(.017-(z+.044)*.51))/.004,(z+.055)/.018)
  return -.0059*hollow+.00325*bell((a-.031)/.027,(z-.014)/.008)
  +(.0049+.0011*cos(seed*3))*cheek+.00273*lip+.00112*bell((a-.004)/.003,(z+.051)/.008)
  +nose*(.012*bell(x/.009,(z+.014)/.028)+.0139*bell(x/.0125,(z+tip)/.0115)+.0103*wing)
  -.0021*(old+.08+.42*smile)*crease-.0018*old*bell((a-.037)/.015,(z+.017)/.004)
   +.0032*bell((a-.041)/.021,(z+.048)/.037)
   +.0016*old*bell((a-.024)/.014,(z+.010)/.004)
   +.0023*bell((a-.039)/.029,(z+.035)/.036)*smile
   -.0021*bell((a-.027)/.007,(z+.065-.006*smile)/.011)
   -.0018*bell(x/.019,(z+.077)/.006)
   +.0023*bell(x/.026,(z+.091)/.013)
   -.0014*old*bell((a-.006)/.004,(z-.024)/.014)
   -.00061*old*bell(a/.044,(z-.033)/.009)*sq(cos(499*z+31*a+.12*sin(486*x)))
   +.0017*x/.04*bell(x/.037,(z+.032)/.043)*sin(seed*.95)
 }
 function section(t,z,modify=true){
  const [w,front,back]=cross(z),x=w*sin(t),a=cos(t)
  const k=mix(.73,.98,clamp((z-.043)*18))
  return [x,(front+back)*.5-(back-front)*.5*(a>0?pow(a,k):a)-(modify&&a>0?shape(x,z)*min(1,a*4):0),z]
 }
 const Y=(x,z)=>section(Math.asin(max(-1,min(1,x/cross(z)[0]))),z)[1]
 const on=(x,z,delta=0)=>[x,Y(x,z)-delta,z]
 b.use('skin')
 const steps=hi?82:lo?13:37
 b.grid(hi?105:lo?14:44,steps,(u,v,i,j)=>{
  let z=mix(-.115,.111,v),t=(u-.5)*turn-(lo?0:.49)*sin((u-.5)*turn)
  let q=section(t,z),x=abs(q[0]),w=cos(t)
  // Reduce the skull below the hair shell on coarse meshes to prevent exposed skin.
  if(style!=='bald'&&z>-.045){
    const edge=w<-.14?-.04:w<.27?.016:w<.71?.048:style==='recede'?.094:.08
    const u=clamp((z-edge)*70)
    q[0]*=1-u*(lo?.121:.034)
    q[1]*=1-u*(lo?.10:.025)
    q[2]-=u*(lo?.0053:.002)
  }
  let glow=.88+.11*clamp((z+.112)*30)
  glow-=.064*bell((z-.055)/.023,(x-.052)/.024)
  let c=skin
  if(w>0){
   const flush=bell((x-.046)/.025,(z+.030)/.019)+.63*bell(x/.020,(z+tip)/.015)
   c=blend(skin,0xaf4238,flush*(.225+.052*f))
   c=blend(c,0x70332d,.145*bell((x-eye)/.022,(z+.006)/.014))
   c=blend(c,0xae6644,.135*bell((x-.021)/.037,(z-.022)/.017))
   c=blend(c,0xc25544,.16*bell(x/.029,(z+.068)/.012))
   c=blend(c,0x594848,(1-f)*(.051+.116*old)*clamp((.83+sin(z*11528+x*2156)*.27)*max(0,1-sq(x/.07)))*clamp((-z-.056)*39))
   c=blend(c,0x67402b,.13*old*clamp(1.42*sin(seed*14+x*780)*sin(z*1178-x*1462))*bell((x-.057)/.017,(z+.023)/.019))
   glow-=.245*bell((x-eye)/.024,(z-.002)/.012)+.29*bell(x/.017,(z+tip+.009)/.006)
   glow-=.21*bell((x-.017)/.004,(z+tip+.005)/.007)
   glow-=.18*bell((x-(.017-(z+.044)*.51))/.004,(z+.055)/.015)*old
   glow-=.08*bell((x-.055)/.015,(z-.031)/.021)*old
   glow-=(.072+old*.18)*bell((x-eye)/.019,(z+.011)/.006)
   glow-=(.06+.04*old)*bell((x-.025)/.018,(z+.08)/.012)
   glow-=(1-f)*.053*bell(x/.057,(z+.09)/.034)
   c=blend(c,0x734438,.075*old*bell((x-.027)/.019,(z+.013)/.007))
   c=blend(c,0xa25b37,.03*bell(x/.043,(z-.033)/.018))
   glow+=.029*sin(x*9130+z*1553)*sin(z*3605)+.012*sin(x*832+z*912)
   glow-=.13*bell((x-.010)/.007,(z-.006)/.016)+.09*bell((x-.012)/.025,(z+.081)/.008)
   glow-=.14*bell((x-.044)/.028,(z+.099)/.014)
   glow-=.18*old*bell(x/.047,(z-.033)/.012)*sq(cos(499*z+31*x+.12*sin(486*x)))
   glow-=.11*(1-exp(-sq((z+.009)/.09)))*bell(x/.087,(z-.063)/.012)
   glow-=.22*clamp((x-.057)/.017)*bell(0,(z-.015)/.095)
   glow-=.18*bell(x/.07,(z+.112)/.01)
   glow=max(.2,glow)
  }
  return [q,c,glow]
 },true,false,true)
 const rose=blend(skin,0x873d31,.60),crease=blend(skin,0x672621,.67),brow=blend(0x31211b,base,.43)
 const lips=blend(skin,f?0xbc4843:0x993d35,f?.79:.61)
 for(let k of [-1,1]){
  const a=k*width
  b.oval(blend(skin,0xb04529,.185),a*.073,-.004,-.015,.0125,.016,.031,lo?6:12)
  if(!lo){
   b.oval(rose,a*.083,-.009,-.014,.003,.010,.019,10)
   const rim=[]
   for(let i=0;i<14;i++){
    const q=mix(.6,5.3,i/13)
    rim.push([a*(.082+.001*sin(q)),-.004+.012*cos(q),-.015+.026*sin(q)])
   }
   b.line(skin,rim,.0033,6)
   b.line(skin,[[a*.083,-.006,-.024],[a*.084,-.002,-.012],[a*.084,-.007,.000]],.0028)
   b.oval(skin,a*.082,-.018,-.020,.004,.005,.006,8)
   if(hi&&old>.56){
    for(let r=0;r<3;r++){
     const fade=blend(skin,crease,.18+.23*old)
     b.line(fade,[on(a*.045,-.001-r*.001,.0004),on(a*.050,.002-r*.004,.00035),on(a*.056,.006-r*.007,.0001)],[.00009,.00017,.00005],4)
    }
    b.line(blend(skin,crease,.15+old*.24),[on(a*.015,-.041,.0005),on(a*.021,-.049,.0005),on(a*.029,-.062,.0005),on(a*.030,-.071,.0002)],[.00007,.00017,.00016,.00006],4)
   }
  }
  const scale=(f?1.023:.982)*(1-old*.105)*(1-.145*smile)*(1+.06*cos(seed*.89)),slant=.00046+.0011*sin(seed)
  function lid(u,v,h=.0008){
   let x=k*(eye+u*.0147), arch=pow(max(0,1-u*u),.815)
   let z=slant*u+(.00471*v+.00037-.00022*u)*scale*arch+.00039*k*cos(seed)
   return on(x,z,h+.00354*arch*(1-.34*v*v))
  }
  // Almond of visible sclera, irides clipped to the palpebral opening.
  const m=hi?20:lo?5:10
  b.use('glass')
  b.grid(m,lo?2:6,(u,v)=>[lid(2*u-1,2*v-1),lo?0x684635:blend(0xcbb0a4,0xe7e0d6,sin(PI*u)),.70+.24*sin(PI*u)-.21*v*v],false,k<0)
  const pupil=(o.gaze||0)*.299*k-.028
  const strip=(c,rad,h,iris=false)=>{
   b.grid(lo?5:hi?19:11,lo?1:hi?7:5,(u,v)=>{
    let a=2*u-1,x=pupil+rad*a,q=sqrt(max(0,1-a*a))
    let t=clamp(.54+.5*rad*.0147/.00486/scale*q*(2*v-1))*2-1
    const falloff=clamp((sq(a)+sq(t*.00484/(rad*.0147))-.63)*3.2)
    return [lid(x,t,h),iris&&!lo?blend(c,0x1e1613,falloff):c,.95-.38*t+.075*sin(63*a)]
   },false,k<0)
  }
  strip(0x603d2d,lo?.60:.389,.00116,true)
  if(!lo){
   strip(0x1e1616,.201,.00143)
   const pt=lid(pupil-.106*k,.341,.00186)
   b.oval(0xfff6e2,...pt,.00135,.00061,.00116,7,4)
   if(hi){
    b.oval(0xe7e2d5,...lid(pupil-.034*k,.471,.00189),.00049,.00031,.00045,5,3)
    b.oval(0xb4a78e,...lid(pupil+.142*k,-.48,.00159),.00041,.00025,.00033,5,3)
   }
  }
  b.use('skin')
  const trace=(v,h,adjust)=>Array.from({length:m+1},(_,i)=>{
   const t=2*i/m-1,p=lid(t,v,h)
   p[2]+=adjust*(1-t*t)
   return p
  })
  b.line(tint(brow,.68),trace(1,.00122,.00014),lo?.0014:.00056,4)
  if(!lo){
   // Three nested crescent patches let the upper eyelid catch a light without a tubular outline.
   for(let sign of [-1,1]){
    b.grid(m,hi?5:3,(u,v)=>{
     const t=2*u-1,p=lid(t,sign,.00104),k0=pow(clamp(1-t*t),.64)
     let z=p[2]+sign*v*k0*(sign===1?.0070:.0055)
     let outer=Y(p[0],z)-.00007
     const q=[p[0],mix(p[1],outer,v)-.00061*sin(v*PI)*k0,z]
     return [q,blend(sign===1?crease:rose,skin,.57+.26*v),.69+.25*sin(PI*v)+.1*v]
    },false,sign*k<0)
   }
   b.line(tint(rose,.82),trace(-1,.00108,-.000036),.00037,4)
   b.line(blend(crease,skin,.445),trace(1,.00024,.00326),.00024,4)
   if(hi){
    const edge=Array.from({length:11},(_,j)=>{
      const a=1.62*PI-j/10*.84*PI
      return on(k*(.011-.0053*cos(a)),-tip-.003+.0065*sin(a),.00064)
    })
    b.line(tint(skin,.62),edge,edge.map((p,j)=>.00004+.00016*sin(j*.314)),4)
    if(old>.21)for(let row=0;row<(old>.62?2:1);row++){
     const fold=Array.from({length:13},(_,i)=>{
      let u=(i-6)/6
      return on(k*(eye+.017*u),-.008+.0008*u+.003*u*u-.0038*row,.00034)
     })
     const l=fold.map((p,j)=>.00004+.00013*sin(j*PI/12))
     b.line(tint(skin,row?.94-.16*old:.75),fold,l,4)
    }
   }
   const nostril=on(k*.008,-tip-.006,.00016)
   b.oval(0x5f3024,...nostril,.00321,.00154,.00121,8,5)
  }
  const arc=[]
  for(let i=0;i<=m;i++){
   const t=i/m
   arc.push(on(k*(.011+.044*t),.0154+.0048*sin(t*2.77)-.0014*t+(.0021*sin(seed*1.75)+(o.browTilt||0))*t+.00125*k*sin(seed*5),.001))
  }
  // Give brows a soft, asymmetric taper instead of a round painted outline.
  b.grid(m,4,(t,v)=>{
   let u=(v-.5)*2,j=Math.round(t*m),[x,y,z]=arc[j]
   z+=u*(.00272-.00045*f)*pow(1-t,.55)*(.54+.46*clamp(t*6))
   return [on(x,z,.00072),blend(brow,skin,.016+.37*u*u+.097*t*t),1]
  },false,k<0)
  if(hi)for(let i=0;i<m;i++){
   const p=arc[i]
   b.line(tint(brow,1.13),[[p[0],p[1]-.0004,p[2]-.0013],[p[0]+.0036*k,p[1]-.00093,p[2]+.0011]],[.00039,.00008],3)
  }
 }
 const lipWidth=.0227+.0014*sin(seed*2.72)+.004*smile
 const seam=u=>-.065+(.00785*smile-.00072)*u*u-.00038*cos(u*8.3)+.00078*u*sin(seed*5)
 // Keep the lip edges and the inner mouth attached at both corners. Use
 // separate weights for the upper lip, lower lip and the teeth in between.
 const begin=b.cur.pos.length/3,weights=[]
 const N=hi?32:lo?8:16
 b.grid(N,lo?3:9,(u,v)=>{
   let x=2*u-1,w=1-x*x,z=seam(x)+(.00088+.0049*open)*w*(v*2-1)
   weights.push((v-.72)*w)
   const color=v>.63&&v<.99&&abs(x)<.76&&o.voice?0xb99785:0x49231e
   return [on(x*lipWidth,z,.00106+.00044*w),color,.8]
 })
 for(const k of [-1,1]){
  b.grid(N,lo?2:5,(u,v)=>{
   let x=2*u-1,w=1-x*x
   const bow=k>0?.0043+.00155*cos(8*x-2.3)*cos(6*x):.0056
   const z=seam(x)+k*w*(.00067+.00456*open+v*bow)
   weights.push((k>0?.28:-.72)*w*(1-.54*v*v))
   return [on(x*lipWidth,z,.00028+w*(.00166*(1-v)+.00175*sin(PI*v))),blend(lips,skin,.035+.88*v*v),k>0?.78+.17*v:1.035-.13*v]
  },false,k<0)
 }
 s.mouthRig={begin,weights}
 hair(b,o,s,style,base,section,width)
 if(o.glasses){
  b.use('leather')
  const round=o.glasses==='round',wire=o.frame??(round?0x725f46:0x211c1a),r=round?.00092:.00285
  const px=(x,z)=>[x,-.1115+1.65*x*x+z*.06-.005*bell(x/.014,z/.011),z]
  for(let k of [-1,1]){
   let lens=[]
   for(let i=0;i<=28;i++){
    let t=turn*i/28
    lens.push(px(k*(eye+.024*pwr(cos(t),round?.94:.62)),-.002+.020*pwr(sin(t),round?.96:.70)))
   }
   b.line(wire,lens,r,lo?3:6)
   b.line(wire,[px(k*(eye+.023),.008),[k*.070,-.093,.009],[k*.077,-.017,.011],[k*.075,.007,.01],[k*.069,.025,-.013]],r*.93)
   if(hi)b.oval(0xbba375,...px(k*(eye+.023),.008),.00136,.002,.0015,7)
  }
  b.line(wire,[px(-.009,.004),px(0,.007),px(.009,.004)],r*.92)
 }
}
function hair(b,o,s,style,c,section,width){
 const {f,d,seed}=s,hi=d===2,lo=!d,cap=o.cap,bald=style==='bald',short=style==='short'||cap,recede=style==='recede'
 const curl=['bob','wave','bun'].includes(style),bob=style==='bob'||style==='wave'
 b.use('silk')
 function hairpt(a,v,h=0){
  const u=abs(sin(a)),q=cos(a),front=clamp((q-.21)*2.16),ear=bell((q-.14)/.165,0)
  let bottom=mix(-.039+.036*ear,.058+.0022*sin(a*8+1)+.0025*cos(a*4)+.019*(recede||bald),front)
  bottom+=.014*bell((q-.31)/.152,0)
  if(!cap)bottom+=clamp(q*4)*(.0032*sin(2*a+.09*seed)*sin(a*3.7)+.00086*cos(18*a+seed))
  if(style==='bun')bottom+=.012*front-.005*ear+.012*min(0,q)
  if(short&&!cap)bottom+=.0036*front+.003*sin(3*a+seed)*front
  if(!lo)bottom+=.00071*sin(48*a+seed*2)+.00065*sin(105*a+seed)+.00145*front*sin(7*a+.25*seed)
  if(!short&&!curl)bottom+=.009*front+.008*bell((a-.46)/.217,0)
  bottom+=.038*bell((q-.02)/.246,0)
  if(q<-.15)bottom+=.013*q
  if(bald)bottom+=.016*clamp((q-.26)*3)
  bottom=min(.109,bottom)
  let z=mix(bottom,.11099,sin(v*1.565)),w=(short||bald?.004:curl?.013:.0105)*(1+.112*cos(a*25+v*4))
  if(!short)w+=.0036*front*sin(v*PI)*sin(a*9+1.48*v)
  let part=exp(-sq((a-.46-v*.53)/.075))
  w*=.27+.73*min(1,4*v)
  const p=section(a,z,false)
  let peak=front*(.25+.75*exp(-sq((a+.14)/.81)))+clamp(v-.6)*1.31
  let dist=(w+h)*(1-v*v)*(1-.32*part)*(.18+.82*clamp(v*9))+(lo?.0028:.00037)*(1-v)
  p[0]+=dist*sin(a)-.013*sin(v*PI)*(short||bald?0:1)*peak
  p[1]-=dist*cos(a)
  p[2]+=(v*.89+.34*sin(v*PI)*peak)*(w+h)*(1-.24*part)+.0025*sin(v*PI)*sin(a*3+v*1.85)
  p[2]-=.002*part*sin(v*PI)
  if(!short&&!cap){
   p[0]+=.002*sin(v*PI)*front
   p[2]+=.0033*front*bell((a+.2)/.76,(v-.305)/.23)
  }
  p[2]=mix(p[2],.111+(short||bald?.004:curl?.015:.009),pow(v,6));if(v===1)p[2]=.111+(short||bald?.004:curl?.015:.009)
  if(bald)p[2]=mix(bottom,min(.078-.019*clamp(-q),.108),v)
  if(bald&&bottom>.065)p[2]=bottom
  if(v>.9){
   const a=clamp((1-v)*10)
   p[0]*=a;p[1]*=a
  }
  return p
 }
 if(!bald){
  const rings=hi?119:lo?24:49
  b.grid(rings,1,(u,v)=>{
    const p=hairpt((u-.5)*turn,0)
    return [[p[0]*(v?1:.89),p[1]*(v?1:.89),p[2]+(v?0:.004)],c,.78]
  },true)
  b.grid(rings,hi?22:lo?9:13,(u,t)=>{
    const v=t*(.66+.34*t),a=(u-.5)*turn,p=hairpt(a,v),fine=sin(a*76+v*11+sin(6*a+seed))
    const strand=.16*sin(a*28+v*8)+.17*fine+.07*sin(a*15-v*15)
    const part=!short&&a>0?.146*bell((a-.46-v*.53)/.049,(v-.21)/.26):0
    let root=lo?0:(.074+.035*fine+.03*sin(seed+a*32))*(1-clamp(v*19))
    return [p,blend(tint(c,1.11),s.skin,root+part),.83+.44*v+strand]
  },true,false,true)
 }else{
  function tuft(u,v,g=0){
   const a=mix(1.184+.19*v,turn-1.184-.19*v,u),z=mix(-.054+.035*bell((cos(a)-.50)/.19,0)+.068*bell((cos(a)-.12)/.219,0),.038+.036*clamp(sin(PI*u))**.62+.002*cos(24*u+seed),v)
   let [x,y]=section(a,z,false)
   let radius=.0015+.004*sin(PI*v)+g+(lo?.0027:.0005)
   return [x+radius*sin(a),y-radius*cos(a),z]
  }
  b.grid(hi?60:lo?19:24,hi?10:7,(u,v)=>[tuft(u,v),c,.67+.39*v+.08*sin(u*60+v*4)])
  if(hi)for(let i=0;i<72;i++){
   const points=[],r=[]
   for(let j=0;j<9;j++){
    const u=i/72+j*.0025*cos(i),v=j/8
    points.push(tuft(u,v,.00061))
    r.push(.0001+.00069*sin(PI*v))
   }
   b.line(tint(c,1+.57*sin(i*1.37)),points,r,3)
  }
 }
 if(!lo&&!bald&&!cap){
  // Gradually arc locks away from the parting. The thinnest hairs end below the main hairline.
  let amount=hi?152:54
  for(let i=0;i<amount;i++){
   const a=turn*(i/amount-.5),pts=[],r=[],side=a>.46?1:-1,n=hi?10:6
   const brightness=.5+.5*sin(7.543*i)
   for(let j=0;j<=n;j++){
    const t=j/n,v=t*(.68+.128*sin(i*2.652)),q=sin(PI*t)
    const u=a+(.22+.129*sin(i*1.158))*t*side+.067*cos(a*6+3*t)+.144*t*t
    let p=hairpt(u,v,.00056*q+.00028)
    if(j===0){ p[2]-=.003*(.5+.5*cos(16.5*i));p[0]*=.999;p[1]*=.999 }
    pts.push(p);r.push(.00012+(.00062+.00029*sin(2*i))*q)
   }
   b.line(blend(tint(c,.76+.56*brightness),0x907d67,.024*brightness),pts,r,3)
  }
  if(hi)for(let i=0;i<86;i++){
   let a=-1.38+i*.0323,v=.027+.017*sin(15.72*i)
   const p=hairpt(a,0,.00046),q=hairpt(a+.017*cos(i),v,.00061),r=hairpt(a+.024*sin(4*i),v+.043,.00090)
   p[2]-=.00087+.0032*(.5+.5*sin(i*9+seed))
   b.line(blend(c,s.skin,.014+.031*sq(cos(53*i))),[p,q,r],[.00007,.00047,.00021],3)
  }
 }
 if(bob){
  b.grid(hi?46:18,hi?20:8,(u,v)=>{
    let t=mix(.89,turn-.89,u),a=.087+.008*sin(v*PI)+.006*cos(t*16+9*v)+.005*sin(v*11)
    const z=mix(-.147+.007*sin(t*10),.060,v)
    return [[a*sin(t),.001-a*1.09*cos(t),z],c,.88+.18*sin(t*24+v*11)+.1*v]
  })
 }
 if(style==='bun'){
  b.oval(c,.001,.107,-.007,.054,.046,.054,26,18)
  if(hi)for(let i=0;i<41;i++){
   const a=i*turn/41
   const pts=[],rs=[]
   for(let j=0;j<16;j++){
    const v=j/15,t=PI*(.05+.79*v),phi=a+v*1.31
    const rad=(.055+.003*sin(3*a+v*3))*sin(t)
    pts.push([.001+rad*cos(phi),.107+.047*cos(t),-.007+rad*sin(phi)])
    rs.push(.00039+.0028*sin(PI*v))
   }
   b.line(tint(c,1.1+.51*sin(14*i)),pts,rs,5)
  }
 }
 // Loose wisps soften the hairline near the ear. Their roots remain on the scalp.
 if(hi&&!bald&&!cap)for(const k of [-1,1]){
  for(let i=0;i<(short?14:21);i++){
   const t=k*(.28+1.02*i/21),p=hairpt(t,.112),q=hairpt(t+.056*k,.043),v=hairpt(t+.102*k,0)
   const drop=(short?.002:.004)+.0037*sq(sin(i*1.352+seed))
   const tails=[p,q,v,[v[0]*1.011,v[1]*1.023,v[2]-drop],[v[0]*1.02,v[1]*1.029,v[2]-drop*1.29]]
   b.line(tint(c,1.26+.46*cos(i*4)),tails,[.0005,.00055,.00041,.00023,.000076],4)
  }
 }
 if(style==='braid')for(let k of [-1,1]){
  for(let h=0;h<2;h++){
   let parts=[]
   for(let i=0;i<17;i++){
    let v=i/16
    parts.push([[k*(.064+v*.033)+.008*Math.cos(i*1.8+PI*h),.039-v*.030+.008*sin(i*1.8+PI*h),-.018-.238*v],.017-.009*v])
   }
   b.sweep(c,parts,lo?4:7)
  }
  b.oval(0x8b3530,k*.095,.012,-.236,.018,.018,.009,7)
 }
 if(cap){
  const capColor=typeof cap==='number'?cap:0x252a30
  b.use('cloth')
  b.loft(capColor,[[.028,0,-.004,.081,.104,.7],[.058,0,-.005,.083,.108],[.062,0,-.008,.089,.114,.7],[.083,0,-.009,.093,.113],[.098,0,-.008,.091,.107],[.114,0,-.006,.072,.086],[.118,0,-.006,.030,.044]],hi?32:14,.89)
  if(!lo){
   b.loft(tint(capColor,.86),[[.032,0,-.005,.082,.105,.73],[.038,0,-.005,.083,.106],[.049,0,-.005,.084,.108],[.052,0,-.005,.083,.108,.81]],hi?34:21,.89)
   for(const k of [-1,1])b.oval(tint(capColor,1.6),k*.075,-.056,.043,.005,.005,.005,8)
  }
  b.loft(tint(capColor,.79),[[.024,0,-.089,.076,.062,.61],[.030,0,-.09,.076,.061],[.034,0,-.087,.070,.054]],hi?26:14,.83)
 }
}
// Interpolate missing rings so folds use a consistent physical wavelength across tall and short garments.
function subdivide(rows,step){
 let samples=[rows[0]]
 for(let j=1;j<rows.length;j++){
  let a=rows[j-1],b=rows[j],n=Math.ceil(abs(b[0]-a[0])/step)
  for(let i=1;i<n;i++)samples.push(Array.from({length:max(a.length,b.length)},(_,k)=>mix(a[k]??1,b[k]??1,i/n)))
  samples.push(b)
 }
 return samples
}
function jacket(b,o,s){
 const {f,skin,d,w,shirt,coat,trousers:suitP}=s,hi=d===2,lo=d===0,style=o.style??'mao',suit=style==='suit'||style==='coat',blouse=style==='shirt'||style==='blouse'||style==='dress',dress=style==='dress'||style==='gown'
 const body=[[.803,0,-.008,.203*w,.151,.76],[.819,0,-.008,.201*w,.152,1.02],[.904,0,-.004,.195*w,.148],[1.013,0,0,.175*w,.134],[1.101,0,-.004,(f?.151:.159)*w,.112,.90],[1.145,0,-.003,.163*w,.115],[1.24,0,-.003,.178*w,.121],[1.295,0,-.008,.18*w,.132],[1.355,0,.002,.205*w,.117],[1.390,0,.002,.198*w,.102],[1.416,0,0,.164*w,.084],[1.445,0,0,.065*w,.065]]
 function front(x,z){
  let j=1;while(j<body.length-1&&z>body[j][0])j++
  const a=body[j-1],e=body[j],t=clamp((z-a[0])/(e[0]-a[0]))
  const i=k=>mix(a[k],e[k],t)
  return i(2)-i(4)*pow(clamp(1-pow(abs(x/i(3)),2.55)),1/2.55)
 }
 b.use('skin')
 b.loft(tint(skin,.95),[[1.38,0,.01,.066*w,.071,.72],[1.435,0,.006,.057,.06,.85],[1.471,0,-.002,.052,.058,.96],[1.49,0,-.007,.051,.057,.88],[1.55,0,-.018,.053,.053,.64]])
 b.use('cloth')
 if(s.sit){
  body[0]=[.932,0,.001,.172*w,.126,.85]
  body[1]=[.964,0,.001,.177*w,.132,.92]
  body[2]=[.984,0,.001,.173*w,.135]
 }
 const base=blouse?body.slice(3):body
 if(blouse)base[0]=[.954,0,0,.169*w,.125]
 const layers=subdivide(base,hi?.010:lo?1:.022)
 b.loft(coat,layers,hi?46:lo?12:24,.78,(p,t,j,l)=>{
  const z=p[2],x=p[0],phase=s.seed*.62
  const wave=(z-1.083)*81+3.48*sin(t*2.4+.76*z)+sin(phase+4.8*t)
  const flank=clamp(1.2-cos(t)*.94)
  const waist=bell(0,(z-1.104)/.079),hem=bell(0,(z-.85)/.122)
  let a=.00189*cos(t*13+z*12)*sin(z*16)+.0014*sin(t*7-z*9)
  if(!lo){
   const pinch=bell((z-1.286+.18*abs(x))/.087,(abs(x)-.175*w)/.051)
   a+=(.0029+.002*s.sit)*waist*(.87*sin(wave)+.43*sin(wave*1.47))*(.38+.62*flank)
   a+=.0037*flank*hem*sin(14*t+2*sin(z*7+phase))
   a+=.0036*pinch*sin(101*z+sin(t*4)*5)
   a+=.0029*flank*bell(0,(z-1.38)/.084)*sin(t*16+z*27)*cos(z*19+phase)
   a+=.0018*max(0,-cos(t))*sin(t*18+sin(z*19))
   // Diagonal pulls from the under-arm and a small bunch above the belt.
   a+=.0037*sin(105*z+31*abs(x)+phase)*bell((z-1.155+.2*x)/.097,(abs(x)-.135)/.061)
   a+=.0031*sin(9*t+3*z+phase)*bell((z-.979)/.053,0)
   p[2]+=.0049*hem*sin(t*5+phase)
  }
  p[0]+=a*sin(t);p[1]-=a*cos(t)
  const shade=.16*bell((z-1.410)/.043,x/.16)+.18*bell((abs(x)-.184)/.04,(z-1.305)/.11)
  return [p,coat,l*(1+a*23-shade+.015*sin(j*18+t*170))]
 })
 if(dress&&!s.sit&&o.style!=='gown'){
  b.loft(coat,[[.322,0,-.007,.240*w,.19],[.337,0,-.008,.24*w,.19,.82],[.641,0,.002,.214*w,.174],[.906,0,.006,.186*w,.144],[1.086,0,-.008,.163*w,.114]],hi?40:14,.89,(p,t,i,l)=>{
   let a=.009*cos(t*14+.11*i)
   p[1]-=a*cos(t);p[0]+=a*sin(t);return [p,coat,l*(1+a*24)]
  })
 }
 function panel(c,x1,x2,z1,x3,x4,z2,h=0){
  b.grid(lo?2:5,lo?2:max(2,Math.ceil(abs(z2-z1)/.017)),(u,v)=>{
   const x=mix(mix(x1,x2,u),mix(x3,x4,u),v)*w,z=mix(z1,z2,v)
   return [[x,front(x,z)-.005-h,z],c,.94+.08*u]
  },false,x1>x2)
 }
 function patch(c,pts,h){
  for(let j=2;j<pts.length;j++){
   const A=pts[0],B=pts[j-1],C=pts[j]
   b.grid(lo?1:3,lo?2:7,(u,v)=>{
    const x=mix(A[0],mix(B[0],C[0],u),v)*w,z=mix(A[1],mix(B[1],C[1],u),v)
    return [[x,front(x,z)-h,z],c,.84+.13*v]
   },false,(B[0]-A[0])*(C[1]-A[1])>(B[1]-A[1])*(C[0]-A[0]))
  }
 }
 const dark=tint(coat,.54),light=tint(coat,1.245)
 const seam=(color,pts,e=.013,r=.00165)=>{
  const line=[]
  for(let i=1;i<pts.length;i++){
   let A=pts[i-1],B=pts[i]
   const n=hi?9:4
   for(let j=i===1?0:1;j<=n;j++){
    const x=mix(A[0],B[0],j/n)*w,z=mix(A[1],B[1],j/n)
    line.push([x,front(x,z)-e,z])
   }
  }
  b.line(color,line,r,hi?5:3)
 }
 const button=(x,z,y=0)=>{
  b.use('leather')
  const a=x*w,h=front(a,z)-.011-y
  b.oval(o.buttons??(blouse?0xe6dbbd:tint(coat,1.63)),a,h,z,.008,.004,.008,hi?10:6,hi?6:4)
  if(hi)for(let k of [-1,1])b.oval(0x312d26,a+k*.002,h-.0034,z,.001,.001,.001,5,3)
  b.use('cloth')
 }

 b.loft(blouse?coat:suit?shirt:coat,[[1.411,0,-.002,.078*w,.08,.68],[1.425,0,0,.077*w,.08],[1.459,0,-.01,.063*w,.07],[1.464,0,-.01,.061*w,.068,.85]],hi?26:12,.85)
 if(!suit){
  panel(dark,-.012,.012,blouse?.985:s.sit?.954:.814,-.012,.012,1.415,.001)
  panel(coat,-.010,.01,blouse?.985:s.sit?.954:.814,-.010,.01,1.415,.002)
 }else{
  panel(shirt,-.002,.002,1.17,-.055,.055,1.442,.0045)
  if(o.tie!==false){
   const c=o.tie||0x573738
   b.use('silk')
   panel(c,-.005,.005,1.141,-.019,.019,1.229,.009);panel(c,-.019,.019,1.229,-.015,.015,1.387,.009)
   panel(tint(c,1.12),-.01,.01,1.379,-.022,.022,1.419,.01)
   b.use('cloth')
  }
 }
 for(let k of [-1,1]){
  let C=suit?shirt:light
  patch(C,[[.012*k,1.411],[.060*k,1.45],[.074*k,1.414],[.042*k,1.363]],.019)
  if(!lo)seam(suit?tint(shirt,.6):dark,[[.012*k,1.411],[.042*k,1.363],[.074*k,1.414]],.019,.00091)
  if(suit){
   patch(light,[[.005*k,1.13],[.123*k,1.326],[.097*k,1.34],[.132*k,1.36],[.066*k,1.427]],.018)
   patch(tint(coat,1.32),[[.072*k,1.345],[.127*k,1.364],[.086*k,1.415]],.021)
   if(!lo){
    seam(dark,[[.011*k,1.148],[.124*k,1.326],[.093*k,1.338],[.135*k,1.36],[.066*k,1.427]],.0205,.0018)
    seam(tint(coat,1.42),[[.009*k,1.148],[.122*k,1.326],[.092*k,1.338]],.020,.00084)
   }
   if(k>0&&!lo)panel(light,.075,.16,1.260,.075,.16,1.270,.009)
  }
  if(!lo&&!suit&&(!blouse||k>0)&&!dress){
   panel(tint(coat,.93),.056*k,.146*k,1.174,.052*k,.149*k,1.281,.0015)
   panel(light,.055*k,.147*k,1.253,.052*k,.149*k,1.287,.007)
   patch(light,[[.055*k,1.256],[.10*k,1.238],[.147*k,1.256]],.012)
   button(.101*k,1.255,.006)
   if(hi){
    seam(tint(coat,.63),[[.054*k,1.253],[.057*k,1.177],[.146*k,1.177],[.148*k,1.253]],.0071,.00127)
    seam(dark,[[.055*k,1.253],[.10*k,1.236],[.147*k,1.253]],.0109,.0015)
   }
  }
  if(!lo&&!dress&&!blouse){
   panel(dark,.069*k,.158*k,1.005,.069*k,.158*k,1.04,.003)
   panel(light,.069*k,.157*k,1.011,.069*k,.157*k,1.042,.006)
  }
 }
 if(!lo){
  seam(tint(coat,.57),[[-.010,s.sit?.963:blouse?.983:.816],[-.010,suit?1.143:1.410]],.0094,.00124)
 }
 if(!lo)for(let z of suit?[1.103,1.006]:blouse?[1.33,1.239,1.144,1.06]:[1.392,1.28,1.167,1.055,.943])if(!s.sit||z>.96)button(0,z)
 if(blouse&&!dress){
  b.use('leather')
  b.loft(o.belt||0x483329,[[.942,0,0,.18*w,.138],[.945,0,0,.182*w,.141],[.971,0,0,.182*w,.141],[.975,0,0,.18*w,.138]],28,.78)
  b.use('brass');b.oval(0x967d52,0,-.143,.958,.027,.008,.016,8,4,.46)
 }
}

function trousers(b,o,s,k){
 const {d,sit,walk,f,w,pants,sh,zs}=s,lo=!d,hi=d===2
 const x=.091*k*w,ank=[x*(sit?1.3:1.21),sit?-.387/zs:walk?k*.21:sin(s.seed*5+k)*.029,.095/zs]
 const knee=[x*1.18,sit?-.412/zs:walk?k*.111-.056:-.032,sit?.511/zs:.5]
 const hip=[x,0,sit?.539/zs:.902]
 const rad=w*(f?.93:1)*(sit?.94:o.style==='shirt'?1:.93)
 b.use('cloth')
 if(k===1&&o.style!=='dress'&&o.style!=='gown'){
  const z=sit?.535/zs:.902
  b.loft(pants,[[z-.075,0,.003,.052*w,.075],[z-.027,0,.001,.113*w,.091],[z+.013,0,.001,.150*w,.110],[z+.060,0,0,.159*w,.116]],lo?9:15,.78)
 }
 const seat=V(...hip),pivot=V(...knee),foot=V(...ank)
 const upper=t=>seat.clone().lerp(pivot,t),lower=t=>pivot.clone().lerp(foot,t)
 if(lo){
  b.sweep(pants,[[upper(0).toArray(),.091*rad,.114*rad],[upper(1.1).toArray(),.069*rad,.069*rad]],6)
  b.sweep(pants,[[lower(-.09).toArray(),.068*rad,.071*rad],[lower(1).toArray(),.067*rad,.074*rad]],6)
 }else{
  const rows=[]
  const pre=upper(.78),post=lower(.22)
  // Wrap around a rounded kneecap. Extra depth at a seated knee preserves the cloth silhouette.
  const mid=pivot.clone().add(V(0,sit?-.041:0,sit?.035:0))
  for(let [t,a,h,l] of subdivide([
   [sit?-.18:-.13,.082,.10,.86],[0,.092,.106],[.21,.089,.111,.91],
   [.56,.082,.097],[.78,.076,.085,.98],[.92,.075,.083,.98],
   [1.09,.073,.082],[1.22,.071,.078],[1.38,.071,.078],[1.69,.067,.076],
   [1.838,.071,.079],[1.884,.067,.076,.95],[1.942,.069,.077],
   [2.013,.071,.079],[2.033,.071,.078,.89],[2.046,.068,.076,.79]
  ],hi?.037:.084)){
   const v=clamp((t-.78)/.44)
   const p=t<.78?upper(t):t>1.22?lower(t-1):pre.clone().lerp(mid,v).lerp(mid.clone().lerp(post,v),v)
   rows.push([p.toArray(),a*rad,h*rad,l,t])
  }
  b.sweep(pants,rows,hi?20:12,[1,0,0],.87,(q,g,i)=>{
   const t=rows[i][4],phase=s.seed*.9+k*.75
   const knee=bell((t-1.015)/.165,0),ankle=bell((t-1.879)/.106,0)
   const crease=sin(t*48+3.83*sin(q+.62)+1.38*cos(q*3)+phase)
   const pinch=.015*sin(9*q+1.8*cos(6*t))+.034*bell(cos(q)/.184,0)
   const r=.050*knee*crease+.063*ankle*sin(58*t+4*cos(q-1)+phase)+.0102*cos(t*19+4*q)+pinch
   return [1+r,1+1.29*r-.053*knee]
  })
 }
 b.use('leather')
 let [ax,ay]=ank
 for(let [c,p]of [[0x1d1918,[[0,-.061,.057,.133],[.021,-.061,.057,.133]]],[o.shoes||0x312722,[[.021,-.061,.056,.133],[.051,-.057,.056,.131],[.062,-.048,.054,.116],[.083,-.024,.049,.085],[.114,-.001,.045,.059]]]]){
  b.loft(c,p.map(([h,y,r,l])=>[h/zs,ax-k*y*.1,ay+y,r,l]),hi?20:lo?7:11,.74)
 }
 if(hi)for(let i=0;i<4;i++){
  const y=ay-.062-.009*i,h=(.104-.006*i)/zs
  b.line(0x241914,[[ax-.022,y,h-.006],[ax+.006,y,h],[ax+.029,y+.001,h-.005]],.0017)
 }
}
function arm(b,o,s,k){
 const {f,d,skin,coat,w,sh,zs,walk,sit,body}=s,lo=!d,hi=d===2,id=k===-1?'R':'L'
 const A=V(...body([k*.177*w,.002,1.352]))
 const goal=o[id],P=goal?V(goal[0]/zs,goal[1]/zs,goal[2]/zs):sit?V(k*.136*w,-.332,.625/zs):V(k*.225*w,walk?k*.221-.066:-.071,.816)
 const grip=o[id+'grip']??(sit?'open':'rest'),hold=grip==='hold'
 let ax=P.clone().sub(A),len=ax.length()
 ax.normalize()
 let bend=!goal&&!sit?V(.15*k,.64,-.5):V(.27*k,.115,-1)
 bend.addScaledVector(ax,-ax.dot(bend))
 if(bend.length()<.1)bend.set(.22*k,.64,-.15).addScaledVector(ax,-ax.dot(bend))
 bend.normalize()
 const E=A.clone().lerp(P,.514).addScaledVector(bend,sqrt(max(.001,(goal||sit?.304:.285)**2-sq(len*.5))))
 const forward=P.clone().sub(E).normalize(),forelen=P.distanceTo(E),W=P.clone().addScaledVector(forward,-min(.075,forelen*.36))
 b.use('cloth')
 let axis=V(1,0,0);if(abs(ax.x)>.85)axis=V(0,1,0)
 const size=(f?.89:1)*w
 const limb=(c,B,C,ls,m=1)=>b.sweep(c,ls.map(([t,r,l])=>[B.clone().lerp(C,t).toArray(),r*size*m,r*size*1.03*m,l]),hi?16:lo?6:10,axis.toArray())
 const short=o.sleeves==='short'
 if(lo){
  limb(coat,A,E,[[-.16,.045],[.04,.072],[short?.59:1.13,.053]])
  if(short){b.use('skin');limb(skin,A,E,[[.3,.052],[1.12,.042]])}
  limb(short?skin:coat,E,W,[[-.13,.055],[1,.042]])
 }else{
  // A single continuous sleeve follows the upper arm through a quadratic bend at the elbow.
  const shoulder=body([k*.165*w,.002,1.355]),rise=V(...shoulder)
  const armAxis=E.clone().sub(A).normalize(),jaw=forward.dot(armAxis)
  const dt=min(.41,.098/E.distanceTo(A)),du=min(.46,.096/W.distanceTo(E))
  const pre=A.clone().lerp(E,1-dt),post=E.clone().lerp(W,du)
  const bendPt=t=>pre.clone().lerp(E,t).lerp(E.clone().lerp(post,t),t)
  const bendW=clamp((1-jaw)*.83)
  let sleeve=[],folds=[]
  const row=(p,a,r,l=1,puff=0,col=1)=>{
   sleeve.push([p.toArray(),a*size,r*size,l])
   folds.push([puff,col])
  }
  const wrapped=(c,n,axis)=>{
   b.sweep(c,sleeve,n,axis,.955,(q,t,j)=>{
    const [puff,col]=folds[j],u=s.seed*.74+k*.65
    const crease=1.81*j+3.7*cos(q+.483)+.93*cos(q*3+.26*j)+u
    const roll=sin(crease)+.35*cos(crease*1.36-.61*q)
    const bias=.017*sin(7*q+2*sin(5*t+u))+.021*sin(4*q+3*t+u)
    const warp=puff*roll+bias*col
    return [1+warp,1+1.28*warp-.21*max(0,-roll)*puff*5+.017*sin(j*32+q*72)]
   })
  }
  const across=axis.toArray()
  row(rise.clone().add(V(.001*k*w,0,.053)),.021,.036,.94)
  row(rise.clone().add(V(.004*k*w,0,.042)),.046,.057,.97)
  row(rise.clone().add(V(.007*k*w,0,.029)),.059,.068,.98)
  row(rise.clone().add(V(.010*k*w,0,.016)),.067,.074,.99)
  row(A,.072,.078,1,.002)
  const at=(a)=>A.clone().lerp(E,a),next=t=>E.clone().lerp(W,t)
  row(at(.077),.073,.076,.99,.003)
  let count=hi?12:6
  const end=short?.555:1-dt
  for(let i=1;i<=count;i++){
   let v=i/count,q=mix(.077,end,v)
   let r=.072-.0118*v+.0012*sin(15*v)
   row(at(q),r,r+.0033,.99,.012+.033*v*v)
  }
  if(short){
   row(at(.562),.064,.066,.73)
   row(at(.568),.064,.067,.96)
   row(at(.609),.065,.067,1)
   row(at(.616),.064,.066,.78)
   wrapped(coat,hi?20:13,across)
   sleeve=[];folds=[]
   b.use('skin')
   row(at(.46),.049,.052,.63,0,.12)
   row(at(.596),.049,.049,.69,0,.15)
   row(at(.671),.047,.046,.94,0,.22)
   row(at(1-dt),.0465,.045,.985,0,.25)
  }
  let m=hi?10:6
  for(let i=1;i<=m;i++){
   const t=i/m,a=sin(t*PI),r=(short?.043:.059)+.0032*a+.002*a*bendW
   row(bendPt(t),r,r+.002,1-.096*a,short?0:.048*(1+.36*bendW),short?.33:1)
  }
  for(let j=1;j<=count;j++){
   let t=j/count,q=mix(du,.96,t)
   let r=mix(short?.045:.058,short?.028:.043,t)+.0022*sin(PI*t)
   row(next(q),r,r*(short?.972:1.062),.98,short?0:.022+.026*sq(cos(PI*t)),short?.37:1)
  }
  if(short){
   row(W,.026,.024,1,0,.15)
   wrapped(skin,hi?18:11,across)
  }else{
   row(next(.967),.044,.046,.78)
   row(next(.976),.045,.047,.98)
   row(next(.995),.045,.046,.94)
   row(next(1),.042,.044,.76)
   wrapped(coat,hi?19:12,across)
   limb(o.style==='suit'?s.shirt:tint(coat,1.16),E,W,[[.959,.038,.69],[1.011,.039,1],[1.031,.038,.96]])
   if(hi){
    const exterior=V(k,0,0).addScaledVector(forward,-k*forward.x).normalize()
    const count=o.style==='suit'?3:1
    b.use('leather')
    for(let j=0;j<count;j++){
     const p=next(.886-.066*j).addScaledVector(exterior,.0455*size)
     b.oval(tint(coat,1.49),...p.toArray(),.0052,.0058,.0056,8,4)
    }
   }
  }
 }
 b.use('skin')
 const dir=o[id+'dir']
 let F=dir&&!hold?V(...dir).normalize():sit&&!goal?V(0,-1,-.12).normalize():forward.clone()
 const U=hold?V(...(dir||[0,0,1])):max(abs(F.z),abs(F.x))<.84&&grip==='open'?V(k,0,0):V(0,-.91,.33)
 if(hold){
  U.normalize()
  // On the horizontal luggage rail, point the fingers over the grip before
  // wrapping them down, keeping the wrist on the same side as the elbow.
  if(o.rail)F.set(U.y,-U.x,-.235).normalize()
  if(abs(U.dot(F))>.98)F.set(0,-1,.1)
  F.addScaledVector(U,-U.dot(F)).normalize()
 }else{
  if(abs(U.clone().normalize().dot(F))>.92)U.set(1,0,0)
  U.addScaledVector(F,-U.dot(F)).normalize()
 }
 let N=U.clone().cross(F).multiplyScalar(k).normalize()
 // Axis U points to the index finger; N points to the inside of the palm.
 if(!hold&&grip==='open'&&N.z>0)N.negate()
 if(!hold&&grip==='rest'&&N.x*k>0)N.negate()
 if(hold)N.copy(U).cross(F).multiplyScalar(-k)
 let M=hold?P.clone().addScaledVector(N,o.rail?-.024:-.021):P
 if(hold)M.addScaledVector(F,-.026)
 const pos=(a,h,z)=>M.clone().addScaledVector(F,a).addScaledVector(U,h).addScaledVector(N,z).toArray()
 b.sweep(skin,[[E.clone().lerp(W,.97).toArray(),.023,.02],[W.toArray(),.026,.023],[W.clone().lerp(V(...pos(-.038,0,0)),.51).toArray(),.029,.022],[pos(-.038,0,0),.031,.021],[pos(-.019,.002,0),.036,.022],[pos(.005,.002,0),.038,.021],[pos(.019,0,0),.039,.018],[pos(.036,0,0),.038,.015],[pos(.044,.002,.001),.031,.013]],hi?14:lo?5:9,U.toArray())
 if(lo){b.line(skin,[pos(.032,0,0),pos(.101,0,.012)],[.030,.014],5);return}
 for(let i=0;i<4;i++){
  const h=.0255-.0171*i,l=[.073,.078,.071,.057][i]*(f?.955:1),r=(.0089-i*.00037)*(f?.949:1)
  let t=grip==='point'&&i===0?0:hold||grip==='point'?1:grip==='open'?.154+.062*i:.421+.097*i+.021*sin(s.seed*3+k)
  const finger=[[pos(.028,h,0),r*1.12],[pos(.052,h,0),r],[pos(.043+l*(.47-.32*t),h*(1.1-.10*t),.033*t),r],[pos(.043+l*(.81-.79*t),h*1.09,.043*t),r*.89],[pos(.043+l*(1-1.29*t),h*1.11,.01*t),r*.75]]
  if(t>.9)finger[4]=[pos(.013,h,.031),r*.7]
  if(o.rail){
   finger[1]=[pos(.05,h,.005),r]
   finger[2]=[pos(.055,h,.024),r]
   finger[3]=[pos(.046,h,.041),r*.92]
   finger[4]=[pos(.025,h,.046),r*.73]
  }
  if(t<.8){
   const spread=grip==='open'?1.29:1.012
   let a=.039,z=.0002
   for(const j of [1,2,3,4]){
    const da=t*[0,.11,.59,1.22,1.81][j],u=l*[0,.13,.33,.31,.23][j]
    a+=cos(da)*u;z+=sin(da)*u
    finger[j][0]=pos(a,h*mix(1,spread,j/4)+.00067*sin(i*4.56+k)*j,z)
    finger[j][2]=finger[j][1]*.94
    finger[j][3]=j===2?.90:j===3?.935:1
   }
   if(hi){
    const ca=cos(t*1.81),sa=sin(t*1.81),y=h*spread+.00268*sin(i*4.56+k)
    const pad=(x,u,p)=>pos(a+x*ca+p*sa,y+u,z+x*sa-p*ca)
    finger.push([pad(.0035,0,0),.0049],[pad(.0055,0,0),.0014])
    const nail=blend(skin,0xfbd1b6,.30)
    b.grid(5,4,(q,v)=>{
      const u=q*2-1,p=.00545-.00124*u*u+.00124*sin(v*PI)
      return [pad(-.0095+.011*v,.0048*u*(.75+.25*sin(v*PI)),p),nail,.88+.19*v]
    },false,k<0)
    for(let j of [3,2,1]){
     const a=finger[j-1],c=finger[j],p=a[0].map((x,i)=>mix(x,c[0][i],.615))
     finger.splice(j,0,[p,(a[1]+c[1])*.469,undefined,.98])
    }
   }
  }
  b.sweep(skin,finger,hi?7:5,U.toArray())
 }
 b.sweep(skin,[[pos(-.034,.020,.004),.020],[pos(-.017,.029,.011),.018],[pos(-.001,.037,.015),.015],[pos(.012,.045,.020),.012],[pos(.026,hold?.038:.048,hold?.029:.024),.011],[pos(.041,hold?.027:.047,hold?.036:.027),.0097],[pos(.047,hold?.021:.046,hold?.040:.030),.007],[pos(.050,hold?.018:.046,hold?.042:.031),.002]],hi?10:6)
}
/**
 * L/R are palm centres in metres. grip 'hold' takes the direction of the prop,
 * 'point' and 'open' take a pointing direction. yaw/pitch/lean are radians.
 */
export function figure(o={}){
 const group=new T.Group()
 group.userData.figure=true;group.name=o.name||'校史人物'
 const seed=o.seed??1,age=o.age??30,f=Number(o.sex==='f'),old=clamp((age-30)/46),zs=(o.height??(f?1.62:1.7))/1.7
 const w=(o.build??1)*(f?.92:1),d=o.detail??1,hi=d===2,sit=o.pose==='sit',walk=o.pose==='walk',sh=sit?.45/zs-.869:0
 const skin=o.skin??blend(f?0xd89e81:0xbf8261,f?0xedb390:0xe0a17d,.52+.47*sin(seed*1.168))
 const b=new Cutter(hi?19:d?12:8),lean=o.lean??0
 const body=([x,y,z])=>{
  const a=lean*clamp((z-.91)/.175)
  return [x,y*cos(a)-(z-.94)*sin(a),.94+(z-.94)*cos(a)+y*sin(a)+sh]
 }
 const s={f,seed,skin,old,d,w,sh,zs,sit,walk,body,shirt:o.shirt??0xf6f0e5,coat:o.coat??0x414853,pants:o.pants??o.coat??0x313840}
 for(let k of [-1,1])trousers(b,o,s,k)
 b.map=body;jacket(b,o,s)
 b.map=p=>p
 const checkpoint=()=>Object.fromEntries(Object.entries(b.meshes).map(([k,v])=>[k,v.pos.length/3])),rig=[checkpoint()]
 for(let k of [-1,1]){arm(b,o,s,k);rig.push(checkpoint())}
 group.userData.rig=rig
 group.userData.motion={...o}
 const yaw=o.yaw??0,pitch=(o.pitch??0)-lean*.56
 const base=body([0,-.009,1.525])
 b.map=([x,y,z])=>{
  const a=y*cos(pitch)+(z+.055)*sin(pitch),h=(z+.055)*cos(pitch)-y*sin(pitch)
  return [base[0]+x*cos(yaw)-a*sin(yaw),base[1]+x*sin(yaw)+a*cos(yaw),base[2]+h]
 }
 portrait(b,o,s)
 group.userData.mouthRig=s.mouthRig
 b.bake(group)
 group.scale.setScalar(zs)
 return group
}
