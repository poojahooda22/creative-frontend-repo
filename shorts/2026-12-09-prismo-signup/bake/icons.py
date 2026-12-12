"""The four tile icons (stopwatch, stepped pyramid with gear, rising bars with arrow, target with dart),
modelled from primitives and rendered in Blender 5.2 Cycles in the reference's isometric clay style:
silver and white bodies, one blue accent, soft studio light, transparent background.

  blender -b --factory-startup --python-exit-code 1 --python bake/icons.py -- <out dir> [preview|final] [name ...]

Each icon is framed automatically: its projected outline is fitted to the box the reference icon
fills in a 72 x 72 px image placed in the tile (measured from the reference screenshot).
Blender's axes: x right, y away, z up. The orthographic camera looks from (+1, -1, +1), so +y
recedes to the upper right of the picture and the -y and +x faces are the ones in view.
"""

import math
import os
import sys
import time

import bmesh
import bpy
from mathutils import Matrix, Vector

TAG = "prismo-icons"
FORMATS = {"preview": (288, 24), "final": (576, 192)}

# Where each icon's outline sits in its 72 x 72 image, as fractions (left, top, right, bottom).
FRAMES = {
    "stopwatch": (0.181, 0.222, 0.813, 0.931),
    "pyramid": (0.063, 0.133, 0.928, 0.879),
    "bars": (0.139, 0.097, 0.785, 0.899),
    "target": (0.118, 0.021, 0.865, 0.806),
}

# ---------------------------------------------------------------- colour and materials


def srgb_to_linear(value):
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4


def colour(hex_colour, alpha=1.0):
    return (*(srgb_to_linear(int(hex_colour[i : i + 2], 16) / 255) for i in (1, 3, 5)), alpha)


def set_inputs(node, values):
    for name, value in values.items():
        if name not in node.inputs:
            raise KeyError(f"{node.bl_idname} has no input {name!r}; has {[s.name for s in node.inputs]}")
        node.inputs[name].default_value = value


_materials = {}


def clay(hex_colour, roughness=0.55, sheen=0.0):
    """A matte painted surface, cached per colour."""
    key = (hex_colour, roughness, sheen)
    if key in _materials:
        return _materials[key]
    material = bpy.data.materials.new(f"clay {hex_colour}")
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    set_inputs(shader, {"Base Color": colour(hex_colour), "Roughness": roughness, "Specular IOR Level": 0.35})
    if sheen:
        set_inputs(shader, {"Coat Weight": sheen, "Coat Roughness": 0.25})
    _materials[key] = material
    return material


WHITE = "#F3F4F8"
SILVER = "#D5D8E1"
SILVER_DARK = "#A9ADB9"
GREY = "#8A8E9A"
GREY_DARK = "#63666F"
GREY_DEEP = "#45474F"
BLUE = "#4C66F5"
BLUE_LIGHT = "#8FA2FF"
BLUE_PALE = "#BCC8FF"

# ---------------------------------------------------------------- scene


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _materials.clear()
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


def world(scene, hex_colour, strength):
    w = bpy.data.worlds.new("world")
    w.use_nodes = True
    set_inputs(w.node_tree.nodes["Background"], {"Color": colour(hex_colour), "Strength": strength})
    scene.world = w


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def area_light(name, location, size, energy, hex_colour="#FFFFFF"):
    data = bpy.data.lights.new(name, "AREA")
    data.shape = "DISK"
    data.size = size
    data.energy = energy
    data.color = colour(hex_colour)[:3]
    light = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(light)
    light.location = location
    aim(light, (0.0, 0.0, 0.6))
    return light


def studio(scene, key=(-4.5, -6.0, 7.5)):
    """Soft key from the upper left and front, cool fill from the right, a rim from behind."""
    world(scene, "#9DA6C6", 0.3)
    area_light("key", key, 7.0, 1500.0)
    area_light("fill", (6.5, -3.5, 2.5), 6.0, 260.0, "#DCE3FF")
    area_light("rim", (1.5, 7.0, 6.0), 5.0, 520.0)


# ---------------------------------------------------------------- shapes


