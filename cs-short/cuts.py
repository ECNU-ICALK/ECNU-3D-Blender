from script import *
import json
length=[x[1] for x in lines]
labels={
0:['丽娃河畔  /  中北校区', '华东师范大学', '计算机学科往事'],
1:['亲历者回忆', '应吉康', '全国 DJS-100 系列计算机软件调试中心'],
2:['中北校区', '物理楼四楼', '原物理楼  /  今格致楼'],
4:['1958', '数学馆', '华东师范大学数学系'],
5:['计算机制造班', '从零造机', '校内师生与上海工厂合作'],
6:['1958', '模拟电子计算机', '常微分方程求解  /  波形示意'],

8:['1972  /  数学馆三楼', '数学系造机组', '组长  /  刘淦澄     仿制 X-2'],
9:['三个小组', '运算控制 · 内存 · 外设', '刘淦澄  /  边善裕  /  周行武'],
10:['1978 年开始筹建', '物理楼四楼', '全国 DJS-100 系列计算机软件调试中心'],
12:['1979.05.07', '计算机科学系获批成立', '时名上海师范大学  /  1980 年复名'],
13:['建系初期', '汉字显示终端', '王能  /  张福民'],
14:['1984  /  论文发表', '汉字关系数据库 ECNIS', '华东师大  /  《小型微型计算机系统》'],
15:['可信软件', '代码写成之前', '先把软件设计转化为数学模型'],
16:['建模与验证', '给列车控制软件找错', '华东师大与卡斯柯合作'],
17:['2012 年起开展合作', '上海轨道交通 17 号线', '成果应用  /  列车运行控制系统'],
18:['中北校区  /  今天', '理科大楼', '2019 年 7 月 6 日  /  计算机科学与技术学院成立'],
21:['计算机科学与技术学院', '快速磁共振成像', '张桂戌  /  方发明  /  周爱民'],
19:['2023', '课堂上的新工具', '华东师大跨学科团队'],
20:['2025  /  SC25    ·    DQTetris', '量子线路映射', '沙行勉、诸葛晴凤等  /  减少模块间通信'],
23:['端侧视觉', '手机长焦抓拍', '林绍辉团队  /  运动图像复原'],
24:['2026  /  学院学术报告', '从照片到交互场景', '谭鑫团队  /  三维重建与仿真'],
}
sources={
1:[['physics', 0, 192]],
3:[['old', 0, 139]],
4:[['math58', 0, 192]],
7:[['math', 0, 144]],
8:[['entry', 0, 174]],
9:[['hands', 0, 162]],
12:[['students', 0, 192]],
15:[['river', 0, 176]],
18:[['tower', 0, 192]],
19:[['hall', 0, 192]],
26:[['closing', 0, 192]],
23:[['bus', 0, 192]],
}
chapters={
0:'谁在深夜敲门',
4:'数学馆的造机组',
10:'一个孔，一行汉字',
15:'给地铁软件找错',
18:'理科大楼里的新问题',
20:'模块之间，少传几趟',
21:'少采一些，还能看清吗',
23:'从校门抓拍到三维空间',
25:'那扇门',
}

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
  pad=int((f-n)*(.18 if shot=="return" else .25 if i==2 else .44))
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
 Path('ECNU-CS-Short.srt').write_text(srt.rstrip()+'\n')
 print('length',start,start/24,'min caption time',min((b-a)/24 for x in shots for a,b,w in x['subs']))
if __name__=='__main__':make()
