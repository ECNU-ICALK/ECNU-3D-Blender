"""Blender 4.5: build the 472-second ECNU campus lesson with a single camera.
From the project root, after stage.mjs, motion.mjs and shapes.py:
  node scripts/for_blender.mjs
  CAMPUS=/path/to/ECNU-Time.blend \
    blender --background --factory-startup --python-exit-code 1 --python model/history/lesson.py

The source is opened read-only in practice. Never save over the input.
Camera cuts connect independent indoor stages. Only fictional actors are keyed.
"""
import json
import math
import os
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector
import numpy as np

R = Path(__file__).resolve().parents[2]
base = Path(os.environ.get('CAMPUS', R/'model/blender/ECNU-Time.blend')).expanduser().resolve()
D = Path(os.environ.get('STAGES', R/'build/geometry')).resolve()
out = Path(os.environ.get('TARGET', R/'build/ECNU-Lesson.blend')).resolve()
if out == base or out.suffix.lower() != '.blend':
    raise ValueError('TARGET 需要指定独立的 .blend 文件')
if out.exists() and os.getenv('REPLACE') != '1':
    raise FileExistsError(f'请另选 TARGET，或设置 REPLACE=1 重新生成 {out}')
take = Path(os.environ.get('LESSON_DATA', R/'build/blend')).resolve()
route = json.loads((take/'lesson.json').read_text(encoding='utf8'))
rooms = route['rooms']
source_timing = {key:(a,b) for key,a,b in route['original']}
tracks = {key:(a,b) for key,a,b in route['stages']}
fps, frames, sites = route['fps'], route['frames'], route['sites']
count = len(frames)
assert fps == 24 and count == 11328, (fps, count)
stages = {key: (1 + math.ceil(t0*fps), 1 + math.ceil(t1*fps)) for key, t0, t1 in route['stages']}
titles = {
    'inaugural':'1951 · 思群堂典礼前夕', 'welcome':'1952 · 中山北路迎新',
    'graduates':'1955 · 数学馆夏日合影', 'workshop':'1972 · 数学馆造机组',
    'expo':'1974 · 北京展览回忆', 'defense':'1982 · 论文答辩后',
    'visit83':'约1983 · 河口海岸研究所'
}
assert set(stages) == set(titles) == set(sites)
for key in stages:
    assert all((D/(key+ext)).is_file() for ext in ('.json','.bin')), key
if Path(bpy.data.filepath).resolve() != base:
    bpy.ops.wm.open_mainfile(filepath=str(base), load_ui=True)
sc = next(s for s in bpy.data.scenes if s.name.startswith('00 · 丽娃河畔'))
bpy.context.window.scene = sc
assert len(sc.timeline_markers) == sc.frame_end == 12
campus = list(sc.objects)
old_years = {m.frame:int(m.name) for m in sc.timeline_markers}
year_at = {1+round(t*fps):year for t,year in route['periods']}
assert set(year_at.values()) == set(old_years.values())
print('Timeline:', year_at, flush=True)
sc.name = '00 · 丽娃河畔 | 一堂课有多远'
sc.frame_start, sc.frame_end, sc.frame_step = 1,count,1
sc.use_preview_range = False
sc.render.fps, sc.render.fps_base = fps, 1
sc.render.filepath = '//渲染/一堂课有多远-'
sc.render.use_stamp = False
sc.render.use_motion_blur = False
sc.render.use_sequencer = False
sc.render.use_compositing = False
sc.render.resolution_x = int(os.getenv('WIDTH', 1920))
sc.render.resolution_y = round(sc.render.resolution_x*9/16)
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGB'
sc.render.film_transparent=False
sc.render.engine='CYCLES'
sc.cycles.samples = int(os.getenv('SAMPLES', 16))
sc.cycles.use_denoising=True
sc.cycles.max_bounces=5
sc.cycles.diffuse_bounces=2
sc.cycles.glossy_bounces=2
sc.cycles.transparent_max_bounces=4
sc.timeline_markers.clear()
sc['年份与帧号'] = '   '.join(f'{i} · {yr}' for i,yr in year_at.items())
sc['导览'] = '1–11328 帧，24 帧/秒。主相机沿校园空间移动，背景分期与校史场景随时间变化。'
sc['空间说明'] = '室内、门廊及虚构人物为教学示意。北京展览由校园中的入口引入，原址在校外。'
sc['摄影机切换'] = '默认单机位。切换摄影机后可选中「长镜头 · 丽娃河畔」并按 Ctrl + 小键盘 0 返回。'
for i,stop in enumerate(route['stops'],1):
    sc.timeline_markers.new(f"{i:02d}  {stop['name']} · {stop['title']}",frame=1+round(stop['time']*fps))
