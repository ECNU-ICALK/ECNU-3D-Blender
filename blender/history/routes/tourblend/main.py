# SPDX-License-Identifier: MIT
"""Blender 4.5 LTS · start with the public walking project, never save over it."""

import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from route_io import OUT, save_copy  # noqa: E402

root = Path(__file__).resolve().parent
out = OUT / "ecnu-05-three-part-tour.blend"
ctx = bpy.context
site = ctx.scene
assert site.name.startswith("01") and len(bpy.data.scenes) == 6
assert Path(bpy.data.filepath).resolve() != out.resolve()
air = {
    int(k): v for k, v in json.loads((root.parent / "air/cam.json").read_text(encoding="utf-8")).items()
}
originals = {m.frame: (s, m.camera) for s in bpy.data.scenes for m in s.timeline_markers if m.camera}
source_path = originals[80][1].animation_data.action
assert tuple(source_path.frame_range) == (80, 4842)
source_exp = site.animation_data.action.fcurves[0]
START, STEP = 81, 96
outside = [74, 28, 49, 51, 53, 57, 75, 56]
inside = [76, 18, 15, 40, 42, 43]
walk0 = START + len(outside) * STEP
room0 = walk0 + 4842 - 80 + 1
first_interior = room0 + STEP
END = room0 + len(inside) * STEP - 1
assert (walk0, room0, first_interior, END) == (849, 5612, 5708, 6187)
# Link the actual campus collections but give the timeline its own actions,
# view layers, world, compositor and shot cameras.
bpy.ops.scene.new(type="LINK_COPY")
s = ctx.scene
s.name = "00 · 走进中北 | 三段导览"
assert site != s and s.node_tree != site.node_tree
assert all(n.scene == s for n in s.node_tree.nodes if n.type == "R_LAYERS")
s.animation_data_clear()
s.timeline_markers.clear()
s.collection.children.unlink(next(c for c in s.collection.children if c.name.startswith("15")))
s.frame_start = START
s.frame_end = END
s.frame_step = 1
s.use_preview_range = False
s.frame_preview_start = START
s.frame_preview_end = END
s.sync_mode = "FRAME_DROP"
s.render.fps = 24
s.render.fps_base = 1.0
s.render.resolution_x = 1920
s.render.resolution_y = 1080
s.render.resolution_percentage = 100
s.render.filepath = "//renders/tour/ECNU_"
s.render.image_settings.file_format = "PNG"
s.render.image_settings.color_depth = "8"
s.render.image_settings.color_mode = "RGB"
s.render.use_motion_blur = False
s.render.use_sequencer = False
s.render.use_border = False
s.cycles.samples = 32
s.cycles.use_denoising = True
s.cycles.preview_samples = 12
s.cycles.use_preview_denoising = True
s.world = site.world.copy()
w = s.world
w.name = "导览 · 日光与室内环境"
w.animation_data_clear()
nt = w.node_tree
assert nt != site.world.node_tree
nt.animation_data_clear()
# Independent room lighting. The actual linked local area lights are retained.
bkg = nt.nodes["Background"]
outnode = next(n for n in nt.nodes if n.type == "OUTPUT_WORLD")
mix = nt.nodes.new("ShaderNodeMixShader")
mix.name = "室内外光照"
indoor = nt.nodes.new("ShaderNodeBackground")
indoor.name = "室内环境"
indoor.inputs[0].default_value = (*originals[18][0].world.color, 1)
indoor.location = bkg.location + Vector((0, -200))
mix.location = bkg.location + Vector((240, 0))
outnode.location = bkg.location + Vector((485, 0))
nt.links.new(bkg.outputs[0], mix.inputs[1])
nt.links.new(indoor.outputs[0], mix.inputs[2])
nt.links.new(mix.outputs[0], outnode.inputs[0])
for f, value in [(first_interior - 1, 0.0), (first_interior, 1.0)]:
    mix.inputs[0].default_value = value
    mix.inputs[0].keyframe_insert(data_path="default_value", frame=f)
for curve in nt.animation_data.action.fcurves:
    for p in curve.keyframe_points:
        p.interpolation = "CONSTANT"
nt.animation_data.action.name = "导览 · 室内外环境切换"


def collection(label, parent=s.collection):
    c = bpy.data.collections.new(label)
    parent.children.link(c)
    return c


