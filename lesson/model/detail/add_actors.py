# SPDX-License-Identifier: MIT
"""Blender 4.5. Add a single self-contained studio scene, leaving all current
scenes, the active window, timing, workspace and save location untouched.

    from add_actors import add_actors
    study = add_actors('/path/to/actors.bin.gz')

Regenerate the data with export_actors.mjs. Native parts are independent meshes
with per-point colors. Each empty is the original pivot of an actor or object.
"""
import gzip
import hashlib
import json
import math
from pathlib import Path
import struct

import bpy
from mathutils import Matrix, Vector
import numpy as np

SCENE = '07 · 同学，这边！｜人物研究'
COLOR = '人物原色'
PARTS = {'cloth':'衣物', 'skin':'面部与肤色', 'leather':'鞋履与纽扣',
         'glass':'眼睛', 'silk':'头发', 'brass':'腰带扣'}
PROP_PARTS = {
    0: ['背包','背包前袋','标记','背带','左拉链','左拉链扣','左带扣','左扣内衬',
        '背带','右拉链','右拉链扣','右带扣','右扣内衬','提环'],
    1: ['左挂绳','右挂绳','挂扣','胸牌','红底','姓名栏','信息栏'],
    2: ['前轮左','后轮左','左拉杆','前轮右','后轮右','右拉杆','手柄','箱体',
        '拉链'] + ['棱条']*7 + ['行李牌','色块']
}


def _decode(path):
    raw = memoryview(gzip.decompress(Path(path).read_bytes()))
    if raw[:4] != b'ECNU':
        raise ValueError('Unrecognized character data')
    start = 8 + struct.unpack_from('<I', raw, 4)[0]
    data = json.loads(bytes(raw[8:start]))
    if data.get('version') != 1 or len(data['actors']) != 5:
        raise ValueError('Expected two scenes and five actor pivots')
    if hashlib.sha256(raw[start:]).hexdigest() != data['sha256']:
        raise ValueError('Geometry checksum mismatch')
    def read(size,dtype):
        nonlocal start
        out = np.frombuffer(raw, dtype=dtype, offset=start, count=size)
        start += out.nbytes
        return out
    parts = []
    for rec in data['parts']:
        n = rec['size']
        delta = read(3*n,'<u2').reshape(3,n)
        quant = np.cumsum(delta,dtype='<u2',axis=1).T
        xyz = quant*np.array(rec['scale']) + np.array(rec['base'])
        xyz = np.ascontiguousarray(xyz,dtype=np.float32)
        normal = read(3*n,'i1').reshape(3,n).T.astype('f4') / 127.
        normal /= np.maximum(np.linalg.norm(normal,axis=1)[:,None],.00001)
        colors = read(3*n,'u1').reshape(3,n).T.copy()
        tri = np.cumsum(read(rec['nf'],'<u2'),dtype='<u2').astype('i4').reshape(-1,3)
        if tri.max() >= n or not np.isfinite(xyz).all():
            raise ValueError('Invalid indices or positions')
        # Rounded boxes are non-indexed in WebGL. Weld vertices with identical
        # positions, normals and colors only; preserve hard edges and seams.
        if not rec['code'] and n == rec['nf']:
            table = np.column_stack((quant,normal,colors))
            _,keep,remap = np.unique(table,axis=0,return_index=True,return_inverse=True)
            xyz,normal,colors = (arr[keep] for arr in (xyz,normal,colors))
            tri = remap.ravel()[tri].astype('i4')
        # A few pole/corner triangles collapse at the point of a tuft or seam.
        ab = xyz[tri[:,1]]-xyz[tri[:,0]]
        ac = xyz[tri[:,2]]-xyz[tri[:,0]]
        tri = np.ascontiguousarray(tri[np.linalg.norm(np.cross(ab,ac),axis=1)>1.e-13])
        if not len(tri):
            raise ValueError('Empty part')
        parts.append((rec,xyz,normal,colors,tri))
    if start != len(raw):
        raise ValueError('Unexpected trailing geometry')
    return data,parts


def _matrix(a):
    return Matrix(np.array(a,dtype=float).reshape(4,4).T.tolist())


