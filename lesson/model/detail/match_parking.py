"""Optional. Derive parking replacement ranges from ECNU-Lesson.blend and assets/mesh.bin.gz."""
import bpy,collections,math
from pathlib import Path
import json,gzip,numpy as n
base=Path(__file__).resolve().parents[2]
p=base/'assets'
cars=[]
for o in bpy.data.objects:
 if not o.name.startswith('小汽车 · '):continue
 ob=o.name.split(' · ')[1]
 cars.append([*o.location[:],o.rotation_euler.z,ob.split('.')[0],ob])
data=gzip.decompress((p/'mesh.bin.gz').read_bytes())
offset=0
def get(dt,s):
 global offset
 b=n.frombuffer(data,dt,s,offset);offset+=b.nbytes;offset=(offset+3)&~3
 return b
d=collections.defaultdict(list)
for h,(N,M,sm,x,y,z,big,fine,key) in enumerate(json.loads((p/'chunks.json').read_bytes())):
 v=get('u2'if sm else 'i4',N*3).reshape(3,-1).astype('i4').T+n.array((x,y,z),'i4')
 idx=get('u4' if big else 'u2',M*3).reshape(-1,3)
 col=get('u4',M).view('u1').reshape(-1,4)
 if key!='y2005': continue
 a=v[idx]*.001;lo=a.min(axis=(0,1));hi=a.max(axis=(0,1));q=a.mean(axis=1)
 for j,(x,y,z,angle,name,ob) in enumerate(cars):
  if x<lo[0]-3 or x>hi[0]+3 or y<lo[1]-3 or y>hi[1]+3:continue
  dx,dy,dz=(q-[x,y,z]).T;t=math.cos(angle);u=math.sin(angle)
  mask=(abs(dx*t+dy*u)<2.32)&(abs(dy*t-dx*u)<1.006)&(dz<1.8)&(dz>-.004)
  if mask.any():d[j].append([h,mask.sum(),n.where(mask)[0].min(),n.where(mask)[0].max()])
exact=[j for j in d if sum(i[1]for i in d[j])==512 and all(q-p+1==m for h,m,p,q in d[j])]
print(len(exact),'contiguous matches')
slices=collections.defaultdict(list);rows=[]
for j in exact:
 x,y,z,a,name,ob=cars[j]
 for h,m,lo,hi in d[j]:slices[h].append([int(lo),int(hi)+1])
 rows.append([round(x,5),round(y,5),round(z,4),round(a,5),name,ob])
assert len(rows)==657
(base/'src/parking.json').write_text(json.dumps(dict(slices=slices,rows=rows),ensure_ascii=False,separators=(',',':')))
