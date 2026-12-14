import {Vector3} from 'three'
import {position} from './path.js'
import {reels} from '../sets/reels.js'
import {venues} from './lesson.js'
// Material details follow world coordinates. The lens can move while the clock is stopped.
const detailTimes={
 inaugural:[68,80,86], welcome:[98,104,108],graduates:[123,130,139],workshop:[173,181,190],
 expo:[203,208,212,217],defense:[244,248,252],visit83:[263,266,269]
}
const anchors={
 inaugural:[[-.41,-.6,1.1],[.01,-.264,1.45],[.62,-.565,1.07]],
 graduates:[null,null,[-.95,1.405,4.405]],
 workshop:[[-.97,.49,1.03],[-.368,.19,.96],[.308,-.246,.77]],
 defense:[null,null,[-.535,-.958,.795]]
}
export function traceAt(t,cam){
 const [id]=venues.find(([,a,b])=>a<=t&&t<b)||[]
 if(!id)return
 const r=reels.find(s=>s.id===id)
 const n=detailTimes[id].findLastIndex(time=>time<=t)
 if(n<0)return
 cam.updateMatrixWorld(true);const items=r.shots.map((s,j)=>{
  const pos=new Vector3(...position(id,anchors[id]?.[j]||s.aim)).project(cam)
  return {x:(pos.x+1)*.5,y:(1-pos.y)*.5,z:pos.z,rank:Math.abs(n-j),...s,r}
 }).filter(q=>q.z<1&&q.z>0&&q.x>.064&&q.x<.89&&q.y>.24&&q.y<.732)
 return items.sort((a,b)=>a.rank-b.rank)[0]
}
