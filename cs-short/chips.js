import * as T from 'three'
import { V, step, rng, add, mat, glow, group, mesh, box, cylinder, torus, canvas, halo, spot, setup } from './kit.js'

// Concept diagram only. The stationary sockets show physical slots, the floating
// gold and blue tokens show virtual qubits. Reassign the slots, keep the graph.
function boardMap(){
  const rand=rng(567)
  return canvas(2048,2048,(g,w,h)=>{
    g.fillStyle='#0a1c25';g.fillRect(0,0,w,h)
    for(let i=0;i<16500;i++){
      g.fillStyle=rand()>.45?'#25414a2a':'#040c1188'
      g.fillRect(rand()*w,rand()*h,rand()*16,rand()*4)
    }
    g.translate(w/2,h/2)
    for(let side=0;side<4;side++){
      g.rotate(Math.PI/2)
      for(let i=-37;i<=37;i++){
        let x=i*11+4,y=72+Math.floor(rand()*26)*8
        let z=(Math.sign(i)||1)*(Math.round(rand()*10)+4)*5
        g.beginPath();g.moveTo(x,y);g.lineTo(x,y+92);g.lineTo(x+z,y+92+Math.abs(z))
        g.lineTo(x+z,y+248+Math.abs(z));g.lineTo(x+z*2,y+248+2*Math.abs(z))
        g.lineTo(x+z*2,y+550);g.lineWidth=4
        g.strokeStyle=rand()>.88?'#6b5940':'#163742';g.stroke()
        g.fillStyle='#99744b';g.beginPath();g.arc(x,y,4,0,Math.PI*2);g.fill()
      }
    }
  })
}

function repeat(p,geometry,material,list){
  const instance=new T.InstancedMesh(geometry,material,list.length)
  list.forEach(([x,y,z,a=0],i)=>instance.setMatrixAt(i,new T.Matrix4().makeRotationY(a).setPosition(x,y,z)))
  p.add(instance)
}

