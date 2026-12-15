# SPDX-License-Identifier: MIT
"""Suppress the three generic trees in front of the tablet on the west bank."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from route_io import save_copy  # noqa: E402

s = bpy.context.scene
assert s.frame_end == 73 and bpy.data.objects["理科大楼 · 东侧台阶和幕墙"].get("步行接缝修正"), (
    "需要东入口细化试稿 07a"
)
island = bpy.data.objects["校训碑 · 丽虹桥西侧绿岛"]
for ob, idx, xy in [
    ("乔木 · 悬铃木 · 736 株", 162, (-5.803892, -21.94684)),
    ("乔木 · 悬铃木 · 736 株", 161, (-8.947189, -28.952215)),
    ("乔木 · 悬铃木.001 · 740 株", 174, (-11.156447, -17.939495)),
]:
    o = s.objects[ob]
    v = o.data.vertices[idx]
    assert (o.matrix_world @ v.co - Vector((*xy, 0.016))).length < 1.0e-4
    a = island.matrix_world.inverted() @ o.matrix_world @ v.co
    assert -7.0 < a.x < 5.0 and -8.1 < a.y < -3.1
    print("REMOVE", o.name, idx, v.co, a)
    assert o.data.attributes["Size"].data[idx].vector.length > 0, "该实例已隐藏，请用 07a 试稿"
    o.data.attributes["Size"].data[idx].vector = (0.0, 0.0, 0.0)
    o.data.update()
island["绿岛植被校正"] = "根据华东师大校庆照片，取消了碑前自动排布的三株悬铃木，以露出校训和花带。"
bpy.context.view_layer.update()
assert not bpy.utils.blend_paths(absolute=True, packed=False)
save_copy("ecnu-study-07b-clear.blend")
