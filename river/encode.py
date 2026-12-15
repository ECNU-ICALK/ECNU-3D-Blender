"""Build the 1080p and 720p masters with matching timecodes and audio."""
import subprocess as sp, os, shutil, time, sys
from pathlib import Path
ff=os.getenv('FF') or shutil.which('ffmpeg')
root=Path('frames')
out=Path(os.getenv('D','release'))
out.mkdir(exist_ok=True)
starts=[0,16,44,88,128,156,200,236,276]
chapters=['相约丽娃河','你记得哪扇校门','从大夏到华东师大','从一本书到一支舞','桥上的风景','从毕业合影到造机','教机器看见校园','再约丽虹桥']
Path('chapters.txt').write_text(';FFMETADATA1\n'+''.join(f'[CHAPTER]\nTIMEBASE=1/1000\nSTART={a*1000}\nEND={b*1000}\ntitle={title}\n'for a,b,title in zip(starts,starts[1:],chapters)))
base=[ff,'-nostdin','-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','-','-i','river.m4a','-f','ffmetadata','-i','chapters.txt']
def options(w,h,crf,rate,threads,name):
 fx=f'scale={w}:{h}:flags=lanczos:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p'
 return ['-map','0:v:0','-map','1:a:0','-map_metadata','2','-map_chapters','2','-metadata','title=丽娃河的两岸 · 华东师范大学中北校区','-metadata','artist=ECNU-ICALK / ECNU-3D-Blender','-vf',fx,'-c:v','libx264','-preset','fast','-threads',str(threads),'-crf',str(crf),'-maxrate',str(rate)+'k','-bufsize',str(2*rate)+'k','-g','48','-force_key_frames',','.join(str(x)for x in starts[:-1]),'-c:a','copy','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1','-movflags','+faststart+write_colr',str(out/name)]
cmd=base+options(1920,1080,17,12500,5,'ECNU-River.mp4')+options(1280,720,21,2650,3,'ECNU-River-Share.mp4')
with sp.Popen(cmd,stdin=sp.PIPE) as encoder:
 try:
  for i in range(6624):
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
