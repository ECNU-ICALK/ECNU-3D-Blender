"""Refine ECNU-Lesson point instances and render meshes in the current file.

Call add_trees() once after loading the animated campus. The caller owns saving.
No frame, visibility, camera, light, action or geometry-node graphs are touched.
"""
import bpy
import numpy as np

# The year key is the model epoch, not a claim about construction dates.
_TREE_PHASE={1995:.78,2005:.9,2015:.96,2021:1.,2026:1.}
# At each of these simulated groundcover anchors the uppermost walkable
# surface in the active map is paving, not a planting bed.
_TREE_PAVING=((140.47,10.40),(75.53,-7.11),(339.03,68.33),
              (70.01,-8.19),(301.96,56.92),(237.80,38.44))
# Shared with src/land.js. Project upper crown vertices onto the y1994
# road deck (underside 7.99 m). Only cap oversized distant trees.
_TREE_DECK=(
    (404.94, 207.74, 0.62),(405.1, 215.34, 0.85),(405.1, 223.6, 0.82),(405.33, 239.86, 0.68),
    (406.43, 250.68, 0.79),(406.98, 229.68, 0.44),(409.38, 217.88, 0.86),(409.59, 276.44, 0.75),
    (410.04, 247.41, 0.6),(412.18, 232.54, 0.98),(415.63, 287.27, 0.65),(417.1, 309.66, 0.72),
    (421.35, 308.56, 0.61),(428.4, 358.95, 0.65),(430.64, 161.65, 0.62),(431.79, 235.58, 0.66),
    (431.8, 372.58, 0.73),(432.11, 368.37, 0.71),(432.37, 260.75, 0.61),(433.73, 278.98, 0.88),
    (434.19, 386.12, 0.77),(438.89, 386.61, 0.42),(447.95, 217.41, 0.55),(450.9, 249.76, 0.65),
    (451.23, 366.08, 0.67),(453.76, 263.72, 0.71),(455.0, 65.95, 0.63),(461.8, 105.12, 0.65),
    (474.17, -6.74, 0.72),(476.71, -18.89, 0.73),(479.18, 485.14, 0.43),(482.38, 508.75, 0.59),
    (482.42, -615.48, 0.61),(485.37, 497.79, 0.52),(485.89, -618.51, 0.64),(485.91, 520.26, 0.69),
    (486.12, -642.19, 0.67),(486.31, -644.41, 0.82),(487.09, -55.02, 0.54),(487.33, -32.67, 0.72),
    (488.23, -607.2, 0.81),(489.64, -609.3, 0.71),(490.5, -60.06, 0.61),(490.6, -603.48, 0.59),
    (490.94, -568.88, 0.92),(492.19, -598.03, 0.74),(494.12, -447.95, 0.61),(494.45, -546.57, 0.67),
    (495.2, -600.31, 0.57),(496.25, -421.96, 0.56),(498.22, -566.99, 0.58),(498.23, -101.5, 0.77),
    (498.94, -545.0, 0.74),(499.86, -391.22, 0.58),(499.99, -588.93, 0.71),(500.03, -462.46, 0.52),
    (501.04, -84.52, 0.51),(501.21, -453.67, 0.84),(501.26, -377.35, 0.68),(501.56, -472.57, 0.71),
    (501.58, -617.1, 0.74),(502.04, -389.28, 0.48),(502.1, -100.7, 0.89),(502.17, -564.79, 0.9),
    (502.64, -558.23, 0.79),(505.27, -89.44, 0.63),(506.48, -134.41, 0.74),(506.66, -278.57, 0.49),
    (507.42, -473.16, 0.64),(507.98, -299.69, 0.54),(508.09, -234.6, 0.62),(508.36, -543.41, 0.66),
    (508.74, -409.22, 0.83),(508.79, -319.54, 0.95),(509.51, -118.67, 0.54),(509.55, -239.41, 0.7),
    (509.58, -306.69, 0.92),(509.93, -253.66, 0.64),(510.07, -211.34, 0.87),(510.58, -187.4, 0.78),
    (510.98, -226.97, 0.58),(511.22, -484.08, 0.74),(513.41, -354.96, 0.89),(513.74, -402.83, 0.79),
    (513.99, -354.02, 0.6),(514.87, -347.73, 0.46),(515.36, -429.11, 0.57),(515.99, -336.16, 0.61),
    (516.72, -167.37, 0.62),(518.94, -188.39, 0.62),(519.02, -168.01, 0.41),(520.33, -197.24, 0.79),
    (520.51, -194.49, 0.6),(520.59, -336.64, 0.57),(525.0, -229.51, 0.54),
)

def _tree_array(collection, name, width=1, dtype=np.int32):
    x=np.empty(len(collection)*width,dtype=dtype)
    collection.foreach_get(name,x)
    return x if width==1 else x.reshape((-1,width))

