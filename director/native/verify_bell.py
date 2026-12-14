"""Run on a freshly reopened director's cut, independent of the build session."""
import hashlib
import json
import math
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Quaternion, Vector

sys.path.insert(0,str(Path(__file__).resolve().parent))
from build_bell import check

args = sys.argv[sys.argv.index('--')+1:]
frames = json.loads(Path(args[0]).read_text(encoding='utf-8'))
folder = Path(args[1])
records = json.loads((folder/'guide.json').read_text(encoding='utf-8'))
D = bpy.data
s = bpy.context.scene

assert s.frame_start==1 and s.frame_end==2304 and s.frame_current==1
assert s.render.fps==24 and s.render.fps_base==1
assert (s.render.resolution_x,s.render.resolution_y,s.render.resolution_percentage)==(2560,1072,100)
assert len(D.scenes)==7
assert not any(o.get('运动说明') for o in s.objects)
assert not any('一堂课有多远' in c.name or '七幕' in c.name for c in s.collection.children)
assert not any(i.source=='FILE' and (not i.packed_file or i.name!='sky.exr') for i in D.images)
assert not any('/Users/' in t.as_string() or '/home/' in t.as_string() for t in D.texts)
if len(args)>2:
    assert len(D.sounds)==1 and D.sounds[0].packed_file
    raw = D.sounds[0].packed_file.data
    assert hashlib.sha256(raw).digest()==hashlib.sha256(Path(args[2]).read_bytes()).digest()
    strip = s.sequence_editor.strips[0]
    print('Embedded score',D.sounds[0].filepath,'frames',strip.frame_final_duration,flush=True)
    assert strip.frame_start==1 and strip.frame_final_duration==2304
else:
    assert not len(D.sounds)

# Dense camera checks on every frame. Frame_set then verifies the actual
# evaluated matrices, vegetation, gate and road profile at all transitions.
def curves(owner):
    ad = owner.animation_data
    return ad.action.layers[0].strips[0].channelbag(ad.action_slot).fcurves


cc,dd = curves(s.camera),curves(s.camera.data)
loc = [cc.find('location',index=i) for i in range(3)]
yaw = cc.find('rotation_euler',index=2)
pitch = cc.find('rotation_euler',index=0)
lens = dd.find('lens')
focus = dd.find('dof.focus_distance')
for i,f in enumerate(frames,1):
    assert all(abs(c.evaluate(i)-f[key])<.0001 for c,key in zip(loc,'xyz'))
    assert abs(math.remainder(yaw.evaluate(i)+f['yaw'],math.tau))<1e-5
    assert abs(pitch.evaluate(i)-math.pi/2-f['pitch'])<1e-5
    assert abs(math.degrees(2*math.atan(12/lens.evaluate(i)))-f['fov'])<.0001
    assert abs(focus.evaluate(i)-f['focus'])<.0001

objects = {o['造型部件']:o for o in s.objects if o.get('造型部件')}
roots = {o['形象序号']:o for o in s.objects if o.get('形象序号') and o.parent is None
         and isinstance(o['形象序号'],int)}
assert len(objects)==sum(len(r['parts']) for r in records)
check(frames,roots)
tested = 0
worst = 0.
for record in records:
    tl = record['timeline']
    roles = [objects[p['id']] for p in record['parts']]
    # All pieces must be visible together, including inherited rigid accessories.
    for o in roles:
        channels = curves(o)
        for name in ('hide_render','hide_viewport'):
            fc = channels.find(name)
            assert [i for i in range(1,2305) if fc.evaluate(i)<.5]==tl
    for ix in sorted({0,len(tl)//2,len(tl)-1}):
        s.frame_set(tl[ix])
        for p,o in zip(record['parts'],roles):
            v=p['tracks'][ix]
            assert (o.location-Vector(v[:3])).length<.0001
            assert abs(o.rotation_quaternion.dot(Quaternion(v[3:7])))>.99999
            assert (o.scale-Vector(v[7:])).length<.0001
            if not p.get('deform'):continue
            data=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
            coords=np.empty(p['n']*3,'f')
            data.vertices.foreach_get('co',coords)
            with (folder/(p['id']+'.motion')).open('rb') as stream:
                stream.seek(ix*coords.nbytes)
                source=np.fromfile(stream,'<f4',len(coords))
            err=float(np.max(np.abs(coords-source)))
            assert err<.001,(o.name,tl[ix],err)
            worst=max(worst,err)
            tested+=1
print('PASS',len(frames),'camera frames;',len(records),'actors;',tested,
      'posed meshes; max sampled error per coordinate',round(worst*1000,5),'mm',flush=True)