def link(name, mesh, material, smooth=True):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(material)
    if smooth:
        for polygon in obj.data.polygons:
            polygon.use_smooth = True
    return obj


def soften(obj, width, segments=3, angle=35.0):
    bevel = obj.modifiers.new("bevel", "BEVEL")
    bevel.width = width
    bevel.segments = segments
    bevel.limit_method = "ANGLE"
    bevel.angle_limit = math.radians(angle)
    normals = obj.modifiers.new("normals", "WEIGHTED_NORMAL")
    normals.keep_sharp = False
    normals.weight = 80
    return obj


def frame_matrix(origin, normal, up=(0.0, 0.0, 1.0)):
    """A frame whose z is `normal` and whose y leans toward `up`: for flat shapes drawn in u-v."""
    n = Vector(normal).normalized()
    u = Vector(up).cross(n)
    if u.length < 1e-6:
        u = Vector((1.0, 0.0, 0.0))
    u.normalize()
    v = n.cross(u).normalized()
    m = Matrix((u, v, n)).transposed().to_4x4()
    m.translation = Vector(origin)
    return m


def extrude(name, outline, depth, material, matrix, bevel=0.0, angle=35.0):
    """A flat shape from a 2D outline (counter-clockwise, in u-v), `depth` thick along the frame's z."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    front = [bm.verts.new((u, v, depth / 2)) for u, v in outline]
    back = [bm.verts.new((u, v, -depth / 2)) for u, v in outline]
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    count = len(outline)
    for i in range(count):
        j = (i + 1) % count
        bm.faces.new((front[i], back[i], back[j], front[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = link(name, mesh, material, smooth=False)
    obj.matrix_world = matrix
    if bevel > 0.0:
        soften(obj, bevel, 3, angle)
    return obj


def cylinder(name, radius, depth, matrix, material, bevel=0.0, vertices=128):
    """A cylinder whose axis is the frame's z."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=vertices, radius1=radius, radius2=radius, depth=depth)
    bm.to_mesh(mesh)
    bm.free()
    obj = link(name, mesh, material)
    obj.matrix_world = matrix
    if bevel > 0.0:
        soften(obj, bevel, 4, 50.0)
    return obj


def box(name, size, location, material, bevel=0.0, rotation=(0.0, 0.0, 0.0)):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()
    obj = link(name, mesh, material, smooth=False)
    obj.location = location
    obj.rotation_euler = rotation
    if bevel > 0.0:
        soften(obj, bevel, 3, 40.0)
    return obj


