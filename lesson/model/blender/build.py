"""Run in Blender 4.5 after opening ECNU-Zhongbei.blend. Separate output only."""
from pathlib import Path
import json, math, sys
import numpy as np
import bpy
from mathutils import Vector

out=Path(__file__).parent.resolve()
root=out.parent
sys.path.insert(0,str(root))
sys.path.insert(0,str(root/'gates'))
from dating import when,tag,extra,Y
from import_gates import import_gate
dates=json.loads((root/'ages/dates.json').read_text())
new=json.loads((root/'ages/new.json').read_text())
removed=set(new['remove'])
scene=bpy.context.scene
assert Path(bpy.data.filepath).name=='ECNU-Zhongbei.blend'
scene.frame_set(81)
bpy.context.view_layer.update()
scene.name='00 · 丽娃河畔 | 1930–2026'
for x in list(bpy.data.scenes):
 if x!=scene and x.name.startswith('01 · 中北校区'):bpy.data.scenes.remove(x)
for d in [scene,scene.world,scene.world.node_tree,scene.node_tree,*bpy.data.lights,*bpy.data.cameras]:
 if d and d.animation_data:d.animation_data_clear()
for o in list(scene.objects):
 if o.animation_data:o.animation_data_clear()
scene.timeline_markers.clear()
scene.frame_start=1
scene.frame_end=len(Y)
scene.frame_step=1
scene.render.fps=1
scene.render.fps_base=1
scene.render.filepath='//渲染/时空-'
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGB'
scene.render.use_file_extension=True
scene.render.use_motion_blur=False
scene.cycles.samples=12
scene.cycles.use_denoising=True
scene.cycles.use_adaptive_sampling=True
scene.cycles.device='CPU'
scene.use_preview_range=False
scene.use_nodes=False
scene.render.use_compositing=False
scene.render.use_sequencer=False
scene.render.use_stamp=False
scene.render.film_transparent=False
scene['年份与帧号']='   '.join(f'{i+1} · {y}' for i,y in enumerate(Y))
marks=['大夏','思群堂','建校','三馆','物理楼','校名变更','国庆','拱门','双塔','华夏路','东门修缮','教育发展大楼']
for i,y in enumerate(Y):scene.timeline_markers.new(str(y),frame=i+1)
masks={}
assigned=[]
def attach(o,mask):
 mask=tuple(bool(b) for b in mask)
 assert len(mask)==len(Y)
 assigned.append((o,mask))
 if all(mask):return
 if not any(mask):
  o.hide_viewport=True;o.hide_render=True;return
 if mask in masks:
  o.animation_data_create().action=masks[mask]
  o.animation_data.action_slot=masks[mask].slots[0]
  return
 for i,on in enumerate(mask):
  if i>0 and on==mask[i-1]:continue
  for prop in ('hide_render','hide_viewport'):
   setattr(o,prop,not on)
   o.keyframe_insert(data_path=prop,frame=i+1,group='年代')
 a=o.animation_data.action
 a.name='显隐 · '+' '.join(str(y)for y,b in zip(Y,mask)if b)
 for f in a.fcurves:
  for k in f.keyframe_points:k.interpolation='CONSTANT'
 masks[mask]=a

def collection(name,color='COLOR_03',parent=None):
 c=bpy.data.collections.new(name)
 (parent or scene.collection).children.link(c)
 c.color_tag=color
 return c
roots={c.name[:2]:c for c in scene.collection.children}
members={o:k for k,c in roots.items()for o in c.all_objects}
C=collection('21  百年时空 · 分期模型','COLOR_02')
G=collection('校门 · 历代东门','COLOR_01',C)
R=collection('地貌 · 旧路与花坛','COLOR_03',C)
T=collection('种植 · 年代样本','COLOR_04',C)
N=collection('北区 · 教育发展大楼','COLOR_05',C)
A=collection('22  百年时空 · 固定机位','COLOR_06')
trees=[]
for o in list(scene.objects):
 k=members[o]
 if o.type=='CAMERA' or k in ('00','09','10','12','13','16','20'):continue
 if o.get('种植数量'):
  trees.append(o)
  continue
 if o.hide_render or o.hide_viewport:continue
 if k=='18':key='y2021'
 elif k=='19':key=extra(o.name.split()[-1])
 elif k=='06':key='y1984'
 else:key=tag(o.name,o.users_collection[0].name)
 if key in dates:
  info=dates[key]
  o['档案编号']=key
  o['归期']=str(info[0])+' · '+str(info[1])
 if key in removed:o['北区更新']=True
 # Use a muted, unpaved version of the same river-cut base in early years.
 if o.name.startswith(('普陀校区 · 场地基底','城市基底与驳岸')):
  first=1984 if k=='03' else 1995
  ground=o.copy();ground.data=o.data.copy();ground.name='早期地面 · '+o.name
  R.objects.link(ground)
  turf=bpy.data.materials['草地'].copy()
  turf.name='早期地面 · 校园' if k=='03' else '早期地面 · 城郊'
  turf.diffuse_color=(.214,.240,.097,1.) if k=='03'else(.278,.268,.141,1.)
  for node in turf.node_tree.nodes:
   if node.type=='VALTORGB':
    for e in node.color_ramp.elements:
     e.color=tuple([u*.51+v*.49 for u,v in zip(e.color[:3],turf.diffuse_color[:3])]+[1.])
  ground.data.materials[0]=turf
  attach(ground,[y<first for y in Y])
  key='y'+str(first)
 mask=[when(key,y,dates) and not (key in removed and y==2026)for y in Y]
 attach(o,mask)
