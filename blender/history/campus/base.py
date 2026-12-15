import bpy,os,sys,time,math,json,random,collections
from math import pi,sin,cos,atan2,sqrt,hypot,radians,degrees,tau,ceil
from mathutils import Vector as V,Matrix
from random import uniform as U,choice as C,random as R
import numpy as np, shapely as sh, mapbox_earcut as ear
from shapely.geometry import Polygon as P,Point as Pt,LineString as L,box as rect
from shapely.geometry.polygon import orient
from shapely.ops import unary_union as union
from shapely.affinity import rotate,translate
start=time.time()
def log(*a):print(' ▶',int(time.time()-start),*a,flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.name='华东师范大学  |  中北校区'
S.unit_settings.system='METRIC'
S.render.engine='CYCLES'
S.render.image_settings.file_format='PNG'
S.render.image_settings.color_mode='RGB'
S.render.resolution_percentage=100
S.render.filepath='//ECNU_'
S.render.film_transparent=False
S.cycles.max_bounces=5
S.cycles.diffuse_bounces=2
S.cycles.glossy_bounces=2
S.cycles.sample_clamp_indirect=4.
S.cycles.use_denoising=True
S.cycles.samples=32
S.cycles.adaptive_threshold=.035
S.cycles.blur_glossy=1.
S.cycles.use_light_tree=True
S.view_settings.view_transform='AgX'
S.view_settings.look='AgX - Medium High Contrast'
S.view_settings.exposure=0
S.render.resolution_x=3200
S.render.resolution_y=2000
random.seed(3663)
D, CTX, FAR, SEAM = campus_maps
for k in ('water','roads'):CTX[k]+=FAR[k]+SEAM[k]
def geo(f):
 if 'g' not in f:
  f['g']=P(f['pts'],f['holes']).buffer(0) if f['closed'] else (Pt(f['pts'][0]) if len(f['pts'])==1 else L(f['pts']))
 return f['g']
def line(f):return L(f['pts']+(f['pts'][:1] if f['closed'] else []))
def num(x,d=0):
 try:return float(str(x).split(';')[0].strip('m '))
 except:return d
def polys(p):
 if p.is_empty:return
 if p.geom_type=='Polygon':
  if p.area>.0001:yield orient(p,sign=1)
 elif 'Multi' in p.geom_type or 'Collection' in p.geom_type:
  for q in p.geoms:yield from polys(q)
def lines(g):
 if g.geom_type in ('LineString','LinearRing') and g.length>.01:yield g
 elif hasattr(g,'geoms'):
  for s in g.geoms:yield from lines(s)
def oriented_bounds(p):
 # GEOS may test a zero-length edge on imported footprints. Validate
 # the final rectangle before deriving any axes or placing geometry.
 with np.errstate(invalid='ignore',divide='ignore'):
  outline=p.minimum_rotated_rectangle
 if outline.geom_type!='Polygon' or outline.is_empty or not np.isfinite(outline.exterior.coords).all():
  raise ValueError("Invalid footprint in map data")
 return outline
def frame(p):
 outline=oriented_bounds(p)
 pts=list(outline.exterior.coords)
 l,w,r=max((math.dist(a,b),math.dist(b,c),atan2(b[1]-a[1],b[0]-a[0])) for a,b,c in zip(pts,pts[1:],pts[2:]))
 return (*outline.centroid.coords[0],l,w,(r+pi/2)%pi-pi/2)
def pos(x,y,r,u,v):return x+cos(r)*u-sin(r)*v,y+sin(r)*u+cos(r)*v
def along(path,step,offset=0):
 for seg in lines(path):
  n=max(1,round(seg.length/step))
  for i in range(n):
   d=seg.length*(i+.5)/n;a=seg.interpolate(max(d-.1,0));b=seg.interpolate(d+.1);p=seg.interpolate(d)
   r=atan2(b.y-a.y,b.x-a.x)
   yield (*pos(p.x,p.y,r,0,offset),r)
camp=geo(D['boundary'][0])
B0=union([geo(f) for f in D['buildings']])
W0=union([geo(f) for f in D['water']]).buffer(.55,quad_segs=3).buffer(-.55,quad_segs=3).simplify(.09)
sps=union([P(f['pts']).buffer(0) for f in D['sports'] if f['closed']])
cols={}
def col(n,parent=None):
 if n not in cols:
  c=cols[n]=bpy.data.collections.new(n); (parent or S.collection).children.link(c)
 return cols[n]
core=col('01  地标  ·  历史建筑与主轴')
blds=col('02  校园建筑  ·  教学与生活区')
grounds=col('03  地形  ·  广场与路网')
riv=col('04  丽娃河  ·  河岸与桥梁')
fields=col('05  运动场与球场')
forest=col('06  植被  ·  乔灌木')
props=col('07  场地设施与交通')
city=col('08  周边街区  ·  背景')
views=col('09  摄影机与日光')
def obj(n,m,c):
 o=bpy.data.objects.new(n,m);c.objects.link(o);return o
def rgb(s):
 if isinstance(s,str):s=[(int(s[i:i+2],16)/255)**2.2 for i in (0,2,4)]
 return tuple(s[:3])+(1.,)
M={}
def mat(n,c,rough=.78,metal=0,tex=0,bump=0,var=.21):
 a=bpy.data.materials.new(n);M[n]=a;a.use_nodes=True;b=a.node_tree.nodes['Principled BSDF'];a.diffuse_color=rgb(c)
 b.inputs['Base Color'].default_value=rgb(c);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
 if tex:
  new=a.node_tree.nodes.new;link=a.node_tree.links.new
  g=new('ShaderNodeNewGeometry');g.location=(-920,150)
  t=new('ShaderNodeTexNoise');t.location=(-690,150);link(g.outputs['Position'],t.inputs[0]);t.inputs['Scale'].default_value=tex;t.inputs['Detail'].default_value=5;t.inputs['Roughness'].default_value=.68
  ramp=new('ShaderNodeValToRGB');ramp.location=(-440,280);link(t.outputs[0],ramp.inputs[0])
  for e,v in zip(ramp.color_ramp.elements,[-1,1]):
   e.position=.5+v*.225;e.color=tuple(x*(1+v*var) for x in rgb(c)[:3])+(1,)
  link(ramp.outputs[0],b.inputs['Base Color'])
  if bump:
   d=new('ShaderNodeBump');d.location=(-350,-60);link(t.outputs[0],d.inputs['Height']);d.inputs['Strength'].default_value=.5;d.inputs['Distance'].default_value=bump;link(d.outputs[0],b.inputs['Normal'])
 return n
def materials():
 for n,c in {'素白':'e4e1d8','象牙':'d8cdb8','砂岩':'c8b496','浅砂':'d2c5ae','青灰':'a8aeab','浅灰':'c3c7c5','暖灰':'b2a697','浅褐':'ba9180','老砖':'a65d41','赤陶':'b36847','细砖':'93452e','红墙':'97443d','金棕':'976f52','灰砖':'747477','赭瓦':'905342','黑瓦':'464345','灰瓦':'595656','浅瓦':'7a7168','青瓦':'52616a','卷材':'8a8983','混凝土':'a6a39c','石材':'c8c4b9','压顶':'c6c4bd','外环灰':'b1aeaa','浅米':'c6bcaf','褐灰':'a49586','银沙':'bbbbb9'}.items():
  mat(n,c,.77,0,.7,.037 if '瓦' in n or '砖' in n else .01,.34 if '瓦' in n or n=='卷材' else .18)
 for n,c in {'深窗':'1f2c33','玻璃':'3e5360','灰窗':'52636b','浅窗':'708089','暖窗':'887f73','暗窗':'242324','蓝窗':'35586c','天光':'62808f','釉青':'1c444a','碧窗':'406d76','帘':'988e7e'}.items():mat(n,c,.21,.48)
 for n,c in {'深金属':'303534','钢':'757c7c','不锈钢':'c1c6c8','窗框':'cec4ab','铜':'d4a85b','门窗':'553528','深褐':'4b3b31','墨':'191919','铅':'626668','釉白':'e5e0cc','朱红':'cf2415','金':'ffc444','黄线':'e2bd58','白线':'e1dfd2','褐土':'524237','灰蓝':'56667c','花叶':'a94555','黄花':'ffc849','漆红':'822423','漆蓝':'274966','深绿':'143e30'}.items():mat(n,c,.43,.25)
 mat('路面','656669',.86,0,1.4,.022,.21);mat('支路','868481',.82,0,.7,.025,.25)
 mat('步道','aaa296',.84,0,.8,.037,.22);mat('场地','b3ab9f',.83,0,.5,.029,.24);mat('石板','968e85',.8,0,.9,.02,.16)
 mat('林地','4f5c30',.94,0,.34,.26,.59);mat('草地','64743d',.91,0,.27,.12,.47);mat('大草坪','667c38',.92,0,.4,.039,.36);mat('城郊','6d7557',.98,0,.053,.28,.56)
 mat('绿篱','3c531c',.91,0,3.5,.17,.55);mat('杜鹃','81353a',.96,0,2.5,.09,.54)
 mat('水岸','706453',.89,0,1.45,.12,.36);mat('枝干','63503d',.88,0,2.2,.085,.57);mat('悬铃木','8a7b60',.95,0,2.1,.048,.47)
 mat('丽娃河','233d32',.125,.32,1.93,.057,.49);mat('苏州河','34504c',.24,.23,.5,.048,.36)
materials()
class Mesh:
 def __init__(self):
  self.v=[];self.f=[];self.mi=[];self.slots={}
 def faces(self,v,faces,mat):
  k=len(self.v);self.v.extend(v);self.f.extend(tuple(k+i for i in f) for f in faces);self.mi.extend([self.slots.setdefault(mat,len(self.slots))]*len(faces))
 def face(self,v,mat):
  k=len(self.v);self.v.extend(v);self.f.append(tuple(range(k,len(self.v))));self.mi.append(self.slots.setdefault(mat,len(self.slots)))
 def box(self,x,y,z,l,w,h,mat,r=0):
  u,v=cos(r)*l*.5,sin(r)*l*.5;a,b=-sin(r)*w*.5,cos(r)*w*.5
  p=[(x-u-a,y-v-b),(x+u-a,y+v-b),(x+u+a,y+v+b),(x-u+a,y-v+b)]
  self.faces([(i,j,z+off) for off in (-h*.5,h*.5) for i,j in p],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat)
 def tube(self,a,b,rad,mat,n=7,r2=None):
  a=V(a);b=V(b);d=(b-a).normalized()
  if d.length<.001:return
  u=d.orthogonal().normalized();v=d.cross(u);s=[u*cos(i*tau/n)+v*sin(i*tau/n) for i in range(n)]
  q=[tuple(a+k*rad) for k in s]+[tuple(b+k*(r2 if r2!=None else rad)) for k in s]
  self.faces(q,[(i,(i+1)%n,(i+1)%n+n,n+i) for i in range(n)]+[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))],mat)
 def slab(self,poly,z,mat,base=None,side=None):
  for p in polys(poly):
   rings=[list(r.coords)[:-1] for r in [p.exterior,*p.interiors]];xy=[a for r in rings for a in r]
   if len(xy)<3:continue
   faces=ear.triangulate_float64(np.array(xy),np.cumsum([len(r) for r in rings],dtype=np.uint32)).reshape(-1,3).tolist()
   self.faces([(x,y,z)for x,y in xy],faces,mat)
   if base!=None:
    self.faces([(x,y,base) for x,y in xy],[f[::-1]for f in faces],side or mat)
    for ring in rings:
     n=len(ring);self.faces([(x,y,zz) for zz in (base,z)for x,y in ring],[(i,(i+1)%n,(i+1)%n+n,i+n)for i in range(n)],side or mat)
 def path(self,p,z,w,h,mat):
  for ls in lines(p):
   coords=list(ls.coords)
   for (x,y),(a,b) in zip(coords,coords[1:]):self.box((x+a)/2,(y+b)/2,z,hypot(x-a,y-b)+w*.12,w,h,mat,atan2(b-y,a-x))
 def bake(self,n,c=None,origin=None):
  if not self.v:return
  mesh=bpy.data.meshes.new(n)
  mesh.from_pydata(self.v,[],self.f)
  for k in self.slots:mesh.materials.append(M[k])
  mesh.polygons.foreach_set('material_index',np.asarray(self.mi,dtype=np.int32))
  mesh.update()
  if not c:return mesh
  o=obj(n,mesh,c)
  if origin:
   o.location=origin;mesh.transform(Matrix.Translation(-V(origin)))
  return o
def preset(n,c,fn):
 m=Mesh();fn(m);return m.bake(n)
def put(data,c,x,y,z=0,r=0,s=1):
 o=obj(data.name,data,c);o.location=(x,y,z);o.rotation_euler.z=r;o.scale=(s,s,s) if isinstance(s,(int,float)) else s;return o
def rel(m,x,y,r):
 def B(u,v,z,l,w,h,mat,a=0):m.box(*pos(x,y,r,u,v),z,l,w,h,mat,r+a)
 return B
def localpoly(x,y,r,l,w):
 return P([pos(x,y,r,i*l/2,j*w/2)for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]])
log('core')
