"""Blender 4.5 LTS. Bake a self-contained native animation from the campus master.

Arguments after -- : frames.json, sampled guide directory, output.blend,
optional soundtrack. The master is only read; save_as_mainfile writes a copy.
"""
from pathlib import Path
import json
import math
import re
import sys

import bpy
import numpy as np
from mathutils import Vector

D = bpy.data
scene = bpy.context.scene
FPS = 24
SAMPLES = 96 * FPS
TITLE = '这一程，我带你'
PALETTE = {}


def make_collection(name, parent, tag='COLOR_02'):
    group = D.collections.new(name)
    group.color_tag = tag
    parent.children.link(group)
    return group


def curve(owner, path, values, frames, channel=-1, step=False, cuts=()):
    # Blender 4.5 may put object, data and key geometry in different slots of
    # the same action. Seed each property once, then select its own slot.
    owner.keyframe_insert(data_path=path, index=channel, frame=int(frames[0]))
    ad = owner.animation_data
    curves = ad.action.layers[0].strips[0].channelbag(ad.action_slot).fcurves
    fc = curves.find(path, index=max(0,channel))
    fill_curve(fc, frames, values, step, cuts)


def fill_curve(fc, frames, values, step=True, cuts=()):
    if len(frames) != len(values) or not len(frames):
        raise ValueError('Keyframe dimensions differ')
    keys = fc.keyframe_points
    keys.clear()
    keys.add(len(frames))
    pairs = np.column_stack((frames,values)).astype('f')
    if not np.isfinite(pairs).all():
        raise ValueError('Nonfinite keyframe')
    keys.foreach_set('co',pairs.ravel())
    linear = bpy.types.Keyframe.bl_rna.properties['interpolation'].enum_items['LINEAR'].value
    constant = bpy.types.Keyframe.bl_rna.properties['interpolation'].enum_items['CONSTANT'].value
    interpolation = np.full(len(frames),constant if step else linear,np.int32)
    if not step and cuts:
        interpolation[np.isin(frames,list(cuts))] = constant
    keys.foreach_set('interpolation',interpolation)
    fc.update()


def spans(frames):
    switches = {}
    previous = None
    for i,f in enumerate(frames,1):
        y = int(f['year'])
        if y != previous:
            switches[i] = y
        previous = y
    return switches


def prepare_campus(switches):
    source = {int(year): int(i) for i,year in
              re.findall(r'(\d+)\s*·\s*(\d+)',scene['年份与帧号'])}
    source[2026] = 1
    scene.frame_set(1)
    scene.timeline_markers.clear()
    scene.animation_data_clear()
    scene.world.node_tree.animation_data_clear()
    for o in scene.objects:
        if o.type == 'LIGHT' and o.data.type=='SUN':
            o.data.animation_data_clear()
    if scene.sequence_editor:
        scene.sequence_editor_clear()
    for sound in list(D.sounds):
        D.sounds.remove(sound,do_unlink=True)
    scene.render.use_sequencer = False

    # These are the old extras, documentary stages, cutaway shells, old camera
    # and old interior instances. The permanent facades and teaching scenes
    # live elsewhere, and are intentionally retained.
    groups = [c for c in scene.collection.children if c.name.startswith(('18  ','23  ','24  '))]
    if len(groups)!=3 or any(len(o.users_collection)!=1 for c in groups for o in c.all_objects):
        raise RuntimeError('Use the unmodified ECNU-Lesson-Detail master')
    scene.camera = None
    for c in groups:
        scene.collection.children.unlink(c)
    D.orphans_purge(do_recursive=True)

    # Restore uninterrupted exteriors. The old "布景" actions remaining in
    # the permanent campus controlled door cutaways during the previous film.
    actions = {o.animation_data.action for o in scene.objects
               if o.animation_data and o.animation_data.action}
    changed = 0
    for action in actions:
        if not action.name.startswith(('显隐','布景 · 1 帧')):
            raise RuntimeError('Unexpected animation after stage removal: '+action.name)
        for layer in action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for fc in bag.fcurves:
                        if fc.data_path not in ('hide_render','hide_viewport') and '地面车道净空' not in fc.data_path:
                            raise ValueError('Unknown campus track '+fc.data_path)
                        # Read every value before mutating this shared curve.
                        values = {y:round(fc.evaluate(source[y])) for y in set(switches.values())}
                        edges = {}
                        prev = -1
                        for i,y in switches.items():
                            if values[y]!=prev:
                                edges[i] = prev = values[y]
                        fill_curve(fc,list(edges),list(edges.values()))
                        changed += 1
        if action.name.startswith('布景'):
            action.name = '常设外墙 · 分期'
    print('Campus curves retimed:',changed,flush=True)
    scene.frame_start = 1
    scene.frame_end = SAMPLES
    scene.use_preview_range = False
    scene.render.fps = FPS
    scene.render.fps_base = 1.
    scene.render.resolution_x = 2560
    scene.render.resolution_y = 1072
    scene.render.resolution_percentage = 100
    scene.render.pixel_aspect_x = scene.render.pixel_aspect_y = 1
    scene.render.filepath = '//renders/bell-'
    scene.render.image_settings.file_format = 'PNG'
    scene.render.use_motion_blur = False
    scene.render.use_border = False
    scene.render.use_stamp = False
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.sync_mode = 'FRAME_DROP'
    scene.name = '00 · '+TITLE+' | 导演版'
    scene['年份与帧号'] = '   '.join(f'{i} · {y}' for i,y in switches.items())
    for name in ('版本','导览','摄影机切换','人物数量','动态群像人数','说明','空间说明',
                 '一 · 校园地标','二 · 连续步行','三 · 理科大楼与学院'):
        if name in scene: del scene[name]
    scene['导演版'] = '96 秒 · 24 帧/秒 · 2560 × 1072。空格播放，F12 渲染当前帧。'
    for j,(fr,year) in enumerate(switches.items(),1):
        scene.timeline_markers.new(f'{j:02} · {year}',frame=fr)


