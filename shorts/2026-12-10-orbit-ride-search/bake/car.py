"""The ride's car: a white sedan rendered in Blender 5.2 Cycles on a transparent background.
`top` is the map marker, seen from straight above, nose up, the way ride apps draw cars on the
map; `side` is the ride option's picture, a three-quarter view from the front left on a soft
contact shadow.

  blender -b --factory-startup --python-exit-code 1 --python bake/car.py -- <out.png> [preview|final] [top|side]

Blender's axes: x right, y forward (the nose), z up. Sizes are metres of a compact sedan.
"""

import math
import os
import sys
import time

import bmesh
import bpy
from mathutils import Vector

TAG = "orbit-car"
FORMATS = {"preview": (192, 32), "final": (384, 256)}  # width (height is twice that), samples


def srgb_to_linear(value):
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4


def colour(hex_colour, alpha=1.0):
    return (*(srgb_to_linear(int(hex_colour[i : i + 2], 16) / 255) for i in (1, 3, 5)), alpha)


def set_inputs(node, values):
    for name, value in values.items():
        if name not in node.inputs:
            raise KeyError(f"{node.bl_idname} has no input {name!r}; has {[s.name for s in node.inputs]}")
        node.inputs[name].default_value = value


def material(name, hex_colour, roughness, coat=0.0, emission=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = m.node_tree.nodes["Principled BSDF"]
    set_inputs(shader, {"Base Color": colour(hex_colour), "Roughness": roughness})
    if coat:
        set_inputs(shader, {"Coat Weight": coat, "Coat Roughness": 0.06})
    if emission:
        set_inputs(shader, {"Emission Color": colour(emission), "Emission Strength": strength})
    return m


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    device = "CPU"
    for kind in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = kind
            prefs.refresh_devices()
        except (TypeError, ValueError, AttributeError) as error:
            print(f"[{TAG}] {kind} not usable: {error}")
            continue
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == kind
            device = kind
            break
    scene.cycles.device = "GPU" if device != "CPU" else "CPU"
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    print(f"[{TAG}] Cycles device: {device}")
    return scene


def light(name, location, size, energy, hex_colour="#FFFFFF", target=(0.0, 0.0, 0.6)):
    data = bpy.data.lights.new(name, "AREA")
    data.shape = "DISK"
    data.size = size
    data.energy = energy
    data.color = colour(hex_colour)[:3]
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def studio(scene):
    w = bpy.data.worlds.new("world")
    w.use_nodes = True
    set_inputs(w.node_tree.nodes["Background"], {"Color": colour("#AEB6C8"), "Strength": 0.32})
    scene.world = w
    light("key", (-4.0, 3.5, 6.0), 6.0, 1700.0)  # the hood and roof catch it from the upper left
    light("fill", (4.0, -3.0, 5.0), 7.0, 320.0, "#DDE4FF")
    # A low, weak light from behind: higher, it showed in the rear window as pale glass.
    light("rim", (0.0, -7.0, 1.2), 5.0, 110.0)


def box(name, size, location, mat, bevel, segments=4, taper=None):
    """A box (full dimensions `size`) with rounded edges. `taper` = (scale_x, scale_y, shift_y)
    narrows its top face and slides it back, for a cabin with sloped glass."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z *= size[2]
        if taper and v.co.z > 0:
            v.co.x *= taper[0]
            v.co.y *= taper[1]
            v.co.y += taper[2]
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = location
    obj.data.materials.append(mat)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    mod = obj.modifiers.new("bevel", "BEVEL")
    mod.width = bevel
    mod.segments = segments
    mod.limit_method = "NONE"
    normals = obj.modifiers.new("normals", "WEIGHTED_NORMAL")
    normals.keep_sharp = False
    return obj


def slab(name, width, length, height, r_front, r_rear, z0, mat, bevel, nose=0.0, steps=10):
    """A rounded-rectangle outline in plan, extruded up by `height`, its top and bottom edges
    softened. `nose` narrows the front end by that share of the width."""
    hw, hl = width / 2, length / 2
    pts = []
    for cx, cy, r, a0 in (
        (hw - r_front, hl - r_front, r_front, 0),
        (-hw + r_front, hl - r_front, r_front, 90),
        (-hw + r_rear, -hl + r_rear, r_rear, 180),
        (hw - r_rear, -hl + r_rear, r_rear, 270),
    ):
        for i in range(steps + 1):
            a = math.radians(a0 + 90 * i / steps)
            x, y = cx + r * math.cos(a), cy + r * math.sin(a)
            if nose and y > hl * 0.55:
                x *= 1.0 - nose * (y - hl * 0.55) / (hl * 0.45)
            pts.append((x, y))
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    verts = [bm.verts.new((x, y, 0.0)) for x, y in pts]
    face = bm.faces.new(verts)
    extruded = bmesh.ops.extrude_face_region(bm, geom=[face])
    top = [g for g in extruded["geom"] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=top, vec=(0.0, 0.0, height))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = (0.0, 0.0, z0)
    obj.data.materials.append(mat)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    mod = obj.modifiers.new("bevel", "BEVEL")
    mod.width = bevel
    mod.segments = 5
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(40.0)
    normals = obj.modifiers.new("normals", "WEIGHTED_NORMAL")
    normals.keep_sharp = False
    return obj


def wheels():
    """Four wheels: dark tyres on silver rims, just proud of the body's sides."""
    tyre = material("tyre", "#17181C", 0.7)
    rim = material("rim", "#B9BEC8", 0.25, coat=0.5)
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            loc = (sx * 0.83, sy * 1.36, 0.33)
            for name, radius, depth, mat in (("tyre", 0.33, 0.24, tyre), ("rim", 0.2, 0.25, rim)):
                bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=radius, depth=depth, location=loc, rotation=(0.0, math.pi / 2, 0.0))
                obj = bpy.context.active_object
                obj.name = f"{name}{sx}{sy}"
                obj.data.materials.append(mat)
                bpy.ops.object.shade_smooth()


