/**
 * A book grip in object space. The cover occupies z=0, the back z=-thickness.
 * For the right hand the book extends to the left of the origin.
 * All the shapes, pores, nails, threads and cloth are generated locally.
 */
import * as T from 'three'

const V=(...a)=>new T.Vector3(...a), tau=2*Math.PI
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const rgb=x=>new T.Color(x)
function mesh(p,g,m){
  const o=new T.Mesh(g,m)
  o.castShadow=o.receiveShadow=true
  p.add(o)
  return o
}
function material(color,roughness=.55,extra={}){
  return new T.MeshStandardMaterial({color,roughness,...extra})
}
function geo(pos,uv,idx,col){
  const g=new T.BufferGeometry()
  g.setIndex(idx)
  const attribute=(key,array,n)=>{if(array)g.setAttribute(key,new T.Float32BufferAttribute(array,n))}
  attribute('position',pos,3);attribute('uv',uv,2);attribute('color',col,3)
  g.computeVertexNormals()
  return g
}
function strand(p,points,radius,m,closed=false,segments=points.length*2){
  const line=new T.CatmullRomCurve3(points,closed)
  return mesh(p,new T.TubeGeometry(line,segments,radius,7,closed),m)
}

// Smoothly merge irregular tapered bones and the pads of each fingertip.
// Fields are rasterized only inside the support of each anatomical part.
function field(requested){
  // Resolve even a single sheet across several cells, then map the hidden
  // space between the pads to the requested page thickness.
  const t=Math.max(.06,requested)
  const fit=z=>z+(t-requested)*clamp(-z/t)
  const h=.014
  const x0=-1.69,y0=-1.77,z0=-t-.91
  const nx=275,ny=214,nz=Math.ceil((2.18+t)/h),row=nx,slab=nx*ny
  const f=new Float32Array(slab*nz);f.fill(1)
  function bone(a,b,k){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const inv=1/Math.max(1e-8,dx*dx+dy*dy+dz*dz)
    const r=Math.max(...a.slice(3),...b.slice(3))+k+.04
    const lo=(d,o)=>Math.max(1,Math.floor((Math.min(a[d],b[d])-o-r)/h))
    const hi=(d,o,m)=>Math.min(m-2,Math.ceil((Math.max(a[d],b[d])-o+r)/h))
    const i0=lo(0,x0),i1=hi(0,x0,nx),j0=lo(1,y0),j1=hi(1,y0,ny)
    const k0=lo(2,z0),k1=hi(2,z0,nz)
    const rx=a[3],ry=a[4]??rx,rz=a[5]??rx
    const ex=b[3]-rx,ey=(b[4]??b[3])-ry,ez=(b[5]??b[3])-rz
    for(let l=k0;l<=k1;l++){
      const z=z0+l*h-a[2]
      for(let j=j0;j<=j1;j++){
        const y=y0+j*h-a[1],off=l*slab+j*row,q=(z*dz+y*dy)*inv
        for(let i=i0;i<=i1;i++){
          const x=x0+i*h-a[0],u=clamp(q+x*dx*inv)
          const A=rx+ex*u,B=ry+ey*u,C=rz+ez*u
          const xx=(x-u*dx)/A,yy=(y-u*dy)/B,zz=(z-u*dz)/C
          const d=(Math.sqrt(xx*xx+yy*yy+zz*zz)-1)*Math.min(A,B,C)
          const m=f[off+i],w=Math.max(k-Math.abs(m-d),0)
          f[off+i]=Math.min(d,m)-w*w/(4*k)
        }
      }
    }
  }
  const path=(list,smooth)=>{for(let i=1;i<list.length;i++)bone(list[i-1],list[i],smooth)}
  // Wrist, ulnar heel, ball of the thumb and web between finger and thumb.
  path([[1.56,-1.24,.635,.41,.388,.33],[1.125,-.837,.366,.367,.369,.297],
    [.86,-.625,.242,.378,.396,.309],[.536,-.423,.126,.365,.406,.339]],.105)
  path([[.972,-.765,.25,.315,.34,.293],[.555,-.649,-.001,.334,.302,.324],
    [.295,-.425,-t-.031,.258,.355,.246]],.126)
  path([[.651,-.429,.134,.312,.363,.295],[.418,-.119,-.017,.29,.33,.276],
    [.257,.107,-t*.65,.225,.28,.24],[.19,.242,-t-.10,.163,.228,.204]],.092)
  path([[.329,-.454,-t-.048,.227,.296,.214],[.216,.036,-t-.161,.208,.325,.217]],.134)
  // The first metacarpal is independent of the remaining four.
  path([[.772,-.574,.285,.289,.29,.221],[.467,-.293,.256,.287,.259,.227],
     [.205,-.054,.231,.216,.231,.203],[.046,.079,.233,.206,.205,.187]],.085)
  path([[.046,.079,.233,.191,.186,.179],[-.168,.231,.215,.16,.16,.148],
     [-.322,.344,.203,.172,.176,.157],[-.47,.451,.173,.151,.163,.156],
     [-.601,.541,.126,.164,.173,.166],[-.681,.595,.115,.123,.139,.125]],.022)
  // The fingers converge very slightly towards the little finger. Each
  // distal pad contacts the back while the middle joint is further away.
  const fingers=[
    [[.184,.245,.138],[.034,.405,.136],[-.256,.571,.118],[-.469,.658,.124],[-.74,.731,.101],[-.926,.757,.107],[-1.071,.793,.102]],
    [[.155,.003,.145],[-.032,.128,.139],[-.332,.277,.127],[-.599,.371,.126],[-.856,.442,.105],[-1.044,.486,.111],[-1.174,.506,.099]],
    [[.129,-.265,.137],[-.085,-.141,.131],[-.372,.001,.114],[-.563,.09,.12],[-.775,.158,.099],[-.972,.21,.106],[-1.084,.239,.096]],
    [[.147,-.506,.124],[-.096,-.398,.115],[-.281,-.317,.099],[-.434,-.243,.104],[-.565,-.202,.087],[-.707,-.154,.091],[-.801,-.123,.081]]
  ]
  const nails=[]
  fingers.forEach((pts,j)=>{
    const z=[.165,.208,.297,.326,.219,.097,.062]
    const list=pts.map(([x,y,r],i)=>[x,y,-t-z[i]*(j===3?.84:1),r,r*.973,r*.92])
    path(list,.018)
    path([[.308,pts[0][1]-.087,-t-.102,.154],list[0]],.056)
    const tip=pts[6]
    nails.push([tip[0]+.041,tip[1]-.009,-.978,.207,j===3?.76:.88])
  })

  // A rounded negative volume for the actual book, rather than an
  // unconstrained palm crossing through pages. Keep a tiny contact overlap.
  const imax=Math.ceil((.04-x0)/h)
  for(let l=1;l<nz-1;l++){
    const z=z0+l*h,cut=Math.max(z,-t-z)
    if(cut>.065)continue
    for(let j=1;j<ny-1;j++){
      const n=l*slab+j*row
      for(let i=1;i<imax;i++){
        const x=x0+i*h,d=Math.max(x,cut),r=.027
        const w=Math.max(0,r-Math.abs(x-cut))
        const b=-d-.001-w*w/(4*r)
        const old=f[n+i],g=Math.max(.017-Math.abs(b-old),0)
        f[n+i]=Math.max(old,b)+g*g/.068
      }
    }
  }
  // Remove ambiguous diagonal signs where two finger webs nearly meet.
  // This avoids edges shared by four triangles at sub-millimetre gaps.
  const resolve=(a,b,c,d)=>{
    if((f[a]<0)!==(f[b]<0)&&(f[a]<0)!==(f[c]<0)&&(f[a]<0)===(f[d]<0)){
      let q=Math.abs(f[a])<Math.abs(f[d])?a:d
      if(Math.abs(f[b])<Math.abs(f[q]))q=b
      if(Math.abs(f[c])<Math.abs(f[q]))q=c
      f[q]=f[q]<0?.00024:-.00024
    }
  }
  for(let n=slab;n<f.length-slab-row;n++){
    if(Math.abs(f[n])>.017)continue
    resolve(n,n+1,n+row,n+row+1)
    resolve(n,n+1,n+slab,n+slab+1)
    resolve(n,n+row,n+slab,n+slab+row)
  }
  for(let n=f.length-slab-row-1;n>slab;n--){
    if(Math.abs(f[n])>.017)continue
    resolve(n,n+1,n+row,n+row+1)
    resolve(n,n+1,n+slab,n+slab+1)
    resolve(n,n+row,n+slab,n+slab+row)
  }
  // Surface nets. The same connected mesh runs from fingertips to sleeve.
  const idx=[],pts=[],cols=[],uv=[],ids=new Int32Array(slab*2)
  const offsets=[0,1,row,1+row,slab,slab+1,slab+row,slab+row+1]
  const edges=[]
  for(let a=0;a<8;a++)for(let bit=1;bit<=4;bit*=2)if(!(a&bit))edges.push([a,a+bit])
  function makeQuad(q,a,b,c,positive){
    if(positive)idx.push(q,a,b,q,b,c)
    else idx.push(q,b,a,q,c,b)
  }
  const skin=rgb('#d69a79'),soft=rgb('#db8b70'),heel=rgb('#ce926f')
  for(let l=0;l<nz-1;l++){
    const sheet=(l%2)*slab,prev=slab-sheet
    for(let j=0;j<ny-1;j++){
      const base=l*slab+j*row
      for(let i=0;i<nx-1;i++){
        const n=base+i,c=f[n]<0
        if((f[n+1]<0)===c&&(f[n+row]<0)===c&&(f[n+1+row]<0)===c&&
          (f[n+slab]<0)===c&&(f[n+slab+1]<0)===c&&
          (f[n+slab+row]<0)===c&&(f[n+slab+row+1]<0)===c)continue
        let dx=0,dy=0,dz=0,count=0
        for(const [a,b] of edges){
          const p=f[n+offsets[a]],q=f[n+offsets[b]]
          if((p<0)===(q<0))continue
          const w=p/(p-q)
          dx+=(a&1)+((b-a)===1?w:0)
          dy+=((a&2)>>1)+((b-a)===2?w:0)
          dz+=((a&4)>>2)+((b-a)===4?w:0)
          count++
        }
        const x=x0+h*(i+dx/count),y=y0+h*(j+dy/count),z=z0+h*(l+dz/count)
        const local=i+row*j,p=local+sheet,prior=local+prev
        const id=pts.length/3
        ids[p]=id
        const xx=(x+.325)*-.81+(y-.345)*.586,yy=(x+.325)*.586+(y-.345)*.81
        const back=ease(.194,.35,z)*ease(.23,.12,Math.abs(yy))
        const metacarpal=ease(-.56,.16,x)*ease(.8,.17,x)*ease(.085,.31,z)
        let fold=0
        for(let k=0;k<3;k++){
          const crease=xx+.77*yy*yy+(k-1)*.029+.003*Math.sin(42*yy+k)
          fold+=Math.exp(-((crease/.008)**2))*back*(k===1?1:.56)
        }
        const tendon=.008*Math.cos(19*(x+y))*.5*metacarpal
        pts.push(x,y,fit(z)-.0047*fold+tendon)
        uv.push((x+.12*z)*3.4,(y+.41*z)*3.4)
        const blush=ease(-.17,-.6,x)*.83+.24*back*Math.exp(-xx*xx/.017)
        const occlude=(.88+.12*ease(.015,.115,Math.abs(z)))*(1-.202*fold)
        const hue=skin.clone().lerp(soft,clamp(blush)).lerp(heel,ease(.62,1.47,x))
        const g=occlude*(1+.016*Math.sin(53*x+32*z)*Math.sin(47*y-6*x))
        cols.push(hue.r*g,hue.g*g,hue.b*g)
        if((f[n+1]<0)!==c)makeQuad(id,ids[p-row],ids[prior-row],ids[prior],c)
        if((f[n+row]<0)!==c)makeQuad(id,ids[prior],ids[prior-1],ids[p-1],c)
        if((f[n+slab]<0)!==c)makeQuad(id,ids[p-1],ids[p-1-row],ids[p-row],c)
      }
    }
  }
  function surface(x,y,side=1){
    const ix=(x-x0)/h,iy=(y-y0)/h,i=Math.floor(ix),j=Math.floor(iy)
    const u=ix-i,v=iy-j,base=i+j*row
    function dist(k){
      const n=k*slab+base
      return (f[n]*(1-u)+f[n+1]*u)*(1-v)+(f[n+row]*(1-u)+f[n+row+1]*u)*v
    }
    let before=1
    for(let a=0;a<nz;a++){
      const k=side>0?nz-1-a:a
      const d=dist(k)
      if(d<=0)return fit(z0+(k+side*(-d)/(before-d))*h)
      before=d
    }
    return 0
  }
  return {geometry:geo(pts,uv,idx,cols),surface,nails}
}