for room in rooms:
    sc.timeline_markers.new(room['title'], frame=1+round(room['start']*fps))
sc.timeline_markers.new('思群堂 · 归来',frame=1+round(rooms[-1]['end']*fps))

# Retime the small number of shared masks once. Use a snapshot because several
# thousand buildings and tree point clouds refer to the very same actions.
masks = {o.animation_data.action for o in campus if o.animation_data and o.animation_data.action
         and o.animation_data.action.name.startswith('显隐')}
assert masks
for action in masks:
    for curve in action.fcurves:
        assert curve.data_path in {'hide_render','hide_viewport'}
        # The story doubles back to several years. Sample all twelve source
        # states first, then rebuild visibility edges in playback order.
        samples={y:curve.evaluate(i)>.5 for i,y in old_years.items()}
        edges=[]
        for i,y in year_at.items():
            v=samples[y]
            if not edges or edges[-1][1]!=v:edges.append((i,v))
        curve.keyframe_points.clear()
        for i,v in edges:
            point=curve.keyframe_points.insert(i,float(v),options={'FAST'})
            point.interpolation='CONSTANT'
        curve.update()
print('Shared campus masks:',len(masks),flush=True)
sc.frame_set(1)
# Only these six period-specific, procedurally planted instances intersect
# the documentary camera. Preserve their trunk positions and other eras.
clearance = [
    (1951,'悬铃木',266.9017,135.3932,.49,.40),
    (1956,'悬铃木',-18.7567,-49.5233,.58,.54),
    (1984,'悬铃木',-18.7567,-49.5233,.48,.46),
    (1984,'水杉',-18.3423,-59.0780,.22,.72),
    (1984,'香樟',-133.4298,-60.9923,.59,.54),
    (1984,'悬铃木',-140.7468,-62.8956,.68,.73)
]
for y,species,x,y0,w,h in clearance:
    for obj in campus:
        if not obj.get('种植数量') or not obj.name.startswith(str(y)+' ·') or species not in obj.name:
            continue
        for i,v in enumerate(obj.data.vertices):
            if abs(v.co.x-x)+abs(v.co.y-y0)>.002:
                continue
            size=obj.data.attributes['Size'].data[i]
            size.vector=(size.vector.x*w,size.vector.y*w,size.vector.z*h)
            obj['镜头净空']='个别模拟树木按镜头留出空间，树位不变。'
            obj.data.update()
            print('Adjusted canopy',obj.name,i,flush=True)

def group(name, parent=None, color='COLOR_04'):
    g=bpy.data.collections.new(name)
    (parent if parent is not None else sc.collection).children.link(g)
    g.color_tag = color
    return g

# Each unique sequence of visibility edges has its own shared action.
# Visibility is independent of movement.
visibility_actions = {}
def visible(obj, steps):
    edges=[]
    for i,flag in sorted(steps):
        if i <= count and (not edges or bool(flag) != edges[-1][1]):
            edges.append((i,bool(flag)))
    assert edges[0][0]==1
    if obj.animation_data:
        obj.animation_data_clear()
    key=tuple(edges)
    if key not in visibility_actions:
        for i,flag in edges:
            for prop in ('hide_render','hide_viewport'):
                setattr(obj,prop,not flag)
                obj.keyframe_insert(data_path=prop,frame=i,group='场景可见性')
        act=obj.animation_data.action
        act.name='布景 · '+', '.join(f'{i} 帧' for i,on in edges if on)
        for curve in act.fcurves:
            for p in curve.keyframe_points:
                p.interpolation='CONSTANT'
        visibility_actions[key]=act
    else:
        act=visibility_actions[key]
        ad=obj.animation_data_create()
        ad.action=act
        ad.action_slot=act.slots[0]

def at_stage(obj,k):
    start,end=stages[k]
    visible(obj,[(1,False),(start,True),(end,False)])

def transform(k):
    x,y,z,r,b,h,_=sites[k]
    return Matrix.Translation((x,y,z)) @ Matrix.Rotation(r,4,'Z') @ Matrix.Translation((0,-b,-h))

