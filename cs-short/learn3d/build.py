# SPDX-License-Identifier: MIT
"""Import procedural GLBs and assemble seven independent study scenes."""
from pathlib import Path
import bpy, json, math, hashlib
from mathutils import Vector
ROOT = Path(__file__).resolve().parent
DEST = ROOT / 'build' / 'ECNU-CS-Short.blend'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
# Values are staging coordinates, not measured distances.
stages = [
 ('analog','01  模拟电子计算机', (0,0,2.47), (3.1,-14.54,6),12,35,
  '换到观察全景，找到左右两组接线端。示波屏的图案由程序绘制，外形与尺度为教学示意。'),
 ('loupe','02  纸带阅读器',(0,0,1.63), (2.2,-13.25,17.5),19,35,
  '在大纲视图搜索“打孔纸带”，暂时隐藏纸带即可看到下方的透光板。纸孔由程序材质的透明通道生成。'),
 ('terminal','03  汉字显示终端',(0,0,2.45), (4.55,-13.81,6.51),13,34,
  '观察荧光屏的表面曲率，比较屏幕和透明玻璃层。屏幕文字为演示内容。'),
 ('platform','04  轨交十七号线',(-6.1,0,2.33), (4.9,-14.2,4.61),21,32,
  '在大纲视图找到列车与站台，切换镜头观察车窗与轨道。这是现代车站示意。'),
 ('imaging','05  磁共振图像重建',(-1.55,-.18,1.08),(-.54,-2.18,1.53),5.6,31,
  '观察工作台屏幕上的采样示意。程序合成体模，未使用患者影像。画面用来解释一次研究实验，采样率的变化不代表实际检查用时。'),
 ('chips','06  量子线路映射 · 重排前',(0,0,.65), (0,-2.4,11.45),32/3,32,
  '按数字键盘 0 进入相机视图。从相同的观察全景对照第 07 景，找出哪些弧线跨越了两个模块。'),
 ('remapped','07  量子线路映射 · 重排后',(0,0,.65), (0,-2.4,11.45),32/3,32,
  '同色标记的位置发生了怎样的变化？对照第 06 景查看通信路径。弧线和光点仅用于讲解映射原理，并非设备实测。'),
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
def component(o,key):
    n=len(o.children)
    if key=='analog':
        return {42:'模拟机',26:'左接线端',66:'右接线端',23:'接线端子',2:'插孔',4:'表盘组件'}.get(n,'配件')
    if key=='loupe':
        return {98:'阅读器',18:'滚轴',31:'收放盘',10:'读头',1:'盘辐',3:'开关组'}.get(n,'部件')
    if key=='terminal':
        return {4:'终端',82:'显示器',95:'键盘',23:'主机箱',11:'资料柜',3:'教材',2:'书册'}.get(n,'组件')
    if key=='platform':return '轨道和站台' if n>16 else '列车'
    if key=='imaging':
        if o.name.startswith('Magnetic_'):return '磁共振扫描机'
        if o.name.startswith('Reconstruction_'):return '图像重建工作台'
        return {3:'体模与采样屏幕' if o.location.z>1 else '移动床板',9:'左右控制面板'}.get(n,'检查床')
    if key in ('chips','remapped'):
        return {3:'量子比特',1:'信号',296:'引脚',96:'支柱',164:'焊盘'}.get(n,'模块与电路板')
    return '装配组'

def self_lit(o,level):
    mat=o.active_material
    tree=mat.node_tree
    texture=next((n for n in tree.nodes if n.type=='TEX_IMAGE'),None)
    output=next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL')
    source=next((n for n in tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if source:color=source.inputs['Base Color'].default_value[:]
    else:
        previous=next((n for n in tree.nodes if n.type=='EMISSION'),None)
        color=previous.inputs['Color'].default_value[:] if previous else (1,1,1,1)
    for node in list(tree.nodes):
        if node!=output and node!=texture:tree.nodes.remove(node)
    light=tree.nodes.new('ShaderNodeEmission')
    light.inputs['Strength'].default_value=level
    if texture:
        tree.links.new(texture.outputs['Color'],light.inputs['Color'])
        texture.location=(-530,0)
        tree.nodes.active=texture
        texture.image.name=o.name+' · 图案'
    else:light.inputs['Color'].default_value=color
    tree.links.new(light.outputs[0],output.inputs['Surface'])
    light.location=(-135,0)
    output.location=(130,0)
    mat.cycles.emission_sampling='NONE'

def relabel(o,key,prefix):
    semantic=o.name.partition('.')[0]
    if any(ord(x)>127 for x in semantic):
        o.name=prefix+' · '+semantic
        if semantic in ('示波屏','荧光屏'):self_lit(o,1.4)
        if semantic in ('量子比特标记','通信路径','传输光点'):self_lit(o,2.1)
        return
    kind,_,num=o.name.partition('_')
    label={'Lathe':'旋转体','Box':'框体','RoundedBox':'圆角件','Cylinder':'圆柱件','Plane':'平面','Tube':'连接线','Torus':'圆环','Extrude':'挤出件','Sphere':'球面','Buffer':'同材质组件'}.get(kind,'零件')
    if key=='analog' and kind=='Tube':label='跳线'
    if key=='terminal' and kind=='Plane':
        label={82:'终端铭牌',84:'曲面玻璃'}.get(int(num),'书脊' if int(num)>200 else '键帽')
    if key=='imaging':
        if kind=='Plane':label='采样与重建示意' if o.dimensions.x>.7 else '扫描机标志'
        if kind=='Lathe':label='扫描筒'
        if not o.parent:label='机房陈设'
    if key=='loupe' and kind=='Box' and abs(o.location.z-1.531)<.001:
        label='透光板'
        self_lit(o,2.4)
    o.name=prefix+' · '+label+' '+num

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
    s.view_settings.exposure={'loupe':-.4,'analog':-.45}.get(key,0)
    s.world=bpy.data.worlds.new(name+' · 环境')
    s.world.use_nodes=True
    sky=s.world.node_tree.nodes.get('Background')
    sky.inputs[0].default_value=(.125,.155,.195,1)
    sky.inputs[1].default_value=.65
    if key=='platform':
        sky.inputs[0].default_value=(.571,.781,.956,1)
        sky.inputs[1].default_value=1.28
    elif key in ('terminal','chips','remapped'):
        sky.inputs[0].default_value=(.021,.042,.058,1)
    bpy.ops.import_scene.gltf(filepath=str(f),import_pack_images=True,import_shading='NORMALS',merge_vertices=False)
    prefix=name[:2]
    model=group(s,prefix+' · 主体与部件')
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
    s.camera=overview_cam if key in ('chips','remapped') else cam
    for o in objects:
        if o.type=='CAMERA':continue
        if o.type=='EMPTY' and not o.children:
            bpy.data.objects.remove(o,do_unlink=True)
            continue
        stage=o.parent is None and o.type=='MESH' and max(o.dimensions)>size*1.06
        if key in ('scanner','imaging'):stage=o.type=='MESH' and o.parent is None
        attach(o,props if stage else model)
        if o.type=='EMPTY':
            o.name=prefix+' · '+component(o,key)
            o.empty_display_size=size*.004
        elif o.type=='MESH':
            relabel(o,key,prefix)
    for c in list(s.collection.children):
        if c != lights and c != props and not c.objects and not c.children:bpy.data.collections.remove(c)
    for title,vec,width,strength,rgb in [
        ('主光',(-.47,-.54,.88),.64,24,(1,.80,.56)),
        ('补光',(.66,-.32,.5),.54,12,(.57,.76,1)),
        ('轮廓光',(.17,.51,.76),.37,21,(.82,.94,1))]:
        if key in ('imaging','chips','remapped'):continue
        pos=Vector(target)+Vector(vec)*size
        power={'analog':.46,'loupe':.39,'terminal':.47,'platform':.54}.get(key,1)
        point_at(lights,prefix+' · '+title,pos,target,width*size,strength*size**2*power,rgb)
    if key=='terminal':
        point_at(lights,'荧光屏反射',(.85,-.7,2.34),(.84,-1.84,.14),2.74,24,(.19,1,.548))
    if key in ('chips','remapped'):
        point_at(lights,prefix+' · 冰蓝顶光',(2.6,2.7,6.2),(0,0,0),4.6,377,(.39,.66,1.))
        point_at(lights,prefix+' · 琥珀轮廓光',(-5.8,2,3.83),(-2.2,0,0),2.6,296,(1,.67,.34))
        point_at(lights,prefix+' · 前侧柔光',(3.1,-5.8,3.5),(1.3,0,.14),5.5,202,(.62,.94,1.))
    if key=='platform':
        point_at(lights,'天窗侧光',(2,4,4),(-2,3,1),5.2,301,(.63,.82,1))
    if key=='imaging':
        point_at(lights,'顶部柔光',(-.94,-1.28,3.13),(.91,-.32,1.23),2.3,137,(1,.88,.73))
        point_at(lights,'侧面冷光',(3.47,.21,2.81),(.72,.5,1.1),2.12,158,(.47,.76,1))
        point_at(lights,'木饰墙洗墙灯',(-2.71,2.43,3.08),(-2.62,3.29,1.34),1.57,62,(1,.55,.28))
        point_at(lights,'蓝墙洗墙灯',(-.14,1.86,3.14),(.36,3.24,1.2),1.9,85,(.39,.77,1))
        point_at(lights,'屏幕反射',(-1.61,-.24,1.12),(-1.64,-.5,.81),.62,1.49,(.27,.83,1))
        point_at(lights,'孔内灯带',(.85,.38,1.27),(.85,.98,1.14),.41,1.31,(.36,.75,1))
    s.cursor.location=target
    bpy.ops.object.select_all(action='DESELECT')
    print('MODEL',key,len(s.objects),len(model.objects),len(props.objects),flush=True)
    if not props.objects:bpy.data.collections.remove(props)
    return s
scenes=[make_scene(i,a) for i,a in enumerate(stages)]
# Identical procedurally generated textures share one packed datablock.
seen={}
for img in list(bpy.data.images):
    if img.type in ('RENDER_RESULT','COMPOSITING'):continue
    if not img.packed_file:img.pack()
    assert img.packed_file is not None
    key=(hashlib.sha256(img.packed_file.data).hexdigest(),img.colorspace_settings.name,img.alpha_mode)
    if key in seen:
        img.user_remap(seen[key])
        bpy.data.images.remove(img)
        continue
    seen[key]=img
    img.filepath_raw='//textures/'+bpy.path.clean_name(img.name)+'.png'
    for f in img.packed_files:f.filepath=img.filepath_raw
entry=scenes[0]
bpy.context.window.scene=entry
readme=bpy.data.texts.new('请先读我')
readme.write('从数学馆到理科大楼 · 学科史短版    /    静态模型学习工程\n\n')
readme.write('右上角切换场景，数字键盘 0 切换相机视图，Z 进入材质预览，F12 渲染。\n每景有两台相机。选中相机后按 Ctrl + 数字键盘 0 切换。第 06 和 07 景默认使用相同的观察全景，切换即可对照。\n\n')
for a in stages:readme.write(a[1]+'   '+a[-1]+'\n')
readme.write('\nECNU-ICALK · 原创模型 CC BY 4.0，代码 MIT。\nhttps://github.com/ECNU-ICALK/ECNU-3D-Blender\n')
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='FILE_BROWSER' and area.spaces.active.params:
            area.spaces.active.params.directory=b'//'+b' '*100
            area.spaces.active.params.directory=b'//'
        if area.type!='VIEW_3D':continue
        space=area.spaces.active
        space.camera=entry.camera
        space.lock_camera=False
        space.overlay.show_overlays=False
        space.shading.type='SOLID'
        space.shading.color_type='TEXTURE'
        space.shading.show_cavity=True
        space.region_3d.view_perspective='CAMERA'
        space.region_3d.view_camera_zoom=10
        space.region_3d.view_location=entry.cursor.location
        space.region_3d.view_distance=(entry.camera.location-entry.cursor.location).length
        space.clip_end=2000
bpy.ops.wm.save_as_mainfile(filepath=str(DEST),compress=True,relative_remap=False)
print('READY',DEST.name,DEST.stat().st_size,flush=True)
