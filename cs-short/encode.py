"""Build the 1080p and 720p masters with matching timecodes and audio."""
import subprocess as sp, os, shutil, time, sys
from pathlib import Path
ff=os.getenv('FF') or shutil.which('ffmpeg')
root=Path('frames')
out=Path(os.getenv('CS_OUT','release'))
out.mkdir(exist_ok=True)
import json
timeline=json.loads(Path("shots.json").read_text())
starts=[int(x.split('=')[-1])/24 for x in Path('chapters.txt').read_text().splitlines() if x.startswith('START=')]
base=[ff,'-nostdin','-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','-','-i','mix.m4a','-f','ffmetadata','-i','chapters.txt']
def options(w,h,crf,rate,threads,name):
 fx=f'scale={w}:{h}:flags=lanczos:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p'
 return ['-map','0:v:0','-map','1:a:0','-map_metadata','2','-map_chapters','2','-metadata','title=从数学馆到理科大楼 · 华东师范大学计算机学科纪事（那扇门 · 学科史短版）','-metadata','artist=ECNU-ICALK / ECNU-3D-Blender','-vf',fx,'-c:v','libx264','-preset','fast','-threads',str(threads),'-crf',str(crf),'-maxrate',str(rate)+'k','-bufsize',str(2*rate)+'k','-g','48','-force_key_frames',','.join(str(x)for x in starts[:-1]),'-c:a','copy','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1','-movflags','+faststart+write_colr',str(out/name)]
cmd=base+options(1920,1080,19,7950,7,'ECNU-CS-Short.mp4')+options(1280,720,22,2450,3,'ECNU-CS-Short-Share.mp4')
with sp.Popen(cmd,stdin=sp.PIPE) as encoder:
 try:
  for i in range((timeline[-1]['start']+timeline[-1]['len'])):
   file=root/f'{i:05d}.jpg'
   for k in range(1500 if '--wait' in sys.argv else 1):
    if file.exists() and file.stat().st_size>7000:
     b=file.read_bytes()
     if b.startswith(b'\xff\xd8') and b.endswith(b'\xff\xd9'):break
    time.sleep(.08)
   else:raise ValueError(f'Missing or damaged {file}')
   encoder.stdin.write(b)
   if (i+1)%240==0:print('Encoded up to',i+1,flush=True)
 finally:encoder.stdin.close()
 if encoder.wait():raise RuntimeError('Encoding failed')
print('Completed both editions')
