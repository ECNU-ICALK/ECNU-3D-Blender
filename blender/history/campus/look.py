world=S.world=bpy.data.worlds.new('申城 · 晴空');world.use_nodes=True
nodes=world.node_tree.nodes;ln=world.node_tree.links.new
env=nodes.new('ShaderNodeTexEnvironment');env.location=(-620,0)
env.image=load_packed_sky()
mp=nodes.new('ShaderNodeMapping');mp.location=(-865,0);mp.inputs['Rotation'].default_value[2]=.38
tc=nodes.new('ShaderNodeTexCoord');tc.location=(-1095,0);ln(tc.outputs['Generated'],mp.inputs[0]);ln(mp.outputs[0],env.inputs[0])
clip=nodes.new('ShaderNodeVectorMath');clip.operation='MINIMUM';clip.location=(-320,0);clip.inputs[1].default_value=(4.,4.,4.)
ln(env.outputs[0],clip.inputs[0]);ln(clip.outputs[0],nodes['Background'].inputs[0]);nodes['Background'].inputs[1].default_value=.94
sun=bpy.data.lights.new('晨光 · 东南','SUN');sun.energy=4.76;sun.color=(1,.886,.72);sun.angle=.026
so=obj('晨光',sun,views);so.location=(390,-640,590);so.rotation_euler=(-so.location).to_track_quat('-Z','Y').to_euler()
def cam(name,eye,look,lens,shift=0):
 data=bpy.data.cameras.new(name);o=obj(name,data,views);data.lens=lens;data.clip_end=6500;data.clip_start=.3;data.shift_y=shift;o.location=eye;o.rotation_euler=(V(look)-V(eye)).to_track_quat('-Z','Y').to_euler()
 return o
cams=[
cam('01 · 丽娃河上空',(477,-465,395),(50,43,4),46),
cam('02 · 跨河远眺理科大楼',(120,-189,120),(-67,12,12),39),
cam('03 · 全校鸟瞰',(1220,-126,1420),(45,-51,0),52),
cam('04 · 群贤堂与大草坪',(317.5,94.5,3.25),(288,178,7.55),43),
cam('05 · 中山北路校门',(*pos(398.47,90.55,pi/2+.286,8,-38),3.25),(398.47,90.55,7.79),40),
cam('06 · 华夏路与丽虹桥',(219,36,127),(-50,-32,7),37),
cam('07 · 历史建筑群',(389,3,126),(241,141,5),38),
cam('08 · 北向正射俯瞰',(70,-50,1600),(70,-50,0),37)]
cams.extend([cam('09 · 丽虹桥',(68,-74,33),(33,2,1.6),47),
 cam('10 · 大草坪北望',(337,55,52),(267,156,4.5),33),
 cam('11 · 河东与图书馆',(-80,-47,148),(132,118,4),44),
 cam('12 · 理科三馆与双塔',(77,-125,110),(-108,-12,18),36)])
cams[7].data.type='ORTHO';cams[7].data.ortho_scale=1990;cams[7].rotation_euler=(0,0,0)
S.camera=cams[0]
S.use_nodes=True;S.view_layers[0].use_pass_mist=True
world.mist_settings.start=490;world.mist_settings.depth=1650;world.mist_settings.falloff='LINEAR'
nt=S.node_tree;nt.nodes.clear()
a=nt.nodes.new('CompositorNodeRLayers');a.location=(-850,150)
mul=nt.nodes.new('CompositorNodeMath');mul.operation='MULTIPLY';mul.location=(-600,-130);mul.inputs[1].default_value=.345
nt.links.new(a.outputs['Mist'],mul.inputs[0])
mx=nt.nodes.new('CompositorNodeMixRGB');mx.location=(-350,150);nt.links.new(mul.outputs[0],mx.inputs[0]);nt.links.new(a.outputs['Image'],mx.inputs[1]);mx.inputs[2].default_value=(.345,.467,.668,1)
hs=nt.nodes.new('CompositorNodeHueSat');hs.location=(-110,150);hs.inputs['Saturation'].default_value=.992;nt.links.new(mx.outputs[0],hs.inputs[0])
out=nt.nodes.new('CompositorNodeComposite');out.location=(190,150);nt.links.new(hs.outputs[0],out.inputs[0])
S.render.use_persistent_data=True
S.render.use_file_extension=True
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  v=area.spaces.active;v.clip_end=6000;v.clip_start=.5;v.overlay.show_overlays=False;v.shading.color_type='MATERIAL';v.shading.light='STUDIO';v.shading.studio_light='paint.sl';v.shading.show_cavity=True;v.shading.cavity_type='WORLD';v.region_3d.view_distance=900;v.region_3d.view_location=(5,20,0);v.region_3d.view_perspective='CAMERA';v.region_3d.view_camera_zoom=5
S['空间参考']='米 | X 东，Y 北 | WGS84 121.401°E, 31.229°N'
S['建模底图']='© OpenStreetMap contributors, ODbL 1.0 · www.openstreetmap.org/copyright'
S['环境光']='Poly Haven · Kloofendal 38d Partly Cloudy (Pure Sky) · CC0'
S['版本说明']='公开资料重建 · 非测绘成果。部分高度、立面及绿化为推定。'
