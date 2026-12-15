"""把 Three.js 导出的校园日常动画加入 v1.0.0 工程，另存学习副本。"""

import numpy as np, bpy, json, os, math, sys
from pathlib import Path
from mathutils import Vector
import runpy
import tempfile

if "--" not in sys.argv or len(sys.argv[sys.argv.index("--") + 1 :]) != 1:
    raise SystemExit("请在 -- 后提供 emit.mjs 创建的目录")
D = Path(sys.argv[-1]).resolve()
if not (D / "cast.json").is_file() or not (D / "geometry.bin").is_file():
    raise FileNotFoundError("请先运行 emit.mjs")
if not bpy.context.scene.name.startswith("00") or any(
    c.name.startswith("18  校园日常") for c in bpy.data.collections
):
    raise ValueError("请用未添加校园日常动画的 v1.0.0 工程")
runpy.run_path(str(Path(__file__).resolve().parents[2] / "botany.py"))
S = bpy.context.scene
S.frame_set(849)
assert S.name[:2] == "00"
S1 = next(s for s in bpy.data.scenes if s.name.startswith("01"))
for o in list(S.objects):
    x, y, z = o.matrix_world.translation
    if o.name.startswith("行人") or (
        o.name.startswith("小汽车")
        and abs(y - 98) < 150
        and abs(x - 436.8 + (y - 98) * 0.265) < 10
        and z < 2
    ):
        o.hide_viewport = True
        o.hide_render = True
data = json.loads((D / "cast.json").read_text())


def section(title, parent):
    c = bpy.data.collections.new(title)
    parent.children.link(c)
    return c


G = section("18  校园日常  ·  骑行、行人与公交", S.collection)
if G.name not in S1.collection.children:
    S1.collection.children.link(G)
sections = {
    k: section(n, G)
    for k, n in [
        ("bus", "01  中山北路  ·  67 路模拟车"),
        ("bike", "02  骑行  ·  车架与关节"),
        ("walk", "03  步行  ·  主路与支路"),
        ("build", "04  大夏书店与理科大楼  ·  实拍参照"),
        ("ground", "05  华夏路  ·  路面与植物细部"),
        ("jog", "06  共青场与南操场 · 慢跑"),
    ]
}


def ob(n, me, c):
    o = bpy.data.objects.new(n, me)
    c.objects.link(o)
    if me is None:
        o.empty_display_type = "PLAIN_AXES"
        o.empty_display_size = 0.055
    return o


mats = {}


def mat(name, r, mt, opacity, emit):
    key = (name, r, mt, opacity, tuple(emit))
    if key in mats:
        return mats[key]
    m = bpy.data.materials.new("日常 · " + name)
    m.use_nodes = True
    mats[key] = m
    nt = m.node_tree
    p = nt.nodes.get("Principled BSDF")
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "底色"
    vc.location = (-460, 230)
    nt.links.new(vc.outputs[0], p.inputs["Base Color"])
    p.inputs["Metallic"].default_value = mt or 0
    p.inputs["Roughness"].default_value = r or 0.6
    if opacity < 1:
        p.inputs["Alpha"].default_value = opacity
        p.inputs["Coat Weight"].default_value = 0.39
    if max(emit) > 0:
        p.inputs["Emission Color"].default_value = (*emit, 1)
        p.inputs["Emission Strength"].default_value = 1.5
    return m


