"""理科大楼东侧台阶、幕墙与玻璃雨篷。局部 +Y 指向上楼方向。

外观参考华东师范大学软件工程学院校友会报道及数学系合影。踏步数量和进深为估算。"""

import math
from math import cos, pi, sin, tau

import bpy
from mathutils import Vector as V


def build_stairs(collection=None):
    """在原点新建入口构件并返回对象列表，保留场景原有建筑。"""
    if collection is None:
        collection = bpy.context.collection

    mat = {}

    def paint(key, title, rgb, rough=0.54, metal=0.0, tex=0):
        name = "理科大楼 · " + title
        m = bpy.data.materials.get(name)
        if m:
            mat[key] = m
            return
        c = tuple((int(rgb[i : i + 2], 16) / 255.0) ** 2.2 for i in (0, 2, 4)) + (1.0,)
        mat[key] = m = bpy.data.materials.new(name)
        m.use_nodes = True
        m.diffuse_color = c
        t = m.node_tree
        p = t.nodes["Principled BSDF"]
        link = t.links.new
        p.inputs["Base Color"].default_value = c
        p.inputs["Roughness"].default_value = rough
        p.inputs["Metallic"].default_value = metal

        def add(kk, x, y):
            n = t.nodes.new("ShaderNode" + kk)
            n.location = x, y
            return n

        if key == "roof":
            o = t.nodes["Material Output"]
            o.location = (580, 115)
            mix = add("MixShader", 310, 100)
            mix.inputs[0].default_value = 0.54
            tr = add("BsdfTransparent", 40, -280)
            tr.inputs[0].default_value = (0.74, 0.86, 0.91, 1)
            link(p.outputs[0], mix.inputs[1])
            link(tr.outputs[0], mix.inputs[2])
            link(mix.outputs[0], o.inputs[0])
        if not tex:
            return
        tc = add("TexCoord", -1080, 150)
        color = lambda v: tuple(a * v for a in c[:3]) + (1.0,)
        if tex == 1:
            xyz = add("SeparateXYZ", -920, 180)
            v = add("CombineXYZ", -720, 190)
            link(tc.outputs["Object"], xyz.inputs[0])
            link(xyz.outputs["Y" if key == "tile" else "X"], v.inputs[0])
            link(xyz.outputs["Z"], v.inputs[1])
            b = add("TexBrick", -496, 180)
            link(v.outputs[0], b.inputs[0])
            for n, w in [
                ("Scale", 1.0),
                ("Brick Width", 0.102),
                ("Row Height", 0.055),
                ("Mortar Size", 0.002),
                ("Mortar Smooth", 0.7),
                ("Color1", color(0.92)),
                ("Color2", color(1.03)),
                ("Mortar", color(0.53)),
            ]:
                b.inputs[n].default_value = w
            link(b.outputs[0], p.inputs["Base Color"])
            relief = b.outputs[1]
        else:
            b = add("TexNoise", -650, 110)
            link(tc.outputs["Object"], b.inputs[0])
            b.inputs["Scale"].default_value = tex
            b.inputs["Detail"].default_value = 2.8
            r = add("ValToRGB", -405, 210)
            for e, j, f in zip(r.color_ramp.elements, [0.32, 0.69], [0.47, 1.51]):
                e.position = j
                e.color = color(f)
            link(b.outputs["Fac"], r.inputs[0])
            link(r.outputs[0], p.inputs["Base Color"])
            relief = b.outputs["Fac"]
        bp = add("Bump", -221, -159)
        bp.inputs["Strength"].default_value = 0.31
        bp.inputs["Distance"].default_value = 0.002
        bp.invert = tex == 1
        link(relief, bp.inputs["Height"])
        link(bp.outputs[0], p.inputs["Normal"])

    paint("tile", "米色劈开砖 · 侧面", "d6c6ae", 0.64, 0, 1)
    paint("front", "米色劈开砖 · 正面", "d6c6ae", 0.64, 0, 1)
    paint("cap", "浅米色石材压顶", "d3c5b1", 0.53, 0, 67)
    paint("stone", "暖灰花岗石踏面", "b8a79a", 0.63, 0, 127)
    paint("rise", "花岗石踢面", "a8988a", 0.55, 0, 124)
    paint("seam", "石缝与防滑槽", "72685e", 0.8)
    paint("steel", "亚光银色金属", "c9c6bd", 0.28, 0.83)
    paint("rail", "抛光钢管", "a4a4a0", 0.19, 0.91)
    paint("dark", "深色钢构件", "444441", 0.42, 0.82)
    paint("roof", "点支式夹胶玻璃", "648998", 0.13, 0.49)
    paint("gl", "蓝色反射幕墙", "4f7693", 0.138, 0.66)
    paint("door", "深蓝玻璃门", "293d49", 0.085, 0.59)
    paint("lining", "明框铝型材", "a6a6a1", 0.29, 0.52)
    verts = []
    faces = []
    inds = []
    mats = list(mat)
    records = []

    def mesh(label):
        data = bpy.data.meshes.new(label)
        data.from_pydata(verts, [], faces)
        for k in mats:
            data.materials.append(mat[k])
        data.polygons.foreach_set("material_index", inds)
        data.update()
        o = bpy.data.objects.new("理科大楼东入口 · " + label, data)
        collection.objects.link(o)
        records.append(o)
        verts.clear()
        faces.clear()
        inds.clear()

    def solid(points, vec, m):
        u = len(verts)
        n = len(points)
        verts.extend(points)
        verts.extend(tuple(V(p) + V(vec)) for p in points)
        faces.extend((tuple(reversed(range(u, u + n))), tuple(range(u + n, u + n + n))))
        for i in range(n):
            j = (i + 1) % n
            faces.append((u + i, u + j, u + j + n, u + i + n))
        inds.extend([mats.index(m)] * (n + 2))

    def box(x, y, z, w, d, h, m):
        solid(
            [
                (x + w * a / 2, y + d * b / 2, z - h / 2)
                for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))
            ],
            (0, 0, h),
            m,
        )

    def ramp(x, w, a, b, z1, z2, th, m):
        solid(
            [
                (x - w / 2, a, z1 - th),
                (x - w / 2, b, z2 - th),
                (x - w / 2, b, z2),
                (x - w / 2, a, z1),
            ],
            (w, 0, 0),
            m,
        )

    def rod(p, q, r, m, n=12):
        delta = V(q) - V(p)
        e = delta.normalized()
        d = e.orthogonal().normalized()
        l = e.cross(d)
        solid(
            [tuple(V(p) + r * (cos(i * tau / n) * d + sin(i * tau / n) * l)) for i in range(n)],
            delta,
            m,
        )

    def tiles(a, b, z, w=7.92, num=7):
        for j in range(num):
            x = (j - (num - 1) / 2) * w / num
            box(x, (a + b) / 2, z - 0.0175, w / num - 0.003, b - a - 0.003, 0.035, "stone")

    # 公开轮廓 8.60 m × 14.65 m，接入既有裙房二层平台。踏步数量和进深估算。
    z0 = 0.056
    dz = 0.1465
    dt = 0.405
    y0 = 0.045
    num = 24
    ztop = z0 + num * dz
    segs = []
    for i in range(num):
        y = y0 + dt * i + (1.52 if i >= 12 else 0)
        z = z0 + (i + 1) * dz
        box(0, y + dt * 0.5, z - 0.146 / 2 - 0.027, 7.93, dt, 0.16, "rise")
        tiles(y - 0.023, y + dt - 0.023, z)
        for j in range(2):
            box(0, y + 0.021 + j * 0.019, z + 0.0004, 7.901, 0.008, 0.0012, "seam")
    for j in range(2):
        a = y0 + (dt * 12 + 1.52) * j
        b = a + dt * 12
        za = z0 + dz * (j * 12 + 1)
        zb = za + dz * 12
        segs.append((a, b, za, zb))
        c = b + 1.52 if not j else 14.66
        segs.append((b, c, zb if not j else ztop + 0.07, zb if not j else ztop + 0.07))
        n = 2 if not j else 5
        for h in range(n):
            tiles(b + (c - b) * h / n - 0.02, b + (c - b) * (h + 1) / n - 0.02, zb - dz)
    for a, b, za, zb in segs:
        ramp(0, 8.48, a, b, za - 0.114, zb - 0.114, 0.353, "cap")
        if za == zb:
            box(0, (a + b) / 2, za - 0.175, 7.95, b - a, 0.232, "rise")
        for s in (-1, 1):
            x = s * 4.115
            ramp(x, 0.342, a, b, za + 0.935, zb + 0.935, 1.356, "tile")
            ramp(x, 0.411, a, b, za + 1.003, zb + 1.003, 0.115, "cap")
            ramp(x, 0.387, a, b, za - 0.382, zb - 0.382, 0.108, "cap")
            rod((s * 3.842, a, za + 0.782), (s * 3.842, b, zb + 0.782), 0.043, "rail", 16)
            n = max(2, round((b - a) / 1.22))
            for j in range(n):
                y = a + (b - a) * (j + 0.4) / n
                z = za + (zb - za) * (j + 0.4) / n + 0.782
                rod((s * 3.842, y, z), (s * 3.842, y, z - 0.13), 0.017, "rail")
                rod((s * 3.842, y, z - 0.13), (s * 3.962, y, z - 0.13), 0.017, "rail")
    for s in (-1, 1):
        box(s * 4.11, 0.037, 0.56, 0.347, 0.044, 1.09, "front")
        box(s * 4.11, 0.024, 1.148, 0.409, 0.085, 0.097, "cap")
        for y in (5.78, 12.89):
            box(s * 3.03, y, (0.214 * y + 0.06) / 2, 0.51, 0.51, 0.214 * y + 0.06, "tile")
    box(0, 14.414, 1.611, 8.32, 0.383, 3.22, "front")
    mesh("花岗石大阶梯与双侧不锈钢扶手")
    # 二层平台及面砖栏板
    box(0, 18.1, 3.415, 19.8, 7.41, 0.244, "cap")
    for i in range(9):
        tiles(14.58 + i * 0.8, 15.38 + i * 0.8, ztop, 19.75, 17)
    for s in (-1, 1):
        x = s * 6.93
        box(x, 14.397, 3.96, 5.96, 0.32, 1.278, "front")
        for z in (3.27, 3.754, 4.604):
            box(x, 14.385, z, 5.99, 0.388, 0.113, "cap")
        box(s * 9.745, 18.12, 3.992, 0.29, 7.3, 1.22, "tile")
        box(s * 9.745, 18.12, 4.607, 0.364, 7.35, 0.104, "cap")
    # 蓝色幕墙覆盖原通用玻璃，沿中央开间装配银灰框玻璃门。
    for j in range(10):
        z = 3.56 + (j + 0.5) * 1.324
        for i in range(16):
            x = (i - 7.5) * 1.221
            box(x, 21.515, z, 1.211, 0.047, 1.315, "gl")
        box(0, 21.47, z - 0.66, 19.57, 0.092, 0.045, "lining")
    for i in range(17):
        box((i - 8) * 1.221, 21.465, 10.18, 0.056, 0.112, 13.28, "lining")
    box(0, 21.463, 16.84, 19.62, 0.12, 0.121, "lining")
    box(0, 21.316, 6.351, 8.36, 0.41, 0.239, "steel")
    for i in range(8):
        x = (i - 3.5) * 1.027
        box(x, 21.237, 4.922, 1.014, 0.045, 2.64, "door")
        for s in (-1, 1):
            box(x + s * 0.493, 21.205, 4.922, 0.035, 0.088, 2.646, "steel")
        for z in (3.651, 6.188):
            box(x, 21.207, z, 1.005, 0.082, 0.098, "lining")
        xx = x + (-1 if i % 2 else 1) * 0.383
        rod((xx, 21.081, 4.303), (xx, 21.081, 5.229), 0.018, "steel")
        for z in (4.41, 5.13):
            rod((xx, 21.077, z), (xx, 21.232, z), 0.013, "steel")
    mesh("蓝色幕墙与二层平台玻璃门")
    # 外挑点支式雨篷，参考 2016 侧照与 2025 现场活动照中的开圆孔钢梁和驳接爪。
    for j in range(14):
        for i in range(3):
            box((j - 6.5) * 1.24, 16.64 + i * 1.91, 7.112, 1.231, 1.902, 0.026, "roof")
    for j in range(15):
        x = (j - 7) * 1.24
        box(x, 18.67, 6.98, 0.134, 5.64, 0.027, "dark")
        box(x, 18.67, 6.648, 0.134, 5.64, 0.027, "dark")
        for i in range(8):
            y = 15.85 + (i + 0.5) * 0.705

            # 钢腹板圆孔由环绕开口的短面拼成
            def edge(a, inner, x=x, y=y):
                r = (
                    0.105
                    if inner
                    else min(0.3525 / max(0.0001, abs(cos(a))), 0.161 / max(0.0001, abs(sin(a))))
                )
                return (x - 0.012, y + r * cos(a), 6.814 + r * sin(a))

            ang = math.atan2(0.161, 0.3525)
            corners = [ang, pi - ang, pi + ang, 2 * pi - ang]
            aa = sorted([i * tau / 16 for i in range(16)] + corners)
            for a, b in zip(aa, aa[1:] + aa[:1]):
                solid(
                    [edge(a, True), edge(a, False), edge(b, False), edge(b, True)],
                    (0.024, 0, 0),
                    "dark",
                )
        for i in range(4):
            y = 15.97 + i * 1.73
            for sig in (-1, 1):
                rod((x, y, 6.979), (x + sig * 0.117, y, 7.041), 0.016, "steel", 8)
                rod((x + sig * 0.117, y, 7.034), (x + sig * 0.117, y, 7.108), 0.014, "steel", 8)
                rod((x + sig * 0.117, y, 7.087), (x + sig * 0.117, y, 7.121), 0.043, "rail", 10)
    for y in (16.18, 18.53, 20.78):
        rod((-8.68, y, 6.802), (8.68, y, 6.802), 0.024, "dark")
    mesh("穿孔钢梁与点支玻璃雨篷")
    return records