def _tree_refine_leaves(ob):
    mesh=ob.data
    if mesh.get('叶片细化') or mesh.shape_keys or mesh.animation_data:
        return 0
    field=mesh.attributes.get('叶脉 · 局部')
    if field is None or field.domain!='POINT' or field.data_type!='FLOAT_VECTOR':
        return 0
    # The original mesh uses separate vertices for woody branches and blades.
    # Find the petiole by its leaf-local coordinates, including triangular
    # sprays where two adjacent faces belong to a single blade.
    material=_tree_array(mesh.polygons,'material_index')
    corners=_tree_array(mesh.polygons,'loop_total')
    loop=_tree_array(mesh.loops,'vertex_index')
    foliage=np.repeat(material>0,corners)
    leaf=np.zeros(len(mesh.vertices),dtype=bool)
    leaf[loop[foliage]]=True
    wood=loop[~foliage]
    leaf[wood]=False
    local=_tree_array(field.data,'vector',3,np.float32)
    bases=leaf&(np.abs(local[:,0])<1e-6)&(np.abs(local[:,1])<1e-6)
    if not bases.any():return 0
    start=np.flatnonzero(bases)
    # Exclude any discontinuous segment instead of letting a leaf on a new
    # branch inherit an anchor from a different twig.
    starts=np.maximum.accumulate(np.where(bases,np.arange(len(leaf)),-1))
    last_wood=np.maximum.accumulate(np.where(~leaf,np.arange(len(leaf)),-1))
    ids=np.flatnonzero(leaf&~bases&(starts>last_wood))
    if not len(ids):return 0
    coords=_tree_array(mesh.vertices,'co',3,np.float32)
    anchor=starts[ids]
    # One small, coherent transform per blade, with identical petiole origins
    # and texture coordinates. Rotation keeps broad n-gons planar.
    v=coords[ids]-coords[anchor]
    if np.linalg.norm(v,axis=1).max()>1.10:return 0
    seeds=anchor.astype(np.float64)*.754877666
    height=coords[anchor,2]
    scale=.968+.066*np.sin(5.90*seeds+2.48*height)
    a=.125*np.sin(1.427*seeds+.743*height)
    b=.096*np.cos(2.143*seeds-.436*height)
    x,y,z=v.T
    u=x*np.cos(a)-y*np.sin(a)
    w=x*np.sin(a)+y*np.cos(a)
    delta=np.column_stack([u,w*np.cos(b)-z*np.sin(b),w*np.sin(b)+z*np.cos(b)])
    coords[ids]=coords[anchor]+delta*scale[:,None]
    assert np.isfinite(coords).all()
    mesh.vertices.foreach_set('co',coords.ravel())
    mesh.update()
    mesh['叶片细化']='逐叶调整倾角、朝向与尺寸，保留叶柄起点、叶脉坐标及木质枝干。'
    return len(start)

def add_trees():
    """Apply the linked vegetation corrections. Safe to repeat on this model."""
    phases={y:[0,0] for y in _TREE_PHASE}
    leaves=meshes=0
    for ob in bpy.data.objects:
        if ob.type!='MESH':continue
        if ob.name.startswith('渲染 · 乔木 · '):
            n=_tree_refine_leaves(ob)
            leaves+=n
            meshes+=int(n>0)
        if not ob.get('种植数量'):continue
        name=ob.name
        year=2021
        if name[:4].isdigit() and ' · ' in name:
            year=int(name[:4])
            name=name.split(' · ',1)[1]
        if year not in _TREE_PHASE:continue
        low=name.startswith('地被 · ')
        if not low and not name.startswith('远景 · '):continue
        mesh=ob.data
        if mesh.get('植栽净空校核'):continue
        attr=mesh.attributes.get('Size')
        if not attr or attr.domain!='POINT' or attr.data_type!='FLOAT_VECTOR':continue
        p=_tree_array(mesh.vertices,'co',3,np.float32)
        scale=_tree_array(attr.data,'vector',3,np.float32)
        change=0
        for entry in (_TREE_PAVING if low else _TREE_DECK):
            x,y=entry[:2]
            match=(np.abs(p[:,0]-x)<.018)&(np.abs(p[:,1]-y)<.018)
            if not match.any():continue
            ratio=0 if low else min(1.,entry[2]/_TREE_PHASE[year])
            if ratio>=1:continue
            scale[match]*=ratio
            change+=int(match.sum())
        if change:
            attr.data.foreach_set('vector',scale.ravel())
            mesh.update()
            mesh['植栽净空校核']=('人行道模拟灌木停显' if low else '中山北路远景冠幅限高')+' · '+str(change)+' 处'
            phases[year][0 if low else 1]+=change
    report={'epochs_paving_and_crowns':phases,'leaf_meshes':meshes,'individual_leaves':leaves}
    print('Vegetation',report,flush=True)
    return report
