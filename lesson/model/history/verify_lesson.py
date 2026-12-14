"""Check the saved campus lesson in Blender. PROOF_DIR and PROOF_TIMES request Cycles stills."""
import bpy
from pathlib import Path
import json,os,math
from mathutils import Vector
s=bpy.context.scene
root=Path(__file__).resolve().parents[2]
base=Path(os.getenv('LESSON_DATA',root/'build/blend'))
r=json.loads((base/'lesson.json').read_text())
fps=r['fps']
assert s.camera and s.frame_end==len(r['frames'])==11328 and s.frame_start==1
assert s.render.fps==fps==24 and len(s.timeline_markers)==len(r['rooms'])+len(r['stops'])+1
assert s['动态群像人数']==107 and s['人物数量']==183
if not os.getenv('SILENT_PROOF'):
 assert s.sequence_editor and s.sequence_editor.strips[0].sound.packed_file
 music=s.sequence_editor.strips[0]
 assert abs(music.frame_final_duration-s.frame_end)<=fps,(music.frame_final_duration,s.frame_end)
 print('Packed sound:',music.sound.name,music.frame_final_duration,'frames',flush=True)
# Compare every exported camera sample through the owner's own action slot.
# Blender 4.5 may share an action between camera transforms and lens data.
import numpy as np
import hashlib
def curves(owner):
 ad=owner.animation_data
 return ad.action.layers[0].strips[0].channelbag(ad.action_slot).fcurves
def check_curve(owner,path,index,fn,tolerance):
 fc=curves(owner).find(path,index=index)
 assert fc is not None and len(fc.keyframe_points)==s.frame_end,(path,index)
 xy=np.empty((s.frame_end,2),dtype=np.float32)
 fc.keyframe_points.foreach_get('co',xy.ravel())
 assert np.array_equal(xy[:,0],np.arange(1,s.frame_end+1)),(path,index)
 delta=abs(xy[:,1]-np.array([fn(f) for f in r['frames']]))
 assert np.max(delta)<tolerance,(path,index,int(np.argmax(delta)+1),np.max(delta))
 for i in cut_frames:
  assert fc.keyframe_points[i-1].interpolation=='CONSTANT',(path,index,i)
 return np.max(delta)
cut_frames={i for i,(prev,cur) in enumerate(zip(r['frames'],r['frames'][1:]),1)
            if min(prev['room'],3)!=min(cur['room'],3)}
assert len(cut_frames)==5
err=max(check_curve(s.camera,'location',i,lambda f:f[axis],.00005)
        for i,axis in enumerate('xyz'))
check_curve(s.camera,'rotation_euler',0,lambda f:f['pitch']+math.pi/2,.000001)
check_curve(s.camera,'rotation_euler',2,lambda f:-f['yaw'],.000001)
check_curve(s.camera.data,'lens',0,lambda f:12/math.tan(math.radians(f['fov']*.5)),.00001)
check_curve(s.camera.data,'dof.focus_distance',0,lambda f:f['focus'],.0001)
assert s.camera.data.sensor_fit=='VERTICAL' and s.camera.data.sensor_height==24
print('Camera',s.frame_end,'samples, max axis error',round(float(err)*1000,5),'mm, cuts',sorted(cut_frames),flush=True)
assert all(not p.startswith(('/Users/','/home/')) for p in bpy.utils.blend_paths(absolute=False,packed=True))
if not os.getenv('SILENT_PROOF'):
 sound_path=Path(os.getenv('LESSON_AUDIO',root/'assets/lesson.m4a'))
 assert hashlib.sha256(music.sound.packed_file.data).digest()==hashlib.sha256(sound_path.read_bytes()).digest()
 assert music.frame_final_start==1 and abs(music.frame_final_duration-s.frame_end)<=1
assert len(s.timeline_markers)==len(set(m.frame for m in s.timeline_markers))
assert {m.frame for m in s.timeline_markers}=={1+round(row['time']*fps) for row in r['stops']}|{1+round(row['start']*fps) for row in r['rooms']}|{1+round(r['rooms'][-1]['end']*fps)}
text=next(t.as_string() for t in bpy.data.texts if t.name.startswith('05 ·'))
assert all(comment in text for _,comment,*_ in r['notes'])
events=next(t.as_string() for t in bpy.data.texts if t.name.startswith('02 · 校园人物'))
sources=json.loads((root/'assets/references.json').read_text(encoding='utf8'))
assert all(item['text'] in events and item['url'] in events for item in sources['events'])
for t in r['sections']:
 assert 0<=t[0]<s.frame_end/fps

