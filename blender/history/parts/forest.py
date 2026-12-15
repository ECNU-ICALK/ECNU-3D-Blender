"""丽娃河与中北校园的乔木。于已有场景调用 upgrade_forest()，保留种植点、旋转及实例。"""

import random
import time
from math import cos, pi, sin, sqrt, tau

import bpy
import numpy as np
from mathutils import Vector as V

_UP = V((0.0, 0.0, 1.0))
_X = V((1.0, 0.0, 0.0))
_KIND = ("香樟", "悬铃木", "榉树", "银杏", "水杉", "垂柳", "枫香")
# 每片叶以叶柄处为原点。长轴顺枝，横轴沿叶脉展开。细叶沿中脉对折。
_LAMINA = (
    ((0, 0), (0.27, -0.31), (0.63, -0.34), (1, 0), (0.63, 0.34), (0.27, 0.31)),
    (
        (0, 0),
        (0.25, -0.42),
        (0.37, -0.23),
        (0.65, -0.46),
        (0.61, -0.15),
        (1, 0),
        (0.61, 0.15),
        (0.65, 0.46),
        (0.37, 0.23),
        (0.25, 0.42),
    ),
    ((0, 0), (0.33, -0.31), (0.59, -0.22), (1, 0), (0.64, 0.23), (0.37, 0.31)),
    (
        (0, 0),
        (0.61, -0.54),
        (0.94, -0.31),
        (1, -0.09),
        (0.73, 0),
        (1, 0.09),
        (0.95, 0.35),
        (0.59, 0.53),
    ),
    ((0, 0), (0.50, -0.15), (1, 0), (0.50, 0.15)),
    ((0, 0), (0.36, -0.102), (1, 0), (0.36, 0.102)),
    (
        (0.05, 0),
        (0.12, -0.32),
        (0.4, -0.21),
        (0.68, -0.51),
        (0.62, -0.15),
        (1, 0),
        (0.62, 0.15),
        (0.68, 0.51),
        (0.4, 0.21),
        (0.12, 0.32),
    ),
)


def _side(b):
    return V((cos(b), sin(b), 0))


def _p(b, r, z):
    return V((cos(b) * r, sin(b) * r, z))


def _rgb(s):
    return tuple((int(s[i : i + 2], 16) / 255.0) ** 2.2 for i in (0, 2, 4)) + (1.0,)


def _bark(k):
    # 悬铃木大片剥落的浅皮，其余树种用纵向纹理
    shades = (
        ("4e4538", "71634f", "978773"),
        ("60583f", "908169", "cabfaa"),
        ("54483d", "736557", "918272"),
        ("5a5042", "7d6a52", "9f9079"),
        ("473126", "74503d", "946849"),
        ("40352a", "614f3d", "7c6954"),
        ("49382d", "665143", "957763"),
    )[k]
    name = _KIND[k] + " · 树皮"
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.diffuse_color = _rgb(shades[1])
    t = m.node_tree
    link = t.links.new
    bs = t.nodes.get("Principled BSDF")
    bs.inputs["Roughness"].default_value = 0.93

    def add(n, x, y):
        o = t.nodes.new(n)
        o.location = x, y
        return o

    tc = add("ShaderNodeTexCoord", -1100, 130)
    xyz = add("ShaderNodeVectorMath", -900, 130)
    xyz.operation = "MULTIPLY"
    xyz.inputs[1].default_value = (1.0, 1.0, 0.83 if k == 1 else 0.23)
    link(tc.outputs["Object"], xyz.inputs[0])
    noise = add("ShaderNodeTexNoise", -660, 230)
    noise.inputs["Scale"].default_value = 4.5 if k == 1 else 13.0
    noise.inputs["Detail"].default_value = 3.5
    noise.inputs["Roughness"].default_value = 0.65
    link(xyz.outputs[0], noise.inputs["Vector"])
    ramp = add("ShaderNodeValToRGB", -405, 290).color_ramp
    ramp.elements.new(0.5)
    for e, h, x in zip(
        ramp.elements, shades, (0.34, 0.459, 0.565) if k == 1 else (0.31, 0.49, 0.68)
    ):
        e.position = x
        e.color = _rgb(h)
    if k == 1:
        ramp.interpolation = "CONSTANT"
    rn = next(n for n in t.nodes if n.type == "VALTORGB")
    link(noise.outputs["Fac"], rn.inputs[0])
    link(rn.outputs[0], bs.inputs["Base Color"])
    fine = add("ShaderNodeTexNoise", -620, -80)
    fine.inputs["Scale"].default_value = 33.0
    fine.inputs["Detail"].default_value = 4.0
    link(xyz.outputs[0], fine.inputs["Vector"])
    bump = add("ShaderNodeBump", -350, -90)
    bump.inputs["Strength"].default_value = 0.46
    bump.inputs["Distance"].default_value = 0.021 if k == 1 else 0.045
    link(fine.outputs["Fac"], bump.inputs["Height"])
    link(bump.outputs["Normal"], bs.inputs["Normal"])
    return m