print('Dated',len(assigned),'trees',len(trees),flush=True)

def factor(x,y,kind,yr):
 if yr==2026 and y>385 and x<30:
  ring=new['clear'];a,b=ring[-1];inside=False
  for c,d in ring:
   if (b>y)!=(d>y) and x<(c-a)*(y-b)/(d-b)+a:inside=not inside
   a,b=c,d
  if inside:return 0
 if yr>=2021:return 1
 u=-.2821*(x-398.47)+.9594*(y-90.55);v=-.9594*(x-398.47)-.2821*(y-90.55)
 if abs(u)<38 and -17<v<7 or yr<1951 and 7<=v<51 and -32<u<2:return 0
 if yr>=1995:return .96 if yr>=2015 else .9 if yr>=2005 else .78
 if kind in (2,3):return 0
 score=((.5+.5*math.sin(x*28.235+y*116.322))*182.43)%1
 if yr<1984 and (-155<x<0 and abs(y-.268*x+21.28)<21 or 270<x<353 and abs(y-113)<45):return 0
 if yr<1967 and x<10 and score>.28:return 0
 if 0<x<400 and abs(y-.2915*x+25.7)<13:
  if yr<1951 and score>.38 or abs(y-.2915*x+25.7)<4.1:return 0
  return .305 if yr<1960 else .409 if yr<1970 else .56 if yr<1980 else .69
 age=(yr-1930)/65
 return .53+age*.34 if score<.38+.55*age else 0

def matrix(data,prop):
 a=np.empty(len(data)*3,dtype='f4')
 data.foreach_get(prop,a)
 return a.reshape(-1,3)
groups={y:collection(str(y)+' · 种植','COLOR_04',T) for y in Y if y!=2021}
counts={y:0 for y in Y}
for o in trees:
 p=matrix(o.data.vertices,'co')
 angle=matrix(o.data.attributes['Angle'].data,'vector')
 size=matrix(o.data.attributes['Size'].data,'vector')
 kind=3 if members[o]=='08'else 2 if o.name.startswith('地被')else 0
 attach(o,[y==2021 for y in Y])
 counts[2021]+=len(p)
 for y,grp in groups.items():
  if kind>=2 and y<1995:continue
  h=np.array([factor(float(x),float(v),kind,y)for x,v,z in p],dtype='f4')
  q=h>0;n=int(q.sum())
  if not n:continue
  counts[y]+=n
  obj=o.copy();obj.animation_data_clear()
  name=f'{y} · '+o.name.rsplit(' · ',1)[0]+f' · {n} 株'
  mesh=bpy.data.meshes.new(name);obj.data=mesh;obj.name=name
  mesh.vertices.add(n);mesh.vertices.foreach_set('co',p[q].ravel())
  for label,vals in [('Angle',angle[q]),('Size',size[q]*h[q,None])]:
   m=mesh.attributes.new(label,'FLOAT_VECTOR','POINT')
   m.data.foreach_set('vector',vals.ravel())
  mesh.update()
  obj['种植数量']=n
  grp.objects.link(obj)
  attach(obj,[yr==y for yr in Y])
print('Trees',counts,flush=True)
for y in Y:
 gate=import_gate(y,G,root/'gates')
 if gate:attach(gate,[yr==y for yr in Y])

