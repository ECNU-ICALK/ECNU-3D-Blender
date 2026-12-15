# SPDX-License-Identifier: MIT
"""Blender 4.5 LTS. Build or independently verify the walk project."""

import bisect
import json
import math
import sys
from math import atan2, cos, degrees, hypot, pi, radians, sin
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from route_io import save_copy  # noqa: E402

scene = bpy.context.scene
isverify = "verify" in sys.argv[sys.argv.index("--") + 1 :]
src = Path(__file__).resolve().parents[1] / "walk/route.json"
pts = json.loads(src.read_text(encoding="utf-8"))
S = [0.0]
turn = []
for a, b in zip(pts, pts[1:]):
    dx, dy = b[0] - a[0], b[1] - a[1]
    S.append(S[-1] + hypot(dx, dy))
    heading = atan2(dy, dx) - pi / 2
    if turn:
        heading = turn[-1] + math.remainder(heading - turn[-1], 2 * pi)
    turn.append(heading)
start = 80
fps = scene.render.fps / scene.render.fps_base
end = start + round(S[-1] * fps / 3.6)
assert fps == 24 and end == 4842 and len(S) == 46
spacing = S[-1] / (end - start)


def fr(i):
    return start + round(S[i] / spacing)


def clamp(t):
    return min(1, max(0, t))


def ease(t):
    v = clamp(t)
    return v * v * (3.0 - 2.0 * v)


def blend(y, pts):
    for (u, a), (v, b) in zip(pts, pts[1:]):
        if y <= v:
            return a + (b - a) * ease((y - u) / (v - u))
    return pts[-1][1]


def flight(u):
    count = (u + 0.14) / 0.405
    if count <= 0:
        return 0.0
    if count >= 12:
        return 12.0
    n = math.floor(count)
    return n + ease((count - n) * 0.405 / 0.28)


c = cos(0.2613)
s = sin(0.2613)


def floor(x, y):
    if -187 < x < -154 and 47 < y < 73:
        dx = x + 159.629
        dy = y - 63.292
        lateral = abs(dy * c - dx * s)
        u = -dx * c - dy * s
        if -0.18 <= u <= 21.56 and lateral < (4.32 if u < 14.59 else 9.86):
            return 0.056 + 0.1465 * (flight(u - 0.022) + flight(u - 6.402))
    for cx, cy, a, b, half_span, h in (
        (212.41061315401484, 36.30889797820651, 0.9601113410066071, 0.27961797665832333, 10.18, 0.58),
        (42.083, -10.3725, 0.9781432623534537, 0.20793210024559117, 18.35, 1.065),
    ):
        dx = x - cx
        dy = y - cy
        if abs(dx) > half_span + 6 or abs(dy) > 12:
            continue
        u = abs(dx * a + dy * b)
        v = abs(dy * a - dx * b)
        if u > half_span + 0.22 or v > 4.18:
            continue
        return max(0.065, 0.061 + h * max(0, 1 - u * u / (half_span * half_span))) + 0.117 * ease(
            (v - 2.72) / 0.24
        ) * ease((half_span + 0.22 - u) / 0.44)
    return 0.065


def xy(m):
    m = max(0, min(S[-1], m))
    i = max(0, min(len(pts) - 2, bisect.bisect_right(S, m) - 1))
    q = (m - S[i]) / (S[i + 1] - S[i])
    return tuple(pts[i][j] * (1 - q) + pts[i + 1][j] * q for j in (0, 1))


# Camera at eye height measured over the walking surface. Short spatial averaging
# at the last two flights prevents the heading from pitching on every individual tread.
def eye(m):
    x, y = xy(m)
    z = floor(x, y)
    if S[40] - 1 < m < S[43] + 1:
        z = (
            sum(
                w * floor(*xy(m + d * 0.055))
                for d, w in zip(range(-6, 7), (1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1))
            )
            / 49
        )
    return x, y, 1.62 + z


# Blend unwrapped tangents by distance. Forward gaze leads a turn slightly.
def angle(m):
    yaw = turn[0]
    for i in range(1, len(turn)):
        diff = turn[i] - turn[i - 1]
        w = 4.4 + min(4.8, abs(diff) * 2.9)
        yaw += diff * ease((m - S[i] + w + 1.18) / (w * 2))
    # The camera looks up at the gate and the Science Building, then levels at the glass doors.
    pitch = blend(
        m,
        [
            (0, 11.8),
            (8, 14),
            (19, 9.5),
            (27, 3.2),
            (43, 2.55),
            (116, 2.75),
            (153, 4.7),
            (190, 2.4),
            (208, 4.2),
            (223, 1.6),
            (264, 2.7),
            (307, 5),
            (338, 2.5),
            (383, 2.0),
            (394, 3.68),
            (415, 1.15),
            (450, 1),
            (481, 2.9),
            (554, 3.3),
            (582, 4.42),
            (641, 6.5),
            (666, 7.85),
            (676, 12.9),
            (685, 15.2),
            (694, 13.4),
            (700, 11.1),
            (706, 3.6),
            (711, 0.9),
            (S[-1], 0.25),
        ],
    )
    return pi / 2 + radians(pitch), 0.0, yaw


