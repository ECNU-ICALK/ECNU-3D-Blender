# SPDX-License-Identifier: MIT
"""Import procedural GLBs and assemble seven independent study scenes."""
from pathlib import Path
import bpy, json, math, re
from mathutils import Vector
ROOT = Path(__file__).resolve().parent
DEST = ROOT / 'ECNU-Computing-Study.blend'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
# Values are staging coordinates, not measured distances.
stages = [
 ('abacus', '01  算盘', (0,0,.50), (-3,-11,16), 16, 33, '沿梁观察上珠和下珠，选中单颗算珠即可单独移动。'),
 ('carry', '02  十进制进位', (0,-2.84,2.66), (1.73,-11.73,4.52), 8, 23.5, '对照两只数字轮和齿轮之间的传动关系。'),
 ('engine', '03  分析机概念模型', (0,0,2.75), (10,-17,9.5), 15, 30, '观察齿轮、纵轴和机架。依据分析机思想创作，非历史实物复原。'),
 ('tape', '04  纸带阅读器', (0,0,1.45), (-6,-18,17), 22, 33, '选中纸带平面，切到材质预览检查透孔和进纸区域。'),
 ('tubes', '05  电子管阵列', (0,-.9,.65), (-6,-16,15), 16, 39, '观察玻璃外壳、支撑杆、灯丝与底座。阵列展示结构，不代表整机数量。'),
 ('processor', '06  微处理器', (0,0,2.60), (-7,-32,38), 32, 24, '放大观察芯片的封装、引脚和内部示意。'),
 ('pc', '07  个人电脑', (0,-6,19), (40,-122,55), 103, 30, '沿机箱、显示器和键盘查看老式个人电脑的桌面环境。'),
]
def aim(ob, xyz):
    ob.rotation_euler = (Vector(xyz)-ob.location).to_track_quat('-Z','Y').to_euler()
def group(s, label):
    col=bpy.data.collections.new(label)
    s.collection.children.link(col)
    return col
def attach(ob, coll):
    if coll not in ob.users_collection:
        coll.objects.link(ob)
    for prior in list(ob.users_collection):
        if prior != coll:
            prior.objects.unlink(ob)
def point_at(col, name, xyz, target, size, watt, rgb):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=watt
    data.shape='DISK'
    data.size=size
    data.color=rgb
    o=bpy.data.objects.new(name,data)
    col.objects.link(o)
    o.location=xyz
    aim(o,target)
    return o
def set_lens(c, degrees):
    c.data.type='PERSP'
    c.data.sensor_fit='VERTICAL'
    c.data.sensor_height=24
    c.data.lens=12/math.tan(math.radians(degrees)/2)
    c.data.clip_start=.015
    c.data.clip_end=1800
    c.data.passepartout_alpha=.94
def gltf_fov(f):
    with f.open('rb') as fp:
        fp.seek(12); n=int.from_bytes(fp.read(4),'little');fp.read(4)
        j=json.loads(fp.read(n))
    return math.degrees(j['cameras'][0]['perspective']['yfov'])
def relabel(o,key,prefix):
    words=dict(Lathe='旋转体',Box='框体',RoundedBox='圆角件',Cylinder='圆柱件',Plane='平面',Tube='连接线',Torus='圆环',Extrude='挤出件',Sphere='球面',Buffer='组件')
    label=words.get(o.name.partition('_')[0],'零件')
    if key=='abacus' and str(o.name).startswith('Lathe'):label='算珠'
    if key=='abacus' and str(o.name).startswith('Cylinder') and o.dimensions.length>7:label='档杆'
    if key=='tubes' and str(o.name).startswith('Lathe'):label='管壳或内衬'
    if key=='pc' and str(o.name).startswith('Buffer'):label='按材质合并的组件'
    o.name=prefix+' · '+label+' '+o.name.split('_')[-1]
