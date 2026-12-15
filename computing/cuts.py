from script import *
import json,math
length=[5,6,5,5,5.75,5.5,4.75,6,5.75,6.5,7,3.75,8,6.5,6.25,6.75,4.5,7.25,8.25,8.25,6,6.75,5,7.25,6.75,5,7.25,6.5,5.5,6.5,7,6.75,5.25,8,6.5,9.5,5.75,6.5,7.75,5.5,7.5,7.5,6,6.5,8,6]
labels={
4:('中国珠算','算盘','用位置记录数量'),
6:('机械计算','进位','十进制计数机构示意'),
8:('19 世纪初','提花机','穿孔卡控制经线起落'),
9:('19 世纪','分析机','查尔斯·巴贝奇  /  构想示意'),
10:('1843','阿达·洛夫莱斯','笔记 G  /  伯努利数步骤示意'),
12:('1936','通用图灵机','艾伦·图灵  /  抽象模型'),
13:('1946  ·  美国','ENIAC','约 18,000 只电子管'),
15:('1948  ·  英国','曼彻斯特 Baby','6 月 21 日  /  存储程序'),
17:('1947 起','从晶体管到集成电路','器件演变示意'),
18:('1958  ·  北京','103 机','中国科学院计算技术研究所筹备处'),
19:('1958  ·  上海','模拟电子计算机','华东师范大学数学系  /  计算机制造班'),
21:('1971','Intel 4004','4 位微处理器'),
22:('1972  ·  上海','数学馆','三楼西侧  /  数学系造机组'),
23:('1972','仿制 X-2','组长  /  刘淦澄'),
25:('1974','DJS-130','物理系、校办工厂等参与研制'),
26:('1974.08  ·  北京','故宫展览会','黄丽萍  /  BASIC 现场解题'),
27:('20 世纪 70 年代后期','物理楼四楼','全国 DJS-100 系列计算机软件调试中心'),
32:('1979.05.07  ·  上海','获批建系','时名上海师范大学  /  1980 年复名'),
33:('1981','个人计算机','IBM PC 问世  /  同期设备示意'),
35:('1989  ·  CERN','万维网','蒂姆·伯纳斯－李  /  首份提案'),
36:('1994.04.20','中国接入国际互联网','64 千比特／秒国际专线'),
38:('2017','Transformer','《Attention Is All You Need》'),
40:('2023  ·  上海','理科大楼','计算机科学与技术学院'),
41:('2023','EduChat','华东师范大学  /  教育大模型')}
# Frame ranges are half-open. Campus plates are re-rendered from the project model.
sources={
22:[('math',0,132)],23:[('entry',0,174)],24:[('hands',0,162)],
25:[('exhibit',0,120)],26:[('demo',0,174)],
32:[('old',5,138)],40:[('gate',8,225)],41:[('room',0,186)],42:[('lab',24,105),('robots',105,207)],44:[('river',26,240)]}
# Chapters and synchronized Chinese subtitles, in 24 fps.
chapters={0:'差一个孔',4:'谁来记住进位',12:'给机器换一道题',18:'北京与上海的两条路',22:'数学馆三楼',27:'把纸带举到灯下',33:'从个人电脑到万维网',38:'如果学生答错了',45:'制作与史料'}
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
  pad=int((f-n)*(.44 if i not in [2,31,34,44]else .25))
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
 Path('ECNU-Computing.srt').write_text(srt)
 print('length',start,start/24,'min caption time',min((b-a)/24 for x in shots for a,b,w in x['subs']))
if __name__=='__main__':make()
