# SPDX-License-Identifier: MIT
"""Verify the saved file and optionally make low-resolution Cycles test renders."""
import bpy,sys
from pathlib import Path
def check():
    scene_count=len(bpy.data.scenes)
    assert scene_count==16 and len(bpy.data.cameras)==32
    assert not bpy.data.libraries and not bpy.data.actions
    for path in bpy.utils.blend_paths(absolute=False,packed=True):
        if path:assert path.startswith('//'),path
    for img in bpy.data.images:
        if img.type in ('RENDER_RESULT','COMPOSITING'):continue
        assert img.packed_file and img.filepath.startswith('//'),img.name
    print('AUDIT',scene_count,'scenes',len(bpy.data.meshes),'meshes',len(bpy.data.images),'images',len(bpy.data.materials),'materials',flush=True)
    keys=[s['镜头代号'] for s in bpy.data.scenes]
    assert len(set(keys))==scene_count and keys[-3:]==['scanner','imaging','answer']
    assert bpy.context.scene['镜头代号']=='answer'
    for s in bpy.data.scenes:
        assert s.camera and sum(o.type=='CAMERA' for o in s.objects)==2
        print('PASS',s.name,len(s.objects),s.camera.name,flush=True)
        if s['镜头代号'] in ('scanner','imaging'):
            assert len([o for o in s.objects if o.type=='MESH'])>5
            assert any(o.type=='LIGHT' for o in s.objects)
        if s['镜头代号']=='answer':
            assert s.camera.name.endswith('影片镜位')
            screen=s.objects['16 · EduChat 屏幕']
            tree=screen.active_material.node_tree
            texture=next(node for node in tree.nodes if node.type=='TEX_IMAGE')
            assert texture.image.size[0]>=1920
            assert texture.image.packed_file and any(n.type=='EMISSION' for n in tree.nodes)
        if s['镜头代号'] in ('bench','answer'):
            bits=sorted((o for o in s.objects if '位权' in o),key=lambda lamp:lamp.matrix_world.translation.x)
            assert [o['位权'] for o in bits]==[2**k for k in reversed(range(8))]
            pattern=''.join(str(int(o['灯亮'])) for o in bits)
            assert pattern=='00110111' and int(pattern,2)==55
            print('BITS',s.name,pattern,int(pattern,2),flush=True)
        if '--preview' in sys.argv or ('--edu' in sys.argv and s['镜头代号'] in ('answer','bench')) or ('--mri' in sys.argv and s['镜头代号'] in ('scanner','imaging')):
            bpy.context.window.scene=s
            if s['镜头代号'] in ('answer','bench'):
                s.render.resolution_x,s.render.resolution_y=960,450
            else:
                s.render.resolution_x,s.render.resolution_y=480,225
            s.cycles.samples=4
            s.cycles.max_bounces=3
            s.cycles.use_denoising=True
            s.render.image_settings.file_format='JPEG'
            s.render.image_settings.quality=94
            original=s.camera
            for camera in [original,*[o for o in s.objects if o.type=='CAMERA' and o!=original]]:
                s.camera=camera
                prefix='' if camera==original else 'alt'
                s.render.filepath=str(Path(__file__).resolve().parent/'build'/(prefix+s.name[:2]+'.jpg'))
                bpy.ops.render.render(write_still=True,scene=s.name)
check()
