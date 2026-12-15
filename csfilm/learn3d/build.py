# SPDX-License-Identifier: MIT
"""Import procedural GLBs and assemble sixteen independent study scenes."""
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
 ('return', '07  深夜敲门', (0,0,4.04), (-1.35,-13.57,4.52), 12, 40, '选择门框旁的转轴组，可尝试旋转门板，观察门缝里的光。'),
 ('database', '08  汉字关系数据库', (0,0,2.45), (4.55,-13.81,6.51), 13, 34, '对照屏幕、键盘和纸面。汉字关系数据库为历史项目，画面是创作示意。'),
 ('hotline', '09  淮海路街头咨询', (0,.31,1.32), (-2.64,-12.64,3.45), 13, 35, '对照标牌与咨询资料。82000 是当年的上海市咨询热线，现场陈设为示意。'),
 ('airport', '10  虹桥机场的跨年', (-3.1,43.1,-1.22), (12.1,12.34,5.1), 36, 34, '切至影片镜位，观察跨年时钟。场景为演绎，机型与停机坪均为示意。'),
 ('platform', '11  轨交十七号线', (-6.1,0,2.33), (4.9,-14.2,4.61), 21, 32, '分别隐藏列车与站台组，查看车窗、灯带、轨道与顶棚。'),
 ('training', '12  餐桌上的训练', (0,.104,1.04), (-1.41,-8.76,4.99), 12, 32, '在同一画面中观察窗外冷光、桌上暖光与共享白板。训练题、陈设为示意。'),
 ('solved', '13  达卡赛场的四个气球', (0,1.21,3.602), (1.456,-17.73,6.77), 19, 41, '从各组名称读取通过时间，查看四道题与四个气球的对应关系。'),
 ('scanner', '14  磁共振机房', (.08,.12,1.05), (-3.25,-4.02,2.31), 5.6, 32, '观察扫描筒的截面、床台与灯带，尝试在同一机位调整主光和顶部柔光。设备为艺术示意。'),
 ('imaging', '15  合成体模与采样', (-1.55,-.18,1.08), (-.54,-2.18,1.53), 5.6, 31, '屏幕以 75% 至 30% 演示采样率的 60% 相对降幅。体模由程序绘制，未使用患者影像。采样率的变化不能直接换算成检查用时。'),
 ('answer', '16  EduChat 与八盏灯', (0,-.81,1.13), (1.5,-8.75,3.47), 5, 32, '找到实验箱上的八盏灯，最右一位代表 1，向左依次翻倍。对照第 01 景的运算器，00110111 表示 32 + 16 + 4 + 2 + 1，即 55。屏幕是启发式教学的创作示例。'),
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
    if any(ord(c)>127 for c in o.name):return o.name
    if key=='hotline':
        if n==4:return '茶杯' if x>4 else '折页'
        return {3:'资料册',5:'咨询牌',6:'市级咨询资料',8:'钢笔',11:'座机',45:'按键与底座',16:'手柄'}.get(n,'组件')
    if key=='airport':
        if n==4:return '舱门' if o.parent else '远处灯光'
        return {21:'塔台',2:'照明灯',9:'发动机',8:'电子钟',73:'滑行客机'}.get(n,'组件')
    if key=='training':return {39:'室内陈设',11:'电脑与配件',3:'演算本',10:'果盘',5:'台灯'}.get(n,'部件')
    if key=='solved':return {7:'远景灯光',20:'其他赛桌',8:'键盘'}.get(n,'部件')
    if key in ('scanner','imaging'):
        if o.name.startswith('Magnetic_'):return '磁共振扫描机'
        if o.name.startswith('Reconstruction_'):return '图像重建工作台'
        if n==3:return '体模与采样屏幕' if z>1 else '移动床板'
        if n==9:return '左右控制面板'
        return '检查床'
    if key=='answer':
        if n==27:return '二进制指示灯板'
        if n>90:return '教室窗景'
        if n>65:return '键盘'
        if n>20:return '活页笔记本'
        if n==4:return '台灯罩' if o.parent else '教材'
        if n==5:return '笔'
        if n==6:return '台灯'
        if n==7:return '书册' if o.parent else '杯子'
    if key=='platform':return '轨道和站台' if n>16 else '列车'
    if key=='database':return {4:'终端',82:'显示器',95:'键盘',23:'主机箱',11:'资料柜',3:'教材',2:'书册'}.get(n,'组件')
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
    if key in ('books','ride') and o.name.startswith('Plane'):label='程序纹理'
    if key=='database' and o.name.startswith('Plane'):
        u=int(o.name.split('_')[1])
        label={82:'终端铭牌',83:'查询示意',84:'曲面玻璃'}.get(u,'书脊' if u>200 else '键帽')
    if key=='hotline' and o.name.startswith('Tube'):label='电话线'
    if key=='hotline' and o.name.startswith('Plane'):
        u=int(o.name.split('_')[1])
        label='书店标识' if u==89 else '现场咨询' if u==220 else '市级咨询资料' if u>305 else '按键'
    if key=='airport' and o.name.startswith('Plane'):
        u=int(o.name.split('_')[1])
        label='跨年时刻' if u==342 else '夜空' if u==1 else '机坪' if u==73 else '环境'
    if key=='platform' and o.name.startswith('Buffer'):label='同材质组件'
    if key=='training' and o.name.startswith('Plane'):label='白板' if o.name.startswith('Plane_76') else '程序纹理'
    if key=='solved' and o.name.startswith('Sphere'):label='气球'
    if key in ('scanner','imaging'):
        if o.name.startswith('Plane'):label='采样与重建示意' if o.dimensions.x>.7 else '扫描机标志'
        if o.name.startswith('Lathe'):label='扫描筒'
        if o.parent is None and o.type=='MESH':label='机房陈设'
    if key=='answer':
        if o.name=='EduChatScreen':
            label_display(o,prefix)
            return
        if o.name.startswith('Bit') and o.name[3:].isdigit():
            bit=int(o.name[3:])
            mark_bit(o,prefix,bit)
            return
    if key in ('database','training','solved','platform','scanner','imaging','answer') and any(ord(c)>127 for c in o.name):
        o.name=prefix+' · '+o.name
        return
    o.name=prefix+' · '+label+' '+o.name.split('_')[-1]
