"""B504 会议椅。椅面朝局部 +Y，原点落在地面。外观参考学院公开报道，尺寸为估计。"""

import math
from math import cos, pi, sin, tau

import bpy
from mathutils import Euler, Matrix
from mathutils import Vector as V


def build_chair(collection=None):
    """生成带滚轮、扶手及曲面软垫的单椅，返回对象列表。"""
    if collection is None:
        collection = bpy.context.collection

    mats = {}

    def mat(key, hexcol, rough=0.5, metal=0, emit=0, texture=None):
        m = bpy.data.materials.new("理科大楼 B504 · " + key)
        mats[key] = m
        c = tuple((int(hexcol[j : j + 2], 16) / 255.0) ** 2.2 for j in (0, 2, 4)) + (1.0,)
        m.diffuse_color = c
        m.use_nodes = True
        nt = m.node_tree
        p = nt.nodes["Principled BSDF"]
        new = nt.nodes.new
        link = nt.links.new
        p.inputs["Base Color"].default_value = c
        p.inputs["Roughness"].default_value = rough
        p.inputs["Metallic"].default_value = metal
        if emit:
            p.inputs["Emission Color"].default_value = c
            p.inputs["Emission Strength"].default_value = emit
        if texture:
            tex = new("ShaderNodeTexCoord")
            tex.location = (-980, 120)
            vec = new("ShaderNodeVectorMath")
            vec.operation = "MULTIPLY"
            vec.location = (-790, 120)
            vec.inputs[1].default_value = (
                (1.8, 94, 68) if texture == "oak" else (380.0, 380.0, 380.0)
            )
            link(tex.outputs["Object"], vec.inputs[0])
            noise = new("ShaderNodeTexNoise")
            noise.location = (-575, 140)
            link(vec.outputs[0], noise.inputs[0])
            noise.inputs["Scale"].default_value = 1
            noise.inputs["Detail"].default_value = 3.4
            noise.inputs["Roughness"].default_value = 0.64
            ramp = new("ShaderNodeValToRGB")
            ramp.location = (-360, 240)
            link(noise.outputs["Fac"], ramp.inputs[0])
            for e, f in zip(ramp.color_ramp.elements, (0.95, 1.05)):
                e.position = 0.25 if f < 1 else 0.75
                e.color = tuple(v * f for v in c[:3]) + (1.0,)
            link(ramp.outputs["Color"], p.inputs["Base Color"])
            b = new("ShaderNodeBump")
            b.location = (-300, -80)
            b.inputs["Strength"].default_value = 0.22
            b.inputs["Distance"].default_value = 0.00031 if texture == "oak" else 0.00032
            link(noise.outputs["Fac"], b.inputs["Height"])
            link(b.outputs["Normal"], p.inputs["Normal"])
        return key

    mat("奶油皮", "E3D9BF", 0.4, texture="hide")
    mat("背壳", "D8CEB6", 0.47, texture="hide")
    mat("包边", "BEAD8E", 0.49)
    mat("走线", "F3EBD4", 0.51)
    mat("铬钢", "C5CBCD", 0.2, 0.88)
    mat("喷砂铝", "ACB2B3", 0.32, 0.71)
    mat("脚轮", "1E2225", 0.6)
    mat("轮毂", "45494B", 0.43, 0.27)

    class Mesh:
        """汇总顶点、面和材质索引，一件道具只创建一个可编辑网格。"""

        def __init__(self):
            self.smooth = []
            self.v = []
            self.f = []
            self.ids = []
            self.slots = {}
            self.M = Matrix.Identity(4)

        def geom(self, points, faces, ma, smooth=False):
            self.smooth.extend([smooth] * len(faces))
            n = len(self.v)
            self.v.extend(tuple(self.M @ V(pt)) for pt in points)
            self.f.extend(tuple(n + i for i in f) for f in faces)
            self.ids.extend([self.slots.setdefault(ma, len(self.slots))] * len(faces))

        def place(self, x=0, y=0, z=0, rz=0, rx=0, ry=0):
            self.M = Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz)).to_matrix().to_4x4()

        def box(self, ma, x, y, z, w, d, h, bevel=0):
            if bevel:
                r = min(min(w, d, h) * 0.45, bevel)
                self.geom(
                    [
                        (x + i * (w * 0.5 - v), y + j * (d * 0.5 - v), z + q)
                        for q, v in [
                            (-h * 0.5, r),
                            (-h * 0.5 + r, 0),
                            (h * 0.5 - r, 0),
                            (h * 0.5, r),
                        ]
                        for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
                    ],
                    [(3, 2, 1, 0), (12, 13, 14, 15)]
                    + [
                        (j + i, j + (i + 1) % 4, j + (i + 1) % 4 + 4, j + i + 4)
                        for j in [0, 4, 8]
                        for i in range(4)
                    ],
                    ma,
                )
            else:
                self.geom(
                    [
                        (x + i * w * 0.5, y + j * d * 0.5, z + k * h * 0.5)
                        for k in [-1, 1]
                        for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
                    ],
                    [
                        (3, 2, 1, 0),
                        (4, 5, 6, 7),
                        (0, 1, 5, 4),
                        (1, 2, 6, 5),
                        (2, 3, 7, 6),
                        (3, 0, 4, 7),
                    ],
                    ma,
                )

        def rod(self, ma, a, b, r, n=9, R=None):
            a = V(a)
            b = V(b)
            d = (b - a).normalized()
            if d.length < 0.01:
                return
            u = d.orthogonal().normalized()
            v = d.cross(u)
            self.geom(
                [
                    p + rr * (cos(tau * i / n) * u + sin(tau * i / n) * v)
                    for p, rr in [(a, r), (b, r if R is None else R)]
                    for i in range(n)
                ],
                [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
                + [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))],
                ma,
            )

        def build(self, name):
            me = bpy.data.meshes.new("理科大楼 B504 · " + name)
            me.from_pydata(self.v, [], self.f)
            for k in self.slots:
                me.materials.append(mats[k])
            me.polygons.foreach_set("material_index", self.ids)
            me.polygons.foreach_set("use_smooth", self.smooth)
            me.update()
            o = bpy.data.objects.new(me.name, me)
            collection.objects.link(o)
            return o

        def pipe(self, ma, points, r, n=7):
            pts = [V(p) for p in points]
            line = []
            # 将上一截管面的法向量投影到下一截面，减小转弯处的扭转。
            u = None
            for i, p in enumerate(pts):
                tangent = (pts[min(len(pts) - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
                u = (
                    tangent.orthogonal().normalized()
                    if u is None
                    else (u - u.dot(tangent) * tangent).normalized()
                )
                v = tangent.cross(u)
                for j in range(n):
                    line.append(p + r * (cos(tau * j / n) * u + sin(tau * j / n) * v))
            self.geom(
                line,
                [
                    (k * n + j, k * n + (j + 1) % n, k * n + n + (j + 1) % n, k * n + n + j)
                    for k in range(len(pts) - 1)
                    for j in range(n)
                ],
                ma,
                True,
            )

    m = Mesh()
    B = m.box
    R = m.rod
    P = m.pipe
    # 以椅子中轴为原点，旋转复制五爪底盘和双轮脚轮。
    for k in range(5):
        m.place(0, 0, 0, k * tau / 5 + 0.324)
        verts = []
        for x, z, w, h in [
            (0, 0.151, 0.033, 0.023),
            (0.074, 0.14, 0.027, 0.018),
            (0.185, 0.113, 0.021, 0.015),
            (0.25, 0.092, 0.019, 0.014),
            (0.267, 0.079, 0.018, 0.012),
            (0.272, 0.065, 0.013, 0.009),
        ]:
            for i in range(8):
                a = i * tau / 8
                verts.append((x, w * cos(a), z + h * sin(a)))
        m.geom(
            verts,
            [
                (8 * j + i, 8 * j + (i + 1) % 8, 8 * j + (i + 1) % 8 + 8, 8 * j + i + 8)
                for j in range(5)
                for i in range(8)
            ],
            "铬钢",
            True,
        )
        R("喷砂铝", (0.269, 0, 0.037), (0.269, 0, 0.078), 0.013, 9)
        R("轮毂", (0.268, 0, 0.027), (0.268, 0, 0.061), 0.017, 9)
        for s in [-1, 1]:
            R("脚轮", (0.279, s * 0.005, 0.029), (0.279, s * 0.026, 0.029), 0.029, 14)
            R("轮毂", (0.279, s * 0.026, 0.029), (0.279, s * 0.027, 0.029), 0.019, 12)
            R("脚轮", (0.279, s * 0.027, 0.029), (0.279, s * 0.028, 0.029), 0.006, 8)
    m.place()
    R("铬钢", (0, 0, 0.076), (0, 0, 0.22), 0.039, 16)
    R("脚轮", (0, 0, 0.218), (0, 0, 0.233), 0.036, 14)
    R("喷砂铝", (0, 0, 0.223), (0, 0, 0.385), 0.023, 12)
    B("轮毂", 0, -0.014, 0.377, 0.295, 0.258, 0.061, 0.01)
    R("喷砂铝", (0, 0, 0.373), (-0.221, 0.089, 0.33), 0.007, 7)
    B("脚轮", -0.226, 0.091, 0.331, 0.064, 0.037, 0.016, 0.004)
    for s in [-1, 1]:
        P(
            "铬钢",
            [
                (0.132 * s, -0.087, 0.367),
                (0.16 * s, -0.242, 0.389),
                (0.16 * s, -0.25, 0.423),
                (0.16 * s, -0.249, 0.562),
            ],
            0.017,
        )

    # 通过两组参数曲面分别控制 S 形腰托和内凹座垫。
    def lumbar(u, t):
        return -0.244 - 0.087 * t + 0.023 * sin(1.84 * pi * t) + 0.041 * u * u

    def fold(u, t):
        return 0.016 * math.exp(-(((abs(u) - 0.62) / 0.048) ** 2)) + 0.015 * math.exp(
            -(((t - 0.36) / 0.024) ** 2)
        )

    def top(u, t):
        return 0.49 + 0.026 * u * u - 0.02 * (t - 0.64) ** 2 + 0.006 * sin(pi * t)

    def front(u, t):
        return lumbar(u, t) + 0.062 + 0.021 * sin(t * pi) + 0.007 * sin(4 * pi * t) - fold(u, t)

    def cushion(back):
        # Several independently rounded sections around the quilted face.
        vs = []
        fs = []
        us = [
            -1,
            -0.982,
            -0.928,
            -0.808,
            -0.679,
            -0.621,
            -0.582,
            -0.474,
            -0.245,
            0,
            0.245,
            0.474,
            0.582,
            0.621,
            0.679,
            0.808,
            0.928,
            0.982,
            1,
        ]
        ts = [
            0,
            0.013,
            0.041,
            0.12,
            0.219,
            0.326,
            0.359,
            0.388,
            0.476,
            0.593,
            0.724,
            0.844,
            0.925,
            0.963,
            0.989,
            1,
        ]
        nx = len(us)
        ny = len(ts)
        stride = nx * ny
        for outer in [True, False]:
            for j, t in enumerate(ts):
                for i, u in enumerate(us):
                    indent = 0.024 * (abs(u) ** 12 + abs(2 * t - 1) ** 17)
                    if back:
                        x = (
                            (0.255 - 0.015 * t + 0.005 * sin(pi * t))
                            * u
                            * (1 - 0.058 * (2 * t - 1) ** 14)
                        )
                        z = 0.455 + 0.686 * t - 0.013 * abs(u) ** 12 * (2 * t - 1)
                        y = front(u, t) - indent if outer else lumbar(u, t) - 0.033 + 0.56 * indent
                        vs.append((x, y, z))
                    else:
                        x = 0.252 * u * (1 - 0.086 * (2 * t - 1) ** 14)
                        y = -0.214 + 0.479 * t - 0.027 * abs(u) ** 12 * (2 * t - 1)
                        z = (
                            top(u, t) - indent - 0.006 * math.exp(-(((abs(u) - 0.63) / 0.053) ** 2))
                            if outer
                            else 0.403 + 0.59 * indent
                        )
                        vs.append((x, y, z))
                    if i and j:
                        m0 = len(vs) - 1
                        f = (m0 - nx - 1, m0 - nx, m0, m0 - 1)
                        if back == outer:
                            f = f[::-1]
                        fs.append(f)
        ring = (
            list(range(nx))
            + [j * nx + nx - 1 for j in range(1, ny)]
            + list(range(stride - 2, stride - nx - 1, -1))
            + [j * nx for j in range(ny - 2, 0, -1)]
        )
        boundary = [V(vs[i]).lerp(V(vs[i + stride]), 0.48) for i in ring]
        for i, p in enumerate(boundary):
            if back:
                p.x *= 1.019
                p.z = 0.798 + (p.z - 0.798) * 1.012
            else:
                p.x *= 1.02
                p.y = 0.026 + (p.y - 0.026) * 1.022
        vs.extend(boundary)
        for k, i in enumerate(ring):
            j = ring[(k + 1) % len(ring)]
            a = stride * 2 + k
            b = stride * 2 + (k + 1) % len(ring)
            for f in [(j, i, a, b), (a, i + stride, j + stride, b)]:
                fs.append(f[::-1] if back else f)
        m.geom(vs, fs, "奶油皮" if not back else "背壳", True)
        P("包边", boundary + [boundary[0]], 0.0027, 5)
        if back:
            # Piping and shallow panel seams on both sides of the backrest.
            for s in (-1, 1):
                P(
                    "包边",
                    [
                        V(vs[j * nx + (5 if s == -1 else 13)]) + V((0, 0.0004, 0))
                        for j in range(1, ny - 1)
                    ],
                    0.0016,
                    4,
                )
            P("包边", [V(vs[6 * nx + i]) + V((0, 0.0004, 0)) for i in range(1, nx - 1)], 0.0016, 4)
            P(
                "包边",
                [V(vs[stride + 12 * nx + i]) + V((0, -0.0004, 0)) for i in range(1, nx - 1)],
                0.0019,
                4,
            )

    cushion(False)
    cushion(True)
    for s in [-1, 1]:
        # Wrap-around bent metal arm with a soft stitched top.
        coords = [
            (s * 0.21, -0.22, 0.644),
            (s * 0.268, -0.186, 0.649),
            (s * 0.281, -0.135, 0.652),
            (s * 0.281, 0.129, 0.648),
            (s * 0.281, 0.172, 0.642),
            (s * 0.281, 0.194, 0.624),
            (s * 0.281, 0.197, 0.603),
            (s * 0.281, 0.183, 0.578),
            (s * 0.273, 0.094, 0.451),
            (s * 0.257, 0.073, 0.429),
            (s * 0.196, 0.074, 0.416),
        ]
        P("铬钢", coords, 0.013, 8)
        for y, z in [(-0.164, 0.641), (0.073, 0.438)]:
            R("喷砂铝", (s * 0.228, y, z), (s * 0.279, y, z), 0.02, 12)
        pts = []
        faces = []
        for j, (y, z, w, h) in enumerate(
            [
                (-0.164, 0.658, 0.014, 0.007),
                (-0.147, 0.664, 0.023, 0.013),
                (-0.084, 0.665, 0.024, 0.014),
                (0.122, 0.664, 0.024, 0.015),
                (0.163, 0.661, 0.024, 0.014),
                (0.181, 0.648, 0.023, 0.012),
                (0.192, 0.635, 0.018, 0.009),
            ]
        ):
            for k in range(10):
                a = k * tau / 10
                pts.append((s * 0.281 + w * cos(a), y, z + h * sin(a)))
                if j:
                    i = j * 10 + k
                    v = j * 10 + (k + 1) % 10
                    faces.append((i - 10, i, v, v - 10))
        faces.extend([tuple(range(10)), tuple(range(69, 59, -1))])
        m.geom(pts, faces, "奶油皮", True)
        P("包边", [pts[j * 10 + (0 if s > 0 else 5)] for j in range(7)], 0.0013, 4)
    return [m.build("会议椅 · 奶油色皮面与镀铬扶手")]
