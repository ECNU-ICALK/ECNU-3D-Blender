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
export function plantState(x,y,k,year){
 if(year>=2026&&y>385&&x<30&&inside(x,y,clearing.clear))return 0;
 if(year>=2021)return 1;
 let dx=x-398.47,dy=y-90.55,u=-.2821*dx+.9594*dy,v=-.9594*dx-.2821*dy;
 if(abs(u)<38&&v>-17&&v<7 || year<1951&&v<51&&v>=7&&u>-32&&u<2)return 0;
 const main=x>0&&x<400&&abs(y-.2915*x+25.7)<13;
 if(year>=1995)return year>=2015?.96:year>=2005?.9:.78;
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