def colored(name,grp,p,rgb,mask):
 p=np.ascontiguousarray(p,dtype='f4').reshape(-1,3)
 rgb=rgb.reshape(-1,3)
 assert len(p)%3==0 and len(rgb) in [len(p),len(p)//3] and np.all(np.isfinite(p))
 mesh=bpy.data.meshes.new(name)
 obj=bpy.data.objects.new(name,mesh)
 grp.objects.link(obj)
 n=len(p);mesh.vertices.add(n);mesh.vertices.foreach_set('co',p.ravel())
 mesh.loops.add(n);mesh.loops.foreach_set('vertex_index',np.arange(n,dtype='i4'))
 mesh.polygons.add(n//3);mesh.polygons.foreach_set('loop_start',np.arange(0,n,3,dtype='i4'))
 mesh.update(calc_edges=True)
 attr=mesh.color_attributes.new(name='GateColor',type='FLOAT_COLOR',domain='CORNER')
 c=np.ones((n,4),dtype='f4')
 c[:,:3]=rgb if len(rgb)==len(p)else np.repeat(rgb,3,axis=0)
 attr.data.foreach_set('color',c.ravel())
 mat=bpy.data.materials['中山北路门楼 · 历史立面'].copy()
 mat.name=name
 mat.diffuse_color=tuple(c.mean(axis=0))
 mesh.materials.append(mat)
 attach(obj,mask)
 return obj
def sprigs(start,end,pos,roles,group):
 # Break the flat edges of clipped hedges with small, independently oriented leaves.
 tr=pos.reshape(-1,3,3)[roles==11].astype(np.float64)
 if not len(tr):return
 rng=np.random.default_rng(start*23+end)
 t=np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0])
 area=np.linalg.norm(t,axis=1)*.5
 ok=(area>.0001)&(t[:,2]>-.000001)
 tr=tr[ok];area=area[ok]
 if not len(area):return
 n=int(area.sum()*108)
 a,b,c=tr[rng.choice(len(tr),size=n,p=area/area.sum())].transpose(1,0,2)
 r=rng.uniform(0,1,(n,1))**.5;s=rng.uniform(0,1,(n,1))
 centers=a*(1-r)+r*((1-s)*b+s*c)
 theta=rng.uniform(0,6.28318,n)
 along=rng.uniform(.019,.054,(n,1))*np.column_stack([np.cos(theta),np.sin(theta),rng.uniform(.16,1.05,n)])
 across=rng.uniform(.013,.024,(n,1))*np.column_stack([-np.sin(theta),np.cos(theta),rng.uniform(-.7,.7,n)])
 centers[:,2]+=.007
 uv=np.stack([centers-along,centers-across,centers+along,centers-along,centers+along,centers+across],1)
 pal=np.array([[.069,.138,.035],[.106,.171,.041],[.135,.222,.048],[.053,.114,.028],[.079,.164,.033]],dtype='f4')
 rgb=pal[rng.integers(0,len(pal),n)].repeat(2,axis=0)
 colored(f'{start}–{end} · 修剪绿篱叶片',group,uv,rgb,[start<=y<=end for y in Y])

with (root/'oldmesh.bin').open('rb')as f:
 for start,end,n in json.loads((root/'oldmesh.json').read_text()):
  p=np.fromfile(f,dtype='<f4',count=n*9)
  rgba=np.fromfile(f,dtype='u1',count=n*4).reshape(-1,4)
  rgb=(rgba[:,:3]/255.)**2.2
  sprigs(start,end,p,rgba[:,3],R)
  name={1950:'大草坪中央方台',1966:'三馆前对称花坛',2004:'运动场与跑道'}.get(end,'校园道路与花圃')
  colored(f'{start}–{end} · {name}',R,p,rgb,[start<=y<=end for y in Y])
 assert not f.read(1)
xyz,rgb=np.fromfile(root/'newbuilding.bin',dtype='<f4').reshape(2,52968,3)
colored('教育发展大楼 · 2026',N,xyz,rgb,[y==2026 for y in Y])
print('Buildings and grounds imported',flush=True)

