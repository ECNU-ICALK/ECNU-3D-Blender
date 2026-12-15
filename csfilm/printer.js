// Original 1980s-style impact printer. Generic mechanism and sample output.
// Render the type one column at a time, mechanically linked to the carriage.
import * as T from 'three'
import {PI,step,sat,rng,mat,box,group,cylinder,torus,tube,plane,tag,canvas,
  mesh,paperTexture,table,setup,spot,halo,glow} from './kit.js'

const W=7.2, L=5.4, Y=1.91, Z=.38, line=.706
const words=['华东师范大学','计算机科学系','汉字文件管理系统','文件名：离散数学']
const mix=(a,b,t)=>a+(b-a)*t

function sheet(p){
  // The actual feed holes and marginal tears are cut out by alpha testing.
  const map=canvas(2048,1536,(g,w,h)=>{
    const r=rng(801)
    g.fillStyle='#fff9e7';g.fillRect(0,0,w,h)
    for(let i=0;i<12;i+=2){
      g.fillStyle='#51816f22';g.fillRect(95,i*128,w-190,128)
    }
    for(let i=0;i<110000;i++){
      let x=r()*w,y=r()*h
      g.fillStyle=r()<.5?'#69402211':'#fffef577'
      g.fillRect(x,y,.35+r()*3,.43+r()*1.4)
    }
    for(let x of [95,w-95]){
      g.fillStyle='#927c5c5c'
      for(let y=0;y<h;y+=13)g.fillRect(x,y,1.7,7)
    }
    for(let x of [43,w-43]){
      for(let y=57;y<h;y+=112){
        g.beginPath();g.arc(x,y,17,0,2*PI)
        g.fillStyle='#8e7049a8';g.fill()
        g.beginPath();g.arc(x,y+1,15.6,0,2*PI)
        g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.fill()
        g.globalCompositeOperation='source-over'
      }
    }
    for(let x=0;x<w;x+=16){
      g.fillStyle='#694d3036';g.fillRect(x,268,9,2)
    }
  })
  const paper=mat('#ffffff',0,.9,{map,side:T.DoubleSide,alphaTest:.53})
  const leaves=group(p,0,Y,Z)
  leaves.rotation.x=-.247
  // A single continuous sheet extends to the next fold. Its visible top
  // rolls gently away from the lens as it emerges from the guides.
  const geo=new T.PlaneGeometry(W,L,4,100)
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
    const h=pos.getY(i)+L*.5, q=Math.max(0,h-4.14)
    pos.setXYZ(i,pos.getX(i),h-3.53-.096*q*q,-.31*q*q)
  }
  geo.computeVertexNormals()
  const o=mesh(leaves,geo,paper);o.castShadow=true
  // Rasterize just the lettering through a virtual print head. A faint
  // second impression and varied ink density keep the strikes distinct.
  const text=words.map((word,j)=>{
    const dots=28, advance=33, scale=8, w=word.length*advance
    const grid=document.createElement('canvas')
    grid.width=w;grid.height=34
    const c=grid.getContext('2d',{willReadFrequently:true})
    c.fillStyle='black'
    c.font='500 28px "PingFang SC","Heiti SC","Noto Sans CJK SC",sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    ;[...word].forEach((v,k)=>c.fillText(v,advance*(k+.5),18,dots))
    const gray=c.getImageData(0,0,w,34).data
    const dotsMap=canvas(w*scale,34*scale,g=>{
      const r=rng(589+j)
      for(let x=0;x<w;x++)for(let y=0;y<34;y++){
        const a=gray[(y*w+x)*4+3]
        if(a<109)continue
        const xx=(x+.46+.08*r())*scale, yy=(y+.42+.14*r())*scale
        g.beginPath();g.arc(xx,yy,4.59,0,2*PI)
        g.fillStyle='#291b394d';g.fill()
        g.beginPath();g.arc(xx,yy,3.39+r()*.37,0,2*PI)
        g.fillStyle='rgba(13,17,37,'+(.78+.21*r())+')';g.fill()
      }
    })
    const width=w*.0197
    const ink=mat('#fff',0,.94,{map:dotsMap,transparent:true,depthWrite:false})
    const strip=plane(leaves,ink,0,-j*line,.007,width,.6698)
    // One shared plane per line. Stretch the UV and the geometry in unison
    // so the printed pitch stays fixed at every carriage position.
    return {strip,width,write(head,done){
      const frac=done?1:sat(.5+head/width)
      strip.visible=frac>.002
      strip.scale.x=Math.max(.001,frac)
      strip.position.x=.5*width*(frac-1)
      dotsMap.repeat.x=frac
    }}
  })
  return {leaves,text}
}

