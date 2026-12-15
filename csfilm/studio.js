import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {create as hardware} from './hardware.js'
import {create as paper} from './paper.js'
import {create as titles} from './titles.js'
import {create as memories} from './memories.js'
import {create as bench} from './bench.js'
import {create as printer} from './printer.js'
import {finish} from './overlay.js'
import {create as chronicle} from './chronicle.js'
import {create as years} from './millenium.js'
import {create as rail} from './metro.js'
import {create as contest} from './contest.js'
import {create as scanner} from './imaging.js'
import {create as tutorial} from "./educhat.js"
const get=id=>["educhat","ask","hint","answer"].includes(id)?tutorial:['scanner','imaging'].includes(id)?scanner:
 ['terminal','database','school'].includes(id)?chronicle:
 ['training','whiteboard','dhaka','solved'].includes(id)?contest:
 ['hotline','airport'].includes(id)?years:
 ['platform','metro'].includes(id)?rail:
 id==='bench'?bench:['printer','printout'].includes(id)?printer:['tape','loupe'].includes(id)?paper:['analog','scope'].includes(id)?hardware:id==='credits'?titles:memories
async function source(s,frame){
 const count=s.source.reduce((a,[k,x,y])=>a+y-x,0)
 let i=frame/(s.len-1)*(count-1)
 for(const [k,x,y] of s.source){
 if(i<y-x||Math.abs(i-(y-x))<1e-6){
 const img=new Image();img.src=k+'/'+String(Math.min(y-1,x+Math.round(i))).padStart(5,'0')+'.jpg'
 await img.decode();return img}
 i-=y-x
 }
}
window.make=async(s,ids,w)=>{
 const canvas=document.createElement('canvas'); canvas.width=w;canvas.height=Math.round(w*9/16);document.body.append(canvas)
 const ctx=canvas.getContext('2d',{alpha:false,desynchronized:false});ctx.scale(w/1920,w/1920)
 const H=Math.round(w*900/1920)
 let ren,stage
 if(!s.source&&get(s.id)!==titles){
 ren=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 ren.setSize(w,H,false);ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap
 ren.outputColorSpace=T.SRGBColorSpace;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.07
 const generator=new T.PMREMGenerator(ren),room=new RoomEnvironment()
 const env=generator.fromScene(room,.04).texture;stage=get(s.id)(s.id,env)
 }else if(!s.source)stage=titles(s.id)
 const sending=[]
 for(const j of ids){
 let u=j/(s.len-1),sec=j/24
 let pic=null
 if(s.source)pic=await source(s,j)
 else if(ren){
 stage.update(s.id==='solved'?(u<.325?u*.365:u<.77?.119+(u-.325)*.97:.551+(u-.77)*.449/.23):u,sec)
 ren.render(stage.scene,stage.camera)
 pic=ren.domElement
 }else pic=stage(u,sec)
 finish(ctx,pic,s,j,u,sec)
 const saved=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94))
 const p=fetch(''+(s.start+j),{method:'POST',body:saved}).then(r=>{if(!r.ok)throw Error('frame write failed');return r.text()})
 sending.push(p)
 if(sending.length>=4)await sending.shift()
 }
 await Promise.all(sending); if(ren)ren.dispose()
}
