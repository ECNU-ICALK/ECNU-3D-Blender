from script import *
import json,math
length=[5,5.25,4.75,4, 5.75,4.75,6.75,6.75,5.75,7,5.5,7, 6,4.5,5.25,6.25,4.75,5.25,5.5, 7.25,7,5.75,7.25, 6.25,7.25,6,5.25,6.25,6, 4.75,6.5,4.75,8,5.5]
labels={
0:('丽娃河畔  /  中北校区','华东师范大学','计算机学科往事'),
1:('亲历者回忆','应吉康','全国 DJS-100 系列计算机软件调试中心'),
2:('中北校区','物理楼四楼','原物理楼  /  今格致楼'),
4:('1958','数学馆','华东师范大学数学系'),
5:('计算机制造班','从零造机','校内师生与上海工厂合作'),
6:('1958','模拟电子计算机','常微分方程求解  /  波形示意'),
7:('1972','数学馆三楼西侧','数学系造机组'),
8:('造机组组长  /  刘淦澄','仿制 X-2','何积丰等参与研制'),
9:('三组分工','运算控制 · 内存 · 外设','刘淦澄  /  边善裕  /  周行武'),
10:('1974  /  陶增乐负责','DJS-130','物理系与校办工厂等参与研制'),
11:('1974.08  /  北京','故宫展览会','黄丽萍  /  BASIC 现场解题'),
12:('1978 年开始筹建','物理楼四楼','全国 DJS-100 系列计算机软件调试中心'),
14:('1979.05.07','计算机科学系获批成立','时名上海师范大学  /  1980 年复名'),
15:('1982','让计算机处理汉字','100 系列计算机汉字文件管理系统'),
17:('建系初期','教师讨论班','离散数学  /  编译原理  /  图论'),
18:('三代教师  /  四十余年','《离散数学》','计算机专业本科核心课程教材'),
19:('学生回忆  /  李璐阳','周五，早上六点五十','中山北路校门口'),
20:('从中北到闵行','校车上的同学','在机房向陆幼利老师请教算法'),
21:('2019.08.24','计算机楼','计算机系 1995 级本科生重聚'),
22:('毕业二十年','115 阶梯教室','编译原理  /  数字逻辑'),
23:('中北校区  /  今天','理科大楼','华东师范大学计算机科学与技术学院'),
24:('2023.05.07','组建新学院','计算机科学与技术学院  /  上海智能教育研究院'),
25:('实践教学','计算机工程实验教学中心','计算机组成与结构实践'),
26:('从造机到教学','实验箱上的一堂课','运算器  /  存储器  /  控制器'),
27:('学院科研平台','具身场景重建','具身场景高真实感重建仿真平台'),
28:('学院科研平台','双臂机器人','动作数据采集'),
29:('理科大楼  /  B112','教与学的讨论','师生交流情境'),
30:('华东师范大学  /  教育大模型','EduChat','引导式教学  /  提问情境示意')}
# Re-rendered from the campus model. Half-open intervals are in native frames.
sources={i:[(lines[i][0],0,192)] for i in [1,4,14,19,21,23,25,29,32]}
sources.update({3:[('old',0,139)],7:[('math',0,144)],8:[('entry',0,174)],9:[('hands',0,162)],10:[('exhibit',0,120)],11:[('demo',0,174)],24:[('gate',14,228)],27:[('lab',8,202)],28:[('robots',23,211)]})
chapters={0:'深夜，谁在敲门',4:'从制造班到造机组',10:'从故宫展台到物理楼',14:'建系、汉字与一门课',19:'校车与 115 教室',23:'走进理科大楼',27:'从双臂机器人到教育大模型',31:'那扇门',33:'史料与制作'}
def stamp(f):
 ms=round(f*1000/24)
 return '%02d:%02d:%02d,%03d'%(ms//3600000,ms//60000%60,ms//1000%60,ms%1000)
def make():
 global shots
 info=json.loads(Path('segments.json').read_text())
 assert len(info)==len(lines)==len(length)
 shots=[];start=0;num=0;srt=''
 for i,(shot,_,w)in enumerate(lines):
  a,b,gaps=info[i]
  f=round(length[i]*24);n=round((b-a)/1000)
  assert f>=n+10,(i,f,n)
  pad=int((f-n)*(.44 if i not in [2,31,32]else .25))
  words=w.split('|') if w else []
  caps=[];breaks=[0]
  for j in range(1,len(words)):
   target=n*sum(len(s) for s in words[:j])/max(len(w)-len(words)+1,1)
   choices=[(x+y)*.12 for x,y in gaps if abs((x+y)*.12-target)<.16*n and (x+y)*.12>breaks[-1]+15]
   breaks.append(round(min(choices,key=lambda v:abs(v-target)) if choices else target))
  breaks.append(n+3)
  for j,txt in enumerate(words):
   t0=start+pad+breaks[j]-(2 if j==0 else 0);t1=min(start+f,start+pad+breaks[j+1]);num+=1
   caps.append([t0,t1,txt])
   srt+=f'{num}\n{stamp(t0)} --> {stamp(t1)}\n{txt}\n\n'
  shots.append(dict(i=i,id=shot,start=start,len=f,offset=pad,subs=caps,tag=labels.get(i),source=sources.get(i)))
  start+=f
 ch=list(chapters)
 Path('chapters.txt').write_text(';FFMETADATA1\n'+''.join(f'[CHAPTER]\nTIMEBASE=1/24\nSTART={shots[k]["start"]}\nEND={shots[ch[j+1]]["start"]if j+1<len(ch)else start}\ntitle={chapters[k]}\n'for j,k in enumerate(ch)))
 Path('shots.json').write_text(json.dumps(shots,ensure_ascii=False))
 Path('ECNU-CS.srt').write_text(srt.rstrip()+'\n')
 print('length',start,start/24,'min caption time',min((b-a)/24 for x in shots for a,b,w in x['subs']))
if __name__=='__main__':make()
