// A walk across the gate axis. Positions are local ENU metres. FOV is vertical.
// Camera and actor phase share a time base, including across era boundaries.
import {height} from '../heights.js'
export const duration=96, starts=[0,6,16,26,36,48,60,72], eras=[2026,1930,1951,1965,1984,1995,2015,2026]
const {sin,cos,PI,hypot,atan2}=Math
export const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const mix=(a,b,u)=>a+(b-a)*u
export const span=(t,a,b)=>ease((t-a)/(b-a))
function keys(t,rows){
 let i=1
 while(i<rows.length-1 && rows[i][0]<t)i++
 const a=rows[i-1],b=rows[i],u=span(t,a[0],b[0])
 return a.slice(1).map((v,j)=>mix(v,b[j+1],u))
}
export function point(x,y,h,u,v){
 return [x+u*cos(h)+v*sin(h),y+u*sin(h)-v*cos(h)]
}
const west=-PI+.286,back=-PI+.2613,school=[398.47,90.55,west]
export function frameAt(t){
  const idx=starts.findLastIndex(x=>x<=t),year=eras[idx]
  let distance=(t+2)*1.27
  let line=school,along=-26+(t-2.58)*1.27,across=0,turn=0,visible=true,look=year
  let arm=0,bob=.007,az=0,range=3.3,lift=1.45,aim=1.30,shift=0,fov=34,rack=0
  let atmosphere=[.0,.66,.29,.25,.05,.12,.04,.0][idx],aperture=1
  // The camera follows at shoulder height. Positive azimuth moves to the guide's right.
  if(t<2.583333){
   return {t,idx,year,x:437.36-t*.36,y:102.68+t*.18,z:1.76-.08*t,yaw:PI/2-west-.018,pitch:.110,fov:28,focus:1/mix(1/5,1/36,span(t,.6,1.18)),aperture:1.45,atmosphere,hero:{x:424,y:98,z:.08,heading:west,turn:0,distance,look,visible:false}}
  }
  if(t<53.75){
   if(year===1930)across=-20
   turn=span(t,2.75,3.72)*(1-span(t,4.53,5.53))+.72*span(t,22.57,23.82)*(1-span(t,24.22,25.5))
   // t, distance to actor, azimuth, eye height, aim height, eye line offset, field, focus bias
   ;[range,az,lift,aim,shift,fov,rack]=keys(t,[
    [2.58,2.84,.44,1.47,1.55,.17,35,0],
    [4.4,1.90,.36,1.55,1.48,.135,31,0],
    [6.0,1.11,.04,1.13,1.04,.014,28,-.22],
    [8.55,3.38,-.067,1.37,1.74,.137,36,5.9],
    [11.3,4.01,-.078,1.46,1.85,.177,34,9.9],
    [14.11,2.54,.08,1.41,1.46,.168,36,0],
    [16.2,2.76,.26,1.39,1.868,.171,39,1.3],
    [19.53,3.84,.052,1.30,1.46,.082,39,3.8],
    [22.69,2.82,.246,1.385,1.38,.131,35,0],
    [24.45,2.04,.623,1.47,1.493,.113,30,0],
    [26.1,1.14,.12,.983,.954,-.033,29,-.18],
    [29.32,2.34,.195,1.41,1.434,.164,34,0],
    [32.1,3.92,.045,1.47,1.2,.147,33,1.2],
    [34.97,3.43,-.24,.68,.97,-.132,35,0],
    [36.85,3.47,-.226,.62,.944,-.124,35,0],
    [39,3.60,-.12,.77,.95,-.096,36,2.7],
    [41.42,3.60,.032,1.04,1.021,.154,36,0],
    [44.4,2.54,1.572,1.13,1.246,.164,34,0],
    [47.36,4.32,PI+.035,1.10,1.79,-.156,29,22],
    [49.73,4.32,PI+.035,1.10,1.79,-.156,29,22],
    [53.75,2.82,PI-.6,1.39,1.46,-.145,31,0]
   ])
   aperture+=.86*span(t,5.14,5.66)*(1-span(t,6.42,7.1))
  }else if(t<62){
   line=[398.47,90.55,-PI+.2834];along=112+(t-53.75)*1.27;across=1.84
   ;[range,az,lift,aim,shift,fov,rack]=keys(t,[
    [53.75,2.37,.61,1.48,1.49,.137,34,0],[57.8,3.45,.29,1.395,1.23,.18,36,2.2],[60.4,2.72,.15,1.39,1.35,.14,34,0],[62,2.50,.11,1.45,1.45,.15,34,0]])
   turn=.54*span(t,55.54,56.81)*(1-span(t,57.4,58.8))
  }else if(t<69.5){
   line=[42.083,-10.3725,-PI+.20945];along=-9.6+(t-62)*1.27;across=2.08
   ;[range,az,lift,aim,shift,fov,rack]=keys(t,[
    [62,3.1,-.14,1.54,1.31,-.11,34,0],[64,2.6,-.19,1.48,1.45,-.08,33,2.3],
    [66.34,2.4,.28,1.9,1.49,1.55,39,15],[67.45,2.65,.24,1.88,1.51,1.64,39,14],[69.5,2.78,.17,1.42,1.29,-.15,34,0]])
  }else if(t<84){
   line=[-159.629,63.292,back];along=-23.56+(t-69.5)*1.27;across=-.67
   turn=.76*span(t,77,78.66)*(1-span(t,80.2,82.76))
   ;[range,az,lift,aim,shift,fov,rack]=keys(t,[
    [69.5,2.51,.12,1.415,1.36,-.145,34,0],[71.6,2.17,.15,1.32,1.277,-.164,33,0],[73.9,3.58,.159,1.32,1.86,-.15,39,18],
    [76.7,4.55,.163,1.41,1.93,-.10,39,16],[79.4,2.04,.52,1.51,1.49,.153,31,0],
    [81.57,2.96,.35,1.38,1.43,.134,35,3],[84,1.03,.07,1.0,1.006,.015,28,-.19]])
  }else{
   look=2027;along=-25.05+(t-84)*1.27
   turn=span(t,86.9,88.63)*(1-span(t,89.90,91.32))
   ;[range,az,lift,aim,shift,fov,rack]=keys(t,[
    [84,1.03,.07,1.0,1.006,.015,28,-.19],[86.42,3.0,.11,1.32,1.605,.15,36,4.3],[89.5,1.93,.39,1.55,1.451,.126,31,0],
    [91.45,3.19,.19,1.41,1.55,.11,37,2],[96,6.84,.03,1.34,2.35,0,40,11]])
  }
  const heading=line[2], [hx,hy]=point(...line,along,across)
  const hz=height(hx,hy)+.003+((year>=2021&&hx>399)?.012:0)
  const step=distance*4.36
  const [x,y]=point(hx,hy,heading,-range*cos(az),range*sin(az)+.012*sin(step))
  const z=height(x,y)+lift+bob*sin(2*step)
  let yaw=PI/2-heading-az+shift
  const pitch=atan2(aim+hz-z,range)
  return {t,idx,year,x,y,z,yaw,pitch,fov,focus:range+rack,atmosphere,aperture,hero:{x:hx,y:hy,z:hz,heading,distance,turn,look,visible}}
}
