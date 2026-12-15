"""为早期中北校区模型生成连续步行镜头或导出 Web 三维网格。"""

# SPDX-License-Identifier: MIT
import argparse
import gzip
import hashlib
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent
# 名称是历史版本号。07 系列属于最初的工作试稿。
STAGES = {
    "07": ("walkentry/addon.py", "ecnu-study-07a-world.blend"),
    "07a": ("walkentry/clear.py", "ecnu-study-07b-clear.blend"),
    "07b": ("walkentry/finish.py", "ecnu-04-gate-walk.blend"),
    "04": ("tourblend/main.py", "ecnu-05-three-part-tour.blend"),
}
CHECKS = {
    "04": ("walkentry/finish.py", "verify"),
    "05": ("tourblend/verify.py",),
}


def invoke(command, folder, output):
    env = dict(os.environ, ECNU_ROUTE_OUT=str(output), PYTHONDONTWRITEBYTECODE="1")
    subprocess.run([str(s) for s in command], cwd=folder, env=env, check=True)


def blender(args, source, script, *words, cwd=None):
    command = [
        args.blender,
        "--background",
        "-noaudio",
        "--factory-startup",
        "--disable-autoexec",
        "--python-exit-code",
        "1",
    ]
    if source:
        command.append(source)
    print(f"→ {script}", flush=True)
    command.extend(["--python", ROOT / script, "--", *words])
    invoke(command, cwd or args.out, args.out)


def models(args):
    steps = list(STAGES)
    source = args.input
    for stage in steps[steps.index(args.start) :]:
        script, name = STAGES[stage]
        blender(args, source, script)
        source = args.out / name
        if not source.is_file():
            raise FileNotFoundError(name)
        if stage == "07b":
            blender(args, source, *CHECKS["04"])
        if stage == "04":
            blender(args, source, *CHECKS["05"])


def copy_file(src, dst):
    with src.open("rb") as a, dst.open("xb") as b:
        shutil.copyfileobj(a, b)


def web(args):
    # 只读所需 JSON，不解包其余条目或执行压缩包中的代码。
    geo = args.out / "geo"
    walk = args.out / "walk"
    route = args.out / "walkroute"
    data = args.out / "web" / "data"
    for d in (geo, walk, route, data):
        d.mkdir(parents=True)
    with ZipFile(args.map) as z:
        for name in ("campus.json", "context.json"):
            raw = z.read(name)
            json.loads(raw)
            with (geo / name).open("xb") as stream:
                stream.write(raw)
    for dst in (walk, route):
        copy_file(ROOT / "walk/route.json", dst / "route.json")
    copy_file(ROOT / "walkroute/bridges.json", route / "bridges.json")
    blender(args, args.input, "walk/export.py")
    blender(args, args.input, "walk/trees.py")
    invoke([args.node, ROOT / "walkroute/blocks.mjs", "../walk/tri.bin"], route, args.out)
    invoke([args.node, ROOT / "walkroute/checkblocks.mjs"], route, args.out)
    invoke([sys.executable, ROOT / "walkroute/map.py"], route, args.out)
    blender(args, None, "walk/shade.py", cwd=walk)
    for src, name in (
        (walk / "world.bin", "mesh"),
        (walk / "leaves.bin", "leaf"),
        (walk / "ao.bin", "ao"),
        (route / "block.bin", "block"),
    ):
        with src.open("rb") as raw, (data / (name + ".bin.gz")).open("xb") as out:
            with gzip.GzipFile(fileobj=out, mode="wb", filename="", mtime=0, compresslevel=5) as packed:
                shutil.copyfileobj(raw, packed)
    for src, name in (
        (walk / "chunks.json", "chunks.json"),
        (walk / "tree.json", "trees.json"),
        (walk / "route.json", "route.json"),
        (route / "map.svg", "map.svg"),
    ):
        copy_file(src, data / name)
    # 输出未压缩字节摘要，忽略 gzip 头部时间与文件名。
    with (args.out / "web/SHA256-unpacked.txt").open("x", encoding="utf-8") as f:
        for p in sorted(data.iterdir()):
            payload = p.read_bytes()
            if p.suffix == ".gz":
                payload = gzip.decompress(payload)
            print(hashlib.sha256(payload).hexdigest(), p.name, sep="  ", file=f)
    print("已生成 Web 数据文件，共 8 个。")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--blender", default="blender", help="Blender 4.5 可执行文件，默认从 PATH 查找")
    actions = ap.add_subparsers(dest="mode", required=True)
    for name, help_text in (
        ("models", "从指定试稿依次生成到 05"),
        ("web", "导出 07a 的 Web 数据"),
        ("check", "只读复核 04 或 05 的相机动画"),
    ):
        p = actions.add_parser(name, help=help_text)
        p.add_argument("input", type=Path, help="对应的 .blend 工程")
        if name != "check":
            p.add_argument("--out", required=True, type=Path, help="目标目录，必须尚未存在")
        if name == "web":
            p.add_argument("--map", required=True, type=Path, help="ECNU-Map-ODbL.zip")
            p.add_argument("--node", default="node")
        else:
            p.add_argument(
                "--from",
                dest="start",
                required=True,
                choices=list(STAGES if name == "models" else CHECKS),
            )
    args = ap.parse_args()
    args.input = args.input.resolve()
    if not args.input.is_file() or args.input.suffix.lower() != ".blend":
        ap.error("找不到输入的 Blender 工程。")
    for tool in ["blender", "node"] if args.mode == "web" else ["blender"]:
        exe = shutil.which(getattr(args, tool))
        if not exe:
            ap.error(f"找不到 {tool} 可执行文件。")
        setattr(args, tool, Path(exe).resolve())
    if args.mode == "web":
        args.map = args.map.resolve()
        if not args.map.is_file():
            ap.error("找不到地图 ZIP。")
    if args.mode == "check":
        args.out = Path.cwd().resolve()
        blender(args, args.input, *CHECKS[args.start])
        return
    if args.out.is_symlink():
        ap.error("输出目录不可为符号链接。")
    args.out = args.out.resolve()
    try:
        args.out.mkdir(parents=True, exist_ok=False)
    except FileExistsError:
        ap.error("输出目录已存在，请换一个新目录。已有文件已保留。")
    if args.mode == "models":
        models(args)
    else:
        web(args)
    print("完成", args.out)


if __name__ == "__main__":
    main()
