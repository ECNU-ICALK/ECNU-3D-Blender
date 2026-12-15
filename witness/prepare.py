"""Use lossless intermediate speech for timing and mastering."""
from script import *
import shutil
def tempo(i):
 if lines[i][0] in ('invite','request','leave','belong','snap','next','shutter','dance','echo','home'):return '1.00'
 return '1.058'
def pcm(i):
 if not lines[i][2]:return
 sp.run([os.environ.get('FF') or shutil.which('ffmpeg'),'-v','error','-nostdin','-y','-i',f'voice/{i:02}.mp3','-af','atempo='+tempo(i),'-ar','24000','-ac','1',f'pcm/{i:02}.wav'],check=True)
if __name__=='__main__':
 Path('pcm').mkdir(exist_ok=True)
 with cf.ThreadPoolExecutor(4)as ex:list(ex.map(pcm,range(len(lines))))
