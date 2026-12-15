// SPDX-License-Identifier: MIT
// Alternate staging. Only fictional ensemble roles from the procedural actor generator.
;(()=>{
const {T,reels,sets,figure,bindMotion,makeGuide,makePerson,height,shade}=extras
const {sin,cos,PI}=Math
const clamp=u=>Math.max(0,Math.min(1,u)),ease=u=>clamp(u)**2*(3-2*clamp(u))
const cache=new Map()
// Several automatically scattered tree instances sit on the stair landing and
// library walkway. Exclude them locally from the two photo setups.
const culled=new T.Matrix4().makeScale(1e-6,1e-6,1e-6).setPosition(0,0,-40)
for(const obj of river.engine.scene.children){
 if(!obj.isInstancedMesh || obj.frustumCulled || obj.instanceMatrix.usage!==T.DynamicDrawUsage)continue
 const set=obj.setMatrixAt
 obj.setMatrixAt=function(i,m){
   const x=m.elements[12],y=m.elements[13]
   const obstruction=window.clearWalkway&&((x>-24.5&&x< -12&&y> -66&&y< -52)||(x>86&&x<102&&y>90&&y<120))
   return set.call(this,i,obstruction?culled:m)
 }
}
const modern=[0x8c2946,0x264f68,0xf1ddbe,0x9e4227,0xf4efe3,0x1c373c,0x327596,0xe3a93b,0x414058,0x58766f,0xb66d72,0x7f4062,0x356960,0x96a2aa]
function replace(node,opts){
 const next=figure({...opts,name:node.name})
 const g=node.parent
 g.remove(node);g.add(next);next.position.copy(node.position);next.rotation.copy(node.rotation)
 return next
}
function matches(root,f){
 const list=[];root.traverse(obj=>{if(f(obj))list.push(obj)})
 return list
}
function cohort(root,reunion,posed){
 const host={name:'回头招手的同学',seed:154,age:22,sex:'m',hair:'side',height:1.746,style:'shirt',coat:0xb83235,shirt:0xf8e9d3,pants:0x23314a,
     yaw:-.05,pitch:-.01,smile:.73,mouth:.06,detail:2}

 // Three separate brass letters are present on the 1955 set only.
 const letters=matches(root,o=>Math.abs(o.position.y-1.405)<1e-5&&Math.abs(o.position.z-4.405)<1e-5)
 if(letters.length!==3)throw Error('Expected three original glyphs, found '+letters.length)
 letters.forEach(o=>o.parent.remove(o))
 const actors=matches(root,o=>o.userData.figure)
 actors.forEach((o,j)=>{
   const opt=o.userData.motion,front=j<8
   const age=reunion?opt.age+35:front?37+(j*3)%21:21+j%4
   const sex=reunion?opt.sex:(j%3===1||[2,6,19,36,33].includes(j)?'f':opt.sex)
   const hair=sex==='f'?['bob','wave','bun','bob'][j%4]:age>=62?['recede','side','bald'][j%3]:j%3?'side':'short'
   const col=modern[(reunion?(j+2)*3+Math.floor(j/9):j*5+Math.floor(j/7)*3+8)%modern.length]
   const actor=replace(o,{...opt,age,hair,sex,style:reunion?(j%3===2?'shirt':'coat'):(front?'coat':sex==='f'?'blouse':'shirt'),
     gray:reunion?.28+.41*(.5+.5*sin(j*338)):front?.14:0,
     seed:opt.seed+(reunion?0:365),coat:reunion&&j%4?new T.Color(col).multiplyScalar(.6).getHex():col,
     pants:j%3===1?0x504b43:0x293446,shirt:j%3?0xf4e3c6:0x9fbbdc,
     glasses:(reunion&&j%4===0)||j%7===2?'square':false,smile:.36+.24*cos(j*3.22),
     yaw:.071*sin(j*6.2),lean:reunion?.04+.018*cos(j):.013,detail:front?1:0
   })
   if(!reunion&&[3,15].includes(j)){
     if(!posed)actor.parent.remove(actor)
     else if(j===3)replace(actor,{...opt,age:22,sex:'f',hair:'wave',seed:327,style:'blouse',coat:0x456270,shirt:0xeff0ed,pants:0x30354a,
       glasses:false,smile:.71,height:1.65,gray:0,detail:2})
     else replace(actor,{...host,name:'合影中的同学'})
   }
 })
 if(!reunion&&!posed){
   const friend=figure({...host,voice:'invite',R:[-.453,-.215,1.634],Rdir:[-.24,-.05,.96],Rgrip:'open',
     L:[.258,-.127,.858],Lgrip:'open',Ldir:[.25,-.12,-.74]})
   friend.position.set(.296,-1.316,0);friend.rotation.z=-.266
   friend.userData.extra=true
   bindMotion(friend,'welcome')
   root.add(friend)
 }
 return root
}
function chalkboard(set){
 // A rendered writing surface. No textbook scans or archival photographs.
 const c=document.createElement('canvas');c.width=2048;c.height=606
 const g=c.getContext('2d')
 const grad=g.createLinearGradient(0,0,c.width,0)
 grad.addColorStop(0,'#324441');grad.addColorStop(.4,'#2f4039');grad.addColorStop(1,'#202e28')
 g.fillStyle=grad;g.fillRect(0,0,2048,606)
 for(let i=1;i<1600;i++){
  g.fillStyle=i%3?'rgba(212,219,205,.027)':'rgba(23,26,11,.031)'
  g.fillRect((sin(i*56)*.5+.5)*2048,(sin(i*345.1)*.5+.5)*600,43+sin(i*7.371)*73,1+i%3)
 }
 const ink=(text,x,y,pt,col='#f3ead7')=>{
   g.font=pt+'px "Kaiti SC","STKaiti","Noto Serif CJK SC","Songti SC",serif';g.fillStyle=col
   for(const [i,ch] of [...text].entries())g.fillText(ch,x+i*(pt+6),y+sin(i*3.94+y)*2.4)
 }
 ink('中国古代文论选',112,147,72,'#f2d999')
 ink('《诗经》',123,292,74)
 ink('风　雅　颂',187,439,60)
 ink('关关雎鸠，在河之洲。',1111,204,68)
 ink('窈窕淑女，君子好逑。',1111,334,68)
 ink('《周南·关雎》',1440,481,54,'#f2d999')
 const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c)})
 m.toneMapped=false
 const board=new T.Mesh(new T.PlaneGeometry(5.69,1.68),m)
 board.position.set(0,.763,1.722);board.rotation.x=PI/2
 set.scene.add(board)
}
function classroom(root){
 const cast=matches(root,o=>o.userData.figure)
 const tones=[0xbdb18d,0x888d7e,0xab835c,0x48575b,0x857d73,0x38475e]
 for(const [j,o] of cast.entries()){
   const opt=o.userData.motion
   if(opt.pose==='sit'){
     const f=j%3===1||j%3===0
     replace(o,{...opt,age:20+j%3,sex:f?'f':'m',hair:f?j%2?'braid':'bob':j%2?'short':'side',gray:0,glasses:false,
       coat:tones[j%6],style:j%4?'shirt':'mao',height:f?1.605:1.70,yaw:.08*sin(6.5*j),detail:1})
   }else{
     // Generic teaching role, with no portrait likeness.
     const actor=replace(o,{age:39,sex:'m',hair:'side',style:'mao',seed:1511,height:1.69,coat:0x414b4d,pants:0x373736,detail:1,
       smile:.04,pitch:-.04,yaw:.16,R:[-.112,-.32,1.1],Rgrip:'hold',Rdir:[.96,.12,.18],
       L:[.499,-.132,1.316],Ldir:[.94,.07,.35],Lgrip:'open',mouth:.33})
     actor.position.x=-.05;actor.rotation.z=.039
     const card=new T.Mesh(new T.BoxGeometry(.197,.012,.116),new T.MeshStandardMaterial({color:0xede1bf}))
     card.position.set(-.139,-.30,1.128);card.rotation.x=-.3;root.add(card)
   }
 }
 const album=matches(root,o=>o.name.includes('翻拍教材'))
 for(const o of album)o.parent.remove(o)
 return root
}
function recreate(name,id){
 const row=reels.find(r=>r.id===id),build=row.group
 try{
   row.group=(...args)=>name==='lesson61'?classroom(build(...args)):cohort(build(false),name==='reunion90',name==='posed')
   const set=sets(false).get(id)
   if(name==='lesson61')chalkboard(set)
   if(name==='invite'){
     const friend=set.scene.getObjectByName('回头招手的同学')
     set.greet=bindMotion(friend,'welcome')
     set.host=hostMotion(friend)
   }
   return set
 }finally{row.group=build}
}
window.indoor=(name,id,p,sec,shift)=>{
 if(!['lesson61','reunion90','invite','posed'].includes(name))return river.art.kit.get(id).sync(p,sec+shift)
 if(!cache.has(name))cache.set(name,recreate(name,id))
 const set=cache.get(name),layer=set.sync(p,sec+shift)

 if(set.greet){
   set.greet(sec)
   set.host(sec)
 }
 return layer
}

})()
