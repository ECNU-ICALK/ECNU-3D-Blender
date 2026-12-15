# SPDX-License-Identifier: MIT
"""Audit the packed project. Add -- --preview to render both views of each scene."""
import bpy,sys
from pathlib import Path

scenes=list(bpy.data.scenes)
assert [s['镜头代号'] for s in scenes]==['analog','loupe','terminal','platform','imaging','chips','remapped']
assert len(bpy.data.cameras)==14 and bpy.context.scene==scenes[0]
assert not bpy.data.libraries and not bpy.data.actions
assert all(not p or p.startswith('//') for p in bpy.utils.blend_paths(absolute=False,packed=True))
assert all(img.packed_file and img.filepath.startswith('//') for img in bpy.data.images
           if img.type not in ('RENDER_RESULT','COMPOSITING'))
print('AUDIT',len(scenes),'scenes',len(bpy.data.meshes),'meshes',len(bpy.data.images),'images',len(bpy.data.materials),'materials',flush=True)
assert scenes[-1].camera.matrix_world==scenes[-2].camera.matrix_world
assert scenes[-1].camera.data.lens==scenes[-2].camera.data.lens
for s in scenes:
    assert s.camera and sum(o.type=='CAMERA' for o in s.objects)==2
    assert sum(o.type=='MESH' for o in s.objects)>5 and any(o.type=='LIGHT' for o in s.objects)
    if s['镜头代号'] in ('chips','remapped'):
        assert sum('量子比特标记' in o.name for o in s.objects)==12
        assert sum('通信路径' in o.name for o in s.objects)==7
    print('PASS',s.name,len(s.objects),s.camera.name,flush=True)
    if '--preview' in sys.argv:
        bpy.context.window.scene=s
        s.render.resolution_x,s.render.resolution_y=544,255
        s.cycles.samples=3
        s.cycles.max_bounces=3
        s.cycles.use_denoising=True
        s.render.image_settings.file_format='JPEG'
        s.render.image_settings.quality=92
        original=s.camera
        for camera in [original,*[o for o in s.objects if o.type=='CAMERA' and o!=original]]:
            s.camera=camera
            prefix='' if camera==original else 'alt'
            s.render.filepath=str(Path(__file__).resolve().parent/'build'/(prefix+s.name[:2]+'.jpg'))
            bpy.ops.render.render(write_still=True,scene=s.name)