class _Batch:
    def __init__(self, k):
        self.v = []
        self.f = []
        self.m = []
        self.k = k

    def face(self, verts, m):
        n = len(self.v)
        self.v.extend(verts)
        self.f.append(tuple(range(n, len(self.v))))
        self.m.append(m)

    def tube(self, pts, radii, n=5, fluting=0):
        last = len(self.v)
        u = _X
        for j, (p, r) in enumerate(zip(pts, radii)):
            vec = (pts[min(j + 1, len(pts) - 1)] - pts[max(j - 1, 0)]).normalized()
            if abs(vec.dot(u)) > 0.999:
                u = vec.orthogonal().normalized()
            v = vec.cross(u).normalized()
            u = v.cross(vec).normalized()
            base = len(self.v)
            for h in range(n):
                a = tau * h / n
                rr = r * (1 + fluting * (0.6 * cos(5 * a + j * 0.16) + 0.4 * sin(9 * a - j * 0.25)))
                self.v.append(tuple(p + (u * cos(a) + v * sin(a)) * rr))
            if j:
                for h in range(n):
                    i = (h + 1) % n
                    self.f.append((last + h, last + i, base + i, base + h))
                self.m.extend([0] * n)
            last = base
        if radii[-1] > 0.022:
            self.f.append(tuple(range(last, last + n)))
            self.m.append(0)

    def bake(self, name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.v, [], self.f, shade_flat=True)
        mesh.materials.append(_bark(self.k))
        for i in range(1, 6):
            mesh.materials.append(bpy.data.materials[_KIND[self.k] + " · " + str(i)])
        mats = np.asarray(self.m, dtype=np.int32)
        mesh.polygons.foreach_set("material_index", mats)
        mesh.polygons.foreach_set("use_smooth", mats == 0)
        mesh.update()
        return mesh