def check_dependencies():
    missing = bpy.utils.blend_paths(absolute=True, packed=False)
    assert not missing, missing
    assert len(bpy.data.scenes) == 6
    assert all(o.packed_file for o in bpy.data.images if o.source == "FILE")
    print("ASSETS", missing, bpy.ops.file.report_missing_files())


def check_saved():
    assert scene.frame_current == start and scene.camera.name.startswith("80")
    assert scene.frame_start == 1 and scene.frame_end == end
    assert (
        scene.use_preview_range and scene.frame_preview_start == start and scene.frame_preview_end == end
    )
    camera = scene.camera
    assert set(range(61, 74)).issubset(set(m.frame for m in scene.timeline_markers if m.camera))
    old = [(m.frame, m.camera) for m in scene.timeline_markers if m.frame < start and m.camera]
    assert len(old) == 50
    for k, o in old:
        scene.frame_set(k)
        assert scene.camera == o
    for k in (start, fr(2), fr(4), fr(9), fr(27), fr(38), fr(40), fr(42), end):
        scene.frame_set(k)
        assert scene.camera == camera
        assert (Vector(eye((k - start) * spacing)) - camera.location).length < 0.0003
        fwd = -camera.matrix_world.to_3x3().col[2]
        assert abs(fwd.z - sin(angle((k - start) * spacing)[0] - pi / 2)) < 0.0001
        print(
            "FRAME",
            k,
            "eye",
            tuple(round(v, 3) for v in camera.location),
            "direction",
            tuple(round(v, 4) for v in fwd),
            "ev",
            round(scene.view_settings.exposure, 2),
        )
    curves = camera.animation_data.action.fcurves
    assert all(p.interpolation == "LINEAR" for f in curves for p in f.keyframe_points)
    xyz = [curves.find("location", index=j) for j in range(3)]
    rot = [curves.find("rotation_euler", index=j) for j in range(3)]
    last = None
    maxangular = 0
    maxpos = 0
    maxoffset = 0
    for k in range(start, end + 1):
        p = Vector([f.evaluate(k) for f in xyz])
        a = Vector([f.evaluate(k) for f in rot])
        maxoffset = max(maxoffset, abs(p.z - floor(p.x, p.y) - 1.62))
        if last:
            maxangular = max(maxangular, degrees((last[1] - a).length))
            maxpos = max(maxpos, (p - last[0]).length)
        last = (p, a)
    print(
        "MAX step",
        maxpos,
        "MAX rotation per frame",
        maxangular,
        "height smoothing envelope",
        maxoffset,
        "old markers",
        len(old),
    )
    assert maxpos < 0.18 and maxangular < 2.5 and maxoffset < 0.07
    scene.frame_set(start)
    check_dependencies()
    print(
        "VALID",
        scene.camera.name,
        "frames",
        start,
        end,
        "fps",
        fps,
        "s",
        (end - start) / fps,
        "m",
        S[-1],
        "m/s",
        spacing * fps,
        flush=True,
    )


if isverify:
    check_saved()