function mechanism(p){
  const black=mat('#171922',.15,.53), rubber=mat('#232226',0,.76)
  const steel=mat('#aeb4b1',.83,.28), silver=mat('#cdc8bd',.57,.35)
  const copper=mat('#a46736',.63,.37), gray=mat('#454b50',.26,.39)
  const brass=mat('#c59c52',.71,.28), dark=mat('#17181b',.6,.32)
  const ribbon=mat('#201827',0,.8)
  const axle=cylinder(p,steel,0,1.73,-.205,.098,10.93,'x')
  const platen=cylinder(p,rubber,0,1.73,-.205,.569,7.61,'x',72)
  for(const f of [-1,1]){
    for(const [x,r,d,m] of [[3.74,.565,.09,steel],[3.86,.6,.19,gray],[3.97,.52,.07,copper],[4.08,.405,.13,black]]){
      cylinder(p,m,x*f,1.73,-.205,r,d,'x',48)
    }
    for(let i=0;i<27;i++){
      const a=2*PI*i/27
      box(p,gray,3.865*f,1.73+.599*Math.sin(a),-.205+.599*Math.cos(a),.167,.079,.081).rotation.x=-a
    }
    box(p,dark,3.427*f,2.09,.393,.34,.77,.14,.046).rotation.x=-.247
    box(p,gray,3.427*f,2.13,.491,.26,.71,.061,.03).rotation.x=-.247
    for(let k=0;k<3;k++)box(p,steel,3.427*f,2.29+.053*k,.497-.013*k,.145,.016,.032)
    cylinder(p,black,3.424*f,1.953,.58,.088,.076,'z')
    cylinder(p,steel,3.424*f,1.953,.621,.041,.012,'z')
    box(p,black,3.43*f,1.81,1.27,1.11,.45,1.04,.077)
    box(p,gray,3.43*f,2.043,1.27,1.13,.054,1.027,.037)
    for(let j=0;j<7;j++)box(p,black,3.43*f,2.076,1.19+j*.079,.81,.022,.034)
    cylinder(p,dark,3.26*f,2.07,.955,.18,.11)
    cylinder(p,steel,3.26*f,2.13,.955,.088,.022)
    torus(p,brass,3.26*f,2.139,.955,.066,.012,'y')
    cylinder(p,black,3.16*f,1.94,.69,.126,.36)
    box(p,gray,3.92*f,1.59,1.13,.2,.71,1.25,.056)
    for(const z of [.82,1.38]){
      cylinder(p,brass,3.915*f,1.958,z,.067,.046)
      box(p,dark,3.915*f,1.982,z,.087,.007,.012)
    }
  }
  for(const [y,z,r,m] of [[1.409,1.43,.091,steel],[1.535,.91,.064,silver],[1.745,.58,.027,steel],[1.264,1.163,.034,brass]]){
    cylinder(p,m,0,y,z,r,8.12,'x')
  }
  box(p,ribbon,0,1.86,.552,6.45,.195,.017)
  box(p,black,0,1.562,1.49,7.92,.049,.082,.015)
  for(let j=0;j<58;j++)box(p,gray,-3.53+j*.124,1.57,1.539,.047,.034,.012)
  const carriage=group(p,0,0,0)
  box(carriage,dark,0,1.56,1.155,1.16,.36,.94,.054)
  for(const f of [-1,1]){
    cylinder(carriage,brass,.487*f,1.411,1.43,.148,.267,'x')
    box(carriage,copper,.25*f,1.882,1.107,.156,.276,.53,.039)
    box(carriage,silver,.289*f,1.754,.81,.057,.38,.447,.014)
  }
  cylinder(carriage,steel,0,1.858,.725,.149,.39,'z')
  cylinder(carriage,dark,0,1.858,1.19,.315,.62,'z')
  for(let k=0;k<9;k++)cylinder(carriage,k%2?gray:silver,0,1.858,.974+k*.063,.336,.035,'z')
  box(carriage,dark,0,1.814,1.55,.716,.62,.173,.076)
  box(carriage,gray,0,1.824,1.646,.63,.538,.056,.036)
  for(let f of [-1,1]){
    cylinder(carriage,silver,.205*f,1.986,1.676,.041,.016,'z')
    box(carriage,black,.205*f,1.986,1.687,.054,.009,.004)
  }
  for(let j=0;j<7;j++)box(carriage,brass,(j-3)*.062,1.792,1.684,.032,.141,.022,.009)
  box(carriage,rubber,0,1.635,1.733,.51,.12,.174,.034)
  return {carriage,platen,axle}
}

