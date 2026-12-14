"""Blender 4.5 LTS · 从「校园取景」中按名称选一架相机。用 -- list 查看索引。"""
import argparse
import json
from pathlib import Path
import sys

import bpy


def catalog(scene):
    text = bpy.data.texts.get("逐楼导览 · 建筑与院系.json")
    if not text:
        raise ValueError("未找到逐楼索引，请用 v1.2.0 或更新的工程。")
    sites = {str(row["key"]): row for row in json.loads(text.as_string())}
    for obj in scene.objects:
        if obj.type == "CAMERA" and obj.name.startswith(("步行 · ", "俯瞰 · ")):
            yield obj, sites[str(obj["索引"])]


def render(scene, camera, width, samples, device):
    # 仅在当前后台进程里解除时间轴的相机绑定。否则 Cycles 可能切回导览镜头。
    bpy.context.window.scene = scene
    for marker in scene.timeline_markers:
        if marker.camera:
            marker.camera = None
    scene.frame_set(1330)  # 使用晴天的室外光照和人车动画。
    camera.hide_render = False
    scene.camera = camera
    bpy.context.view_layer.update()

    settings = scene.render
    settings.engine = "CYCLES"
    scene.cycles.device = device
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    settings.resolution_percentage = 100
    settings.resolution_x, settings.resolution_y = width, round(width * 9 / 16)
    settings.image_settings.file_format = "PNG"
    settings.image_settings.color_mode = "RGB"
    settings.image_settings.color_depth = "8"
    settings.use_stamp = False
    print(f"取景  {camera.name}  第 {scene.frame_current} 帧", flush=True)
    status = bpy.ops.render.render(scene=scene.name, write_still=False)
    if "FINISHED" not in status or scene.camera != camera:
        raise RuntimeError("渲染未完成或相机发生了变化。")
    return bpy.data.images["Render Result"]


def main():
    cli = argparse.ArgumentParser(description="按地点、单位或相机名检索，按完整相机名渲染")
    cli.add_argument("mode", choices=("list", "still"), nargs="?", default="list")
    cli.add_argument("name", nargs="?", default="", help="检索关键词或完整相机名")
    cli.add_argument("--width", type=int, default=960)
    cli.add_argument("--samples", type=int, default=8)
    cli.add_argument("--device", choices=("CPU", "GPU"), default="CPU")
    cli.add_argument("--out", type=Path, default=Path("renders"), help="PNG 输出目录")
    args = cli.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    scene = next(s for s in bpy.data.scenes if s.name.startswith("00"))
    cameras = dict(catalog(scene))
    if args.mode == "list":
        for cam, site in cameras.items():
            units = "、".join(item["unit"] for item in site.get("units", []))
            keywords = f"{cam.name} {units} {site.get('alias', '')} {site.get('tag', '')}"
            if site['name'] == '理科大楼':
                keywords += ' 计算机学院 B112 B504'
            if args.name.casefold() in keywords.casefold():
                print(f"{cam.name}   {units}".rstrip())
        return

    camera = next((cam for cam in cameras if cam.name == args.name), None)
    if camera is None:
        cli.error("请用 list 查询，再把包含“步行 · ”或“俯瞰 · ”的完整相机名放在引号内。")
    if not 64 <= args.width <= 65536 or args.width % 2 or args.samples < 1:
        cli.error("宽度应为 64 到 65536 之间的偶数，采样数应为正整数。")
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    image = out / (camera.name.replace("/", "-").replace("\\", "-") + ".png")
    if image.is_symlink() or (image.exists() and image.samefile(bpy.data.filepath)):
        cli.error("请换一个输出目录，避免覆盖工程文件或符号链接。")
    result = render(scene, camera, args.width, args.samples, args.device)
    result.save_render(str(image), scene=scene)
    print(f"OK  {image}")


if __name__ == "__main__":
    main()