camera_col = collection("00 · 导览镜头")
groups = [
    collection(n, camera_col) for n in ["一 · 校园地标", "二 · 正门到理科大楼", "三 · 双塔与学院室内"]
]
rooms = collection("16 · 独立室内布景 | 与校园空间分离")
labels = {
    74: "校园鸟瞰",
    28: "大草坪",
    49: "群贤堂",
    51: "思群堂",
    53: "校史馆",
    57: "办公楼",
    75: "丽娃河",
    56: "丽虹桥",
    80: "正门至理科大楼",
    76: "理科大楼双塔",
    18: "B112 会议室",
    15: "B504 会议室",
    40: "具身场景重建",
    42: "双臂数采工作台",
    43: "实验中心展示墙",
}
layout = {
    18: Vector((0, -180, -80)),
    15: Vector((65, -180, -80)),
    40: Vector((130, -180, -80)),
    42: Vector((195, -180, -80)),
    43: Vector((195, -180, -80)),
}
# Two shots 42/43 are the same real source scene. No room is duplicated.
for k in (18, 15, 40, 42):
    src = originals[k][0]
    pack = next(c for c in src.collection.children if c.name.startswith("实景参照"))
    inst = bpy.data.objects.new("独立布景 · " + labels[k], None)
    rooms.objects.link(inst)
    inst.instance_type = "COLLECTION"
    inst.instance_collection = pack
    inst.location = layout[k]
    inst.empty_display_size = 0.35
    inst["源场景"] = src.name
    inst["说明"] = "位置仅用于导览布景，不代表实际楼层、朝向或门厅关系。"
    f0 = room0 + STEP * inside.index(k)
    f1 = f0 + STEP * (2 if k == 42 else 1)
    for f, state in [(START, True), (f0, False), (f1, True)]:
        if f > END:
            continue
        inst.hide_render = inst.hide_viewport = state
        for key in ["hide_render", "hide_viewport"]:
            inst.keyframe_insert(data_path=key, frame=f)
    inst.animation_data.action.name = "布景切换 · " + labels[k]
    for fc in inst.animation_data.action.fcurves:
        for pt in fc.keyframe_points:
            pt.interpolation = "CONSTANT"
# Aim around the photographed subject with subtle, manually bounded motion.
# Values: estimated focus distance, forward travel, lateral travel in Blender meters.
glide = {
    74: (405, 29, -10),
    28: (92, 1.8, 1.2),
    49: (42, 1.3, -0.8),
    51: (17, 0.5, 0.55),
    53: (16, 0.5, -0.45),
    57: (21, 0.5, 0.55),
    75: (166, 9.0, -6.0),
    56: (29, 0.27, 0.48),
    76: (185, 8, 6),
    18: (13, 0.27, -0.13),
    15: (12, 0.19, 0.12),
    40: (5.4, 0.088, -0.07),
    42: (3, 0.05, 0.07),
    43: (6, 0.11, -0.09),
}
exposures = {74: 0.40, 75: 0.36, 76: 0.33}


def ev(f, val):
    s.view_settings.exposure = val
    s.view_settings.keyframe_insert(data_path="exposure", frame=f)


manifest = []


def shot(group, number, k, f0, f1):
    short = "一二三"[group] + str(number).zfill(2) + " · " + labels[k]
    if k in air:
        name, x, y, z, u, v, r, lens = air[k]
        cam = bpy.data.objects.new(short, bpy.data.cameras.new(short))
        cam.data.clip_start = 0.25
        cam.data.clip_end = 6000
        # Match the 16:9 perspective extracted from each of the three panoramas.
        vfov = math.radians({74: 55, 75: 60, 76: 50}[k])
        cam.data.lens = cam.data.sensor_width * (9 / 16) / (2 * math.tan(vfov / 2))
        cam.location = (x, y, z)
        cam.rotation_euler = Vector((u, v, r)).to_track_quat("-Z", "Y").to_euler()
    else:
        src = originals[k][1]
        cam = src.copy()
        cam.data = src.data.copy()
        cam.name = short
        cam.data.name = short
        cam.animation_data_clear()
        if k in layout:
            cam.location += layout[k]
            cam.data.clip_end = 36
    cam.data.display_size = 0.32
    cam.data.passepartout_alpha = 1.0
    cam.data.show_passepartout = True
    groups[group].objects.link(cam)
    cam["参考视点"] = k
    cam["起始帧"] = f0
    cam["末帧"] = f1
    marker = s.timeline_markers.new(short, frame=f0)
    marker.camera = cam
    manifest.append(dict(start=f0, end=f1, id=k, name=short))
    if k == 80:
        cam.animation_data_create()
        action = source_path.copy()
        action.name = "二 · 连续步行 | 东门至理科大楼"
        cam.animation_data.action = action
        cam.animation_data.action_slot = action.slots[0]
        for fc in action.fcurves:
            for pt in fc.keyframe_points:
                pt.co.x += f0 - 80
            fc.update()
        assert tuple(action.frame_range) == (walk0, room0 - 1)
        assert cam.animation_data.action_slot is not None
        for pt in source_exp.keyframe_points:
            if pt.co.x >= 80:
                ev(pt.co.x + f0 - 80, pt.co.y)
    else:
        ev(f0, exposures.get(k, 0.0 if k in layout else source_exp.evaluate(k)))
        for key in ("location", "rotation_euler"):
            cam.keyframe_insert(data_path=key, frame=f0)
        distance, forward, lateral = glide[k]
        d = cam.rotation_euler.to_quaternion() @ Vector((0, 0, -1))
        right = d.cross(Vector((0, 0, 1))).normalized()
        center = cam.location + d * distance
        cam.location += d * forward + right * lateral
        cam.rotation_euler = (
            (center - cam.location).to_track_quat("-Z", "Y").to_euler("XYZ", cam.rotation_euler)
        )
        for key in ("location", "rotation_euler"):
            cam.keyframe_insert(data_path=key, frame=f1)
        act = cam.animation_data.action
        act.name = "推移 · " + short
        for curve in act.fcurves:
            for pt in curve.keyframe_points:
                pt.interpolation = "LINEAR"
    return cam