def camera(frames,group,cuts):
    data = D.cameras.new('导演镜头 · 纵向视角')
    obj = D.objects.new('跟拍 · '+TITLE,data)
    group.objects.link(obj)
    scene.camera = obj
    data.sensor_fit = 'VERTICAL'
    data.sensor_height = 24
    data.clip_start = .025
    data.clip_end = 4200
    data.passepartout_alpha = 1
    data.dof.use_dof = True
    data.dof.aperture_blades = 9
    obj.rotation_mode = 'XYZ'
    timeline = np.arange(1,len(frames)+1)
    for j,k in enumerate('xyz'):
        curve(obj,'location',[f[k] for f in frames],timeline,j,cuts=cuts)
    curve(obj,'rotation_euler',[math.pi/2+f['pitch'] for f in frames],timeline,0,cuts=cuts)
    curve(obj,'rotation_euler',np.unwrap([-f['yaw'] for f in frames]),timeline,2,cuts=cuts)
    curve(data,'lens',[12/math.tan(math.radians(f['fov'])/2) for f in frames],timeline,cuts=cuts)
    curve(data,'dof.focus_distance',[f['focus'] for f in frames],timeline,cuts=cuts)
    # Browser aperture is a relative blur strength, not a physical f-number.
    curve(data,'dof.aperture_fstop',[5.6/max(.35,f.get('aperture',1)) for f in frames],timeline,cuts=cuts)
    return obj


def material_slots(mesh,part,rgb,triangles):
    # Material mode in Solid approximates the per-vertex colours for playback.
    # Cycles always reads the full-precision linear values from the mesh.
    base = D.materials.new('随身 · '+part['material'])
    base.use_nodes = True
    node = base.node_tree.nodes['Principled BSDF']
    color = base.node_tree.nodes.new('ShaderNodeVertexColor')
    color.layer_name = '染色'
    color.location = (-375,210)
    base.node_tree.links.new(color.outputs['Color'],node.inputs['Base Color'])
    node.inputs['Roughness'].default_value = part['rough']
    node.inputs['Metallic'].default_value = part['metal']
    node.inputs['Alpha'].default_value = part['opacity']
    node.inputs['Specular IOR Level'].default_value = .28
    if part['rough']>.7:
        nodes,links = base.node_tree.nodes,base.node_tree.links
        tex = nodes.new('ShaderNodeTexCoord')
        tex.location = (-900,-140)
        noise = nodes.new('ShaderNodeTexNoise')
        noise.location = (-690,-140)
        noise.inputs['Scale'].default_value = 504
        noise.inputs['Detail'].default_value = 2.1
        links.new(tex.outputs['Generated'],noise.inputs['Vector'])
        bump = nodes.new('ShaderNodeBump')
        bump.location = (-310,-125)
        bump.inputs['Strength'].default_value = .10
        bump.inputs['Distance'].default_value = .00031
        links.new(noise.outputs['Fac'],bump.inputs['Height'])
        links.new(bump.outputs['Normal'],node.inputs['Normal'])
    labels = np.rint(np.sqrt(np.clip(rgb[triangles].mean(axis=1),0,1))*14).astype('i4')
    quant,ids = np.unique(labels,axis=0,return_inverse=True)
    for c in quant:
        key = (part['material'],part['rough'],part['metal'],part['opacity'],tuple(c))
        if key not in PALETTE:
            m = base.copy()
            m.diffuse_color = tuple((c/14.)**2)+(part['opacity'],)
            PALETTE[key] = m
        mesh.materials.append(PALETTE[key])
    D.materials.remove(base)
    mesh.polygons.foreach_set('material_index',ids.astype('i4').ravel())


