"""科研室陈设，按米建模。工位使用者面向 +Y，书柜面向 -Y。屏幕画面由几何图形示意。"""

import itertools
import math
import random
from math import cos, pi, sin, sqrt, tau

import bpy
from mathutils import Euler, Matrix
from mathutils import Vector as V


def build_desks(collection=None):
    """生成七组家具和设备原型，按用途返回对象列表字典，所有原型使用局部坐标。"""
    if collection is None:
        collection = bpy.context.collection

    rnd = random.Random(3663)
    choose = rnd.choice
    U = rnd.uniform
    mats = {}

    def mat(key, hexcol, rough=0.5, metal=0, emit=0, texture=None):
        m = bpy.data.materials.new("科研室 · " + key)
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

    mat("白橡木", "D6B48B", 0.51, texture="oak")
    mat("榉木", "BA916A", 0.51, texture="oak")
    mat("织布", "252A31", 0.76, texture="weave")
    mat("软垫", "343B43", 0.81, texture="weave")
    mat("钢架", "C6CCCA", 0.45, 0.4)
    mat("哑白", "E7E6E0", 0.5, 0.15)
    mat("黑钢", "2B3035", 0.36, 0.63)
    mat("银", "A6ACB0", 0.31, 0.73)
    mat("机身", "1D2023", 0.4, 0.15)
    mat("边框", "0C0F11", 0.36, 0.24)
    mat("胶", "181A1C", 0.72)
    mat("黑键", "32373D", 0.4)
    mat("网", "111519", 0.65)
    mat("玻璃", "263C47", 0.13, 0.58)
    mat("墨玻", "121A20", 0.18, 0.24)
    mat("瓷", "E0E3DC", 0.18)
    mat("蓝瓷", "286275", 0.23)
    mat("咖啡", "331910", 0.11)
    mat("铝", "BAC0C6", 0.28, 0.66)
    mat("宝蓝", "2A4B76", 0.43)
    mat("纸", "EDE8D9", 0.77)
    mat("浅黄", "F2DD83", 0.72)
    for key, c in [
        ("钢蓝", "60758F"),
        ("藏蓝", "273952"),
        ("酒红", "7F3333"),
        ("钴蓝", "295795"),
        ("橙", "D07C3A"),
        ("绿", "346E63"),
        ("米", "D7D3BE"),
        ("白", "E7E9E8"),
        ("朱", "B74436"),
        ("青", "458D94"),
        ("灰", "899296"),
    ]:
        mat(key, c, 0.61)
    mat("显示", "142131", 0.31, 0.1, 0.62)
    mat("分栏", "213248", 0.37, 0.06, 0.63)
    for key, c in [
        ("行号", "4A6384"),
        ("青字", "3CCEDA"),
        ("蓝字", "5295E0"),
        ("紫字", "D68AD3"),
        ("黄字", "E5BD69"),
        ("橙字", "EC8D61"),
        ("白字", "DEEBF2"),
        ("绿字", "86CB7A"),
    ]:
        mat(key, c, 0.41, 0.01, 1.13)
    mat("状态绿", "2DD595", 0.27, 0.05, 2.2)
    mat("状态蓝", "4297ED", 0.28, 0.05, 1.9)
    mat("状态黄", "EE9B40", 0.32, 0.05, 2.0)

    class Mesh:
        """汇总顶点、面和材质索引，一件道具只创建一个可编辑网格。"""

        def __init__(self):
            self.v = []
            self.f = []
            self.ids = []
            self.slots = {}
            self.M = Matrix.Identity(4)

        def geom(self, points, faces, ma):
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
            me = bpy.data.meshes.new("科研空间 · " + name)
            me.from_pydata(self.v, [], self.f)
            for k in self.slots:
                me.materials.append(mats[k])
            me.polygons.foreach_set("material_index", self.ids)
            me.update()
            o = bpy.data.objects.new(me.name, me)
            collection.objects.link(o)
            return o

    covers = ["绿", "钢蓝", "藏蓝", "酒红", "钴蓝", "米", "白", "米", "灰", "橙", "青", "朱", "白"]

    def screen(m, width, height, view, depth):
        def rect(ma, x, y, w, h, e=0):
            xx = width * (x - 0.5)
            zz = height * (0.5 - y)
            dy = depth - e * 0.00021
            m.face(
                ma,
                [
                    (xx, dy, zz - h * height),
                    (xx + w * width, dy, zz - h * height),
                    (xx + w * width, dy, zz),
                    (xx, dy, zz),
                ],
            )

        rect("显示", 0, 0, 1, 1)
        rect("分栏", 0, 0, 1, 0.064, 1)
        rect("蓝字", 0, 0.971, 1, 0.029, 1)
        for j, col in enumerate(("橙字", "黄字", "绿字")):
            rect(col, 0.018 + 0.021 * j, 0.023, 0.011, 0.017, 2)
        rect("行号", 0.11, 0.022, 0.17, 0.014, 2)
        rect("白字", 0.826, 0.022, 0.12, 0.014, 2)
        rect("分栏", 0, 0.069, 0.047, 0.889, 1)
        for i in range(8):
            rect("行号", 0.013, 0.1 + 0.071 * i, 0.019, 0.032, 2)
        if view == 0:
            rect("分栏", 0.051, 0.069, 0.157, 0.889, 1)
            for i in range(18):
                u = 0.063 + (i % 5) * 0.007
                v = 0.113 + 0.038 * i
                rect(choose(["蓝字", "青字", "黄字"]), u, v, 0.008, 0.013, 2)
                rect("行号", u + 0.012, v, U(0.04, 0.086), 0.01, 2)
            rect("分栏", 0.22, 0.069, 0.147, 0.046, 1)
            rect("白字", 0.24, 0.09, 0.091, 0.007, 2)
            for i in range(25):
                xx = 0.273 + (i % 6) * 0.016
                yy = 0.14 + 0.0318 * i
                rect("行号", 0.228, yy, 0.016, 0.009, 1)
                if i % 8 == 7:
                    continue
                for j in range(rnd.randint(3, 9)):
                    ma = (
                        choose(["紫字", "蓝字", "青字"])
                        if j == 0
                        else choose(["白字", "行号", "白字", "黄字", "绿字", "紫字", "橙字"])
                    )
                    width0 = U(0.025, 0.105)
                    if xx + width0 > 0.882:
                        break
                    for k in range(int(width0 / 0.007)):
                        rect(ma, xx + 0.007 * k, yy, 0.005, U(0.006, 0.015), 2)
                    xx += width0 + 0.01
            for i in range(35):
                rect(
                    choose(["蓝字", "行号", "青字"]),
                    0.905,
                    0.103 + i * 0.011,
                    U(0.01, 0.072),
                    0.006,
                    2,
                )
        else:
            panels = [(0.075, 0.12, 0.48, 0.55), (0.57, 0.12, 0.405, 0.55), (0.075, 0.7, 0.9, 0.24)]
            for x, y, w, h in panels:
                rect("分栏", x, y, w, h, 1)
                rect("白字", x + 0.017, y + 0.023, w * 0.28, 0.012, 2)
                for k in range(5):
                    rect("行号", x + 0.018, y + 0.087 + k * (h - 0.13) / 4, w - 0.036, 0.0024, 2)
                for k in range(8):
                    rect("行号", x + 0.018 + k * (w - 0.036) / 7, y + 0.087, 0.0016, h - 0.13, 2)
            for curve, c in enumerate(["青字", "橙字", "蓝字"]):
                old = None
                for i in range(45):
                    t = i / 44
                    x = 0.104 + 0.422 * t
                    v = 0.557 - 0.31 * (1 - math.exp(-4 * t)) + 0.045 * curve + U(-0.021, 0.021)
                    pt = ((x - 0.5) * width, depth - 0.0011 - curve * 0.0005, (0.5 - v) * height)
                    if old:
                        m.rod(c, old, pt, width * 0.0018, 4)
                    old = pt
            for i in range(190):
                group = i % 4
                x = 0.765 + 0.073 * cos(group * 1.61) + rnd.gauss(0, 0.037)
                y = 0.403 + 0.118 * sin(group * 1.61) + rnd.gauss(0, 0.037)
                rect(["青字", "紫字", "橙字", "蓝字"][group], x, y, 0.0057, 0.01, 3)
            for i in range(63):
                h = U(0.01, 0.093) + 0.03 * sin(i * 0.09) ** 2
                rect("青字" if i < 38 else "蓝字", 0.097 + i * 0.0136, 0.901 - h, 0.0085, h, 3)

    def book(m, x, y, z, w, d, h, color):
        m.box("纸", x, y, z + h * 0.5, w - 0.006, d - 0.005, h - 0.002)
        for i in [0, h - 0.001]:
            m.box(color, x, y, z + i + 0.0005, w, d, 0.001)
        m.box(color, x, y - d * 0.5, z + h * 0.5, w, 0.003, h)
        m.box("纸", x - 0.025, y - d * 0.5 - 0.0017, z + h * 0.5, w * 0.36, 0.0004, 0.004)

    def keyboard(m, x, y, z, w, d, rows, ma):
        m.box(ma, x, y, z + 0.006, w, d, 0.012, 0.003)
        dx = (w - 0.009) / 16
        dy = (d - 0.008) / rows
        for j in range(rows):
            for i in range(16):
                if j == 0 and i in range(5, 11):
                    continue
                k = 7 if j == 0 and i == 4 else 1
                xx = x - w / 2 + 0.0045 + (i + k / 2) * dx
                yy = y - d / 2 + 0.004 + (j + 0.5) * dy
                m.box(
                    "黑键" if ma != "银" else "机身",
                    xx,
                    yy,
                    z + 0.014,
                    k * dx - 0.0025,
                    dy - 0.0023,
                    0.006,
                    0.001,
                )
                if k == 1:
                    m.box("灰", xx, yy, z + 0.01715, 0.0025, 0.002, 0.0003)

    def desk(student):
        m = Mesh()
        B = m.box
        R = m.rod
        B("白橡木" if not student else "榉木", 0, 0, 0.731, 1.6, 0.78, 0.038, 0.003)
        B("榉木", 0, -0.3905, 0.728, 1.596, 0.0014, 0.023)
        for x in [-0.733, 0.733]:
            for y in [-0.304, 0.304]:
                B("钢架", x, y, 0.37, 0.051, 0.049, 0.684, 0.002)
                B("胶", x, y, 0.019, 0.05, 0.049, 0.031, 0.001)
            B("钢架", x, 0, 0.702, 0.052, 0.679, 0.022)
            B("钢架", x, 0, 0.084, 0.045, 0.613, 0.038)
        B("钢架", 0, 0.285, 0.641, 1.45, 0.045, 0.114, 0.002)
        B("钢架", 0, 0.203, 0.59, 1.39, 0.148, 0.013)
        B("哑白", -0.226, 0.202, 0.616, 0.456, 0.065, 0.039, 0.003)
        B("钢架", -0.519, 0, 0.356, 0.34, 0.56, 0.654, 0.005)
        for j, (h, z) in enumerate([(0.149, 0.588), (0.155, 0.428), (0.29, 0.2)]):
            B("哑白", -0.519, -0.287, z, 0.331, 0.023, h, 0.004)
            B("银", -0.519, -0.31, z + h * 0.23, 0.114, 0.025, 0.012, 0.003)
            if not j:
                R("黑钢", (-0.404, -0.298, z + 0.035), (-0.404, -0.303, z + 0.035), 0.009, 10)
        for a in (-0.5, 0.5):
            R("机身", (a, 0.29, 0.7498), (a, 0.29, 0.751), 0.034, 20)
        if not student:
            for i, x in enumerate([-0.306, 0.294]):
                y = 0.161
                rot = 0.18 if not i else -0.18
                m.place(x, y, 0.75, rot)
                B("黑钢", 0, 0.031, 0.011, 0.238, 0.18, 0.022, 0.004)
                B("黑钢", 0, 0.043, 0.172, 0.053, 0.044, 0.313, 0.006)
                B("机身", 0, 0.041, 0.33, 0.196, 0.058, 0.134, 0.009)
                B("机身", 0, 0, 0.316, 0.591, 0.347 * 0.097, 0.345, 0.005)
                B("边框", 0, -0.018, 0.316, 0.582, 0.007, 0.337, 0.002)
                B("黑键", 0, -0.022, 0.154, 0.584, 0.005, 0.019)
                B("铝", 0, -0.025, 0.155, 0.031, 0.001, 0.0034)
                B("状态蓝", 0.268, -0.025, 0.154, 0.004, 0.001, 0.002)
                for k in range(19):
                    B("边框", (k - 9) * 0.009, 0.017, 0.45, 0.004, 0.002, 0.024)
                m.place(x, y, 1.073, rot)
                screen(m, 0.572, 0.311, i, -0.0219)
                m.place()
                m.cable(
                    "胶",
                    [
                        (x, 0.189, 1.008),
                        (x + 0.04, 0.252, 0.72),
                        (x, 0.296, 0.84),
                        (x * 1.65, 0.29, 0.75),
                    ],
                    0.0032,
                )
                m.cable(
                    "胶",
                    [
                        (x * 1.65, 0.29, 0.718),
                        (x * 1.65, 0.293, 0.51),
                        (0.512, 0.24, 0.48),
                        (0.541, 0.25, 0.444),
                    ],
                    0.0038,
                )
            B("机身", 0.541, 0.017, 0.268, 0.208, 0.459, 0.478, 0.007)
            B("网", 0.541, -0.215, 0.268, 0.193, 0.008, 0.456, 0.003)
            for i in range(37):
                B("黑键", 0.541, -0.221, 0.103 + i * 0.0091, 0.172, 0.006, 0.004)
            for y0 in [0.19, -0.17]:
                B("胶", 0.541, y0, 0.018, 0.17, 0.054, 0.026)
            B("灰", 0.541, -0.222, 0.478, 0.112, 0.004, 0.002)
            B("状态蓝", 0.6, -0.223, 0.462, 0.008, 0.004, 0.005)
            for x in (0.495, 0.522):
                B("银", x, -0.222, 0.461, 0.015, 0.005, 0.007)
            B("织布", 0, -0.19, 0.7515, 0.754, 0.313, 0.003, 0.0006)
            keyboard(m, -0.072, -0.203, 0.753, 0.416, 0.14, 6, "胶")
            m.cable(
                "胶",
                [
                    (-0.099, -0.141, 0.758),
                    (0.056, -0.032, 0.759),
                    (-0.28, 0.052, 0.756),
                    (-0.496, 0.287, 0.754),
                ],
                0.0021,
            )
            m.cable(
                "胶",
                [
                    (0.23, -0.139, 0.758),
                    (0.245, -0.01, 0.76),
                    (0.401, 0.011, 0.76),
                    (0.502, 0.29, 0.755),
                ],
                0.0021,
            )
        else:
            m.place(-0.062, -0.041, 0.75, -0.089)
            B("铝", 0, -0.124, 0.009, 0.354, 0.247, 0.018, 0.004)
            B("灰", 0, -0.184, 0.018, 0.139, 0.079, 0.0018, 0.0006)
            B("铝", 0, -0.184, 0.019, 0.135, 0.075, 0.001)
            keyboard(m, 0, -0.074, 0.012, 0.337, 0.126, 6, "银")
            B("边框", 0, 0, 0.019, 0.29, 0.019, 0.013)
            m.place(-0.062 + sin(0.089) * 0.031, -0.009, 0.875, -0.089, -0.29)
            B("铝", 0, 0, 0, 0.354, 0.01, 0.22, 0.0027)
            B("边框", 0, -0.0055, 0, 0.349, 0.002, 0.215)
            screen(m, 0.338, 0.196, 1, -0.007)
            m.place()
            for j in range(4):
                book(m, 0.526, 0.194, 0.75 + j * 0.034, 0.205, 0.272, 0.034, choose(covers))
            B("纸", 0.495, -0.146, 0.751, 0.273, 0.208, 0.002)
            for i in range(14):
                B(
                    "灰",
                    0.462,
                    -0.218 + i * 0.011,
                    0.75214,
                    0.12 + U(-0.029, 0.008),
                    0.00086,
                    0.00015,
                )
            R("宝蓝", (0.554, -0.207, 0.757), (0.611, -0.107, 0.757), 0.0058)
        # rounded mouse with scroll wheel
        for j in range(11):
            y = -0.196 + (j - 5) * 0.0098
            w = 0.076 * sqrt(1 - ((j - 5) / 5.8) ** 2)
            B("黑键", 0.233, y, 0.765, w, 0.012, 0.032 * sqrt(1 - ((j - 4) / 7.0) ** 2), 0.002)
        B("墨玻", 0.233, -0.172, 0.781, 0.001, 0.052, 0.002)
        B("胶", 0.233, -0.171, 0.784, 0.008, 0.015, 0.007)
        # Coffee mug, rim, contents and curved handle.
        x = 0.566
        y = -0.187 if not student else 0.115
        if student:
            x = -0.495
        R("蓝瓷", (x, y, 0.75), (x, y, 0.853), 0.037, 26, 0.044)
        R("瓷", (x, y, 0.852), (x, y, 0.854), 0.042, 26)
        R("咖啡", (x, y, 0.8535), (x, y, 0.8545), 0.039, 26)
        m.chain(
            "蓝瓷",
            [
                (
                    x + 0.037 + 0.034 * cos(i * pi / 16 - pi / 2),
                    y,
                    0.801 + 0.033 * sin(i * pi / 16 - pi / 2),
                )
                for i in range(17)
            ],
            0.006,
            8,
        )
        m.place(-0.585, -0.119, 0.75, 0.117)
        for k in range(3):
            book(m, k * 0.005, 0, k * 0.023, 0.199, 0.247, 0.023, choose(covers))
        B("浅黄", 0.036, -0.035, 0.0698, 0.072, 0.074, 0.001)
        for i in range(3):
            B("钢蓝", 0.03, -0.044 + i * 0.01, 0.0704, 0.024 + U(-0.01, 0.015), 0.0012, 0.00037)
        R("黑钢", (-0.055, -0.062, 0.075), (-0.048, 0.09, 0.075), 0.005)
        m.place()
        return m.build("实验工作站 · 双屏" if not student else "笔记本电脑 · 学习工位")

    def chair():
        m = Mesh()
        B = m.box
        R = m.rod
        R("黑钢", (0, 0, 0.066), (0, 0, 0.243), 0.045, 14, 0.039)
        R("银", (0, 0, 0.204), (0, 0, 0.399), 0.027, 14)
        for k in range(5):
            m.place(0, 0, 0, k * tau / 5)
            R("黑钢", (0.018, 0, 0.125), (0.298, 0, 0.071), 0.03, 6, 0.018)
            R("黑钢", (0.29, 0, 0.092), (0.29, 0, 0.039), 0.013, 7)
            for s in [-1, 1]:
                R("胶", (0.304, 0.004 * s, 0.033), (0.304, 0.026 * s, 0.033), 0.033, 11)
                R("黑键", (0.304, 0.026 * s, 0.033), (0.304, 0.027 * s, 0.033), 0.015, 9)
        m.place()
        B("黑钢", 0, 0, 0.379, 0.29, 0.245, 0.068, 0.013)
        R("黑钢", (0, 0, 0.39), (0.204, 0.081, 0.345), 0.009, 7)
        B("机身", 0.204, 0.081, 0.345, 0.064, 0.03, 0.017, 0.004)

        def padded(ma, z, w, d, h, corner, y=0):
            vs = []
            fs = []
            for j, (offset, axis) in enumerate(
                [(-h * 0.5, 0.022), (-h * 0.27, 0), (h * 0.29, 0), (h * 0.5, 0.028)]
            ):
                for i in range(24):
                    a = (i // 6) * pi / 2 + (i % 6) * pi / 10
                    xx = cos(a) * (corner - axis) + (w * 0.5 - corner) * (
                        1 if i // 6 in [0, 3] else -1
                    )
                    yy = sin(a) * (corner - axis) + (d * 0.5 - corner) * (
                        1 if i // 6 in [0, 1] else -1
                    )
                    vs.append((xx, y + yy, z + offset))
                    if j > 0:
                        t = i + 24 * j
                        u = (i + 1) % 24 + 24 * j
                        fs.append((t - 24, u - 24, u, t))
            fs.extend([tuple(range(23, -1, -1)), tuple(range(72, 96))])
            m.geom(vs, fs, ma)

        padded("机身", 0.408, 0.509, 0.48, 0.044, 0.072, 0.012)
        padded("软垫", 0.448, 0.517, 0.486, 0.071, 0.071, 0.012)
        for s in [-1, 1]:
            m.chain(
                "机身",
                [(0.17 * s, -0.051, 0.396), (0.269 * s, -0.03, 0.41), (0.287 * s, -0.03, 0.605)],
                0.022,
                8,
            )
            R("黑钢", (0.287 * s, -0.03, 0.587), (0.287 * s, -0.03, 0.668), 0.018, 8)
            B("胶", 0.287 * s, 0.012, 0.674, 0.068, 0.242, 0.032, 0.009)
            m.chain(
                "黑钢",
                [(0.09 * s, -0.106, 0.373), (0.14 * s, -0.245, 0.377), (0.193 * s, -0.268, 0.579)],
                0.021,
            )

        def back(x, t):
            z = 0.51 + 0.53 * t
            width = 0.221 + 0.032 * sin(pi * t) - 0.017 * t + 0.008 * cos(3 * tau * t)
            return (
                x * width,
                -0.211 - 0.107 * t + 0.042 * sin(tau * t) + 0.054 * x * x,
                z - 0.023 * t * x * x,
            )

        for s in [-1, 1]:
            m.chain("机身", [back(s, k / 14) for k in range(15)], 0.017, 8)
        for t in [0, 0.96, 1]:
            m.chain("机身", [back(k / 6, t) for k in range(-6, 7)], 0.015, 7)
        for j in range(14):
            for i in range(8):
                x = i / 4 - 1
                t = j / 14
                m.face(
                    "织布",
                    [
                        back(x, t),
                        back(x, t + 1 / 14),
                        back(x + 0.25, t + 1 / 14),
                        back(x + 0.25, t),
                    ],
                )
        for j in range(33):
            t = (j + 0.5) / 33
            for i in range(8):
                x = i * 0.25 - 1

                def q(x, t):
                    a, b, c = back(x, t)
                    return a, b - 0.002, c

                m.face("边框", [q(x, t), q(x + 0.25, t), q(x + 0.25, t + 0.005), q(x, t + 0.005)])
        for s in [-1, 1]:
            m.chain(
                "黑键",
                [
                    (0, -0.296, 0.407),
                    (0.066 * s, -0.302, 0.606),
                    (0.137 * s, -0.316, 0.755),
                    (0.222 * s, -0.301, 0.853),
                ],
                0.021,
                6,
            )
        B("机身", 0, -0.285, 0.619, 0.277, 0.033, 0.067, 0.008)
        return m.build("人体工学网背椅")

    def server():
        m = Mesh()
        B = m.box
        R = m.rod
        for x in (-0.258, 0.258):
            for y in (-0.405, 0.405):
                R("胶", (x, y, 0), (x, y, 0.058), 0.028, 9)
        B("机身", 0, 0, 1.007, 0.584, 0.945, 1.934, 0.008)
        for x in [-0.265, 0.265]:
            B("黑键", x, -0.476, 1.009, 0.063, 0.045, 1.93, 0.006)
            B("银", x, -0.488, 1.004, 0.006, 0.009, 1.853)
        for s in [-1, 1]:
            B("机身", s * 0.292, 0, 0.998, 0.014, 0.896, 1.767, 0.003)
            B("边框", s * 0.299, 0, 1.6, 0.005, 0.151, 0.021)
            for y in (-0.434, 0.434):
                B("网", s * 0.298, y, 1, 0.004, 0.009, 1.829)
        B("黑键", 0, 0, 1.978, 0.586, 0.951, 0.013)
        for j in range(29):
            B("网", 0, -0.372 + j * 0.026, 1.986, 0.463, 0.012, 0.005)
        B("墨玻", 0, -0.474, 1.003, 0.497, 0.005, 1.783)
        for z in [0.086, 1.931]:
            B("黑钢", 0, -0.481, z, 0.565, 0.037, 0.089, 0.004)
        B("银", 0, -0.501, 1.939, 0.081, 0.002, 0.009)
        for i in range(18):
            z = 0.189 + i * 0.0941
            B("黑钢", 0, -0.482, z, 0.462, 0.017, 0.087, 0.002)
            B("网", 0, -0.494, z, 0.392, 0.01, 0.078)
            if i in (3, 5, 6, 12, 15):
                for j in range(9):
                    x = -0.166 + 0.0415 * j
                    B("黑键", x, -0.5, z, 0.038, 0.005, 0.065)
                    B("边框", x, -0.503, z + 0.002, 0.026, 0.002, 0.039)
                    B("状态绿" if j % 3 else "状态蓝", x, -0.505, z - 0.025, 0.006, 0.002, 0.003)
            elif i in (1, 2, 4, 7, 9, 10, 11, 13, 14, 16):
                for j in range(8):
                    B("黑键", 0, -0.5, z - 0.032 + j * 0.009, 0.38, 0.004, 0.003)
                B("银", 0.148, -0.504, z, 0.054, 0.003, 0.019)
            else:
                B("玻璃", 0, -0.5, z, 0.395, 0.008, 0.067)
                for j in range(8):
                    B("灰", -0.086 + j * 0.021, -0.505, z, 0.013, 0.002, 0.008)
            for s in [-1, 1]:
                B("银", s * 0.213, -0.495, z, 0.008, 0.013, 0.061, 0.001)
                B(
                    choose(["状态绿", "状态黄", "状态蓝"]),
                    s * 0.213,
                    -0.503,
                    z + 0.018,
                    0.008,
                    0.003,
                    0.005,
                )
            B("玻璃", 0, 0.475, z, 0.49, 0.011, 0.07)
        B("黑键", 0.266, -0.501, 1.024, 0.017, 0.031, 0.19, 0.004)
        for i, ma in enumerate(["宝蓝", "宝蓝", "胶", "青", "橙"]):
            m.cable(
                ma,
                [
                    (-0.19 + i * 0.015, -0.505, 1.7),
                    (-0.275, -0.587, 1.5),
                    (-0.176, -0.572, 0.98),
                    (0.067 + i * 0.015, -0.505, 1.13),
                ],
                0.0033,
                5,
            )
        return m.build("科研计算机柜")

    def shelf():
        m = Mesh()
        B = m.box
        for s in (-1, 1):
            B("白橡木", s * 0.458, 0, 0.965, 0.024, 0.33, 1.93, 0.003)
        B("榉木", 0, 0.156, 0.987, 0.914, 0.015, 1.87)
        B("榉木", 0, -0.121, 0.038, 0.9, 0.026, 0.076)
        for j in range(6):
            z = 0.084 + j * 0.365
            B("白橡木", 0, 0, z, 0.907, 0.33, 0.024, 0.002)
            x = -0.43
            while x < 0.39 and j < 5:
                w = U(0.022, 0.058)
                h = U(0.19, 0.303)
                d = U(0.168, 0.225)
                x += w * 0.5
                if j in (1, 3) and x > 0.125:
                    break
                y = -0.15 + U(-0.008, 0.035)
                ma = choose(covers)
                B("纸", x, y + d * 0.5, z + 0.014 + h * 0.5, w - 0.003, d - 0.007, h - 0.004)
                for s in (-1, 1):
                    B(
                        ma,
                        x + s * (w * 0.5 - 0.00085),
                        y + d * 0.5,
                        z + 0.012 + h * 0.5,
                        0.0017,
                        d,
                        h,
                    )
                B(ma, x, y, z + 0.012 + h * 0.5, w, 0.004, h)
                ink = "纸" if ma not in ["米", "白", "橙"] else "藏蓝"
                B(ink, x, y - 0.0024, z + 0.057, w * 0.57, 0.001, 0.013)
                for q in range(4):
                    B(ink, x, y - 0.0024, z + h - 0.024 - q * 0.011, w * U(0.29, 0.8), 0.001, 0.003)
                x += w * 0.5 + 0.0015
            if j == 1:
                for k in range(4):
                    book(
                        m, 0.282, -0.033, z + 0.012 + k * 0.037, 0.235, 0.211, 0.037, choose(covers)
                    )
            if j == 3:
                B("米", 0.294, -0.006, z + 0.097, 0.248, 0.293, 0.173, 0.004)
                B("灰", 0.294, -0.006, z + 0.195, 0.255, 0.299, 0.023, 0.003)
                B("白", 0.294, -0.154, z + 0.105, 0.115, 0.003, 0.041)
                B("黑键", 0.294, -0.159, z + 0.108, 0.064, 0.005, 0.012)
        return m.build("资料柜 · 论文与藏书")

    def arm():
        m = Mesh()
        B = m.box
        R = m.rod
        B("黑钢", 0, 0, 0.012, 0.207, 0.196, 0.024, 0.003)
        for x in (-0.079, 0.079):
            for y in (-0.075, 0.075):
                R("银", (x, y, 0.024), (x, y, 0.028), 0.008, 6)
        R("哑白", (0, 0, 0.023), (0, 0, 0.079), 0.078, 18, 0.071)
        R("黑钢", (0, 0, 0.078), (0, 0, 0.093), 0.074, 18)
        R("哑白", (0, 0, 0.09), (0, 0, 0.162), 0.065, 18, 0.053)
        pts = [(0, 0, 0.151), (-0.119, 0, 0.36), (0.129, 0, 0.476), (0.246, 0, 0.356)]
        for j, (a, b) in enumerate(itertools.pairwise(pts)):
            r = 0.037 - 0.005 * j
            v = V(b) - V(a)
            R("哑白", a, b, r, 14, r * 0.89)
            R("黑钢", V(a) + v * 0.27, V(a) + v * 0.31, r * 1.04, 14)
            R("银", V(a) + v * 0.31, V(a) + v * 0.342, r * 1.04, 14)
            R("机身", V(a) + v * 0.733, V(a) + v * 0.772, r, 14)
        for j, (x, y, z) in enumerate(pts):
            r = 0.059 - j * 0.009
            R("哑白", (x, y - r, z), (x, y + r, z), r, 18)
            for s in (-1, 1):
                R("黑钢", (x, s * r, z), (x, s * (r + 0.003), z), r * 0.868, 16)
                R("青", (x, s * (r + 0.003), z), (x, s * (r + 0.006), z), r * 0.749, 16)
                R("银", (x, s * (r + 0.006), z), (x, s * (r + 0.007), z), r * 0.246, 12)
        m.cable(
            "胶",
            [
                (0, 0.055, 0.101),
                (-0.257, 0.055, 0.416),
                (-0.015, 0.055, 0.54),
                (0.232, 0.034, 0.401),
            ],
            0.0058,
        )
        R("黑钢", (0.246, 0, 0.35), (0.246, 0, 0.318), 0.028, 14)
        B("银", 0.246, 0, 0.299, 0.091, 0.043, 0.032, 0.004)
        for s in (-1, 1):
            B("黑钢", 0.246 + s * 0.031, 0, 0.26, 0.012, 0.031, 0.067, 0.001)
            B("胶", 0.246 + s * 0.024, 0, 0.238, 0.007, 0.029, 0.025)
        return m.build("实验机械臂 · 桌面")

    def robot():
        m = Mesh()
        B = m.box
        R = m.rod
        B("机身", 0, 0, 0.151, 0.422, 0.484, 0.119, 0.012)
        B("哑白", 0, 0, 0.22, 0.452, 0.504, 0.076, 0.008)
        for s in (-1, 1):
            for y in (-0.151, 0.151):
                R("胶", (s * 0.172, y, 0.096), (s * 0.244, y, 0.096), 0.096, 18)
                R("黑钢", (s * 0.245, y, 0.096), (s * 0.25, y, 0.096), 0.074, 16)
                R("银", (s * 0.251, y, 0.096), (s * 0.254, y, 0.096), 0.048, 16)
                R("机身", (s * 0.254, y, 0.096), (s * 0.259, y, 0.096), 0.028, 16)
                for j in range(18):
                    a = j * tau / 18
                    R(
                        "胶",
                        (s * 0.176, y + 0.094 * cos(a), 0.096 + 0.094 * sin(a)),
                        (s * 0.239, y + 0.094 * cos(a), 0.096 + 0.094 * sin(a)),
                        0.004,
                        5,
                    )
            B("青", s * 0.227, 0, 0.219, 0.005, 0.362, 0.029)
            B("黑钢", 0, 0.254 * s, 0.209, 0.397, 0.023, 0.045, 0.005)
            for x in (-0.131, 0.131):
                R("黑键", (x, 0.264 * s, 0.206), (x, 0.273 * s, 0.206), 0.018, 12)
                R("玻璃", (x, 0.273 * s, 0.206), (x, 0.275 * s, 0.206), 0.013, 12)
            for y in (-0.202, 0.2):
                R("银", (s * 0.183, y, 0.248), (s * 0.183, y, 0.351), 0.011, 9)
        B("黑钢", 0, 0, 0.349, 0.403, 0.447, 0.02, 0.004)
        B("铝", 0, 0.093, 0.398, 0.285, 0.172, 0.086, 0.005)
        for j in range(14):
            B("黑钢", -0.091 + j * 0.013, 0.008, 0.393, 0.006, 0.007, 0.045)
        for z, r, ma, h in [
            (0.36, 0.079, "机身", 0.034),
            (0.394, 0.074, "朱", 0.008),
            (0.402, 0.068, "墨玻", 0.049),
            (0.451, 0.075, "黑键", 0.015),
            (0.466, 0.067, "青", 0.003),
        ]:
            R(ma, (0, -0.129, z), (0, -0.129, z + h), r, 20)
        R("银", (0, 0.124, 0.432), (0, 0.124, 0.684), 0.019, 12)
        B("机身", 0, 0.124, 0.68, 0.22, 0.044, 0.048, 0.006)
        for x in [-0.079, 0, 0.079]:
            R("黑键", (x, 0.104, 0.68), (x, 0.097, 0.68), 0.019, 12)
            R("玻璃", (x, 0.097, 0.68), (x, 0.095, 0.68), 0.013, 12)
        B("状态绿", 0.043, 0.1, 0.68, 0.007, 0.009, 0.005)
        R("浅黄", (0.145, -0.127, 0.359), (0.145, -0.127, 0.372), 0.028, 12)
        R("朱", (0.145, -0.127, 0.372), (0.145, -0.127, 0.397), 0.019, 12)
        m.cable(
            "胶",
            [
                (0.058, 0.147, 0.679),
                (0.116, 0.14, 0.596),
                (0.055, 0.128, 0.439),
                (0.137, 0.139, 0.427),
            ],
            0.004,
        )
        return m.build("自主移动机器人 · 视觉传感平台")

    return {
        k: [v]
        for k, v in [
            ("research", desk(False)),
            ("student", desk(True)),
            ("chair", chair()),
            ("server", server()),
            ("bookshelf", shelf()),
            ("arm", arm()),
            ("robot", robot()),
        ]
    }
