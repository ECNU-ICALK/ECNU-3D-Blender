import { height } from './heights.js';
import { gateInfo } from './gate.js';
const {abs,min,max,cos,sin,hypot,floor}=Math;
import clearing from './new.json' with {type:'json'};
function inside(x,y,ring){
 let yes=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[j],[c,d]=ring[i];
  if((b>y)!=(d>y)&&x<(c-a)*(y-b)/(d-b)+a)yes=!yes
 }
 return yes
}
// Check active mesh epochs before filtering. Six shrub anchors land on the
// 1984 paving, while the nearby median is grass in the very same epochs.
const pavement=[[140.47,10.4],[75.53,-7.11],[339.03,68.33],[70.01,-8.19],[301.96,56.92],[237.80,38.44]]
// Project the crown vertices of each LOD onto the elevated road. Cap only
// trees whose upper leaves enter the slab. The underside is at model Z=7.99.
// Retain every trunk location, and preserve smaller historical instances.
const underDeck=[
 [404.94,207.74,0.62],[405.1,215.34,0.85],[405.1,223.6,0.82],[405.33,239.86,0.68],
 [406.43,250.68,0.79],[406.98,229.68,0.44],[409.38,217.88,0.86],[409.59,276.44,0.75],
 [410.04,247.41,0.6],[412.18,232.54,0.98],[415.63,287.27,0.65],[417.1,309.66,0.72],
 [421.35,308.56,0.61],[428.4,358.95,0.65],[430.64,161.65,0.62],[431.79,235.58,0.66],
 [431.8,372.58,0.73],[432.11,368.37,0.71],[432.37,260.75,0.61],[433.73,278.98,0.88],
 [434.19,386.12,0.77],[438.89,386.61,0.42],[447.95,217.41,0.55],[450.9,249.76,0.65],
 [451.23,366.08,0.67],[453.76,263.72,0.71],[455.0,65.95,0.63],[461.8,105.12,0.65],
 [474.17,-6.74,0.72],[476.71,-18.89,0.73],[479.18,485.14,0.43],[482.38,508.75,0.59],
 [482.42,-615.48,0.61],[485.37,497.79,0.52],[485.89,-618.51,0.64],[485.91,520.26,0.69],
 [486.12,-642.19,0.67],[486.31,-644.41,0.82],[487.09,-55.02,0.54],[487.33,-32.67,0.72],
 [488.23,-607.2,0.81],[489.64,-609.3,0.71],[490.5,-60.06,0.61],[490.6,-603.48,0.59],
 [490.94,-568.88,0.92],[492.19,-598.03,0.74],[494.12,-447.95,0.61],[494.45,-546.57,0.67],
 [495.2,-600.31,0.57],[496.25,-421.96,0.56],[498.22,-566.99,0.58],[498.23,-101.5,0.77],
 [498.94,-545.0,0.74],[499.86,-391.22,0.58],[499.99,-588.93,0.71],[500.03,-462.46,0.52],
 [501.04,-84.52,0.51],[501.21,-453.67,0.84],[501.26,-377.35,0.68],[501.56,-472.57,0.71],
 [501.58,-617.1,0.74],[502.04,-389.28,0.48],[502.1,-100.7,0.89],[502.17,-564.79,0.9],
 [502.64,-558.23,0.79],[505.27,-89.44,0.63],[506.48,-134.41,0.74],[506.66,-278.57,0.49],
 [507.42,-473.16,0.64],[507.98,-299.69,0.54],[508.09,-234.6,0.62],[508.36,-543.41,0.66],
 [508.74,-409.22,0.83],[508.79,-319.54,0.95],[509.51,-118.67,0.54],[509.55,-239.41,0.7],
 [509.58,-306.69,0.92],[509.93,-253.66,0.64],[510.07,-211.34,0.87],[510.58,-187.4,0.78],
 [510.98,-226.97,0.58],[511.22,-484.08,0.74],[513.41,-354.96,0.89],[513.74,-402.83,0.79],
 [513.99,-354.02,0.6],[514.87,-347.73,0.46],[515.36,-429.11,0.57],[515.99,-336.16,0.61],
 [516.72,-167.37,0.62],[518.94,-188.39,0.62],[519.02,-168.01,0.41],[520.33,-197.24,0.79],
 [520.51,-194.49,0.6],[520.59,-336.64,0.57],[525.0,-229.51,0.54],
]
const cell=(x,y)=>Math.round(x*100)*200000+Math.round(y*100)
const deckCells=new Map(underDeck.map(row=>[cell(row[0],row[1]),row]))
export function plantState(x,y,k,year){
 if(year>=2026&&y>385&&x<30&&inside(x,y,clearing.clear))return 0;
 if(k===2&&year>=1995&&x>69&&x<341&&y>-9&&y<69)
   for(const [a,b] of pavement)if(abs(x-a)<.018&&abs(y-b)<.018)return 0;
 const cap=k===0&&x>390&&year>=1995?deckCells.get(cell(x,y)):null
 const limit=cap&&abs(x-cap[0])<.018&&abs(y-cap[1])<.018?cap[2]:1
 if(year>=2021)return limit;
 let dx=x-398.47,dy=y-90.55,u=-.2821*dx+.9594*dy,v=-.9594*dx-.2821*dy;
 if(abs(u)<38&&v>-17&&v<7 || year<1951&&v<51&&v>=7&&u>-32&&u<2)return 0;
 const main=x>0&&x<400&&abs(y-.2915*x+25.7)<13;
 if(year>=1995)return min(limit,year>=2015?.96:year>=2005?.9:.78);
 if(k===2)return 0;
 const score=(.5+.5*sin(x*28.235+y*116.322))*182.43%1;
 if(year<1984 && x>-155&&x<0&&abs(y-.268*x+21.28)<21)return 0;
 if(year<1984 && x>270&&x<353&&abs(y-113)<45)return 0;
 if(year<1967 && x<10&&score>.28)return 0;
 if(main){
   if(year<1951&&score>.38 || abs(y-.2915*x+25.7)<4.1)return 0;
   return year<1960?.305:year<1970?.409:year<1980?.56:.69;
 }
 const age=(year-1930)/65;
 return score<.38+.55*age?.53+age*.34:0;
}
export function floorAt(x,y,year){
 if(x<-151&&year<2004)return .065;
 if(x>194&&x<230&&year<1947)return .065;
 if(x>16&&x<69&&year<1937)return .065;
 if(y>150&&year<2005)return .065;
 return height(x,y);
}
export function surface(data){
 const trees=new Map(), fence=new Map();
 const slot=(x,y)=>floor(x/4)+1000*floor(y/4);
 function plant(x,y,r,kind){
  let t=slot(x,y);
  if(!trees.has(t))trees.set(t,[]);
  trees.get(t).push([x,y,r,kind])
 }
 function open(x,y,yr){
  if(x<-329||y<-580||x>462||y>490)return false;
  if(yr>=2026&&y>385&&x<30&&inside(x,y,clearing.clear))return !inside(x,y,clearing.footprint);
  const ax=floor((x+370)*5),ay=floor((y+650)*5),k=ax+ay*4500;
  for(let i of [k,k-1,k+1,k-4500,k+4500])if(data[i]&&data[i]<=yr-1929)return false;
  if(yr<2021&&x>362&&x<443){
   if(!fence.has(yr))fence.set(yr,gateInfo(yr).blocks);
   for(const [a,b,w,d,r]of fence.get(yr)){
    const dx=x-a,dy=y-b;
    if(abs(dx*cos(r)+dy*sin(r))<w*.5+.22&&abs(dy*cos(r)-dx*sin(r))<d*.5+.22)return false;
   }
  }
  if(yr<1951&&hypot(x-310,y-113)<.36)return false;
  if(yr<2005&&((abs(y-313)<5&&x<-64&&x>-111)||(hypot(x-117.36,y-179.68)<5.7)))return false;
  if(yr<1947&&abs(x-212.41)<11&&abs((y-36.31)*.96-(x-212.41)*.2796)<4.36)return false;
  if(yr<1937&&abs(x-42)<18.45&&abs((y+10.37)*.978-(x-42)*.208)<4.42)return false;
  if(yr>=1956&&yr<1984&&x>-139&&x<0){
   let u=(x+109.95)*.966+(y+50.74)*.259,v=(y+50.74)*.966-(x+109.95)*.259;
   if(yr<1967&&abs(u-2)<9.34&&abs(v)<13.63||abs(u-(yr<1967?23:25))<(yr<1967?7.47:5.83)&&abs(v)<12.63)return false;
   if(abs(abs(u-59)-11.4)<10.18&&abs(abs(v)-5.2)<4.34)return false;
  }
  let c=slot(x,y);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   let things=trees.get(c+i+j*1000);if(!things)continue;
   for(let [a,b,r,t] of things){
    const d=(a-x)**2+(b-y)**2;
    if(d>(r+.28)**2)continue;
    const f=t===undefined?(yr>=2021?1:0):plantState(a,b,t,yr);
    if(f&&d<(r*f+.21)**2)return false
   }
  }
  return true
 }
 function safe(x,y,yr){
  if(open(x,y,yr))return [x,y];
  for(let v=.36;v<120;v+=v<3?.21:.68)for(let i=0;i<64;i++){
   let a=x+v*cos(i*.09817),b=y+v*sin(i*.09817);
   if(open(a,b,yr))return [a,b]
  }
  return [429.5,91.4];
 }
 return {plant,open,safe};
}
