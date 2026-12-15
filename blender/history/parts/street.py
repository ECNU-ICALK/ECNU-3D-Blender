"""校园自行车和公共设施。自行车朝 +Y，长椅和分类箱朝 -Y。形制为校园常见款式的近似。"""

import itertools
import random
from math import cos, pi, sin, tau

import bpy
from mathutils import Euler, Matrix
from mathutils import Vector as V


def build_street(collection=None):
    """生成五组原型，按用途返回对象列表字典。在实例化时分别设置位置。"""
    if collection is None:
        collection = bpy.context.collection

    rnd = random.Random(18084)
    choose = rnd.choice
    U = rnd.uniform
    mats = {}

    def mat(key, hexcol, rough=0.5, metal=0, emit=0, texture=None):
        m = bpy.data.materials.new("校园设施 · " + key)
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
            for e, f in zip(ramp.color_ramp.elements, (0.67, 1.2)):
                e.position = 0.25 if f < 1 else 0.75
                e.color = tuple(v * f for v in c[:3]) + (1.0,)
            link(ramp.outputs["Color"], p.inputs["Base Color"])
            b = new("ShaderNodeBump")
            b.location = (-300, -80)
            b.inputs["Strength"].default_value = 0.22
            b.inputs["Distance"].default_value = 0.00031 if texture == "oak" else 0.00095
            link(noise.outputs["Fac"], b.inputs["Height"])
            link(b.outputs["Normal"], p.inputs["Normal"])
        return key

    mat("沥青灰", "262C32", 0.39, 0.57)
    mat("框架", "444D50", 0.39, 0.69)
    mat("锌", "A7B1B1", 0.27, 0.77)
    mat("镀铬", "D5DDE0", 0.22, 0.78)
    mat("黑胶", "191D20", 0.72)
    mat("刹车线", "22292A", 0.57)
    mat("枪灰", "444951", 0.44, 0.38)
    mat("反光红", "BE3330", 0.25, 0.06)
    mat("反光橙", "F69620", 0.24, 0.18)
    mat("灯罩", "EEE7CF", 0.18, 0.11)
    mat("皮革", "69412C", 0.53)
    mat("青釉", "497F7A", 0.24, 0.37)
    mat("蜂蜜黄", "FFBD15", 0.23, 0.38)
    mat("套管", "273849", 0.33, 0.26)
    mat("回收蓝", "12679B", 0.4, 0.28)
    mat("干灰", "474D53", 0.5, 0.24)
    mat("纸白", "F3F3ED", 0.38, 0.08)
    mat("柚木", "9E6240", 0.51, texture="oak")
    mat("红榉", "AD7347", 0.48, texture="oak")
    mat("角钢", "364344", 0.46, 0.43)
    mat("锈钢", "465354", 0.41, 0.34)
    mat("象牙釉", "D5D0C2", 0.23)
    mat("嵌线", "9E8161", 0.25, 0.54)
    mat("底圈", "78644A", 0.62)
    mat("泥炭", "392A23", 0.97, texture="soil")
    mat("陶粒", "654436", 0.92)
    for i, col in enumerate(["1D5032", "295E36", "3C743B", "558A40", "417F47", "568645", "83A959"]):
        mat("叶片" + str(i), col, 0.41)
    mat("中脉", "7DA051", 0.52)
    mat("叶柄", "547B37", 0.52)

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

        def chain(self, ma, pts, r, n=7):
            for a, b in itertools.pairwise(pts):
                self.rod(ma, a, b, r, n)

        def cable(self, ma, pts, r, n=5):
            pts = [V(p) for p in pts]

            def interp(t):
                p = pts
                while len(p) > 1:
                    p = [a.lerp(b, t) for a, b in itertools.pairwise(p)]
                return p[0]

            self.chain(ma, [interp(i / 18) for i in range(19)], r, n)

        def face(self, ma, points):
            self.geom(points, [tuple(range(len(points)))], ma)

        def build(self, name):
            me = bpy.data.meshes.new("校园设施 · " + name)
            me.from_pydata(self.v, [], self.f)
            for k in self.slots:
                me.materials.append(mats[k])
            me.polygons.foreach_set("material_index", self.ids)
            me.polygons.foreach_set("use_smooth", self.smooth)
            me.update()
            o = bpy.data.objects.new(me.name, me)
            collection.objects.link(o)
            return o

        def turn(
            self,
            ma,
            o,
            profile,
            steps=24,
            ax="z",
            closed=False,
            smooth=True,
            angle=(0, tau),
            flip=False,
        ):
            # Revolve a profile of (axial position, radial distance) around X or Z.
            n = len(profile)

            def vert(a, b, t):
                v = (a, b * cos(t), b * sin(t)) if ax == "x" else (b * cos(t), b * sin(t), a)
                return V(o) + V(v)

            size = steps + (angle[1] - angle[0] < tau - 0.0001)
            verts = [
                vert(a, b, angle[0] + (angle[1] - angle[0]) * i / steps)
                for i in range(size)
                for a, b in profile
            ]
            faces = []
            for i in range(steps):
                for j in range(n if closed else n - 1):
                    l = i * n
                    r = (i + 1) % size * n
                    k = (j + 1) % n
                    f = (l + j, r + j, r + k, l + k)
                    faces.append(f[::-1] if flip else f)
            self.geom(verts, faces, ma, smooth)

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

        def curve(self, ma, points, r, n=6, s=9):
            pts = [V(p) for p in points]

            def sample(t):
                a = pts
                while len(a) > 1:
                    a = [u.lerp(v, t) for u, v in itertools.pairwise(a)]
                return a[0]

            self.pipe(ma, [sample(i / s) for i in range(s + 1)], r, n)

    def bike(shared):
        m = Mesh()
        B = m.box
        R = m.rod
        P = m.pipe
        C = m.curve
        body = "蜂蜜黄" if shared else "青釉"
        trim = "套管" if shared else "锌"
        rubber = "黑胶"
        saddle = "黑胶" if shared else "皮革"
        wheelz = 0.326
        for sign in (-1, 1):
            y = sign * 0.509
            p = (0, y, wheelz)

            def hub(ma, x1, x2, r, y=y):
                R(ma, (x1, y, wheelz), (x2, y, wheelz), r, 10)

            # Pneumatic tyre, separate brake track and painted rim, hub flanges and laced spokes.
            m.turn(
                rubber,
                p,
                [(0.0205 * sin(tau * i / 8), 0.3055 + 0.0205 * cos(tau * i / 8)) for i in range(8)],
                36,
                "x",
                True,
            )
            m.turn(
                body if shared else "锌",
                p,
                [(-0.011, 0.269), (-0.011, 0.289), (0.011, 0.289), (0.011, 0.269)],
                36,
                "x",
                True,
                False,
            )
            if not shared:
                m.turn(
                    "灯罩",
                    p,
                    [(-0.0199, 0.297), (-0.021, 0.301), (0.021, 0.301), (0.0199, 0.297)],
                    32,
                    "x",
                    False,
                    False,
                )
            hub("框架", -0.074, 0.074, 0.0095)
            hub(trim, -0.035, 0.035, 0.021 if sign == 1 else 0.027)
            for s in (-1, 1):
                hub("锌", 0.029 * s, 0.034 * s, 0.027 if sign == 1 else 0.03)
                hub("镀铬", 0.055 * s, 0.070 * s, 0.014)
            for i in range(24):
                a = tau * i / 24 + (0 if sign == 1 else 0.12)
                side = (-1) ** i
                b = a + (0.77 if (i // 2) % 2 else -0.77)
                R(
                    "锌",
                    (0.031 * side, y + 0.020 * cos(b), wheelz + 0.020 * sin(b)),
                    (0, y + 0.271 * cos(a), wheelz + 0.271 * sin(a)),
                    0.00114,
                    3,
                )
            for a in [1.2, 1.2 + pi]:
                m.place(0, y + 0.217 * cos(a), wheelz + 0.217 * sin(a), rx=a)
                B("反光橙", 0, 0, 0, 0.008, 0.025, 0.064, 0.002)
            m.place()
            # Arced mudguards, fine steel stays and a rear reflector.
            arc = (0.83, 3.49) if sign == -1 else (1.03, 3.17)
            m.turn(
                trim,
                p,
                [(-0.029, 0.337), (-0.023, 0.345), (0, 0.348), (0.023, 0.345), (0.029, 0.337)],
                19,
                "x",
                False,
                True,
                arc,
            )
            for s in (-1, 1):
                a = 2.91 if sign == 1 else 2.95
                R(
                    "锌",
                    (s * 0.047, y, wheelz),
                    (s * 0.019, y + 0.344 * cos(a), wheelz + 0.344 * sin(a)),
                    0.003,
                    5,
                )
            if sign == -1:
                m.place(0, y - 0.337, wheelz + 0.084, rx=-0.21)
                B("框架", 0, 0, 0, 0.066, 0.016, 0.047, 0.005)
                B("反光红", 0, -0.012, 0, 0.054, 0.008, 0.036, 0.003)
                m.place()
        # Twin rear stays, front fork, pressed crank shell, seat tube and step-through frame.
        bb = (0, -0.087, 0.292)
        head = (0, 0.349, 0.736)
        for side in (-1, 1):
            rear = (side * 0.044, -0.509, wheelz)
            front = (side * 0.045, 0.509, wheelz)
            P(
                body,
                [
                    rear,
                    (side * 0.047, -0.259, 0.305),
                    (side * 0.037, -0.134, 0.294),
                    (side * 0.018, -0.087, 0.292),
                ],
                0.0105,
            )
            R(body, rear, (side * 0.012, -0.217, 0.720), 0.009, 8)
            C(
                body,
                [
                    front,
                    (side * 0.037, 0.466, 0.351),
                    (side * 0.032, 0.416, 0.561),
                    (side * 0.016, 0.370, 0.674),
                ],
                0.014,
                8,
                6,
            )
        R(body, (0, 0.379, 0.629), (0, 0.332, 0.804), 0.025, 10)
        R(trim, (0, 0.33, 0.804), (0, 0.321, 0.837), 0.023, 10)
        R(body, bb, (0, -0.232, 0.768), 0.019, 10)
        R("锌", (0, -0.232, 0.765), (0, -0.266, 0.87), 0.014, 10)
        R(trim, (0, -0.225, 0.742), (0, -0.237, 0.782), 0.024, 10)
        R("框架", (-0.047, -0.231, 0.754), (0.028, -0.231, 0.754), 0.007, 8)
        if shared:
            P(body, [bb, (0, 0.063, 0.397), (0, 0.275, 0.677), head], 0.031, 10)
            R(body, (0, -0.178, 0.581), (0, 0.172, 0.539), 0.017, 8)
            R(trim, (0, 0.099, 0.445), (0, 0.117, 0.471), 0.032, 9)
            B("套管", 0, -0.421, 0.664, 0.111, 0.108, 0.112, 0.013)
            B("黑胶", 0, -0.437, 0.73, 0.083, 0.054, 0.023, 0.005)
            B("纸白", 0, -0.437, 0.742, 0.037, 0.036, 0.002)
            for a in range(4):
                for b in range(4):
                    if (a + b) % 3:
                        B(
                            "沥青灰",
                            -0.012 + a * 0.008,
                            -0.449 + b * 0.008,
                            0.7435,
                            0.006,
                            0.006,
                            0.001,
                        )
        else:
            C(body, [bb, (0, 0.083, 0.299), (0, 0.215, 0.354), (0, 0.369, 0.668)], 0.023, 9)
            C(body, [(0, -0.157, 0.53), (0, 0.115, 0.442), (0, 0.279, 0.583), head], 0.016, 8)
            # Rear parcel carrier, spring clip, frame lock.
            for s in [-1, 1]:
                P(
                    "锌",
                    [
                        (s * 0.046, -0.509, 0.326),
                        (s * 0.072, -0.632, 0.706),
                        (s * 0.072, -0.349, 0.706),
                        (s * 0.027, -0.23, 0.725),
                    ],
                    0.006,
                    6,
                )
                R("锌", (s * 0.048, -0.509, 0.327), (s * 0.072, -0.427, 0.708), 0.004, 6)
            for y in [-0.676, -0.61, -0.527, -0.444, -0.382]:
                R("锌", (-0.072, y, 0.706), (0.072, y, 0.706), 0.005, 6)
            for x in [-0.072, -0.027, 0.027, 0.072]:
                R("锌", (x, -0.676, 0.705), (x, -0.375, 0.705), 0.005, 6)
            P(
                "框架",
                [
                    (-0.048, -0.398, 0.714),
                    (-0.048, -0.617, 0.73),
                    (0.048, -0.617, 0.73),
                    (0.048, -0.398, 0.714),
                ],
                0.004,
                5,
            )
        # Crank, pedals, sprockets, chain and guard.
        R("框架", (-0.078, -0.087, 0.292), (0.078, -0.087, 0.292), 0.023, 10)
        R("框架", (0.042, -0.509, 0.326), (0.05, -0.509, 0.326), 0.043, 14)
        R(trim, (0.041, -0.087, 0.292), (0.052, -0.087, 0.292), 0.091, 20)
        R("框架", (0.051, -0.087, 0.292), (0.056, -0.087, 0.292), 0.073, 18)
        for s in [-1, 1]:
            R(
                "黑胶",
                (0.047, -0.509, 0.326 + s * 0.042),
                (0.047, -0.087, 0.292 + s * 0.09),
                0.0044,
                5,
            )
            pedal = (s * 0.073, -0.087 + 0.114 * s, 0.292 + 0.094 * s)
            R(trim, (s * 0.065, -0.087, 0.292), pedal, 0.011, 7)
            R("锌", pedal, (s * 0.168, pedal[1], pedal[2]), 0.006, 6)
            B(rubber, s * 0.125, pedal[1], pedal[2], 0.087, 0.061, 0.021, 0.005)
            B("反光橙", s * 0.125, pedal[1] - 0.031, pedal[2], 0.061, 0.003, 0.01)
        P(
            trim,
            [
                (0.051, -0.509, 0.366),
                (0.051, -0.326, 0.377),
                (0.051, -0.083, 0.383),
                (0.051, -0.011, 0.352),
            ],
            0.014,
            7,
        )
        # Tilted saddle and underside rails.
        R("框架", (0, -0.266, 0.85), (0, -0.263, 0.889), 0.023, 9)
        for x in [-0.029, 0.029]:
            P("框架", [(x, -0.353, 0.89), (x, -0.287, 0.859), (x, -0.162, 0.888)], 0.0045, 5)
        profile = [
            (-0.381, 0.046, 0.904),
            (-0.365, 0.083, 0.905),
            (-0.323, 0.089, 0.9),
            (-0.264, 0.069, 0.89),
            (-0.208, 0.036, 0.891),
            (-0.14, 0.026, 0.895),
            (-0.127, 0.011, 0.895),
        ]
        verts = [
            (w * cos(tau * i / 8), y, z + 0.022 * sin(tau * i / 8))
            for y, w, z in profile
            for i in range(8)
        ]
        m.geom(
            verts,
            [tuple(range(8)), tuple(range(55, 47, -1))]
            + [
                (i * 8 + j, (i + 1) * 8 + j, (i + 1) * 8 + (j + 1) % 8, i * 8 + (j + 1) % 8)
                for i in range(6)
                for j in range(8)
            ],
            saddle,
            True,
        )
        # Raised city bars, brakes, bell, wiring and LED headlight.
        R(trim, (0, 0.324, 0.816), (0, 0.285, 0.97), 0.014, 10)
        R(trim, (0, 0.285, 0.964), (0, 0.341, 0.978), 0.014, 9)
        R("框架", (-0.021, 0.341, 0.978), (0.021, 0.341, 0.978), 0.021, 9)
        for s in (-1, 1):
            P(
                trim,
                [
                    (0, 0.341, 0.978),
                    (0.099 * s, 0.34, 0.981),
                    (0.163 * s, 0.318, 1.03),
                    (0.221 * s, 0.267, 1.039),
                    (0.287 * s, 0.182, 1.039),
                ],
                0.011,
                7,
            )
            R(saddle, (0.204 * s, 0.282, 1.036), (0.287 * s, 0.182, 1.039), 0.018, 9)
            P(
                "沥青灰",
                [(0.193 * s, 0.296, 1.034), (0.226 * s, 0.316, 1.022), (0.307 * s, 0.242, 1.017)],
                0.0056,
                6,
            )
            C(
                "刹车线",
                [
                    (0.197 * s, 0.309, 1.025),
                    (0.21 * s, 0.504, 0.888),
                    (0.085 * s, 0.262, 0.711),
                    (s * 0.024, 0.359, 0.672),
                ],
                0.0028,
                4,
            )
        R("锌", (-0.183, 0.298, 1.031), (-0.183, 0.298, 1.071), 0.021, 11, 0.015)
        R("框架", (0, 0.391, 0.685), (0, 0.466, 0.685), 0.036, 11)
        R("灯罩", (0, 0.465, 0.685), (0, 0.47, 0.685), 0.03, 11)
        # Tapered wire basket, mounting bars and kickstand.
        for s in (-1, 1):
            R(trim, (0.052 * s, 0.509, 0.326), (0.108 * s, 0.588, 0.715), 0.004, 5)
            R(trim, (0.023 * s, 0.337, 0.82), (0.091 * s, 0.413, 0.796), 0.007, 6)
        B(trim, 0, 0.542, 0.717, 0.29, 0.252, 0.009, 0.003)
        for z, w, d in [(0.719, 0.144, 0.126), (0.802, 0.161, 0.139), (0.939, 0.181, 0.151)]:
            P(
                "沥青灰",
                [
                    (-w, 0.542 - d, z),
                    (w, 0.542 - d, z),
                    (w, 0.542 + d, z),
                    (-w, 0.542 + d, z),
                    (-w, 0.542 - d, z),
                ],
                0.005 if z > 0.92 else 0.0035,
                5,
            )
        for s in [-1, 1]:
            for i in range(11):
                k = i / 5 - 1
                R(
                    "沥青灰",
                    (0.144 * k, 0.542 + s * 0.126, 0.72),
                    (0.181 * k, 0.542 + s * 0.151, 0.939),
                    0.0022,
                    4,
                )
                R(
                    "沥青灰",
                    (0.144 * s, 0.542 + 0.126 * k, 0.72),
                    (0.181 * s, 0.542 + 0.151 * k, 0.939),
                    0.0022,
                    4,
                )
        B(trim, 0, 0.692, 0.841, 0.105, 0.008, 0.072, 0.003)
        if shared:
            B(body, 0, 0.697, 0.841, 0.065, 0.005, 0.041, 0.002)
        R("角钢", (-0.048, -0.308, 0.309), (-0.219, -0.386, 0.009), 0.009, 7)
        B("黑胶", -0.219, -0.386, 0.008, 0.029, 0.044, 0.016, 0.004)
        return m.build("共享单车 · 明黄" if shared else "城市通勤车 · 青釉")

    def bench():
        m = Mesh()
        B = m.box
        P = m.pipe
        R = m.rod
        # Four teak seat slats, plus a reclined slat back on casting frames.
        for j, (y, z, tilt) in enumerate(
            [(-0.23, 0.445, -0.09), (-0.11, 0.434, -0.045), (0.009, 0.43, 0), (0.13, 0.437, 0.066)]
        ):
            m.place(0, y, z, rx=tilt)
            B("柚木" if j % 2 else "红榉", 0, 0, 0, 1.78, 0.109, 0.045, 0.005)
            for s in (-1, 1):
                for a in (-0.026, 0.026):
                    R("锌", (s * 0.713, a, 0.022), (s * 0.713, a, 0.024), 0.006, 8)
        m.place(0, 0.194, 0.507, rx=-0.244)
        for j in range(4):
            B("柚木" if j % 2 else "红榉", 0, 0, j * 0.116, 1.78, 0.042, 0.103, 0.005)
            for s in (-1, 1):
                for a in (-0.023, 0.023):
                    R(
                        "锌",
                        (s * 0.713, -0.0228, j * 0.116 + a),
                        (s * 0.713, -0.02, j * 0.116 + a),
                        0.006,
                        8,
                    )
        m.place()
        for s in (-1, 1):
            x = s * 0.713
            B("角钢", x, -0.019, 0.393, 0.069, 0.521, 0.05, 0.004)
            for y in [-0.211, 0.214]:
                B("锈钢", x, y, 0.011, 0.114, 0.116, 0.022, 0.004)
                R("角钢", (x, y, 0.017), (x, y * 0.613, 0.389), 0.028, 8, 0.039)
                for t in [-1, 1]:
                    R("锌", (x + t * 0.039, y, 0.021), (x + t * 0.039, y, 0.028), 0.007, 6)
            P("角钢", [(x, 0.182, 0.378), (x, 0.231, 0.48), (x, 0.32, 0.876)], 0.028, 8)
            P(
                "角钢",
                [
                    (x, 0.132, 0.31),
                    (x, 0.118, 0.262),
                    (x, 0.085, 0.215),
                    (x, -0.085, 0.215),
                    (x, -0.118, 0.262),
                    (x, -0.132, 0.31),
                ],
                0.019,
                7,
            )
            P(
                "角钢",
                [
                    (x, -0.14, 0.395),
                    (x, -0.18, 0.517),
                    (x, -0.184, 0.582),
                    (x, -0.173, 0.61),
                    (x, -0.134, 0.629),
                    (x, 0.216, 0.629),
                ],
                0.019,
                8,
            )
            B("锈钢", x, -0.022, 0.641, 0.062, 0.33, 0.023, 0.006)
            R("锈钢", (x, 0.11, 0.212), (x, -0.096, 0.39), 0.012, 8)
            R("锈钢", (x, -0.11, 0.212), (x, 0.096, 0.39), 0.012, 8)
        R("锈钢", (-0.72, 0.102, 0.235), (0.72, 0.102, 0.235), 0.018, 9)
        return m.build("树荫下 · 柚木长椅")

    def bin_pair():
        m = Mesh()
        B = m.box
        R = m.rod
        B("角钢", 0, 0, 0.062, 1.061, 0.42, 0.082, 0.008)
        for x in (-0.524, 0, 0.524):
            B("角钢", x, 0, 0.516, 0.051, 0.436, 1.015, 0.006)
            B("框架", x, 0, 0.012, 0.069, 0.459, 0.024, 0.004)
            B("锌", x, -0.218, 0.543, 0.033, 0.005, 0.928)
            B("框架", x, -0.222, 0.192, 0.021, 0.005, 0.174, 0.002)
        B("角钢", 0, 0, 1.026, 1.129, 0.493, 0.053, 0.012)
        B("锌", 0, -0.001, 1.054, 1.122, 0.476, 0.014, 0.005)
        # Small vector lettering engraved in the colour-coded doors.
        glyph = {
            "干": ["1878", "0585", "4840"],
            "垃": ["0626", "1912", "0122", "5968", "3787", "4652", "7661", "3181"],
            "圾": ["0626", "1912", "0122", "39796686735140", "49453220", "46547180"],
            "可": ["0989", "79716050", "1747431317"],
            "回": ["0989800009", "2767622227"],
            "收": ["080324", "2920", "594735", "4787", "77645230", "46547180"],
            "物": ["1806", "0737", "2920", "0334", "594735", "4787817060", "57554332", "77645241"],
        }

        def label(text, x, z):
            for n, g in enumerate(text):
                x0 = x + (n - (len(text) - 1) * 0.5) * 0.054 - 0.02
                level = 0
                for path in glyph[g]:
                    pts = [
                        V((x0 + 0.005 * int(a), -0.2256, z + 0.005 * int(b)))
                        for a, b in zip(path[::2], path[1::2])
                    ]
                    for a, b in itertools.pairwise(pts):
                        d = (b - a).normalized()
                        p = V((-d.z, 0, d.x)) * 0.0021
                        u = d * 0.0019
                        level += 1
                        m.face(
                            "纸白",
                            [
                                pt + V((0, -0.000052 * level, 0))
                                for pt in (a - p - u, b - p + u, b + p + u, a + p - u)
                            ],
                        )

        for i, x in enumerate([-0.262, 0.262]):
            main = "回收蓝" if not i else "干灰"
            B("框架", x, 0, 0.426, 0.468, 0.422, 0.662, 0.004)
            B("框架", x, 0.045, 0.865, 0.468, 0.328, 0.246, 0.004)
            B(main, x, -0.204, 0.422, 0.451, 0.042, 0.639, 0.006)
            B("黑胶", x, -0.122, 0.849, 0.413, 0.01, 0.178, 0.003)
            B("角钢", x, -0.17, 0.761, 0.433, 0.117, 0.023)
            B("角钢", x, -0.165, 0.928, 0.433, 0.115, 0.027)
            B(main, x, -0.218, 0.952, 0.453, 0.015, 0.077, 0.004)
            B(main, x, -0.218, 0.753, 0.453, 0.024, 0.044, 0.003)
            for s in [-1, 1]:
                B(main, x + 0.211 * s, -0.167, 0.844, 0.034, 0.116, 0.156, 0.003)
            B("锌", x, -0.224, 0.145, 0.411, 0.005, 0.009)
            B("锌", x, -0.228, 0.772, 0.43, 0.021, 0.008)
            R("锌", (x + 0.174, -0.23, 0.676), (x + 0.174, -0.223, 0.676), 0.012, 12)
            B("角钢", x + 0.174, -0.231, 0.676, 0.014, 0.002, 0.004)
            if not i:
                for n in range(3):
                    a = n * tau / 3

                    def icon(u, v, x=x, a=a):
                        return (
                            x + u * cos(a) - v * sin(a),
                            -0.2259,
                            0.517 + u * sin(a) + v * cos(a),
                        )

                    # Three folded arrows for the recyclable stream.
                    for face in [
                        [
                            (-0.032, -0.05),
                            (0.002, -0.02),
                            (0.002, -0.036),
                            (0.068, -0.036),
                            (0.051, -0.064),
                            (0.002, -0.064),
                            (0.002, -0.08),
                        ],
                        [
                            (0.068, -0.036),
                            (0.049, -0.004),
                            (0.073, 0.009),
                            (0.095, -0.029),
                            (0.075, -0.063),
                            (0.056, -0.063),
                        ],
                    ]:
                        m.face("纸白", [icon(u, v) for u, v in face[::-1]])
                label("可回收物", x, 0.334)
            else:
                for xx, zz, w, h in [
                    (0, 0.57, 0.144, 0.011),
                    (0, 0.591, 0.043, 0.012),
                    (0, 0.444, 0.094, 0.011),
                    (-0.053, 0.5, 0.01, 0.122),
                    (0.053, 0.5, 0.01, 0.122),
                    (-0.021, 0.5, 0.009, 0.073),
                    (0.021, 0.5, 0.009, 0.073),
                ]:
                    B("纸白", x + xx, -0.2255, zz, w, 0.001, h)
                label("干垃圾", x, 0.334)
        return m.build("可回收物与干垃圾 · 分类投放箱")

    def planter():
        m = Mesh()
        R = m.rod
        # Ivory-glazed stoneware with a rolled lip, exposed foot and a thin bronze band.
        m.turn("底圈", (0, 0, 0), [(0, 0.173), (0.016, 0.182), (0.039, 0.182)], 30)
        m.turn(
            "象牙釉",
            (0, 0, 0),
            [
                (0.025, 0.172),
                (0.028, 0.19),
                (0.048, 0.202),
                (0.096, 0.212),
                (0.44, 0.266),
                (0.492, 0.271),
                (0.514, 0.276),
                (0.522, 0.275),
                (0.528, 0.269),
                (0.527, 0.254),
                (0.522, 0.249),
                (0.447, 0.24),
            ],
            32,
        )
        m.turn("嵌线", (0, 0, 0), [(0.458, 0.269), (0.466, 0.27)], 32)
        m.turn("嵌线", (0, 0, 0), [(0.476, 0.2705), (0.478, 0.2707)], 32)
        R("底圈", (0, 0, 0), (0, 0, 0.013), 0.176, 24)
        R("泥炭", (0, 0, 0.449), (0, 0, 0.482), 0.248, 28)
        for j in range(32):
            a = U(0, tau)
            rho = U(0.07, 0.218)
            x = rho * cos(a)
            y = rho * sin(a)
            r = U(0.006, 0.017)
            R("陶粒", (x, y, 0.48), (x, y, 0.48 + r * 0.7), r, 5, r * 0.46)
        # Broad, swept leaves. Each blade folds about its centre vein, curls and twists
        # independently. Some blades have a natural split near their outside edge.
        up = V((0, 0, 1))
        for j in range(22):
            angle = j * 2.39996 + U(-0.15, 0.15)
            out = V((cos(angle), sin(angle), 0))
            across = V((-sin(angle), cos(angle), 0))
            layer = j // 6
            root = out * U(0.024, 0.128) + up * 0.461
            start = out * U(0.125, 0.207) * (1 - 0.15 * layer) + up * (
                0.681 + 0.149 * layer + U(-0.042, 0.066)
            )
            if layer == 0:
                L = U(0.307, 0.409)
                H = U(-0.052, 0.129)
                bow = 0.129
            elif layer == 1:
                L = U(0.269, 0.401)
                H = U(0.071, 0.289)
                bow = 0.108
            elif layer == 2:
                L = U(0.231, 0.369)
                H = U(0.189, 0.429)
                bow = 0.111
            else:
                L = U(0.122, 0.3)
                H = U(0.403, 0.637)
                bow = 0.076
            shoulder = start * 0.45 + root * 0.55 - out * 0.029
            m.curve("叶柄", [root, shoulder, start], 0.0092, 6, 4)
            R("叶柄", root, shoulder, 0.016, 7, 0.009)
            scale = U(0.056, 0.106) * (1.12 if layer >= 2 else 1)
            shift = U(-0.09, 0.09)
            twist = U(-1.0, 0.8)
            lean = U(-0.55, 0.55)
            blade = []
            spine = []
            shade = choose([0, 1, 1, 2, 4]) if layer < 2 else choose([1, 2, 3, 4, 5])
            cut = choose([0, 3, 5, 8, 0, 0, 7])
            side = choose([-1, 1])
            for k in range(12):
                t = k / 11
                center = (
                    start
                    + out * L * t
                    + up * (H * t + bow * sin(pi * t))
                    + across * shift * t**1.65
                )
                tangent = (
                    out * L + up * (H + bow * pi * cos(pi * t)) + across * shift * 1.65 * t**0.65
                ).normalized()
                lateral = tangent.cross(across).normalized()
                axis = lateral.cross(tangent)
                az = lean + twist * t
                widthDir = axis * cos(az) + lateral * sin(az)
                normal = tangent.cross(widthDir)
                span = scale * (sin(pi * t) ** 0.55 + 0.035) * (1.18 - 0.4 * t)
                for f in [-1, -0.42, 0, 0.42, 1]:
                    q = f
                    if cut and k == cut and f == side:
                        q = 0.49 * side
                    ripple = 0.056 * sin(t * 19 + f * 0.62 + j) * f * f
                    point = (
                        center
                        + widthDir * q * span
                        + normal * (0.31 * abs(q) - 0.24 * q * q + ripple) * span
                    )
                    blade.append(point)
                spine.append(center + normal * 0.0009)
            m.geom(
                blade,
                [
                    (5 * a + b, 5 * a + b + 5, 5 * a + b + 6, 5 * a + b + 1)
                    for a in range(11)
                    for b in range(4)
                ],
                "叶片" + str(shade),
                True,
            )
            for a in range(8):
                R("中脉", spine[a], spine[a + 1], 0.0028 - 0.00025 * a, 3, 0.00255 - 0.00025 * a)
        return m.build("鹤望兰 · 象牙色陶盆")

    return {
        k: [o]
        for k, o in [
            ("bike", bike(False)),
            ("yellow", bike(True)),
            ("bin", bin_pair()),
            ("bench", bench()),
            ("planter", planter()),
        ]
    }