def _surface(name, rgb, rough=.55, metal=0, paint=False):
    m = bpy.data.materials.new('人物研究 · '+name)
    m.diffuse_color = (*rgb,1.)
    m.use_nodes = True
    tree = m.node_tree
    shader = tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*rgb,1)
    shader.inputs['Roughness'].default_value = rough
    shader.inputs['Metallic'].default_value = metal
    if paint:
        attr = tree.nodes.new('ShaderNodeVertexColor')
        attr.layer_name = COLOR
        attr.location = (-545,260)
        tree.links.new(attr.outputs['Color'], shader.inputs['Base Color'])
    if name == PARTS['skin']:
        shader.inputs['Subsurface Weight'].default_value = .075
        shader.inputs['Subsurface Scale'].default_value = .0021
        shader.inputs['Specular IOR Level'].default_value = .265
    elif name == PARTS['cloth']:
        shader.inputs['Sheen Weight'].default_value = .18
        shader.inputs['Sheen Roughness'].default_value = .64
    elif name == PARTS['glass']:
        shader.inputs['Coat Weight'].default_value = .19
        shader.inputs['Coat Roughness'].default_value = .18
    return m


def _link(collection, name, data=None, parent=None):
    o = bpy.data.objects.new(name,data)
    collection.objects.link(o)
    if parent is not None:
        o.parent=parent
    if data is None:
        o.empty_display_type='PLAIN_AXES'
        o.empty_display_size=.085
    return o


def _group(scene, name):
    group=bpy.data.collections.new('07 · '+name)
    scene.collection.children.link(group)
    return group


def _mesh(name,xyz,normal,colors,tri,material):
    mesh = bpy.data.meshes.new(name)
    nv,nf=len(xyz),len(tri)
    mesh.vertices.add(nv)
    mesh.vertices.foreach_set('co',xyz.ravel())
    mesh.loops.add(nf*3)
    mesh.loops.foreach_set('vertex_index',tri.ravel())
    mesh.polygons.add(nf)
    mesh.polygons.foreach_set('loop_start',np.arange(0,nf*3,3,dtype='i4'))
    mesh.polygons.foreach_set('use_smooth',np.ones(nf,dtype=bool))
    mesh.update(calc_edges=True)
    col = mesh.color_attributes.new(name=COLOR, type='BYTE_COLOR', domain='POINT')
    rgba = np.ones((nv,4),'f4')
    rgba[:,:3] = colors.astype('f4')/255
    col.data.foreach_set('color_srgb',rgba.ravel())
    mesh.normals_split_custom_set_from_vertices(normal)
    mesh.materials.append(material)
    mesh.update()
    return mesh


def _badge(collection,node,badge):
    """Draw five legible CJK glyphs as editable strokes without font or image files."""
    lettering = {
      '迎':'1,2 3,4;1,6 3,6 3,10 1,12;3,10 5,12 13,12;8,1 5,2 5,9 7,8;8,11 8,2 12,2 12,8 11,9 10,9',
      '新':'4,1 4,2;1,3 7,3;2,3 3,6;6,3 5,6;1,6 7,6;1,8 7,8;4,6 4,12 3,12;2,9 1,11;6,9 7,10;12,1 8,2 8,9 7,12;8,6 13,6;11,6 11,13',
      '志':'1,3 13,3;7,1 7,6;2,6 12,6;2,8 1,11;4,8 4,11 5,12 10,12 10,10;6,7 8,9;11,8 13,11',
      '愿':'13,1 2,1 2,7 1,12;8,1 7,3;5,3 11,3 11,7 5,7 5,3;5,5 11,5;8,7 8,9;5,8 4,9;11,8 12,9;4,10 3,12;6,10 6,12 10,12 10,11;8,10 9,11;12,10 13,12',
      '者':'2,3 10,3;6,1 6,6;1,6 13,6;12,1 8,6 1,10;4,8 4,13;4,8 11,8 11,13;4,10 11,10;4,12 11,12'
    }
    text=badge['text']
    curve=bpy.data.curves.new('胸牌 · '+text,'CURVE')
    curve.dimensions='3D'
    curve.bevel_depth=.00052
    curve.bevel_resolution=1
    curve.use_fill_caps=True
    for j,ch in enumerate(text):
        for line in lettering[ch].split(';'):
            xy=[tuple(map(int,pair.split(','))) for pair in line.split()]
            spline=curve.splines.new('POLY')
            spline.points.add(len(xy)-1)
            for point,(x,y) in zip(spline.points,xy):
                point.co=((j-2)*.016+(x-7)*.00103,(7-y)*.00107,0,1)
    curve.materials.append(_surface('胸牌字样',(.90,.89,.82)))
    o=_link(collection,'胸牌 · '+text,curve,node)
    o.matrix_basis=_matrix(badge['matrix'])
    return o


