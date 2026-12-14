/* 计算机学科小展。有限 BASIC 子集与三维正交投影演示，离线运行。 */
import { OrthographicCamera, Vector3 } from 'three';

function expression(raw, vars) {
  const list = raw.match(/(?:\d+(?:\.\d*)?|\.\d+)|[A-Z][A-Z0-9]*|[^\s]/g) || [];
  if (list.length > 85) throw Error('算式太长');
  let i = 0;
  function number() {
    const v = list[i++];
    if (v === '(') {
      const n = sum();
      if (list[i++] !== ')') throw Error('需要右括号');
      return n;
    }
    if (v === '+' || v === '-') return (v === '-' ? -1 : 1) * number();
    if (vars.has(v)) return vars.get(v);
    if (/^[A-Z]/.test(v)) throw Error('请先给 ' + v + ' 赋值');
    if (!Number.isFinite(Number(v))) throw Error('需要数值或变量');
    return Number(v);
  }
  function product() {
    let a = number();
    while (list[i] === '*' || list[i] === '/') {
      const op = list[i++], b = number();
      if (op === '/' && b === 0) throw Error('除数不能为零');
      a = op === '/' ? a / b : a * b;
    }
    return a;
  }
  function sum() {
    let a = product();
    while (list[i] === '+' || list[i] === '-') a += (list[i++] === '+' ? 1 : -1) * product();
    return a;
  }
  const n = sum();
  if (i !== list.length) throw Error('仅支持 + - * / 与括号');
  if (!Number.isFinite(n)) throw Error('数值超出范围');
  return n;
}

function interpret(source) {
  const vars = new Map(), output = [], program = new Map();
  source.trim().split(/\r?\n/).forEach((line,i) => {
    if (!line.trim()) return;
    const [,num,code] = line.toUpperCase().trim().match(/^(?:(\d+)\s+)?(.*)$/);
    program.set(num ? Number(num) : 10*(i+1),code.trim());
  });
  if (!program.size) throw Error('试试 10 PRINT 7 * 8');
  for (const [line,code] of [...program].sort((a,b) => a[0]-b[0])) {
    if (code === 'END') break;
    if (/^REM\b/.test(code)) continue;
    try {
      const print = code.match(/^PRINT\b(.*)$/);
      const letVar = code.match(/^(?:LET\s+)?([A-Z][A-Z0-9]*)\s*=\s*(.*)$/);
      if (print) {
        const quoted = print[1].trim().match(/^"([^"]*)"$/);
        output.push(quoted ? quoted[1] : String(+expression(print[1],vars).toPrecision(10)));
      } else if (letVar) {
        vars.set(letVar[1], expression(letVar[2],vars));
      } else throw Error('可用 LET、PRINT、REM、END');
    } catch(e) { throw Error('第 ' + line + ' 行 · ' + e.message); }
  }
  return {vars,output};
}

// 共用现有页面的 Three.js 数学库，不再为小展占用一个 WebGL 上下文。
function plot(canvas,F,N,degrees) {
  const ctx=canvas.getContext('2d'), W=canvas.width,H=canvas.height;
  const angle=degrees*Math.PI/180;
  const camera=new OrthographicCamera(-W/2,W/2,H/2,-H/2,.01,2000);
  const w=N*3.5+1.6,d=11,h=F*3.45+.85;
  const scale=Math.min(W/(Math.hypot(w,d)+6),H/(h*.905+Math.hypot(w,d)*.42+5));
  camera.up.set(0,0,1);
  camera.position.set(200*Math.sin(angle),-200*Math.cos(angle),h/2+82);
  camera.lookAt(0,0,h/2);
  camera.updateMatrixWorld();
  const p=new Vector3();
  function point(x,y,z) {
    p.set(x,y,z).project(camera);
    return [W/2+p.x*scale*W/2,H/2-p.y*scale*H/2];
  }
  function poly(coords,color,stroke) {
    ctx.beginPath();
    coords.forEach((r,j)=>ctx[j?'lineTo':'moveTo'](...point(...r)));
    if (coords.length>2)ctx.closePath();
    if(color){ctx.fillStyle=color;ctx.fill()}
    if(stroke){ctx.lineWidth=1.2;ctx.strokeStyle=stroke;ctx.stroke()}
  }
  ctx.fillStyle='#e6ebe4';ctx.fillRect(0,0,W,H);
  for(let i=-120;i<=120;i+=3.5){
    poly([[i,-120,0],[i,120,0]],null,'#d7dfd6');
    poly([[-120,i,0],[120,i,0]],null,'#d7dfd6');
  }
  const A=[-w/2,-d/2], B=[w/2,-d/2], C=[w/2,d/2], D=[-w/2,d/2];
  const circ=[A,B,C,D];
  poly([[...A,0],[...B,0],[w/2+h*.43,-d/2+4,0],[w/2+h*.43,d/2+4,0],[-w/2+h*.43,d/2+4,0],[...D,0]],'#bac7bb');
  for(let k=0;k<4;k++){
    const [x,y]=circ[k], [X,Y]=circ[(k+1)%4];
    const len=Math.hypot(X-x,Y-y),a=(X-x)/len,b=(Y-y)/len;
    if(b*Math.sin(angle)+a*Math.cos(angle)<=0) continue;
    function panel(l,r,z,t,color,v=0) {
      const pt=(u,j)=>[x+a*u+b*v,y+b*u-a*v,j];
      poly([pt(l,z),pt(r,z),pt(r,t),pt(l,t)],color);
    }
    const side=k%2;
    panel(0,len,0,h,side?'#aa7663':'#c78c71');
    const bays=side?3:N, step=(len-1.6)/bays;
    for(let i=0;i<F;i++) {
      const z=3.45*i;
      panel(0,len,z,z+.29,side?'#bfb098':'#f1e6ce');
      for(let j=0;j<bays;j++) {
        const l=.8+j*step+.37, r=.8+(j+1)*step-.37;
        panel(l,r,z+.93,z+2.94,side?'#314748':'#405d62');
        panel(l+.13,r-.07,z+1.01,z+2.66,(i+2*j)%4===0?'#90a9a6':'#678c91');
        panel((l+r)/2-.04,(l+r)/2+.04,z+.94,z+2.87,'#e2dbbf');
        panel(l-.09,r+.09,z+.81,z+.98,'#ece0cb',.03);
      }
    }
    panel(0,len,h-.92,h-.54,'#736553');
    panel(0,len,h-.54,h,side?'#c8b99f':'#f6ebd4');
  }
  poly(circ.map(q=>[...q,h]),'#697778','#f9f1dc');
  poly(circ.map(q=>[q[0]*.96,q[1]*.89,h+.01]),'#87928e','#bdb9a8');
}

