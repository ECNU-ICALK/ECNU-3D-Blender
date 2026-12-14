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
for t,year in r['periods']:
 test(1+round(t*fps))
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