# Preserve exact interpolated vertex colour for Cycles while making the same colours
# available in a fast Solid viewport using a small, shared palette.
palette={}
def swatches(ob):
 m=ob.data
 n=len(m.polygons)
 if not n:return
 m.polygons.foreach_set('use_smooth',np.zeros(n,dtype=np.bool_))
 colors=np.empty(len(m.loops)*4,dtype='f4')
 m.color_attributes['GateColor'].data.foreach_get('color',colors)
 rgb=colors.reshape(-1,3,4)[:,:,:3].mean(axis=1)
 q=np.rint(np.sqrt(np.clip(rgb,0.,1.))*30).astype(np.int32)
 ids=q[:,0]*1024+q[:,1]*32+q[:,2]
 vals,ind=np.unique(ids,return_inverse=True)
 m.materials.clear()
 for k in vals:
  if k not in palette:
   p=np.array([k//1024,(k//32)%32,k%32],dtype='f4')
   mat=bpy.data.materials['中山北路门楼 · 历史立面'].copy()
   mat.name=f'分期模型 · 色号 {k:05d}'
   mat.diffuse_color=tuple((p/30.)**2)+(1.,)
   palette[k]=mat
  m.materials.append(palette[k])
 m.polygons.foreach_set('material_index',ind.astype(np.int32).ravel())
 m.update()
for group in [G,N,R]:
 for ob in group.objects:
  if ob.data.color_attributes.get('GateColor'): swatches(ob)
print('Solid previews',len(palette),'shared materials',flush=True)

def view(name,p,q,lens=32):
 cam=bpy.data.cameras.new(name)
 o=bpy.data.objects.new(name,cam)
 A.objects.link(o)
 cam.clip_start=.08;cam.clip_end=5000
 cam.lens=lens
 o.location=p
 o.rotation_euler=(Vector(q)-Vector(p)).to_track_quat('-Z','Y').to_euler()
 return o
scene.camera=view('时空 01 · 校园中轴鸟瞰',(624,-145,297),(124,45,7),33)
view('时空 02 · 大夏校门',(431.5,76.5,1.72),(408.91,72.77,2.15),43)
view('时空 03 · 中山北路东门',(430,91.4,1.72),(402,89,6.75),27)
view('时空 04 · 大草坪',(302,132,1.7),(289,175,6.2),29)
view('时空 05 · 三馆前',(-83,-43,1.72),(-167,-65,8),33)
view('时空 06 · 丽娃河畔',(87,-17,35),(-100,14,9),32)
view('时空 07 · 双塔与河西',(-47,-15,50),(-194,57,35),30)
view('时空 08 · 教育发展大楼',(49,333,72),(-25,450,17),32)
view('时空 09 · 旧门近观',(418,94,1.68),(403,92,3.09),34)
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  sp=area.spaces.active;sp.overlay.show_overlays=False
  sp.camera=scene.camera;sp.region_3d.view_perspective='CAMERA'
  sp.region_3d.view_camera_zoom=2
  sp.shading.type='SOLID';sp.shading.color_type='MATERIAL'
  sp.shading.show_cavity=True;sp.shading.cavity_type='SCREEN'
  sp.shading.show_specular_highlight=False
  sp.clip_end=6000
 if area.type=='DOPESHEET_EDITOR':
  area.spaces.active.show_markers=True
  region=next(r for r in area.regions if r.type=='WINDOW')
  with bpy.context.temp_override(area=area,region=region):
   try:bpy.ops.action.view_all()
   except RuntimeError as e:print(e)
for t in list(bpy.data.texts):
 t.use_module=False
 if t.name.startswith(("00 ·","01 ·")):bpy.data.texts.remove(t)
t=bpy.data.texts.new('00 · 百年时空 | 从这里开始')
t.write((out/'使用说明.md').read_text())
t=bpy.data.texts.new('01 · 年代与依据')
t.write('年份是分期参照或推定值，不一定是建成年份。例如 1987 年有文科楼影像记载，1952 年办公中楼有年代争议。校史馆的用途不随建筑轮廓回溯。\n'+json.dumps(dates,indent=2,ensure_ascii=False))
t=bpy.data.texts.new('02 · 校园人物与事件')
ref=json.loads((root.parent/'assets/references.json').read_text())
for e in ref['events']:
 t.write(f"{e['year']}  {e['title']}   ·   {e['who']}\n{e['where']}    参考帧 {Y.index(e['era'])+1}（{e['era']} 年模型）\n{e['text']}\n{e['url']}\n\n")
t=bpy.data.texts.new('03 · 东门图志与档案')
for e in json.loads((root/'gates/sources.json').read_text()):
 t.write(f"{e['year']}  {e['title']}\n{e['note']}\n{e['url']}\n\n")
t=bpy.data.texts.new('04 · 时光相册与校史出处')
for e in ref['photos']+ref['records']:
 t.write(str(e['year'])+'  '+e['title']+'\n'+(e.get('note') or '相册索引，摄年请参见图注')+'\n'+e['url']+'\n\n')
bpy.context.view_layer.objects.active=scene.camera
for i,y in enumerate(Y):
 scene.frame_set(i+1)
 bad=[o.name for o,m in assigned if o.hide_render==m[i]or o.hide_viewport==m[i]]
 if bad:
  for o,m in [(o,m)for o,m in assigned if o.name in bad[:2]]:
   print(o.name,m,o.hide_viewport,o.hide_render,o.visible_get(),o.animation_data.action_slot,o.animation_data.action.fcurves[0].evaluate(i+1))
  raise RuntimeError([y,len(bad),bad[:6]])
 print('PASS',i+1,y,sum(m[i]for o,m in assigned),'active',flush=True)
scene.frame_set(5)
bpy.context.preferences.filepaths.save_version=0
dst=out/'ECNU-Time.blend'
assert dst!=Path(bpy.data.filepath)
if dst.exists(): raise FileExistsError('请先另存已有的 '+str(dst))
bpy.ops.wm.save_as_mainfile(filepath=str(dst),compress=True,relative_remap=False,copy=True)
print('SAVED',dst,dst.stat().st_size)
