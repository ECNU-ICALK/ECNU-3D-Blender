# SPDX-License-Identifier: MIT
"""Import procedural GLBs and assemble seven stills plus an animated album scene."""
from pathlib import Path
import bpy, json, math, hashlib
from mathutils import Vector
ROOT = Path(__file__).resolve().parent
DEST = ROOT / 'ECNU-Witness-Study.blend'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
# Values are staging coordinates, not measured distances.
stages = [
 ('album', '01  两只手与一本相册', (0,0,.564), (.294,-8.82,1.33), 8.2, 26.4, '封面为学习工程设计。单独选中左右手，观察指甲、衣袖和手指怎样夹住书页。'),
 ('summer', '02  数学馆前 · 1955', (0,.62,2.064), (.04,-8.16,1.57), 10.6, 39.8, '寻找正门上方的“數學館”。比较三排错落的视线、人物与台阶。'),
 ('reunion', '03  数学馆前 · 1990', (0,.62,2.064), (.04,-8.16,1.57), 10.6, 39.8, '沿用第一次合影的观察机位，比较门楣、服色和发色的变化。'),
 ('posed', '04  数学馆前 · 今天', (0,.62,1.36), (.04,-8.16,1.57), 10.6, 35, '前排左数第四位是蓝灰色上衣的同学。试着找到上一镜向她招手的红衣同学。'),
 ('boat', '05  丽娃河 · 泛舟诵读', (0,.03,.51), (6.6,-3.13,3.44), 7.1, 30.6, '展开木船集合，寻找六位师生和手中的小册子。航线与人物动作是故事设定。'),
 ('forest', '06  天童 · 给树量胸围', (0,0,1.381), (-.08,-1.359,1.513), 1.17, 34.5, '观察叶脉、样树编号牌与树干上的量尺。树形、编号和刻度用于说明观察方法。'),
 ('water', '07  玻璃杯里的波纹', (-4.27,0,4.46), (5.1,-43.62,18.08), 32, 23, '依次隐藏玻璃杯、液面和水体。水面是单时刻的波纹网格。'),
 ('turn', '08  翻页进入群贤堂', (0,-1.25,.22), (11.4,-13.6,5.18), 8.75, 32, '播放第 0 至 45 帧。选中“翻页 · 毕业照”查看形态键，切换观察全景看故事相机靠近照片。'),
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
def label(o,key):
    nodes=[o]
    while nodes[-1].parent:nodes.append(nodes[-1].parent)
    name=' '.join(q.name for q in nodes)
    if key=='turn':
        if '翻页' in name:return '纸页动画'
        if '底片' in name or '相纸' in name:return '照片与题签'
        return '扉页、封底与书桌'
    if key=='album':
        return '左手与衣袖' if '左手' in name else '右手与衣袖' if '右手' in name else '相册与金线'
    if key in ('summer','reunion','posed'):
        for tag in ('前排','中排','后排','木椅'):
            if tag in name:return tag
        return '数学馆正门与台阶'
    if key=='boat':return '师生与读本' if '师生' in name else '船身与长凳'
    if key=='forest':
        if o.parent or '胸围尺' in name or '编号牌' in name:return '样树与观测器材'
        if o.name.startswith('表面'):return '叶幕'
        return '林木与地被'
    if key=='water':
        if '气泡' in name:return '气泡'
        if o.parent:return '笔记和笔'
        return '窗台' if max(o.dimensions)>23 else '玻璃杯与水面'
def surface(collection,name,z,color,roughness,d,texture=False):
    geo=bpy.data.meshes.new(name)
    geo.from_pydata([(-d,-d,z),(d,-d,z),(d,d,z),(-d,d,z)],[],[(0,1,2,3)])
    obj=bpy.data.objects.new(name,geo)
    collection.objects.link(obj)
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    bsdf=nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=(*color,1)
    bsdf.inputs['Roughness'].default_value=roughness
    if texture:
        graph=mat.node_tree.links
        noise=nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value=1980
        noise.inputs['Detail'].default_value=3.9
        noise.location=(-680,-80)
        bump=nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.21
        bump.inputs['Distance'].default_value=.025
        bump.location=(-410,-60)
        graph.new(noise.outputs['Fac'],bump.inputs['Height'])
        graph.new(bump.outputs['Normal'],bsdf.inputs['Normal'])
        bsdf.inputs['Metallic'].default_value=.21
    geo.materials.append(mat)
    return obj
def setup_turn(s, cam):
    s.camera=cam
    s.frame_start=0
    s.frame_end=45
    for frame,what in [(0,'今天的空位'),(12,'翻动纸页'),(24,'1930 年秋'),(45,'走进群贤堂')]:
        s.timeline_markers.new(what,frame=frame)
    s.frame_set(0)
    s.view_settings.view_transform='Standard'
    s.view_settings.exposure=0
    s.world.node_tree.nodes.get('Background').inputs[1].default_value=.49
    desk=next(o for o in s.objects if o.name.startswith('木纹书桌'))
    desk.scale.x=desk.scale.y=4
    for loop in desk.data.uv_layers.active.data:
        loop.uv=(loop.uv[0]*4,loop.uv[1]*4)
    page=next(o for o in s.objects if o.name.startswith('翻页'))
    left=next(o for o in s.objects if o.name.startswith('扉页'))
    page['学习提示']='此页共有 21 个弯曲形态键，第 3 至 23 帧依次驱动。背面的桥影取自左页。'
    bpy.context.view_layer.objects.active=page
    if page.data.has_custom_normals:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    # The moving leaf shares a single surface. Mirror the bridge illustration on the back.
    m=page.data.materials[0]
    m.use_backface_culling=False
    g=m.node_tree
    tex=next(n for n in g.nodes if n.type=='TEX_IMAGE')
    tex.location=(-730,245)
    geo=g.nodes.new('ShaderNodeNewGeometry')
    geo.location=(-690,535)
    uv=g.nodes.new('ShaderNodeTexCoord')
    uv.location=(-1390,-260)
    mirror=g.nodes.new('ShaderNodeVectorMath')
    mirror.operation='MULTIPLY_ADD'
    mirror.location=(-1110,-260)
    mirror.inputs[1].default_value=(-1,1,1)
    mirror.inputs[2].default_value=(1,0,0)
    back=g.nodes.new('ShaderNodeTexImage')
    back.location=(-730,-130)
    back.image=next(n.image for n in left.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE')
    sides=g.nodes.new('ShaderNodeMixRGB')
    sides.location=(-325,210)
    sides.label='正面留白 · 背面桥影'
    g.links.new(uv.outputs['UV'],mirror.inputs[0])
    g.links.new(mirror.outputs[0],back.inputs[0])
    g.links.new(geo.outputs['Backfacing'],sides.inputs[0])
    g.links.new(tex.outputs['Color'],sides.inputs[1])
    g.links.new(back.outputs['Color'],sides.inputs[2])
    g.links.new(sides.outputs[0],g.nodes.get('Principled BSDF').inputs['Base Color'])
    g.nodes.active=tex
    # A camera move takes this photograph all the way to the frame edges.
    plate=next(o for o in s.objects if o.name.startswith('底片'))
    plate.scale.x=1.009
    mat=plate.data.materials[0]
    g=mat.node_tree
    texture=next(n for n in g.nodes if n.type=='TEX_IMAGE')
    texture.image.name='群贤堂 · 校园三维底片'
    bs=g.nodes.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=.93
    g.links.new(texture.outputs['Color'],bs.inputs['Emission Color'])
    for f,strength in [(0,.08),(26,.08),(44,1)]:
        bs.inputs['Emission Strength'].default_value=strength
        bs.inputs['Emission Strength'].keyframe_insert(data_path='default_value',frame=f)
    # Reduce the reflected component once the photograph fills the whole lens.
    for f,tex_factor in [(26,1),(44,0)]:
        bs.inputs['Specular IOR Level'].default_value=.15*tex_factor
        bs.inputs['Specular IOR Level'].keyframe_insert(data_path='default_value',frame=f)
    fade=g.nodes.new('ShaderNodeMixRGB')
    fade.location=(-210,450)
    fade.inputs[2].default_value=(0,0,0,1)
    g.links.new(texture.outputs['Color'],fade.inputs[1])
    g.links.new(fade.outputs[0],bs.inputs['Base Color'])
    for f,val in [(26,0),(44,1)]:
        fade.inputs[0].default_value=val
        fade.inputs[0].keyframe_insert(data_path='default_value',frame=f)
    for o in s.objects:
        if o.type=='LIGHT':
            o.data.energy*=.40 if '轮廓光' in o.name else .49
    s.frame_set(0)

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
    s.render.fps=24
    s.render.engine='CYCLES'
    s.cycles.samples=32
    s.cycles.use_denoising=True
    s.cycles.max_bounces=6
    s.render.resolution_x,s.render.resolution_y=1920,900
    s.render.resolution_percentage=100
    s.render.filepath='//renders/'+key
    s.view_settings.exposure={'forest':-.12,'water':-.26,'album':-.13,'boat':-.35}.get(key,-.22)
    s.cycles.transparent_max_bounces=12
    s.cycles.max_bounces=11
    s.cycles.transmission_bounces=9
    s.world=bpy.data.worlds.new(name+' · 环境')
    s.world.use_nodes=True
    sky=s.world.node_tree.nodes.get('Background')
    sky.inputs[0].default_value=(.125,.155,.195,1)
    sky.inputs[1].default_value=.65
    if key=='water':sky.inputs[0].default_value=(.63,.917,1.15,1)
    if key=='forest':sky.inputs[0].default_value=(.269,.461,.35,1)
    if key=='album':sky.inputs[0].default_value=(.044,.080,.076,1)
    bpy.ops.import_scene.gltf(filepath=str(f),import_pack_images=True,import_shading='NORMALS',merge_vertices=False)
    prefix=name[:2]
    sections={}
    props=group(s,prefix+' · 布景与承托')
    lights=group(s,prefix+' · 柔光灯')
    cameras=group(s,prefix+' · 观察与故事镜位')
    objects=list(s.objects)
    cam=next(o for o in objects if o.type=='CAMERA')
    cam.name=prefix+' · 故事镜位'
    set_lens(cam,gltf_fov(f))
    attach(cam,cameras)
    overview_cam=bpy.data.objects.new(prefix+' · 观察全景',bpy.data.cameras.new(prefix+' · 观察全景'))
    cameras.objects.link(overview_cam)
    overview_cam.location=overview
    aim(overview_cam,target)
    set_lens(overview_cam,lens)
    s.camera=overview_cam
    for o in objects:
        if o.type=='CAMERA':continue
        name=label(o,key)
        if name not in sections:sections[name]=group(s,prefix+' · '+name)
        attach(o,sections[name])
        if key=='album' and o.name.startswith('书封装饰'):
            tree=o.data.materials[0].node_tree
            tex=next(n for n in tree.nodes if n.type=='TEX_IMAGE')
            emboss=tree.nodes.new('ShaderNodeBump')
            emboss.name='布面与金箔'
            emboss.location=(-130,-360)
            emboss.inputs['Strength'].default_value=.20
            emboss.inputs['Distance'].default_value=.003
            tree.links.new(tex.outputs['Color'],emboss.inputs['Height'])
            tree.links.new(emboss.outputs['Normal'],tree.nodes.get('Principled BSDF').inputs['Normal'])
        if o.type=='EMPTY':o.empty_display_size=size*.004
        if o.name.startswith('Node') or o.name.startswith('节点'):o.name=name+' · 组合'
    if key=='boat':surface(props,'水面 · 细波',-.016,(.023,.117,.113),.213,185,True)
    if key=='album':
        bg=surface(props,'深色背板',0,(.009,.021,.029),.85,15)
        bg.rotation_euler.x=math.pi/2
        bg.location.y=2.13
    for c in list(s.collection.children):
        if c != lights and c != props and not c.objects and not c.children:bpy.data.collections.remove(c)
    for title,vec,width,strength,rgb in [
        ('主光',(-.47,-.54,.88),.64,24,(1,.80,.56)),
        ('补光',(.66,-.32,.5),.54,12,(.57,.76,1)),
        ('轮廓光',(.17,.51,.76),.37,21,(.82,.94,1))]:
        pos=Vector(target)+Vector(vec)*size
        point_at(lights,prefix+' · '+title,pos,target,width*size,strength*size**2*({'forest':.75,'water':.65,'album':.83}.get(key,1)),rgb)
    if key=='forest':point_at(lights,'逆光 · 叶缘',(-.79,.47,2.52),(0,0,1.48),.53,55,(1,.77,.38))
    if key=='water':point_at(lights,'窗侧高光',(-10,6,12),(0,0,4.8),8,3310,(1,.83,.51))
    if key=='turn':setup_turn(s,cam)
    s.cursor.location=target
    bpy.ops.object.select_all(action='DESELECT')
    print('MODEL',key,len(s.objects),len(sections),len(props.objects),flush=True)
    if not props.objects:bpy.data.collections.remove(props)
    return s
scenes=[make_scene(i,a) for i,a in enumerate(stages)]
# Save compact meshes on the classroom file, preserving the procedural source.
import numpy as np
for geo in bpy.data.meshes:
    if len(geo.vertices)<320:continue
    def rounded(buffer,attribute,width,steps):
        a=np.empty(len(buffer)*width,dtype=np.float32)
        buffer.foreach_get(attribute,a)
        np.multiply(a,steps,out=a)
        np.rint(a,out=a)
        a/=steps
        buffer.foreach_set(attribute,a)
    rounded(geo.vertices,'co',3,131072)
    for data in geo.color_attributes:
        if data.data_type=='FLOAT_COLOR':rounded(data.data,'color',4,2048)
    for uv in geo.uv_layers:rounded(uv.data,'uv',2,32768)
    geo.update()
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
bpy.context.window.scene=scenes[-1]
readme=bpy.data.texts.new('请先读我')
readme.write('丽娃河的两岸 · 合影里少了一个人  /  相册重剪版学习工程\n\n第 08 景按空格播放翻页。第 01 至 07 景为静态画面。右上角切换场景，数字键盘 0 切换相机视图，Z 菜单进入材质预览。\n各景提供观察全景和故事镜位两台相机。选中相机后按 Ctrl + 数字键盘 0 设为活动相机。\n\n')
for a in stages:readme.write(a[1]+'   '+a[-1]+'\n')
readme.write('\nECNU-ICALK · 原创模型 CC BY 4.0，代码 MIT。\nhttps://github.com/ECNU-ICALK/ECNU-3D-Blender\n')
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='FILE_BROWSER' and area.spaces.active.params:
            area.spaces.active.params.directory=b'//'+b' '*100
            area.spaces.active.params.directory=b'//'
        if area.type!='VIEW_3D':continue
        space=area.spaces.active
        space.camera=scenes[-1].camera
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
