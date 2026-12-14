import bpy,numpy as np
from mathutils import Vector
D=bpy.data
s=bpy.context.scene
assert len(D.scenes)==7
study=next(c for c in D.scenes if c.name.startswith('07'))
assert study.frame_end==4 and len(study.timeline_markers)==4
pieces=[o for o in study.objects if o.get('角色部件')]
assert len(pieces)==62
print('Character study',len(pieces),sum(len(o.data.vertices)for o in pieces),sum(len(o.data.loop_triangles) for o in pieces))
assert sum(o.type=='MESH' and o.data.name.startswith('共享轿车')for o in s.objects)==657
o=s.objects['华夏路 · 校内道路、人行道与路缘']
for secs,when in [(0,1),(18,0),(320,0),(323,1),(330,0),(366,0),(368,1),(399,1)]:
 s.frame_set(round(secs*24)+1)
 k=o.data.shape_keys.key_blocks[1]
 assert k.value==when
 if when:
  for p in k.data:
   x,y,z=p.co[:]
   if 90<y<108 and abs(z-.158)<.001:
    d=x-436.847+(y-98.29)*(.24541 if y>98.29 else .28113)
    assert not -5.64<d<5.64,(x,y,z,d)
 print('s',secs,'kerb',k.value)
assert not any(i.source=='FILE'and not i.packed_file for i in D.images)
print('PASS')
