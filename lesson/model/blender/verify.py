from pathlib import Path
import bpy,sys
s=bpy.context.scene
root=Path(__file__).parent
roots={c.name[:2]:c for c in s.collection.children}
assert len(roots['20'].all_objects)==246 and len(roots['22'].all_objects)==9
assert len(s.timeline_markers)==s.frame_end==12
assert s.camera.name.startswith('时空 01')
assert all(im.packed_file or im.source!='FILE' for im in bpy.data.images)
new=next(o for o in s.objects if o.name=='教育发展大楼 · 2026')
deleted=[o for o in s.objects if o.get('北区更新')]
assert deleted
modern=next(o for o in s.objects if o.name=='中山北路正门 · 2021')
gates=[o for o in s.objects if o.get('年代') and '东门 ·'in o.name]
assert len(gates)==10
veg=[o for o in s.objects if o.get('种植数量')]
for i in [12,1,11,2,10,3,9,4,8,6,7,5]:
 y=int(next(m.name for m in s.timeline_markers if m.frame==i))
 s.frame_set(i)
 active=[o for o in gates if o.visible_get()]
 assert len(active)==int(y<2021)
 assert sum(1 for o in gates if o.hide_render is False)==len(active)
 assert not active or active[0]['年代']==y
 assert modern.visible_get()==(y>=2021)
 assert new.visible_get()==(y==2026)
 if y==2026:assert not any(o.visible_get() or not o.hide_render for o in deleted)
 wrong=[o.name for o in roots['18'].all_objects if o.type!='CAMERA' and o.visible_get()!=(i>=11)]
 assert not wrong,wrong[:5]
 assert not(any(o.type=='MESH'and o.hide_render!=o.hide_viewport for o in s.objects))
 print('OK',y,len(active),'plant count',sum(o['种植数量']for o in veg if o.visible_get()),'removed',len(deleted),flush=True)
print('Verified',s.camera.name,len(s.objects),s.render.fps,s.view_settings.exposure,s.cycles.samples,flush=True)
if '--' in sys.argv:
 s.render.resolution_percentage=38
 s.cycles.samples=2
 s.cycles.max_bounces=2
 s.cycles.use_denoising=True
 s.cycles.device='CPU'
 for item in sys.argv[sys.argv.index('--')+1:]:
  i,c=map(int,item.split('-'));s.frame_set(i)
  s.camera=next(o for o in roots['22'].all_objects if o.name.startswith(f'时空 {c:02d}'))
  s.render.filepath=str(root/(item+'.png'))
  bpy.ops.render.render(write_still=True)