else:
    assert scene.frame_end == 73 and scene.camera.name.startswith("61")
    assert bpy.data.objects["理科大楼 · 东侧台阶和幕墙"].get("步行接缝修正")
    check_dependencies()
    co = bpy.data.collections.new("15　连续步行　·　中山北路至理科大楼")
    scene.collection.children.link(co)
    label = "80 · 连续步行 · 东门至理科大楼"
    data = bpy.data.cameras.new(label)
    data.lens = 23
    data.clip_start = 0.035
    data.clip_end = 5200
    data.dof.use_dof = False
    ob = bpy.data.objects.new(label, data)
    co.objects.link(ob)
    ob.rotation_mode = "XYZ"
    ob["眼高（米）"] = 1.62
    ob["水平速度（米／秒）"] = spacing * fps
    ob["水平里程（米）"] = S[-1]
    ob["起点"] = "中山北路 3663 号门外"
    ob["终点"] = "理科大楼东侧二楼平台玻璃门前，未推断楼内路径"
    ob["说明"] = "各拐点之间线性移动，视线在转角提前平滑转向。台阶视高按短距离平均地面高度计算。"
    ob.location = eye(0)
    ob.rotation_euler = angle(0)
    # Populate native Blender f-curves without any playback script or handlers.
    ob.animation_data_create()
    action = bpy.data.actions.new("东门到理科大楼　·　连续第一人称镜头")
    times = sorted(
        set(float(i) for i in range(start, end + 1))
        | set(start + t / spacing for t in S[1:-1] if abs(round(t / spacing) - t / spacing) > 0.01)
    )
    st = [(k - start) * spacing for k in times]
    for path, func in [("location", eye), ("rotation_euler", angle)]:
        vals = list(map(func, st))
        for j in range(3):
            curve = action.fcurves.new(
                data_path=path, index=j, action_group="位置" if path == "location" else "视线"
            )
            curve.keyframe_points.add(len(times))
            curve.keyframe_points.foreach_set("co", [t for k, v in zip(times, vals) for t in (k, v[j])])
            for p in curve.keyframe_points:
                p.interpolation = "LINEAR"
            curve.update()
    ob.animation_data.action = action
    scene.timeline_markers.new("80　连续步行 · 从这里开始", frame=start).camera = ob
    scene.frame_end = end
    scene.use_preview_range = True
    scene.frame_preview_end = end
    scene.frame_preview_start = start
    scene.sync_mode = "FRAME_DROP"
    for dist, value in [
        (0, 0.28),
        (9, 0.35),
        (24, 0.71),
        (52, 0.83),
        (149, 0.73),
        (228, 0.74),
        (300, 0.82),
        (341, 0.72),
        (388, 0.59),
        (412, 0.49),
        (451, 0.42),
        (489, 0.78),
        (537, 0.81),
        (603, 0.64),
        (658, 0.64),
        (674, 0.59),
        (691, 0.65),
        (700, 0.69),
        (708, 0.78),
        (714.33, 0.87),
    ]:
        scene.view_settings.exposure = value
        scene.view_settings.keyframe_insert(data_path="exposure", frame=round(start + dist / spacing))
    info = bpy.data.texts.new("00　步行版 · 打开后按空格播放.txt")
    waypoints = [
        (0, "中山北路 3663 号门外"),
        (2, "东门拱下"),
        (4, "大草坪南侧路口"),
        (9, "赤水桥"),
        (17, "办公楼前北侧路段"),
        (27, "丽虹桥"),
        (31, "校训碑前"),
        (35, "转向理科大楼"),
        (38, "楼前路口"),
        (40, "东侧大阶梯起点"),
        (45, "二楼平台玻璃门前"),
    ]
    info.write(
        "中北校区　｜　中山北路正门至理科大楼\n\n在三维视图内按空格播放或暂停。从第 80 帧到第 %d 帧为单台相机的连续镜头，24 帧/秒，约 3 分 18 秒。\n水平里程约 %.1f 米，镜头高度约 1.62 米，演示速度约每秒 3.6 米。桥面随拱度升降，两段台阶对视高做了轻微平滑。\n\n时间轴预览范围已限定为步行镜头。旧机位保留在第 1–73 帧。如需查看，可将鼠标停在时间轴，按 Alt + P 清除预览范围，再输入指定帧号。\n\n"
        % (end, S[-1])
    )
    for i, t in waypoints:
        info.write("第 %4d 帧　%6.1f 米　%s\n" % (fr(i), S[i], t))
    info.write(
        "\n校园轮廓、入口等结合地图和照片近似重建。开门状态为展示设置，路径与里程为模型估算，未进行现场测绘。\n计算机科学与技术学院位于理科大楼。终点设在入口玻璃门前，楼内房间与科研设备均为独立样段，不推断其楼内位置。\n\n地图 © OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright\n见原有文本中的照片来源和各建筑参考资料。"
    )
    scene.frame_set(start)
    bpy.context.view_layer.update()
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            v = area.spaces.active
            v.camera = ob
            v.use_local_camera = False
            v.region_3d.view_perspective = "CAMERA"
            v.region_3d.view_camera_zoom = 2
            v.region_3d.view_location = (398.47, 90.55, 7.1)
            v.region_3d.view_distance = 29
            v.overlay.show_overlays = False
            v.shading.type = "SOLID"
            v.shading.color_type = "MATERIAL"
        if area.type == "TEXT_EDITOR":
            area.spaces.active.text = info
    bpy.context.view_layer.objects.active = ob
    check_saved()
    save_copy("ecnu-04-gate-walk.blend")
