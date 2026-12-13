"""Use with Blender 4.5 in background mode. Run with -- list for the shot index."""
import argparse
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector


def index():
    """时间轴标记把一段帧范围绑定到同一架相机。"""
    for scene in sorted(bpy.data.scenes, key=lambda s: s.name):
        print(f"\n{scene.name}  [{scene.frame_start}–{scene.frame_end}]")
        markers = sorted((m for m in scene.timeline_markers if m.camera), key=lambda m: m.frame)
        for marker in markers:
            print(f"  {marker.frame:5d}  {marker.camera.name}")


def panorama_at(scene, camera, frame):
    """保留当前机位和水平朝向，临时建立地平线平直的球面相机。"""
    graph = bpy.context.evaluated_depsgraph_get()
    pose = camera.evaluated_get(graph).matrix_world.copy()
    direction = pose.to_quaternion() @ Vector((0, 0, -1))
    if math.hypot(direction.x, direction.y) < 0.001:
        raise ValueError("俯视相机没有稳定的水平朝向，请改选平视或斜视镜头。")
    data = bpy.data.cameras.new("Panorama")
    data.type = "PANO"
    data.panorama_type = "EQUIRECTANGULAR"
    data.clip_start, data.clip_end = camera.data.clip_start, camera.data.clip_end
    pano = bpy.data.objects.new("Panorama", data)
    scene.collection.objects.link(pano)
    pano.location = pose.translation
    pano.rotation_euler = (math.pi / 2, 0, -math.atan2(direction.x, direction.y))
    # 渲染器会重新求值时间轴，当前帧的标记也要指向这架临时相机。
    mark = next((m for m in scene.timeline_markers if m.frame == frame and m.camera), None)
    if mark is None:
        mark = scene.timeline_markers.new("Panorama", frame=frame)
    mark.camera = pano
    scene.camera = pano
    scene.frame_set(frame)
    assert scene.camera == pano


def render(args, scene):
    bpy.context.window.scene = scene
    scene.use_preview_range = False
    scene.frame_set(args.frame)
    bpy.context.view_layer.update()
    if scene.camera is None:
        raise ValueError("该帧没有活动相机。")
    print(f"{scene.name} | {args.frame} | {scene.camera.name}", flush=True)
    r = scene.render
    # 静帧延用当前场景的画幅。全景使用 2:1 等距柱状投影。
    ratio = r.resolution_y / r.resolution_x
    if args.mode == "panorama":
        panorama_at(scene, scene.camera, args.frame)
        ratio = 0.5
    r.engine = "CYCLES"
    scene.cycles.device = args.device
    scene.cycles.samples = args.samples
    scene.cycles.use_denoising = True
    r.resolution_percentage = 100
    r.resolution_x = args.width
    r.resolution_y = round(args.width * ratio)
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGB"
    r.image_settings.color_depth = "8"
    r.use_stamp = False
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    image = out / f"scene-{scene.name[:2]}-{args.frame:05d}-{args.mode}.png"
    r.filepath = str(image)
    result = bpy.ops.render.render(write_still=True, scene=scene.name)
    if "FINISHED" not in result or not image.is_file():
        raise RuntimeError("未能保存图像。")
    print(f"OK  {image}")


def main():
    cli = argparse.ArgumentParser(description="列出校区镜头或用 Cycles 渲染一帧")
    cli.add_argument("mode", choices=("list", "still", "panorama"), nargs="?", default="list")
    cli.add_argument("--scene", default="00", help="两位场景编号，默认 00")
    cli.add_argument("--frame", type=int, help="帧号，默认为所选场景的第一帧")
    cli.add_argument("--width", type=int, default=1024, help="图片宽度，偶数")
    cli.add_argument("--samples", type=int, default=8, help="Cycles 最大采样数")
    cli.add_argument("--device", choices=("CPU", "GPU"), default="CPU")
    cli.add_argument("--out", type=Path, default=Path("renders"))
    args = cli.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.mode == "list":
        return index()
    scene = next((s for s in bpy.data.scenes if s.name[:2] == args.scene), None)
    if scene is None:
        cli.error("场景编号应为 00 到 06。")
    if args.frame is None:
        args.frame = scene.frame_start
    if not scene.frame_start <= args.frame <= scene.frame_end:
        cli.error(f"所选场景的帧范围为 {scene.frame_start}–{scene.frame_end}。")
    if args.width < 64 or args.width > 65536 or args.width % 2 or args.samples < 1:
        cli.error("宽度需为 64 到 65536 之间的偶数，采样数应为正整数。")
    render(args, scene)


if __name__ == "__main__":
    main()
