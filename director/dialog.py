from pathlib import Path
import json, time, concurrent.futures, subprocess
# Original dramatic lines, no quotations.
lines=[
 (.93,'Xiaoyi','同学，理科大楼怎么走啊？',0,2),
 (3.93,'Xiaoxiao','走，我带你去。',-6,0),
 (8.67,'Xiaoyi','哎？',-10,2),
 (10.50,'Xiaoyi','大夏大学？',-11,2),
 (18.37,'Yunyang','快，思群堂，开学典礼要开始了！',4,6),
 (23.12,'Xiaoyi','你也是新生？',-6,1),
 (27.49,'Xiaoxiao','那年秋天，我跟你一样。',-10,-4),
 (31.44,'Xiaoxiao','头一回过这道门。',-9,-3),
 (37.5,'Yunxi','借过一下！',6,6),
 (41.86,'Xiaoyi','慢点儿，等我！',1,4),
 (50.72,'Xiaoxiao','你看，连门都换了。',-11,-1),
 (56.13,'Xiaoyi','那你还认得路吗？',-8,1),
 (62.23,'Xiaoxiao','过了丽娃河，往右拐。',-9,-4),
 (67.36,'Xiaoxiao','那年，也有人这样，给我带过路。',-11,-5),
 (77.08,'Xiaoxiao','到了。前面就是理科大楼。',-10,-2),
 (81.18,'Xiaoyi','谢谢你，学姐。',-10,1),
 (85.12,'Yunxi','同学，请问，报到往哪儿走？',-3,6),
 (89.15,'Xiaoyi','走，我带你去。',-6,2)
]
def gen(item):
 i,(at,voice,txt,speed,pitch)=item
 f=Path(f'voice/{i:02}.mp3')
 if f.exists() and f.stat().st_size>1100:return
 for k in range(4):
  spoken=txt
  p=subprocess.run(['uvx','edge-tts','--text',spoken,'--voice','zh-CN-'+voice+'Neural',f'--rate={speed:+d}%',f'--pitch={pitch:+d}Hz','--write-media',str(f)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
  if p.returncode==0:print(i,txt,f.stat().st_size,flush=True);return
  print('fail',i,p.stdout.decode()[-126:],flush=True);time.sleep(k+2)
if __name__=='__main__':
 Path('voice').mkdir(exist_ok=True)
 Path('lines.json').write_text(json.dumps(lines,ensure_ascii=False,indent=1))
 with concurrent.futures.ThreadPoolExecutor(3)as ex:list(ex.map(gen,enumerate(lines)))
