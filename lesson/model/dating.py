import json,re,math
from pathlib import Path
Y=[1930,1946,1951,1956,1965,1975,1984,1995,2005,2015,2021,2026]
explicit={'113655498':1930,'375944085':1946,'375969083':1946,'116940018':1934,'116940055':1934,'116940064':1952,'114518346':1954,'114518334':1954,'114518343':1954,'114518345':1954,'116941145':1954,'114518352':1960,'116940017':2004,'5699952':1989,'377707518':1953}
for k in [375232310,375232311,375232312,375232313,377487691,377487689,375232314,375232316]:explicit[str(k)]=2004
def lookup(k,dates):
 k=str(k)
 if k in explicit:return explicit[k]
 if k.isdigit():return dates.get(k,[2021])[0]
 return int(k[1:])if k.startswith('y')else 2021
def tag(n,c):
 if c.startswith('中山北路正门'):return 'y2021'
 if c.startswith('群贤堂'):
  if any(a in n for a in ['五星','旗杆']):return 'y1951'
  if any(a in n for a in ['棕榈','石球','红叶']):return 'y2015'
  if '匾书' in n:return 'inscription'
  return '113655498'
 if c.startswith('思群堂'):return 'y2021' if '校史馆' in n else '375944085'
 if c.startswith('办公楼'):return '116940064'
 if c.startswith('三馆'):return 'y1967'
 if c.startswith('理科三馆'):return '114518346'
 if c.startswith('理科大楼'):return '116940017'
 if c.startswith('计算机楼'):return '116941142'
 if c.startswith('枣阳路'):return 'y1995'
 if c.startswith(('01','02')):return n.split()[-1]
 if c.startswith('03'):
  if '场地基底' in n:return 'earth'
  if '路缘' in n:return 'y1984'
  if '绿化带' in n:return 'y1984'
  if '标线'in n:return 'y2015'
  return 'y2021'
 if c.startswith('04'):
  if '赤水桥'in n:return 'y1947'
  if n=='丽虹桥':return 'y1937'
  if '伸缩缝'in n:return 'y2015'
  if '叠涩'in n:return 'y1937'
  if '驳岸'in n or '荷叶'in n or '叶脉'in n:return 'y1930'
  return 'y2005' if '桥'in n else 'y2015'
 if c.startswith('05'):return 'y2005'
 if c.startswith('07'):return 'y2005' if '小汽车'in n else 'y1995'
 if c.startswith('08'):
  if '基底'in n or '苏州河'in n:return 'earth'
  if '内环'in n:return 'y1994'
  return 'y2005' if '汽车' in n else 'y1995'
 if c.startswith('14'):return 'y2021' if '箭头' in n else 'y2016'
 return 'y2021'
def extra(k):
 if k.startswith('grounds'):return 'y2015'
 if k.startswith('gardens'):return 'y2021' if k in ['gardens0','gardens11','gardens12','gardens13']else 'y2015'
 if k in ['113655498','375944085','116940064']:return 'y2015'
 return k
def when(k,year,dates):
 if k.startswith('old'):return int(k[3:7])<=year<=int(k[7:])
 if k=='earth':return True
 if k=='inscription':return year<1951 or year>=2010
 if k.startswith('until'):return year<int(k[5:])
 return year>=lookup(k,dates)