function body(p){
  const cream=mat('#c7c1a9',.06,.48),yellow=mat('#e9dfc4',.03,.46)
  const black=mat('#16191b',.08,.51),dark=mat('#2f3334',.11,.42),bronze=mat('#856041',.4,.41)
  const steel=mat('#bab8ab',.72,.37)
  for(const f of [-1,1])for(const z of [-1.69,1.87])cylinder(p,black,4.16*f,.127,z,.32,.245)
  box(p,black,0,.452,0,10.19,.663,4.93,.165)
  box(p,cream,0,.856,0,10.45,.79,5.045,.139)
  box(p,black,0,1.169,0,10.312,.15,4.965,.043)
  box(p,dark,0,1.257,.29,8.85,.084,3.45)
  box(p,cream,0,1.52,-1.588,10.45,.582,1.867,.088)
  box(p,cream,0,1.578,2.188,10.45,.702,.68,.083)
  box(p,bronze,0,1.879,2.193,8.1,.037,.51,.018)
  box(p,black,0,1.936,2.081,8.14,.042,.308,.016)
  for(let k=0;k<=100;k++){
    box(p,k%10===0?yellow:cream,(k-50)*.078,1.962,2.017,.01,.005,k%5===0?.14:.06)
  }
  for(let k=0;k<=10;k++)tag(p,String(k*10),'#c6c6b5',(k-5)*.78,1.963,2.158,.17,.099,true)
  for(const f of [-1,1]){
    box(p,cream,4.642*f,1.593,0,1.165,.77,5.05,.087)
    box(p,yellow,4.645*f,1.989,.01,1.081,.059,4.758,.029)
    for(let j=0;j<(f===-1?29:13);j++){
      box(p,dark,4.65*f,2.022,-2.076+.136*j,.806,.024,.054,.012)
    }
    for(let j=0;j<16;j++)box(p,dark,f*5.23,.903,-1.981+j*.165,.01,.33,.073)
  }
  // Mechanical paper advance knob and individual flutes.
  const knob=group(p,5.55,1.73,-.205)
  cylinder(knob,black,0,0,0,.43,.451,'x',56)
  cylinder(knob,steel,.23,0,0,.328,.018,'x')
  cylinder(knob,black,.244,0,0,.294,.018,'x')
  for(let j=0;j<34;j++){
    const a=2*PI*j/34
    box(knob,dark,0,.42*Math.cos(a),.42*Math.sin(a),.416,.046,.039).rotation.x=a
  }
  box(knob,cream,.258,.18,0,.008,.142,.026)
  box(p,dark,4.637,2.044,1.09,.946,.075,2.318,.04)
  for(const [j,t] of ['联机','换行','换页'].entries()){
    box(p,black,4.64,2.095,.64+j*.56,.76,.08,.385,.05)
    box(p,j===0?mat('#b66739'):cream,4.64,2.145,.64+j*.56,.691,.117,.314,.04)
    tag(p,t,j===0?'#ffeacf':'#302e29',4.64,2.209,.64+j*.56,.38,.173,true)
  }
  let led
  for(let j=0;j<2;j++){
    const x=4.43+.402*j
    cylinder(p,black,x,2.089,.17,.103,.042)
    const m=glow(j?'#e6a13a':'#68dfa1')
    cylinder(p,m,x,2.119,.17,.068,.055)
    if(j)led=m
    halo(p,x,2.19,.17,j?'#e9a642':'#45fbb0',.54,.35)
  }
  box(p,dark,-3.933,1.587,2.535,2.103,.414,.036,.018)
  tag(p,'针 式 打 印 机','#ece2cc',-3.94,1.591,2.556,1.58,.235)
  for(let j=0;j<26;j++)box(p,black,2.037+.112*j,.873,2.527,.047,.38,.023,.009)
  return {knob,led}
}