class _Tree:
    def __init__(self, k, seed, mode):
        self.k = k
        self.seed = seed
        self.rs = random.Random(seed)
        self.u = self.rs.uniform
        self.shape = random.Random(seed + 581).uniform
        self.dry = random.Random(seed + 23).uniform
        self.preview = random.Random(seed - 57).uniform
        self.city = mode == "远景"
        self.bush = mode == "地被"
        self.hi = _Batch(k)
        self.lo = _Batch(k)
        self.phase = self.shape(-pi, pi)
        self.spin = self.shape(-0.28, 0.28)

    def wood(self, points, radii, n, preview=0, flute=0):
        self.hi.tube(points, radii, n if not self.city else min(n, 5), flute)
        if preview:
            self.lo.tube(points, radii, preview, flute)

    def trunk(self, h, rad):
        s = self.shape
        phase = self.phase
        k = self.k
        lean = s(0.09, 0.56) if k != 4 else s(0.025, 0.115)

        def path(t):
            return _p(phase, lean * t, h * t) + _p(
                phase + 1.5, 0.16 * t * sin(t * 5 + phase) if k != 4 else 0.02 * t, h * 0.0
            )

        knots = [-0.18 / h, 0.014, 0.045, 0.11, 0.23, 0.41, 0.58, 0.73, 0.88, 1.0]
        rs = [rad * w for w in (1.68, 1.38, 1.11, 1.02, 0.978, 0.926, 0.86, 0.75, 0.68, 0.58)]
        if k in (3, 4):
            rs = [r * max(0.035, 1.01 - max(t, 0) ** 1.56) for t, r in zip(knots, rs)]
        self.wood([path(t) for t in knots], rs, 17, 0, 0.125)
        steps = [0, 2, 6, 9]
        self.lo.tube(
            [path(knots[i]) for i in steps], [rs[i] for i in steps], 4 if self.city else 6, 0.08
        )
        if not self.city:
            roots = 8 if k != 4 else 6
            for j in range(roots):
                a = phase + tau * (j + s(-0.27, 0.27)) / roots
                w = rad * s(0.35, 0.65)
                dist = rad * s(3.15, 5.2)
                q = [
                    _p(a, rad * 0.6, s(0.38, 0.71)),
                    _p(a, rad * 1.04, 0.181),
                    _p(a + 0.13, rad * 1.85, 0.058),
                    _p(a + s(-0.17, 0.17), dist, -0.076),
                ]
                self.wood(q, [w * 0.71, w, w * 0.51, 0.025], 8, 0, 0.13)
                if j % 2 == 0:
                    self.lo.tube([q[0], q[2], q[3]], [w, 0.45 * w, 0.015], 3)
            for j in range(2 if k != 4 else 6):
                t = s(0.26, 0.79)
                a = s(0, tau)
                p = path(t)
                r = rad * (1 - 0.42 * t)
                self.hi.tube(
                    [p, _p(a, r, 0.075) + p, _p(a, r * 1.28, 0.107) + p],
                    [r * 0.52, r * 0.39, r * 0.33],
                    9,
                    0.1,
                )
        return path

    def leaf(self, p, a, L, slope, index, kind=None):
        k = self.k if kind is None else kind
        u = self.u
        x, y, z = p
        ca, sa = cos(a), sin(a)
        co, si = cos(slope), sin(slope)
        dx, dy, dz = ca * co * L, sa * co * L, si * L
        roll = u(-1.0, 1.0)
        C, S = cos(roll), sin(roll)
        W = L * u(0.78, 1.16)
        ex, ey, ez = (-sa * C - ca * si * S) * W, (ca * C - sa * si * S) * W, co * S * W
        # 统计叶廓只在切近时参与着色，以平面叶与少量中脉折叶控制全校渲染成本
        blade = self.hi
        offset = len(blade.v)
        blade.v.extend(
            (x + f * dx + b * ex, y + f * dy + b * ey, z + f * dz + b * ez) for f, b in _LAMINA[k]
        )
        end = len(blade.v)
        if k in (0, 2, 4, 5) and not self.city and u(0, 1) < 0.42:
            mid = (offset + end) // 2
            x, y, z = blade.v[mid - 1]
            blade.v[mid - 1] = (x, y, z + L * 0.067)
            x, y, z = blade.v[mid + 1]
            blade.v[mid + 1] = (x, y, z + L * 0.067)
            blade.f.extend((tuple(range(offset, mid + 1)), tuple(range(mid, end)) + (offset,)))
            blade.m.extend((index, index))
        else:
            blade.f.append(tuple(range(offset, end)))
            blade.m.append(index)

    def crown_lite(self, p, w, h, num, shade, vertical=False):
        # 围绕细枝而生的带棱叶簇，保留树冠间隙和不规则外轮廓
        u = self.preview
        for i in range(num):
            a = u(-pi, pi)
            v = _p(a, w * u(0.71, 1.15), h * u(-0.3, 1.0)) if not vertical else _p(a, w * 0.3, -h)
            b = _p(a + 1.58, w * u(0.39, 0.76), h * u(-0.26, 0.26) if not vertical else 0.01)
            c = p + _p(a + 1.38, w * u(-0.34, 0.34), h * u(-0.35, 0.26))
            d = c + v * 0.46
            m = max(1, min(5, round(shade + u(-1.04, 1.28))))
            self.lo.face((c - 0.6 * v, d - b, d + v * 0.74, d + b), m)
            if not self.city and not self.bush:
                e = d + _p(a - 0.77, w * 0.41, h * 0.59)
                self.lo.face((d - b, e, d + v * 0.74), min(5, m + 1))

    def spray(self, b, angle, grade, size, count, light):
        # 末枝与侧叶，一条着叶轴上有交互变化的侧枝，避免随机悬浮的叶片。
        u = self.u
        k = self.k
        d = _p(angle, size, grade * size)
        e = b + d
        elbow = b + d * 0.47 + _p(angle + 1.53, size * u(-0.19, 0.19), u(-0.09, 0.06) * size)
        if not self.city:
            self.hi.tube((b, elbow, e), [0.009 * size, 0.006 * size, 0.0018], 3)
        for j in range(count):
            q = (j + u(0.09, 0.91)) / count
            t = 0.035 + q * 0.965
            o = b.lerp(elbow, 2 * t) if t < 0.5 else elbow.lerp(e, (t - 0.5) * 2)
            a = angle + (1 if j % 2 else -1) * u(0.34, 1.77) + q * 0.33
            ll = (0.218, 0.253, 0.209, 0.189, 0.144, 0.202, 0.232)[k]
            L = ll * u(0.66, 1.32) * (1.74 if self.city else (0.35 if self.bush else 1))
            if q > 0.86:
                L *= 0.81
            m = min(5, max(1, round(light + q * 0.57 + u(-1.24, 1.1))))
            self.leaf(o, a, L, u(-0.89, 0.66) + grade * 0.27, m)

    def tassel(self, p, a, light):
        u = self.u
        length = min(u(1.71, 4.56), max(0.76, p.z - 0.37))
        knots = 8
        v = _p(a, u(0.32, 0.78), -0.1)
        points = [p]
        for j in range(1, knots + 1):
            t = j / knots
            points.append(
                p
                + v * (1 - (1 - t) ** 3)
                + _p(a + 1.48, 0.083 * sin(t * 7), -length * (0.57 * t + 0.43 * t * t))
            )
        self.hi.tube(points, [0.009 * (1 - 0.86 * j / knots) for j in range(knots + 1)], 3)
        for i in range(knots):
            start, end = points[i : i + 2]
            if i % 2 == 0:
                self.crown_lite(end, 0.25, length * 0.208, 1, light, True)
            for j in range(7):
                b = start.lerp(end, (j + u(0.04, 0.96)) / 7.0)
                self.leaf(
                    b,
                    a + j * 2.4 + u(-0.28, 0.28),
                    u(0.166, 0.306),
                    u(-1.42, -0.37),
                    max(1, min(5, round(u(-1.3, 1.26) + light))),
                )

    def broad(self):
        k = self.k
        s = self.shape
        rad = (0.265, 0.307, 0.217, 0.192, 0.158, 0.294, 0.212)[k] * s(0.9, 1.1)
        h = (
            (3.0, 4.26),
            (2.8, 3.7),
            (3.0, 3.97),
            (8.58, 9.47),
            (9, 10),
            (2.63, 3.24),
            (4.04, 5.53),
        )[k]
        ht = s(*h)
        trunk = self.trunk(ht, rad)
        n = 9 if k != 3 else 12
        if self.city:
            n = 7
        spread = s(0.89, 1.14)
        for j in range(n):
            f = (j + 0.25) / n
            a = j * 2.39996 + s(-0.35, 0.35) + self.phase
            t = 0.59 + 0.41 * j / (n - 1) if k != 3 else 0.273 + 0.655 * f
            p = trunk(t)
            z = (
                (4.93, 5.17, 5.0, 5, 5, 4.87, 4.91)[k]
                + f * (3.8 if k != 5 else 2.28)
                + s(-0.52, 0.52)
            )
            r = (
                (3.14, 3.31, 3.16, 2.8, 2, 3.33, 2.91)[k]
                * sqrt(max(0.09, 1 - f * f))
                * spread
                * s(0.82, 1.12)
            )
            if k == 3:
                r = 2.13 * (1.0 - 0.66 * f) * spread
                z = p.z + s(1.24, 1.89)
            if k == 6:
                r *= 1.0 - 0.48 * f
            aim = _p(a, r, z) + _p(self.phase, f * 0.36, 0)
            axis = aim - p
            bend = s(0.05, 0.27)
            mid = (
                p
                + axis * 0.46
                + _p(a + pi / 2, s(-0.61, 0.61), r * bend * (-1 if k in (2, 3) else 1))
            )
            joint = p + axis * 0.73 + _p(a + pi / 2, s(-0.31, 0.31), s(-0.24, 0.39))
            stem = rad * s(0.4, 0.57) * (1 - 0.26 * f) * (1.0 if k != 3 else 0.72)
            self.wood([p, mid, joint, aim], [stem, stem * 0.72, stem * 0.45, 0.029], 8, 3, 0.082)
            m = 4 if self.city or k == 3 else 5
            for i in range(m):
                b = a + (i - m / 2) * 1.21 + s(-0.48, 0.48)
                c = mid.lerp(joint, 0.43) if i == 0 else joint.lerp(aim, (i - 1) / (m - 2))
                w = s(0.81, 1.38) if k != 3 else s(0.44, 0.92)
                e = c + _p(b, w, s(-0.29, 0.93) + (0 if k != 2 else 0.41))
                q = c.lerp(e, 0.54) + _p(b + pi / 2, s(-0.28, 0.28), s(-0.18, 0.28))
                self.wood([c, q, e], [stem * 0.36, 0.028, 0.014], 5, 0)
                if not self.city:
                    self.lo.tube([c, e], [stem * 0.34, 0.013], 3)
                tips = 3 if self.city else 4
                for l in range(tips):
                    ab = b + l * 2.41 + s(-0.43, 0.43)
                    start = q.lerp(e, (l + 0.37) / tips)
                    o = start + _p(ab, s(0.32, 0.9) * (0.64 if k == 3 else 1.0), s(-0.49, 0.69))
                    self.hi.tube([start, o], [0.019, 0.006], 4)
                    light = min(4.22, max(1.71, 2.25 + 0.31 * (o.z - 5.0) + s(-0.66, 0.69)))
                    self.crown_lite(
                        o, 0.81 if k != 3 else 0.657, 0.77, 2 if self.city else 6, light
                    )
                    for p2 in range(3 if self.city else 5):
                        self.spray(
                            o,
                            ab + 2.408 * p2 + s(-0.44, 0.44),
                            s(-0.46, 0.98),
                            s(0.36, 0.91) * (0.76 if k == 3 else 1.0),
                            10 if self.city else 19,
                            light,
                        )
                    if k == 5:
                        self.tassel(o, ab, light + 0.34)
                        if l % 3 == 0:
                            self.tassel(o, ab + pi * 0.5, light)

    def redwood(self):
        s = self.shape
        u = self.u
        height = s(9.44, 10.4)
        trunk = self.trunk(height, s(0.164, 0.203))
        n = 59 if not self.city else 41
        scale = s(0.88, 1.1)
        for i in range(n):
            f = (i + 0.4) / n
            start = trunk(0.176 + 0.81 * f)
            a = self.phase + i * 2.39996 + s(-0.31, 0.31)
            r = (1.62 * (1 - f) ** 0.72 + 0.035) * s(0.77, 1.19) * scale
            end = start + _p(a, r, 0.14 + 0.38 * f + s(-0.24, 0.37))
            midpoint = start.lerp(end, 0.6) + _p(a + 1.57, s(-0.12, 0.12), -0.18 * (1 - f))
            radius = 0.036 * (1.0 - f * 0.77)
            self.hi.tube([start, midpoint, end], [radius, 0.61 * radius, 0.006], 5)
            if not self.city:
                self.lo.tube([start, end], [radius, 0.004], 3)
            for h in range(6 if not self.city else 4):
                t = (h + 0.56) / (6 if not self.city else 4)
                o = (
                    start.lerp(midpoint, t / 0.6)
                    if t < 0.6
                    else midpoint.lerp(end, (t - 0.6) / 0.4)
                )
                light = 2.23 + f * 0.97 + t * 0.38 + s(-0.5, 0.66)
                sc = 1.0 - 0.7 * f
                self.crown_lite(o, sc * 0.66, sc * 0.53, 2 if self.city else 3, light)
                for sign in (-1, 1):
                    alpha = a + sign * s(0.49, 1.24)
                    length = (s(0.39, 0.79) * sc + 0.039) * (1.28 - 0.61 * t)
                    e = o + _p(alpha, length, length * s(0.19, 0.98))
                    if not self.city:
                        self.hi.tube([o, e], [0.008, 0.001], 3)
                    ct = 8 if self.city else 18
                    for j in range(ct):
                        rj = (j + u(0.05, 0.95)) / ct
                        p = o.lerp(e, rj)
                        ang = alpha + (1 if j % 2 else -1) * u(0.45, 1.66)
                        tint = max(1, min(5, round(light + u(-1.18, 1.22))))
                        self.leaf(
                            p,
                            ang,
                            u(0.185, 0.345)
                            * (0.29 + sc * 0.85)
                            * (1.0 - rj * 0.42)
                            * (1.42 if self.city else 1),
                            u(-0.6, 0.91),
                            tint,
                        )

    def bushy(self):
        s = self.shape
        for i in range(15):
            a = i * 2.4 + s(-0.32, 0.32)
            o = _p(a, 0.021, -0.012)
            p = _p(a, s(0.12, 0.41), s(0.21, 0.64))
            self.hi.tube([o, p], [0.011, 0.006], 4)
            self.crown_lite(p, 0.341, 0.36, 4, 2.94)
            for j in range(6):
                self.spray(p, a + j * 2.399, s(-0.61, 1.19), s(0.137, 0.274), 16, 2.67)

    def create(self):
        if self.bush:
            self.bushy()
        elif self.k == 4:
            self.redwood()
        else:
            self.broad()
        return self