for i, k in enumerate(outside):
    shot(0, i + 1, k, START + STEP * i, START + STEP * (i + 1) - 1)
walking = shot(1, 1, 80, walk0, room0 - 1)
for i, k in enumerate(inside):
    shot(2, i + 1, k, room0 + STEP * i, room0 + STEP * (i + 1) - 1)
s.animation_data.action.name = "导览 · 分镜曝光"
for fc in s.animation_data.action.fcurves:
    for pt in fc.keyframe_points:
        pt.interpolation = "BEZIER" if walk0 <= pt.co.x < room0 - 1 else "CONSTANT"
    fc.update()
s["一 · 校园地标"] = "81–848"
s["二 · 连续步行"] = "849–5611"
s["三 · 理科大楼与学院"] = "5612–6187"
s["室内说明"] = "独立布景按公开实拍可见范围搭建。没有推定房间邻接、方位或楼内通道。"
s["摄影机切换"] = "在时间轴选择帧，按空格连续播放。小键盘 0 返回镜头。"
intro = bpy.data.texts.new("00 · 三段导览说明.txt")
intro.write("走进中北　｜　华东师范大学普陀校区\n\n")
intro.write("打开后在三维视图按空格播放或暂停。时间轴从 81 帧开始，24 帧/秒。\n")
intro.write("输入下方帧号可切到指定镜头。小键盘 0 可切换镜头视图。\n")
intro.write("画面默认采用实体材质预览。可按 F12 查看当前帧的 Cycles 光照与材质效果。\n\n")
for m in manifest:
    intro.write(f"{m['start']:4d}–{m['end']:4d}    {m['name']}\n")
intro.write("\n第一、三段短镜头各 4 秒。第二段沿用原有步行相机的整条动画。\n")
intro.write("理科大楼与计算机楼为两处不同建筑。此行至理科大楼，未安排计算机楼 115 教室。\n")
intro.write("室内按实拍可见范围复原，各场景独立。导览不推断入口后的路线或各实验空间的楼层与房间号。\n")
intro.write("各房间的实例位置仅为分镜布景。请到场景 02–05 修改房间模型，修改会同步至导览。\n")
intro.write("场景 01 保留原有分镜与步行相机。校园模型在 00、01 之间共享，导览相机和动画单独编辑。\n")
intro.write("视图的帧率不足时会跳帧，以维持播放速度。\n")
with (OUT / "frames.json").open("x", encoding="utf-8") as stream:
    json.dump(manifest, stream, ensure_ascii=False, indent=2)
s.frame_set(START)
ctx.view_layer.update()
assert s.camera["参考视点"] == 74
assert (
    site.frame_current == 80
    and len(site.timeline_markers) == 51
    and tuple(source_path.frame_range) == (80, 4842)
)
for a in ctx.screen.areas:
    if a.type == "VIEW_3D":
        v = a.spaces.active
        v.use_local_camera = False
        v.camera = s.camera
        v.region_3d.view_perspective = "CAMERA"
        v.region_3d.view_camera_zoom = 16
        v.region_3d.view_camera_offset = (0, 0)
        v.region_3d.view_location = (50, 0, 8)
        v.region_3d.view_distance = 752
        v.clip_start = 0.012
        v.clip_end = 6500.0
        v.shading.type = "SOLID"
        v.shading.color_type = "MATERIAL"
        v.overlay.show_overlays = False
        v.show_gizmo = False
    elif a.type == "DOPESHEET_EDITOR":
        a.spaces.active.show_markers = True
        a.spaces.active.show_seconds = False
    elif a.type == "OUTLINER":
        a.spaces.active.show_restrict_column_render = True
for a in bpy.data.screens:
    for area in a.areas:
        if area.type == "TEXT_EDITOR":
            area.spaces.active.text = intro
ctx.view_layer.objects.active = None
print("Output", out, len(s.timeline_markers), s.camera.name, s.frame_current, s.frame_end, flush=True)
save_copy(out.name)
