"""Verify both published videos by actually decoding them and identifying the eight chapters."""
import os,hashlib,sys,shutil,subprocess as sp,re
from pathlib import Path
import numpy as np
ff=os.environ.get('FF') or shutil.which('ffmpeg')
base=Path(os.environ.get('D','release'))
def call(*args):
 return sp.check_output([ff,'-hide_banner','-v','error','-xerror',*map(str,args)])
def adts(f):
 return hashlib.sha256(call('-i',f,'-map','0:a:0','-c','copy','-f','adts','-')).hexdigest()
def check(f,width,height):
 log=sp.run([ff,'-hide_banner','-i',str(f)],capture_output=True).stderr.decode()
 assert '00:04:36.00' in log and '24 fps' in log and f'{width}x{height}' in log and 'bt709' in log and '48000 Hz, stereo' in log
 for sec in (0,16,44,88,128,156,200,236):assert 'start %d.000000'%sec in log
 with f.open('rb') as stream:
  b=stream.read(1024*1024)
  assert 0<b.find(b'moov')<b.find(b'mdat')
 assert adts(f)==adts('river.m4a')
 raw=call('-i',f,'-map','0:v:0','-vf','scale=112:64:flags=area,format=gray','-fps_mode','passthrough','-f','rawvideo','-')
 frames=np.frombuffer(raw,dtype=np.uint8).reshape((-1,64,112))
 assert len(frames)==6624
 m=frames.mean((1,2));assert min(m)>8 and max(m)<249
 delta=np.abs(np.diff(frames.astype(np.int16),axis=0)).mean((1,2))
 idx=np.flatnonzero(delta>34)
 print(f.name, 'frames',len(frames),'light range',round(m.min(),1),round(m.max(),1),'cuts/flash',idx.size,'max',round(delta.max(),1),'at',round(np.argmax(delta)/24,2),flush=True)
 print('large visual changes',np.round((idx+1)/24,2))
 print('PASS: audio, timeline, complete decode, BT.709, faststart',flush=True)
if __name__=='__main__':
 check(base/'ECNU-River-Share.mp4',1280,720)
 check(base/'ECNU-River.mp4',1920,1080)
