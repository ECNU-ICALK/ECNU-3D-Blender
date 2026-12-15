// SPDX-License-Identifier: MIT
// A linen album over a desk. The leaf is bent by integrating its tangents,
// keeping the paper's arc length constant throughout the turn.
import * as T from 'three'
import {box,plane,canvas,step,rng} from './kit.js'
const W=6,H=4, PI=Math.PI, cw=2400,ch=1600
const flat=(color,props={})=>new T.MeshBasicMaterial({color,toneMapped:false,...props})
const mapped=(map,props={})=>flat('#fff',{map,...props})
function grain(g,w,h){
 const rand=rng(19900815)
 for(let i=0;i<55000;i++){
   g.fillStyle=i%3?'#51291212':'#fff9cc3d'
   g.fillRect(rand()*w,rand()*h,2+rand()*4,1.5)
 }
}
function bookcloth(){
 return canvas(512,512,(g,w,h)=>{
   g.fillStyle='#143d34';g.fillRect(0,0,w,h)
   for(let x=0;x<w;x+=3){
     g.fillStyle='#86b59a27';g.fillRect(x,0,1,h)
     for(let y=0;y<h;y+=7){g.fillStyle='#0a160f47';g.fillRect(x,y+(x%2)*4,2,4)}
   }
   grain(g,w,h)
 })
}
function marker(g,w,h){
 g.strokeStyle='#ad702d';g.lineWidth=3
 g.beginPath()
 for(const level of [0,13,40]){
   for(let k=-452;k<=452;k+=4){
     const y=h+level-95*(1-(k/452)**2)
     if(k===-452)g.moveTo(w+k,y);else g.lineTo(w+k,y)
   }
 }
 for(let k=-440;k<=440;k+=40){
   const y=h-95*(1-(k/452)**2)
   g.moveTo(w+k,y-48);g.lineTo(w+k,y+40)
 }
 g.stroke()
 for(let j=0;j<64;j++){
   let x=Math.sin(j*379)*410
   g.fillRect(w+x,h+69+(j%13)*7,55+(j%5)*9,3)
 }
}
function print(image,caption,reverse){
 return canvas(cw,ch,(g,w,h)=>{
   const paper=g.createLinearGradient(0,0,410,h)
   paper.addColorStop(0,'#f4ebd5');paper.addColorStop(.53,'#fdf3da');paper.addColorStop(1,'#e4d1b3')
   g.fillStyle=paper;g.fillRect(0,0,w,h)
   grain(g,w,h)
   g.lineWidth=2;g.strokeStyle='#9e713b99';g.strokeRect(94,58,w-188,h-116)
   g.lineWidth=5;g.strokeRect(107,71,w-214,h-142)
   g.font='600 90px "Kaiti SC","STKaiti","Songti SC",serif'
   g.textAlign='center';g.textBaseline='middle';g.fillStyle='#41372b'
   if(reverse){
     g.save();g.translate(1650,712);g.scale(.85,.85);marker(g,0,0)
     g.letterSpacing='14px';g.fillText('丽娃河的两岸',0,307);g.restore()
   }else{
     g.save()
     g.shadowBlur=18;g.shadowOffsetY=12;g.shadowColor='#1d0d0066'
     g.fillStyle='#fff8e9';g.fillRect(191,92,2018,1162);g.restore()
     if(image)g.drawImage(image,240,130,1920,1080)
     else{
       g.strokeStyle='#ab834e';g.lineWidth=3;g.strokeRect(240,130,1920,1080)
       g.font='600 104px "Kaiti SC","STKaiti","Songti SC",serif'
       g.fillStyle='#67472d';g.letterSpacing='8px';g.fillText('等一张毕业照',w/2,677)
       g.font='600 90px "Kaiti SC","STKaiti","Songti SC",serif'
     }
     for(let x of [-1,1])for(let y of [-1,1]){
       g.save();g.translate(1200+x*1012,674+y*586);g.scale(-x,-y)
       g.shadowBlur=12;g.shadowColor='#31190f66';g.fillStyle='#4f3a2c'
       g.beginPath();g.moveTo(0,0);g.lineTo(154,0);g.lineTo(0,154);g.closePath();g.fill()
       g.strokeStyle='#caa766';g.lineWidth=4;g.beginPath();g.moveTo(0,134);g.lineTo(134,0);g.stroke();g.restore()
     }
     g.fillStyle='#382d25';g.letterSpacing='3px'
     g.fillText(caption||'2026　数学馆前',1200,1386,2010)
     for(let x of [179,2221]){g.fillStyle='#ad7538';g.fillRect(x-9,1376,18,18)}
   }
   const gutter=g.createLinearGradient(0,0,308,0)
   gutter.addColorStop(0,'#49291aba');gutter.addColorStop(.34,'#56342238');gutter.addColorStop(1,'#6a502200')
   g.fillStyle=gutter;g.fillRect(0,0,308,h)
 })
}
function leaf(scene,front,back){
 const nx=72,ny=10
 const geometry=new T.PlaneGeometry(W,H,nx,ny)
 const {position,uv}=geometry.attributes
 const rgb=new T.BufferAttribute(new Float32Array(position.count*3),3)
 geometry.setAttribute('color',rgb)
 const a=new T.Mesh(geometry,mapped(front,{vertexColors:true}))
 const b=new T.Mesh(geometry,mapped(back,{vertexColors:true,side:T.BackSide}))
 a.frustumCulled=b.frustumCulled=false
 scene.add(a,b)
 return f=>{
   const curl=Math.sin(PI*f)
   for(let j=0;j<=ny;j++){
     let x=0,z=.039
     const v=2*j/ny-1
     for(let i=0;i<=nx;i++){
       const t=i/nx, k=j*(nx+1)+i
       const theta=f*PI+curl*(.76*(t-.5)+.17*v*t+.15*Math.sin(t*PI))
       if(i){x+=Math.cos(theta)*W/nx;z+=Math.sin(theta)*W/nx}
       const scale=.96-.48*Math.sin(theta)**2+.12*Math.sin(theta*2)
       rgb.setXYZ(k,scale,scale,scale)
       position.setXYZ(k,x,H*(uv.getY(k)-.5)+curl*.09*t*t,z)
     }
   }
   position.needsUpdate=rgb.needsUpdate=true
 }
}
export async function turn(photo,spec){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(24,1920/900,.035,90)
 const [prev,next]=await Promise.all([spec.prev,spec.blank?null:spec.next].map(d=>d?photo(d[0],d[1]):null))
 const desk=canvas(1200,720,(g,w,h)=>{
   const rand=rng(36);g.fillStyle='#5c3b28';g.fillRect(0,0,w,h)
   for(let j=0;j<2800;j++){
     const x=rand()*w,y=rand()*h
     g.fillStyle=j%2?'#1808073a':'#aa785825';g.fillRect(x,y,rand()*200,rand()*2)
   }
 })
 plane(scene,mapped(desk),0,0,-.34,24,14)
 box(scene,flat('#251812'),.06,-.057,-.33,12.35,4.42,.015)
 const back=print(null,null,true);back.repeat.x=-1;back.offset.x=1
 const left=spec.left ? print(await photo(spec.left[0],spec.left[1]),spec.left[2]) : print(null,null,true)
 for(const sign of [-1,1]){
   const x=sign*3
   box(scene,mapped(bookcloth()),x,0,-.254,6.24,4.32,.105,.042)
   box(scene,flat('#b19263'),x,0,-.199,6.1,4.17,.012)
   for(let i=0;i<10;i++)box(scene,flat(i%3?'#bc9e75':'#dac6a5'),x,0,-.18+.019*i,6.025-.002*i,4.05-i*.004,.019)
 }
 plane(scene,mapped(left),-3,0,.009,6,4)
 plane(scene,mapped(print(next,spec.blank?null:spec.next?.[2])),3,0,.009,6,4)
 const shadow=plane(scene,mapped(canvas(512,16,g=>{
    const s=g.createLinearGradient(0,0,512,0);s.addColorStop(0,'#210c03c5');s.addColorStop(.6,'#210c0399');s.addColorStop(1,'#210c0300');g.fillStyle=s;g.fillRect(0,0,512,16)
 }),{transparent:true,depthWrite:false}),3,0,.028,6,4)
 const turnLeaf=leaf(scene,print(prev,spec.prev?.[2]),back)
 // Render the photograph at native pixel scale when the lens meets the page.
 const near=next?plane(scene,mapped(new T.Texture(next)),3,.325,.018,4.8,2.7):null
 if(near){near.material.map.colorSpace=T.SRGBColorSpace;near.material.map.needsUpdate=true}
 box(scene,flat('#971f2a'),4.81,-2.1,-.11,.136,.765,.01)
 box(scene,flat('#7d6440'),.002,0,.063,.015,4.03,.03)
 const end=.018+2.25/(2*Math.tan(12*PI/180))
 return {scene,camera,update(u){
   const f=spec.left?step(.49,.63,u):step(.055,.495,u), z=spec.blank?0:step(.587,.97,u),q=1-z
   turnLeaf(f)
   const width=(1-step(.11,.38,u))*.98+.02
   shadow.scale.x=width;shadow.position.x=width*3
   shadow.material.opacity=.65*Math.sin(PI*f)
   if(spec.left){
    const x=step(.435,.81,u); camera.position.set(-1.2+2.5*x,-3.15+.64*u,14.8-4.43*x);camera.lookAt(.07+2.93*x,0,0);camera.rotateZ(.018-.034*u);return
   }
   if(near){const c=.93+.07*z;near.material.color.setRGB(c,c*.99+.01*z,c*.92+.08*z)}
   camera.position.set(3+q*(-2.4+.69*u),.325-q*(3.8-.7*u),end+q*(5.2-1.12*u))
   camera.lookAt(3-q*(1.24-.34*u),.325-q*.33,.018)
   camera.rotateZ(q*(.038-.063*u))
 }}
}