def ground():
    """A floor that only catches the car's shadow, so the picture keeps its transparent back."""
    bpy.ops.mesh.primitive_plane_add(size=20.0, location=(0.0, 0.0, 0.0))
    floor = bpy.context.active_object
    floor.is_shadow_catcher = True


def build():
    paint = material("paint", "#F4F5F7", 0.3, coat=1.0)
    glass = material("glass", "#0C0F16", 0.06, coat=1.0)
    trim = material("trim", "#1A1C22", 0.5)
    head = material("headlight", "#F6F3EA", 0.2, emission="#FFF4DA", strength=1.5)
    tail = material("taillight", "#B3121A", 0.3, emission="#FF2A2A", strength=2.0)

    # The lower body: rounded, a little narrower at the nose than at the tail.
    slab("body", 1.8, 4.3, 0.62, 0.62, 0.5, 0.16, paint, 0.2, nose=0.08)
    # The cabin: glass, its top drawn in along the length so the windscreen and rear window are
    # long slopes that show from above; only thin strips of side glass.
    box("cabin", (1.46, 2.4, 0.5), (0.0, -0.2, 0.99), glass, 0.14, 5, taper=(0.9, 0.5, -0.04))
    # The roof: nearly as wide as the cabin's top, so the glass shows front and back.
    slab("roof", 1.28, 1.1, 0.05, 0.3, 0.26, 1.235, paint, 0.03)
    for side in (-1.0, 1.0):
        box(f"mirror{side}", (0.2, 0.1, 0.09), (side * 0.98, 0.72, 0.9), paint, 0.035, 3)
        box(f"headlight{side}", (0.4, 0.1, 0.09), (side * 0.56, 2.1, 0.62), head, 0.04, 3)
        box(f"taillight{side}", (0.42, 0.08, 0.09), (side * 0.58, -2.13, 0.66), tail, 0.035, 3)
    box("grille", (0.7, 0.06, 0.07), (0.0, 2.15, 0.5), trim, 0.02, 2)


def side_camera(scene, width_px):
    """Three-quarter view from the front left and a little above, on a long lens."""
    data = bpy.data.cameras.new("cam")
    data.lens = 85.0
    cam = bpy.data.objects.new("cam", data)
    scene.collection.objects.link(cam)
    cam.location = (-8.3, 9.2, 4.0)
    cam.rotation_euler = (Vector((0.0, 0.05, 0.62)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    data.sensor_fit = "HORIZONTAL"
    scene.camera = cam
    scene.render.resolution_x = width_px
    scene.render.resolution_y = round(width_px * 34 / 60)


def camera(scene, width_px):
    data = bpy.data.cameras.new("cam")
    data.type = "ORTHO"
    data.ortho_scale = 5.6  # the car's 4.32 m length plus room for its baked shadow
    cam = bpy.data.objects.new("cam", data)
    scene.collection.objects.link(cam)
    cam.location = (0.0, 0.0, 12.0)
    cam.rotation_euler = (0.0, 0.0, 0.0)  # looking down -z, image up = +y (the nose)
    scene.camera = cam
    scene.render.resolution_x = width_px
    scene.render.resolution_y = width_px * 2


def render(scene, path, samples):
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.filepath = path
    started = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"[{TAG}] {os.path.basename(path)} {samples} samples: {time.time() - started:.1f}s")


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if not argv:
        raise SystemExit("usage: ... -- <out.png> [preview|final] [top|side]")
    out = os.path.abspath(argv[0])
    width, samples = FORMATS[argv[1] if len(argv) > 1 else "preview"]
    view = argv[2] if len(argv) > 2 else "top"
    if view not in ("top", "side"):
        raise SystemExit(f"unknown view {view!r}: top or side")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    scene = reset_scene()
    studio(scene)
    build()
    # Both views bake their shadow in, so the page needs no CSS filter (a filter first appearing
    # mid-animation made the browser stall while it compiled one).
    ground()
    if view == "side":
        wheels()
        side_camera(scene, width * 2)
    else:
        camera(scene, width)
    render(scene, out, samples)


main()
