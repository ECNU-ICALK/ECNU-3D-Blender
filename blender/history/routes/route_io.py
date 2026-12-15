# SPDX-License-Identifier: MIT
"""保护原工程。所有输出都位于启动脚本创建的新目录内。"""

import os
from pathlib import Path

import bpy

if not bpy.app.background or not os.environ.get("ECNU_ROUTE_OUT"):
    raise RuntimeError("请使用 routes/run.py 启动 Blender 后台任务。")
OUT = Path(os.environ["ECNU_ROUTE_OUT"])
if not OUT.is_dir() or OUT != Path.cwd():
    raise RuntimeError("启动目录与本次任务输出目录不一致。")


def save_copy(name):
    if Path(name).name != name or not name.endswith(".blend"):
        raise ValueError(name)
    path = OUT / name
    if path.exists() or path.is_symlink():
        raise FileExistsError(path)
    bpy.context.preferences.filepaths.save_version = 0
    result = bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True, relative_remap=False)
    if "FINISHED" not in result:
        raise RuntimeError(f"保存失败 {name}")
