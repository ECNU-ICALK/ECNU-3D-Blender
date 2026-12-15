# SPDX-License-Identifier: MIT
"""Continuous approach to the east landing, retaining the existing dimensions and photographic reconstruction."""

import math
import sys
from math import cos, sin, tau
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector as V

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from route_io import save_copy  # noqa: E402

s = bpy.context.scene


def first(name):
    return next(o for o in s.objects if o.name.startswith(name) and o.type == "MESH")


stairs = first("理科大楼东入口 · 花岗石大阶梯")
root = stairs.parent
bpy.context.view_layer.update()
tr = root.matrix_world.copy()
inv = tr.inverted()
assert s.frame_end == 73 and s.frame_current == 61, "需要沿途分镜试稿 07"
assert not root.get("步行接缝修正"), "这个文件已细化过东入口"
if not root.get("步行接缝修正"):
    # Resolve the deck solids poking through the 24 treads and intermediate landing.
    for i in [2312, 2816, 2824, 3136, 3648]:
        vv = [stairs.data.vertices[i + j] for j in range(8)]
        for v in vv:
            v.co.z -= 0.128 if i == 2824 else 0.054 if i == 3648 else 0.071
    # Last strip of step landing meets the upper terrace at Y=14.58
    for v in stairs.data.vertices:
        if abs(v.co.x) < 3.975 and abs(v.co.y - 14.64) < 0.004 and 3.535 < v.co.z < 3.576:
            v.co.y = 14.578
    stairs.data.update()
    plinth = first("理科大楼 · 裙房  ·  116940017")
    P = inv @ plinth.matrix_world
    # Remove only the obsolete 260 mm projection from the previous low-detail podium cap.
    for j in (9876, 9908):
        for idx in range(j, j + 8):
            v = plinth.data.vertices[idx]
            q = P @ v.co
            assert 14.5 < q.y < 14.82 and 3.35 < q.z < 3.85
            v.co.z -= 0.34
    plinth.data.update()
    # Split the single generic curb at the entrance so the approach is continuous.
    road = first("华夏路 · 校内道路、人行道与路缘")
    a = inv @ road.matrix_world
    b = a.inverted()
    bm = bmesh.new()
    bm.from_mesh(road.data)

    def curb(f):
        if len(f.verts) != 4:
            return False
        p = [a @ v.co for v in f.verts]
        return (
            all(-18.1 < x.y < -17.5 and 0.02 < x.z < 0.17 for x in p)
            and min(x.x for x in p) < -4
            and max(x.x for x in p) > 4
        )

    cap = next((f for f in bm.faces if curb(f) and all((a @ v.co).z > 0.145 for v in f.verts)), None)
    if cap:
        vset = set(cap.verts)
        for v in list(vset):
            for ed in v.link_edges:
                other = ed.other_vert(v)
                if (a @ other.co).z < 0.1:
                    vset.add(other)
        if len(vset) == 8:
            q = {v: a @ v.co for v in vset}
            # build the two replacement boxes using the original material and corner positions
            old = [f for f in bm.faces if all(v in vset for v in f.verts)]
            for side in (-1, 1):
                copy = {}
                for v in vset:
                    local = q[v].copy()
                    if side * local.x < 0:
                        cut = side * 3.931
                        # edge y decreases by .176 over the mapped 59.907 m straight.
                        local.y += (cut - local.x) * (-0.176 / 59.907)
                        local.x = cut
                    copy[v] = bm.verts.new(b @ local)
                for f in old:
                    nf = bm.faces.new([copy[v] for v in f.verts])
                    nf.material_index = f.material_index
            bmesh.ops.delete(bm, geom=list(vset), context="VERTS")
            bm.to_mesh(road.data)
            road.data.update()
    bm.free()
    # Keep every tree, shifting only generated placements that obstruct the walk.
    for o in s.objects:
        if not o.get("种植数量") or not o.name.startswith(("乔木", "地被")):
            continue
        q = inv @ o.matrix_world
        k = q.inverted()
        moved = 0
        for v in o.data.vertices:
            p = q @ v.co
            if -17.1 < p.y < -0.15 and abs(p.x) < 4.98:
                if o.name.startswith("乔木"):
                    p.x = -5.79 if p.x < -1 else 5.98
                else:
                    p.x = math.copysign(abs(p.x) + 0.75, p.x)
                v.co = k @ p
                moved += 1
        if moved:
            o.data.update()
    # Added details use the existing curtain wall, stone and steel materials only.
    group = stairs.users_collection[0]
    pts = []
    faces = []
    mids = []
    mats = []

    def solid(poly, dv, mat):
        if mat not in mats:
            mats.append(mat)
        n = len(poly)
        k = len(pts)
        pts.extend(poly)
        pts.extend([V(v) + V(dv) for v in poly])
        faces.extend([tuple(reversed(range(k, k + n))), tuple(range(k + n, k + n + n))])
        for i in range(n):
            j = (i + 1) % n
            faces.append((k + i, k + j, k + j + n, k + i + n))
        mids.extend([mats.index(mat)] * (n + 2))

    def box(x, y, z, w, d, h, m):
        solid(
            [(x + u * w / 2, y + v * d / 2, z - h / 2) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))],
            (0, 0, h),
            m,
        )

    def rod(x, y, z, r, d, m):
        solid(
            [(x + r * cos(i * tau / 12), y, z + r * sin(i * tau / 12)) for i in range(12)], (0, -d, 0), m
        )

    def bake(n, note):
        me = bpy.data.meshes.new(n)
        me.from_pydata(pts, [], faces)
        for m in mats:
            me.materials.append(bpy.data.materials["理科大楼 · " + m])
        me.polygons.foreach_set("material_index", mids)
        me.update()
        o = bpy.data.objects.new("理科大楼东入口 · " + n, me)
        group.objects.link(o)
        o.parent = root
        o["依据及范围"] = note
        pts.clear()
        faces.clear()
        mids.clear()
        mats.clear()

    cap = "浅米色石材压顶"
    stone = "暖灰花岗石踏面"
    grout = "石缝与防滑槽"
    # Approximate transitional paving, neutral tones from the observed granite landing.
    y0 = -17.934
    y1 = 0.038
    dy = (y1 - y0) / 24
    box(0, (y0 + y1) / 2, 0.022, 7.9, y1 - y0, 0.056, grout)
    for i in range(24):
        for j in range(-4, 5):
            box(0.835 * j, y0 + (i + 0.5) * dy, 0.039, 0.83, dy - 0.005, 0.034, stone)
        for side in (-1, 1):
            box(side * 3.855, y0 + (i + 0.5) * dy, 0.039, 0.19, dy - 0.005, 0.034, cap)
    bake(
        "台阶与道路间的铺装",
        "为连接前路和台阶设置的近似步行面，宽度、色泽和铺砖分格按平台石材及现有路幅推测。",
    )
    dark = "深色钢构件"
    alu = "明框铝型材"
    rail = "抛光钢管"
    steel = "亚光银色金属"
    # Silver returns at the glass portal and clamping joints on pairs of pulls.
    for side in (-1, 1):
        box(side * 4.122, 21.296, 4.94, 0.093, 0.316, 2.754, steel)
        box(side * 4.186, 21.294, 4.94, 0.023, 0.273, 2.76, dark)
        box(side * 4.112, 21.136, 4.94, 0.029, 0.018, 2.74, alu)
    box(0, 21.205, 3.58, 8.31, 0.186, 0.016, steel)
    box(0, 21.155, 6.244, 8.272, 0.05, 0.048, dark)
    for i in range(8):
        x = (i - 3.5) * 1.027
        xx = x + (-1 if i % 2 else 1) * 0.383
        for z in (4.41, 5.13):
            rod(xx, 21.217, z, 0.04, 0.015, rail)
            rod(xx, 21.204, z, 0.03, 0.008, steel)
        for sign in (-1, 1):
            box(x + sign * 0.47, 21.202, 4.919, 0.013, 0.036, 2.448, dark)
        for z in (3.708, 6.133):
            box(x, 21.201, z, 0.934, 0.029, 0.016, dark)
    # Profile lines on the two sides of the soffit.
    for y in (15.714, 21.381):
        box(0, y, 7.103, 17.336, 0.041, 0.038, alu)
    for i in range(15):
        x = (i - 7) * 1.24
        box(x, 21.374, 6.811, 0.221, 0.045, 0.404, alu)
        for u in (-0.073, 0.073):
            for z in (6.702, 6.924):
                rod(x + u, 21.349, z, 0.018, 0.023, rail)
    bake(
        "玻璃门内收边框、拉手节点与雨篷收口",
        "据数学系合照及 2016、2025 年软件工程学院合照核对幕墙门廊、钢梁和雨篷。具体五金及分格尺寸估算。",
    )
    root["步行接缝修正"] = True
bpy.context.view_layer.update()

s.frame_set(61)
save_copy("ecnu-study-07a-world.blend")
