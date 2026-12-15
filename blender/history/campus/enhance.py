# Fine ripples of the river, with shorter crests in the crosswind direction.
wnt=M['丽娃河'].node_tree; bs=wnt.nodes.get('Principled BSDF')
bs.inputs['Roughness'].default_value=.084;bs.inputs['Metallic'].default_value=.235
coord=wnt.nodes.new('ShaderNodeNewGeometry');coord.location=(-1460,-812)
wave=wnt.nodes.new('ShaderNodeTexNoise');wave.location=(-1070,-812)
mapn=wnt.nodes.new('ShaderNodeVectorMath');mapn.operation='MULTIPLY';mapn.inputs[1].default_value=(.72,2.98,1);mapn.location=(-1250,-812)
wave.inputs['Scale'].default_value=1.34;wave.inputs['Detail'].default_value=2.5;wave.inputs['Roughness'].default_value=.544
wnt.links.new(coord.outputs['Position'],mapn.inputs[0]);wnt.links.new(mapn.outputs[0],wave.inputs['Vector'])
normal=wnt.nodes.new('ShaderNodeBump');normal.location=(-660,-825)
normal.inputs['Strength'].default_value=.6;normal.inputs['Distance'].default_value=.058
wnt.links.new(wave.outputs['Fac'],normal.inputs['Height']);wnt.links.new(bs.inputs['Normal'].links[0].from_socket,normal.inputs['Normal']);wnt.links.new(normal.outputs[0],bs.inputs['Normal'])
for i,(x,y) in enumerate([(-10.3,-3.39),(-9.65,-3.36),(3.6,3.34),(12.8,-3.4)]):
 u,v=pos(42.083,-10.37,.209,x,y);h=.178+1.065*(1-(x/18.35)**2)
 put(people[i],props,u,v,h,.209 if i==2 else pi+.209,.95+.014*i)
# tint the visible sky independently from lighting
lpth=nodes.new('ShaderNodeLightPath');lpth.location=(-295,-300)
tone=nodes.new('ShaderNodeMixRGB');tone.location=(-55,-180);tone.blend_type='MULTIPLY';tone.inputs[2].default_value=(.76,1.06,1.49,1)
ln(lpth.outputs['Is Camera Ray'],tone.inputs[0]);ln(clip.outputs[0],tone.inputs[1]);ln(tone.outputs[0],nodes['Background'].inputs[0])
nodes['Background'].location=(204,50);nodes['World Output'].location=(501,50)
S.frame_start=1;S.frame_end=12
for idx,c in enumerate(cams,1):
 mark=S.timeline_markers.new(c.name,frame=idx);mark.camera=c
 world.mist_settings.start=[490,182,1630,90,22,165,175,2000,110,92,150,160][idx-1]
 world.mist_settings.depth=[1650,1050,1750,960,650,1100,1250,3000,750,980,950,1130][idx-1]
 world.mist_settings.keyframe_insert(data_path='start',frame=idx)
 world.mist_settings.keyframe_insert(data_path='depth',frame=idx)
S.frame_set(1)
S.camera=cams[0]
S.cycles.device='CPU'
for font in list(bpy.data.fonts):
 if not font.users:bpy.data.fonts.remove(font)
for o in bpy.context.selected_objects:o.select_set(False)
bpy.context.view_layer.objects.active=S.camera
sc=bpy.data.texts.new('从这里开始  |  校园模型说明.txt')
sc.write('华东师范大学 · 中北校区\n\n12 个固定视点，切换时间轴上的 1 至 12 帧查看相应机位。F12 渲染当前视角。\n'+'\n'.join(o.name for o in cams)+'\n\n1 单位为 1 米，X 向东，Y 向北。\n01 地标集合中，每组使用空物体作为建筑整体的变换原点。\n06 植被使用几何节点实例，视窗显示简化树冠，最终渲染自动显示细节。\n08 周边街区为环境配景，可以单独隐藏。\n\n校舍外观与树木根据公开图资近似重建。没有室内模型，未作现场测绘。\n轮廓与地物 © OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright\n校区参照 https://geo.ecnu.edu.cn/2c/a6/c43032a601254/page.htm\n环境天空 Poly Haven / Greg Zaal & Jarod Guest · CC0。')
