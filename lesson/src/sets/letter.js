// Noto Serif SC 的少量标题字形轮廓。单位为米，字面朝 −Y。
import * as T from 'three'
import letters from './type.js'
export function label(text,w,h,color=0x232428){
 const pts=[],ix=[],arr=[...String(text)]
 const advance=c=>c.charCodeAt(0)>256?1:'.:+-'.includes(c)?.48:.68
 const scale=w/arr.reduce((s,c)=>s+advance(c),0)
 let x=-w/2
 for(const c of arr){
  const width=scale*advance(c),lumps=letters[c]
  if(!lumps){if(c!==' ')console.warn('字形未收录',c);x+=width;continue}
  let min=Infinity,max=-Infinity
  for(const [v] of lumps)for(let j=0;j<v.length;j+=2){min=Math.min(min,v[j]);max=Math.max(max,v[j])}
  for(const [v,ends,tri] of lumps){
   const start=pts.length/3,n=v.length/2
   for(let j=0;j<v.length;j+=2)pts.push(x+width*.5+(v[j]-(max+min)*.5)*Math.min(width*.91/(max-min||1),scale*.00108),0,(v[j+1]-(advance(c)<1?370:390))*h*.00104)
   ix.push(...tri.map(i=>i+start))
   if(h>.085){
    const d=Math.min(h*.039,.023)
    for(let i=0;i<n;i++)pts.push(pts[(start+i)*3],d,pts[(start+i)*3+2])
    for(let i=0;i<tri.length;i+=3)ix.push(start+n+tri[i+2],start+n+tri[i+1],start+n+tri[i])
    let first=0
    for(const end of ends){for(let i=first;i<end;i++){
     let a=i+start,b=(i===end-1?first:i+1)+start; ix.push(a,a+n,b,b,b+n,a+n)
    }first=end}
   }
  }
  x+=width
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals()
 const o=new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.62,flatShading:true}));o.name=String(text);return o
}
