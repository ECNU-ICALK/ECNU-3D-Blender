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
7:['1972', '数学馆三楼西侧', '数学系造机组'],
8:['1972  /  数学馆', '数学系造机组', '组长  /  刘淦澄    仿制 X-2'],
9:['三组分工', '运算控制 · 内存 · 外设', '刘淦澄  /  边善裕  /  周行武'],
10:['1974  /  陶增乐负责', 'DJS-130', '物理系与校办工厂等参与研制'],
11:['1974.08  /  北京', '故宫展览会', '黄丽萍  /  BASIC 现场解题'],
12:['1978 年开始筹建', '物理楼四楼', '全国 DJS-100 系列计算机软件调试中心'],
14:['1979.05.07', '计算机科学系获批成立', '时名上海师范大学  /  1980 年复名'],
15:['1982', '让计算机处理汉字', '100 系列计算机汉字文件管理系统'],
17:['建系初期', '汉字显示终端', '王能  /  张福民'],
18:['1984  /  论文发表', '汉字关系数据库 ECNIS', '华东师大  /  《小型微型计算机系统》'],
19:['建系初期', '教师讨论班', '离散数学  /  编译原理  /  图论'],
20:['三代教师  /  四十余年', '《离散数学》', '计算机专业本科核心课程教材'],
21:['2002.01', '软件学院成立', '华东师范大学'],
22:['可信软件', '代码写成之前', '先把软件设计转化为数学模型'],
23:['建模与验证', '给列车控制软件找错', '华东师大与卡斯柯合作'],
24:['2012 年起开展合作', '上海轨道交通 17 号线', '成果应用  /  列车运行控制系统'],
25:['2020  /  武汉', '餐桌上的集训', '备战第 44 届国际大学生程序设计竞赛全球总决赛'],
26:['武汉  /  上海  /  浙江', '三个人，一台电脑', '指导教师  /  肖春芸、杜育根'],
27:['2022.11  /  孟加拉国达卡', '两个空位', '第 45 届 ICPC 全球总决赛  /  华东师大 NULL 队'],
28:['以通过题目计', '一个人，四道题', '第 19、91、148、232 分钟  /  据赛事计分板'],
29:['程序设计竞赛', '从解题到出题', '谢嘉东  /  华东师大 EOJ 月赛'],
30:['中北校区  /  今天', '理科大楼', '2019 年 7 月 6 日  /  计算机科学与技术学院成立'],
31:['计算机科学与技术学院', '快速磁共振成像', '张桂戌  /  方发明  /  周爱民'],
33:['2023 年  /  博士生科研项目', '曾经的师生，今天的同事', '导师  /  方发明、张桂戌    学生  /  雷鹏程'],
34:['实践教学', '计算机工程实验教学中心', '计算机组成与结构实践'],
35:['计算机组成与结构实践', '八盏灯，表示几？', '运算器  /  从右往左读位值'],
36:['2023.06  /  开源', 'EduChat 教育大模型', '华东师大计算机学院  /  贺樑老师团队'],
}
sources={
1:[['physics', 0, 192]],
3:[['old', 0, 139]],
4:[['math58', 0, 192]],
7:[['math', 0, 144]],
8:[['entry', 0, 174]],
9:[['hands', 0, 162]],
10:[['exhibit', 0, 120]],
11:[['demo', 0, 174]],
14:[['students', 0, 192]],
22:[['river', 0, 176]],
30:[['tower', 0, 192]],
33:[['hall', 0, 192]],
34:[['labcs', 0, 192]],
41:[['closing', 0, 192]],
}
chapters={
0:'深夜，谁在敲门',
4:'从制造班到造机组',
10:'从故宫展台到物理楼',
14:'汉字亮在屏幕上',
19:'三代人，一本书',
21:'在代码写成之前',
23:'上海地铁十七号线',
25:'餐桌上的集训',
27:'达卡的两个空位',
30:'少采一些，还能看清吗',
34:'实验箱上的一堂课',
36:'EduChat 会怎么问',
40:'那扇门',
42:'史料与制作',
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
  pad=int((f-n)*(.44 if i not in [2]else .25))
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