meshes = []
with (D / "geometry.bin").open("rb") as f:

    def arr(n, t=np.float32):
        return np.fromfile(f, t, count=n)

    for title, N, K, *settings in data["geom"]:
        v = arr(3 * N)
        n = arr(3 * N)
        co = arr(4 * N)
        idx = arr(K, np.int32)
        assert np.isfinite(v).all() and np.isfinite(co).all() and idx.max() < N
        me = bpy.data.meshes.new(title)
        me.vertices.add(N)
        me.vertices.foreach_set("co", v)
        me.loops.add(K)
        me.loops.foreach_set("vertex_index", idx)
        me.polygons.add(K // 3)
        me.polygons.foreach_set("loop_start", np.arange(0, K, 3, dtype=np.int32))
        me.update(calc_edges=True)
        dc = me.color_attributes.new("底色", "FLOAT_COLOR", "POINT")
        dc.data.foreach_set("color", co)
        me.materials.append(mat(*settings))
        me.polygons.foreach_set("use_smooth", np.ones(K // 3, dtype=bool))
        me.normals_split_custom_set_from_vertices(n.reshape((-1, 3)).tolist())
        meshes.append(me)
    assert not f.read(1)
print("meshes", len(meshes), "materials", len(mats), flush=True)


def frames(o, t, values, path, index, loop=False, hold=None):
    if np.ptp(values) < 0.000001:
        getattr(o, path)[index] = float(values[0])
        return
    ad = o.animation_data_create()
    if not ad.action:
        ad.action = bpy.data.actions.new("运动 · " + o.name)
    fc = ad.action.fcurves.new(data_path=path, index=index)
    fc.keyframe_points.add(len(t))
    fc.keyframe_points.foreach_set(
        "co", np.column_stack((t, values)).astype(np.float32).ravel()
    )
    for j, k in enumerate(fc.keyframe_points):
        k.interpolation = "CONSTANT" if hold is not None and hold[j] else "LINEAR"
    if loop:
        fc.modifiers.new("CYCLES")
    fc.update()


def anim(o, p):
    if "spin" in p:
        initial, rate = p["spin"]
        t = np.array([78, 6200])
        frames(o, t, (t - 779) * rate + initial, "rotation_euler", 1)
    elif "keys" in p:
        m = np.array(p["keys"])
        for i in range(1, len(m)):
            if np.dot(m[i - 1, 4:8], m[i, 4:8]) < 0:
                m[i, 4:8] *= -1
        # Head glance is slower than the gait. Bring its last sample back to the first.
        m[:, 1:] += np.linspace(0, 1, len(m))[:, None] * (m[0, 1:] - m[-1, 1:])
        o.rotation_mode = "QUATERNION"
        for path, start, n in [
            ("location", 1, 3),
            ("rotation_quaternion", 4, 4),
            ("scale", 8, 3),
        ]:
            for k in range(n):
                frames(o, m[:, 0], m[:, start + k], path, k, True)


actions = {}


def create(parts, kind, rig=None):
    group = []
    for i, p in enumerate(parts):
        o = ob(p["name"], meshes[p["geom"]] if p["geom"] >= 0 else None, sections[kind])
        group.append(o)
        if p["parent"] >= 0:
            o.parent = group[p["parent"]]
        o.location = p["loc"]
        o.rotation_mode = p["rot"][3]
        o.rotation_euler = p["rot"][:3]
        o.scale = p["scale"]
        if "spin" in p or "keys" in p:
            if (rig, i) in actions:
                src = actions[(rig, i)]
                o.rotation_mode = src.rotation_mode
                o.matrix_basis = src.matrix_basis.copy()
                if src.animation_data:
                    o.animation_data_create().action = src.animation_data.action
            else:
                anim(o, p)
                actions[(rig, i)] = o
    return group[0] if group else None


for k, a in zip(["build", "ground"], data["static"]):
    create(a, k)
for i, a in enumerate(data["actors"]):
    root = create(data["rigs"][a["rig"]], a["kind"], a["rig"])
    tr = np.array(a["frames"])
    tr[:, 6] = np.unwrap(tr[:, 6])
    root.rotation_mode = "ZYX"
    root["类型"] = "原创模拟 · " + a["kind"]
    hold = np.r_[np.linalg.norm(np.diff(tr[:, 1:3], axis=0), axis=1) > 10, False]
    for k in range(3):
        frames(root, tr[:, 0], tr[:, 1 + k], "location", k, False, hold)
        frames(root, tr[:, 0], tr[:, k + 4], "rotation_euler", k, False, hold)
for o in G.all_objects:
    ad = o.animation_data
    if ad and ad.action and ad.action_slot is None:
        ad.action_slot = ad.action.slots[0]
S.frame_set(842)
bpy.context.view_layer.update()
assert abs(sections["bus"].objects[0].matrix_world.translation.x - 431.78) < 0.25
assert (
    min(
        o.matrix_world.translation.length
        for o in sections["walk"].objects
        if not o.parent
    )
    > 1
)
print("characters", len(data["actors"]), flush=True)


def camera(title, pos, at, lens, frame):
    o = ob(title, bpy.data.cameras.new(title), sections["build"])
    o.location = pos
    o.rotation_euler = (Vector(at) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    o.data.lens = lens
    o.data.clip_end = 2600
    o.data.clip_start = 0.04
    S.timeline_markers.new(title, frame=frame).camera = o
    return o


cam = camera(
    "一09 · 校外中山北路 · 67 路模拟",
    (422.42, 97.63, 1.62),
    (432.72, 103.3, 1.58),
    23.3,
    801,
)
for k in [801, 812, 825, 837, 848]:
    t = (k - 779) / 24
    at = (431.5, 120.6 - t * 5.36, 1.51)
    cam.rotation_euler = (Vector(at) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.keyframe_insert(data_path="rotation_euler", frame=k)
S["版本"] = "校园日常 · 1.1.0"
S["说明"] = (
    "第 801 帧看中山北路公交，第 849 帧从校门出发。手工建模与动画模拟，非实地测绘。"
)
tx = bpy.data.texts.new("00 · 校园日常 1.1 说明.txt")
tx.write(
    "走进中北 · 校园日常\n\n第 801–848 帧为公交经过中山北路的镜头。第 849 帧开始沿华夏路进入校园，5611 帧抵达理科大楼。\n18 号集合内有车辆、骑车人及分关节步行角色，支持直接修改动作曲线。贴图使用网格底色属性，建议材质预览或按 F12。\n树种原型保留实体预览与精细渲染两套表示。\n车次、人物、树形和建筑尺寸均为模拟。地理数据 © OpenStreetMap 贡献者，ODbL。天空来自 Poly Haven（CC0）。原创模型及渲染采用 CC BY 4.0。\nhttps://github.com/ECNU-ICALK/ECNU-3D-Blender\n"
)
S.frame_set(81)
bpy.context.view_layer.update()
assert len(S.timeline_markers) >= 16
walkers = [o for o in S.objects if o.get("类型") == "原创模拟 · walk"]
moving = [
    o
    for o in walkers
    if any(c.animation_data and c.animation_data.action for c in o.children_recursive)
]
assert len(walkers) == len(moving) == 64
print("步行关节动画", len(moving), "/", len(walkers))
S["版本"] = "校园日常 · 步态修订练习"
bpy.context.preferences.filepaths.save_version = 0
target = Path(tempfile.mkdtemp(prefix="exercise-", dir=D)) / "ecnu-life-exercise.blend"
bpy.ops.wm.save_as_mainfile(
    filepath=str(target), compress=True, relative_remap=False, copy=True
)
print("另存为", target)