function room(s){
  table(s,'#513125')
  const black=mat('#171816'),slate=mat('#183337'),paper=mat('#d2c3a1')
  box(s,slate,0,6,-7,48,19,.15)
  for(let j=0;j<15;j++)box(s,mat('#243b3c'),0,.52*j,-6.77,32,.131,.71,.024).rotation.x=.33
  const pile=group(s,-7.23,.007,-1.9)
  pile.rotation.y=.24
  for(let j=0;j<4;j++){
    const a=group(pile,0,j*.47,0)
    a.rotation.y=.049*Math.sin(j*4)
    box(a,paper,0,.23,0,2.58,.424,3.79,.025)
    const m=mat(['#384548','#592f1c','#827052','#273238'][j])
    for(let y of [.03,.44])box(a,m,0,y,0,2.68,.067,3.83,.017)
    box(a,m,0,.233,1.913,2.675,.42,.09,.044)
  }
  tube(s,black,[[4.2,.52,-2.43],[6.3,.27,-3],[7.8,.088,-2],[8.8,.09,.15],[10.96,.1,.7]],.068)
  const docs=group(s,7.6,.065,1.9)
  docs.rotation.y=-.29
  for(let j=0;j<8;j++)box(docs,paper,0,j*.014,0,2.626,.014,3.617).rotation.y=.023*Math.sin(j*4)
  const pencil=group(docs,.19,.239,.04)
  pencil.rotation.y=.28
  cylinder(pencil,mat('#965330'),0,0,0,.081,3.03,'z',6)
  cylinder(pencil,mat('#cbb274',.7),0,0,-1.34,.086,.14,'z')
  mesh(pencil,new T.ConeGeometry(.081,.291,6),paper,0,0,1.66).rotation.x=PI/2
}

export function create(id,env){
  const close=id==='printout'
  const {scene,camera,eye}=setup(env,27,'#111816',.31)
  room(scene)
  const p=group(scene)
  const {knob,led}=body(p), {carriage,platen}=mechanism(p), {leaves,text}=sheet(p)
  spot(scene,[-4.3,9.4,5.8],[0,1.65,.33],0xffd49d,244,.8,true)
  spot(scene,[5.1,6.6,-5.8],[.25,1,1.1],0x91dffc,365,.98)
  spot(scene,[.5,5.6,7.1],[0,2,.25],0xffedd5,64,.86)
  function update(u,sec){
    const t=close?6.25+u*4.75:u*6.25
    const cy=close?mix(6.25/2.94,4.003,sat(u/.83)):t/2.94
    const row=Math.floor(cy),a=cy-row
    const head=-3.02+6.04*step(.014,.708,a)-6.04*step(.756,.997,a)
    const feed= (row+step(.71,.983,a))*line
    carriage.position.x=head
    carriage.position.y=.004*Math.sin(t*350)
    leaves.position.set(0,Y+feed*Math.cos(.247),Z-feed*Math.sin(.247))
    for(let i=0;i<text.length;i++){
      text[i].write(i>row?-4:head,i<row||(i===row&&a>=.7))
    }
    knob.rotation.x=platen.rotation.x=-feed/.568
    led.color.set(a<.7?'#ffb738':'#794b27')
    const v=u*(1.1-.1*u)
    if(close){
      eye([mix(-2.78,-.67,v),mix(4.79,4.91,v),mix(6.88,6.76,v)],
        [mix(-.13,0,v),mix(2.974,3.558,step(.05,.87,u)),-.016],mix(-.042,.012,v))
    }else{
      eye([mix(6.28,1.98,v),mix(7.68,5.65,v),mix(13.31,8.93,v)],
        [mix(.016,.067,v),mix(1.47,2.323,v),.17],-.016*(1-v))
    }
  }
  return {scene,camera,update}
}
