"""华东师范大学计算机学科纪事。竖线为字幕切点，每条对应一个镜头。"""
from pathlib import Path
import subprocess as sp,os,concurrent.futures as cf,time
lines=[
 ('midnight', 5, '在华东师大，|谁会半夜去敲老师的宿舍门？'),
 ('physics', 5.25, '应吉康老师回忆，|有好几次，是计算机系的研究生。'),
 ('lamp', 4.75, '物理楼四楼的机器出了故障，|大家等着他去修。'),
 ('title', 3.5, ''),
 ('math58', 5.75, '把时间拨回一九五八年。|那时，学校还没有计算机系。'),
 ('analog', 4.75, '数学系抽调了十多名学生，|办起了计算机制造班。'),
 ('scope', 6.75, '师生们跟工厂的师傅一起，|造出了一台能解常微分方程的模拟电子计算机。'),
 ('math', 3.75, '制造班里有个学生，叫刘淦澄。'),
 ('entry', 5.5, '一九七二年，在数学馆三楼，|他已经是造机组组长了。'),
 ('hands', 4.75, '仿制一台计算机，|部件之间的接口得自己设计。'),
 ('tape', 6, '还记得开头那间机房吗？|这里曾经面向全国，帮人调试软件。'),
 ('loupe', 4.5, '纸带上多打了一个孔，|有的老师一眼就能看出来。'),
 ('students', 5.25, '一九七九年五月七日，|学校获批成立计算机科学系。'),
 ('terminal', 5, '建系初期，王能和张福民做出了汉字显示终端。'),
 ('database', 5.25, '到了一九八四年，|华师大已有了能处理汉字的关系数据库。'),
 ('question', 5.5, '当年，老师能从纸带上看出错。|可要是代码还没写出来呢？'),
 ('platform', 4.75, '华师大的研究人员，|先在数学模型里检查设计。'),
 ('metro', 5.5, '他们和卡斯柯的合作成果，|用在了上海地铁十七号线上。'),
 ('tower', 7.25, '二〇一九年，华师大成立了计算机学院。|今天，学院就在这座理科大楼里。'),
 ('hall', 4.75, '贺樑老师团队参与研发了教育大模型 EduChat。'),
 ('chips', 10.5, '当年造机，难在怎么把部件连起来。|今天，面对分布式量子计算机，|研究人员重新安排线路，让模块之间少通信。'),
 ('scanner', 5, '再看磁共振。|少采些数据，还能看清细节吗？'),
 ('imaging', 8.5, '在张桂戌团队的一组实验里，|采样率从百分之七十五降到百分之三十，|重建图像的质量相当。'),
 ('phone', 8.75, '再看校门口，一辆车一闪而过。|林绍辉团队的算法，|帮手机用长焦拍清远处的运动细节。'),
 ('space', 8.75, '如果想走进照片里的房间呢？|谭鑫团队把重建的三维场景接入游戏引擎，|让人能在里面交互。'),
 ('return', 4.25, '再听听，开头那几声敲门声。'),
 ('closing', 8.25, '从数学馆到理科大楼，|一代代学生敲开了门。|后来，他们也成了开门的人。'),
 ('credits', 4.75, ''),
]
def spoken(s):
 for a,b in [('长焦','常焦'),('张福民','张福民'),('〇','零'),('贺樑','贺良'),('EduChat','Edu Chat'),('张桂戌','张桂须'),('卡斯柯','卡斯科'),('应吉康','英吉康'),('X-2','艾克斯二型机'),('刘淦澄','刘赣成'),('一一五','幺幺五'),('李璐阳','李路阳'),('肖春芸','肖春云'),('朱桐','朱同')]:s=s.replace(a,b)
 return s.replace('|','')
def voice(i):
 s=lines[i][2];p=Path('voice')/f'{i:02}.mp3'
 if not s or (p.exists()and p.stat().st_size>2000):return
 for k in range(5):
  a=sp.run(['uvx','--offline','edge-tts','--text',spoken(s),'--voice','zh-CN-YunxiNeural','--rate='+('-5%' if i in [0,1,2,25,26] else '+2%' if i>=13 else '+0%'),'--pitch=-7Hz','--write-media',str(p)],capture_output=True)
  if a.returncode==0 and p.stat().st_size>2000:print('OK',i,flush=True);return
  print(i,a.stderr[-111:],flush=True);time.sleep(2+2*k)
 raise ValueError(i)
if __name__=='__main__':
 Path('voice').mkdir(exist_ok=True)
 with cf.ThreadPoolExecutor(3)as ex:list(ex.map(voice,range(len(lines))))