def _wire_variants(g, render, proxy):
    # Geometry to Instance 保留树源的链接数据，每个种植点按其序号选株型。
    one = next(n for n in g.nodes if n.type == "INSTANCE_ON_POINTS")
    sw = next(n for n in g.nodes if n.type == "SWITCH")
    index = g.nodes.new("GeometryNodeInputIndex")
    index.location = (-113, 254)
    g.links.new(index.outputs[0], one.inputs["Instance Index"])
    one.inputs["Pick Instance"].default_value = True
    for i, node in enumerate((render, proxy)):
        inp = sw.inputs["False" if i == 0 else "True"]
        old = inp.links[0].from_node
        old.location = (-1100, 100 - i * 627)
        src = g.nodes.new("GeometryNodeObjectInfo")
        src.location = (-1100, -196 - i * 627)
        src.inputs["Object"].default_value = node
        inst = g.nodes.new("GeometryNodeGeometryToInstance")
        inst.location = (-814, 32 - i * 627)
        g.links.new(old.outputs["Geometry"], inst.inputs[0])
        g.links.new(src.outputs["Geometry"], inst.inputs[0])
        g.links.new(inst.outputs[0], inp)


def upgrade_forest():
    """对已有种植批次作原位替换。可在 Blender 中独立运行，不写文件。"""
    scene = bpy.context.scene
    if scene.get("林木版本") == "2026-12_2":
        return
    then = time.time()
    objs = [o for o in scene.objects if "种植数量" in o]
    assets = bpy.data.collections.get("10  植物原型  ·  实例源")
    if assets is None or not objs:
        raise ValueError(
            "请先打开 ecnu-01-campus.blend。此例需使用初版校园的种植点和树木原型集合。"
        )
    seen = {}
    surface = {}
    stats = [0, 0, 0, 0]
    ntrees = 0
    total = 0
    for o in sorted(objs, key=lambda q: q.name):
        groups = [m.node_group for m in o.modifiers if m.type == "NODES"]
        if not groups:
            continue
        group = groups[0]
        switch = next((n for n in group.nodes if n.type == "SWITCH"), None)
        if switch is None:
            continue
        src, pr = [
            switch.inputs[b].links[0].from_node.inputs["Object"].default_value
            for b in ("False", "True")
        ]
        tag = src.name
        item = tag.split(" · ")[1]
        k = next((i for i, x in enumerate(_KIND) if x in tag), None)
        if k is None:
            continue
        total += len(o.data.vertices)
        if item == "乔木":
            ntrees += len(o.data.vertices)
        if tag not in seen:
            variants = []
            for j in range(2 if item == "乔木" else 1):
                seed = (
                    40105
                    + k * 719
                    + int(".001" in tag) * 843
                    + j * 209
                    + (19 if item == "地被" else 0)
                )
                tree = _Tree(k, seed, item).create()
                if j:
                    mark = " · 异型"
                    # 使用实际网格创建副本，以保持外部对象对主原型的引用。
                    primary = src.copy()
                    lite = pr.copy()
                    for base, node in ((src, primary), (pr, lite)):
                        node.name = base.name + mark
                        assets.objects.link(node)
                else:
                    primary = src
                    lite = pr
                for node, batch in ((primary, tree.hi), (lite, tree.lo)):
                    prev = node.data
                    new = batch.bake(node.name + " • 叶枝")
                    node.data = new
                    if prev.users == 0:
                        bpy.data.meshes.remove(prev)
                    node["树种"] = _KIND[k]
                    node["生长形态编号"] = seed
                variants.append((primary, lite))
                stats[0] += len(tree.hi.v)
                stats[1] += len(tree.hi.f)
                stats[2] += len(tree.lo.v)
                stats[3] += len(tree.lo.f)
                print(
                    "  林木",
                    primary.name,
                    len(tree.hi.v),
                    len(tree.hi.f),
                    len(tree.lo.f),
                    "%.1fs" % (time.time() - then),
                    flush=True,
                )
                del tree
            seen[tag] = variants
        if len(seen[tag]) > 1:
            _wire_variants(group, *seen[tag][1])
        surface[tag] = surface.get(tag, 0) + len(o.data.vertices)
    if not ntrees:
        raise ValueError("未找到可更新的校园乔木实例，请核对基础工程。")
    scene["林木版本"] = "2026-12_2"
    scene["全校乔木原型数"] = sum(len(v) for key, v in seen.items() if "乔木" in key)
    print(
        "FOREST OK",
        len(objs),
        "batches",
        total,
        "points",
        ntrees,
        "campus trees",
        sum(map(len, seen.values())),
        "templates. Render / preview verts and faces:",
        stats,
        "%.1fs" % (time.time() - then),
        flush=True,
    )
    return stats
