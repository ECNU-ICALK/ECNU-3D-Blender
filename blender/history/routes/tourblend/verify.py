# SPDX-License-Identifier: MIT
import json
import math
from pathlib import Path

import bpy
from mathutils import Vector

base = Path(__file__).resolve().parent
seq = json.loads((base / "frames.json").read_text(encoding="utf-8"))
s = bpy.context.scene
print(
    "ACTIVE",
    s.name,
    s.frame_current,
    s.camera.name,
    s.frame_start,
    s.frame_end,
    s.use_preview_range,
    "scenes",
    len(bpy.data.scenes),
)
assert (
    s.name.startswith("00")
    and s.frame_current == s.frame_start == 81
    and s.frame_end == 6187
    and not s.use_preview_range
)
assert len(s.timeline_markers) == 15 and len(bpy.data.scenes) == 7
assert not [a.name for a in bpy.data.images if a.source == "FILE" and not a.packed_file]
views = [a.spaces.active for a in bpy.context.screen.areas if a.type == "VIEW_3D"]
assert all(
    v.camera == s.camera and not v.use_local_camera and v.region_3d.view_perspective == "CAMERA"
    for v in views
)
assert all(n.scene == s for n in s.node_tree.nodes if n.type == "R_LAYERS")
assert all(s.render.filepath for s in bpy.data.scenes)
site = next(sc for sc in bpy.data.scenes if sc.name.startswith("01"))
assert site.frame_current == 80 and len(site.timeline_markers) == 51
src = site.camera.animation_data.action.fcurves
walk = next(t.camera for t in s.timeline_markers if t.frame == 849).animation_data.action.fcurves
assert len(src) == len(walk) == 6
for a, b in zip(src, walk):
    assert len(a.keyframe_points) == len(b.keyframe_points)
    assert (a.data_path, a.array_index) == (b.data_path, b.array_index)
    m = max(abs(a.evaluate(i) - b.evaluate(i + 769)) for i in range(80, 4843))
    print("FC", a.data_path, a.array_index, "keys", len(a.keyframe_points), "max delta", m)
    assert m < 0.0005
for m in seq:
    k = m["id"]
    start = m["start"]
    end = m["end"]
    middle = (start + end) // 2
    extra = [1150, 1400, 1850, 2450, 2950, 3350, 3800, 4500, 4900, 5270, 5510, 5600] if k == 80 else []
    for f in sorted([start, middle, end] + extra):
        s.frame_set(f)
        bpy.context.view_layer.update()
        cam = s.camera
        assert cam["参考视点"] == k and cam.name == m["name"] and all(v.camera == cam for v in views), (
            f,
            cam.name,
        )
        assert cam.animation_data.action_slot and all(math.isfinite(t) for t in cam.location)
        if k == 80:
            a = Vector([c.evaluate(f - 769) for c in src[:3]])
            assert (a - cam.location).length < 0.0005, (f, a, cam.location)
        instances = [
            o
            for o in s.objects
            if o.instance_type == "COLLECTION"
            and o.name.startswith("独立布景")
            and not o.hide_viewport
            and not o.hide_render
        ]
        indoors = k in [15, 18, 40, 42, 43]
        assert len(instances) == int(indoors), [f, len(instances)]
        assert abs(s.world.node_tree.nodes["室内外光照"].inputs[0].default_value - int(indoors)) < 1.0e-6
        graph = bpy.context.evaluated_depsgraph_get()
        mats = []
        if indoors:
            lamp_count = 0
            for obs in graph.object_instances:
                if (
                    obs.is_instance
                    and obs.object.type == "LIGHT"
                    and obs.parent
                    and obs.parent.name.startswith("独立布景")
                ):
                    lamp_count += 1
                if (
                    obs.is_instance
                    and obs.object.type == "MESH"
                    and obs.parent
                    and obs.parent.name.startswith("独立布景")
                ):
                    mats.append((obs.object.name, obs.matrix_world.copy(), obs.object.data))
            assert len(mats) and lamp_count > 0, (f, lamp_count)
        else:
            for o in s.objects:
                if o.type == "MESH" and not o.hide_viewport and not o.hide_render:
                    mats.append((o.name, o.matrix_world.copy(), o.data))
        # Test actual mesh vertices against the camera frustum, including instantiated sets.
        M = cam.calc_matrix_camera(graph, x=1920, y=1080) @ cam.matrix_world.inverted()
        found = 0
        for name, mat, mesh in mats:
            if len(mesh.vertices) == 0:
                continue
            P = M @ mat
            for j in range(0, len(mesh.vertices), 1 + len(mesh.vertices) // 64):
                x, y, z, w = P @ mesh.vertices[j].co.to_4d()
                if abs(x) < w * 0.9 and abs(y) < w * 0.9 and abs(z) < w:
                    found += 1
                    if found >= 12:
                        break
            if found >= 12:
                break
        print(
            "FRAME",
            f,
            cam.name,
            "viewport",
            views[0].camera == cam,
            "pos",
            tuple(round(d, 2) for d in cam.location),
            "in frame",
            found,
            "world mix",
            int(indoors),
            flush=True,
        )
        assert found > 0
print("PASS", len(seq), "shots")
