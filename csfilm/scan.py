from script import *
import numpy as np,shutil,json
ff=os.getenv('FF') or shutil.which('ffmpeg')
def load(i):
 p=Path('voice')/f'{i:02}.mp3'
 if not p.exists():return np.zeros(0,np.float32)
 return np.frombuffer(sp.check_output([ff,'-loglevel','error','-i',p,'-f','f32le','-ar','24000','-ac','1','-']),np.float32)
def get(i):
 y=load(i)
 if not len(y):return 0,0,[]
 pos=np.where(abs(y)>.007)[0]
 a=max(0,int(pos[0])-1780);b=min(len(y),int(pos[-1])+3000)
 y=y[a:b]
 p=np.where(np.max(np.abs(y[:len(y)//240*240].reshape(-1,240)),1)<.012)[0]
 chunks=np.split(p,np.where(np.diff(p)>1)[0]+1)
 return a,b,[(int(s[0]),int(s[-1]))for s in chunks if len(s)>6]
if __name__=='__main__':
 info=list(cf.ThreadPoolExecutor(5).map(get,range(len(lines))))
 Path('segments.json').write_text(json.dumps(info))
 total=0
 for i,(a,b,c)in enumerate(info):
  L=(b-a)/24000
  print(i,lines[i][0],round(L,2),lines[i][1])
  total+=L
 print('total',total)