rooms=[o for o in s.objects if o.get('室内源场景')]
assert len(rooms)==4
gates=[o for o in s.objects if o.get('年代') and '东门 ·' in o.name]
def test(i):
 s.frame_set(i)
 f=r['frames'][i-1]
 assert (s.camera.location-Vector((f['x'],f['y'],f['z']))).length<.0005
 a,p=f['yaw'],f['pitch']
 axis=Vector((math.sin(a)*math.cos(p),math.cos(a)*math.cos(p),math.sin(p)))
 assert (s.camera.matrix_world.to_3x3() @ Vector((0,0,-1))).dot(axis)>.99999
 assert abs(s.camera.data.lens-12/math.tan(math.radians(f['fov']*.5)))<.001
 active=[o['年代'] for o in gates if not o.hide_render]
 assert active==([f['year']] if f['year']<2021 else []),(i,active,f['year'])
 active=[o for o in rooms if not o.hide_render]
 assert len(active)==int(f['room']>=0),(i,f['room'],active)
 if active:
  o=active[0]
  assert not o.hide_viewport and o.instance_collection and o.instance_collection.all_objects
  assert o['室内源场景'].startswith(['03','02','04','05','05'][f['room']])
  assert (s.camera.location-o.location).length<15
for id,t0,t1 in r['stages']:
 a,b=round((t0+(t1-t0)*.49)*fps)+1,round((t0+(t1-t0)*.57)*fps)+1
 test(a)
 ob=[o for o in s.objects if o.type=='MESH' and not o.hide_render and o.data.shape_keys and o.get('运动说明')]
 assert ob
 keys=[v for o in ob for v in list(o.data.shape_keys.key_blocks)[1:]]
 state=[v.value for v in keys];test(b)
 assert any(abs(v.value-p)>.01 for v,p in zip(keys,state))
 print(id,len(ob),'moving meshes',len(keys),'channels',flush=True)
eras=json.loads((root/'assets/eras.json').read_text(encoding='utf8'))
indexed={}
for obj in s.objects:
 key=obj.get('档案编号')
 if key in eras and obj.type=='MESH' and not obj.name.startswith('开口 ·'):
  indexed.setdefault(key,[]).append(obj)
assert indexed
for t,year in r['periods']:
 i=1+round(t*fps)
 if i>1:test(i-1)
 test(i)
 assert r['frames'][i-1]['year']==year
 for key,all_parts in indexed.items():
  assert (year in eras[key])==any(not o.hide_render for o in all_parts),(year,key)
# Historic interiors appear on the first in-range sample, then disappear
# on the first out-of-range sample. Camera cuts and room changes are separate.
stage_collections=[next(col for col in bpy.data.collections if col.name.startswith(f'幕 {j:02d} · ')) for j in range(1,len(r['stages'])+1)]
for col,(name,start,end) in zip(stage_collections,r['stages']):
 ob=next(o for o in col.all_objects if o.type=='MESH')
 for t,visible in ((start,True),(end,False)):
  i=1+math.ceil(fps*t)
  test(i-1)
  assert ob.hide_render==ob.hide_viewport==visible,(name,i-1)
  test(i)
  assert ob.hide_render==ob.hide_viewport==(not visible),(name,i)
print('Verified both sides of all period and stage boundaries.',flush=True)
for row in r['rooms']:
 for t in [row['start'],(row['start']+row['end'])/2,row['end']]:
  test(round(fps*t));test(1+round(fps*t))
 print(row['title'],'verified',flush=True)
test(s.frame_end)
assert not any(a.source=='FILE' and not a.packed_file for a in bpy.data.images)
assert not bpy.data.libraries
print('All camera, story, visibility and shape animation checks passed.',flush=True)
if os.getenv('PROOF_DIR'):
 out=Path(os.environ['PROOF_DIR']).resolve()
 out.mkdir(exist_ok=True,parents=True)
 s.render.resolution_percentage=30;s.cycles.samples=3
 s.render.use_sequencer=False
 s.render.image_settings.file_format='JPEG'
 for t in os.getenv('PROOF_TIMES','395,408,421,429,440').split(','):
  test(1+round(float(t)*fps))
  s.render.filepath=str(out/('room'+t+'.jpg'))
  bpy.ops.render.render(write_still=True)
