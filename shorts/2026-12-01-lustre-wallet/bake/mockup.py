"""The screen for the presentation clips of the page: a laptop's lid alone, facing the camera, on a clear
background. The recording of the page is laid into the screen afterwards and the backdrop and the lid's shadow
are drawn under it, so the screen is rendered as a hole and the place of that hole in pixels is written beside
the picture.

  blender -b --python bake/mockup.py -- <work folder> <4x3|16x9> [preview|final]

Writes <work>/screen-<format>.png and <work>/screen-<format>.json: the screen's and the lid's boxes in pixels,
the lid's corner radius and the gaps round it.
"""

import json
import math
import os
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

sys.dont_write_bytecode = True  # no __pycache__ folder beside these scripts
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import lib  # noqa: E402  (the path line above has to run first)

PI = math.pi
HEIGHT = 10.0  # the picture is this many units tall

# The formats: pixel size, and how tall the lid stands in the picture. "even" sizes it so all four gaps match,
# which 4:3 allows (the lid is 1.49 wide to 1 tall). A 16:9 picture is wider than that, so there the lid stands
# 80% of the picture's height, with equal gaps above and below and wider ones at the sides.
FORMATS = {
    "4x3": {"size": (1600, 1200), "height": "even"},
    "16x9": {"size": (1920, 1080), "height": 864 / 1080},
}

# The lid, in scene units. The screen is 16:10, as a laptop's is, and the chin is deeper than the other bezels.
SCREEN_W = 8.4
SCREEN_H = SCREEN_W / 1.6
BEZEL_SIDE, BEZEL_TOP, CHIN = 0.25, 0.3, 0.42
LID_W = SCREEN_W + 2 * BEZEL_SIDE
LID_H = SCREEN_H + BEZEL_TOP + CHIN
LID_T = 0.12
LID_RADIUS = 0.32


def lights(scene):
    # As the clay pictures are lit: a soft sun from the top left and in front, an even pale sky.
    lib.set_world(scene, "#DDE6F5", 0.42)
    sun_data = bpy.data.lights.new("sun", "SUN")
    sun_data.energy = 3.4
    sun_data.angle = math.radians(18.0)
    sun_data.color = lib.colour("#FFF6EE")[:3]
    sun = bpy.data.objects.new("sun", sun_data)
    scene.collection.objects.link(sun)
    sun.rotation_euler = Vector((0.42, 0.62, -0.66)).to_track_quat("-Z", "Y").to_euler()


def lid(scale):
    """The lid, upright at the origin and facing the camera, with its screen as a hole and a camera in the
    middle of the top bezel. Returns the lid's objects and the screen."""
    s = scale
    # Satin silver for the back and the edge, glossy black for the bezel.
    alu = lib.plain("alu", "#DDE1E8", 0.36, **{"Metallic": 0.12, "Coat Weight": 0.25, "Coat Roughness": 0.18})
    bezel = lib.plain("bezel", "#050608", 0.3, **{"Coat Weight": 0.35, "Coat Roughness": 0.06})
    body = lib.slab("lid", LID_W * s, LID_H * s, LID_T * s, LID_RADIUS * s, [bezel, alu, alu], rim=0.02 * s)
    body.rotation_euler = (PI / 2, 0.0, 0.0)  # the slab faces +z; this turns its front towards the camera at -y
    face = -(LID_T * s / 2 + 0.004 * s)  # just in front of the bezel
    # The screen: a plane over the opening the bezel leaves, lifted because the chin is deeper than the top.
    lift = (CHIN - BEZEL_TOP) / 2 * s
    screen = lib.plane("screen", (SCREEN_W * s, SCREEN_H * s), (0.0, face, lift), (PI / 2, 0.0, 0.0), lib.plain("glass", "#000000", 0.2))
    screen.is_holdout = True
    # The camera: a small dark lens, a shade lighter than the bezel so it reads, flattened against the glass.
    lens = lib.plain("lens", "#15171C", 0.2, **{"Coat Weight": 0.6, "Coat Roughness": 0.04})
    camera = lib.sphere("camera", 0.036 * s, (0.0, face, LID_H * s / 2 - BEZEL_TOP * s / 2), lens, scale=(1.0, 0.3, 1.0))
    return [body, screen, camera], screen


