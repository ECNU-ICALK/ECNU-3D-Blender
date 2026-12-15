# SPDX-License-Identifier: MIT
import json

import numpy as np


def blur(img, rad):
    for axis in [0, 1]:
        out = np.zeros((2 * rad + 1, img.shape[1 - axis]), "float32")
        d = img if axis == 0 else img.T
        cs = np.concatenate([out, d, out], axis=0).cumsum(axis=0)
        temp = cs[rad * 3 + 1 : rad * 3 + 1 + d.shape[0]] - cs[rad : rad + d.shape[0]]
        img = (temp if axis == 0 else temp.T) / (rad * 2 + 1)
    return img


def smoothing(x, a, b):
    return blur(blur(x, a), b)


ar = (
    np.fromfile("../walkroute/block.bin", dtype="u1")
    .reshape(1500, 2, 3300, 2)
    .max(axis=(1, 3))
    .astype("float32")
)
crowns = np.zeros_like(ar)
nr = 0
# 与网页版原始光照表统一，确保不同 NumPy 版本在同一格采样。
F = np.float32
with open("leaves.bin", "rb") as file:
    for name, kind, n, nw, nq, pal, rad, h in json.load(open("tree.json", encoding="utf-8")):
        gr = np.fromfile(file, dtype="<f4", count=n * 7).reshape(n, -1)
        file.seek(((nw * 18 + 3) // 4) * 4 + nq * 24 + ((nq + 3) // 4) * 4, 1)
        for x, y, z, sx, sy, sz, a in gr:
            if any(
                np.hypot(x - F(i), y - F(j)) < 0.04
                for i, j in [(-5.804, -21.947), (-8.947, -28.952), (-11.156, -17.939)]
            ):
                continue
            if kind != 2:
                nr += 1
            u = int((x + F(210)) * F(5))
            v = int((y + F(96)) * F(5))
            if not 10 < u < 3290 or not 10 < v < 1490:
                continue
            R = max(1, int((F(rad) * sx + F(0.21)) * F(5))) if kind != 2 else 3
            yy, xx = np.ogrid[-R : R + 1, -R : R + 1]
            mask = xx**2 + yy**2 <= R**2
            ar[v - R : v + R + 1, u - R : u + R + 1][mask] = 1
            if kind != 2:
                crowns[v, u] += min(F(3), sz ** F(1.5)) * F(430)
print("nonbush", nr)
u = np.clip(smoothing(ar, 1, 1), 0, 1)
v = smoothing(ar, 4, 3)
b = smoothing(ar, 16, 13)
forest = smoothing(crowns, 17, 15)
opacity = (
    0.25 * u
    + 0.21 * np.sqrt(np.clip(v, 0, 1))
    + 0.29 * np.clip(b, 0, 1) ** 0.57
    + 0.24 * np.clip(forest, 0, 1)
)
with open("ao.bin", "xb") as f:
    np.round(np.clip(opacity * 0.92, 0, 0.62) * 145).astype("u1").tofile(f)
