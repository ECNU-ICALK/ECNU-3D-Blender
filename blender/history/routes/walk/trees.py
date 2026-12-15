# SPDX-License-Identifier: MIT
"""导出树木位置、朝向和种类原型。"""

import json
import sys
from collections import Counter
from pathlib import Path

import bpy
import numpy as np

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from route_io import OUT  # noqa: E402

s = bpy.context.scene
s.frame_set(61)
r = json.load(open(OUT / "walk/route.json", encoding="utf-8"))


def read(a, k, n=3, t=np.float32):
    v = np.empty(n * len(a), dtype=t)
    a.foreach_get(k, v)
    return v.reshape((-1, n)) if n > 1 else v


def dst(x, y):
    dx = np.full(len(x), 1e6)
    for (u, v, _), (w, z, _) in zip(r, r[1:]):
        a, b = w - u, z - v
        t = np.clip(((x - u) * a + (y - v) * b) / (a * a + b * b), 0, 1)
        dx = np.minimum(dx, np.hypot(x - u - t * a, y - v - t * b))
    return dx


def pack(ar):
    ar.tofile(file)
    file.write(bytes((-file.tell()) % 4))


file = open("walk/leaves.bin", "xb")
out = []
counts = Counter()
for o in s.objects:
    if o.hide_render or o.type != "MESH" or "种植数量" not in o:
        continue
    ob = [
        nd.inputs["Object"].default_value
        for nd in o.modifiers[0].node_group.nodes
        if nd.type == "OBJECT_INFO"
    ]
    pr = [a for a in ob if a.name.startswith("预览")]
    if not pr:
        continue
    xy = read(o.data.vertices, "co")
    sz = read(o.data.attributes["Size"].data, "vector")
    ang = read(o.data.attributes["Angle"].data, "vector")[:, 2]
    dis = dst(xy[:, 0], xy[:, 1])
    kind = 2 if "地被" in o.name else 1 if "乔木" in o.name else 0
    for j, u in enumerate(pr):
        ix = (np.arange(len(xy)) % len(pr) == j) & (dis < [135, 163, 80][kind])
        if not np.sum(ix):
            continue
        counts[kind] += np.sum(ix)
        m = u.data
        m.calc_loop_triangles()
        v = read(m.vertices, "co")
        t = read(m.loop_triangles, "vertices", 3, np.int32)
        mi = read(m.loop_triangles, "material_index", 1, np.int32)
        quads = np.array(
            [p.vertices[:] for p in m.polygons if p.material_index > 0 and len(p.vertices) == 4],
            np.int32,
        )
        cols = np.array(
            [p.material_index for p in m.polygons if p.material_index > 0 and len(p.vertices) == 4],
            np.int32,
        )
        pal = np.array([[round(255 * c**0.4545) for c in a.diffuse_color[:3]] for a in m.materials])
        w = v[t[mi == 0]]
        q = v[quads] if len(quads) else np.zeros((0, 4, 3))
        # nearly rectangular sprigs with a midrib and lateral tips
        if len(q):
            center = q.mean(axis=1)
            a = (q[:, 2] - q[:, 0]) * 0.5
            b = (q[:, 3] - q[:, 1]) * 0.5
            q = np.stack([center - a - b, center - a + b, center + a + b, center + a - b], axis=1)
        rad = float(np.mean(np.linalg.norm(v[:6, :2], axis=1)) * 0.57) if kind != 2 else 0
        gr = np.column_stack([xy[ix], sz[ix], ang[ix]])
        print(
            u.name,
            np.sum(ix),
            len(w),
            len(q),
            pal[2].tolist(),
            np.round(v.max(axis=0), 2),
            np.round(gr[0], 2),
            round(rad, 3),
            "mind",
            round(dis[ix].min(), 2),
        )
        out.append([u.name, kind, len(gr), len(w), len(q), pal.tolist(), rad, v[:, 2].max().item()])
        pack(gr.astype("<f4"))
        pack(np.rint(w * 1000).astype("<i2"))
        pack(np.rint(q * 1000).astype("<i2"))
        pack(cols.astype("u1"))
json.dump(out, open("walk/tree.json", "x", encoding="utf-8"), ensure_ascii=False)
file.close()
print("counts", counts)