def make_scene(i, item):
    key,name,target,overview,size,lens,tip = item
    f=ROOT/'build'/(key+'.glb')
    s=bpy.context.scene if not i else bpy.data.scenes.new(name)
    s.name=name
    bpy.context.window.scene=s
    s['学习提示']=tip
    s['镜头代号']=key
    s['说明']='原创教学模型，外形与尺度为示意，未作尺寸测绘。'
    s.unit_settings.system='NONE'
    s.render.engine='CYCLES'
    s.cycles.samples=32
    s.cycles.use_denoising=True
    s.cycles.max_bounces=6
    s.render.resolution_x,s.render.resolution_y=1920,900
    s.render.resolution_percentage=100
    s.render.filepath='//renders/'+key
    if key=='carry':s.view_settings.exposure=1.28
    if key=='engine':s.view_settings.exposure=.62
    s.world=bpy.data.worlds.new(name+' · 环境')
    s.world.use_nodes=True
    sky=s.world.node_tree.nodes.get('Background')
    sky.inputs[0].default_value=(.125,.155,.195,1)
    sky.inputs[1].default_value=.65
    bpy.ops.import_scene.gltf(filepath=str(f),import_pack_images=True,import_shading='NORMALS',merge_vertices=False)
    prefix=name[:2]
    model=group(s,prefix+' · 设备部件')
    props=group(s,prefix+' · 布景与承托')
    lights=group(s,prefix+' · 柔光灯')
    cameras=group(s,prefix+' · 全景与原镜位')
    objects=list(s.objects)
    cam=next(o for o in objects if o.type=='CAMERA')
    cam.name=prefix+' · 影片镜位'
    set_lens(cam,gltf_fov(f))
    attach(cam,cameras)
    overview_cam=bpy.data.objects.new(prefix+' · 观察全景',bpy.data.cameras.new(prefix+' · 观察全景'))
    cameras.objects.link(overview_cam)
    overview_cam.location=overview
    aim(overview_cam,target)
    set_lens(overview_cam,lens)
    s.camera=cam if key in ('processor','pc','engine') else overview_cam
    for o in objects:
        if o.type=='CAMERA':continue
        stage=o.parent is None and o.type=='MESH' and (max(o.dimensions)>size*1.28 or key=='carry')
        if key=='abacus' and o.parent is None and o.type=='MESH':stage=True
        if stage and key in ('tape','tubes') and o.name.startswith('RoundedBox'):
            o.scale.y*=2.5
        attach(o,props if stage else model)
        if o.type=='EMPTY':
            o.name=prefix+' · 装配组'
            o.empty_display_size=size*.004
        elif o.type=='MESH':
            relabel(o,key,prefix)
    for c in list(s.collection.children):
        if c != lights and c != props and not c.objects and not c.children:bpy.data.collections.remove(c)
    for title,vec,width,strength,rgb in [
        ('主光',(-.47,-.54,.88),.64,24,(1,.80,.56)),
        ('补光',(.66,-.32,.5),.54,12,(.57,.76,1)),
        ('轮廓光',(.17,.51,.76),.37,21,(.82,.94,1))]:
        pos=Vector(target)+Vector(vec)*size
        point_at(lights,prefix+' · '+title,pos,target,width*size,strength*size**2,rgb)
    s.cursor.location=target
    bpy.ops.object.select_all(action='DESELECT')
    print('MODEL',key,len(s.objects),len(model.objects),len(props.objects),flush=True)
    if not props.objects:bpy.data.collections.remove(props)
    return s
scenes=[make_scene(i,a) for i,a in enumerate(stages)]
for img in bpy.data.images:
    if img.type in ('RENDER_RESULT','COMPOSITING'):continue
    if not img.packed_file:img.pack()
    assert img.packed_file is not None
    img.filepath_raw='//textures/'+bpy.path.clean_name(img.name)+'.png'
    for f in img.packed_files:f.filepath=img.filepath_raw
bpy.context.window.scene=scenes[0]
readme=bpy.data.texts.new('请先读我')
readme.write('差一个孔  /  静态模型学习工程\n\n右上角切换场景，数字键盘 0 切换相机视图，Z 菜单进入材质预览。\n各景提供观察全景和影片镜位两台相机。选中相机后按 Ctrl + 数字键盘 0 设为活动相机。\n\n')
for a in stages:readme.write(a[1]+'   '+a[-1]+'\n')
readme.write('\nECNU-ICALK · 原创模型 CC BY 4.0，代码 MIT。\nhttps://github.com/ECNU-ICALK/ECNU-3D-Blender\n')
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='FILE_BROWSER' and area.spaces.active.params:
            area.spaces.active.params.directory=b'//'+b' '*100
            area.spaces.active.params.directory=b'//'
        if area.type!='VIEW_3D':continue
        space=area.spaces.active
        space.camera=scenes[0].camera
        space.lock_camera=False
        space.overlay.show_overlays=False
        space.shading.type='SOLID'
        space.shading.color_type='TEXTURE'
        space.shading.show_cavity=True
        space.region_3d.view_perspective='CAMERA'
        space.region_3d.view_camera_zoom=10
        space.region_3d.view_distance=18
        space.clip_end=2000
bpy.ops.wm.save_as_mainfile(filepath=str(DEST),compress=True,relative_remap=False)
print('READY',DEST.name,DEST.stat().st_size,flush=True)