def build_mesh(folder,part,collection,name,timeline,cuts):
    path = folder/part['id']
    idx = np.fromfile(path.with_suffix('.tri'),'<i4').reshape(-1,3)
    rgb = np.fromfile(path.with_suffix('.rgb'),'<f4').reshape(-1,3)
    pos = np.fromfile(path.with_suffix('.pos'),'<f4').reshape(-1,3)
    norm = np.fromfile(path.with_suffix('.norm'),'<f4').reshape(-1,3)
    delta = []
    if part['deform']:
        with np.load(path.with_suffix('.npz')) as p:
            pos = p['center'].reshape(-1,3)
            delta = p['delta']
            coeff = p['coeff']
            error = float(p['err'])
    assert len(idx)==part['nt'] and len(rgb)==len(pos)==len(norm)==part['n']
    mesh = D.meshes.new(name)
    obj = D.objects.new(name,mesh)
    collection.objects.link(obj)
    mesh.vertices.add(len(pos))
    mesh.vertices.foreach_set('co',pos.ravel())
    mesh.loops.add(idx.size)
    mesh.loops.foreach_set('vertex_index',idx.ravel())
    mesh.polygons.add(len(idx))
    mesh.polygons.foreach_set('loop_start',np.arange(0,idx.size,3,dtype='i4'))
    mesh.update()
    mesh.polygons.foreach_set('use_smooth',np.ones(len(idx),dtype=bool))
    color = mesh.color_attributes.new(name='染色',type='FLOAT_COLOR',domain='POINT')
    rgba = np.ones((len(rgb),4),'f')
    rgba[:,:3] = rgb
    color.data.foreach_set('color',rgba.ravel())
    if not len(delta):
        mesh.normals_split_custom_set_from_vertices(norm)
    material_slots(mesh,part,rgb,idx)
    mesh.update()
    if len(delta):
        obj['形变误差上界 · 单轴毫米'] = round(error*1000,6)
        obj.shape_key_add(name='平均姿态',from_mix=False)
        keys = mesh.shape_keys
        for j,d in enumerate(delta):
            block = obj.shape_key_add(name=f'动作分量 {j+1:02}',from_mix=False)
            block.slider_min = -1
            block.slider_max = 1
            block.data.foreach_set('co',pos.ravel()+d)
            curve(keys,block.path_from_id('value'),coeff[:,j],timeline,cuts=cuts)
    return obj


def empty(name,parent,collection):
    o = D.objects.new(name,None)
    o.empty_display_type = 'PLAIN_AXES'
    o.empty_display_size = .10
    collection.objects.link(o)
    o.parent = parent
    return o