function nail(p,hand,x0,y0,dx,dy,size=1,side=1){
  const thumb=side>0
  const half=(thumb?.133:.093)*size,width=(thumb?.096:.07)*size
  const center=rgb('#e09c8a'),end=rgb('#f2d5b8'),base=rgb('#e8b09b')
  function at(v,u,raise=0){
    const edge=Math.pow(Math.max(0,1-Math.abs(v)**2.7),.37)
    const s=half*(u*edge-.074*v*v)
    const w=width*v*(1-.063*u)
    const x=x0+dx*s+dy*w,y=y0+dy*s-dx*w
    return V(x,y,hand.surface(x,y,side)+side*(.0028+raise+.006*(1-v*v)*(1-u*u)))
  }
  const pts=[],norm=[],idx=[],uv=[],w=28,n=27
  for(let j=0;j<=n;j++)for(let i=0;i<=w;i++){
    const v=i/w*1.999-.9995,u=j/n*2-1
    const point=at(v,u)
    pts.push(...point.toArray());uv.push(i/w,j/n)
    const col=center.clone().lerp(base,ease(-.52,-.92,u-.2*v*v))
      .lerp(end,ease(.767,.848,u-.035*v*v)).multiplyScalar(1-.115*v*v)
    norm.push(col.r,col.g,col.b)
    if(i&&j){
      const a=j*(w+1)+i
      if(thumb)idx.push(a,a-1,a-w-2,a,a-w-2,a-w-1)
      else idx.push(a,a-w-2,a-1,a,a-w-1,a-w-2)
    }
  }
  mesh(p,geo(pts,uv,idx,norm),material('#ffffff',.39,{vertexColors:true,side:T.DoubleSide}))
  if(thumb){
    const rim=[]
    for(let j=0;j<27;j++)rim.push(at(j/13-1,-.99,.0004))
    strand(p,rim,.0063,material('#d9a085'))
    for(const v of [-.984,.984]){
      const edge=[]
      for(let i=0;i<=14;i++)edge.push(at(v,-1+i*.121,.0012))
      strand(p,edge,.004,material('#c9836e'))
    }
  }
}

