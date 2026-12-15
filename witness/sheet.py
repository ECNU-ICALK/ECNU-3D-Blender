from pathlib import Path
from PIL import Image,ImageDraw
import sys,json,math
shots=json.load(open('shots.json'))
def sheet(p,links,n=3,w=400):
 h=math.ceil(w*9/16)
 im=Image.new('RGB',(n*w,math.ceil(len(links)/n)*(h+16)),(18,20,24));d=ImageDraw.Draw(im)
 for i,path in enumerate(links):
  x=i%n*w;y=i//n*(h+16)
  if not path.exists():continue
  with Image.open(path)as a:a.thumbnail((w,h));im.paste(a,(x,y))
  j=int(path.stem)
  s=next(t for t in shots if t['start']<=j<t['start']+t['len'])
  d.text((x+5,y+h),str(s['i'])+' '+s['id']+' '+str(j))
 im.save(p,quality=92)
if __name__=='__main__':
 folder=Path(sys.argv[1])
 sheet(sys.argv[2],sorted(folder.glob('*.jpg')),int(sys.argv[3]) if len(sys.argv)>3 else 3,int(sys.argv[4])if len(sys.argv)>4 else 400)