def animate_actor(folder,record,frames,group,cuts):
    extra = record.get('extra',False)
    look = record['look']
    timeline = record['timeline']
    if not extra and timeline != [i for i,f in enumerate(frames,1)
                    if f['hero']['visible'] and f['hero'].get('look',f['year'])==look]:
        raise ValueError('Stale guide data for '+str(look))
    label = str(look) if look!=2027 else '接棒 · 2026'
    if extra:
        label = '同行 · '+look[5:].zfill(2)
    collection = make_collection(label if extra else '同学 · '+label,group,'COLOR_03' if extra else 'COLOR_01')
    collection['形象序号'] = look
    root = empty('轨迹 · '+label,None,collection)
    root['形象序号'] = look
    if not extra:
        hero = [frames[i-1]['hero'] for i in timeline]
        for j,k in enumerate('xyz'):
            curve(root,'location',[h[k] for h in hero],timeline,j,cuts=cuts)
        curve(root,'rotation_euler',np.unwrap([h['heading'] for h in hero]),timeline,2,cuts=cuts)
    hidden = np.ones(len(frames),dtype='i4')
    hidden[np.asarray(timeline)-1] = 0
    edges = np.r_[0,np.nonzero(np.diff(hidden))[0]+1]
    def visibility(o):
        for name in ('hide_render','hide_viewport'):
            curve(o,name,hidden[edges],edges+1,step=True)
    visibility(root)
    objects = []
    for part in record['parts']:
        name = label+' · '+part['name']
        if part.get('n'):
            o = build_mesh(folder,part,collection,name,timeline,cuts)
        else:
            o = empty(name,None,collection)
        o.parent = root if part['parent']<0 else objects[part['parent']]
        objects.append(o)
        o['造型部件'] = part['id']
        o['形象序号'] = look
        visibility(o)
        tracks = np.array(part['tracks'],'d')
        # Pick a consistent quaternion hemisphere at each frame.
        q = tracks[:,3:7]
        q[1:] *= np.cumprod(np.where((q[1:]*q[:-1]).sum(1)<0,-1.,1.))[:,None]
        o.rotation_mode = 'QUATERNION'
        for key,values in (('location',tracks[:,:3]),('rotation_quaternion',q),('scale',tracks[:,7:])):
            setattr(o,key,values[0])
            for j,v in enumerate(values.T):
                if np.ptp(v)>1e-7:curve(o,key,v,timeline,j,cuts=cuts)
    print('Actor',look,'objects',len(objects),'frames',len(timeline),flush=True)
    return root


def grade(frames,switches):
    # A native approximation to printFilm in the web player. The red cord
    # keeps more saturation than the trees during the early chapters.
    scene.use_nodes=True
    scene.render.use_compositing=True
    graph=scene.node_tree
    graph.nodes.clear()
    def node(kind,x,y,label):
        obj=graph.nodes.new('CompositorNode'+kind)
        obj.label=label
        obj.location=(x,y)
        return obj
    def link(a,b):graph.links.new(a,b)
    image=node('RLayers',-1160,430,'原始渲染').outputs['Image']
    gray=node('RGBToBW',-875,400,'明度')
    link(image,gray.inputs[0])
    tone=node('MixRGB',-600,400,'分期褪色')
    link(image,tone.inputs[1])
    link(gray.outputs[0],tone.inputs[2])
    sep=node('SeparateColor',-940,55,'筛选红色')
    sep.mode='RGB'
    link(image,sep.inputs[0])
    gb=node('Math',-725,5,'绿蓝较大值')
    gb.operation='MAXIMUM'
    link(sep.outputs[1],gb.inputs[0])
    link(sep.outputs[2],gb.inputs[1])
    diff=node('Math',-515,35,'红色差值')
    diff.operation='SUBTRACT'
    diff.use_clamp=True
    link(sep.outputs[0],diff.inputs[0])
    link(gb.outputs[0],diff.inputs[1])
    keep=node('Math',-305,35,'保留绛红书签')
    keep.operation='MULTIPLY'
    keep.use_clamp=True
    keep.inputs[1].default_value=1.55
    link(diff.outputs[0],keep.inputs[0])
    mix=node('MixRGB',-80,405,'书签与时代')
    link(keep.outputs[0],mix.inputs[0])
    link(tone.outputs[0],mix.inputs[1])
    link(image,mix.inputs[2])
    light=node('MixRGB',150,405,'暖色高光')
    light.blend_type='MULTIPLY'
    light.inputs[0].default_value=1
    link(mix.outputs[0],light.inputs[1])
    lift=node('MixRGB',365,405,'阴影蓝调')
    lift.blend_type='ADD'
    lift.inputs[0].default_value=1.
    lift.inputs[2].default_value=(.003,.0045,.007,1.)
    link(light.outputs[0],lift.inputs[1])
    composite=node('Composite',590,405,'成片')
    link(lift.outputs[0],composite.inputs['Image'])
    tt=list(switches)
    stock=[frames[i-1].get('atmosphere',0.) for i in tt]
    gold=[1. if frames[i-1].get('idx') in (3,7) else .38 for i in tt]
    curve(graph,tone.inputs[0].path_from_id('default_value'),[.75*a for a in stock],tt,step=True)
    for channel,values in enumerate((
        [1.045+.15*a+.098*g for a,g in zip(stock,gold)],
        [1.013+.022*g for g in gold],
        [.995-.118*a-.039*g for a,g in zip(stock,gold)])):
        curve(graph,light.inputs[2].path_from_id('default_value'),values,tt,channel,step=True)