def _aim(obj,at):
    obj.rotation_euler=(Vector(at)-obj.location).to_track_quat('-Z','Y').to_euler()


def _studio(scene):
    group=_group(scene,'摄影棚')
    wall=_surface('无缝背景',(.17,.205,.21),.81)
    base=_surface('台座 · 深灰',(.026,.052,.057),.47)
    top=_surface('台座 · 石材',(.27,.301,.296),.73)
    brass=_surface('铜饰',(.68,.417,.172),.33,.66)
    ivory=_surface('铭文',(.91,.785,.55),.35,.21)
    def geo(name,points,faces,material,smooth=False):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(points,[],faces)
        mesh.materials.append(material)
        mesh.update()
        if smooth:
            for p in mesh.polygons:
                p.use_smooth=True
        return _link(group,name,mesh)
    # A continuously curved, neutral photographic sweep. Studio only.
    ys=[(-10,-.145),(2.6,-.145)]
    ys.extend((2.6+1.8*math.sin(t),1.655-1.8*math.cos(t)) for t in np.linspace(0,math.pi/2,49)[1:])
    ys.append((4.4,8))
    points=[(x,y,z)for y,z in ys for x in (-10,10)]
    geo('人物摄影 · 无缝背景',points,[(i,i+1,i+3,i+2)for i in range(0,len(points)-2,2)],wall,True)
    def disc(x,r,lo,hi,mat,name):
        n=128
        points=[(x+r*math.cos(2*math.pi*j/n),r*math.sin(2*math.pi*j/n),z)
                for z in (lo,hi)for j in range(n)]
        faces=[(j,(j+1)%n,(j+1)%n+n,j+n)for j in range(n)]
        faces += [tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
        obj=geo(name,points,faces,mat)
        mod=obj.modifiers.new('台座倒角','BEVEL')
        mod.width=min(.006,.22*(hi-lo))
        mod.segments=3
    for year,x in [('1982',-1.11),('2026',1.11)]:
        disc(x,.946,-.145,-.038,base,year+' · 台座')
        disc(x,.949,-.048,-.044,brass,year+' · 嵌条')
        disc(x,.963,-.038,-.0008,top,year+' · 展台')
        font=bpy.data.curves.new('年代 '+year,'FONT')
        font.body=year
        font.align_x=font.align_y='CENTER'
        font.size=.079
        font.space_character=1.26
        font.extrude=.0014
        font.materials.append(ivory)
        text=_link(group,'铭牌 · '+year,font)
        text.location=(x,-.949,-.095)
        text.rotation_euler.x=math.pi/2

    def light(name,xyz,target,watts,rgb,size):
        lamp=bpy.data.lights.new(name,'AREA')
        lamp.energy=watts
        lamp.color=rgb
        lamp.shape='DISK'
        lamp.size=size
        o=_link(group,name,lamp)
        o.location=xyz
        _aim(o,target)
    light('人物 · 主光',(-3.4,-3.17,4.88),(0,0,.93),372,(1.,.886,.75),3.1)
    light('人物 · 柔光',(3.25,-3.64,2.7),(0,0,1.12),264,(.76,.89,1.),3.6)
    light('人物 · 发丝光',(0,2.8,4.02),(0,0,1.13),456,(1.,.82,.63),2.33)
    def camera(frame,name,xyz,target,mm):
        data=bpy.data.cameras.new(name)
        data.lens=mm
        data.clip_start=.025
        data.clip_end=60
        o=_link(group,name,data)
        o.location=xyz
        _aim(o,target)
        scene.timeline_markers.new(name,frame=frame).camera=o
        if frame==1:
            scene.camera=o
    camera(1,'01 · 两代同学',(0,-6.62,2.28),(0,0,.792),48)
    camera(2,'02 · 共青场的舞伴',(-1.7,-3.46,1.56),(-1.11,0,1.20),55)
    camera(3,'03 · 同学，这边！',(-.02,-1.85,1.61),(1.56,.08,1.48),59)
    camera(4,'04 · 报到那天',(1.83,-1.87,1.56),(.588,-.04,1.412),69)


def add_actors(path):
    """Create and return one editable studio scene from a version 1 binary."""
    if bpy.data.scenes.get(SCENE):
        raise ValueError('Character study already exists. Use an unmodified input file.')
    meta,parts=_decode(path)
    scene=bpy.data.scenes.new(SCENE)
    scene['用途']='两组原创虚构成年学生的静态几何。逐帧切换四个观察机位。原片中的站位、姿势和服饰为艺术设计。'
    scene['动作取样']='共青操场 31.70 秒，校门迎新 77.65 秒。保留各组内部姿势，为并排展示而调整整组朝向。'
    scene['操作']='大纲中选择人物名称对应的空物体移动整个人，选取各部件进入编辑模式。配色保存在点域颜色属性「人物原色」。'
    scene['人物数据 SHA256']=meta['sha256']
    scene.unit_settings.system='METRIC'
    scene.frame_start=1
    scene.frame_end=4
    scene.render.engine='CYCLES'
    scene.cycles.samples=40
    scene.cycles.max_bounces=5
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1920
    scene.render.resolution_y=1080
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.filepath='//渲染/人物研究-'
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    world=bpy.data.worlds.new('人物研究 · 环境')
    world.use_nodes=True
    world.node_tree.nodes.get('Background').inputs[0].default_value=(.243,.291,.343,1.)
    world.node_tree.nodes.get('Background').inputs[1].default_value=.36
    scene.world=world
    groups=[_group(scene,s)for s in ('2026 · 中山北路迎新','1982 · 共青场舞伴')]
    pivots=[_link(g,'整组 · '+g.name[5:]) for g in groups]
    pivots[0].location=(1.11,0,0)
    # Bring the lead couple to the centre of its own platform. Keep hand contact.
    mid=sum((_matrix(a['matrix']).translation for a in meta['actors'][3:]),Vector((0,0,0)))*.5
    mid.z=0
    pivots[1].matrix_basis=(Matrix.Translation((-1.11,0,0)) @ Matrix.Rotation(.792,4,'Z')
                            @ Matrix.Translation(-mid))
    nodes=[]
    for j,actor in enumerate(meta['actors']):
        i=int(j>=3)
        o=_link(groups[i],actor['name']+' · 整体',None,pivots[i])
        o.matrix_basis=_matrix(actor['matrix'])
        o['片中秒数']=actor['time']
        nodes.append(o)
    materials={}
    for rec,xyz,norm,colors,tri in parts:
        j=rec['id']
        name=meta['actors'][j]['name']
        code=rec['code'].split(' · ')[-1]
        idx=rec['ordinal']
        label=PARTS[code] if code else PROP_PARTS[j][idx-(1 if j==2 else 7)]
        key=(code,rec['rough'],rec['metal'])
        if key not in materials:
            materials[key]=_surface(PARTS.get(code,'随身物件'),(.4,.36,.31),
                                     rec['rough'],rec['metal'],True)
        title=f'{name} · {idx:02d} {label}'
        mesh=_mesh(title,xyz,norm,colors,tri,materials[key])
        o=_link(groups[int(j>=3)],title,mesh,nodes[j])
        o.matrix_basis=_matrix(rec['matrix'])
        o['角色部件']=True
    _badge(groups[0],nodes[meta['badge']['id']],meta['badge'])
    _studio(scene)
    return scene
