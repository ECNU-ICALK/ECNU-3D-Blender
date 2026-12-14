from pathlib import Path
import subprocess as sp,numpy as np,sys,os,hashlib
root=Path(os.getenv('DROP','release'))
ff=os.getenv('FF') or ('./ff' if Path('ff').exists() else 'ffmpeg')
def ffdata(*args):
 return sp.check_output([ff,'-nostdin','-xerror','-v','error',*map(str,args)])
def sound(file):
 return hashlib.sha256(ffdata('-i',file,'-map','0:a:0','-vn','-c:a','copy','-f','adts','-')).hexdigest()
def run(target):
 name,wh={'wide':('ECNU-Bell.mp4','2560x1072'),'share':('ECNU-Bell-Share.mp4','1280x536'),'tall':('ECNU-Bell-Mobile.mp4','1080x1920')}[target]
 f=root/name
 s=sp.run([ff,'-hide_banner','-i',str(f)],stderr=sp.PIPE,text=True).stderr
 assert all(x in s for x in ['Duration: 00:01:36.00','24 fps','48000 Hz, stereo','bt709',wh,'start: 0.000000']),s[:1000]
 assert s.count('Chapter #')==9
 assert sound(f)==sound('../lesson/assets/bell.m4a')
 print(target,'audio identical, 9 chapter markers, BT.709, 96s',wh)
 scale='90:160' if target=='tall' else '160:67'
 a=np.frombuffer(ffdata('-i',f,'-an','-map','0:v:0','-vf','scale='+scale+',format=gray','-pix_fmt','gray','-f','rawvideo','-'),dtype=np.uint8).reshape(-1,int(np.prod(list(map(int,scale.split(':')))))).astype(np.float32)
 assert len(a)==2304 and min(a.mean(axis=1))>11
 diff=np.abs(np.diff(a,axis=0)).mean(axis=1)
 frozen=np.where(diff==0)[0]
 print(target,'frames',len(a),'repeated',frozen,'largest changes',np.argsort(-diff)[:15]+1)
 assert all(x>=2280 for x in frozen)
 print(target,'PASS')
if __name__=='__main__':
 for n in sys.argv[1:] or ['wide','tall','share']:run(n)
