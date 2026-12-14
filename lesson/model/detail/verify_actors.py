# SPDX-License-Identifier: MIT
"""Smoke-test add_actors in a factory scene. No input .blend is needed.
blender -b --factory-startup --python-exit-code 1 -P verify_actors.py
Optional arguments after -- are the binary path and a new output directory.
"""
from pathlib import Path
import sys
import tempfile
import bpy
import numpy as np

here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
from add_actors import add_actors, SCENE, COLOR


def verify(s):
    models=[o for o in s.objects if o.get('角色部件')]
    assert len(models)==62 and len({o.parent for o in models})==5
    assert len(s.timeline_markers)==4 and len([o for o in s.objects if o.type=='CAMERA'])==4
    assert len([o for o in s.objects if o.type=='LIGHT'])==3
    nv=nf=0
    for o in models:
        me=o.data
        assert o.type=='MESH' and me.has_custom_normals
        assert me.color_attributes[COLOR].domain=='POINT'
        assert me.color_attributes[COLOR].data_type=='BYTE_COLOR'
        assert not me.validate(verbose=False,clean_customdata=False),o.name
        assert not me.validate_material_indices()
        rgb=np.empty(4*len(me.vertices),dtype=np.float32)
        me.color_attributes[COLOR].data.foreach_get('color_srgb',rgb)
        assert np.isfinite(rgb).all() and rgb[::4].max()>.01 and rgb[3::4].min()==1
        xyz=np.empty(3*len(me.vertices),dtype=np.float32)
        me.vertices.foreach_get('co',xyz)
        assert np.isfinite(xyz).all()
        nv+=len(me.vertices)
        nf+=len(me.polygons)
    assert nv>115000 and nf>240000
    assert all(not slot.material.node_tree.nodes.get('Image Texture')
               for o in models for slot in o.material_slots)
    badges=[o for o in s.objects if o.type=='CURVE' and o.name.startswith('胸牌')]
    assert len(badges)==1 and len(badges[0].data.splines)>=25
    print('Verified',len(models),'editable parts,',nv,'vertices,',nf,'triangles,',
          len(s.objects),'objects,',s.name,flush=True)


def demo(path,folder):
    if bpy.data.filepath or not bpy.app.background:
        raise RuntimeError('Use --factory-startup -b without an input .blend')
    before={s.name:tuple(sorted(o.name for o in s.objects)) for s in bpy.data.scenes}
    active=bpy.context.window.scene
    s=add_actors(path)
    assert s.name==SCENE
    assert bpy.context.window.scene==active
    assert len(bpy.data.scenes)==len(before)+1
    assert all(tuple(sorted(o.name for o in bpy.data.scenes[name].objects))==objects
               for name,objects in before.items())
    verify(s)
    # Only the new objects are saved into the standalone sample.
    for old in before:
        bpy.data.scenes.remove(bpy.data.scenes[old])
    bpy.context.window.scene=s
    folder.mkdir(exist_ok=True,parents=True)
    example=folder/'ECNU-Characters.blend'
    if example.exists():
        raise FileExistsError('Choose a new output directory')
    bpy.ops.wm.save_as_mainfile(filepath=str(example),compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(example))
    s=bpy.data.scenes[SCENE]
    verify(s)
    assert bpy.context.scene==s
    for i in (1,2,3,4):
        s.frame_set(i)
        assert s.camera==next(m.camera for m in s.timeline_markers if m.frame==i)
    print('Verified all camera markers after re-opening',example,flush=True)


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    path=Path(args[0]) if args else here/'actors.bin.gz'
    if len(args)>1:
        demo(path,Path(args[1]))
    else:
        with tempfile.TemporaryDirectory() as work:
            demo(path,Path(work))
