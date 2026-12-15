import importlib
def module_asset(path,fn,n,target,x=0,y=0,z=0,r=0):
 old=set(bpy.data.objects);cl=set(bpy.data.collections)
 md=importlib.import_module(path)
 options = {}
 if path in ('geo.bridges','geo.sports'): options['data'] = D
 if path in ('refs.qun','refs.si','refs.office'): options['font_path'] = campus_font
 getattr(md,fn)(**options)
 new_objs=set(bpy.data.objects)-old
 par=None
 if n:
  sub=col(n,target)
  par=obj(n,None,sub);par.empty_display_type='PLAIN_AXES';par.empty_display_size=2
  par.location=(x,y,z);par.rotation_euler.z=r
 else:sub=target
 for o in new_objs:
  for oldcol in list(o.users_collection):oldcol.objects.unlink(o)
  sub.objects.link(o)
  if par and not o.parent:o.parent=par
 for c in set(bpy.data.collections)-cl:
  if c!=sub and not len(c.objects):bpy.data.collections.remove(c)
 log(path,len(new_objs))
 return par
module_asset('geo.sports','build_sports',None,fields)
module_asset('geo.bridges','build_bridges',None,riv)
module_asset('map.gate','build_gate','中山北路正门 · 2021',core,398.47,90.55,.065,pi/2+.286)
module_asset('refs.qun','build_qun','群贤堂 · 文史楼',core,288.23,177.96,.041,.347)
module_asset('refs.si','build_si','思群堂 · 大礼堂',core,229.06,120.69,.035,pi/2+.328)
for x,y,name in [(-224.,21.1,'理科大楼 · 南塔'),(-186.1,79.8,'理科大楼 · 北塔')]:
 module_asset('map.tower','build_tower',name,core,x,y,.01,.26)

module_asset('refs.office','build_office','办公楼 · 中楼',core,115.22,55.11,.043,.2943)
module_asset('map.statue','build_statue','三馆 · 纪念雕像',core,-109.948,-50.736,.04,pi/2+.261)
module_asset('refs.sg','build_sanguan','理科三馆 · 地理馆',core,-169.,-65.3,.035,pi/2+.26)
qsub=cols['群贤堂 · 文史楼']
for o in list(cols['中山北路正门 · 2021'].objects):
 if '五星红旗' in o.name or '旗杆' in o.name:
  c=o.copy();qsub.objects.link(c);c.parent=bpy.data.objects['群贤堂 · 文史楼'];c.name='群贤堂 · '+o.name.split('| ')[-1]
  c.location=(0,-5.45,2.26);c.rotation_euler.z=-.45
m=Mesh();m.tube((0,-5.45,12.55),(0,-5.45,15.38),.062,'不锈钢',16)
m.bake('群贤堂 · 旗杆底座',qsub).parent=bpy.data.objects['群贤堂 · 文史楼']
