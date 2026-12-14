"""Add the historic Zhongshan North Road gate mesh to a Blender collection.

Call import_gate(1984, collection, Path('time/gates')). For 2021 onward use the
main project gate. No image files, custom fonts, network or further dependencies.
"""
from pathlib import Path
import bpy
import numpy as np


def import_gate(year, collection, directory):
    year=int(year)
    if year >= 2021:
        return None
    archive=Path(directory)/'gate_meshes.npz'
    with np.load(archive,allow_pickle=False) as src:
        samples=[int(k[1:]) for k in src.files if k.startswith('k')]
        sample=max(y for y in samples if y<=max(year,1930))
        key=str(src['k'+str(sample)].item())
        v,f,c,p=[src[x+key]for x in ('v','f','c','p')]
        name=str(src['n'+key].item())
    material_name='中山北路门楼 · 历史立面'
    mat=bpy.data.materials.get(material_name)
    if mat is None:
        mat=bpy.data.materials.new(material_name)
        mat.diffuse_color=(.65,.60,.54,1.)
        mat.use_nodes=True
        bsdf=mat.node_tree.nodes.get('Principled BSDF')
        paint=mat.node_tree.nodes.new('ShaderNodeVertexColor')
        paint.layer_name='GateColor'
        paint.location=(-490,220)
        mat.node_tree.links.new(paint.outputs['Color'],bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value=.72
    tag=f'{year} · 东门 · {name}'
    mesh=bpy.data.meshes.new(tag)
    mesh.vertices.add(len(v))
    mesh.vertices.foreach_set('co',np.ascontiguousarray(v).ravel())
    mesh.loops.add(f.size)
    mesh.loops.foreach_set('vertex_index',np.ascontiguousarray(f).ravel())
    mesh.polygons.add(len(f))
    mesh.polygons.foreach_set('loop_start',np.arange(0,f.size,3,dtype=np.int32))
    mesh.update(calc_edges=True)
    col=mesh.color_attributes.new(name='GateColor',type='FLOAT_COLOR',domain='CORNER')
    rgba=np.ones((f.size,4),dtype=np.float32)
    rgba[:,:3]=c.reshape(-1,3)
    col.data.foreach_set('color',rgba.ravel())
    mesh.materials.append(mat)
    obj=bpy.data.objects.new(tag,mesh)
    obj.location=p[:3]
    obj.rotation_euler.z=float(p[3])
    obj['年代']=year
    obj['校史资料']=('https://kjy.ecnu.edu.cn/36/76/c46020a669302/page.htm' if year<1951
                    else 'https://www.ecnu.edu.cn/wzcd/xxgk/xsyg.htm' if 1972<=year<1980
                    else 'https://www.ecnu.edu.cn/info/1094/54917.htm')
    if year < 1951:
        obj['说明']='大夏大学时期。按校方记录向南退回约 20 米。门柱比例、弯道与校名依据合影示意。'
    elif year < 1994:
        obj['说明']='四柱门。退界距离、移门时点及材料根据历史图像估计。'
        if year==1984:obj['说明']+='复现国庆期间的临时灯彩，配色为示意。'
    else:
        obj['说明']='拱门主体按 22 × 15 米、净宽 12 米构造。弧形题字、金属网架与两侧耳房参考落成及修缮前照片。'
    collection.objects.link(obj)
    return obj
