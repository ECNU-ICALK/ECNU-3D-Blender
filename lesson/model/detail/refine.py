"""Blender 4.5 LTS. Apply to an original ECNU-Lesson.blend and save a new file."""
import bpy,json,sys,os,gzip
from pathlib import Path
import numpy as np
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
from add_actors import add_actors
from arch_blender import add_arch
from trees_blender import add_trees
import sedan
base=here.parents[1]
model=base/'build/blend'
def linear(hexcode):
 return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4)for x in [int(hexcode[i:i+2],16)/255 for i in [0,2,4]])+(1.,)
def paint(name,rgba,rough,metal):
 m=bpy.data.materials.new(name)
 m.use_nodes=True;m.diffuse_color=rgba
 bs=m.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=rgba
 bs.inputs['Roughness'].default_value=rough
 bs.inputs['Metallic'].default_value=metal
 return m
def cars():
 D=bpy.data
 mats=[]
 for j,(name,rgb,k)in enumerate(sedan.materials):
  m=paint('停车区 · '+name,linear(rgb),.185 if k==3 else .28 if k==9 else .44 if j!=3 else .86,.53 if k==9 else .13)
  mats.append(m)
 cars={}
 for name,rgb in sedan.palette.items():
  mesh=D.meshes.new('共享轿车 · '+name)
  mesh.from_pydata(sedan.verts,[],[p[1:]for p in sedan.faces]);mesh.update()
  tint=paint('金属漆 · '+name,linear(rgb),.245,.29)
  coat=tint.node_tree.nodes.get('Principled BSDF').inputs
  coat['Coat Weight'].default_value=.33;coat['Coat Roughness'].default_value=.235
  for m in [tint,*mats[1:]]:mesh.materials.append(m)
  for poly,p in zip(mesh.polygons,sedan.faces):
   poly.material_index=p[0]
   poly.use_smooth=p[0] in (3,4)
  assert not mesh.validate()
  cars[name]=mesh
 rows=json.loads((base/'src/parking.json').read_bytes())['rows']
 for x,y,z,rot,tone,suffix in rows:
  o=D.objects['小汽车 · '+suffix]
  assert abs(o.location.x-x)<.001 and abs(o.location.y-y)<.001
  o.data=cars[tone]
 print('Parked car bodies',len(rows),len(cars))
def surface_grain(m,scale,bump,dist,lo,hi):
 tree=m.node_tree;bs=tree.nodes.get('Principled BSDF')
 field=tree.nodes.new('ShaderNodeNewGeometry')
 field.location=(bs.location.x-970,bs.location.y-650)
 tex=tree.nodes.new('ShaderNodeTexNoise');tex.location=(bs.location.x-746,bs.location.y-650)
 tex.inputs['Scale'].default_value=scale
 tex.inputs['Detail'].default_value=3.0
 tex.inputs['Roughness'].default_value=.69
 tree.links.new(field.outputs['Position'],tex.inputs['Vector'])
 norm=tree.nodes.new('ShaderNodeBump');norm.location=(bs.location.x-256,bs.location.y-669)
 norm.inputs['Strength'].default_value=bump;norm.inputs['Distance'].default_value=dist
 if bs.inputs['Normal'].is_linked:tree.links.new(bs.inputs['Normal'].links[0].from_socket,norm.inputs['Normal'])
 tree.links.new(tex.outputs[0],norm.inputs['Height'])
 tree.links.new(norm.outputs[0],bs.inputs['Normal'])
 ramp=tree.nodes.new('ShaderNodeValToRGB');ramp.location=(bs.location.x-530,bs.location.y-410)
 for a,k,v in zip(ramp.color_ramp.elements,[.335,.68],[lo,hi]):
  a.position=k;a.color=(v,v,v,1)
 tree.links.new(tex.outputs[0],ramp.inputs[0])
 mix=tree.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1.
 mix.location=(bs.location.x-210,bs.location.y-302)
 diffuse=bs.inputs['Base Color']
 if diffuse.is_linked:tree.links.new(diffuse.links[0].from_socket,mix.inputs[1])
 else:mix.inputs[1].default_value=diffuse.default_value[:]
 tree.links.new(ramp.outputs[0],mix.inputs[2]);tree.links.new(mix.outputs[0],diffuse)