film = group('23  丽娃河畔 · 七幕与长镜头',color='COLOR_05')
shells = group('进门时使用的局部开口外墙',film,'COLOR_03')
# Width and height of each interior cut in metres, in door coordinates.
# Use the source façade at every other time. Keeping the roof, wings and adjacent
# storeys prevents the building from disappearing during the approach.
cuts = {
    'inaugural':({'375944085','375969083'}, 9.78, 21.5, 6.47),
    'workshop':({'116941145'},4.09,9.1,3.79),
    'expo':({'114518352'},4.48,10.6,4.52),
    'defense':({'116941145'},4.61,8.95,3.65),
    'visit83':({'114518346'},5.93,9.98,3.86)
}
def open_wall(obj,k,half,depth,top):
    x,y,z,r=sites[k][:4]
    local=Matrix.Rotation(-r,4,'Z') @ Matrix.Translation((-x,-y,-z)) @ obj.matrix_world
    lower,upper = Vector((-half,-2.0,-.05)),Vector((half,depth,top))
    pts=[local@Vector(p) for p in obj.bound_box]
    if any(max(p[d] for p in pts)<lower[d] or min(p[d] for p in pts)>upper[d] for d in range(3)):
        return False
    bm=bmesh.new()
    try:
        bm.from_mesh(obj.data)
        bm.transform(local)
        for d in range(3):
            for v in (lower[d],upper[d]):
                axis=Vector((0,0,0))
                axis[d]=1
                bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],
                                       plane_co=axis*v,plane_no=axis,dist=.000025)
        def inside(p):
            return all(lower[j] < p[j] < upper[j] for j in range(3))
        remove=[f for f in bm.faces if inside(f.calc_center_median())]
        if not remove:
            return False
        bmesh.ops.delete(bm,geom=remove,context='FACES')
        if len(bm.faces):
            wall=obj.copy()
            wall.data=obj.data.copy()
            wall.name='开口 · '+k+' / '+obj.name
            shells.objects.link(wall)
            bm.transform(local.inverted())
            bm.normal_update()
            bm.to_mesh(wall.data)
            wall.data.update()
            at_stage(wall,k)
        return True
    finally:
        bm.free()

conflicts={}
for k,(ids,half,depth,top) in cuts.items():
    for obj in campus:
        if obj.type!='MESH' or str(obj.get('档案编号')) not in ids:
            continue
        if open_wall(obj,k,half,depth,top):
            conflicts.setdefault(obj,[]).append(k)
for obj,keys in conflicts.items():
    orig=obj.animation_data.action if obj.animation_data else None
    source=next((c for c in orig.fcurves if c.data_path=='hide_render'),None) if orig else None
    steps=set(year_at.keys())|{i for k in keys for i in stages[k]}
    enabled=lambda i: (source.evaluate(i)<.5 if source else not obj.hide_render)
    visible(obj,[(i,enabled(i) and not any(stages[k][0]<=i<stages[k][1] for k in keys)) for i in steps])
assert set(cuts)=={key for keys in conflicts.values() for key in keys}
print('Portal treatments:',len(conflicts),'originals,',len(shells.objects),'open versions',flush=True)


# Local light positions and the binary mesh layout are shared with render.py.
def point(o,to):
 o.rotation_euler=(Vector(to)-o.location).to_track_quat('-Z','Y').to_euler()
def light(dst,n,position,look,power,size,tint,sizeY=None,kind='AREA'):
 t=bpy.data.lights.new(n,kind);o=bpy.data.objects.new(n,t);dst.objects.link(o)
 o.location=position;point(o,look);t.energy=power;t.color=tint
 if kind=='AREA':
  t.shape='RECTANGLE' if sizeY else 'DISK';t.size=size
  if sizeY:t.size_y=sizeY
  t.spread=math.radians(145)
 elif kind=='SUN':t.angle=size
 else:t.shadow_soft_size=size
 return o