def soundtrack(path):
    if not path: return
    sound = scene.sequence_editor_create().strips.new_sound(
        TITLE+' · 原声',bpy.path.relpath(str(path.resolve())),channel=1,frame_start=1)
    sound.sound.pack()
    sound.sound.filepath = '//assets/bell'+path.suffix
    sound.volume = 1.
    if sound.frame_final_duration > SAMPLES:
        sound.frame_final_duration = SAMPLES
    scene.render.use_sequencer = True
    scene.sync_mode = 'AUDIO_SYNC'


def edit_notes(switches,records,audio,folder):
    for text in list(D.texts):
        if text.name.startswith(('00 ·','05 ·','逐楼导览 · 使用')):
            D.texts.remove(text)
        elif text.name.startswith('02 ·'):
            text.from_string(re.sub(r'\s*参考帧 \d+（\d+ 年模型）','',text.as_string()))
            text.name = '02 · 参考资料 | 校园人物与事件'
    note = D.texts.new('00 · '+TITLE+' | 从这里开始')
    note.write('这一程，我带你   ·   中北校区\n\n')
    note.write('空格播放，方向键逐帧查看，F12 渲染当前画面。主场景 1–2304 帧，24 帧/秒，96 秒。\n')
    note.write('第 23 号集合内可编辑摄影机、人物轨迹和各代同学。展开衣物或面部网格，在数据属性中查看形态键。\n')
    note.write('第 24 号集合内可查看同行者和自行车的局部动画。合成器内可调整分期色彩。\n')
    note.write('同学为虚构成年学生，服装、动作与接棒为艺术演绎。建筑、绿化和道路按资料分期推定。\n')
    note.write('画幅 2560 × 1072。焦距由网页垂直视角换算。景深、光照与材质使用 Blender 原生实现。\n')
    note.write('形态键由逐帧网格压缩生成，书袋和头饰保留局部变换。播放无需脚本或外部缓存。\n')
    if audio: note.write('声音已打包。对白见文本「05 · 台词与帧号」。\n')
    note.write('\n校园分期\n')
    for i,year in switches.items():
        note.write(f'  {i:4d} 帧    {(i-1)/FPS:5.1f} 秒    {year} 年\n')
    for a in records:
        if a['look']==2027:
            i = a['timeline'][0]
            note.write(f'  {i:4d} 帧    {(i-1)/FPS:5.1f} 秒    接棒，沿用 2026 年校园。\n')
            scene.timeline_markers.new('接棒 · 2026',frame=i)
    note.write('\n独立场景保留学院室内、计算机楼教室与人物研究，供学习使用。\n')
    note.write('原创模型及渲染 CC BY 4.0。地图 © OpenStreetMap contributors，ODbL 1.0。\n')
    note.write('环境光来自 Poly Haven，Kloofendal 38d Partly Cloudy (Pure Sky)，CC0。\n')
    dialogue=folder/'bellLines.json'
    if dialogue.is_file():
        transcript=D.texts.new('05 · 台词与帧号')
        for start,end,line in json.loads(dialogue.read_text(encoding='utf-8')):
            transcript.write(f'{math.ceil(start*FPS)+1:4d}–{math.ceil(end*FPS):4d}   {line}\n')
    for screen in D.screens:
        for area in screen.areas:
            if area.type=='TEXT_EDITOR':area.spaces.active.text=note


def viewport(obj):
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active
            sp.camera = obj
            sp.clip_start = .025
            sp.clip_end = 4200
            sp.shading.type = 'SOLID'
            sp.shading.color_type = 'MATERIAL'
            sp.shading.show_specular_highlight = False
            sp.overlay.show_overlays = False
            sp.region_3d.view_perspective = 'CAMERA'
            sp.region_3d.view_camera_zoom = 5
        if area.type=='DOPESHEET_EDITOR':
            area.spaces.active.show_markers = True
            with bpy.context.temp_override(area=area,region=next(r for r in area.regions if r.type=='WINDOW')):
                if bpy.ops.action.view_all.poll():bpy.ops.action.view_all()
    bpy.context.view_layer.objects.active = obj


