# SPDX-License-Identifier: MIT
"""导出校园分块网格。"""

import json
import sys
from collections import defaultdict
from pathlib import Path

import bpy
import numpy as np

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from route_io import OUT  # noqa: E402

S = bpy.context.scene
assert S.frame_end == 73 and S.name.startswith("01"), "请选择试稿 07a"
S.frame_set(61)
bpy.context.view_layer.update()
d = OUT / "walk"
tiles = defaultdict(list)


def read(a, k, n=3, t=np.float32):
    v = np.empty(n * len(a), dtype=t)
    a.foreach_get(k, v)
    return v.reshape((-1, n)) if n > 1 else v


mats = {}


def rgba(m):
    if not m:
        return [185, 180, 162, 0]
    if m.name in mats:
        return mats[m.name]
    c = np.array(m.diffuse_color[:3])
    n = m.name
    col = list(np.rint(255 * np.clip(c, 0, 1) ** (1 / 2.2)).astype(int).tolist())
    k = 0
    if n in ["路面", "支路", "石板", "场地", "步道", "城郊"] or "沥青" in n or "Asphalt" in n:
        k = 1 if n not in ["步道", "石板"] else 2
    elif any(
        a in n
        for a in [
            "玻璃",
            "天光",
            "灰窗",
            "深窗",
            "蓝窗",
            "暗窗",
            "浅窗",
            "亮窗",
            "反射",
            "暖窗",
            "碧窗",
            "釉青",
            "Glass",
            "幕墙玻",
            "玻窗",
        ]
    ) and not any(a in n for a in ["窗框", "竖梃", "格条", "胶条"]):
        k = 3
    elif n in ("丽娃河", "水面") or "丽娃河水" in n:
        k = 4
    elif n in ("草地", "林地", "大草坪"):
        k = 5
    elif any(
        a in n
        for a in [
            "花岗",
            "大理石",
            "石材",
            "压顶",
            "小料石",
            "铺面",
            "石阶",
            "石板",
            "水磨石",
            "水泥",
            "Granite",
            "Pavers",
        ]
    ):
        k = 6
    elif "清水红砖" in n or n in ["红砖", "墙砖", "砖墙"]:
        k = 7
    elif "金校名" in n or "贴金" in n or "金字" in n:
        k = 8
    elif "镀锌" in n or "钢" in n or "不锈钢" in n:
        k = 9
    elif "路面标线" in n or n in ("黄线", "白线"):
        k = 10
    elif "常绿" in n or "花瓣" in n or "植被" in n or "绿篱" in n:
        k = 11
    mats[n] = col + [k]
    return mats[n]


def distance(v):
    x = v[:, 0]
    y = v[:, 1]
    return np.minimum(
        np.hypot(x - x.clip(-113, 424), y - (x.clip(-113, 424) * 0.256 - 15.8)),
        np.hypot(x + (115 + 0.26 * (y.clip(-30, 65) + 25)), y - y.clip(-30, 65)),
    )


def geo(m):
    m.calc_loop_triangles()
    return (
        read(m.vertices, "co"),
        read(m.loop_triangles, "vertices", 3, np.int32),
        read(m.loop_triangles, "material_index", 1, np.int32),
    )


tri = open(d / "tri.bin", "xb")
total = 0
log = []
V = np.empty(0)
for o in S.objects:
    if o.type != "MESH" or o.hide_render or not o.data.polygons or o.get("种植数量"):
        continue
    if o.users_collection[0].name.startswith(
        ("10 ", "大草坪 · 草叶", "枣阳路", "05 运动")
    ) or o.name.startswith(("草叶", "行人", "预览 · ", "渲染 · ")):
        continue
    M = np.array(o.matrix_world, dtype=np.float32)
    bb = np.array(o.bound_box) @ M[:3, :3].T + M[:3, 3]
    lo = bb.min(axis=0)
    hi = bb.max(axis=0)
    if lo[0] > 590 or hi[0] < -356 or lo[1] > 338 or hi[1] < -290:
        continue
    field = o.users_collection[0].name[:2]
    v, f, mi = geo(o.data)
    v = v @ M[:3, :3].T + M[:3, 3]
    p = v[f]
    c = p.mean(axis=1)
    dist = distance(c)
    size = np.max(np.ptp(p, axis=1), axis=1)
    ok = (dist < 155) | (size > 9) | (c[:, 2] > 18)
    ok &= (dist < 100) | (size > 1.14) | (c[:, 2] > 16)
    ok &= (dist < 65) | (size > 0.145)
    ok &= (dist < 238) | (size > 66)
    ok &= size > 0.004
    if "棕榈" in o.name or "绿篱" in o.name or "植物" in o.name or "篱与" in o.name:
        ok |= (dist < 136) & (np.arange(len(f)) % 4 == 1)
    if "叶脉" in o.name:
        ok &= dist < 30
    if "花丛" in o.name:
        ok &= np.arange(len(f)) % 4 == 0
    if not np.any(ok):
        continue
    mm = np.array([rgba(ma) for ma in o.data.materials] or [[138, 138, 138, 0]], "u1")
    colors = mm[np.clip(mi, 0, len(mm) - 1)]
    if o.name == "丽娃河与支流 · 河床及石驳岸":
        print("water", list((i.name, rgba(i)) for i in o.data.materials))
    # Save original triangles for the walkability raster in world metres
    cross = (p[:, :, 2].max(axis=1) > 0.29) & (p[:, :, 2].min(axis=1) < 5.95) & (dist < 133)
    if np.any(cross):
        p[cross].astype("<f4").tofile(tri)
        log.append((total, total + int(cross.sum()), o.name))
        total += int(cross.sum())
    p = p[ok]
    c = c[ok]
    colors = colors[ok]
    idx = np.floor(c[:, :2] / 33).astype(int)
    num = idx[:, 0] * 200 + idx[:, 1]
    num[np.max(np.ptp(p, axis=1), axis=1) > 48] = 99991
    for k in np.unique(num):
        keep = num == k
        tiles[int(k)].append((p[keep], colors[keep]))
tri.close()
json.dump(log, open(d / "trilog.json", "x", encoding="utf-8"), ensure_ascii=False)
print("raster triangles", total, flush=True)
json.dump(mats, open(d / "palette.json", "x", encoding="utf-8"), ensure_ascii=False)
f = open(d / "world.bin", "xb")
rs = []
count = 0
for k, arr in sorted(tiles.items()):
    p = np.concatenate([t[0] for t in arr], axis=0)
    c = np.concatenate([t[1] for t in arr], axis=0)
    # compact and index shared world vertices to millimetre precision
    quant = np.rint(p.reshape(-1, 3) * 1000).astype("<i4")
    v, ix = np.unique(quant.view("V12").ravel(), return_inverse=True)
    v = v.view("<i4").reshape((-1, 3)).copy()
    ix = ix.reshape(-1, 3)
    maxidx = len(v) > 65535
    pos0 = v.min(axis=0)
    span = v.max(axis=0) - pos0
    small = span.max() < 65535
    rs.append([len(v), len(p), int(small), *pos0.tolist(), int(maxidx)])

    # structure of arrays for efficient compression
    def push(a):
        a.tofile(f)
        f.write(bytes((-f.tell()) % 4))

    push((v - pos0).T.copy().astype("<u2" if small else "<i4"))
    push(ix.copy().astype("<u4" if maxidx else "<u2"))
    push(c)
    count += len(p)
print("tiles", len(rs), "triangles", count, "size", f.tell(), flush=True)
f.close()
json.dump(rs, open(d / "chunks.json", "x", encoding="utf-8"))
print("Done", flush=True)
