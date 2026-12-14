"""Encode masters from rendered JPEG sequences. Run from the source root.
Use --wide/--tall for frame folders and --out to select an output directory.
"""
import argparse,os,subprocess as sp,shutil
from pathlib import Path
def encode():
 args=argparse.ArgumentParser(description=__doc__)
 args.add_argument('--wide',type=Path,default=Path('filmframes'))
 args.add_argument('--tall',type=Path,default=Path('mobileframes'))
 args.add_argument('--out',type=Path,default=Path('release'))
 args.add_argument('targets',nargs='*')
 cfg=args.parse_args()
 ff=os.getenv('FF') or shutil.which('ffmpeg')
 if not ff:args.error("FFmpeg is required")
 cfg.out.mkdir(exist_ok=True,parents=True)
 variants={'wide':(cfg.wide,2560,1072,16,'31M','62M','ECNU-Bell.mp4'),
           'share':(cfg.wide,1280,536,21,'3800k','7600k','ECNU-Bell-Share.mp4'),
           'tall':(cfg.tall,1080,1920,18,'9800k','19600k','ECNU-Bell-Mobile.mp4')}
 for k in cfg.targets or variants:
  src,w,h,crf,rate,buf,name=variants[k]
  for i in range(2304):
   f=src/f'{i:05d}.jpg'
   if not f.exists() or f.stat().st_size<7800:raise ValueError(f'Missing or damaged frame {f}')
  filt=f'scale={w}:{h}:flags=lanczos:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p'
  target=cfg.out/name
  print('Encoding',target,flush=True)
  sp.run([ff,'-nostdin','-v','error','-stats','-y','-framerate','24','-i',str(src/'%05d.jpg'),'-i','../lesson/assets/bell.m4a','-f','ffmetadata','-i','chapters.txt','-map','0:v:0','-map','1:a:0','-map_metadata','2','-map_chapters','2','-vf',filt,'-c:v','libx264','-threads','7','-preset','fast','-crf',str(crf),'-maxrate',rate,'-bufsize',buf,'-c:a','copy','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1','-movflags','+faststart+write_colr',str(target)],check=True)
if __name__=='__main__': encode()