def roads():
 D=bpy.data
 lane=D.objects['中山北路 · 校门外地面车道']
 for names,params in [(('路面','校门 | 沥青与嵌缝'),(87.,.18,.0021,.76,1.13)),(('黄线','白线','校门 | 路面标线'),(42.,.115,.0011,.62,1.0)),(('步道','逐楼细部 · 面材','逐楼细部 · 压顶与石材'),(24.,.11,.0014,.884,1.034))]:
  for name in names:surface_grain(D.materials[name],*params)
 lane.data.materials[0]=lane.data.materials[0].copy()
 lane.data.materials[0].name='中山北路 · 骨料与路漆'
 surface_grain(lane.data.materials[0],49.,.215,.0028,.734,1.17)
 o=D.objects['华夏路 · 校内道路、人行道与路缘']
 assert o.data.shape_keys is None
 o.shape_key_add(name='初始路缘',from_mix=False)
 trim=o.shape_key_add(name='地面车道净空 · 2021 年起',from_mix=False)
 # Short segments rest under the paved road. Clip longer ones at its outer edge.
 # Associate both rows of vertices with the corresponding top face.
 ends={}
 for poly in o.data.polygons:
  vs=[o.data.vertices[i].co for i in poly.vertices]
  if not all(432<x<456 and 93<y<108 and abs(z-.158)<.0002 for x,y,z in vs):continue
  short=max(v.x for v in vs)<439
  for x,y,z in vs:
   if x<439: ends[x,y]=short
 assert len(ends)==12 and sum(ends.values())==8
 count=0
 for p in trim.data:
  x,y,z=p.co[:]
  if (x,y) not in ends or min(abs(z-.158),abs(z-.028))>.0002:continue
  if ends[x,y]:
   p.co.z-=.142
  else:
   k=.24541 if y>98 else .28113
   d=(436.847-k*(y-98.29)+5.645-x)/(1+k*.26698)
   p.co.x+=d;p.co.y+=.26698*d
  count+=1
 assert count==24,count
 periods=json.loads((model/'lesson.json').read_bytes())['periods']
 for sec,year in periods:
  trim.value=1. if year>=2021 else 0.
  trim.keyframe_insert(data_path='value',frame=1+round(sec*24))
 anim=o.data.shape_keys.animation_data
 curves=[fc for layer in anim.action.layers for strip in layer.strips for bag in strip.channelbags
         if bag.slot_handle==anim.action_slot.handle for fc in bag.fcurves]
 assert len(curves)==1 and curves[0].data_path.endswith('.value')
 for k in curves[0].keyframe_points:k.interpolation='CONSTANT'
 curves[0].update()
 for ix,(sec,yr)in enumerate(periods):
  end=1+round(periods[ix+1][0]*24) if ix+1<len(periods)else 11329
  assert all(curves[0].evaluate(i)==float(yr>=2021) for i in range(1+round(sec*24),end))
 # Side strips and inlet bars generated by the same metre-space procedure as WebGL.
 material=paint('华夏路 · 细草与铸铁',(.08,.09,.06,1),.86,0.)
 nodes=material.node_tree.nodes
 v=nodes.new('ShaderNodeVertexColor');v.layer_name='Color';v.location=(-385,240)
 material.node_tree.links.new(v.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
 for name,verts,colors,indices in json.loads(gzip.decompress((model/'ground.json.gz').read_bytes())):
  mesh=D.meshes.new(name+' · 细部')
  v=np.array(verts,'f').reshape(-1,3)
  mesh.from_pydata(v.tolist(),[],np.asarray(indices).reshape(-1,3).tolist());mesh.update()
  rgba=np.ones((len(v),4),'f');rgba[:,:3]=np.array(colors).reshape(-1,3)
  attr=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
  attr.data.foreach_set('color',rgba.ravel())
  mesh.materials.append(material)
  if name not in D.objects:
   assert '篦子' in name
   cp=lane.copy();cp.name=name;cp.data=mesh
   for c in lane.users_collection:c.objects.link(cp)
  else:D.objects[name].data=mesh
 print('Kerb adjustment',count)
def main():
 s=bpy.context.scene
 target=Path(os.environ['DETAIL_OUTPUT']).absolute()
 assert str(target)!=bpy.data.filepath and target.suffix=='.blend'
 assert len(bpy.data.scenes)==6 and s.frame_end==11328
 print('Architecture',add_arch(),flush=True)
 add_trees();cars();roads()
 people=add_actors(here/'actors.bin.gz')
 assert people.frame_end==4 and bpy.context.scene==s
 txt=bpy.data.texts.new('00 · 精修说明')
 txt.write('主场景仍为 472 秒校史分期导览。可从场景列表选择 07 人物研究，再切换到 1 至 4 帧查看迎新和共青场的可编辑姿势。人物为虚构群像。网页校友短片中有口型与连续动作。道路篦子、停放车辆和细部型材按原有尺寸推算，未经现场测绘。')
 s.frame_set(s.frame_current)
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True,relative_remap=False)
 print('Detail saved',target,flush=True)
if __name__=='__main__':main()
