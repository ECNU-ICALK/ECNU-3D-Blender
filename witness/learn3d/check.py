# SPDX-License-Identifier: MIT
"""Verify the saved file and optionally make low-resolution Cycles test renders."""
import bpy,sys
from pathlib import Path
def check():
    scene_count=len(bpy.data.scenes)
    assert scene_count==7 and len(bpy.data.cameras)==14
    assert not bpy.data.libraries and not bpy.data.actions
    for path in bpy.utils.blend_paths(absolute=False,packed=True):
        if path:assert path.startswith('//'),path
    for img in bpy.data.images:
        if img.type in ('RENDER_RESULT','COMPOSITING'):continue
        assert img.packed_file and img.filepath.startswith('//'),img.name
    print('AUDIT',scene_count,'scenes',len(bpy.data.meshes),'meshes',len(bpy.data.images),'images',len(bpy.data.materials),'materials',flush=True)
    for s in bpy.data.scenes:
        assert s.camera and sum(o.type=='CAMERA' for o in s.objects)==2
        print('PASS',s.name,len(s.objects),s.camera.name,flush=True)
        if '--preview' in sys.argv:
            bpy.context.window.scene=s
            s.render.resolution_x=640
            s.render.resolution_y=300
            s.cycles.samples=4
            s.cycles.max_bounces=11 if s.name.startswith("07") else 4
            s.cycles.use_denoising=True
            s.render.image_settings.file_format='JPEG'
            s.render.image_settings.quality=94
            s.render.filepath=str(Path(__file__).resolve().parent/'build'/(s.name[:2]+'.jpg'))
            bpy.ops.render.render(write_still=True,scene=s.name)
            s.camera=next(o for o in s.objects if o.type=='CAMERA' and o!=s.camera)
            s.render.filepath=str(Path(__file__).resolve().parent/'build'/('alt'+s.name[:2]+'.jpg'))
            bpy.ops.render.render(write_still=True,scene=s.name)
check()