def lighting(dst,k):
 warm=(1,.65,.335);cool=(.39,.739,1)
 sky=k in ('welcome','graduates')
 def area(*a):return light(dst,*a)
 if sky:
  # Retain the campus sun, adding soft modelling only at the faces.
  area('柔光反射',(-3,-6,4.3),(0,0,1.46),261,4,(1,.87,.68))
  area('青白色轮廓光',(3,1.86,5),(0,0,1.4),203,3,cool)
 else:
  y,h=sites[k][4:6]
  light(dst,'门斗 · 柔光',(0,y-1.45,h+3.18),(0,y,h+1.55),91,1.85,(1,.788,.562))
  light(dst,'门内 · 反射',(0,y+1.28,h+3.16),(0,y+2,h+1.24),68,2.08,(1,.747,.495))
 if sky:return
 if k=='inaugural':
  area('讲台 · 暖光',(-3.42,-3.69,4.57),(0,-.3,1.31),361,1.4,(1,.753,.523))
  area('前排 · 冷调反射',(3.89,-4.4,3.4),(0,0,1.44),115,4,cool)
  area('轮廓 · 高侧光',(2.13,1.4,4.61),(0,-.9,1.4),618,1.66,warm)
  area('台口上方条灯',(-.45,-1,5.91),(0,2.9,3.26),436,7,(1,.64,.34),.65)
  for i in (-1,1):area('礼堂侧光',(i*6,-6,4),(0,-5,.3),430,3.2,(.64,.69,1),5)
 elif k=='workshop':
  area('窗户 · 天光',(-3.54,.961,2.549),(-.4,.5,1.12),205,1.21,(.223,.6,1),1.68)
  area('灯罩内的灯丝',(-1.095,-.008,1.16),(-.31,.15,.8),10,.15,(1,.477,.151))
  area('暖色反弹',(.4,-2.06,2.34),(-.06,.42,1.02),9,2.8,(1,.682,.44))
  area('机柜侧光',(2.41,1.12,3.1),(1.54,1.92,1.23),55,.82,(.31,.688,.657))
  area('逆光',(1.77,1.97,2.81),(-.71,.66,1.05),72,.62,warm)
 elif k=='visit83':
  area('侧窗',(-3.44,-1.08,2.67),(-.2,0,1.4),163,.72,(1,.794,.536),1.33)
  area('印刷纸反射',(.265,-2.14,1.66),(0,0,1.5),8,2.25,cool)
  area('背光',(1.095,.61,2.4),(0,0,1.29),93,.59,(1,.584,.274),.41)
  area('侧缘',(-2.38,.14,2.07),(-.73,0,1.57),37,.68,(.45,.736,1))
 else:
  area('主光',(-3.012,-2.253,3.18),(.1,.11,1.36),264,1.25,(1,.811,.584),1.77)
  area('反射',(2.61,-2.73,2.172),(0,0,1.44),42,3,cool)
  area('顶光',(1.38,.93,3.09),(0,-.24,1.15),183,1.61,(1,.634,.322),.46)
  area('展陈侧光',(-3.18,.67,2.75),(-.35,.71,1.31),106,2.66,(.58,.855,1))
 if k in ('inaugural','expo','defense','workshop'):
  origin,dest,pwr,size={
   'inaugural':((2.82,-3.3,4.58),(0,-.23,1.14),815,.63),
   'expo':((-1.5,-2.5,3.68),(-.37,.34,1.319),420,1.03),
   'defense':((3,-2.42,3.11),(.16,0,1.21),293,.96),
   'workshop':((-1.42,-.41,2.17),(-.61,.46,1),87,1.51)
  }[k]
  q=light(dst,'柔边聚光',origin,dest,pwr,.29,(1,.732,.47),kind='SPOT')
  q.data.spot_size=size;q.data.spot_blend=.74

# Full precision linear vertex colour drives final renders. A compact palette
# gives the Solid viewport a useful approximation next to campus materials.
palette={}
rigcount=0
def bind_shapes(obj,pos,c,frames,stream):
    stream.seek(c['start'])
    n=c['n'];r=c['keys']
    delta=np.fromfile(stream,'<f4',r*n*3).reshape(r,n,3)
    weights=np.fromfile(stream,'<f4',r*len(frames)).reshape(r,len(frames))
    obj.shape_key_add(name='静息',from_mix=False)
    for i in range(r):
        k=obj.shape_key_add(name='动作分量 %02d'%(i+1),from_mix=False)
        k.slider_min=-1.;k.slider_max=1.
        k.data.foreach_set('co',(pos+delta[i]).ravel())
        k.keyframe_insert(data_path='value',frame=frames[0])
        ad=obj.data.shape_keys.animation_data
        fc=ad.action.layers[0].strips[0].channelbag(ad.action_slot).fcurves[-1]
        assert len(fc.keyframe_points)==1 and k.name in fc.data_path
        fc.keyframe_points.add(len(frames)-1)
        fc.keyframe_points.foreach_set('co',np.column_stack((frames,weights[i])).astype('f4').ravel())
        for key in fc.keyframe_points:key.interpolation='LINEAR'
        fc.update()
    obj['运动说明']='沿镜头时间采样的虚构群像动作。形态键按分量混合。'