def check(frames,roots):
    # Check both sides of every set or actor transition as well as the ending.
    selected = {1,len(frames)}
    def key(f):
        return f['year'],f['hero'].get('look'),f['hero']['visible']
    for i in range(1,len(frames)):
        if key(frames[i-1])!=key(frames[i]):selected.update((i,i+1))
    gates = [o for o in scene.objects if o.get('年代') and '东门 ·' in o.name]
    plants = [o for o in scene.objects if o.get('种植数量') and re.match(r'^\d{4} ·',o.name)]
    curb = scene.objects['华夏路 · 校内道路、人行道与路缘'].data.shape_keys.key_blocks[1]
    for i in sorted(selected):
        scene.frame_set(i)
        f = frames[i-1]
        h = f['hero']
        cam = scene.camera
        expected = Vector([f[k] for k in 'xyz'])
        assert (cam.location-expected).length<.0001
        a,p = f['yaw'],f['pitch']
        ref = Vector((math.sin(a)*math.cos(p),math.cos(a)*math.cos(p),math.sin(p)))
        assert (cam.matrix_world.to_3x3() @ Vector((0,0,-1))).dot(ref)>.999999
        assert abs(math.degrees(cam.data.angle_y)-f['fov'])<.0001
        assert abs(cam.data.dof.focus_distance-f['focus'])<.0001
        assert [o['年代'] for o in gates if not o.hide_render]==([f['year']] if f['year']<2021 else [])
        assert abs(curb.value-float(f['year']>=2021))<.001
        visible = [] if not h['visible'] else [h.get('look',f['year'])]
        assert [k for k,o in roots.items() if not o.hide_render]==visible
        for k in visible:
            assert (roots[k].location-Vector([h[j] for j in 'xyz'])).length<.0001
        for o in plants:
            assert o.hide_render == o.hide_viewport == (int(o.name[:4])!=f['year'])
        print('Checked',i,f['year'],visible,flush=True)
    scene.frame_set(1)
    assert not any(p and not p.startswith('//') for p in bpy.utils.blend_paths(absolute=False))
    assert not any(i.source=='FILE' and not i.packed_file for i in D.images)
    assert not any(not s.packed_file for s in D.sounds)


def main(args):
    route,folder,output = map(Path,args[:3])
    audio = Path(args[3]) if len(args)>3 else None
    if output.resolve()==Path(D.filepath).resolve() or output.exists():
        raise FileExistsError('Choose a new .blend file')
    frames = json.loads(route.read_text(encoding='utf-8'))
    records = json.loads((folder/'guide.json').read_text(encoding='utf-8'))
    if len(frames)!=SAMPLES:raise ValueError('Expected 2304 frames')
    if any(abs(f['t']-i/FPS)>.0001 for i,f in enumerate(frames)):
        raise ValueError('Frame timestamps must match 24 fps')
    switches = spans(frames)
    cuts = {i-1 for i in switches if i>1}
    for i,(a,b) in enumerate(zip(frames,frames[1:]),1):
        if sum((a[k]-b[k])**2 for k in 'xyz')>1.5**2:cuts.add(i)
    prepare_campus(switches)
    grade(frames,switches)
    group = make_collection('23  这一程，我带你 · 摄影机与同学',scene.collection,'COLOR_05')
    cam = camera(frames,group,cuts)
    extras = make_collection('24  同行 · 路人和骑车同学',scene.collection,'COLOR_03')
    roots = {}
    for r in records:
        if r.get('extra'):
            animate_actor(folder,r,frames,extras,cuts)
        else:
            roots[r['look']] = animate_actor(folder,r,frames,group,cuts)
    soundtrack(audio)
    edit_notes(switches,records,audio,folder)
    viewport(cam)
    check(frames,roots)
    bpy.context.preferences.filepaths.save_version = 0
    result = bpy.ops.wm.save_as_mainfile(filepath=str(output.resolve()),compress=True,
                                         relative_remap=False,copy=True,check_existing=False)
    assert result=={'FINISHED'}
    print('Saved copy:',output.name,flush=True)


if __name__=='__main__':
    main(sys.argv[sys.argv.index('--')+1:])
