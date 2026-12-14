// Campus space is in metres. The line joins chapters in narrative order.
// Water and path traces give modern orientation, not surveyed historic routes.
export function makeChart(container,{atlas=[],water=[],eras={},paths=[],newSite,stops,onSelect,mini=false,showYear=true}){
 const node=(name,css,parent=container)=>{
   const el=document.createElement(name)
   el.style.cssText=css
   parent.append(el)
   return el
 }
 const root=node('div','position:relative;width:100%;height:100%;isolation:isolate;overflow:hidden;user-select:none;pointer-events:none')
 const layer=node('canvas','position:absolute;inset:0;width:100%;height:100%;pointer-events:none',root)
 layer.setAttribute('aria-hidden','true')
 const ctx=layer.getContext('2d')
 const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
 const chart='#0d2225',gold='#f2cd90',light='#fff4dc',ice='#9ae9eb'
 const pi=Math.PI,turn=2*pi
 let W=0,H=0,scale=1,year,chapter=-1,over=-1,pointer=-1,focused=-1,camera
 const x0=Math.min(-328,...stops.map(s=>s.x-94)),x1=Math.max(497,...stops.map(s=>s.x+94))
 const y0=Math.min(-234,...stops.map(s=>s.y-70)),y1=Math.max(290,...stops.map(s=>s.y+68))
 const X=x=>W/2+scale*(x-(x0+x1)/2),Y=y=>H/2-scale*(y-(y0+y1)/2)
 const arrowSize=mini?33:68
 const arrow=node('div','position:absolute;pointer-events:none;left:0;top:0;height:'+arrowSize+'px;width:'+arrowSize+'px;will-change:transform',root)
 const glyph=node('canvas','width:100%;height:100%',arrow)
 glyph.width=glyph.height=arrowSize*3
 {
   const c=glyph.getContext('2d')
   c.scale(3,3);c.translate(arrowSize/2,arrowSize/2)
   const r=arrowSize*.50,g=c.createRadialGradient(0,0,0,0,0,r)
   g.addColorStop(0,'#bdffff');g.addColorStop(.55,'#55ebecd4');g.addColorStop(1,'#59eff533')
   c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-2.13,-1.012);c.closePath();c.fillStyle=g;c.fill()
   for(const [radius,fill] of [[mini?4:6,chart],[mini?3:4.5,'#edffff'],[mini?2:3,'#4ec8ca']]){
     c.beginPath();c.arc(0,0,radius,0,turn);c.fillStyle=fill;c.fill()
   }
 }
 // Circular hit areas remain independent of depth, zoom and display pixel ratio.
 const marks=mini?[]:stops.map(({name,year},i)=>{
   const button=node('button','display:grid;place-items:center;position:absolute;padding:0;transform:translate(-50%,-50%);background:none;border:none;pointer-events:auto;cursor:pointer;touch-action:manipulation;border-radius:50%;letter-spacing:0;text-shadow:none',root)
   button.type='button';button.title=(i+1)+'　'+year+' · '+name;button.setAttribute('aria-label',button.title)
   const b=node('span','display:grid;place-items:center;box-sizing:border-box;border-radius:50%;border:1px solid;letter-spacing:0;transition:background .15s,box-shadow .15s;pointer-events:none',button)
   b.textContent=String(i+1).padStart(2,'0')
   button.onclick=()=>onSelect?.(i)
   button.onpointerenter=()=>{pointer=i;paint()}
   button.onpointerleave=()=>{pointer=-1;paint()}
   button.onfocus=()=>{if(button.matches(':focus-visible')){focused=i;paint()}}
   button.onblur=()=>{focused=-1;paint()}
   return [button,b]
 })
 function path(points,fill,line,width,close=false){
   ctx.beginPath()
   for(const [x,y] of points)ctx.lineTo(X(x),Y(y))
   if(close)ctx.closePath()
   if(fill){ctx.fillStyle=fill;ctx.fill()}
   if(line){ctx.strokeStyle=line;ctx.lineWidth=width;ctx.stroke()}
 }
 function dot(x,y,r,c){
   ctx.beginPath();ctx.arc(x,y,r,0,turn);ctx.fillStyle=c;ctx.fill()
 }
 function paint(){
   if(!W||!H||!year)return
   ctx.clearRect(0,0,W,H)
   ctx.lineCap=ctx.lineJoin='round'
   const small=W<455,radius=mini?2:small?10:12
   const font=small?10:12
   const highlight=pointer>=0?pointer:focused>=0?focused:over>=0?over:chapter
   if(!mini){
     const wash=ctx.createRadialGradient(W*.48,H*.51,0,W*.48,H*.51,Math.max(W,H)*.59)
     wash.addColorStop(0,'#31595673');wash.addColorStop(1,'#122e3100');ctx.fillStyle=wash;ctx.fillRect(0,0,W,H)
     for(let x=-800;x<=850;x+=100)for(let y=-600;y<=750;y+=100){
        const u=X(x),v=Y(y)
        ctx.fillStyle='#aad2ca30'
        ctx.fillRect(u-2,v-.45,4,.9);ctx.fillRect(u-.45,v-2,.9,4)
     }
     for(const line of paths)path(line,null,'#58817b4b',Math.max(1,scale*3))
   }
   for(const a of water){
     if(!mini)path(a,null,'#37656769',6*scale,true)
     path(a,mini?'#4b969d':'#28646e',mini?'#72c8c9':'#68abd1a8',mini?.65:1,true)
   }
   // The historical visibility filter matches the campus renderer.
   for(const item of atlas){
     if(!item.poly?.length||!(eras[item.key]?.includes(year)??(item.age<=year)))continue
     if(year>=2026&&newSite?.remove?.includes(item.key))continue
     if(mini&&!item.known&&!item.tag&&item.poly.length<9)continue
     path(item.poly,item.known?'#71908a':'#486560b3',mini?null:item.known?'#c7d0b9bd':'#96a99d7d',.72,true)
   }
   if(year>=2026&&newSite?.footprint)path(newSite.footprint,'#71908a','#c7d0b9bd',.72,true)
   if(year>=1951)path([[398,90],[220,38],[121,9],[42,-11],[16,-16],[-145,-59]],null,'#c6cfbd69',Math.max(1,scale*5))
   const nodes=stops.map((s,i)=>({a:X(s.x),b:Y(s.y),x:X(s.x),y:Y(s.y),i,name:s.name}))
   if(!mini){
     // Gently separate coincident points, e.g. two very different gates in the same place.
     const gap=radius*2+(small?7:11)
     for(let t=0;t<15;t++)for(const a of nodes)for(const b of nodes.slice(a.i+1)){
       let dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)
       if(len>=gap)continue
       if(len<gap*.18){dx=0;dy=1;len=1}
       const k=(gap-len)*.51/len
       a.x-=dx*k;a.y-=dy*k;b.x+=dx*k;b.y+=dy*k
     }
   }
   // Distinct chapter arcs, not a footpath. Dashed means still ahead.
   const route=[]
   for(let i=1;i<nodes.length;i++){
     const a=nodes[i-1],b=nodes[i],dx=b.x-a.x,dy=b.y-a.y
     const bend=Math.min(.13,36/Math.max(1,Math.hypot(dx,dy)))*(i%2?1:-1)
     if(!mini)for(let n=1;n<48;n++){
       const u=n/48,q=2*bend*u*(1-u)
       route.push([a.x+dx*u-dy*q,a.y+dy*u+dx*q])
     }
     ctx.beginPath();ctx.moveTo(a.x,a.y)
     ctx.quadraticCurveTo((a.x+b.x)/2-dy*bend,(a.y+b.y)/2+dx*bend,b.x,b.y)
     ctx.lineWidth=mini?.93:1.48;ctx.strokeStyle=i<=chapter?gold:mini?'#f5e0bda8':'#e6cfabc4'
     if(i>chapter)ctx.setLineDash(mini?[2,2]:[3,4])
     ctx.stroke();ctx.setLineDash([])
   }
   if(mini){
     for(const a of nodes)dot(a.x,a.y,a.i===chapter?2.5:1.45,a.i===chapter?light:a.i<chapter?gold:'#f3daaacd')
     return
   }
   const blocked=[]
   for(const a of nodes){
     const {x,y,i}=a,sel=i===chapter,high=i===highlight
     const [btn,b]=marks[i]
     btn.style.left=x+'px';btn.style.top=y+'px'
     btn.style.width=btn.style.height=(radius*2+(small?7:12))+'px'
     btn.setAttribute('aria-current',sel?'step':'false')
     b.style.width=b.style.height=2*radius+'px'
     b.style.font='600 '+(small?10:11)+'px/1 Georgia,serif'
     b.style.background=high?light:sel?gold:'#112d30'
     b.style.color=high||sel?chart:gold
     b.style.borderColor=sel?light:high?light:gold
     b.style.boxShadow=sel||high?'0 0 0 4px #e9bd7145,0 1px 9px #01181888':'0 1px 5px #0518178c'
     if(Math.hypot(a.a-x,a.b-y)>radius+1)dot(a.a,a.b,1.5,gold)
     const R=radius+4
     blocked.push([x-R,y-R,x+R,y+R])
   }
   // Label layout is solved against chapter buttons and earlier labels at actual CSS size.
   ctx.textBaseline='middle';ctx.textAlign='center'
   function text(label,x,y,color,size=font,outline=3){
     ctx.font='500 '+size+'px "PingFang SC","Microsoft YaHei",sans-serif'
     ctx.lineWidth=outline;ctx.strokeStyle='#0d2225e8';ctx.strokeText(label,x,y)
     ctx.fillStyle=color;ctx.fillText(label,x,y)
   }
   const pad=small?15:23
   const m=small?50:100,l=scale*m
   ctx.fillStyle='#b3c9c3';ctx.fillRect(W-pad-l,H-pad,l,1)
   for(const x of [W-pad,W-pad-l])ctx.fillRect(x-.5,H-pad-3,1,4)
   text(m+' m',W-pad-l*.5,H-pad-11,'#c9d8d2',10)
   if(showYear)text(year+' 年楼宇',pad+34,H-pad-3,'#afc8bf',small?10:11)
   const n=W-pad-4
   text('N',n,pad,'#dceade',10)
   ctx.beginPath();ctx.moveTo(n,pad+7);ctx.lineTo(n+4,pad+22);ctx.lineTo(n,pad+19);ctx.lineTo(n-4,pad+22);ctx.closePath();ctx.fillStyle='#e5ebda';ctx.fill()
   blocked.push([W-pad-l-12,H-pad-20,W,H],[W-pad-18,0,W,pad+26])
   if(showYear)blocked.push([0,H-pad-14,pad+78,H])
   const clear=([a,b,c,d])=>a>4&&b>3&&c<W-4&&d<H-3&&!blocked.some(([e,f,g,h])=>a<g&&b<h&&c>e&&d>f)
   for(const {x,y,name,i}of nodes){
     const w=font*name.length/2+3,h=font*.65+2
     const sign=x<W/2?-1:1,v=y<H/2?-1:1
     const choices=[[0,v],[sign,0],[-sign,0],[0,-v],[sign,v],[-sign,v],[sign,-v],[-sign,-v]]
     let score=Infinity,choice=null
     for(const [a,b] of choices){
       const d=radius+5
       const u=x+a*(d+w),z=y+b*(d+h)
       const rect=[u-w,z-h,u+w,z+h]
       if(!clear(rect))continue
       let hits=0
       for(const [px,py]of route)if(Math.abs(u-px)<w&&Math.abs(z-py)<h)hits++
       if(hits<score){score=hits;choice=[u,z,rect]}
       if(!hits)break
     }
     if(!choice)continue
     const [u,z,rect]=choice
     text(name,u,z,i===highlight?light:'#e6eddc',font)
     blocked.push(rect)
   }
   const riverY=183,riverX=-21
   const rx=X(riverX),ry=Y(riverY)
   if(clear([rx-10,ry-font*2,rx+10,ry+font*2])){
      ctx.save();ctx.translate(rx,ry);ctx.rotate(-.39)
      for(const [i,c]of [...'丽娃河'].entries())text(c,0,(i-1)*(font+3),ice,font)
      ctx.restore()
   }
 }
 function locate(){
   if(!camera||!W||!H)return
   const inset=mini?4:9,u=X(camera.x),v=Y(camera.y)
   const x=clamp(u,inset,W-inset),y=clamp(v,inset,H-inset)
   arrow.style.transform='translate3d('+(x-arrowSize/2)+'px,'+(y-arrowSize/2)+'px,0) rotate('+(camera.yaw||0)+'rad)'
   arrow.style.opacity=x!==u||y!==v?'.58':'1'
 }
 function layout(){
   const w=root.clientWidth,h=root.clientHeight,d=clamp(window.devicePixelRatio||1,1.75,3)
   if(!w||!h||w===W&&h===H&&layer.width===Math.round(w*d))return
   W=w;H=h
   const pad=mini?5:Math.min(W*.04,22)
   scale=Math.min((w-pad*2)/(x1-x0),(h-pad*2)/(y1-y0))
   layer.width=Math.round(w*d);layer.height=Math.round(h*d)
   ctx.setTransform(d,0,0,d,0,0)
   paint();locate()
 }
 const ro=new ResizeObserver(layout)
 ro.observe(root)
 layout()
 function update(p,idx,hover=-1){
   const dirty=p.year!==year||chapter!==idx||hover!==over
   camera=p;year=p.year;chapter=idx;over=hover
   if(dirty)paint()
   locate()
 }
 return {update,dispose(){ro.disconnect();root.remove()}}
}