def bounds(scene, objects, size):
    """Pixel box (left, top, right, bottom) of the objects' vertices as the camera sees them."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    xs, ys = [], []
    for obj in objects:
        evaluated = obj.evaluated_get(depsgraph)
        mesh = evaluated.to_mesh()
        for vertex in mesh.vertices:
            p = world_to_camera_view(scene, scene.camera, evaluated.matrix_world @ vertex.co)
            xs.append(p.x * size[0])
            ys.append((1.0 - p.y) * size[1])
        evaluated.to_mesh_clear()
    return min(xs), min(ys), max(xs), max(ys)


def main():
    arguments = sys.argv[sys.argv.index("--") + 1 :]
    work, name = arguments[0], arguments[1]
    mode = arguments[2] if len(arguments) > 2 else "final"
    fmt = FORMATS[name]
    size = fmt["size"]
    width, height = HEIGHT * size[0] / size[1], HEIGHT
    scene = lib.reset_scene("mockup")
    lib.camera(scene, Vector((0.0, -60.0, 0.0)), Vector((0.0, 0.0, 0.0)), ortho_scale=max(width, height))
    lights(scene)
    scene.render.resolution_x, scene.render.resolution_y = size

    # Built at scale 1 and measured, then rebuilt at the scale that gives the height the format asks for.
    probe, _ = lid(1.0)
    bpy.context.view_layer.update()
    left, top, right, bottom = bounds(scene, probe, size)
    for obj in probe:
        bpy.data.objects.remove(obj, do_unlink=True)
    if fmt["height"] == "even":
        # Equal gaps: width - w = height - h, with w = aspect * h.
        target = (size[0] - size[1]) / ((right - left) / (bottom - top) - 1.0)
    else:
        target = fmt["height"] * size[1]
    if not 0 < target < size[1]:
        raise SystemExit(f"[mockup] {name}: no lid height fits ({target:.0f} px)")
    scale = target / (bottom - top)
    parts, screen = lid(scale)
    bpy.context.view_layer.update()
    left, top, right, bottom = bounds(scene, parts, size)
    sl, st, sr, sb = bounds(scene, [screen], size)
    gaps = {"left": round(left, 1), "top": round(top, 1), "right": round(size[0] - right, 1), "bottom": round(size[1] - bottom, 1)}
    # The camera looks at the lid's middle, so it is centred; a gap pair that differs means the scene moved.
    if abs(gaps["left"] - gaps["right"]) > 0.5 or abs(gaps["top"] - gaps["bottom"]) > 0.5:
        raise SystemExit(f"[mockup] {name}: the lid is off centre: {gaps}")

    samples = 64 if mode == "preview" else 384
    suffix = "-preview" if mode == "preview" else ""
    os.makedirs(work, exist_ok=True)
    # Transparent film and nothing else in the scene: the picture holds only the lid, with the screen clear.
    lib.render(scene, os.path.join(work, f"screen-{name}{suffix}.png"), size, samples, transparent=True, tag="mockup")
    info = {
        "size": list(size),
        "screen": {"x": round(sl, 2), "y": round(st, 2), "w": round(sr - sl, 2), "h": round(sb - st, 2)},
        "lid": {"x": round(left, 1), "y": round(top, 1), "w": round(right - left, 1), "h": round(bottom - top, 1)},
        "radius": round(LID_RADIUS * scale * size[1] / height, 1),
        "gaps": gaps,
    }
    with open(os.path.join(work, f"screen-{name}{suffix}.json"), "w", encoding="utf-8") as file:
        json.dump(info, file, indent=1)
    print("[mockup]", json.dumps(info))


main()
