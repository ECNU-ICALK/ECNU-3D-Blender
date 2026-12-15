import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {create as nature} from './nature.js'
import {create as props} from './props.js'
import {finish} from './overlay.js'
const contents = new Set([1,3,5,6,8,10,12,13,14,18,20,24,26,27,31,32,34,35,38,43,44,45,46,49])
const span={0:[2,75],1:[75,145],2:[145,191],3:[0,98],4:[98,191],5:[0,94],6:[94,191],7:[0,110],8:[110,191],9:[0,131],10:[131,191],11:[0,112],12:[112,158],13:[158,191],14:[0,63],15:[63,139],16:[139,191],17:[0,105],18:[105,191],19:[0,104],20:[104,191],22:[0,58],23:[58,161],24:[161,191],25:[0,109],26:[109,191],27:[0,81],28:[81,147],29:[147,191],30:[0,133],31:[133,172],32:[172,191],33:[0,159],34:[159,177],35:[177,191],38:[0,57],39:[57,191],43:[188,43],45:[0,191],46:[0,191],48:[0,147],49:[147,191],50:[191,191]}
export async function photo(k,j){
 const img=new Image();img.src=k+'/'+String(j).padStart(5,'0')+'.jpg'
 await img.decode();return img
}
window.make=async(s,ids,w)=>{
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=Math.round(w*9/16)
 document.body.append(canvas)
 const c=canvas.getContext('2d',{alpha:false});c.scale(w/1920,w/1920)
 const H=Math.round(w*900/1920)
 let ren,stage
 if(contents.has(s.i)||!s.plate){
 ren=new T.WebGLRenderer({antialias:true,alpha:!!s.plate,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 ren.setSize(w,H,false);ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap
 ren.outputColorSpace=T.SRGBColorSpace;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.07
 const env=new T.PMREMGenerator(ren).fromScene(new RoomEnvironment(),.04).texture
 stage=s.plate?await props(s.i,env,photo):nature(s.id,env)
 }
 const sending=[]
 for (const j of ids){
 const u=j/(s.len-1),sec=j/24
 const [a,b]=span[s.i]||[0,191]
 let bg=null
 if(s.plate)bg=await photo(s.plate,Math.round(a+u*(b-a)))
 if(ren){stage.update(u,sec);ren.render(stage.scene,stage.camera)}
 finish(c,bg,ren?.domElement,s,j,u,sec,stage?.fade||0)
 const saved=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.939))
 const p=fetch(''+(s.start+j),{method:'POST',body:saved}).then(r=>{if(!r.ok)throw Error('write');return r.text()})
 sending.push(p);if(sending.length>=4)await sending.shift()
 }
 await Promise.all(sending);if(ren)ren.dispose()
}