def frustum(name, bottom, top, height, z, material, bevel=0.0):
    """A square frustum (a layer of a stepped pyramid), axis-aligned, standing at height z."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    b, t = bottom / 2, top / 2
    low = [bm.verts.new((x, y, z)) for x, y in ((-b, -b), (b, -b), (b, b), (-b, b))]
    if top <= 1e-4:
        apex = bm.verts.new((0.0, 0.0, z + height))
        bm.faces.new(list(reversed(low)))
        for i in range(4):
            bm.faces.new((low[i], low[(i + 1) % 4], apex))
    else:
        high = [bm.verts.new((x, y, z + height)) for x, y in ((-t, -t), (t, -t), (t, t), (-t, t))]
        bm.faces.new(list(reversed(low)))
        bm.faces.new(high)
        for i in range(4):
            j = (i + 1) % 4
            bm.faces.new((low[i], low[j], high[j], high[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = link(name, mesh, material, smooth=False)
    if bevel > 0.0:
        soften(obj, bevel, 3, 25.0)
    return obj


def arc(cx, cy, r, a0, a1, steps):
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / steps), cy + r * math.sin(a0 + (a1 - a0) * i / steps)) for i in range(steps + 1)]


# ---------------------------------------------------------------- the icons


def stopwatch():
    # The dial sits on the isometric right face (looking along +x, a little toward the camera), so
    # the picture leans right at the top and the grey case shows as a crescent on the left.
    normal = Vector((1.0, -0.15, 0.15))
    body = frame_matrix((0.0, 0.0, 1.0), normal, up=(-0.106, -0.106, 1.0))
    n = normal.normalized()

    def at(depth):
        m = body.copy()
        m.translation = Vector((0.0, 0.0, 1.0)) + n * depth
        return m

    cylinder("case", 1.0, 0.52, at(0.0), clay("#C3C6D0", 0.42), bevel=0.13)
    cylinder("bezel", 0.93, 0.05, at(0.27), clay(SILVER_DARK, 0.4), bevel=0.02)
    cylinder("face", 0.84, 0.05, at(0.285), clay(WHITE, 0.6))
    # Elapsed time: a pale blue wedge from twelve to two o'clock.
    wedge = [(0.0, 0.0)] + [(0.78 * math.cos(a), 0.78 * math.sin(a)) for a in [math.radians(90 - 60 * i / 24) for i in range(25)]]
    extrude("elapsed", list(reversed(wedge)), 0.012, clay(BLUE_PALE, 0.6), at(0.314))
    for k in range(12):
        a = math.radians(90 - 30 * k)
        long = k % 3 == 0
        r0, r1 = (0.56, 0.74) if long else (0.62, 0.74)
        w = 0.05 if long else 0.035
        tick = [(r0, -w / 2), (r1, -w / 2), (r1, w / 2), (r0, w / 2)]
        c, s = math.cos(a), math.sin(a)
        extrude(f"tick{k}", [(u * c - v * s, u * s + v * c) for u, v in tick], 0.02, clay(GREY, 0.6), at(0.32))
    hand = [(-0.035, -0.08), (0.035, -0.08), (0.02, 0.66), (-0.02, 0.66)]
    extrude("hand", hand, 0.03, clay(BLUE, 0.45), at(0.34), bevel=0.008)
    cylinder("pin", 0.075, 0.06, at(0.35), clay(BLUE, 0.45), bevel=0.01, vertices=48)
    # Crown and stem on top, a pusher at ten o'clock.
    up = (body.to_3x3() @ Vector((0.0, 1.0, 0.0))).normalized()
    side = (body.to_3x3() @ Vector((-0.71, 0.71, 0.0))).normalized()
    centre = Vector((0.0, 0.0, 1.0))
    cylinder("stem", 0.09, 0.22, frame_matrix(centre + up * 1.08, up), clay(SILVER_DARK, 0.4), vertices=48)
    cylinder("crown", 0.2, 0.2, frame_matrix(centre + up * 1.24, up), clay(SILVER, 0.45), bevel=0.05, vertices=64)
    cylinder("pusher", 0.11, 0.2, frame_matrix(centre + side * 1.05, side), clay(SILVER, 0.45), bevel=0.04, vertices=48)


def pyramid():
    # Seven layers: a pale blue tip, two blues, then greys darkening to the base.
    layers = [BLUE_LIGHT, BLUE, "#3D51D6", "#C7CAD4", "#A2A6B2", "#80848F", "#5F626C", "#44464E"]
    base, height = 2.2, 2.7
    count = len(layers)
    gap = 0.035
    step = height / count
    for i, hex_colour in enumerate(reversed(layers)):
        z0 = i * step
        w0 = base * (1 - z0 / height)
        w1 = base * (1 - (z0 + step - gap) / height) if i < count - 1 else 0.0
        frustum(f"layer{i}", w0, w1, step - (gap if i < count - 1 else 0.0), z0, clay(hex_colour, 0.5), bevel=0.012)
    # A gear standing at the front right corner, facing the camera.
    teeth, r_out, r_in = 10, 0.76, 0.62
    outline = []
    for t in range(teeth):
        a = 2 * math.pi * t / teeth
        half = math.pi / teeth
        for frac, r in ((-0.55, r_in), (-0.32, r_out), (0.32, r_out), (0.55, r_in)):
            outline.append((r * math.cos(a + frac * half), r * math.sin(a + frac * half)))
    gear_at = frame_matrix((1.55, -0.65, 0.5), (0.55, -1.0, 0.25))
    extrude("gear", outline, 0.22, clay(WHITE, 0.45), gear_at, bevel=0.03)
    hub = gear_at.copy()
    hub.translation = gear_at.translation + (gear_at.to_3x3() @ Vector((0.0, 0.0, 0.08)))
    cylinder("hub", 0.27, 0.12, hub, clay(SILVER_DARK, 0.45), bevel=0.03, vertices=64)


def bars():
    # Four bars rising along +y (away and to the right), the tallest one blue.
    heights = [0.45, 0.8, 1.2, 1.75]
    tones = [SILVER, SILVER, SILVER, BLUE]
    for i, (h, hex_colour) in enumerate(zip(heights, tones)):
        y = -1.05 + i * 0.62
        box(f"bar{i}", (0.46, 0.46, h), (0.25, y, h / 2), clay(hex_colour, 0.5), bevel=0.035)
    # The arrow: a curved band climbing from front left to back right, with its head.
    p0, p1, p2 = Vector((-1.05, -0.6)), Vector((0.1, 0.0)), Vector((1.2, 2.6))
    samples = 28
    width = 0.24
    left, right = [], []
    for i in range(samples + 1):
        t = i / samples * 0.86
        p = (1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t * t * p2
        d = (2 * (1 - t) * (p1 - p0) + 2 * t * (p2 - p1)).normalized()
        nrm = Vector((-d.y, d.x))
        left.append(p + nrm * width / 2)
        right.append(p - nrm * width / 2)
    tip_t = 1.0
    end = (1 - 0.86) ** 2 * p0 + 2 * (1 - 0.86) * 0.86 * p1 + 0.86 ** 2 * p2
    tip = (1 - tip_t) ** 2 * p0 + 2 * (1 - tip_t) * tip_t * p1 + tip_t ** 2 * p2
    d = (tip - end).normalized()
    nrm = Vector((-d.y, d.x))
    head = [end + nrm * 0.3, tip + d * 0.2, end - nrm * 0.3]
    outline = [tuple(v) for v in right] + [tuple(head[2]), tuple(head[1]), tuple(head[0])] + [tuple(v) for v in reversed(left)]
    # Lay the band in a vertical plane that runs along the diagonal of the bars, a little in front.
    plane = frame_matrix((-0.35, -0.75, 0.6), (0.45, -1.0, 0.0))
    extrude("arrow", outline, 0.16, clay(BLUE, 0.45), plane, bevel=0.03, angle=40.0)


def target():
    normal = Vector((0.25, -1.0, 0.3))
    n = normal.normalized()
    centre = Vector((-0.25, 0.0, 1.35))
    rings = [(0.85, BLUE), (0.68, WHITE), (0.51, BLUE), (0.34, WHITE), (0.17, BLUE)]
    for i, (r, hex_colour) in enumerate(rings):
        m = frame_matrix(centre + n * (0.02 * i), normal)
        cylinder(f"ring{i}", r, 0.22 if i == 0 else 0.2, m, clay(hex_colour, 0.5), bevel=0.05 if i == 0 else 0.0)
    # Three legs: two splayed in front of the board, one behind.
    for k, (dx, dy) in enumerate(((-0.6, -0.35), (0.6, -0.35), (0.0, 0.7))):
        top = centre + Vector((dx * 0.5, dy * 0.3, -0.55))
        foot = centre + Vector((dx * 1.05, dy * 0.75, -1.1))
        axis = top - foot
        cylinder(f"leg{k}", 0.055, axis.length, frame_matrix((top + foot) / 2, axis), clay(SILVER_DARK, 0.5), vertices=32)
    # The dart: shaft into the centre from the upper right, white flights at the tail.
    face = centre + n * 0.12
    # Up and to the right on screen, and out of the board toward the viewer (screen axes: right
    # (1, 1, 0), up (-1, 1, 2), toward the camera (1, -1, 0.82)).
    direction = Vector((0.886, 0.175, 0.579)).normalized()
    shaft_len = 1.6
    mid = face + direction * shaft_len / 2
    cylinder("shaft", 0.055, shaft_len, frame_matrix(mid, direction), clay(SILVER_DARK, 0.4), vertices=32)
    tail = face + direction * shaft_len
    fin = [(0.0, 0.0), (0.5, 0.0), (0.6, 0.27), (0.07, 0.1)]
    for k in range(3):
        # Each fin lies in a plane through the shaft: u along the dart, v out to one side.
        side = Matrix.Rotation(2 * math.pi * k / 3, 3, direction) @ direction.orthogonal().normalized()
        basis = Matrix((direction, side, direction.cross(side))).transposed().to_4x4()
        basis.translation = tail - direction * 0.5
        extrude(f"fin{k}", fin, 0.025, clay(WHITE, 0.5), basis)

    # Two small up arrows, front left and right, facing the camera like the big one.
    def up_arrow(name, location, scale):
        shape = [(-0.07, 0.0), (0.07, 0.0), (0.07, 0.32), (0.17, 0.32), (0.0, 0.55), (-0.17, 0.32), (-0.07, 0.32)]
        shape = [(u * scale, v * scale) for u, v in shape]
        extrude(name, shape, 0.09 * scale, clay(BLUE, 0.45), frame_matrix(location, (0.45, -1.0, 0.0)), bevel=0.015)

    up_arrow("up-left", (-0.45, -0.95, 0.15), 0.95)
    up_arrow("up-right", (1.9, -0.55, 1.45), 0.95)


# ---------------------------------------------------------------- the dashboard's three (2026-12-12)


def round_rect(x0, y0, x1, y1, radii, steps=8):
    """A rectangle outline, counter-clockwise from the bottom right, with a radius per corner
    (bottom right, top right, top left, bottom left); 0 keeps a corner sharp."""
    corners = [(x1, y0, radii[0], -90), (x1, y1, radii[1], 0), (x0, y1, radii[2], 90), (x0, y0, radii[3], 180)]
    points = []
    for cx, cy, r, start in corners:
        if r <= 0:
            points.append((cx, cy))
            continue
        ox = cx - r if cx == x1 else cx + r
        oy = cy - r if cy == y1 else cy + r
        for i in range(steps + 1):
            a = math.radians(start + 90 * i / steps)
            points.append((ox + r * math.cos(a), oy + r * math.sin(a)))
    return points


def band(points, width):
    """A flat band `width` wide along a polyline in u-v, as a closed outline."""
    pts = [Vector(p) for p in points]
    left, right = [], []
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        n = Vector((-d.y, d.x))
        left.append(p + n * width / 2)
        right.append(p - n * width / 2)
    return [tuple(v) for v in right] + [tuple(v) for v in reversed(left)]


def at(base, u, v, w):
    """The frame `base` moved to its own local point (u, v, w)."""
    m = base.copy()
    m.translation = base @ Vector((u, v, w))
    return m


def torus(name, major, minor, matrix, material, segments=64, sides=20):
    """A ring around the frame's z axis."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for i in range(segments):
        a = 2 * math.pi * i / segments
        centre = Vector((math.cos(a), math.sin(a), 0.0))
        rings.append([bm.verts.new(centre * major + (centre * math.cos(b) + Vector((0, 0, math.sin(b)))) * minor) for b in (2 * math.pi * j / sides for j in range(sides))])
    for i in range(segments):
        a, b = rings[i], rings[(i + 1) % segments]
        for j in range(sides):
            k = (j + 1) % sides
            bm.faces.new((a[j], b[j], b[k], a[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = link(name, mesh, material)
    obj.matrix_world = matrix
    return obj


def glyph(name, text, size, depth, matrix, material, font_path):
    """Text extruded `depth` thick, centred on the frame and facing its z axis."""
    curve = bpy.data.curves.new(name, "FONT")
    curve.body = text
    curve.size = size
    curve.extrude = depth / 2
    curve.bevel_depth = depth * 0.25
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    curve.font = bpy.data.fonts.load(font_path)
    obj = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(material)
    obj.matrix_world = matrix
    return obj


GRID_GREY = "#A9ADB9"


def events():
    # A desk calendar on a tent stand: the ridge with its rings runs along y, the page slopes toward +x
    # (the viewer's right) and the stand toward -x, about equally (measured from the shot's outline:
    # each foot sits about 0.45 of the height out). The end facing -y is closed by a grey triangle.
    ridge, foot, back, half_w = 1.85, 0.82, 0.9, 1.3
    normal = Vector((ridge, 0.0, foot)).normalized()
    length = Vector((foot, 0.0, -ridge)).length
    page = frame_matrix((foot / 2, 0.0, ridge / 2), normal)
    half_l, thick, header = length / 2, 0.15, 0.32
    split = half_l - header
    extrude("page", round_rect(-half_w, -half_l, half_w, split, (0.12, 0, 0, 0.12)), thick, clay(WHITE, 0.55), page, bevel=0.03)
    extrude("header", round_rect(-half_w, split, half_w, half_l, (0, 0.12, 0.12, 0)), thick, clay(BLUE, 0.5), page, bevel=0.03)
    # Five weeks of five days; two pale days at the top left, two marked days near the bottom right.
    accents = {(0, 0): BLUE_LIGHT, (0, 1): BLUE_LIGHT, (3, 3): BLUE, (3, 4): BLUE}
    col_pitch, row_pitch = 0.44, 0.29
    for row in range(5):
        for col in range(5):
            u = (col - 2) * col_pitch
            v = split - 0.22 - row * row_pitch
            tone = accents.get((row, col), GRID_GREY)
            extrude(f"day{row}{col}", round_rect(-0.15, -0.105, 0.15, 0.105, (0.045,) * 4), 0.03, clay(tone, 0.55), at(page, u, v, thick / 2 + 0.012))
    # The stand: a grey panel from the ridge down to -x.
    back_normal = Vector((-ridge, 0.0, back)).normalized()
    back_half = Vector((back, 0.0, ridge)).length / 2
    stand = frame_matrix((-back / 2, 0.0, ridge / 2), back_normal)
    extrude("stand", round_rect(-half_w, -back_half, half_w, back_half - 0.05, (0.1, 0, 0, 0.1)), 0.08, clay("#9DA1AD", 0.55), stand, bevel=0.02)
    # Five binding rings over the ridge, their axis along y.
    for k in range(5):
        y = (k - 2) * 0.44
        torus(f"ring{k}", 0.15, 0.03, frame_matrix((0.02, y, ridge + 0.05), (0.0, 1.0, 0.0)), clay(SILVER_DARK, 0.35))
    # The ends: grey triangles just inside the panels' edges, so the edges show as a light rim.
    for side in (-1.0, 1.0):
        end = frame_matrix((0.0, side * (half_w - 0.06), 0.0), (0.0, side, 0.0))
        corner = [(foot - 0.06, 0.02), (0.0, ridge - 0.1), (-back + 0.06, 0.02)]
        extrude(f"end{side:+.0f}", corner if side < 0 else list(reversed(corner)), 0.04, clay("#8A8E9A", 0.55), end)


def ipo():
    # A document standing on its foot, its face toward +x, with a corner folded at the top right and a
    # coin standing in front of its lower right.
    face = frame_matrix((0.0, 0.0, 1.6), (1.0, 0.0, 0.0))
    half_w, half_h, thick, fold = 1.0, 1.6, 0.34, 0.42
    sheet = round_rect(-half_w, -half_h, half_w, half_h, (0.1, 0, 0.1, 0.1))
    # Cut the top right corner diagonally for the fold.
    sheet = [p for p in sheet if not (p[0] > half_w - fold + 1e-6 and p[1] > half_h - fold + 1e-6)]
    i = next(k for k, p in enumerate(sheet) if p[1] >= half_h - 1e-6)
    sheet[i:i] = [(half_w, half_h - fold), (half_w - fold, half_h)]
    extrude("sheet", sheet, thick, clay(WHITE, 0.55), face, bevel=0.025)
    flap = [(half_w - fold, half_h - fold), (half_w, half_h - fold), (half_w - fold, half_h)]
    extrude("fold", flap, 0.03, clay("#D9DCE5", 0.5), at(face, -0.02, -0.02, thick / 2 + 0.012))
    # A small bar chart near the top: grey, grey, the blue one, a pale one.
    for k, (h, tone) in enumerate(((0.46, GREY_DARK), (0.66, GREY), (0.88, BLUE), (0.36, "#D2D5DE"))):
        u0 = -0.6 + k * 0.2
        extrude(f"bar{k}", round_rect(u0, 0.55, u0 + 0.13, 0.55 + h, (0.02,) * 4), 0.04, clay(tone, 0.5), at(face, 0.0, 0.0, thick / 2 + 0.018))
    # Lines of text below it.
    for k, width in enumerate((1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 0.8)):
        v = 0.22 - k * 0.26
        extrude(f"line{k}", round_rect(-0.75, v, -0.75 + width, v + 0.07, (0.035,) * 4), 0.02, clay("#C3C6CF", 0.55), at(face, 0.0, 0.0, thick / 2 + 0.008))
    # The coin: a pale rim, a blue face, a white dollar sign.
    centre = Vector((thick / 2 + 0.22, 0.8, 0.74))
    coin = frame_matrix(centre, (1.0, 0.0, 0.0))
    cylinder("rim", 0.88, 0.24, coin, clay(BLUE_LIGHT, 0.45), bevel=0.06)
    cylinder("face", 0.74, 0.27, coin, clay(BLUE, 0.45), bevel=0.03)
    glyph("dollar", "$", 1.36, 0.06, at(coin, 0.0, 0.03, 0.155), clay(WHITE, 0.45), "C:/Windows/Fonts/arialbd.ttf")


def backtesting():
    # A stack of paper lying flat, a chart printed along its front edge, and a magnifier held over it.
    extrude("stack", round_rect(-0.95, -1.45, 0.95, 1.45, (0.12,) * 4), 0.16, clay("#D8DBE3", 0.55), frame_matrix((0.0, 0.0, 0.08), (0.0, 0.0, 1.0)), bevel=0.035)
    top = frame_matrix((0.0, 0.0, 0.2), (0.0, 0.0, 1.0))
    extrude("sheet", round_rect(-0.89, -1.39, 0.89, 1.39, (0.1,) * 4), 0.08, clay(WHITE, 0.55), top, bevel=0.025)
    surface = 0.24
    flat = frame_matrix((0.0, 0.0, surface), (0.0, 0.0, 1.0))
    # The chart: a pale panel along the front-left edge with a falling zigzag on it.
    extrude("panel", round_rect(-0.78, -1.25, 0.8, -0.22, (0.06,) * 4), 0.02, clay("#C5CEFF", 0.55), at(flat, 0.0, 0.0, 0.012))
    # In this flat frame u is +x and v is +y: the line runs along x and swings in y.
    zig = [(-0.66, -0.45), (-0.5, -0.65), (-0.34, -0.52), (-0.17, -0.8), (0.0, -0.64), (0.18, -0.92), (0.36, -0.75), (0.54, -1.03), (0.7, -0.9)]
    extrude("zigzag", band(zig, 0.05), 0.02, clay(BLUE, 0.45), at(flat, 0.0, 0.0, 0.026))
    # Grey figures toward the back right.
    for k in range(3):
        x0 = -0.05 + k * 0.26
        extrude(f"figure{k}", round_rect(x0, 0.25, x0 + 0.13, 1.0 - k * 0.12, (0.04,) * 4), 0.03, clay(SILVER_DARK, 0.5), at(flat, 0.0, 0.0, 0.016))
    for k in range(2):
        extrude(f"rule{k}", round_rect(-0.7 + k * 0.22, 0.3, -0.7 + k * 0.22 + 0.07, 1.15, (0.03,) * 4), 0.02, clay("#CDD1DA", 0.55), at(flat, 0.0, 0.0, 0.012))
    # The magnifier over the front-left: a silver ring, a pale lens with the line magnified, a blue handle.
    lens_normal = Vector((0.0, -0.08, 1.0)).normalized()
    centre = Vector((-0.55, -0.95, 0.85))
    lens = frame_matrix(centre, lens_normal)
    torus("ring", 0.62, 0.085, lens, clay(SILVER, 0.35))
    cylinder("glass", 0.58, 0.04, lens, clay("#DFE5FF", 0.3))
    big_zig = [(-0.38, 0.1), (-0.2, -0.1), (-0.05, 0.04), (0.12, -0.18), (0.28, -0.02), (0.4, -0.14)]
    extrude("magnified", band(big_zig, 0.06), 0.02, clay(BLUE, 0.45), at(lens, 0.0, 0.0, 0.03))
    toward = Vector((-1.0, 0.0, 0.5)).normalized()
    collar_at = centre + toward * 0.74
    cylinder("collar", 0.1, 0.15, frame_matrix(collar_at, toward), clay(SILVER_DARK, 0.4), vertices=48)
    grip_at = centre + toward * 1.22
    cylinder("handle", 0.09, 0.85, frame_matrix(grip_at, toward), clay(BLUE, 0.45), bevel=0.045, vertices=48)


FRAMES.update(
    {
        # Measured from the dashboard shot, less about a pixel of JPEG halo on each side.
        "events": (0.079, 0.124, 0.893, 0.905),
        "ipo": (0.145, 0.124, 0.826, 0.918),
        "backtesting": (0.026, 0.097, 0.946, 0.825),
    }
)

BUILDERS = {
    "stopwatch": stopwatch,
    "pyramid": pyramid,
    "bars": bars,
    "target": target,
    "events": events,
    "ipo": ipo,
    "backtesting": backtesting,
}
# The stopwatch dial, the calendar page and the document face the isometric right side, so their
# key light comes from the front right.
KEYS = {"stopwatch": (4.5, -6.5, 6.5), "events": (4.5, -6.5, 6.5), "ipo": (4.5, -6.5, 6.5)}

# ---------------------------------------------------------------- camera and framing


def isometric_camera(scene):
    data = bpy.data.cameras.new("camera")
    data.type = "ORTHO"
    cam = bpy.data.objects.new("camera", data)
    scene.collection.objects.link(cam)
    cam.location = Vector((1.0, -1.0, 0.82)).normalized() * 20.0
    aim(cam, (0.0, 0.0, 0.0))
    scene.camera = cam
    return cam


def fit(scene, cam, box_fraction):
    """Sets the orthographic scale and shift so every mesh's projected outline fills the box."""
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    to_cam = cam.matrix_world.inverted()
    xs, ys = [], []
    for obj in scene.objects:
        if obj.type != "MESH":
            continue
        evaluated = obj.evaluated_get(depsgraph)
        mesh = evaluated.to_mesh()
        world = evaluated.matrix_world
        for v in mesh.vertices:
            p = to_cam @ (world @ v.co)
            xs.append(p.x)
            ys.append(p.y)
        evaluated.to_mesh_clear()
    u0, v0, u1, v1 = box_fraction
    span_x, span_y = max(xs) - min(xs), max(ys) - min(ys)
    scale = max(span_x / (u1 - u0), span_y / (v1 - v0))
    cam.data.ortho_scale = scale
    # The outline's centre goes to the box's centre (image v grows downward, camera y upward).
    cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    cam.data.shift_x = cx / scale - ((u0 + u1) / 2 - 0.5)
    cam.data.shift_y = cy / scale + ((v0 + v1) / 2 - 0.5)
    print(f"[{TAG}] fit: outline {span_x:.2f} x {span_y:.2f}, ortho {scale:.3f}")


def render(scene, path, size, samples):
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.filepath = path
    started = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"[{TAG}] {os.path.basename(path)} {size}px {samples} samples: {time.time() - started:.1f}s")


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if not argv:
        raise SystemExit("usage: ... -- <out dir> [preview|final] [name ...]")
    out_dir = os.path.abspath(argv[0])
    quality = argv[1] if len(argv) > 1 else "preview"
    names = argv[2:] or list(BUILDERS)
    size, samples = FORMATS[quality]
    os.makedirs(out_dir, exist_ok=True)
    for name in names:
        scene = reset_scene()
        studio(scene, KEYS.get(name, (-4.5, -6.0, 7.5)))
        BUILDERS[name]()
        cam = isometric_camera(scene)
        fit(scene, cam, FRAMES[name])
        render(scene, os.path.join(out_dir, f"{name}.png"), size, samples)


main()
