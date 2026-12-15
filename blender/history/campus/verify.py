import bpy,os,math,numpy as np
s=bpy.context.scene
print('Blender',bpy.app.version_string,s.render.engine)
print('Contents',len(s.objects),len(bpy.data.meshes),len(bpy.data.materials))
print('Images',[(i.name,i.filepath,bool(i.packed_file))for i in bpy.data.images])
print('Fonts',[(i.name,i.filepath,i.users)for i in bpy.data.fonts])
assert not any(i.source=='FILE' and not i.packed_file for i in bpy.data.images)
assert not bpy.data.libraries
assert not any(im.library_weak_reference for im in bpy.data.images)
sky=bpy.data.images.get('sky.exr')
assert sky and sky.packed_file and sky.filepath=='//Textures/sky.exr'
assert all(f.filepath==sky.filepath for f in sky.packed_files)
assert not any(font.filepath and font.filepath!='<builtin>' for font in bpy.data.fonts)
assert all(np.isfinite(np.array(o.matrix_local)).all() for o in s.objects)
assert len([o for o in s.objects if o.type=='CAMERA'])==12
for i in range(1,13):
 s.frame_set(i)
 assert s.camera.name.startswith(str(i).zfill(2))
 print('Camera',i,s.camera.name,'mist',s.world.mist_settings.start)
s.frame_set(1)
instances=sum(1 for o in bpy.context.evaluated_depsgraph_get().object_instances if o.is_instance)
plant_count=sum(o.get('种植数量',0) for o in bpy.data.objects)
assert instances==plant_count and plant_count>0
print('Instances in view',instances)
for me in bpy.data.meshes:
 xyz=np.empty(len(me.vertices)*3,dtype=np.float32);me.vertices.foreach_get('co',xyz);assert np.isfinite(xyz).all(),me.name
print('Plant instances including generated vegetation',plant_count)
print('Meshes finite and scene linked')
print('Textures',[(i.name,i.filepath,bool(i.packed_file)) for i in bpy.data.images])
print('Camera bounds',s.camera.data.clip_start,s.camera.data.clip_end)
print('Viewport',[(a.spaces.active.region_3d.view_perspective,a.spaces.active.shading.color_type) for a in bpy.context.screen.areas if a.type=='VIEW_3D'])
