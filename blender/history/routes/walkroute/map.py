# SPDX-License-Identifier: MIT
"""North-up, 1 SVG unit per Blender metre. Data © OpenStreetMap contributors, ODbL 1.0."""

import json
import math
from pathlib import Path

here = Path.cwd()


def geo(name):
    return json.loads((here.parent / "geo" / (name + ".json")).read_text(encoding="utf-8"))


campus = geo("campus")
context = geo("context")


def visible(all_objects):
    for f in all_objects:
        if not f["pts"]:
            continue
        x, y = zip(*f["pts"])
        if max(x) > -235 and min(x) < 475 and max(y) > -145 and min(y) < 225:
            yield f


def path(points, closed=False):
    return "M" + " ".join(f"{x:.1f},{-y:.1f}" for x, y in points) + ("Z" if closed else "")


def outline(f):
    return path(f["pts"], f["closed"]) + "".join(path(p, True) for p in f.get("holes", []) if p)


def polygon(cx, cy, rotation, w, h):
    a, b = math.cos(rotation), math.sin(rotation)
    return path(
        [
            (cx + a * x - b * y, cy + b * x + a * y)
            for x, y in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2))
        ],
        True,
    )


def draw(d, fill, edge="none", width=0):
    stroke = f' stroke="{edge}" stroke-width="{width:g}"' if width else ""
    svg.append(f'<path d="{d}" fill="{fill}"{stroke}/>')


axis = {
    97673840,
    97673841,
    97673847,
    97673850,
    97673851,
    97674422,
    97674425,
    375892089,
    375892090,
    97673844,
    97674420,
}


def road_width(f):
    # As in site.py, with slightly heavier footpaths for the minimap.
    tags = f["tags"]
    key = f["id"]
    if key in {375220473, 113662986, 114518353, 114518330, 114518335}:
        return 3.4
    if key == 379718919:
        return 1.9
    if tags.get("bridge"):
        return 8.3 if key in axis else 4.8
    if key in axis:
        return 6.6 if key in (97673844, 97674420) else 8
    if tags["highway"] in {"footway", "pedestrian", "steps", "path", "cycleway"}:
        return 2.6
    return 6.03


svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-220 -210 680 340" fill-rule="evenodd" stroke-linejoin="round" stroke-linecap="round">',
    '<rect x="-220" y="-210" width="680" height="340" fill="#dce7dc"/>',
]
for f in visible(campus["boundary"]):
    draw(outline(f), "#dce7dc", "#b1c8b8", 1.05)
for f in visible(campus["green"]):
    if not f["closed"]:
        continue
    t = f["tags"]
    col = {"forest": "#aec9b6", "meadow": "#b9d6b1"}.get(
        t.get("landuse"), "#b7d0b9" if t.get("natural") == "scrub" else "#c8ddc7"
    )
    draw(outline(f), col)
for f in visible(campus["sports"]):
    if f["closed"]:
        draw(outline(f), "#d9d4bf" if f["tags"].get("leisure") == "track" else "#c2d7ba", "#f8f7ea", 0.7)
for f in visible(campus["barriers"]):
    if f["tags"].get("barrier") == "hedge":
        draw(outline(f), "none", "#a9c6af", 0.86)
for f in visible(campus["water"]):
    draw(outline(f), "#a4cdd0", "#84b8ba", 0.9)
# Extend the two modeled paved forecourts and the adjacent Zhongshan North Road.
draw(polygon(410.8, 94, math.radians(16.25), 47, 36), "#f4f1e6", "#d7d9cc", 0.6)
draw(polygon(-109.9, -50.7, math.radians(15), 33, 42), "#f4f1e6", "#d7d9cc", 0.6)
roads = []
for f in visible(context["roads"]):
    if f["tags"].get("name") == "中山北路" and f["tags"]["highway"] == "primary":
        roads.append((outline(f), 11.35))
for f in visible(campus["roads"]):
    if f["id"] == 380390654 or f["tags"].get("tunnel") == "yes":
        continue
    if f["tags"].get("area") == "yes":
        draw(outline(f), "#fffdf4")
    else:
        roads.append((outline(f), road_width(f)))
a, b = math.cos(0.2613), math.sin(0.2613)


def steps(offset, lateral=0):
    return (-159.629 - a * offset - b * lateral, 63.292 - b * offset + a * lateral)


roads.append((path([steps(-21), steps(19.65)]), 7.9))
for stroke, add in [("#d0d4c8", 1.4), ("#fffdf4", 0)]:
    for d, w in roads:
        draw(d, "none", stroke, w + add)
for f in visible(campus["buildings"]):
    draw(outline(f), "#c7cdca", "#939f9e", 0.82)
# Stair and glass entrance correspond to the modeled east podium, walkentry/addon.py.
draw(polygon(*steps(12.8), 0.2613, 4.4, 7.7), "#ecece4", "#a7b4af", 0.45)
draw(polygon(*steps(17.87), 0.2613, 6.54, 19.2), "#ecece4", "#a7b4af", 0.45)
for s in (0, 6.38):
    for i in range(0, 12, 2):
        u = s + 0.022 + 0.405 * i
        draw(path([steps(u, -3.84), steps(u, 3.84)]), "none", "#b5c1b9", 0.39)
svg.append("</svg>")
with (here / "map.svg").open("x", encoding="utf-8", newline="\n") as stream:
    stream.write("\n".join(svg))
