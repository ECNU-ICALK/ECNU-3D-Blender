"""Architectural corrections for ECNU-Lesson.blend (Blender 4.5 LTS).

Import and call add_arch() once the animated campus scene is loaded.
No context-dependent operators, frame changes, external files, or save.
All dimensions use the original object's local coordinates in metres.
"""
from bisect import bisect_right
from math import sqrt

import bpy
import bmesh


_GATE = '东门 | 门楣与筒拱'
_GLASS = '理科大楼东入口 · 蓝色幕墙与二层平台玻璃门'
_STAIR = '理科大楼 · 梯帮面砖、伸缩缝及平台支柱'
_TRIM = '理科大楼东入口 · 幕墙压盖与密封条'
_FLAG = 'ecnu_arch_detail_v1'


def _mesh(name, source, vertices, faces, materials):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    for mat in source.data.materials:
        mesh.materials.append(mat)
    mesh.polygons.foreach_set("material_index", materials)
    if mesh.validate():
        raise ValueError('Unexpected geometry in ' + name)
    mesh.update()
    return mesh


def _gate_surface(source):
    # Clip the joints into the existing arc profile instead of laying
    # thin boxes and rods over both the arch and its separate recessed lip.
    joints = [round(i * 12 / 13 - 6, 7) for i in range(1, 13)]
    xs = sorted(set([i / 10 for i in range(-60, 61)] + joints))
    zs = [4.2 + sqrt(36 - min(4.8, abs(x)) ** 2) for x in xs]
    half = .0035
    rows = [7.8] + [7.8 + i * .6 + d for i in range(1, 8)
                     for d in (-half, half)] + [12.6]
    splits = set(xs)
    for x in joints:
        splits.update([x - half, x + half])
    for a, b, z, w in zip(xs, xs[1:], zs, zs[1:]):
        for h in rows[1:-1]:
            if min(z, w) < h < max(z, w):
                splits.add(a + (b - a) * (h - z) / (w - z))

    def height(x):
        i = min(len(xs) - 2, bisect_right(xs, x) - 1)
        return zs[i] + (zs[i+1] - zs[i]) * (x - xs[i]) / (xs[i+1] - xs[i])

    points, faces, materials = {}, [], []

    def face(vertices, material):
        indices = []
        for pos in vertices:
            key = tuple(round(v, 7) for v in pos)
            index = points.setdefault(key, len(points))
            if index not in indices:
                indices.append(index)
        if len(indices) >= 3:
            faces.append(indices)
            materials.append(int(material))

    splits = sorted(splits)
    for a, b in zip(splits, splits[1:]):
        z, w = height(a), height(b)
        seam = any(abs((a + b) / 2 - x) < half for x in joints)
        face([(a,-2.1,z), (a,2.1,z), (b,2.1,w), (b,-2.1,w)], seam)
        face([(a,-2.1,12.6), (b,-2.1,12.6), (b,2.1,12.6), (a,2.1,12.6)], 0)
        for j, (lo, hi) in enumerate(zip(rows, rows[1:])):
            if (z + w) / 2 >= hi:
                continue
            for y in (-2.1, 2.1):
                quad = [(a,y,max(lo,z)), (b,y,max(lo,w)), (b,y,hi), (a,y,hi)]
                face(quad if y < 0 else quad[::-1], seam or j % 2)
    return _mesh('门楣 · 同面分缝', source, list(points), faces, materials)


def _posts(source, glass):
    # Native stair cheeks have procedural 102 × 55 mm mortar joints.
    # Keep all four platform posts, their trim and expansion joints, and
    # remove only the redundant linework from the imported web model.
    tr = glass.matrix_world.inverted() @ source.matrix_world
    bm = bmesh.new()
    try:
        bm.from_mesh(source.data)
        remove = []
        for f in bm.faces:
            p = tr @ f.calc_center_median()
            dx = min(abs(abs(p.x) - c) for c in (5.744, 8.552))
            post = p.y > 14.37 and dx < .185
            joint = dx < .014 and 14.192 < p.y < 14.248 and not 14.230 < p.y < 14.238
            if not (post or joint):
                remove.append(f)
        if len(bm.faces) - len(remove) != 4 * 3 * 12:
            raise ValueError('Platform post layout differs from ECNU-Lesson.blend, retained %d faces'
                             % (len(bm.faces) - len(remove)))
        bmesh.ops.delete(bm, geom=remove, context='FACES')
        mesh = source.data.copy()
        bm.to_mesh(mesh)
        mesh.update()
        return mesh
    finally:
        bm.free()


def _trim(glass):
    # Estimated pressure profiles on the 16 × 10 glazed grid. Leave the
    # existing door handles, fittings, thresholds and opening clear.
    vertices, faces, materials = [], [], []

    def box(x, y, z, width, depth, height, slot):
        start = len(vertices)
        vertices.extend((x + sx*width/2, y + sy*depth/2, z + sz*height/2)
                        for sz in (-1,1) for sx,sy in ((-1,-1),(1,-1),(1,1),(-1,1)))
        for indices in ((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):
            faces.append(tuple(start + i for i in indices))
            materials.append(slot)

    for i in range(-8, 9):
        x = 1.221*i
        base = 6.49 if abs(x) < 4.18 else 3.57
        height = 16.77 - base
        box(x, 21.401, base + height/2, .04, .02, height, 12)
        for sign in (-1, 1):
            box(x + sign*.035, 21.465, base + height/2, .015, .054, height, 8)
    for row in range(10):
        h = 3.562 + row*1.324
        for i in range(-8, 8):
            if row < 3 and -4 <= i < 4:
                continue
            x = (i + .5)*1.221
            box(x, 21.418, h, 1.163, .018, .033, 6)
            box(x, 21.465, h + .032, 1.133, .054, .018, 8)
    for i in range(14):
        box((i - 6.5)*1.24, 15.683, 7.112, 1.011, .017, .032, 6)

    mesh = _mesh('理科楼 · 压盖、密封条与雨篷收边', glass, vertices, faces, materials)
    obj = glass.copy()  # preserves parent, action slot, local transform and visibility
    obj.data = mesh
    obj.name = _TRIM
    obj[_FLAG] = True
    for collection in glass.users_collection:
        collection.objects.link(obj)
    return obj


def add_arch():
    """Apply once per scene. Animation, existing objects and cameras stay in place."""
    objects = bpy.context.scene.objects
    gate, glass, stair = (objects[k] for k in (_GATE, _GLASS, _STAIR))
    trim = objects.get(_TRIM)
    if trim is None:
        trim = _trim(glass)
    if not stair.get(_FLAG):
        stair.data = _posts(stair, glass)
        stair[_FLAG] = True
    if not gate.get(_FLAG):
        gate.data = _gate_surface(gate)
        gate[_FLAG] = True
    return {o.name: len(o.data.polygons) for o in (gate, stair, trim)}
