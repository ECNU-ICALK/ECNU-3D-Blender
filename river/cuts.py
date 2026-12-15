import numpy as np, os, json, shutil, sys, re, subprocess as sp
from dialog import script
from pathlib import Path
ff=os.getenv('FF') or shutil.which('ffmpeg')
rate=48000
def decode(p,mono=True,effects='anull'):
 return np.frombuffer(sp.check_output([ff,'-v','error','-i',str(p),'-vn','-af',effects,'-ar','48000','-ac','1' if mono else '2','-f','f32le','-']),'<f4')
def trim(x):
 n=np.where(abs(x)>0.009)[0];return x[max(0,n[0]-2400):n[-1]+6300]
def tracks():
 for i,(a,b,w) in enumerate(script):
  name=f'voice/{i:02}.mp3'
  v=trim(decode(name,effects='highpass=f=80'))
  fac=max(.967,len(v)/(rate*(b-a)))
  if __name__=='__main__': print(i,round(len(v)/rate,2),round(b-a,2),round(fac,2),w[:9])
  if fac!=.967:v=trim(decode(name,effects=f'highpass=f=80,atempo={fac:.4f}'))
  yield a,b,w,v
if __name__=='__main__':
 list(tracks())
def subtitle():
 cues=[]
 for i,(a,b,w,x) in enumerate(tracks()):
  duration=len(x)/rate
  units=w.split('|')
  weights=np.array([len(re.sub('[，、。？]','',s))+.5 for s in units])
  targets=np.cumsum(weights)[:-1]/sum(weights)*duration
  start=a-.045
  for j,line in enumerate(units):
   if j==len(targets):end=min(b+.07,a+duration+.24)
   else:
    t=targets[j]
    opts=np.arange(t-.30,t+.30,.01)
    def cost(c):
     v=x[round((c-.06)*rate):round((c+.063)*rate)]
     return np.log(np.mean(v*v)+.0000003)+10*(t-c)**2
    end=a+min(opts,key=cost)
   cues.append([round(start,3),round(end-.018,3),line])
   start=end
 for j,c in enumerate(cues):
  assert c[1]-c[0]>.93 and (not j or cues[j-1][1]<c[0]),c
 Path('words.js').write_text('window.words='+json.dumps(cues,ensure_ascii=False))
 def stamp(x):
  s,ms=divmod(round(x*1000),1000)
  return f'00:{s//60:02d}:{s%60:02d},{ms:03d}'
 Path('ECNU-River.srt').write_text('\n'.join(f'{i+1}\n{stamp(a)} --> {stamp(b)}\n{w}\n' for i,(a,b,w) in enumerate(cues)))
 for a,b,w in cues:
  if len(w)>20 or len(w)/(b-a)>6.9:print(a,w,len(w)/(b-a))
if __name__=='__main__':subtitle()
