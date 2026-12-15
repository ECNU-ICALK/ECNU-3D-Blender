"""在 Blender 4.5 后台生成单独的部件示例。运行方法见 README.md。"""

import argparse
import sys
from math import radians
from pathlib import Path

import bpy
from mathutils import Vector

# Blender 的脚本目录未必在 Python 搜索路径上。只导入本目录中的生成器。
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from bstairs import build_stairs
from chair504 import build_chair
from desks import build_desks
from forest import upgrade_forest
from street import build_street


def arrange(groups, positions):
    """原型在局部坐标下建模，在这里决定展示位置。最后一个数是绕 Z 的角度。"""
    objects = []
    for key, (x, y, angle) in positions.items():
        for obj in groups[key]:
            obj.location = x, y, 0
            obj.rotation_euler.z = radians(angle)
            objects.append(obj)
    return objects


def make_parts(example):
    if example == "chair":
        return build_chair(), (0.9, 1.6, 0.65)
    if example == "room":
        objects = arrange(
            build_desks(),
            {
                "research": (-1.12, 0, 0),
                "student": (0.98, 0, 0),
                "chair": (-1.17, -0.89, 22),
                "server": (1.53, 1.46, -14),
                "bookshelf": (-1.68, 1.36, 11),
                "arm": (-0.04, -0.97, 12),
                "robot": (1.26, -1.04, -35),
            },
        )
        return objects, (0.45, -1.6, 0.91)
    if example == "street":
        objects = arrange(
            build_street(),
            {
                "bike": (-1.41, -0.76, -72),
                "yellow": (1.07, -0.76, 82),
                "bin": (1.7, 0.91, -20),
                "bench": (-0.19, 0.9, 6),
                "planter": (-2.09, 0.76, 0),
            },
        )
        return objects, (0.4, -2.0, 1.02)
    if example == "stairs":
        return build_stairs(), (0.5, -1.55, 0.55)
    raise ValueError(example)


def frame_objects(scene, objects, direction):
    """投影每个包围盒的八角，留出 12% 边距，让不同尺度的例子都能用 F12 查看。"""
    bpy.context.view_layer.update()
    corners = [obj.matrix_world @ Vector(p) for obj in objects for p in obj.bound_box]
    lo = Vector(map(min, zip(*corners)))
    hi = Vector(map(max, zip(*corners)))
    center = (lo + hi) * 0.5
    size = max(hi - lo)
    axis = Vector(direction).normalized()
    rot = (-axis).to_track_quat("-Z", "Y")
    bpy.ops.object.camera_add()
    cam = bpy.context.object
    cam.name = "部件展示"
    cam.data.lens = 51
    cam.data.sensor_fit = "HORIZONTAL"
    ratio = scene.render.resolution_x / scene.render.resolution_y
    scale = 2 * cam.data.lens / cam.data.sensor_width
    view = [rot.inverted() @ (p - center) for p in corners]
    distance = max(z + 1.12 * scale * max(abs(x), abs(y) * ratio) for x, y, z in view)
    cam.location = center + axis * distance
    cam.rotation_euler = rot.to_euler()
    scene.camera = cam

    bpy.ops.mesh.primitive_plane_add(size=size * 100, location=(0, 0, 0))
    floor = bpy.context.object
    floor.name = "展示地面"
    mat = bpy.data.materials.new("暖灰地面")
    mat.diffuse_color = (0.56, 0.57, 0.56, 1.0)
    floor.data.materials.append(mat)
    if scene.name == "理科大楼入口":
        # 独立展示时没有校园裙楼，用可删除的中性色展台托住二层平台。
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 18.3, 1.6465))
        stand = bpy.context.object
        stand.name = "展示托台 · 可删除"
        stand.dimensions = (19.5, 6.93, 3.293)
        stand.data.materials.append(mat)
    for name, offset, power, color in [
        ("主光", (-0.8, -1.1, 1.65), 138, (1, 0.91, 0.80)),
        ("轮廓光", (0.5, 0.85, 1.1), 87, (0.84, 0.91, 1)),
    ]:
        location = center + Vector(offset) * size
        bpy.ops.object.light_add(type="AREA", location=location)
        light = bpy.context.object
        light.name = name
        light.rotation_euler = (center - location).to_track_quat("-Z", "Y").to_euler()
        light.data.size = size * 0.94
        light.data.color = color
        light.data.energy = power * size**2
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = objects[0]
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.camera = cam
            space.region_3d.view_perspective = "CAMERA"
            space.shading.color_type = "MATERIAL"
            space.overlay.show_overlays = False


def make_studio(example):
    if bpy.data.filepath:
        raise ValueError("部件示例请从 --factory-startup 运行，无需载入工程。")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = {
        "chair": "B504 会议椅",
        "room": "科研室部件",
        "street": "街道设施",
        "stairs": "理科大楼入口",
    }[example]
    scene.unit_settings.system = "METRIC"
    scene.world = bpy.data.worlds.new("环境光")
    scene.world.color = (0.37, 0.42, 0.51)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1440
    scene.render.resolution_y = 960
    scene.render.resolution_percentage = 100
    objects, direction = make_parts(example)
    for obj in objects:
        if not obj.data.polygons or obj.data.validate():
            raise ValueError(f"网格需要检查 {obj.name}")
    frame_objects(scene, objects, direction)
    print(
        f"{example} OK. {len(objects)} meshes, {sum(len(o.data.polygons) for o in objects)} faces."
    )


def make_forest():
    if not bpy.data.filepath:
        raise ValueError("请在 -b 后注明 ecnu-01-campus.blend 的路径。")
    scene = bpy.context.scene

    def points():
        return {o.name: len(o.data.vertices) for o in scene.objects if "种植数量" in o}

    original = points()
    if upgrade_forest() is None:
        raise ValueError("输入工程已升级，请使用初版校园。")
    if points() != original or not scene.get("全校乔木原型数"):
        raise ValueError("请检查输入工程的种植批次。")
    print("乔木原型", scene["全校乔木原型数"], "种植批次", len(original))


def main():
    if not bpy.app.background:
        raise RuntimeError("本例用于 Blender 后台模式。交互编辑时请单独导入构建函数。")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("example", choices=("chair", "room", "street", "stairs", "forest"))
    parser.add_argument("output", type=Path, help="新建 .blend 文件")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    dest = args.output.expanduser().resolve()
    if dest.suffix.lower() != ".blend" or dest.exists():
        parser.error("请指定尚不存在的 .blend 文件。")
    if args.example == "forest":
        make_forest()
    else:
        make_studio(args.example)
    bpy.context.scene.render.filepath = f"//renders/{args.example}/"
    bpy.context.preferences.filepaths.file_preview_type = "NONE"
    bpy.context.preferences.filepaths.save_version = 0
    dest.parent.mkdir(parents=True, exist_ok=True)
    result = bpy.ops.wm.save_as_mainfile(
        filepath=str(dest), compress=True, relative_remap=False, copy=True
    )
    if "FINISHED" not in result:
        raise RuntimeError("Blender 未能保存示例文件。")


if __name__ == "__main__":
    main()