def mark_bit(o,prefix,bit):
    assert 0<=bit<8
    o.name=f'{prefix} · 指示灯 D{bit} · 位权 {2**bit}'
    o['位权']=2**bit
    emission=o.active_material.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
    o['灯亮']=emission.default_value>1
def label_display(o,prefix):
    # Keep the source sRGB artwork and UVs, independently of the room lights.
    o.name=prefix+' · EduChat 屏幕'
    mat=o.active_material
    mat.name='EduChat · 启发式教学示意'
    tree=mat.node_tree
    image=next(node for node in tree.nodes if node.type=='TEX_IMAGE')
    image.image.name='EduChat · 八位二进制'
    image.label='教学对话与八盏灯'
    output=next(node for node in tree.nodes if node.type=='OUTPUT_MATERIAL')
    for node in list(tree.nodes):
        if node!=output and node!=image:tree.nodes.remove(node)
    light=tree.nodes.new('ShaderNodeEmission')
    light.inputs['Strength'].default_value=1.
    tree.links.new(image.outputs['Color'],light.inputs['Color'])
    tree.links.new(light.outputs[0],output.inputs['Surface'])
    image.location=(-530,0)
    light.location=(-135,0)
    output.location=(130,0)
    tree.nodes.active=image
    # Avoid a second wash of light on the desk. A soft area light supplies it.
    mat.cycles.emission_sampling='NONE'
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
    if key in ('airport','solved','training'):sky.inputs[0].default_value=(.018,.042,.084,1)
    if key=='platform':
        sky.inputs[0].default_value=(.571,.781,.956,1)
        sky.inputs[1].default_value=1.28
    if key=='hotline':s.view_settings.exposure=-.57
    if key=='answer':
        s.view_settings.view_transform='Standard'
        sky.inputs[0].default_value=(.031,.051,.078,1)
    if key=='database':sky.inputs[0].default_value=(.021,.044,.042,1)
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
    s.camera=cam if key in ('bench','lecture','hotline','airport','platform','training','scanner','imaging','answer') else overview_cam
    for o in objects:
        if o.type=='CAMERA':continue
        if o.type=='EMPTY' and not o.children:
            bpy.data.objects.remove(o,do_unlink=True)
            continue
        stage=o.parent is None and o.type=='MESH' and max(o.dimensions)>size*1.06
        if key in ('scanner','imaging'):stage=o.type=='MESH' and o.parent is None
        if stage and key in ('bench','books','lamp') and o.name.startswith('RoundedBox'):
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
    if key=='bench':
        alu=[o for o in s.objects if '指示灯' in o.name and '运算器' in o.parent.name]
        assert len(alu)==8
        for bit,o in enumerate(sorted(alu,key=lambda lamp:-lamp.location.x)):
            mark_bit(o,prefix,bit)
    for c in list(s.collection.children):
        if c != lights and c != props and not c.objects and not c.children:bpy.data.collections.remove(c)
    for title,vec,width,strength,rgb in [
        ('主光',(-.47,-.54,.88),.64,24,(1,.80,.56)),
        ('补光',(.66,-.32,.5),.54,12,(.57,.76,1)),
        ('轮廓光',(.17,.51,.76),.37,21,(.82,.94,1))]:
        if key in ('scanner','imaging','answer'):continue
        pos=Vector(target)+Vector(vec)*size
        point_at(lights,prefix+' · '+title,pos,target,width*size,strength*size**2*({'lamp':.135,'return':.34,'lecture':.61,'hotline':.65,'airport':.104,'platform':.54,'training':.19,'solved':.36,'database':.47}.get(key,1)),rgb)
    if key=='lecture':
        point_at(lights,'窗侧柔光',(-7.9,-.2,5.46),(0,3,1.4),5.4,540,(1,.79,.52))
        point_at(lights,'黑板照明',(0,3.8,6.3),(0,6.22,3.45),4.3,215,(1,.89,.73))
    if key=='lamp':
        point_at(lights,'台灯 · 暖光',(-1.46,2.31,2.42),(.25,-.15,.024),1.14,151,(1,.582,.21))
        point_at(lights,'柜边反光',(4.5,.58,6.47),(-.5,4.45,2.6),3.25,120,(.42,.78,1))
    if key=='return':
        point_at(lights,'门后暖光',(0,3.6,3.45),(-1,-.5,3.1),2.8,560,(1,.64,.28))
    if key=='database':
        point_at(lights,'荧光屏反射',(.85,-.7,2.34),(.84,-1.84,.14),2.74,24,(.19,1,.548))
    if key=='training':
        point_at(lights,'台灯 · 暖光',(-4.95,1,2.91),(-.3,.12,.08),1.83,171,(1,.54,.26))
        point_at(lights,'窗光',(2.58,7.93,3.82),(0,0,1.41),5.6,301,(.4,.71,1))
    if key=='airport':
        point_at(lights,'航站楼顶灯',(0,-2.44,5.14),(.87,-.12,3.22),2.18,41,(.45,.76,1))
        point_at(lights,'客机暖光',(-5.044,58,5.42),(0,42,-1.5),11.32,3514,(1,.68,.42))
    if key=='platform':
        point_at(lights,'天窗侧光',(2,4,4),(-2,3,1),5.2,301,(.63,.82,1))
    if key in ('scanner','imaging'):
        point_at(lights,'顶部柔光',(-.94,-1.28,3.13),(.91,-.32,1.23),2.3,137,(1,.88,.73))
        point_at(lights,'侧面冷光',(3.47,.21,2.81),(.72,.5,1.1),2.12,158,(.47,.76,1))
        point_at(lights,'木饰墙洗墙灯',(-2.71,2.43,3.08),(-2.62,3.29,1.34),1.57,62,(1,.55,.28))
        point_at(lights,'蓝墙洗墙灯',(-.14,1.86,3.14),(.36,3.24,1.2),1.9,85,(.39,.77,1))
        point_at(lights,'屏幕反射',(-1.61,-.24,1.12),(-1.64,-.5,.81),.62,1.49,(.27,.83,1))
        point_at(lights,'孔内灯带',(.85,.38,1.27),(.85,.98,1.14),.41,1.31,(.36,.75,1))
    if key=='answer':
        point_at(lights,'台灯暖光',(-2.73,.04,2.07),(-2.11,-1.21,0),.68,16,(1,.54,.2))
        point_at(lights,'桌边暖光',(-3.43,-1.79,3.83),(-.82,-1.02,.27),2.35,80,(1,.66,.36))
        point_at(lights,'窗边冷光',(3.58,.44,3.92),(1.13,-.9,1.35),2.71,101,(.44,.72,1))
        point_at(lights,'屏幕反光',(0,-.16,1.26),(0,-1.65,.16),2.7,9,(.48,.91,1))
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
entry=scenes[-1]
bpy.context.window.scene=entry
readme=bpy.data.texts.new('请先读我')
readme.write('从数学馆到理科大楼  /  静态模型学习工程\n\n右上角切换场景，数字键盘 0 切换相机视图，Z 菜单进入材质预览。\n各景提供观察全景和影片镜位两台相机。选中相机后按 Ctrl + 数字键盘 0 设为活动相机。\n\n')
readme.write('第 16 景的 EduChat 对话和界面是创作示意。与第 01 景对照，可以把运算器的八盏灯读成一个二进制数。\n\n')
readme.write('校车、返校和跨年等早期剪辑里的场景也保留在本工程中。\n\n')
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
