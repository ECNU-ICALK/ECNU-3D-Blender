// Four generic period props for the first-person campus film. These are
// illustrative reconstructions, with no manufacturer's marks or scans.
import * as T from 'three'
import {grip} from './grip.js'
import {PI,TAU,step,V,add,mesh,mat,group,box,cylinder,torus,tube,plane,canvas,
        wood,rng} from './kit.js'

const ink=mat('#14181a',.27,.43),black=mat('#101113',.04,.71)
const silver=mat('#c1c3bd',.83,.29),pewter=mat('#80827e',.81,.36)
const brass=mat('#c18d48',.79,.32),red=mat('#872c21',.13,.36)
const white=mat('#e1d9c4',.11,.58)
const dark=mat('#25272a',.45,.38)
const disc=(p,m,x,y,z,r,d,segments=48)=>cylinder(p,m,x,y,z,r,d,'z',segments)
const rim=(p,m,x,y,z,r,d)=>torus(p,m,x,y,z,r,d,'z')

function label(p,s,x,y,z,w,h,tint='#e9deb8',font='500'){
  const map=canvas(Math.max(128,Math.floor(105*w/h)),112,(g,W,H)=>{
    g.font=font+' 89px "SF Mono","PingFang SC",monospace'
    g.fillStyle=tint;g.textAlign='center';g.textBaseline='middle'
    g.fillText(s,W/2,H*.512,W-5)
  })
  return plane(p,mat('#ffffff',.02,.58,{map,transparent:true,depthWrite:false}),x,y,z,w,h)
}