export function showComputing(root,go) {
  root.innerHTML = `<section class="hc">
  <style>
  .hc{font:14px/1.62 "PingFang SC","Microsoft YaHei",sans-serif;color:#183936}
  .hc h2{font:bold 26px/1.4 var(--serif,serif);margin:0 35px 4px 0}
  .hc .hck{color:#973927;font-size:12px;font-weight:650;letter-spacing:.12em}
  .hc .hct{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:10px;border-top:1px solid #cdc7b6}
  .hc .hct>div{min-width:0}
  .hc h3{font:bold 18px/1.4 var(--serif,serif);margin:13px 0 6px}
  .hc p{margin:5px 0 10px}
  .hc .hcview{padding:12px 14px;background:#132c28;color:#c0efb9;border:3px solid #47574b;border-radius:6px}
  .hc .hcview textarea,.hc .hcview output{box-sizing:border-box;display:block;width:100%;white-space:pre-wrap;overflow-wrap:anywhere;background:none;color:inherit;font:16px/1.45 "SFMono-Regular",Consolas,monospace;border:0;padding:3px;resize:vertical;user-select:text}
  .hc .hcview textarea{min-height:84px;height:104px;margin:0}
  .hc .hcview output{resize:none;border-top:1px dashed #639376;color:#f8d49b;font-size:14px;max-height:68px;overflow:auto;padding-top:8px}
  .hc .hccontrols{display:flex;flex-wrap:wrap;gap:8px;margin:9px 0}
  .hc button{font-size:13px;font-weight:600;line-height:1.5;border-radius:4px;border:1px solid #b9b39f;padding:6px 11px;color:#183936}
  .hc button:first-child{background:#1f514b;border-color:#1f514b;color:white}
  .hc button:hover{background:#9c3c2d;color:white}
  .hc .hcplot{position:relative}
  .hc canvas{display:block;width:100%;height:auto;border-radius:5px;touch-action:pan-y;cursor:ew-resize}
  .hc .hcstat{font-weight:600;position:absolute;background:#fffdf0e3;bottom:6px;left:6px;padding:2px 8px;border-radius:4px;font-size:12px}
  .hc label{display:flex;align-items:center;gap:9px;margin:6px 0;white-space:nowrap;font-size:13px}
  .hc input[type=range]{position:static;padding:0;margin:0;flex:1;min-width:50px;accent-color:#a53e2b;cursor:pointer}
  .hc label output{min-width:24px;text-align:right;font-variant-numeric:tabular-nums}
  .hc .hcsmall{color:#526965;font-size:12.5px}
  .hc .hcbase{border-top:1px solid #cdc7b6;margin-top:9px;padding-top:5px}
  .hc a{margin-right:12px}
  @media(max-width:690px){.hc .hct{grid-template-columns:1fr;gap:0}.hc h2{font-size:21px}.hc .hct h3{margin-top:10px}}
  </style>
  <div class="hck">计算机学科小展　／　1958 至今</div>
  <h2>从 BASIC 到大模型</h2>
  <p>1958 年起，华东师大的计算机研究在数学系起步。1974 年，黄丽萍用 BASIC 为国产 130 小型计算机做解题演示。今天，你也可以写几行程序，生成一栋教学楼。</p>
  <div class="hct">
    <div>
      <h3>把窗户数量写成算式</h3>
      <p>F 表示层数，N 表示正面每层的窗数。修改数字后，按下运行键。</p>
      <div class="hcview"><textarea aria-label="编辑 BASIC 程序" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="420"></textarea><output aria-label="运行结果" aria-live="polite"></output></div>
      <div class="hccontrols"><button type="button" data-hc="run">运行程序</button><button type="button" data-hc="reset">恢复示例</button></div>
      <p class="hcsmall">本地教学解释器支持 LET、PRINT、四则运算与括号。算例为本展设计，未复刻当年的原程序。</p>
    </div>
    <div>
      <h3>用同一组数字生成楼体</h3>
      <p>拖动滑块改写示例，左右拖动模型绕楼观察。楼顶和侧墙也会随尺寸更新。</p>
      <div class="hcplot"><canvas width="870" height="434" aria-label="可旋转的三维楼体示意图"></canvas><span class="hcstat"></span></div>
      <label>楼层 F<input type="range" min="1" max="18" value="5"><output></output></label>
      <label>每层 N<input type="range" min="2" max="14" value="8"><output></output></label>
      <label>转角<input type="range" min="-180" max="180" value="30"><output></output></label>
    </div>
  </div>
  <div class="hcbase">
    <p>1979 年学校建立计算机科学系，2019 年成立计算机科学与技术学院，2023 年与上海智能教育研究院合并组建新学院。今天的学院在理科大楼。</p>
    <p>在这座三维校园里，我们把逐楼优化的需求拆成规则。大模型协助编写 Python 脚本，让 Blender 自动计算窗台朝向、批量生成构件。上面的示例可离线运行。</p>
    <div class="hccontrols"><button type="button" data-hc="math">回到 1965 年的数学馆</button><button type="button" data-hc="towers">去今天的理科大楼</button></div>
    <div class="hcsmall">史料　<a href="https://math.ecnu.edu.cn/wsysx/huanglp3.html" target="_blank" rel="noopener">早期计算机研究回忆</a><a href="https://cs.ecnu.edu.cn/lsyg/listm.htm" target="_blank" rel="noopener">学院历史沿革</a><a href="https://www.ecnu.edu.cn/info/1094/62704.htm" target="_blank" rel="noopener">新学院组建记录</a></div>
  </div>
  </section>`;
  const q=s=>root.querySelector(s), code=q('textarea'), result=q('.hcview output');
  const [floor,nwin,angle]=root.querySelectorAll('.hc label input');
  const canvas=q('canvas');
  function draw(){
    const f=+floor.value,n=+nwin.value;
    for(const el of [floor,nwin,angle])el.nextElementSibling.textContent=el.value+(el===angle?'°':'');
    q('.hcstat').textContent='正面 '+f+' × '+n+' = '+f*n+' 扇窗';
    plot(canvas,f,n,+angle.value);
  }
  function run(){
    try{
      const {vars,output}=interpret(code.value);
      for(const [key,min,max] of [['F',1,18],['N',2,14]]){
        if(!vars.has(key))continue;
        const v=vars.get(key);
        if(!Number.isInteger(v)||v<min||v>max)throw Error(key+' 取 '+min+' 到 '+max+' 之间的整数');
      }
      if(vars.has('F')) floor.value=vars.get('F');
      if(vars.has('N')) nwin.value=vars.get('N');
      result.textContent=output.length?'> '+output.join('\n> '):'READY';
      draw();
    }catch(e){result.textContent='! '+e.message}
  }
  function sample(){code.value='10 LET F = '+floor.value+'\n20 LET N = '+nwin.value+'\n30 PRINT F * N\n40 END';run()}
  const control=k=>q('[data-hc="'+k+'"]');
  floor.oninput=nwin.oninput=sample;
  angle.oninput=draw;
  let ptr;
  canvas.onpointerdown=e=>{ptr=[e.clientX,+angle.value];canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{
    if(!ptr||!canvas.hasPointerCapture(e.pointerId))return;
    const a=ptr[1]+(e.clientX-ptr[0])*270/canvas.clientWidth;
    angle.value=Math.round(((a+180)%360+360)%360-180);draw();
  };
  canvas.onlostpointercapture=()=>ptr=null;
  control('run').onclick=run;
  control('reset').onclick=()=>{floor.value=5;nwin.value=8;angle.value=30;sample()};
  control('math').onclick=()=>go('math',1965);
  control('towers').onclick=()=>go('towers',2026);
  q('.hc').onkeydown=e=>{
    if(e.key!=='Escape')e.stopPropagation();
    if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();run()}
  };
  sample();
}
