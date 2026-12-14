// 1972 年数学馆造机组及 1974 年北京展览。场地、人物、指示灯和演示题均为推定。
// 王西靖回忆 https://math.ecnu.edu.cn/wsysx/huanglp3.html
// DJS-130 外观参照清华大学计算机系旧照 https://www.cs.tsinghua.edu.cn/info/1168/4234.htm
// 早期外设 https://www.cs.tsinghua.edu.cn/info/1169/4071.htm
// 电传机参考 https://dangan.hdu.edu.cn/2025/0619/c13300a280393/page.htm
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {figure} from './figure.js'
import {label} from './letter.js'

const black=0x252825,ink=0x1e3535,steel=0x8c9691,cream=0xe1d7bd,white=0xfff6dc,wood=0x895436,edge=0x5c3324,red=0xa5301e,brass=0xc49752,teal=0x30625b
const P=Math.PI,V=(...a)=>new T.Vector3(...a)
const mats=new Map()
function material(c){
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:c===steel||c===brass?.32:.66,metalness:c===steel||c===brass?.55:0,emissive:c===0xffbd61||c===0xaaffcf?c:0,emissiveIntensity:.72}))
 return mats.get(c)
}
function put(g,m,x,y,z,r=0){g.add(m);m.position.set(x,y,z);m.rotation.z=r;return m}
function group(g,n,x=0,y=0,z=0,r=0){let o=new T.Group();o.name=n;if(g)put(g,o,x,y,z,r);return o}
function obj(g,c,d,x,y,z){return put(g,new T.Mesh(d,material(c)),x,y,z)}
function box(g,c,x,y,z,w,d,h,r=0){return obj(g,c,r?new RoundedBoxGeometry(w,d,h,1,r):new T.BoxGeometry(w,d,h),x,y,z)}
function cyl(g,c,x,y,z,r,h,t=r,n=16){const o=obj(g,c,new T.CylinderGeometry(t,r,h,n),x,y,z);o.rotation.x=P/2;return o}
function disk(g,c,x,y,z,r,h=.008,n=12){let m=cyl(g,c,x,y,z,r,h,r,n);m.rotation.x=0;return m}
function rod(g,c,a,b,r=.006,n=8){
 const A=V(...a),B=V(...b),d=B.clone().sub(A),m=cyl(g,c,...A.lerp(B,.5).toArray(),r,d.length(),r,n)
 m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m
}
function cord(g,c,p,r=.005,n=16){return obj(g,c,new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a=>V(...a))),n,r,6,false),0,0,0)}
function text(g,s,x,y,z,w,h,c=white,flat=false){let m=put(g,label(s,w,h,c),x,y,z);if(flat)m.rotation.x=-P/2;return m}
function actor(g,n,x,y,a,o){return put(g,Object.assign(figure(o),{name:n}),x,y,0,a)}
// Batch hardware by finish for WebGL and keep an editable component hierarchy in Blender.
function bake(g){
 const buckets=new Map()
 g.updateWorldMatrix(true,true)
 const inv=g.matrixWorld.clone().invert()
 g.traverse(o=>{
  if(!o.isMesh)return
  const mat=o.material,col=mat.color,k=mat.emissive.getHex()||mat.metalness
  if(!buckets.has(k))buckets.set(k,{geo:[],col:[],n:[],idx:[],mat})
  const b=buckets.get(k),geo=o.geometry,A=geo.attributes.position,N=geo.attributes.normal,off=b.geo.length/3
  const m=inv.clone().multiply(o.matrixWorld),nm=new T.Matrix3().getNormalMatrix(m),v=V()
  for(let i=0;i<A.count;i++){
   v.fromBufferAttribute(A,i).applyMatrix4(m);b.geo.push(v.x,v.y,v.z)
   v.fromBufferAttribute(N,i).applyNormalMatrix(nm);b.n.push(v.x,v.y,v.z)
   b.col.push(col.r,col.g,col.b)
  }
  if(geo.index)for(let i of geo.index.array)b.idx.push(off+i)
  else for(let i=0;i<A.count;i++)b.idx.push(off+i)
 })
 g.clear()
 for(const b of buckets.values()){
  const m=b.mat.clone(),geo=new T.BufferGeometry()
  m.vertexColors=true;m.color.setHex(0xffffff);m.side=T.DoubleSide
  for(const [n,a]of [['position',b.geo],['color',b.col],['normal',b.n]])geo.setAttribute(n,new T.Float32BufferAttribute(a,3))
  geo.setIndex(b.idx);const mesh=new T.Mesh(geo,m);mesh.name=g.name+(m.metalness?' · 金属':m.emissive.getHex()?' · 灯':' · 实体');g.add(mesh)
 }
 return g
}
function desk(root,x,y,w,d,h,modern=false){
 const g=group(root,modern?'钢架展台':'工作台',x,y)
 box(g,modern?cream:wood,0,0,h-.031,w,d,.062,.008)
 for(let i of [-1,1])for(let j of [-1,1]){
  box(g,modern?steel:edge,i*(w/2-.067),j*(d/2-.06),h/2-.033,.06,.055,h-.062)
  box(g,black,i*(w/2-.067),j*(d/2-.06),.037,.062,.057,.06)
 }
 for(let j of [-1,1])box(g,modern?steel:edge,0,j*(d/2-.084),h-.11,w-.16,.043,.096)
 if(!modern)for(let x of [-1,1]){
  box(g,0x8c5030,x*(w/2-.335),-.003,h-.171,.52,d-.11,.21,.007)
  box(g,brass,x*(w/2-.335),-d/2+.039,h-.18,.108,.029,.019,.005)
 }
 return bake(g)
}
function chair(g,x,y,r){
 let b=group(g,'靠背椅',x,y,0,r)
 for(let s of [-1,1])for(let t of [-1,1])rod(b,edge,[s*.205,t*.207,.012],[s*.18,t*.17,.45],.019)
 box(b,wood,0,0,.428,.45,.409,.045,.022)
 for(let s of [-1,1])rod(b,edge,[s*.18,.175,.42],[s*.18,.23,.86],.017)
 box(b,wood,0,.223,.798,.41,.037,.123,.016);bake(b)
}
function tile(g,w,d){
 for(let x=-w;x<w;x++)for(let y=-d;y<d;y++)box(g,[0x827e72,0x87847b,0x847e6d,0x8d877b][(x*x+2*y*y+6*x+11*y+400)%4],x*.5+.25,y*.5+.25,-.021,.497,.497,.04)
 box(g,edge,0,0,-.071,w,d,.07)
}
function lamps(g,x,y,h){
 for(let i of [-1,1])rod(g,black,[x+i*.42,y,h],[x+i*.42,y,h+.6],.005)
 box(g,cream,x,y,h,1.25,.2,.066,.016)
 for(let j of [-1,1])rod(g,0xfff6dc,[x-.59,y+j*.05,h-.052],[x+.59,y+j*.05,h-.052],.02)
}
function room(root){
 let g=group(root,'数学馆 · 高窗与木护墙')
 tile(g,8,8)
 for(let p of [group(g,'墙',0,3.1),group(g,'墙',4,0,0,-P/2)]){
  box(p,0xd4c6a6,0,.055,1.82,8.2,.11,3.64)
  box(p,0x71877b,0,-.012,.6,8.1,.024,1.2)
  box(p,edge,0,-.027,1.202,8.1,.042,.035)
  box(p,edge,0,-.035,.066,8.1,.045,.132)
 }
 const win=group(g,'铁窗',-4,-.45,0,P/2)
 for(let z of [.41,3.38])box(win,0xbbaf93,0,0,z,7.2,.15,z<1?.82:.53)
 for(let s of [-3.5,-1.17,1.17,3.5])box(win,0xc6b794,s,0,2,.14,.18,2.38)
 for(let i=-1;i<=1;i++){
  let a=group(win,'窗',i*2.333)
  for(let j=-2;j<=2;j++)box(a,ink,j*.545,-.038,1.97,.038,.078,2.4)
  for(let j=0;j<6;j++)box(a,ink,0,-.04,.818+j*.46,2.22,.076,.034)
  box(a,cream,0,-.08,.81,2.3,.32,.06)
  box(a,0xd4e5dc,0,.44,2,2.35,.02,2.7)
 }
 for(let i of [-2,1.7])lamps(g,i,.4,3.02)
 for(let x of [-3.7,.5,3.55]){
  rod(g,steel,[x,3.01,.01],[x,3.01,3.3],.011)
  box(g,cream,x,2.99,1.15,.16,.056,.13)
 }
 rod(g,steel,[-4,3,3.12],[4,3,3.12],.016)
 return bake(g)
}
function chalk(g){
 const b=group(g,'三组分工 · 接口关系示意',-1.348,3.015,1.92)
 box(b,edge,0,0,0,3.52,.07,1.48,.008);box(b,0x183831,0,-.04,0,3.418,.018,1.385)
 box(b,wood,0,-.095,-.702,3.5,.17,.044)
 text(b,'X-2',-1.2,-.052,.424,.492,.153)
 text(b,'接口',-.57,-.052,.419,.32,.14)
 for(let x of [-1.12,0,1.12]){
  for(let k of [-1,1]){
   box(b,cream,x,-.055,-.01+k*.137,.76,.003,.005)
   box(b,cream,x+k*.38,-.055,-.01,.005,.003,.28)
  }
  text(b,x<0?'运算控制':x>0?'外部设备':'内存',x,-.057,-.018,x?.526:.28,.12)
  if(x)for(let i of [-1,1])text(b,'→',x/2,-.057,.048*i,.242,.13).rotation.y=i<0?P:0
 }
 for(let i=0;i<2;i++)for(let j=0;j<14;j++){
  let x=-1.44+j*.158,z=-.394-i*.134
  box(b,0x9bb5a4,x,-.053,z-.038*(j%2),.16,.004,.004)
  box(b,cream,x-.078,-.055,z-.019,.004,.004,.04)
 }
 for(let j=0;j<5;j++)rod(b,white,[j*.128,-.101,-.669],[j*.128+.065,-.084,-.669],.008)
 box(b,wood,-1.2,-.11,-.646,.182,.079,.068)
 bake(b)
}
function unit(root,x,y,expo=false,open=false){
 let h=expo?1.84:2.05,w=expo?.586:.794,d=.67
 const g=group(root,expo?'DJS-130 · 外观示意':open?'开放机架与跳线':'运算控制柜',x,y)
 box(g,0xb1b6aa,0,0,h/2+.018,w,d,h-.028,.015)
 box(g,black,0,0,.074,w-.027,d-.04,.094);box(g,0x677472,0,0,h,w+.02,d+.018,.037,.006)
 for(let s of [-1,1])for(let t of [-1,1])cyl(g,black,s*(w/2-.06),t*.233,.034,.032,.067)
 let b=group(g,'面板',0,-d/2)
 box(b,open?ink:cream,0,-.013,h/2+.028,w-.034,.024,h-.165)
 for(let i of [-1,1])box(b,steel,i*(w/2-.022),-.03,h/2+.03,.026,.052,h-.11,.005)
 if(expo){
  box(b,ink,-.102,-.03,1.745,.18,.015,.047)
  text(b,'DJS-130',-.103,-.04,1.745,.137,.031)
  for(let [z,d]of [[1.552,.285],[1.314,.169],[1.171,.096],[.97,.27]]){
   box(b,black,0,-.032,z,.47,.021,d,.005)
   for(let a of [-1,1])for(let t of [-1,1])disk(b,steel,a*.218,-.045,z+t*(d/2-.02),.006)
  }
  box(b,steel,0,-.05,1.006,.255,.021,.074)
  for(let i of [-1,1]){
   disk(b,black,.103*i,-.07,1.004,.019,.027,18)
   box(b,cream,.103*i,-.085,1.012,.003,.005,.016)
   text(b,i===1?'启':'停',.167*i,-.045,.996,.056,.019,cream)
   for(let j of [-1,1])disk(b,j===1?0xffbd61:black,i*.043+j*.014,-.062,1.019,.006,.006)
  }
  for(let i=0;i<16;i++){
   const x=(i-7.5)*.023
   box(b,cream,x,-.043,1.191,.0014,.003,.008)
   if(!(i%4))text(b,String(15-i),x,-.045,1.207,.015,.009)
  }
 }else{
  for(let i=0;i<7;i++){
   let z=1.79-i*.244
   box(b,open?0x394b49:0x355554,0,-.037,z,w-.132,.04,.228,.008)
   if(open){
    for(let j=0;j<16;j++){
     let x=-.288+j*.0384
     box(b,j%5?0x678578:0x995d39,x,-.066,z,.022,.06,.18)
     box(b,brass,x,-.098,z,.011,.012,.123)
    }
    for(let j=0;j<7;j++)cord(b,[0x9d4129,0xebbf7c,ink][j%3],[[.256-j*.024,-.124,z+.061],[.13-j*.057,-.175,z-.05],[-.14,-.146,z-.095-j*.009],[-.317,-.104,z+.04]],.004,9)
   }else{
    for(let j=0;j<7;j++)box(b,black,-.093,-.061,z-.063+j*.021,.315,.009,.01)
    disk(b,black,.223,-.068,z,.047,.032)
   }
  }
 }
 if(!open){
  for(let j=0;j<16;j++)for(let i=0;i<2;i++)disk(b,(j*13+i*8)%7<3?0xffbd61:0x47362c,(j-7.5)*.023,-.057,1.146+i*.029,.006)
  for(let i=-4;i<=4;i++){
   disk(b,steel,i*.039,-.055,.919,.014,.021)
   rod(b,i===4?red:cream,[i*.039,-.057,.919],[i*.039,-.089,.919+(i%2?.021:-.021)],.006)
  }
 }
 return bake(g)
}
function scope(root,x,y,z){
 const g=group(root,'示波器 · 示意波形',x,y,z,-.24)
 box(g,0x65756d,0,0,.177,.515,.415,.354,.022)
 box(g,0xabb29b,0,-.213,.177,.495,.023,.324,.013)
 box(g,ink,-.076,-.229,.193,.263,.029,.242,.016)
 disk(g,black,-.076,-.252,.193,.119,.024,40);disk(g,0x25534c,-.076,-.267,.193,.104,.01,44)
 for(let j=-4;j<=4;j++){
  const h=2*Math.sqrt(.01-(j*.02)**2)
  box(g,0x4c8571,-.076+j*.02,-.2725,.193,.001,.001,h)
  box(g,0x4c8571,-.076,-.2725,.193+j*.02,h,.001,.001)
 }
 const points=[]
 for(let j=0;j<=48;j++){
  let x=(j-24)*.00381
  points.push([x-.076,-.274,.193+.033*Math.tanh(5*Math.sin(88*x))+.003*Math.cos(90*x)])
 }
 cord(g,0xaaffcf,points,.0016,80)
 for(let i=0;i<2;i++)for(let j=0;j<4;j++){
  const x=.113+i*.08,z=.081+j*.065
  disk(g,black,x,-.241,z,.022,.034,16)
  box(g,white,x,-.26,z+.013,.003,.006,.014)
 }
 for(let k of [-1,1]){
  rod(g,steel,[k*.24,-.26,.03],[k*.24,-.26,.306],.007)
  for(let z of [.03,.306])rod(g,steel,[k*.24,-.26,z],[k*.24,-.206,z],.007)
 }
 disk(g,0xffbd61,.072,-.238,.089,.008,.014)
 for(let i=-3;i<=1;i++)disk(g,i===1?red:black,i*.05,-.236,.043,.012,.032)
 return bake(g)
}
function books(root,x,y,z){
 let g=group(root,'资料册与记录簿',x,y,z)
 for(let i=0;i<4;i++){
  let b=group(g,'簿',Math.sin(i)*.015,.018*i,.023*i,i*.093)
  box(b,[edge,0x234449,0x776950,0x963929][i],0,0,.011,.181,.24,.02,.002)
  box(b,cream,.008,-.002,.011,.17,.242,.016)
  box(b,white,0,.025,.021,.119,.069,.001)
 }
 text(g.children[3],'试验记录',0,.025,.022,.09,.019,black,true);bake(g)
}
function light(root,x,y,z){
 let g=group(root,'搪瓷灯与电线',x,y,z)
 cyl(g,0x16564b,0,0,.024,.11,.048,.084,26)
 cyl(g,black,0,0,.054,.045,.02)
 rod(g,brass,[0,0,.042],[-.114,.054,.369],.014)
 rod(g,brass,[-.114,.054,.369],[.149,.07,.58],.014)
 for(let [x,y,z]of [[0,0,.042],[-.114,.054,.369],[.149,.07,.58]])disk(g,steel,x,y,z,.03,.054)
 let k=group(g,'灯罩',.151,.069,.546)
 k.rotation.y=-.46
 cyl(k,brass,0,0,.019,.048,.075,.033)
 cyl(k,0x0f5543,0,0,-.052,.148,.114,.047,36)
 cyl(k,0x15332c,0,0,-.104,.151,.014,.149,36)
 cyl(k,0xffbd61,0,0,-.113,.14,.006,.14,32)
 cord(g,black,[[0,0,.033],[-.018,-.035,.169],[-.122,.08,.356],[.14,.08,.57]])
 cord(g,ink,[[0,.03,.017],[-.15,.15,.01],[-.34,.22,.012],[-.461,.222,-.194],[-.46,.222,-.74]])
 return bake(g)
}
function paper(root,x,y,z,math=true){
 let p=group(root,'手绘接口图 · 墨水笔',x,y,z,-.116)
 box(p,0xa16b41,0,0,.005,.247,.291,.009)
 box(p,0xf7efd6,0,0,.013,.228,.28,.009)
 for(let i=0;i<16;i++)box(p,0x84918e,0,i*.014-.125,.018,.2,.00065,.00055)
 for(let i=0;i<12;i++)box(p,0x99a8a9,-.098+i*.018,-.02,.018,.00052,.21,.0006)
 for(let i=0;i<4;i++)for(let j=0;j<6;j++){
  let k=(i*7+j*43)%5
  if(k===2)continue
  box(p,0x405763,-.078+j*.029,-.09+i*.045,.0187,.024,.001,.00056)
  box(p,0x405763,-.073+j*.029,-.09+i*.045+k*.002,.0187,.001,k*.004+.005,.00056)
 }
 text(p,math?'X-2  接口':'程序演示',0,.109,.0189,.091,.017,ink,true)
 rod(p,ink,[.092,-.097,.024],[.134,.048,.024],.005)
 rod(p,brass,[.134,.048,.024],[.139,.067,.024],.004)
 text(p,math?'1972':'1974',.084,-.116,.019,.034,.01,red,true)
 bake(p)
}
function wiring(root,x,y,z){
 let g=group(root,'接线台 · 插件和量具',x,y,z)
 box(g,0x244940,0,-.041,.005,.781,.622,.009,.004)
 box(g,0x86452b,0,.01,.028,.492,.346,.033,.006)
 box(g,0x91743b,0,.01,.048,.462,.32,.013)
 for(let s of [-1,1])for(let t of [-1,1])cyl(g,brass,s*.216,.01+t*.146,.057,.006,.01)
 for(let i=0;i<8;i++){
  const x=i*.048-.174
  for(let j=0;j<4;j++){
   let y=-.076+j*.059
   cyl(g,i%3===0?0x515459:steel,x,y,.073,.011,.031)
   cyl(g,0xc8c5b3,x,y,.089,.009,.002)
   rod(g,brass,[x+.015,y-.021,.058],[x+.015,y+.022,.058],.0015)
   rod(g,0xc38867,[x+.015,y-.009,.058],[x+.015,y+.009,.058],.0045)
   for(let s of [-1,1])rod(g,s===1?red:ink,[x+.015,y+s*.004,.058],[x+.015,y+s*.004+.002,.058],.0048)
   cyl(g,0x613b31,x-.015,y,.069,.004,.026)
  }
  for(let s of [-1,1]){
   const y=.008+s*.141
   cyl(g,brass,x,y,.067,.0035,.024)
   cord(g,[ink,red,0xf8ce80][(i+(s===1?0:1))%3],[[x,y,.074],[x-.004,y-s*.024,.108],[x+.019,y-s*.037,.093],[x+.015,y-s*.044,.064]],.0022,8)
  }
 }
 for(let i=0;i<16;i++)box(g,brass,-.184+i*.024,-.161,.041,.013,.025,.014)
 for(let i=0;i<2;i++)cord(g,i?red:ink,[[.674-i*.048,-.09,.043],[.648-i*.048,-.124,.03],[.468-i*.035,-.123,.021],[.31,-.2-i*.026,.022],[.268-i*.023,-.145,.018],[.18-i*.034,-.04,.085]],.0036,35)
 // 绕过灯座的万用表测线
 cord(g,red,[[-.66,-.15,.05],[-.51,-.241,.018],[-.282,-.201,.018],[-.19,.011,.126],[-.093,.131,.221]],.0038,24)
 rod(g,red,[-.093,.131,.221],[-.045,.056,.124],.009)
 rod(g,steel,[-.045,.056,.124],[-.036,.042,.09],.0028)
 let k=group(g,'指针表',-.563,-.096,.026,.19)
 box(k,black,0,0,.031,.176,.234,.062,.016)
 box(k,cream,0,.047,.063,.15,.09,.006,.002)
 for(let i=0;i<=16;i++){
  let a=(i-8)*.113
  rod(k,ink,[.081*Math.sin(a),.001+.081*Math.cos(a),.067],[.073*Math.sin(a),.001+.073*Math.cos(a),.067],.0009)
 }
 rod(k,red,[0,.012,.068],[.037,.069,.068],.0015)
 cyl(k,0x41413a,0,-.048,.074,.038,.027)
 box(k,cream,0,-.048,.089,.004,.055,.003).rotation.z=.54
 for(let j of [-1,1])cyl(k,j>0?red:steel,j*.062,-.078,.069,.011,.01)
 return bake(g)
}
export const workshopShots=[
 {eye:[-.009,-3.44,1.564],aim:[-.231,.52,1.26],fov:37.9,name:'数学馆西侧的三个小组',text:'1972 年，刘淦澄带领约二十人的造机组在数学馆三楼西侧工作。黑板上画的是运算控制、内存和外部设备三个小组之间的联系。'},
 {eye:[.205,-.937,1.29],aim:[-.305,.411,1.066],fov:32,name:'从一支表笔看起',text:'仿制 X-2 机仍需另行设计几个部分之间的接口。桌上的探针和插件板是对当时工作的示意，人物相貌与仪表读数均为推定。'},
 {eye:[.19,-1.18,1.82],aim:[-.137,.047,.838],fov:28,name:'图纸与跳线',text:'刘淦澄兼管运算控制，边善裕负责内存，周行武负责外部设备。这台机器后来送往江西九江师范学院。'}
]
export function workshop(){
 const g=group(null,'1972 · 数学馆三楼西侧')
 room(g);chalk(g);roomDetails(g);benchDetails(g);clutter(g)
 for(let i=0;i<3;i++)unit(g,.967+i*.822,2.39,false,i===1)
 desk(g,-.26,0,2.42,.926,.76)
 chair(g,-.26,.727,.01)
 scope(g,.59,.152,.76)
 books(g,-1.274,-.235,.76)
 light(g,-1.135,.161,.76)
 paper(g,.308,-.246,.76)
 wiring(g,-.275,.056,.76)
 let t=group(g,'地线和电源')
 for(let j=0;j<3;j++)cord(t,j===1?0x874027:black,[[.725+j*.04,2.07,.15],[.802+j*.04,1.783,.022],[1.338,.82+j*.04,.013],[1.053+j*.04,.41,.017],[.812,.307,.312],[.745,.278,.85]],.009,22)
 bake(t)
 actor(g,'组员 · 测试接口',-.26,.727,0,{age:26,sex:'m',style:'shirt',hair:'short',glasses:'square',seed:261,pose:'sit',lean:.185,pitch:-.393,yaw:-.068,coat:0xcac4aa,pants:0x37454b,R:[-.108,-.54,.949],Rgrip:'hold',Rdir:[.025,-.08,-.106],L:[.157,-.507,.876],Lgrip:'point',Ldir:[-.08,-.13,-.046],detail:2})
 let rec=group(g,'组员记录夹',-1.047,.824,0,.48)
 let sheets=group(rec,'对照纸',-.013,-.341,1.036)
 sheets.rotation.x=-.649;sheets.rotation.y=.178
 box(sheets,0x756048,0,0,0,.293,.009,.221)
 box(sheets,0xeaddbf,0,.006,0,.276,.003,.202)
 box(sheets,steel,0,0,.118,.081,.026,.026,.005)
 bake(rec)
 actor(g,'协作组员 · 比对线路',-1.047,.824,.48,{age:32,sex:'f',height:1.61,style:'mao',coat:0x536e79,pants:0x293840,hair:'braid',seed:14,pitch:-.66,lean:.29,yaw:.27,L:[.129,-.341,.967],Lgrip:'hold',Ldir:[0,.02,.16],R:[-.173,-.326,1.012],Rgrip:'hold',Rdir:[0,.02,.16],detail:2})
 actor(g,'机架前的组员',2.22,1.511,3.73,{age:31,sex:'m',height:1.73,style:'mao',coat:0x4d5d58,pants:0x363a3b,hair:'short',seed:1,yaw:.39,pitch:.14,L:[.12,-.44,1.285],Lgrip:'point',Ldir:[.057,-.2,.023],R:[-.232,-.48,1.544],Rdir:[.12,-.24,-.08],detail:1})
 return g
}
// 北京展位只还原资料可确认的设备类别。演示例题及布幔、观众站位为插画式布景。
function curtain(root){
 const g=group(root,'展场 · 褶幕与立柱')
 tile(g,9,9)
 box(g,0x652423,0,2.89,2.18,9,.1,4.36)
 let pos=[],ix=[]
 for(let i=0;i<=480;i++){
  const x=i*.01875-4.5
  for(let j=0;j<=8;j++){
   let wave=.074*Math.cos(27*x+.14*j)+.029*Math.sin(53*x-.26*j)+.05*Math.cos(4*x+j*.169)
   pos.push(x,2.655+wave,.011+j*.549)
   let a=i*9+j
   if(i*j)ix.push(a-10,a-1,a,a-10,a,a-9)
  }
 }
 let cloth=new T.BufferGeometry();cloth.setAttribute('position',new T.Float32BufferAttribute(pos,3));cloth.setIndex(ix);cloth.computeVertexNormals()
 obj(g,0x882923,cloth,0,0,0)
 for(let k of [-1,1]){
  cyl(g,0x6f211c,k*3.64,1.809,2.202,.216,4.404,.229,36)
  for(let [z,r,h]of [[.093,.32,.186],[.23,.267,.09],[3.73,.245,.05],[3.87,.31,.181]])cyl(g,z>3?brass:0x948779,k*3.64,1.809,z,r,h,r,28)
  box(g,0xb99b71,k*4.49,-.66,2.21,.1,7,4.42)
  rod(g,brass,[k*1.867,2.581,2.37],[k*1.867,2.581,4.3])
 }
 box(g,0x5c2322,0,2.432,2.422,4.114,.048,.489)
 box(g,0xc49752,0,2.398,2.422,4.072,.021,.452)
 box(g,0x9f3222,0,2.385,2.422,4.046,.018,.428)
 text(g,'DJS-130 型电子计算机',0,2.342,2.422,3.553,.248,0xf7e2aa)
 return bake(g)
}
function tty(root,x,y,z,r){
 const g=group(root,'纸页式电传打字机 · BASIC 练习',x,y,z,r)
 const iron=0x394642
 box(g,black,0,0,.03,.468,.501,.06,.016)
 box(g,0x37403f,0,.059,.135,.46,.361,.198,.029)
 box(g,0x65716b,0,.056,.203,.472,.331,.092,.019)
 box(g,black,0,.06,.249,.343,.101,.003)
 for(let i of [-1,1]){
  for(let j=0;j<6;j++)box(g,ink,i*.231,.062+.019*j,.104,.004,.009,.062)
  rod(g,steel,[i*.166,.108,.218],[i*.166,.043,.28],.005)
  rod(g,black,[i*.147,.072,.26],[i*.186,.072,.26],.019)
 }
 rod(g,black,[-.145,.072,.26],[.145,.072,.26],.029,22)
 rod(g,cream,[-.116,.072,.26],[.116,.072,.26],.032,22)
 const page=group(g,'示例程序',0,.049,.263)
 page.rotation.x=-.191
 box(page,0xffedc9,0,0,.091,.213,.002,.183)
 for(let i=0;i<6;i++){
  let line=['10 S=0','20 FOR I=1 TO 10','30 S=S+I','40 NEXT I','50 PRINT S','55'][i]
  const w=.0088*line.length
  text(page,line,-.084+w/2,-.0017,.151-i*.021,w,.012,ink)
 }
 for(let j=0;j<13;j++)for(let s of [-1,1])disk(page,0xd2b783,s*.097,-.00154,j*.013+.01,.00175,.0003,8)
 let k=group(g,'键盘',0,-.176,.064);k.rotation.x=.19
 box(k,iron,0,0,0,.433,.176,.059,.008)
 box(k,black,0,0,.032,.385,.158,.018)
 const rows=['1234567890-=','QWERTYUIOP','ASDFGHJKL','ZXCVBNM']
 rows.forEach((line,j)=>{
  for(let i=0;i<line.length;i++){
   let x=(i-(line.length-1)/2)*.028,y=.059-.028*j
   box(k,cream,x,y,.049,.024,.021,.017,.002)
   text(k,line[i],x,y,.058,.008,.01,black,true)
  }
 })
 box(k,cream,0,-.057,.049,.176,.018,.016,.003)
 for(let i of [-1,1])box(k,i===1?red:steel,i*.149,-.052,.049,.042,.022,.016,.003)
 box(g,iron,0,-.086,.224,.416,.043,.059,.006)
 for(let i=0;i<21;i++)box(g,black,-.168+.0168*i,-.11,.225,.009,.003,.022)
 text(g,'130',0,-.129,.139,.052,.019,white)
 return bake(g)
}
function tape(g,x,y,z){
 let b=group(g,'光电纸带输入机与纸带凿孔机 · 推定',x,y,z)
 box(b,0x666e67,0,0,.052,.507,.364,.105,.014)
 box(b,0x334844,0,.057,.132,.488,.17,.106,.009)
 for(let i of [-1,1]){
  let px=i*.186
  disk(b,black,px,-.037,.256,.11,.039,38)
  disk(b,cream,px,-.059,.256,i>0?.084:.067,.022,36)
  disk(b,0x918471,px,-.071,.256,.105,.006,30)
  disk(b,black,px,-.078,.256,.026,.022)
  for(let j=0;j<6;j++)disk(b,0x344441,px+.067*Math.cos(j*P/3),-.075,.256+.067*Math.sin(j*P/3),.022,.002)
  box(b,white,px,-.14,.111,.08,.032,.014,.003)
 }
 for(let k=-1;k<=1;k++)cyl(b,k<0?red:cream,k*.039,-.116,.11,.012,.023)
 box(b,0x767f7b,0,-.029,.159,.102,.072,.058,.006)
 let a=group(b,'打孔纸带',.068,-.169,.109)
 for(let i=0;i<68;i++){
  let y=-i*.0055
  box(a,0xffe8c3,0,y,0,.0254,.00585,.001)
  for(let j=0;j<5;j++)if((i*63+j*47+i*j*2)%7<4)cyl(a,0x847360,j*.0041-.0082,y,.00065,.00119,.00044,.00119,7)
 }
 box(b,0xa2a697,.504,.001,.092,.343,.301,.184,.021)
 box(b,black,.504,-.148,.105,.276,.022,.117,.003)
 box(b,cream,.472,-.163,.122,.149,.027,.019)
 disk(b,red,.605,-.165,.093,.024,.011)
 bake(b)
}
export const expoShots=[
 {eye:[.297,-4.471,1.666],aim:[.04,.422,1.229],fov:36.4,name:'带着程序去北京',text:'据王西靖回忆，1974 年 8 月黄丽萍在北京故宫展览会上用 BASIC 现场解题。展厅、服饰和站位是按年代推定的布景。'},
 {eye:[-.323,-1.281,1.351],aim:[-.414,.158,.999],fov:28,name:'敲下一个答案',text:'展台前有台纸页式电传打字机，键盘既能输入，纸面也能给出结果。它是当时 130 样机的三种外部设备之一。'},
 {eye:[-.503,-.103,1.38],aim:[.028,-.218,1.058],fov:32,name:'给机器出一道小题',text:'从 1 累加到 10，纸上的结果是多少？这段 BASIC 是给今天参观者的练习，王西靖的回忆未列出当年的实演题目。'},
 {eye:[.749,-1.071,1.384],aim:[1.132,.465,1.183],fov:47,name:'同一所学校，两支造机队伍',text:'这台 130 的校内研制由陶增乐负责，物理系与校办工厂牵头，和数学系仿制 X-2 的团队不同。机柜参照同型机照片，无法确认展出机的每处细节。'}
]
export function expo(){
 const g=group(null,'1974 · 北京展览中的 BASIC')
 curtain(g);expoDetails(g)
 unit(g,1.391,.798,true).rotation.z=-.176
 desk(g,-1.93,.628,1.413,.9,.766,true)
 tape(g,-2.194,.643,.766)
 let q=group(g,'演示桌',.078,-.225,0,.93-P)
 desk(q,0,0,.968,.755,.717,true)
 tty(q,0,-.034,.717,0)
 paper(q,.353,.028,.717,false);expoProps(q,g)
 chair(g,-.64,.31,.93)
 actor(g,'展台值班员 · 键入示例',-.64,.31,.93,{sex:'f',age:24,height:1.63,style:'shirt',coat:0xe2dfc5,pants:0x293e4a,hair:'bun',seed:177,yaw:-.205,pitch:-.301,lean:.135,pose:'sit',R:[-.105,-.566,.815],L:[.09,-.559,.821],Ldir:[0,-.16,-.06],Rdir:[0,-.14,-.061],detail:2,smile:.39})
 actor(g,'展位讲解员',.319,1.012,.054,{age:39,sex:'m',style:'mao',coat:0x55666a,pants:0x3a444c,hair:'side',glasses:'square',pitch:-.245,yaw:-.601,L:[.55,-.332,1.152],Lgrip:'open',Ldir:[.15,0,.032],R:[-.157,-.205,.951],seed:8,detail:2})
 actor(g,'参观者',1.436,-1.761,-2.634,{age:27,sex:'m',style:'shirt',coat:0xb7bbac,pants:0x404c57,hair:'short',pitch:-.152,yaw:.27,R:[-.112,-.319,1.075],L:[.118,-.317,1.076],Rgrip:'hold',Lgrip:'hold',seed:2,detail:1})
 actor(g,'听讲的参观者',-1.314,-1.716,2.423,{age:30,sex:'f',style:'mao',coat:0x628384,pants:0x353f45,hair:'braid',pitch:-.237,yaw:-.136,L:[.091,-.302,.964],R:[-.096,-.301,.981],seed:19,detail:1})
 let a=group(g,'观众 · 相机与挎带',1.436,-1.761,0,-2.634)
 box(a,black,0,-.335,1.071,.196,.074,.127,.013)
 box(a,steel,0,-.337,1.137,.199,.082,.042,.006)
 disk(a,ink,0,-.414,1.065,.061,.091,28)
 disk(a,steel,0,-.463,1.065,.056,.018,28)
 disk(a,black,0,-.475,1.065,.047,.014,28)
 for(let k of [-1,1]){
  cyl(a,black,k*.062,-.329,1.167,.021,.019)
  cord(a,edge,[[k*.092,-.323,1.102],[k*.103,-.21,1.316],[k*.126,-.054,1.413],[k*.104,.108,1.423]],.007)
 }
 cord(a,edge,[[-.105,.108,1.423],[0,.129,1.42],[.105,.108,1.423]],.007)
 bake(a)
 let notepad=group(g,'参观笔记',-1.314,-1.716,0,2.423)
 let card=group(notepad,'手册',0,-.316,1.044)
 card.rotation.x=-.553
 box(card,0x593c30,0,0,0,.199,.018,.269,.005)
 box(card,cream,0,.013,0,.186,.008,.256)
 text(card,'1974',0,-.011,0,.109,.033,cream)
 bake(notepad)
 let cables=group(g,'控制台连线')
 for(let i=0;i<3;i++)cord(cables,i===1?0x534032:ink,[[.189,.011,.794],[.376,.024,.494],[.619,.149,.041],[.782,.457+i*.041,.017],[.991,.851,.014],[1.342,1.14,.255]],.007)
 bake(cables)
 return g
}
// 时代气氛补充，物件的颜色、摆放不是实物记录。
function cup(g,x,y,z){
 let m=group(g,'搪瓷茶缸',x,y,z,-.34)
 cyl(m,0xe3dec7,0,0,.059,.052,.118,.054,32)
 cyl(m,0x263f58,0,0,.117,.055,.006,.055,32)
 cyl(m,0xfdf1d2,0,0,.1205,.052,.001,.052,32)
 cyl(m,0x88512f,0,0,.1212,.048,.0006,.048,32)
 cord(m,cream,[[.04,0,.094],[.087,0,.097],[.086,0,.042],[.045,0,.028]],.007)
 cyl(m,0xa33c2b,0,0,.026,.0525,.003,.053,32)
 disk(m,red,0,-.053,.068,.018,.003,20)
 text(m,'工',0,-.055,.068,.024,.022,cream)
}
function flask(g,x,y,z){
 let b=group(g,'藤编暖水瓶',x,y,z)
 for(let [h,r,t,d,c]of [[.024,.081,.081,.048,0x925533],[.194,.081,.078,.294,0xba7839],[.356,.079,.04,.03,0x845636],[.386,.044,.043,.04,steel],[.418,.035,.038,.024,0xbd9151]]){
  cyl(b,c,0,0,h,r,d,t,22)
 }
 for(let i=0;i<21;i++){
  let a=P*2*i/21
  rod(b,0xd39853,[.082*Math.cos(a),.082*Math.sin(a),.041],[.078*Math.cos(a),.078*Math.sin(a),.344],.003)
 }
 for(let j=0;j<=6;j++)cyl(b,0x814424,0,0,.043+.049*j,.084-j*.0004,.005)
 cord(b,0xa86c38,[[.078,0,.29],[.129,.017,.276],[.136,.017,.16],[.079,0,.12]],.011)
}
function plant(g,x,y,z,seed=0){
 let b=group(g,'陶盆与阔叶',x,y,z)
 cyl(b,0x9c4d2a,0,0,.108,.097,.196,.131,24);cyl(b,0xaa5936,0,0,.201,.139,.028,.139,24);cyl(b,edge,0,0,.215,.127,.004,.127,24)
 for(let i=0;i<24;i++){
  const a=i*2.39996+seed,height=.24+.139*Math.sin(4.573*i+.98),d=.21+.097*Math.cos(8.123*i)
  const p=[],idx=[]
  for(let j=0;j<9;j++){
   let u=j/8,t=d*u,bend=a+.236*u,sw=.043*Math.sin(u*P)**.71
   for(let k=-1;k<=1;k++)p.push(t*Math.cos(bend)-k*sw*Math.sin(bend),t*Math.sin(bend)+k*sw*Math.cos(bend),.19+height*Math.sin(u*1.98)+.084*u-.014*Math.abs(k))
   if(j)for(let k=0;k<2;k++){let o=j*3+k;idx.push(o-3,o-2,o,o-2,o+1,o)}
  }
  let leaf=new T.BufferGeometry();leaf.setAttribute('position',new T.Float32BufferAttribute(p,3));leaf.setIndex(idx);leaf.computeVertexNormals()
  obj(b,[0x28482b,0x516932,0x597440,0x436034][i%4],leaf,0,0,0)
 }
}
function roomDetails(root){
 let g=group(root,'窗下 · 资料匣与暖水瓶')
 const cabinet=group(g,'抽屉柜',-2.785,1.762,0,.356)
 box(cabinet,0x72452f,0,0,.427,1.396,.607,.834,.015)
 box(cabinet,wood,0,0,.85,1.449,.641,.042,.008)
 for(let i=-2;i<=2;i++)for(let j=0;j<4;j++){
  const x=i*.267,z=.16+j*.19
  let y=-(i===1&&j===2?.465:.317)
  box(cabinet,[0x865235,0x905839,0x8f5431][(i+j+3)%3],x,y+.149,z,.255,.332,.172,.004)
  box(cabinet,brass,x,y-.022,z+.026,.124,.012,.058)
  box(cabinet,cream,x,y-.029,z+.026,.113,.003,.046)
  text(cabinet,'0'+(i+3)+'-'+(j+1),x,y-.032,z+.024,.08,.026,black)
  box(cabinet,brass,x,y-.039,z-.032,.106,.022,.019,.006)
 }
 plant(cabinet,-.429,.083,.874,9);flask(cabinet,.414,.061,.874);cup(cabinet,.244,-.119,.874)
 for(let i=0;i<=13;i++){
  const c=[0x536d69,0xb98e56,0x914236,0x745941,0x73664f][i%5]
  let h=.221+.018*(i%4)
  box(cabinet,c,-.19+.028*i,.051,.874+h/2,.026,.194,h,.004)
  box(cabinet,cream,-.19+.028*i,-.049,.918,.023,.006,.021)
 }
 for(let j of [0,1]){
  let note=group(g,'检验单',-3.656+.325*j,2.961,1.823-.062*j,-.041)
  note.rotation.y=j?-.057:.084
  box(note,0xddcb9d,0,0,0,.27,.006,.384)
  disk(note,red,0,-.007,.166,.008)
  text(note,j?'工作记录':'试验记录',0,-.005,.109,.158,.032,ink)
  for(let i=0;i<10;i++)box(note,0xa87b4a,0,-.006,.064-i*.022,.21,.002,.002)
 }
 const wallClock=group(g,'机械挂钟',.154,2.97,2.874)
 disk(wallClock,edge,0,0,0,.189,.097,40)
 disk(wallClock,brass,0,-.053,0,.176,.014,40)
 disk(wallClock,cream,0,-.062,0,.166,.008,40)
 for(let i=0;i<12;i++){
  const a=i*P/6
  text(wallClock,''+(i||12),.139*Math.sin(a),-.068,.139*Math.cos(a),i===0||i>9?.031:.019,.027,ink)
 }
 rod(wallClock,black,[0,-.073,0],[-.084,-.073,.031],.006)
 rod(wallClock,black,[0,-.073,0],[.081,-.073,.096],.004)
 disk(wallClock,red,0,-.08,0,.012,.008)
 return bake(g)
}
function benchDetails(root){
 const g=group(root,'实验桌 · 工具盘、线轴和杯子',0,0,.76)
 let t=group(g,'木格件盒',.697,-.297,.009,.062)
 box(t,0x835139,0,0,0,.399,.216,.017)
 for(let j of [-1,1])box(t,0x9a6040,0,.105*j,.027,.396,.009,.046)
 for(let i=-1;i<=2;i++)box(t,wood,i*.131-.065,0,.027,.009,.211,.046)
 for(let i=0;i<26;i++){
  let x=(i%3-1)*.128+.037*Math.cos(6.85*i),y=.071*Math.sin(4.962*i)
  let c=group(t,'元件',x,y,.021+i%4*.004,i*.883)
  rod(c,steel,[-.029,0,0],[.029,0,0],.0014)
  rod(c,[0x9c4f38,0xdbc582,0x374946][i%3],[-.013,0,0],[.013,0,0],.006)
  for(let a of [-1,1])rod(c,ink,[.007*a,0,0],[.007*a+.002,0,0],.0064)
 }
 let k=group(g,'绝缘柄和钢尺',-.864,-.285,.022,-.193)
 rod(k,0x832d1f,[-.09,0,0],[.032,0,0],.015)
 rod(k,steel,[.032,0,0],[.151,0,0],.0035)
 box(k,steel,.019,-.043,-.018,.292,.018,.002)
 for(let i=0;i<55;i++)box(k,black,-.113+.005*i,-.039,-.0165,.0008,i%5?.008:.013,.001)
 let o=group(g,'导线卷',-.785,.249)
 cyl(o,cream,0,0,.057,.043,.109)
 cyl(o,0x994732,0,0,.057,.048,.094)
 for(let j=0;j<14;j++)cyl(o,j%4?0xba6b42:0xb66035,0,0,.013+.0065*j,.05,.0055)
 for(let z of [.005,.109])cyl(o,wood,0,0,z,.06,.009)
 cyl(o,black,0,0,.114,.017,.001)
 cord(g,red,[[-.747,.229,.066],[-.683,.13,.014],[-.711,.088,.007],[-.829,.095,.012],[-.971,.133,.015]],.0022)
 cup(g,-1.365,.206,.001)
 for(let i=0;i<4;i++){
  let m=group(g,'资料纸',-.994,.249,.001+i*.002,.12*i)
  box(m,cream,0,0,0,.122,.182,.001)
 }
 return bake(g)
}
function expoDetails(root){
 const g=group(root,'展位 · 说明板与资料')
 const board=group(g,'电传与控制',-1.92,1.537,1.59,.173)
 box(board,edge,0,0,0,1.62,.045,.854,.009)
 box(board,cream,0,-.03,0,1.57,.021,.803)
 text(board,'DJS-130',-.331,-.048,.271,.678,.103,ink)
 for(let j=0;j<3;j++){
  const x=(j-1)*.506
  for(let s of [-1,1]){
   box(board,teal,x,-.045,.182*s-.086,.41,.002,.008)
   box(board,teal,x+.205*s,-.045,-.086,.008,.002,.36)
  }
  text(board,['纸带输入','运算控制','纸带输出'][j],x,-.05,-.09,.344,.077,ink)
  if(j)text(board,'→',x-.252,-.05,-.09,.082,.063,red)
 }
 for(let s of [-1,1])box(board,edge,s*.589,.021,-.73,.037,.041,1.66)
 const rope=group(g,'黄铜立柱与绒绳',0,-1.156)
 const posts=[[-2.867,.333],[-1.388,.096],[.958,-.171],[2.607,.011]]
 posts.forEach(([x,y],i)=>{
  cyl(rope,brass,x,y,.038,.139,.071,.082,24)
  cyl(rope,brass,x,y,.368,.023,.716,.019)
  cyl(rope,black,x,y,.347,.024,.461)
  obj(rope,brass,new T.SphereGeometry(.057,20,12),x,y,.739)
  if(i){
   let [a,b]=posts[i-1]
   cord(rope,0x6d1624,[[x,y,.68],[(x+a)/2,(y+b)/2-.038,.437],[a,b,.68]],.018)
  }
 })
 const m=group(g,'纸带输入机展牌',-2.145,.249,.824,.09)
 m.rotation.x=-.402
 box(m,0xd7bf95,0,0,0,.296,.015,.113,.005)
 text(m,'纸带输入',0,-.009,0,.22,.048,ink)
 let b=group(g,'演示记录卡',.864,.808,0,.457)
 cyl(b,brass,0,0,.022,.124,.042)
 cyl(b,brass,0,0,.391,.013,.737)
 let l=group(b,'演示',0,0,.823)
 l.rotation.x=-.453
 box(l,edge,0,0,0,.401,.031,.292)
 box(l,cream,0,-.02,0,.384,.01,.271)
 text(l,'BASIC',0,-.029,.038,.276,.065,red)
 text(l,'程序演示',0,-.029,-.059,.248,.053,black)
 return bake(g)
}
function clutter(root){
 const g=group(root,'标记导线与工作台侧物件',-.275,.056,.76)
 // 让三束导线从板边绕过仪器，不穿过示意电路或人物。
 for(let i=0;i<4;i++){
  const y=.084-.027*i
  const points=[[-.223,y,.062],[-.266,y,.116],[-.291,-.037,.083],[-.295-i*.019,-.202,.015],[-.272-i*.023,-.304,.021],[-.143,-.325-i*.021,.015],[-.034,-.35-i*.014,.015],[.071,-.373-i*.005,.009],[.184,-.328-i*.013,.012],[.17-i*.034,-.202,.039],[.171-i*.024,-.167,.046]]
  cord(g,[0x8a3420,0xdeb46c,0x274b4a,0x894c2e][i],points,.0023,35)
 }
 for(let i=0;i<4;i++){
  box(g,black,-.222,.084-.027*i,.059,.024,.025,.019,.003)
  box(g,steel,-.222,.084-.027*i,.071,.014,.015,.01)
 }
 let item=group(g,'标签',-.073,-.372,.024,-.162)
 box(item,0xf7e8c5,0,0,.003,.059,.039,.002)
 text(item,'02',0,0,.0041,.029,.019,ink,true)
 for(let i=0;i<4;i++){
  const x=.008+i*.033,y=-.24-.01*Math.sin(2*i)
  cyl(g,steel,x,y,.016,.005,.009,.005,6)
  box(g,black,x,y,.02,.009,.001,.001).rotation.z=i
 }
 for(let i=0;i<12;i++){
  const x=-.88+.056*i,y=-.479+.027*Math.sin(5*i)
  rod(g,0xad774e,[x,y,.0005],[x+.019,y+.004,.0005],.00053,4)
 }
 bake(g)
}
function expoProps(q,g){
 let b=group(q,'卷纸与备用纸带',-.351,.064,.717)
 for(let i=0;i<2;i++){
  const x=.041*i-.026,y=i*.164-.17
  cyl(b,cream,x,y,.032,.069,.064,.069,32)
  cyl(b,0xc0aa79,x,y,.064,.052,.002,.052,28)
  cyl(b,0xefe2b9,x,y,.066,.049,.002,.049,28)
  cyl(b,black,x,y,.067,.021,.001,.021,18)
 }
 bake(b)
 let d=group(g,'展台上的宣传纸与候补纸卷',-1.433,.377,.766)
 for(let i=0;i<5;i++){
  let f=group(d,'纸',i*.004,i*.011,.004+i*.004,.083*i)
  box(f,cream,0,0,0,.182,.217,.003)
  text(f,'DJS-130',0,.067,.002,.128,.022,ink,true)
  for(let j=0;j<6;j++)box(f,0x795a3d,0,.023-j*.015,.0018,.126,.002,.0007)
 }
 bake(d)
}