function grain(base,density=1,leather=false){
  const r=rng(7951)
  const map=canvas(512,256,(g,w,h)=>{
    g.fillStyle='#eeeeee';g.fillRect(0,0,w,h)
    for(let i=0;i<(leather?9100:16500);i++){
      const x=r()*w,y=r()*h
      if(leather){
        g.fillStyle=r()<.65?'#2b2929b2':'#ffffffb2'
        g.beginPath()
        g.ellipse(x,y,1.29+r()*1.58,1.27+r()*.61,PI*r(),0,TAU)
        g.fill()
      }else{
        g.fillStyle=r()<.51?'#251f1b4c':'#ffffff88'
        g.fillRect(x,y,.65+r()*1.25,.89)
      }
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(density,density)
  return mat(base,.04,leather?.59:.76,{map,bumpMap:map,bumpScale:leather?.015:.007})
}

function fastener(p,x,y,z,r=.046,metal=brass){
  disc(p,metal,x,y,z,r,.024,24)
  box(p,ink,x,y,z+.0127,1.59*r,.16*r,.003).rotation.z=1.8*Math.sin(x*8+y*9)
}
function knurl(p,m,x,y,z,r,h,axis='z',n=28){
  const base=group(p,x,y,z)
  if(axis==='y')base.rotation.x=-PI/2
  disc(base,m,0,0,0,r-.004,h,Math.max(32,n))
  for(let k=0;k<n;k++){
    const a=TAU*k/n
    box(base,m,r*Math.cos(a),r*Math.sin(a),0,.012,r*1.87/n,h*.83).rotation.z=a
  }
  return base
}

function hands(p,width,thickness,y,scale,year,z=thickness/2){
  return [-1,1].map(side=>{
    const hand=grip({side:side===1?'right':'left',scale,year,thickness,cord:side===1})
    return add(p,hand,side*width/2,y,z)
  })
}

// The person across the table holds the far face. The fingertips turn
// towards the viewer. Leave a clear band above the operator's thumb.
function helper(p,side,width,t,y,year,scale,color){
  const o=grip({side:side<0?'right':'left',scale,year,thickness:t,cord:false,sleeve:color})
  o.rotation.y=PI
  add(p,o,side*width/2,y,-t/2)
  return amount=>{
    o.position.x=side*(width/2+amount*5.87)
    o.position.y=y+.36*amount+.18*Math.sin(amount*PI)
    o.position.z=-t/2-.84*step(.18,.94,amount)
    o.rotation.z=side*.24*step(.16,1,amount)
    o.visible=amount<.988
  }
}

function glass(p,x,y,z,r){
  // A faint reflected window on the curved protective lens.
  const map=canvas(512,512,(g,w,h)=>{
    const q=g.createLinearGradient(0,0,w*.34,h)
    q.addColorStop(0,'#c0ddff77');q.addColorStop(.49,'#b6ddff1a')
    q.addColorStop(.503,'#ffffff01');q.addColorStop(1,'#f5e3b019')
    g.fillStyle=q;g.fillRect(0,0,w,h)
    g.rotate(-.32);g.fillStyle='#fff9e21f'
    g.fillRect(-98,44,174,222);g.fillRect(85,44,57,222)
  })
  const g=mesh(p,new T.CircleGeometry(r,96),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z)
  g.renderOrder=3
}
function galvanometer(p,i){
  const t=.58,w=3.74,h=2.67
  const shell=wood('#683a22')
  const panel=grain('#342f28',1.2)
  box(p,shell,0,0,0,w,h,t,.078)
  box(p,brass,0,0,.283,w-.108,h-.108,.024,.013)
  box(p,panel,0,0,.304,w-.148,h-.15,.043,.026)
  const center=.154
  // Concentric brass lip, aged insulating collar and printed zero-centred scale.
  disc(p,ink,0,center,.359,1.093,.135,96)
  disc(p,brass,0,center,.432,1.04,.042,96)
  rim(p,brass,0,center,.457,1.033,.029)
  rim(p,dark,0,center,.466,.976,.031)
  rim(p,brass,0,center,.47,.948,.012)
  const map=canvas(1024,1024,(g,W,H)=>{
    const r=rng(952)
    const q=g.createRadialGradient(472,466,51,512,512,510)
    q.addColorStop(0,'#efe5bf');q.addColorStop(.886,'#e4d5aa');q.addColorStop(1,'#9b845d')
    g.fillStyle=q;g.fillRect(0,0,W,H)
    for(let j=0;j<26000;j++){
      g.fillStyle=r()<.51?'#27210b1c':'#fff9e937'
      g.fillRect(r()*W,r()*H,1+r()*1.24,1.5)
    }
    g.fillStyle=g.strokeStyle='#26251f'
    g.translate(512,699)
    for(const k of [446,455,526]){
      g.lineWidth=k===455?4:2;g.beginPath();g.arc(0,0,k,-PI*.5-.898,-PI*.5+.898);g.stroke()
    }
    for(let j=-30;j<=30;j++){
      g.save();g.rotate(.0295*j)
      const long=j%5===0
      let size=long?66:34
      g.fillRect(long?-2.45:-1.26,-523,long?4.9:2.52,size)
      if(long){
        g.font='bold 43px "Times New Roman",serif'
        g.textAlign='center'
        g.fillText(String(Math.abs(j)),0,-546)
      }
      g.restore()
    }
    g.textAlign='center';g.font='68px "Times New Roman",serif'
    g.fillText('−',-372,-215);g.fillText('+',372,-215)
    g.font='italic 86px "Times New Roman",serif';g.fillText('G',112,-228)
    g.font='500 38px "Songti SC","STSong",serif';g.fillText('检  流  计',0,186)
    g.fillRect(-102,129,204,1.6)
  })
  mesh(p,new T.CircleGeometry(.943,108),mat('#fff',0,.84,{map}),0,center,.456)
  const pivot=group(p,0,center-.344,.478)
  box(pivot,ink,0,.343,0,.012,.973,.009,.003)
  box(pivot,red,0,.895,0,.013,.163,.01,.003)
  disc(p,dark,0,center-.344,.499,.141,.038)
  disc(p,brass,0,center-.344,.531,.091,.041)
  fastener(p,0,center-.344,.561,.052,pewter)
  glass(p,0,center,.586,.942)
  for(const f of [-1,1]){
    for(const y of [-1.115,1.115])fastener(p,1.651*f,y,.336,.064)
    for(let y of [.838,-.405])fastener(p,f*.733,y,.465,.032,pewter)
    // Signed binding posts with brass contact collars.
    const x=f*.99,y=-.923
    disc(p,black,x,y,.361,.203,.067)
    disc(p,brass,x,y,.427,.146,.089)
    knurl(p,f<0?ink:red,x,y,.55,.153,.159)
    disc(p,brass,x,y,.632,.076,.016)
    disc(p,ink,x,y,.644,.042,.009)
    label(p,f<0?'−':'+',x-f*.257,y,.343,.143,.146)
    box(p,brass,1.56*f,1.29,.045,.287,.112,.482,.025)
    box(p,pewter,1.56*f,1.333,.047,.156,.044,.283,.019)
  }
  // Carrying handle, folded flat against the top of the case.
  for(const x of [-.84,.84])box(p,brass,x,1.363,0,.262,.113,.296,.032)
  tube(p,grain('#35221a',1,true),[[-.84,1.39,0],[-.723,1.549,0],[-.51,1.596,0],
    [.51,1.596,0],[.723,1.549,0],[.84,1.39,0]],.074,34)
  const pair=hands(p,w,.618,-.787,.996,1952,.329)
  const release=helper(p,-1,w,.618,.61,1952,.812,'#625744')
  const take=helper(p,1,w,.618,.61,1952,.812,'#344445')
  return {tick(u){
    // Same time parameter and the same hand positions on both sides of
    // the cut. No full-scale deflection on the disconnected instrument.
    const s=i===12?u*6:6+u*3.875
    pivot.rotation.z=.029*Math.sin(s*7.78)*Math.exp(-1.8*Math.abs(s-4.18))+
      .017*Math.sin(s*10)*Math.exp(-1.56*Math.abs(s-7.2))
    release(step(4.11,5.82,s))
    take(1-step(6.12,7.31,s))
    const go=step(8.04,9.67,s)
    pair.forEach((o,j)=>{
      o.position.x=(2*j-1)*(w/2+1.34*step(0,.48,go))
      o.position.y=-.787-3.85*go
      o.position.z=.329+.84*step(.38,.9,go)
    })
  }}
}

function strap(p,x,y,z,f,modern){
  const m=grain(modern?'#1e1e20':'#492b1b',1.55,true)
  const lug=group(p,x,y,z)
  box(lug,pewter,0,0,0,.157,.13,.148,.035)
  rim(lug,silver,.06*f,-.043,.051,.093,.017)
  tube(lug,m,[[.07*f,-.105,.062],[.21*f,-.32,-.061],[.422*f,-.81,-.464],
      [.481*f,-1.94,-.692],[.33*f,-3.33,-.64],[.18*f,-4.69,-.41]],.043)
}

function eyepiece(p,x,y,z,w,h,old=false){
  const glass=mat('#11222c',.53,.138,{envMapIntensity:1.39})
  box(p,old?silver:black,x,y,z,w,h,.198,.069)
  box(p,old?dark:ink,x,y,z+.096,w*.818,h*.761,.079,.036)
  box(p,glass,x,y,z+.139,w*.658,h*.552,.018,.009)
  box(p,mat('#698684',.71,.18),x-w*.133,y+h*.152,z+.15,w*.313,h*.034,.004)
}
function filmCamera(p){
  const w=3.59,t=.737
  const metal=mat('#c9c9ba',.71,.333)
  const hide=grain('#352e28',1.42,true)
  box(p,metal,0,0,0,w,2.051,t,.138)
  box(p,ink,0,-.092,0,w+.014,1.538,t+.022,.128)
  box(p,hide,0,-.088,.02,w-.012,1.446,t+.004,.107)
  box(p,pewter,0,-.085,.391,2.526,1.429,.042,.025)
  box(p,hide,0,-.084,.416,2.437,1.373,.042,.022)
  for(let j=0;j<4;j++){
    cylinder(p,j%2?pewter:ink,-1.19,-.619+j*.337,.444,.044,.241)
  }
  // Red inspection window and a roll-film frame counter.
  const ruby=mat('#74150c',.35,.23,{emissive:'#64170c',emissiveIntensity:.46})
  disc(p,ink,.29,.012,.45,.244,.061)
  rim(p,silver,.29,.012,.494,.204,.023)
  disc(p,ruby,.29,.012,.497,.177,.03)
  label(p,'8',.29,.011,.516,.173,.234,'#e2aa78')
  rim(p,dark,.29,.012,.526,.176,.014)
  box(p,dark,.29,-.281,.469,.279,.083,.071,.017)
  for(let j=0;j<6;j++)box(p,pewter,.194+j*.039,-.281,.509,.014,.056,.01)
  // A folding rangefinder with a chrome top cover and mechanical wind.
  box(p,metal,-.414,1.017,0,1.446,.282,.684,.053)
  eyepiece(p,-.823,.958,.434,.596,.373,true)
  for(let j=0;j<7;j++)box(p,dark,-.416+.048*j,1.015,.359,.019,.048,.019)
  for(let f of [-1,1]){
    const x=f*1.398
    cylinder(p,pewter,x,1.003,0,.257,.058)
    knurl(p,metal,x,1.11,0,.238,.147,'y',49)
    cylinder(p,silver,x,1.204,0,.184,.042)
    cylinder(p,pewter,x,1.229,0,.056,.013)
    for(let y of [-.91,.858])fastener(p,x,y,.38,.043,pewter)
    strap(p,1.796*f,.467,-.12,f,false)
  }
  cylinder(p,pewter,.781,1.047,0,.143,.148)
  cylinder(p,silver,.781,1.161,0,.12,.098)
  box(p,pewter,.857,.837,.381,.626,.168,.043,.029)
  label(p,'1 2 0',.856,.839,.407,.49,.105,'#2c2521')
  // Top rail and lens visible at steep angles.
  box(p,metal,.258,1.084,-.025,.487,.142,.456,.014)
  box(p,dark,.258,1.162,-.025,.35,.02,.416,.006)
  for(let f of [-1,1])box(p,pewter,.258+f*.206,1.18,-.025,.061,.074,.462,.012)
  for(let j=0;j<6;j++)disc(p,j%2?dark:pewter,0,-.095,-.418-.122*j,.604-j*.03,.137)
  hands(p,w,.785,-.633,1.057,1955,.401)
  return {tick(){}}
}

async function digitalCamera(p,photo){
  const shell=grain('#29292a',1.8),hide=grain('#272625',1.32,true)
  const w=3.761,t=.788
  box(p,shell,0,-.093,0,w,2.041,t,.159)
  box(p,black,0,-.094,.347,w-.107,1.953,.147,.071)
  box(p,hide,1.612,-.105,-.188,.623,1.973,1.26,.139)
  box(p,hide,-1.699,-.18,.062,.39,1.707,.668,.136)
  box(p,ink,-.262,.815,-.043,1.346,.861,.946,.142)
  box(p,black,-.261,1.239,-.071,.716,.072,.61,.027)
  for(let f of [-1,1]){
    box(p,pewter,-.261+f*.242,1.285,-.053,.078,.061,.502,.011)
    strap(p,1.865*f,.628,-.192,f,true)
  }
  eyepiece(p,-.254,1.016,.539,1.02,.617)
  knurl(p,dark,.387,1.013,.463,.11,.117,'z')
  fastener(p,.389,1.01,.524,.046,ink)
  knurl(p,dark,-1.302,1.008,0,.311,.18,'y',54)
  cylinder(p,black,-1.302,1.11,0,.24,.035)
  knurl(p,dark,1.249,.968,.044,.305,.174,'y',46)
  cylinder(p,black,1.249,1.069,.044,.219,.032)
  cylinder(p,silver,1.548,.883,-.428,.184,.212)
  cylinder(p,ink,1.548,1.005,-.428,.143,.057)
  box(p,dark,1.308,.705,.411,.561,.303,.197,.091)
  for(let j=0;j<11;j++)box(p,black,1.105+.041*j,.708,.512,.016,.133,.012)
  for(let j=0;j<7;j++)disc(p,j%2?dark:black,-.211,-.094,-.522-.207*j,.754,.216)
  // A rear LCD showing the same 3D shot, without any imported photographs.
  const x=-.15,y=-.194
  box(p,dark,x,y,.439,2.389,1.678,.107,.046)
  box(p,ink,x,y,.496,2.311,1.586,.041,.021)
  const frames=await Promise.all([0,27,55,82,109,136,164,191].map(n=>photo('approach',n)))
  const map=canvas(852,559,()=>{})
  map.generateMipmaps=false;map.minFilter=T.LinearFilter
  const panel=plane(p,new T.MeshBasicMaterial({map,toneMapped:false}),x,y,.521,2.188,1.42)
  panel.receiveShadow=false
  for(let j=0;j<2;j++){
    const bx=-1.566+j*.489
    disc(p,dark,bx,.731,.462,.164,.083)
    label(p,j?'INFO':'MENU',bx,.728,.507,.246,.11)
  }
  // A small directional pad with a textured thumb wheel.
  knurl(p,ink,1.394,.305,.465,.243,.093,'z',34)
  disc(p,black,1.394,.305,.531,.176,.049)
  label(p,'SET',1.394,.303,.56,.199,.112)
  for(let j=0;j<3;j++){
    const bx=-1.622,by=.325-j*.344
    disc(p,dark,bx,by,.427,.103,.041)
    label(p,['+','−','▶'][j],bx,by,.451,.123,.119)
  }
  const green=mat('#69bb6e',0,.26,{emissive:'#5cb343'})
  disc(p,green,1.146,.511,.458,.033,.073,24)
  hands(p,w,.834,-.748,1.015,2026,.437)
  return {tick(u){
    const a=step(.44,.526,u)
    const canvas=map.image,g=canvas.getContext('2d')
    const j=Math.min(6,Math.floor(u*7)),b=u*7-j
    const {width:W,height:H}=canvas
    for(let k=0;k<2;k++){
      const src=frames[j+k],w=src.width,h=src.height
      const f=Math.max(W/w,H/h)*1.16
      g.globalAlpha=k?b:1
      g.drawImage(src,(W-f*w)*.5,(H-f*h)*.5,w*f,h*f)
    }
    g.globalAlpha=1
    g.fillStyle='#02191e22';g.fillRect(0,0,W,H)
    g.fillStyle='#000000ba';g.fillRect(0,H-63,W,63)
    g.fillStyle='#f1f4ef';g.font='600 37px "SF Mono", monospace'
    g.fillText('1/250   F5.6    ISO 200',43,H-18)
    g.fillStyle='#eef7ef';g.fillRect(W-111,H-42,53,22);g.fillRect(W-53,H-35,6,9)
    g.strokeStyle='#c3dbbf';g.lineWidth=3;g.strokeRect(W-117,H-47,63,32)
    const d=81-23*a
    g.strokeStyle=a>.5?'#55ff98':'#eae9de';g.lineWidth=4
    for(const s of [-1,1])for(const t of [-1,1]){
      const px=W/2+d*s,py=H*.425+d*t
      g.beginPath();g.moveTo(px-19*s,py);g.lineTo(px,py);g.lineTo(px,py-19*t);g.stroke()
    }
    green.emissiveIntensity=.1+1.44*a
    map.needsUpdate=true
  }}
}

// A through-hole interface demonstration. Alternating routes on a single
// copper face, tinned terminals, resistors, metal cans and a card-edge plug.
function interfaceCard(p){
  const w=4.314,h=2.612,t=.078
  const base=grain('#854324',1.32),foil=mat('#b27b36',.52,.41)
  const lead=mat('#b6b2a8',.76,.31),ceramic=mat('#d38a46',.09,.42)
  const amber=mat('#c18e62',.07,.45),teal=mat('#244445',.16,.36)
  const bands=[mat('#50251d'),red,mat('#151718'),brass]
  box(p,base,0,0,0,w,h,t,.018)
  for(let f of [-1,1]){
    box(p,foil,0,1.186*f,.044,w-.34,.014,.008)
    box(p,foil,f*1.99,0,.043,.017,h-.266,.008)
    for(const y of [1.086,-1.086]){
      disc(p,brass,f*1.9,y,.048,.092,.012,24)
      disc(p,dark,f*1.9,y,.057,.052,.012,24)
    }
  }
  const tracks=canvas(1648,972,(g,W,H)=>{
    g.lineCap='round'
    g.strokeStyle='#c98637';g.lineWidth=8
    for(let k=0;k<15;k++){
      const x=102+97*k
      g.beginPath();g.moveTo(x,913);g.lineTo(x,693)
      g.lineTo(x+39,654);g.lineTo(x+39,489)
      g.lineTo(x,450);g.lineTo(x,214)
      g.lineTo(x-31,183);g.lineTo(x-31,67);g.stroke()
      for(const [dx,y] of [[0,693],[39,489],[0,214],[-31,67]]){
        g.fillStyle='#b67c32';g.beginPath();g.arc(x+dx,y,13,0,TAU);g.fill()
        g.fillStyle='#776b4c';g.beginPath();g.arc(x+dx,y,6,0,TAU);g.fill()
      }
    }
    g.fillStyle='#e4c28f';g.font='bold 35px "SF Mono", monospace'
    for(let k=0;k<8;k++)g.fillText(String(k+1).padStart(2,'0'),124+k*196,853)
  })
  plane(p,mat('#fff',.29,.5,{map:tracks,transparent:true,depthWrite:false}),0,0,.04,w-.14,h-.08)
  for(let k=0;k<28;k++){
    const x=(k-13.5)*.128
    box(p,brass,x,-1.158,.048,.077,.256,.015,.005)
    box(p,brass,x,-1.154,-.046,.077,.259,.011)
  }
  function solder(x,y){
    disc(p,lead,x,y,.064,.045,.045,16)
    disc(p,pewter,x,y,-.051,.028,.021,12)
  }
  function resistor(x,y,j){
    tube(p,lead,[[x-.271,y,.059],[x-.25,y,.123],[x-.159,y,.139],
      [x+.159,y,.139],[x+.25,y,.123],[x+.271,y,.059]],.014,10)
    cylinder(p,j%3===1?teal:amber,x,y,.139,.064,.359,'x',18)
    for(let k=0;k<4;k++)cylinder(p,bands[k],x-.103+.064*k,y,.139,.066,.025,'x',18)
    for(const f of [-1,1]){
      cylinder(p,j%3===1?teal:amber,x+.162*f,y,.139,.072,.067,'x',18)
      solder(x+f*.271,y)
    }
  }
  for(let j=0;j<3;j++)for(let k=0;k<3;k++)resistor(-.804+k*.813,.238-.26*j,j+k)
  for(let k=0;k<7;k++){
    const x=-.916+k*.448
    for(let f of [-1,1]){
      solder(x+f*.149,.836)
      cylinder(p,lead,x+f*.097,.837,.145,.016,.167,'z',10)
    }
    disc(p,pewter,x,.837,.178,.172,.036,32)
    disc(p,silver,x,.837,.267,.145,.177,32)
    rim(p,pewter,x,.837,.351,.124,.008)
    box(p,silver,x+.124,.933,.179,.059,.09,.034,.009)
    fastener(p,x,.835,.359,.026,dark)
    label(p,'T'+(k+1),x,.56,.059,.23,.103,'#efcf9c')
  }
  for(let j=0;j<6;j++){
    const x=(j-2.5)*.373,y=-.682
    box(p,j%2?teal:ceramic,x,y,.169,.247,.19,.188,.029)
    for(const f of [-1,1])solder(x+.146*f,y)
  }
  for(let j=0;j<3;j++){
    const f=1,x=(1.38+j*.137)*f
    tube(p,[red,teal,white][j],[[x,.503,.047],[x+.03*f,.46,.146],[x+.09*f,.34,.197],
        [x+.124*f,.055,.194],[x+.124*f,-.097,.071]],.025,19)
    solder(x,.503);solder(x+.124*f,-.097)
  }
  // The left edge is a handling margin with no protruding parts.
  box(p,base,-1.585,.466,.052,.753,.551,.019,.009)
  label(p,'接 口',-1.58,.525,.065,.65,.201,'#f2d5a4')
  label(p,'─  ┼  ─',-1.58,.314,.064,.583,.122,'#e0b87b')
  const pair=hands(p,w,.094,-.819,.95,1972,.055)
  const other=helper(p,-1,w,.096,.542,1972,.809,'#384552')
  return {tick(u){
    other(1-step(.242,.537,u))
    const go=step(.571,.931,u)
    pair.forEach((o,j)=>{
      const q=step(0,.42,go)
      o.position.x=(2*j-1)*(w/2+.98*q)
      o.position.y=-.819-3.79*go
      o.position.z=.055+.72*step(.28,.9,go)
    })
  }}
}

export async function gear(rig,i,photo){
  if(i===12||i===13)return galvanometer(rig,i)
  if(i===14)return filmCamera(rig)
  if(i===20)return interfaceCard(rig)
  if(i===46)return digitalCamera(rig,photo)
  throw new RangeError('No hand prop for shot '+i)
}