const maps={}
function texture(key){
  if(maps[key])return maps[key]
  let seed=482
  const next=()=>((seed=seed*16807%2147483647)/2147483647)
  const n=256,bytes=new Uint8Array(4*n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n*tau,v=j/n*tau
    let a=138+65*(next()-.5)
    if(key==='cotton')a+=25*Math.cos(u*48)+28*Math.sin(v*64)+31*Math.cos((u+v)*23)
    if(key==='rib')a+=56*Math.sin(u*15)+21*Math.sin(u*45)+23*Math.cos(v*36)
    if(key==='pore')a+=27*Math.cos(49*u+Math.sin(v*7))*Math.sin(43*v)
    const ix=(j*n+i)*4
    for(let q=0;q<3;q++)bytes[ix+q]=Math.min(255,Math.max(1,a))
    bytes[ix+3]=255
  }
  const map=maps[key]=new T.DataTexture(bytes,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipMapLinearFilter
  map.anisotropy=4;map.generateMipmaps=true;map.needsUpdate=true
  return map
}

function wardrobe(root,year,sleeve,cord){
  const p=new T.Group()
  p.position.set(.95,-.678,.268)
  const z=V(.647,-.642,.41).normalize(),x=V(-z.y,z.x,0).normalize()
  const y=z.clone().cross(x).normalize()
  p.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
  root.add(p)
  const cloth=rgb(sleeve??(year<1949?'#46352b':year<1966?'#304759':year<1980?'#525338':
    year<1998?'#365970':year<2015?'#303541':'#456270'))
  const rib=year>=1998
  const cuff=cloth.clone().multiplyScalar(rib?.58:.9)
  const thread=material(cloth.clone().multiplyScalar(1.47),.79)
  const linen=(color,key)=>material(color,.86,{bumpMap:texture(key),bumpScale:.008,vertexColors:true,side:T.DoubleSide})
  function ring(radius,w,a,ruffle=0){
    const r=radius*(1+ruffle*(.44*Math.sin(5*a+w*3)+.36*Math.cos(9*a-w*2)+.2*Math.cos(13*a+6*w)))
    return V(r*Math.cos(a),.87*r*Math.sin(a),w)
  }
  function clothShape(list,m,ribs=false){
    const pts=[],uv=[],idx=[],cols=[]
    const n=136
    for(let j=0;j<list.length;j++)for(let i=0;i<=n;i++){
      const [d,r,k,g,tilt=0]=list[j]
      const a=i/n*tau
      const w=d+tilt*Math.cos(a+.42)+.014*Math.sin(3*a+.37)
      const q=ring(r+(ribs?.005*Math.cos(44*a):0),w,a,k)
      pts.push(...q.toArray());uv.push(i/n*(ribs?3:6),d*2.26)
      const value=g*(1-.068*Math.sin(7*a+5*w)+.043*Math.cos(17*a+w))
      cols.push(value,value,value)
      if(i&&j){
        const b=j*(n+1)+i
        idx.push(b,b-1,b-2-n,b,b-2-n,b-1-n)
      }
    }
    mesh(p,geo(pts,uv,idx,cols),m)
  }
  clothShape([[.65,.34,.016,.3],[.58,.391,.027,.43],[.569,.434,.029,.73],
    [.58,.45,.032,.96],[.61,.455,.029,1],[.69,.463,.025,.97],[.803,.474,.027,.98],
    [.88,.482,.042,.83],[.919,.484,.042,.61],[.94,.459,.037,.54]],linen(cuff,rib?'rib':'cotton'),rib)
  clothShape([[.875,.439,.032,.31],[.891,.499,.046,.71],[.91,.551,.084,.92],
    [.954,.57,.073,1],[1.09,.618,.119,.95,.06],[1.18,.603,.107,.81,.108],
    [1.25,.56,.088,.57,.124],[1.328,.62,.119,.84,.14],[1.455,.684,.171,1,.177],
    [1.65,.673,.144,.94,.118],[1.76,.608,.137,.78,.095],
    [1.82,.569,.133,.59,.073],[1.86,.611,.136,.73,.06],[1.967,.653,.136,.86,.037],
    [2.23,.687,.127,1,-.09],[2.42,.65,.109,.8,-.17],
    [2.54,.628,.111,.57,-.21],[2.78,.704,.113,.91,-.19],[3.12,.73,.117,.91],
    [3.36,.683,.13,.72],[3.56,.726,.13,.89],[4.16,.733,.13,.91],[5.12,.794,.09,.82],
    [6,.84,.08,.77],[8,.85,.069,.71]],linen(cloth,'cotton'))
  // Rolled cuff piping and hand stitching.
  for(const [r,d,k] of [[.456,.615,.027],[.473,.794,.03]]){
    const points=[]
    for(let i=0;i<77;i++){
      const a=tau*i/77,q=ring(r,d,a,k);q.z+=.014*Math.sin(3*a+.37);points.push(q)
    }
    strand(p,points,.0048,thread,true)
  }
  const button=material('#352d23',.45)
  if(!rib){
    const b=new T.Group()
    p.add(b);b.position.copy(ring(.463,.708,1.06));b.rotation.z=1.06-Math.PI/2
    mesh(b,new T.CylinderGeometry(.074,.075,.031,40),button)
    const edge=mesh(b,new T.TorusGeometry(.063,.008,8,38),button)
    edge.rotation.x=Math.PI/2;edge.position.y=.014
    for(let i of [-1,1]){
      const line=[V(-.022,.016,i*.012),V(0,.024,i*.012),V(.022,.016,i*.012)]
      strand(b,line,.0047,thread)
    }
  }
  if(!cord)return
  // Two twisted strands and an adjustable knot at the exposed wrist.
  const colors=[material('#7e201e',.78),material('#b83020',.72),material('#5a1917',.79)]
  for(let k=0;k<3;k++){
    const points=[]
    for(let i=0;i<320;i++){
      const a=i/320*tau,twist=37*a+tau*k/3
      const q=ring(.392+.008*Math.cos(twist),.383+.034*Math.sin(a+.68)+.008*Math.sin(twist),a)
      q.y*=.921
      points.push(q)
    }
    strand(p,points,.0106,colors[k],true,380)
  }
  const brass=material('#bf8c47',.32,{metalness:.66})
  for(let i=-3;i<=3;i++){
    const a=1.37+i*.056
    const pos=ring(.392,.413,a);pos.y*=.922
    const o=mesh(p,new T.TorusGeometry(.023,.011,10,24),Math.abs(i)===3?brass:colors[(i+3)%3])
    o.position.copy(pos);o.quaternion.setFromUnitVectors(V(0,0,1),V(-Math.sin(a),.81*Math.cos(a),0).normalize())
  }
}

const models=new Map()
export function grip({side='right',year=1955,thickness=.24,scale=1,sleeve,cord=true}={}){
  const group=new T.Group(),hand=new T.Group(),t=Math.max(.001,thickness/scale)
  group.name='Book grip '+side;group.add(hand)
  hand.scale.set(side==='left'?-scale:scale,scale,scale)
  const key=t.toFixed(4)
  if(!models.has(key)){
    const shape=field(t),model=new T.Group()
    const m=material('#fff',.6,{vertexColors:true,bumpMap:texture('pore'),bumpScale:.0026})
    mesh(model,shape.geometry,m)
    nail(model,shape,-.587,.546,-.818,.575)
    for(const args of shape.nails)nail(model,shape,...args,-1)
    if(models.size>=5)models.delete(models.keys().next().value)
    models.set(key,model)
  }
  hand.add(models.get(key).clone(true))
  wardrobe(hand,year,sleeve,cord)
  return group
}