def geometry(dst,k,meta):
 global rigcount
 rig=json.loads((D/'motion'/(k+'.rig')).read_text())
 rigcount+=rig['people']
 # Retarget existing keyed motion to each new narrative interval.
 a,b=source_timing[k]
 t0,t1=tracks[k]
 rig['frames']=1+fps*(t0+((np.asarray(rig['frames'])-1)/fps-a)*(t1-t0)/(b-a))
 poses={c['idx']:c for c in rig['chunks'] if c.get('keys')}
 stream=(D/'motion'/(k+'.keys')).open('rb')
 materials={};collections={}
 with (D/(k+'.bin')).open('rb') as f:
  for i,m in enumerate(meta['parts']):
   n=m['v'];nt=m['n']
   pos,col,norm=np.fromfile(f,'<f4',9*n).reshape(3,n,3)
   idx=np.fromfile(f,'<i4',nt*3)
   name=m['part']
   if name not in collections:
    collections[name]=group(name,dst,'COLOR_02' if name.startswith('人物') else 'COLOR_05')
   mesh=bpy.data.meshes.new(name);obj=bpy.data.objects.new(name,mesh);collections[name].objects.link(obj)
   mesh.vertices.add(n);mesh.vertices.foreach_set('co',pos.ravel())
   mesh.loops.add(nt*3);mesh.loops.foreach_set('vertex_index',idx)
   mesh.polygons.add(nt);mesh.polygons.foreach_set('loop_start',np.arange(0,3*nt,3,dtype=np.int32))
   mesh.update()
   cc=mesh.color_attributes.new(name='染色',type='FLOAT_COLOR',domain='POINT')
   rgba=np.ones((n,4),np.float32);rgba[:,:3]=col
   cc.data.foreach_set('color',rgba.ravel())
   mesh.polygons.foreach_set('use_smooth',np.ones(nt,dtype=bool))
   mesh.normals_split_custom_set_from_vertices(norm)
   if i in poses:
    assert name==poses[i]['key'] and name.startswith('人物') and len(pos)==poses[i]['n']
    bind_shapes(obj,pos,poses[i],rig['frames'],stream)
   sig=(m['m'],m['r'],m['glow'],m['energy'],m['opacity'],name.startswith('人物'))
   if sig not in materials:
    mat=bpy.data.materials.new(('衣料与肤色' if sig[5] else ('金属' if m['m'] else '布景'))+' · '+k)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes;lk=mat.node_tree.links;bs=nodes.get('Principled BSDF')
    ca=nodes.new('ShaderNodeVertexColor');ca.layer_name='染色';ca.location=(-695,210)
    lk.new(ca.outputs['Color'],bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value=m['r']
    bs.inputs['Specular IOR Level'].default_value=.27 if sig[5] else .34;bs.inputs['Metallic'].default_value=m['m']
    bs.inputs['Alpha'].default_value=m['opacity']
    if m['glow']:
     bs.inputs['Emission Color'].default_value=tuple(((int(m['glow'])>>s&255)/255)**2.2 for s in (16,8,0))+(1,)
     bs.inputs['Emission Strength'].default_value=m['energy']
    if m['r']>.45 and not m['m']:
     no=nodes.new('ShaderNodeTexNoise');no.location=(-710,-91)
     no.inputs['Scale'].default_value=365 if sig[5] else 126
     no.inputs['Detail'].default_value=2.3
     tx=nodes.new('ShaderNodeTexCoord');tx.location=(-915,-120);lk.new(tx.outputs['Object'],no.inputs['Vector'])
     bump=nodes.new('ShaderNodeBump');bump.location=(-381,-156)
     bump.inputs['Strength'].default_value=.19 if sig[5] else .16
     bump.inputs['Distance'].default_value=.00047 if sig[5] else .00105
     lk.new(no.outputs['Fac'],bump.inputs['Height']);lk.new(bump.outputs['Normal'],bs.inputs['Normal'])
    materials[sig]=mat
   # Quantize in gamma space for Solid only and keep the render shader intact.
   face_rgb=col[idx.reshape(-1,3)].mean(axis=1)
   q=np.rint(np.sqrt(np.clip(face_rgb,0,1))*16).astype(np.int32)
   labels=q[:,0]*1024+q[:,1]*32+q[:,2]
   colors,slots=np.unique(labels,return_inverse=True)
   for h in colors:
    key=sig,int(h)
    if key not in palette:
     mat=materials[sig].copy()
     rgb=np.array([h//1024,h//32%32,h%32],dtype=np.float32)/16
     mat.diffuse_color=tuple(rgb*rgb)+(m['opacity'],)
     palette[key]=mat
    mesh.materials.append(palette[key])
   mesh.polygons.foreach_set('material_index',slots.astype('i4').ravel())
   mesh.update()
  assert not f.read(1),k
 stream.close()
 for mat in materials.values():
  if not mat.users:bpy.data.materials.remove(mat)

objects={}
people=0
for j,k in enumerate(stages,1):
    meta=json.loads((D/(k+'.json')).read_text(encoding='utf8'))
    print('Building',k,meta['people'],'people,',len(meta['parts']),'meshes',flush=True)
    dst=group(f'幕 {j:02} · '+titles[k],film,'COLOR_02')
    dst['人物数量']=meta['people']
    dst['显示区间']=f'{stages[k][0]}–{stages[k][1]-1}'
    dst['说明']='布景及虚构人物为艺术演绎。' if k!='expo' else '校外展览教学回忆，入口在校园，展览在北京。'
    people+=meta['people']
    origin=bpy.data.objects.new('原点 · '+titles[k],None)
    origin.empty_display_size=.2
    dst.objects.link(origin)
    origin.matrix_world=transform(k)
    geometry(dst,k,meta)
    lighting(group('布光 · '+titles[k],dst,'COLOR_03'),k)
    objects[k]=[o for o in dst.all_objects if o!=origin]
    for o in objects[k]:
        o.parent=origin
        o.matrix_parent_inverse=Matrix.Identity(4)
        at_stage(o,k)
sc['人物数量']=people
sc['动态群像人数']=rigcount
assert rigcount==107
# The existing interior collections are edited directly in scenes 02 through
# 05. Their instances sit on an isolated soundstage under the campus, never
# implying the room layout or exact location of any exhibit in the building.
interiors=group('24  理科大楼与学院展陈 · 五段',color='COLOR_06')
studio=[]
for i,code in enumerate(['03','02','04','05']):
    source=next(s for s in bpy.data.scenes if s.name.startswith(code+' ·'))
    col=next(c for c in source.collection.children if c.name.startswith('实景参照'))
    a=1+round(rooms[i]['start']*fps)
    b=1+round(rooms[i if i<3 else 4]['end']*fps)
    label=rooms[i]['title'] if i<3 else '双臂工作台与实验教学中心'
    inst=bpy.data.objects.new('学院 · '+label,None)
    interiors.objects.link(inst)
    inst.instance_type='COLLECTION'
    inst.instance_collection=col
    inst.location=route['offset']
    inst['室内源场景']=source.name
    inst['说明']='编辑对应源场景即可同步更新。场地在校园下方隔离布设，坐标不表示真实楼层。'
    inst['显示区间']=f'{a}–{b-1}'
    visible(inst,[(1,False),(a,True),(b,False)])
    studio.append((inst,a,b))
cuts_at={t-1 for _,a,b in studio for t in (a,b)}
music=Path(os.environ.get('LESSON_AUDIO',R/'assets/lesson.m4a')).expanduser().resolve()
if not music.is_file() and not os.getenv('SILENT_PROOF'):
    raise FileNotFoundError(music)
if music.is_file():
    ed=sc.sequence_editor_create()
    # Blender also stores the source directory on the strip itself.
    song=ed.strips.new_sound('一堂课有多远 · 旁白与配乐',bpy.path.relpath(str(music)),channel=1,frame_start=1)
    song.sound.pack()
    song.sound.filepath='//assets/lesson.m4a'
    sc.sync_mode='AUDIO_SYNC'
    song.volume=1.
    sc.render.use_sequencer=True

print('Stage geometry merged.',people,'figures,',len(palette),'materials',flush=True)

cam_data=bpy.data.cameras.new('长镜头 · 校园与室内')
cam=bpy.data.objects.new('长镜头 · 丽娃河畔',cam_data)
film.objects.link(cam)
cam_data.sensor_fit='VERTICAL'
cam_data.sensor_height=24
cam_data.clip_start=.03
cam_data.clip_end=5000
cam_data.passepartout_alpha=1.
cam_data.dof.use_dof=True
cam_data.dof.aperture_fstop=5.6
cam_data.dof.aperture_blades=9
# Blender's extrinsic XYZ applies pitch first and the world-space yaw last.
cam.rotation_mode='XYZ'
sc.camera=cam

def schedule(owner,path,values,index=-1):
    # Seed the right Blender action slot automatically; bulk-load dense keys.
    owner.keyframe_insert(data_path=path,index=index,frame=1,group='连续镜头')
    ad=owner.animation_data
    curves=ad.action.layers[0].strips[0].channelbag(ad.action_slot).fcurves
    curve=curves.find(path,index=max(index,0))
    assert curve is not None and len(curve.keyframe_points)==1, path
    curve.keyframe_points.add(len(values)-1)
    xy=np.column_stack((np.arange(1,len(values)+1),values)).astype('f4')
    curve.keyframe_points.foreach_set('co',xy.ravel())
    for p in curve.keyframe_points:
        p.interpolation='LINEAR'
    for frame in cuts_at:
        curve.keyframe_points[frame-1].interpolation='CONSTANT'
    curve.update()

for j,name in enumerate('xyz'):
    schedule(cam,'location',[f[name] for f in frames],j)
schedule(cam,'rotation_euler',[math.pi/2+f['pitch'] for f in frames],0)
schedule(cam,'rotation_euler',[-f['yaw'] for f in frames],2)
schedule(cam_data,'lens',[12/math.tan(math.radians(f['fov'])*.5) for f in frames])
schedule(cam_data,'dof.focus_distance',[f['focus'] for f in frames])

# Enter and exit gradually. Room fixtures remain fixed on the geometry.
# Leave the original campus exposure and daylight unchanged away from doors.
sun=next(o.data for o in campus if o.type=='LIGHT' and o.data.type=='SUN' and not o.hide_render)
world=sc.world.copy()
sc.world=world
sky=world.node_tree.nodes['Background'].inputs['Strength']
energy0,exposure0,sky0=sun.energy,sc.view_settings.exposure,sky.default_value
exposure=np.full(count,exposure0)
daylight=np.full(count,energy0)
ambient=np.full(count,sky0)
inside={'inaugural':-1.28,'workshop':-.93,'expo':-1.21,'defense':-1.02,'visit83':-.64}
crossings={}
for k,stop in inside.items():
    start,end=stages[k]
    x,y,z,r,b,h,_=sites[k]
    d=np.array([-(f['x']-x)*math.sin(r)+(f['y']-y)*math.cos(r) for f in frames[start-1:end-1]])
    near=np.array([abs((f['x']-x)*math.cos(r)+(f['y']-y)*math.sin(r)) < 3.5
                   and 0 < f['z']-z < 3.5 for f in frames[start-1:end-1]])
    crossings[k]=[start+j for j in range(1,len(d)) if near[j] and (d[j-1]<0)!=(d[j]<0)]
    assert len(crossings[k])==2, (k,crossings[k])
    a=np.clip((d+1.45)/3.32,0,1)*near
    a=a*a*(3-2*a)
    w=slice(start-1,end-1)
    exposure[w]+=a*(stop-exposure0)
    daylight[w]*=1-.983*a
    ambient[w]*=1-.929*a
print('Threshold crossings:',crossings,flush=True)
for inst,a,b in studio:
    exposure[a-1:b-1]=0.
    daylight[a-1:b-1]=0.
    ambient[a-1:b-1]=.10
schedule(sc,'view_settings.exposure',exposure)
schedule(sun,'energy',daylight)
schedule(world.node_tree,sky.path_from_id('default_value'),ambient)

# Use the current public catalogue even if the input campus was made earlier.
references=json.loads((R/'assets/references.json').read_text(encoding='utf8'))
for t in bpy.data.texts:
    if t.name.startswith('02 · 校园人物'):
        t.clear()
        for event in references['events']:
            era=event['era']
            match=min(frame for frame,year in year_at.items() if year==era)
            t.write(f"{event['year']}  {event['title']}   ·   {event['who']}\n")
            t.write(f"{event['where']}    参考帧 {match}（{era} 年模型）\n")
            t.write(f"{event['text']}\n{event['url']}\n\n")
        continue
    if t.name.startswith('04 · 时光相册'):
        t.clear()
        for item in references['photos']+references['records']:
            note=item.get('note') or '相册索引，摄年请参见图注'
            t.write(f"{item['year']}  {item['title']}\n{note}\n{item['url']}\n\n")
        continue
    if t.name.startswith('00 ·'):
        t.name='00 · 一堂课有多远 | 从这里开始'
        t.clear()
        t.write('丽娃河畔 · 一堂课有多远\n\n在主场景按空格播放，按方向键逐帧查看，F12 渲染当前画面。\n')
        t.write('主相机共 11,328 帧，24 帧/秒，时长 7 分 52 秒。时间线标出十章、五段室内及回到思群堂的位置。\n')
        t.write('大纲中的「23  丽娃河畔」保存七组可编辑网格、灯具和主相机。人物为虚构师生，近景采用形态键表现动作。\n')
        t.write('室内、门廊及相互衔接的位置均为教学示意。北京展览发生在校外。\n')
        t.write('校园建筑使用分期模型。校史事件的年份与模型分期可能不同，例如 1955 年合影采用 1956 年校园模型。\n\n')
        t.write('默认输出为 1920 × 1080。要按成片取景，请改为 1920 × 960，镜头设置保持不变，合成时再补上下各 60 像素字幕栏。\n')
        t.write('少数分期树冠按镜头通行需要缩小。模拟树形、楼内路线与构图不能作为实测依据。\n')
        t.write('集合 24 为学院的五段室内镜头，编辑场景 02–05 即可修改。双臂工作台和实验教学中心同属展陈场景。独立的计算机楼 115 教室在场景 06，未作为学院所在地。\n')
        t.write('跨房间和年代用切换衔接。人物动作按每段新时长重排，网页另有叠化过渡。源室内集合在独立坐标中排布，位置不对应实际楼层。\n\n')
        for sec,yr,title in route['sections']:
            t.write(f'第 {1+round(sec*fps):4} 帧   {yr}  {title}\n')
        t.write('\n校园分期\n'+sc['年份与帧号']+'\n\n原创模型与渲染 CC BY 4.0。地图 © OpenStreetMap contributors。\n')
note=bpy.data.texts.new('05 · 一堂课有多远 | 解说与分镜')
for stop in route['stops']:
    note.write(f"{1+round(stop['time']*fps):05d}  {stop['title']} · {stop['question']}\n")
note.write('\n旁白\n')
for sec,comment,*_ in route.get('notes',[]):
    note.write(f'{1+round(sec*fps):04d}  {comment}\n')
note.write('\n学院片段依据\n')
for room in rooms:
    note.write(f"{room['title']}  {room['summary']}\n{room['src']}\n\n")
for a in bpy.context.screen.areas:
    if a.type=='VIEW_3D':
        sp=a.spaces.active
        sp.camera=cam
        sp.shading.type='SOLID'
        sp.shading.color_type='MATERIAL'
        sp.shading.show_specular_highlight=False
        sp.overlay.show_overlays=False
        sp.region_3d.view_perspective='CAMERA'
        sp.region_3d.view_camera_zoom=5
        sp.clip_start=.03
        sp.clip_end=6000
    if a.type=='DOPESHEET_EDITOR':
        a.spaces.active.show_markers=True
        with bpy.context.temp_override(area=a,region=next(r for r in a.regions if r.type=='WINDOW')):
            if bpy.ops.action.view_all.poll():bpy.ops.action.view_all()
bpy.context.view_layer.objects.active=cam

# Verify remapped masks, camera orientation, and both visibility channels.
gates=[o for o in campus if o.get('年代') and '东门 ·' in o.name]
assert len(gates)==10
keyframes=set(year_at.keys()) | {count} | {(a+b)//2 for a,b in stages.values()}
keyframes.update(1+round((room['start']+room['end'])*fps*.5) for room in rooms)
for i in sorted(keyframes):
    sc.frame_set(i)
    f=frames[i-1]
    assert (cam.location-Vector((f['x'],f['y'],f['z']))).length < .0001
    a,p=f['yaw'],f['pitch']
    direction=Vector((math.sin(a)*math.cos(p),math.cos(a)*math.cos(p),math.sin(p)))
    assert (cam.matrix_world.to_3x3() @ Vector((0,0,-1))).dot(direction)>.99999
    assert abs(cam_data.dof.focus_distance-f['focus']) < .001
    assert abs(sc.view_settings.exposure-exposure[i-1]) < .001
    for k,objs in objects.items():
        a,b=stages[k]
        assert all(o.hide_render==o.hide_viewport==(not a<=i<b) for o in objs), (i,k)
    for inst,a,b in studio:
        assert inst.hide_render==inst.hide_viewport==(not a<=i<b), (i,inst.name)
    active=[o['年代'] for o in gates if not o.hide_render]
    assert active==([f['year']] if f['year']<2021 else []),(i,active,f['year'])
print('Verified',len(keyframes),'samples,',len(stages),'sets,',len(bpy.data.scenes),'scenes',flush=True)
sc.frame_set(1)
out.parent.mkdir(parents=True,exist_ok=True)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True,relative_remap=False,copy=True)
print('SAVED',out,out.stat().st_size,flush=True)