export function create(id,env){
  const {scene,camera,eye}=setup(env,33.5,'#04101b',.22)
  scene.fog.density=.031
  const base=group(scene)
  const brass=mat('#ebaf62',.81,.25), iron=mat('#52687d',.82,.29)
  const dark=mat('#0b1c2b',.48,.29),ceramic=mat('#1c303f',.45,.43)
  const amber='#ffb754', aqua='#58edff'
  const map=boardMap()
  box(base,mat('#ffffff',.28,.48,{map,bumpMap:map,bumpScale:.026}),0,-.3,0,24,.5,24)
  const pins=[],posts=[],solder=[]
  const sockets=[-3.41,-1.96,1.96,3.41]
  for(const side of [-1,1]){
    const x=side*2.685
    box(base,dark,x,.04,0,4.19,.23,5.03,.1)
    box(base,iron,x,.178,0,4.1,.09,4.96,.042)
    box(base,brass,x,.248,0,3.93,.08,4.8,.04)
    box(base,dark,x,.32,0,3.86,.12,4.72,.06)
    box(base,ceramic,x,.395,0,3.51,.09,4.43,.04)
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2,l=i%2?2.06:2.5
      for(let k=i%2?-20:-16;k<=(i%2?20:16);k++){
        const dx=k*.111
        pins.push([x+Math.cos(a)*dx+Math.sin(a)*l,.044,Math.cos(a)*l-Math.sin(a)*dx,a])
      }
    }
    for(const c of [-1,1])for(const r of [-1,1]){
      cylinder(base,iron,x+c*1.81,.41,r*2.21,.092,.075)
      const slot=box(base,dark,x+c*1.81,.454,r*2.21,.137,.015,.024)
      slot.rotation.y=c*r*.6
      for(let j=0;j<12;j++)posts.push([x+c*(2.64+j*.25),.12,r*3.17])
    }
    for(let k=-7;k<=7;k++)for(const d of [-1,1]){
      const a=x+1.55*d,z=.26*k
      solder.push([a,.45,z])
      box(base,iron,a-d*.13,.442,z,.24,.009,.021)
    }
    for(const z of [-3.05,3.05])for(let n=-6;n<=6;n++){
      const cx=x+n*.26
      box(base,ceramic,cx,.1,z,.14,.27,.34)
      for(const end of [-1,1])solder.push([cx,.22,z+end*.143])
    }
  }
  repeat(base,new T.BoxGeometry(.063,.174,.44),brass,pins)
  repeat(base,new T.BoxGeometry(.16,.32,.38),dark,posts)
  repeat(base,new T.BoxGeometry(.09,.05,.082),brass,solder)
  for(const x of sockets)for(const z of [-1.36,0,1.36]){
    cylinder(base,dark,x,.455,z,.56,.045)
    torus(base,brass,x,.485,z,.503,.016,'y')
    torus(base,iron,x,.486,z,.369,.012,'y')
    cylinder(base,iron,x,.494,z,.19,.028)
  }
  const tokens=[],pairs=[]
  for(let row=0;row<3;row++)for(const side of [-1,1]){
    const z=(row-1)*1.36
    const color=side===-1?amber:aqua
    const light=glow(color)
    const token=(x)=>{
      const node=group(scene,x,.735,z)
      cylinder(node,dark,0,0,0,.32,.083)
      torus(node,light,0,.04,0,.298,.022,'y')
      mesh(node,new T.OctahedronGeometry(.206,0),light,0,.168,0)
      halo(node,0,.16,0,color,1.23,.64)
      return node
    }
    const fixed=token(side*3.41), moving=token(-side*1.96)
    tokens.push({side,row,moving})
    const line=new T.Mesh(new T.BufferGeometry(),glow(color,.85))
    scene.add(line)
    const pulse=group(scene)
    mesh(pulse,new T.SphereGeometry(.082,12,8),glow('#fff8ec'))
    halo(pulse,0,0,0,color,1.14,.89)
    pairs.push({side,row,fixed,moving,line,pulse})
  }
  // A thin secondary link remains between the modules after remapping.
  const bridge=new T.Mesh(new T.BufferGeometry(),glow('#a9cddd',.68))
  scene.add(bridge)
  const pulse=group(scene)
  mesh(pulse,new T.SphereGeometry(.065,12,8),glow('#d2f3ff'))
  halo(pulse,0,0,0,'#8ef3ff',.82,.65)
  function arc(line,a,b,dx,dy,dz,width){
    const start=a.position.clone().add(V(0,.18,0)),end=b.position.clone().add(V(0,.18,0))
    const apex=start.clone().lerp(end,.5).add(V(dx,dy,dz))
    const path=new T.QuadraticBezierCurve3(start,apex,end)
    line.geometry.dispose()
    line.geometry=new T.TubeGeometry(path,28,width,6,false)
    return path
  }
  spot(scene,[5,6,-5],[3,0,0],0x6dc6ff,285,.9)
  spot(scene,[-5,5,3],[-3,.2,0],0xffcd85,145,.85)
  spot(scene,[-1,7,-6],[0,0,0],0x83cced,155,1)
  const source=add(scene,new T.PointLight(0x60caff,5,6),0,2,3)
  return {scene,camera,update(u,sec){
    const reorganize=step(.27,.69,u)
    for(const {side,row,moving} of tokens){
      const k=step(.281+row*.077,.525+row*.077,u),s=Math.sin(k*Math.PI)
      moving.position.set(side*1.96*(2*k-1),.735+s*(.98-.45*side),(row-1)*1.36+side*.46*s)
    }
    for(const {side,row,fixed,moving,line,pulse} of pairs){
      const k=step(.281+row*.077,.525+row*.077,u)
      const path=arc(line,fixed,moving,0,.74+(1-k)*(.68-.43*side),side*(.81-.69*k),.024)
      const t=sec*.84+row*.23+(side>0?.36:0)
      pulse.position.copy(path.getPoint(t%1))
      pulse.scale.setScalar((1-.64*k)*Math.sin((t%1)*Math.PI)**.4)
    }
    const keep=arc(bridge,pairs[2].moving,pairs[3].moving,0,1.35,.36,.016)
    pulse.position.copy(keep.getPoint((sec*.61)%1))
    source.position.x=2.8-6*u
    eye([-3.3+5.95*u,6.7+3.75*step(.02,.84,u),9.2-2.3*reorganize],
        [-.85+.61*u,.45,.09],-.057+.076*u)
  }}
}
