# SPDX-License-Identifier: MIT
"""Verify the saved file and optionally make low-resolution Cycles test renders."""
import bpy,sys
from pathlib import Path
def check():
    scene_count=len(bpy.data.scenes)
    assert scene_count==15 and len(bpy.data.cameras)==30
    assert not bpy.data.libraries and not bpy.data.actions
    for path in bpy.utils.blend_paths(absolute=False,packed=True):
        if path:assert path.startswith('//'),path
    for img in bpy.data.images:
        if img.type in ('RENDER_RESULT','COMPOSITING'):continue
        assert img.packed_file and img.filepath.startswith('//'),img.name
    print('AUDIT',scene_count,'scenes',len(bpy.data.meshes),'meshes',len(bpy.data.images),'images',len(bpy.data.materials),'materials',flush=True)
    keys=[s['镜头代号'] for s in bpy.data.scenes]
    assert len(set(keys))==scene_count and keys[-2:]==['scanner','imaging']
    for s in bpy.data.scenes:
        assert s.camera and sum(o.type=='CAMERA' for o in s.objects)==2
        print('PASS',s.name,len(s.objects),s.camera.name,flush=True)
        if s['镜头代号'] in ('scanner','imaging'):
            assert len([o for o in s.objects if o.type=='MESH'])>5
            assert any(o.type=='LIGHT' for o in s.objects)
        if '--preview' in sys.argv or ('--mri' in sys.argv and s['镜头代号'] in ('scanner','imaging')):
            bpy.context.window.scene=s
            s.render.resolution_x=480
            s.render.resolution_y=225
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
