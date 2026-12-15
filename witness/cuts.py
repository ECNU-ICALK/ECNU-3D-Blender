from script import *
import json,math
# Tag is location + year + brief historical context. No reconstructed dialogue of real individuals.
labels={
0:('毕业季  /  2026', '丽虹桥', '华东师范大学  ·  普陀校区'),
3:('相册扉页  /  1930 年秋', '丽娃河畔', '大夏大学迁入新校舍'),
4:('1930 年秋  /  丽娃河畔','群贤堂','大夏大学迁入新校舍  ·  后称文史楼'),
5:('1937', '登记装箱', '图书与仪器  /  大夏大学'),
6:('1937 — 1938', '异地办学', '复旦大夏联合大学  /  光华大学成都分部'),
7:('1946 年秋', '大夏返沪', '在原址复课'),
8:('1946.10.28  /  大夏秋季开学', '思群堂', '以此纪念王伯群  ·  今天的大礼堂'),
9:('1951.10.16', '华东师范大学成立', '孟宪承主持大会  /  后任首任校长'),
10:('校史源流', '大夏与光华', '华东师大以大夏、光华等为主要基础创办'),
11:('1952 年秋', '校门口迎新', '院系调整  /  圣约翰、沪江、浙大等校师生来校'),
12:('院系调整后', '实验室搬迁', '原圣约翰大学实验室  /  学生接力传小仪器'),
14:('1955.07.16  /  第一张合影', '数学馆前', '数学系首届四年制本科毕业生与老师'),
15:('前排的故事', '林忠民', '从同班同学到助教'),
17:('1961  /  当年的群贤堂', '文史楼三楼', '徐中玉讲《诗经》  /  汪寿明回忆'),
19:('1972  /  时名上海师范大学', '数学馆三楼西侧', '刘淦澄带领造机组仿制 X-2'),
21:('1982.10.01', '共青操场', '国庆集体舞  /  许纪霖回忆'),
22:('1982.11.06', '首次博士论文答辩', '华东师范大学  /  1980 年复名'),
23:('数学系', '王建磐', '1983 年 5 月在北京获颁学位证书'),
24:('代数群教材', '一页一页翻拍', '曹锡华托人在国外拍摄'),
25:('1989.10.27', '图书馆逸夫楼', '馆长冷福志参与筹建'),
27:('1990.08.15  /  第二张合影', '数学馆前', '数学系一九五五届  /  毕业三十五周年'),
30:('1994 年 5 月', '中山北路校门', '设计者之一  /  在校园长大的陈缨'),
31:('2004 年 11 月', '送车，再接车', '学生干部涂皘的回忆'),
32:('2004.11.18', '闵行校区启用', '学校主体于 2006 年迁往闵行'),
33:('2015.10.23', '丽娃河上', '师生泛舟诵读'),
34:('2017.07.26', '江西南山中心小学', '中文系支教队  /  余郎婷给每个孩子写了信'),
36:('回到今天  /  2026', '中山北路 3663 号', '2021 年修缮时拆除金属拱架'),
37:('从校门向西', '华夏路', '普陀校区  ·  中北'),
39:('华东师范大学', '综合性研究型大学', '普陀  /  闵行  /  临港新校区于 2026 年 5 月开工'),
40:('国家“双一流”建设学科', '教育学 · 生态学 · 统计学', '华东师范大学'),
41:('浙江天童', '林间的调查', '每五年开展一次群落调查'),
42:('河口海岸研究', '青草沙水源地', '1990 年  /  陈吉余提出水源地设想'),
43:('跨越国界的合作', '上海纽约大学', '2012 年成立'),
44:('青海大通', '回母校教语文', '杨明烨  /  华东师大 2025 届“优师计划”毕业生'),
46:('2026  /  第三张合影', '数学馆前', '我们班的毕业照'),
}
cues={
0:'最后一页，留给我们',
3:'我走进了相册',
7:'同一座礼堂，两次开学',
11:'从各地来的新同学',
14:'第一张合影',
17:'又回到那间教室',
21:'相机还拍过一本书',
25:'三十五年后再按快门',
30:'从一座校门到另一座',
33:'孩子们也读《诗经》',
36:'翻回最后一页',
41:'镜头外的华师大',
45:'还差你呢',
}
plates=['bridge', 'bridge', 'bridge', 'oldhall', 'oldhall', 'leave', 'leave', 'return46', 'return46', 'found', 'found', 'welcome', 'welcome', 'welcome', 'class55', 'class55', 'class55', 'lesson61', 'lesson61', 'build72', 'build72', 'dance', 'defense', 'defense', 'defense', 'lib89', 'lib89', 'reunion90', 'reunion90', 'reunion90', 'gate94', 'gate94', 'gate94', 'boat', 'boat', 'boat', 'gate', 'walk', 'air', 'air', 'today', None, None, 'air', 'today', 'back', 'approach', 'invite', 'posed', 'posed', 'posed']
def stamp(f):
 ms=round(f*1000/24)
 return '%02d:%02d:%02d,%03d'%(ms//3600000,ms//60000%60,ms//1000%60,ms%1000)
def make():
 info=json.loads(Path('segments.json').read_text())
 assert len(info)==len(lines)==len(plates)
 frames=[115, 229, 85, 162, 161, 145, 153, 122, 142, 184, 113, 114, 126, 89, 137, 145, 104, 131, 119, 136, 135, 107, 120, 159, 126, 147, 126, 119, 147, 181, 150, 113, 142, 135, 143, 154, 155, 112, 149, 164, 150, 156, 154, 166, 147, 176, 133, 180, 124, 133, 137]
 print('total',sum(frames),sum(frames)/24)
 shots=[];start=0;num=0;srt=''
 for i,(shot,_,w) in enumerate(lines):
  a,b,gaps=info[i];f=frames[i];n=math.ceil((b-a)/1000)
  assert f>=n+8,(i,f,n)
  pad=30 if i==47 else 24 if i==48 else int((f-n)*(.35 if i in (9,16,29,35,48,49) else .44))
  words=w.split('|') if w else []
  caps=[];breaks=[0]
  for j in range(1,len(words)):
   target=n*sum(len(s)for s in words[:j])/max(len(w)-len(words)+1,1)
   choices=[(x+y)*.12 for x,y in gaps if abs((x+y)*.12-target)<.145*n and (x+y)*.12>breaks[-1]+15]
   breaks.append(round(min(choices,key=lambda v:abs(v-target))if choices else target))
  breaks.append(n+3)
  for j,txt in enumerate(words):
   t0=start+pad+breaks[j]-(2 if j==0 else 0);t1=min(start+f,start+pad+breaks[j+1]);num+=1
   caps.append([t0,t1,txt])
   srt+=f'{num}\n{stamp(t0)} --> {stamp(t1)}\n{txt}\n\n'
  shots.append(dict(i=i,id=shot,start=start,len=f,offset=pad,subs=caps,tag=labels.get(i),plate=plates[i]))
  start+=f
 ch=list(cues)
 Path('chapters.txt').write_text(';FFMETADATA1\n'+''.join(f'[CHAPTER]\nTIMEBASE=1/24\nSTART={shots[k]["start"]}\nEND={shots[ch[j+1]]["start"]if j+1<len(ch)else start}\ntitle={cues[k]}\n'for j,k in enumerate(ch)))
 Path('shots.json').write_text(json.dumps(shots,ensure_ascii=False))
 Path('ECNU-Witness.srt').write_text(srt.rstrip()+'\n')
 print('min caption time',min((b-a)/24 for x in shots for a,b,w in x['subs']))
if __name__=='__main__':make()
