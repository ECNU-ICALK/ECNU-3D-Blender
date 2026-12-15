# Point instances and a lightweight editing representation of each species.
def proxy(data):
 m=Mesh()
 if '地被' in data.name:
  ma=next(k for k in M if k in data.materials and k.endswith('3'))
  sphere(m,0,0,.46,.55,.55,.47,ma,6)
 elif '水杉' in data.name:
  ma=next(k for k in M if k in data.materials and k.endswith('3'));m.tube((0,0,0),(0,0,2.96),.177,'枝干',5)
  m.tube((0,0,1.78),(0,0,10),1.94,ma,7,.035)
 else:
  keys=[k for k in M if k in data.materials and ' · ' in k]
  ma=next(k for k in keys if k.endswith('3'))
  m.tube((0,0,.03),(0,0,4.8),.246,'枝干',6,.155)
  sphere(m,0,0,6.27,3.87,3.81,3.38,ma,8)
  for j in range(4):
   a=1.57*j+1
   sphere(m,2.404*cos(a),2.36*sin(a),5.45+sin(7*a)*.59,2.12,2.28,1.99,ma,5)
 return m.bake('预览 · '+data.name)
def group_tree(target,src,lite,entries):
 data=src.data
 me=bpy.data.meshes.new(data.name+' · 种植点')
 me.from_pydata([list(o.location)for o in entries],[],[])
 me.update()
 for n,ar in [('Angle',[(0,0,o.rotation_euler.z) for o in entries]),('Size',[tuple(o.scale)for o in entries])]:
  attr=me.attributes.new(n,'FLOAT_VECTOR','POINT');attr.data.foreach_set('vector',np.array(ar,dtype=np.float32).ravel())
 pts=obj(data.name+' · '+str(len(entries))+' 株',me,target)
 gr=bpy.data.node_groups.new(data.name+' · 视窗简化','GeometryNodeTree')
 gr.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry');gr.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
 def N(kind,x,y):
  n=gr.nodes.new(kind);n.location=x,y;return n
 link=gr.links.new
 a=N('NodeGroupInput',-180,460);b=N('NodeGroupOutput',430,430)
 detail=N('GeometryNodeObjectInfo',-740,100);detail.inputs['Object'].default_value=src
 prev=N('GeometryNodeObjectInfo',-740,-160);prev.inputs['Object'].default_value=lite
 view=N('GeometryNodeIsViewport',-750,266)
 sw=N('GeometryNodeSwitch',-455,159);sw.input_type='GEOMETRY'
 link(view.outputs[0],sw.inputs['Switch']);link(prev.outputs['Geometry'],sw.inputs['True']);link(detail.outputs['Geometry'],sw.inputs['False'])
 gen=N('GeometryNodeInstanceOnPoints',110,405)
 link(a.outputs[0],gen.inputs['Points']);link(sw.outputs[0],gen.inputs['Instance']);link(gen.outputs['Instances'],b.inputs[0])
 for j,k in enumerate(['Rotation','Scale']):
  att=N('GeometryNodeInputNamedAttribute',-180,-j*163+125);att.data_type='FLOAT_VECTOR';att.inputs['Name'].default_value=['Angle','Size'][j]
  link(att.outputs['Attribute'],gen.inputs[k])
 mod=pts.modifiers.new('树木 · 种植点与实例','NODES');mod.node_group=gr
 pts['种植数量']=len(entries)
def compressplants():
 groups=collections.defaultdict(list);templates={}
 assets=col('10  植物原型  ·  实例源')
 assets.hide_render=True;assets.hide_viewport=True
 for tg in [canopy,riverwood,under,outside]:
  for o in tg.objects:groups[(tg,o.data)].append(o)
 for tg,data in groups:
  if data not in templates:templates[data]=(obj('渲染 · '+data.name,data,assets),obj('预览 · '+data.name,proxy(data),assets))
  src,lite=templates[data];group_tree(tg,src,lite,groups[(tg,data)])
 deletes=[o for a in groups.values()for o in a]
 bpy.data.batch_remove(ids=deletes)
 log('tree batches',len(groups),len(deletes))
compressplants()
