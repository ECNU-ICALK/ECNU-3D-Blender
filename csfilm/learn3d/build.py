# SPDX-License-Identifier: MIT
"""Import procedural GLBs and assemble eight independent study scenes."""
from pathlib import Path
import bpy, json, math, hashlib
from mathutils import Vector
ROOT = Path(__file__).resolve().parent
DEST = ROOT / 'ECNU-CS-Study.blend'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
# Values are staging coordinates, not measured distances.
stages = [
 ('bench', '01  计算机原理实验箱', (0,0,1.48), (-1.1,-9.6,20.4), 18, 36, '左起为运算器、存储器和控制器。运算器八盏灯定格在 00110111，即十进制 55。'),
 ('printout', '02  汉字针式打印机', (0,0,2.57), (5.15,-15.4,8.35), 13, 32, '观察纸张的弧度、连续纸孔和点阵汉字。纸面为演示文字。'),
 ('books', '03  离散数学与图论笔记', (-.35,0,.50), (.94,-5.8,17.12), 14, 36, '对照教材和笔记上的图，试着数出每个顶点连接的边。书封为原创示意。'),
 ('lamp', '04  夜间机房', (0,-.18,1.07), (4.85,-12.41,6.59), 12, 31, '观察台灯下的机房记录、纸带卷和后排设备。'),
 ('ride', '05  校车上的耳机', (0,-.24,.71), (.31,-5.2,17.92), 15, 35, '沿耳机线观察三维管线，理解弯曲路径和圆截面。'),
 ('lecture', '06  计算机楼 115 教室', (0,4,2.65), (-3.2,-9.1,4.72), 15, 34, '毕业二十年重聚的教学布景。黑板文字、座椅和陈设为创作示意。'),
 ('edu', '07  图论课堂提问', (.52,-1.16,2.70), (-3.75,-18.12,8.35), 15, 33, '屏幕展示一笔画教学问题，未采用模型的真实回复。'),
 ('return', '08  深夜敲门', (0,0,4.04), (-1.35,-13.57,4.52), 12, 40, '选择门框旁的转轴组，可尝试旋转门板，观察门缝里的光。'),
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
    x,y,z=o.location
    n=len(o.children)
    if key=='bench':
        if n==14:return ('运算器','存储器','控制器')[round((x+2.38)/4.62)]+' · 灯列与铭牌'
        return {30:'实验箱',4:'电源面板',1:'芯片标记'}.get(n,'插线端')
    if key=='printout':
        if x<-7:return '参考书'
        if x>7:return '文稿'
        return {425:'打印机',38:'手动进纸旋钮',32:'打印头',5:'连续纸与点阵汉字',4:'书册',3:'铅笔'}.get(n,'零件')
    if key=='books':
        return ('图论笔记' if x<0 else '离散数学') if n==13 else '钢笔'
    if key=='lamp':
        if n==67:return '机柜'
        return '台灯' if x<0 else '纸带卷' if x>4 else '灯罩' if z>1 else '钢笔'
    if key=='ride':return '座椅' if n==7 else '图论笔记' if n==13 else '手机' if x<0 else '耳塞'
    if key=='lecture':
        if n==7:return f'课桌椅 {round(z/.166)+1:02d} 排 {round(x/1.77)+5:02d} 座'
        return '侧窗'
    if key=='edu':return {78:'笔记本电脑',4:'屏幕与转轴',13:'教材',3:'茶杯'}.get(n,'配件')
    if key=='return':return '门轴' if n==1 else '门板与把手'
    return '装配组'
def relabel(o,key,prefix):
    words=dict(Lathe='旋转体',Box='框体',RoundedBox='圆角件',Cylinder='圆柱件',Plane='平面',Tube='连接线',Torus='圆环',Extrude='挤出件',Sphere='球面',Buffer='组件')
    label=words.get(o.name.partition('_')[0],'零件')
    if key=='bench' and o.name.startswith('Light'):label='指示灯'
    if key=='bench' and o.name.startswith('Buffer'):label='同材质组件'
    if key=='bench' and o.name.startswith('Buffer') and int(o.name.split('_')[1]) in range(57,63):
        label='跳线与插头'
    if key=='printout' and o.name.startswith('Plane'):
        label='纸面或印字' if int(o.name.split('_')[1])>=538 else '机身标识'
    if key=='ride' and o.name.startswith('Tube'):label='耳机线'
    if key=='lecture' and o.name.startswith('Plane'):label='黑板题字'
    if key in ('books','edu','ride') and o.name.startswith('Plane'):label='程序纹理'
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
    if key in ('lamp','return'):s.view_settings.exposure=-.41
    if key in ('printout','books'):s.view_settings.exposure=-.42
    if key=='bench':s.view_settings.exposure=-.69
    if key=='ride':s.view_settings.exposure=-.33
    s.world=bpy.data.worlds.new(name+' · 环境')
    s.world.use_nodes=True
    sky=s.world.node_tree.nodes.get('Background')
    sky.inputs[0].default_value=(.125,.155,.195,1)
    sky.inputs[1].default_value=.65
    if key=='edu':sky.inputs[0].default_value=(.022,.064,.074,1)
    if key=='lamp':sky.inputs[0].default_value=(.029,.072,.099,1)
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
    s.camera=cam if key=='lecture' else overview_cam
    for o in objects:
        if o.type=='CAMERA':continue
        if o.type=='EMPTY' and not o.children:
            bpy.data.objects.remove(o,do_unlink=True)
            continue
        stage=o.parent is None and o.type=='MESH' and max(o.dimensions)>size*1.06
        if stage and key in ('bench','books','edu','lamp') and o.name.startswith('RoundedBox'):
            o.scale.y*=3.4
            o.scale.x*=2.2
        if stage and key=='ride' and o.name.startswith('RoundedBox'):
            grey=bpy.data.materials.new('校车地板')
            grey.use_nodes=True
            grey.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.044,.063,.083,1)
            o.data.materials[0]=grey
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
        pos=Vector(target)+Vector(vec)*size
        point_at(lights,prefix+' · '+title,pos,target,width*size,strength*size**2*({'lamp':.135,'return':.34,'lecture':.61}.get(key,1)),rgb)
    if key=='lecture':
        point_at(lights,'窗侧柔光',(-7.9,-.2,5.46),(0,3,1.4),5.4,540,(1,.79,.52))
        point_at(lights,'黑板照明',(0,3.8,6.3),(0,6.22,3.45),4.3,215,(1,.89,.73))
    if key=='lamp':
        point_at(lights,'台灯 · 暖光',(-1.46,2.31,2.42),(.25,-.15,.024),1.14,151,(1,.582,.21))
        point_at(lights,'柜边反光',(4.5,.58,6.47),(-.5,4.45,2.6),3.25,120,(.42,.78,1))
    if key=='return':
        point_at(lights,'门后暖光',(0,3.6,3.45),(-1,-.5,3.1),2.8,560,(1,.64,.28))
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
bpy.context.window.scene=scenes[0]
readme=bpy.data.texts.new('请先读我')
readme.write('从数学馆到理科大楼  /  静态模型学习工程\n\n右上角切换场景，数字键盘 0 切换相机视图，Z 菜单进入材质预览。\n各景提供观察全景和影片镜位两台相机。选中相机后按 Ctrl + 数字键盘 0 设为活动相机。\n\n')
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
