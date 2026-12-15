import {turn} from './leaf.js'
// A turn starts on the previous location and ends at the first live frame.
// The pair spread introduces the two photographs before the first journey.
const pages={
 1:{left:['class55',174,'1955　毕业'],prev:['reunion90',183,'1990　重聚'],blank:true,begin:59},
 3:{prev:null,next:['oldhall',0,'1930　群贤堂'],begin:0,n:135},
 7:{prev:['leave',186,'1937　西迁'],next:['return46',0,'1946　返沪开学'],n:49},
 14:{prev:['welcome',178,'1952　迎新'],next:['class55',0,'1955　数学馆前'],n:48},
 17:{prev:['class55',173,'1955　毕业'],next:['lesson61',0,'1961　文史楼'],n:46},
 19:{prev:['lesson61',170,'1961　文史楼'],next:['build72',0,'1972　数学馆三楼'],n:48},
 21:{prev:['build72',135,'1972　造机组'],next:['dance',0,'1982　共青操场'],n:43},
 25:{prev:['defense',151,'1982　博士答辩'],next:['lib89',0,'1989　新图书馆'],n:46},
 30:{prev:['reunion90',186,'1990　重聚'],next:['gate94',0,'1994　新校门'],n:45},
 33:{prev:['gate94',181,'中山北路校门'],next:['boat',0,'2015　泛舟读诗'],n:46},
 36:{prev:['verse',0,'2017　江西南山中心小学'],blank:true,n:105}
}
import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {create as nature} from './nature.js'
import {create as props} from './props.js'
import {finish} from './overlay.js'
const contents = new Set([1,5,6,8,10,12,13,14,18,20,24,26,27,31,32,34,35,38,43,44,45,46,49])
const span={0:[2,75],1:[75,145],2:[145,191],3:[0,98],4:[98,191],5:[0,94],6:[94,191],7:[0,110],8:[110,191],9:[0,131],10:[131,191],11:[0,112],12:[112,158],13:[158,191],14:[0,63],15:[63,139],16:[139,191],17:[0,105],18:[105,191],19:[0,104],20:[104,191],22:[0,58],23:[58,161],24:[161,191],25:[0,109],26:[109,191],27:[0,81],28:[81,147],29:[147,191],30:[0,133],31:[133,172],32:[172,191],33:[0,159],34:[159,177],35:[177,191],36:[93,151],38:[0,57],39:[57,191],43:[188,43],45:[0,191],46:[0,191],48:[0,147],49:[147,191],50:[191,191]}
export async function photo(k,j){
 if(k==='verse'){
  // Original illustrated album insert. No image of the pupils is used.
  const a=document.createElement('canvas');a.width=1920;a.height=1080
  const g=a.getContext('2d'),paper=g.createLinearGradient(0,0,1500,900)
  paper.addColorStop(0,'#eef0da');paper.addColorStop(1,'#b5c7b5')
  g.fillStyle=paper;g.fillRect(0,0,1920,1080)
  g.strokeStyle='#9fa996';g.lineWidth=3
  for(let j=0;j<21;j++){g.beginPath();g.moveTo(0,j*58);g.lineTo(1920,j*58);g.stroke()}
  for(let i=0;i<26;i++){
    const x=i*16+52,h=140+(11*i%23)*26
    g.beginPath();g.moveTo(x,1080);g.quadraticCurveTo(x+20,1080-h*.67,x+144,1080-h)
    g.strokeStyle=i%3?'#6d7c63':'#947643';g.lineWidth=6;g.stroke()
    g.fillStyle=i%3?'#a28c61':'#837043';g.beginPath();g.ellipse(x+181,1022-h,12,81,.54,0,7);g.fill()
  }
  g.textAlign='center';g.font='600 92px "Songti SC",serif';g.fillStyle='#304b43';g.fillText('一班的结营朗诵',1105,250)
  g.font='600 122px "Kaiti SC","Songti SC",serif';g.fillText('蒹葭苍苍，白露为霜。',1105,531)
  g.font='65px "Songti SC",serif';g.fillStyle='#854332';g.fillText('《诗经 · 蒹葭》',1105,790)
  return a
 }
 const img=new Image();img.src=k+'/'+String(j).padStart(5,'0')+'.jpg'
 await img.decode();return img
}
window.make=async(s,ids,w)=>{
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=Math.round(w*9/16)
 document.body.append(canvas)
 const c=canvas.getContext('2d',{alpha:false});c.scale(w/1920,w/1920)
 const H=Math.round(w*900/1920)
 const spec=pages[s.i], delay=spec?.begin||0, spanPages=spec?.n||(s.len-delay)
 let ren,stage,book
 if(contents.has(s.i)||!s.plate||spec){
 ren=new T.WebGLRenderer({antialias:true,alpha:!!s.plate,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 ren.setSize(w,H,false);ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap
 ren.outputColorSpace=T.SRGBColorSpace;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.07
 if(spec)book=await turn(photo,spec)
 if(contents.has(s.i)||!s.plate){
 const env=new T.PMREMGenerator(ren).fromScene(new RoomEnvironment(),.04).texture
 stage=s.plate?await props(s.i,env,photo):nature(s.id,env)
 }
 }
 const sending=[]
 for (const j of ids){
 const flip=spec&&j>=delay&&j<delay+spanPages
 const lead=spec&&s.i!==1?spanPages:0
 const u=Math.max(0,(j-lead)/(s.i===1?delay-1:s.len-lead-1)),sec=j/24
 if(flip){
   const tick=(j-delay)/(spanPages-1)
   // Hold the question on the empty leaf, then reveal the first page.
   const v=s.i===3?(tick<.41?tick*.12:.0492+(tick-.41)*.9508/.59):s.i===36?Math.max(0,(tick-.32)/.68):tick
   book.update(v);ren.render(book.scene,book.camera)
   finish(c,null,ren.domElement,s,j,u,sec,0,true)
 }else{
 const [a,b]=span[s.i]||[0,191]
 let bg=null
 if(s.plate)bg=await photo(s.plate,Math.round(a+u*(b-a)))
 if(stage){stage.update(u,sec-lead/24);ren.render(stage.scene,stage.camera)}
 finish(c,bg,stage?ren.domElement:null,s,j,u,sec,stage?.fade||0,false,lead/24)
 }
 const saved=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.939))
 const p=fetch(''+(s.start+j),{method:'POST',body:saved}).then(r=>{if(!r.ok)throw Error('write');return r.text()})
 sending.push(p);if(sending.length>=4)await sending.shift()
 }
 await Promise.all(sending);if(ren)ren.dispose()
}
