"""Renders the clay pictures of Lustre Wallet: the card faces' artwork, four tiles of the grid and the two
capsules of the sign-up scene. They follow one look, taken from four reference photographs of bank cards
(see SHORT.md): matte painted clay shapes, balanced on one another, standing face on in front of a flat
coloured wall, lit softly from the top left.

  blender -b --python bake/clay.py -- <work folder> preview bars
  blender -b --python bake/clay.py -- <work folder> final all

Every picture is built in the same rig: the wall is the plane y = 0, shapes stand in front of it (towards
-y), the camera looks along +y from a little above, orthographic. A picture is 10 units tall; `at(u, v)`
turns a place on the picture (0 to 1 across, 0 to 1 down) into the wall's x and z.
"""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

sys.dont_write_bytecode = True  # no __pycache__ folder beside these scripts
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import lib  # noqa: E402  (the path line above has to run first)

PI = math.pi
HEIGHT = 10.0  # every picture is this many units tall
TILT = math.radians(9.0)  # the camera looks down this much, so tops of shapes show as a thin band

# Sampled from the reference photographs, on lit faces.
ROYAL = "#0867AB"
BLUE = "#2A6DBC"
NAVY = "#1D3068"
NIGHT = "#15244B"
CYAN = "#15BED0"
SALMON = "#F2A99E"
CREAM = "#EBD9CB"
FROST = "#DCE6EA"
STEEL = "#86B3C3"
SKY = "#1578BD"


class Picture:
    """The wall and the camera for one picture of `aspect` (width over height)."""

    def __init__(self, scene, aspect, wall_hex):
        self.width, self.height = HEIGHT * aspect, HEIGHT
        self.scene = scene
        lib.set_world(scene, "#DDE6F5", 0.42)
        lib.plane("wall", (self.width * 3, self.height * 3), (0.0, 0.02, 0.0), (PI / 2, 0.0, 0.0),
                  clay("wall", wall_hex, grain=0.05))
        # The sun comes from the top left and in front: shadows fall onto the wall below and to the right.
        sun_data = bpy.data.lights.new("sun", "SUN")
        sun_data.energy = 3.4
        sun_data.angle = math.radians(18.0)
        sun_data.color = lib.colour("#FFF6EE")[:3]
        sun = bpy.data.objects.new("sun", sun_data)
        scene.collection.objects.link(sun)
        sun.rotation_euler = Vector((0.42, 0.62, -0.66)).to_track_quat("-Z", "Y").to_euler()
        target = Vector((0.0, 0.0, 0.0))
        eye = target + Vector((0.0, -math.cos(TILT), math.sin(TILT))) * 40.0
        lib.camera(scene, eye, target, ortho_scale=max(self.width, self.height))

    def at(self, u, v):
        """The wall's (x, z) under the picture point (u, v)."""
        return ((u - 0.5) * self.width, (0.5 - v) * self.height)


def clay(name, hex_colour, roughness=0.85, grain=0.4):
    """Matte painted clay with a fine stipple, as the reference's sculpted shapes have. Its sheen is kept low,
    or it would lift every dark colour towards grey."""
    material, nodes, links, shader = lib.new_material(name)
    lib.set_inputs(shader, {"Base Color": lib.colour(hex_colour), "Roughness": roughness, "Specular IOR Level": 0.12})
    coords = nodes.new("ShaderNodeTexCoord")
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 45.0
    noise.inputs["Detail"].default_value = 8.0
    links.new(coords.outputs["Object"], noise.inputs["Vector"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = grain
    bump.inputs["Distance"].default_value = 0.02
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    return material


def arc(cx, cz, radius, start, end, steps=64):
    """Points along a circle's arc, `start` to `end` in degrees, anticlockwise from +x."""
    return [(cx + radius * math.cos(math.radians(start + (end - start) * i / steps)),
             cz + radius * math.sin(math.radians(start + (end - start) * i / steps))) for i in range(steps + 1)]


def cutout(name, outline, depth, material, bevel=0.07, front=0.0):
    """A flat shape standing face on to the camera: `outline` ((x, z) points round it) pushed out `depth`
    towards the camera, its back `front` in front of the wall."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    back = [bm.verts.new((x, -front, z)) for x, z in outline]
    face = [bm.verts.new((x, -front - depth, z)) for x, z in outline]
    bm.faces.new(face)
    bm.faces.new(list(reversed(back)))
    count = len(outline)
    for i in range(count):
        j = (i + 1) % count
        bm.faces.new((back[i], back[j], face[j], face[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = lib.link_mesh(name, mesh)
    obj.data.materials.append(material)
    lib.soften(obj, bevel, 4, 30.0)
    return obj


def ball(name, x, z, radius, material, front=0.0):
    """A ball touching the wall (or `front` in front of it)."""
    return lib.sphere(name, radius, (x, -front - radius, z), material)


def ring(name, x, z, major, minor, material, front=0.0):
    """A thick ring standing face on."""
    return lib.torus(name, major, minor, (x, -front - minor, z), (PI / 2, 0.0, 0.0), material)


def tube(name, points, radius, material, front=0.0):
    """A round bar along (x, z) points with flat ends: a rod when it has two points, a bent arc with more."""
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = 10
    curve.use_fill_caps = True
    spline = curve.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for point, (x, z) in zip(spline.points, points):
        point.co = (x, -front - radius, z, 1.0)
    obj = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(material)
    return obj


# ---------------------------------------------------------------- the card faces


def shot_bars(scene):
    """The bars card's left panel (47% of the card, full height): a white crescent with a small blue ball on its
    raised tip, resting on a cyan dome that rises from the foot, on mid blue."""
    pic = Picture(scene, 0.4703 * 1.586, BLUE)
    # The dome's top at 74% down; the crescent's foot rests on it; the ball sits on the crescent's left end.
    dome_x, _ = pic.at(0.42, 0.0)
    cutout("dome", arc(dome_x, -10.4, 8.0, 0.0, 180.0, 128), 1.0, clay("cyan", CYAN))
    cx, cz = pic.at(0.56, 0.47)
    start, end, outer, inner = 196.0, 352.0, 2.55, 1.5
    cutout("crescent", arc(cx, cz, outer, start, end) + arc(cx, cz, inner, end, start), 0.9, clay("frost", FROST), front=0.15)
    middle = (outer + inner) / 2
    end_x, end_z = cx + middle * math.cos(math.radians(start)), cz + middle * math.sin(math.radians(start))
    # The end face looks back along the arc: (sin a, -cos a) at the start angle a.
    along = (math.sin(math.radians(start)), -math.cos(math.radians(start)))
    ball("bead", end_x + along[0] * 0.44, end_z + along[1] * 0.44, 0.42, clay("sky", SKY), front=0.3)
    return (952, 1276)


def shot_ring(scene):
    """The ring card's top band (63% of its height): a thick royal ring, a pale ball resting on its shoulder and
    a thin rod reaching to it, a steel dome rising at the right, on cyan."""
    pic = Picture(scene, 1.586 / 0.63, CYAN)
    rx, rz = pic.at(0.34, 0.52)
    major, minor = 2.75, 0.82
    ring("ring", rx, rz, major, minor, clay("royal", ROYAL))
    shoulder = math.radians(38.0)
    reach = major + minor + 0.92
    bx, bz = rx + reach * math.cos(shoulder), rz + reach * math.sin(shoulder)
    ball("ball", bx, bz, 0.92, clay("frost", "#CFDDE2"), front=0.1)
    tube("rod", [pic.at(0.2, 0.06), (bx - 0.6, bz + 0.62)], 0.09, clay("rod", "#2C8FD6"), front=0.5)
    dx, _ = pic.at(0.8, 0.0)
    cutout("dome", arc(dx, -11.2, 8.6, 0.0, 180.0, 128), 0.9, clay("steel", STEEL))
    ball("dot", *pic.at(0.62, 0.86), 0.32, clay("navy", NAVY), front=1.0)
    return (2024, 804)


def shot_cubes(scene):
    """The front card's top band (40.5 of its 63.05 parts): a pink bowl with a cream ball in it, balanced on a
    navy dome that rises from the band's foot, a small cream ball at the dome's side, on royal blue."""
    pic = Picture(scene, 100.0 / 40.5, ROYAL)
    dx, dz = pic.at(0.6, 1.0)
    dome_r = 3.6
    cutout("dome", arc(dx, dz - 0.6, dome_r, 0.0, 180.0, 96), 1.0, clay("night", NIGHT))
    top = dz - 0.6 + dome_r
    bowl_r = 2.5
    cutout("bowl", arc(dx + 0.2, top + bowl_r, bowl_r, 180.0, 360.0, 96), 1.1, clay("salmon", SALMON), front=0.1)
    ball("pearl", dx + 0.55, top + bowl_r + 0.95, 0.95, clay("cream", CREAM), front=0.2)
    ball("seed", dx - dome_r - 0.55, dz + 0.62, 0.62, clay("cream2", "#F0CDB6"), front=0.3)
    tube("rod", [pic.at(0.18, 0.18), pic.at(0.42, 0.32)], 0.08, clay("rod", "#3A86D0"), front=0.4)
    return (2024, 820)


def shot_sheets(scene):
    """The back card, whole face: a pink arc like a C with a cream ball on its top end, a thin blue rod through
    the ball, a small blue ball at the arc's foot and a blue wedge under it, on navy."""
    pic = Picture(scene, 1.586, NAVY)
    cx, cz = pic.at(0.6, 0.5)
    radius = 2.3
    tube("arc", arc(cx, cz, radius, 70.0, 330.0, 96), 0.62, clay("pink", "#E7A4A6"), front=0.1)
    top_x, top_z = cx + radius * math.cos(math.radians(70.0)), cz + radius * math.sin(math.radians(70.0))
    ball("pearl", top_x - 0.15, top_z + 1.25, 1.0, clay("cream", CREAM), front=0.2)
    tube("rod", [pic.at(0.42, 0.12), pic.at(0.88, 0.3)], 0.08, clay("rod", "#2C8FD6"), front=1.4)
    foot_x, foot_z = cx + radius * math.cos(math.radians(330.0)), cz + radius * math.sin(math.radians(330.0))
    ball("bead", foot_x + 0.2, foot_z + 0.75, 0.48, clay("sky", SKY), front=0.4)
    wx, wz = pic.at(0.47, 1.0)
    cutout("wedge", [(wx - 1.6, wz - 0.4), (wx + 1.4, wz - 0.4), (wx + 0.1, wz + 2.6)], 0.8, clay("blue", "#2350A8"))
    return (2024, 1276)


def shot_blocks(scene):
    """The mosaic card, whole face; the white number strip lies across 18.5% to 44.5% of it, so the shapes stand
    below: a royal half drum, a salmon block on it, a cream ball, a navy rod leaning on them, on periwinkle."""
    pic = Picture(scene, 1.586, "#C3D2EC")
    # Everything stays below 47% down, clear of the strip.
    dx, dz = pic.at(0.34, 1.0)
    cutout("drum", arc(dx, dz - 1.7, 3.4, 0.0, 180.0, 96), 1.0, clay("royal", ROYAL))
    top = dz - 1.7 + 3.4
    block = [(dx - 1.1, top), (dx + 1.4, top), (dx + 1.4, top + 1.6), (dx - 1.1, top + 1.6)]
    cutout("block", block, 1.0, clay("salmon", SALMON), bevel=0.16, front=0.1)
    ball("pearl", dx + 0.2, top + 1.6 + 0.72, 0.72, clay("cream", CREAM), front=0.25)
    tube("rod", [pic.at(0.58, 1.02), pic.at(0.8, 0.55)], 0.13, clay("navy", NAVY), front=0.6)
    # The bottom right corner is kept for the network's mark (card.css): the bead sits above it,
    # beside the rod's top, still clear of the strip.
    ball("bead", *pic.at(0.9, 0.56), 0.55, clay("cyan", CYAN), front=0.3)
    return (2024, 1276)


def shot_blush(scene):
    """The pale card's lower 70% (its number sits above): a frost crescent balanced on a cream dome with a
    salmon ball in its bowl, a small navy ball up to one side, on blush. The bottom right corner is kept
    for the network's mark (card.css), so nothing stands there."""
    pic = Picture(scene, 100.0 / 44.1, "#F3D8D2")
    dx, dz = pic.at(0.42, 1.0)
    dome_r = 3.1
    cutout("dome", arc(dx, dz - 0.9, dome_r, 0.0, 180.0, 96), 1.0, clay("cream", "#EFD9C6"))
    top = dz - 0.9 + dome_r
    outer, inner = 2.3, 1.35
    cutout("crescent", arc(dx + 0.3, top + outer, outer, 190.0, 350.0) + arc(dx + 0.3, top + outer, inner, 350.0, 190.0), 0.9,
           clay("frost", FROST), front=0.15)
    ball("berry", dx + 0.35, top + outer - inner + 0.85, 0.85, clay("salmon", SALMON), front=0.35)
    ball("dot", *pic.at(0.84, 0.43), 0.42, clay("navy", NAVY), front=0.3)
    return (2024, 893)


# ---------------------------------------------------------------- the headline pill and the sign-up capsules


def frieze(pic, items):
    """Shapes in a row along a long thin picture. Each item is (kind, u, size, hex) with u across the picture;
    every shape stands on the picture's foot, so the row reads as one shelf."""
    foot = -pic.height / 2
    for index, (kind, u, size, hex_colour) in enumerate(items):
        x, _ = pic.at(u, 0.0)
        material = clay(f"{kind}{index}", hex_colour)
        if kind == "dome":
            cutout(f"dome{index}", arc(x, foot - size * 0.25, size, 0.0, 180.0, 96), 0.9, material)
        elif kind == "bowl":
            cutout(f"bowl{index}", arc(x, foot + size * 0.95, size, 180.0, 360.0, 96), 0.9, material, front=0.1)
        elif kind == "ball":
            ball(f"ball{index}", x, foot + size, size, material, front=0.2)
        elif kind == "ring":
            ring(f"ring{index}", x, foot + size * 1.3, size, size * 0.3, material, front=0.1)
        elif kind == "rod":
            tube(f"rod{index}", [(x - size, foot + 0.3), (x + size, foot + pic.height * 0.82)], 0.11, material, front=0.5)


def shot_pill(scene):
    """The pill in the hero's headline (358 by 37 on the sheet): a shelf of small clay shapes on cyan."""
    pic = Picture(scene, 358.0 / 37.0, CYAN)
    frieze(pic, [("dome", 0.08, 4.6, ROYAL), ("ball", 0.2, 2.1, CREAM), ("bowl", 0.33, 3.3, SALMON), ("ring", 0.5, 2.9, NAVY),
                 ("rod", 0.62, 1.6, SKY), ("dome", 0.74, 3.8, FROST), ("ball", 0.86, 2.6, SALMON), ("dome", 0.97, 4.4, ROYAL)])
    return (1432, 148)


def shot_capsule_right(scene):
    """The sign-up scene's right capsule: 127 tall, from 455 across to the screen's right edge, so at least 7.4
    times as long as tall. Seen from its rounded left end: a shelf of clay shapes on royal blue."""
    pic = Picture(scene, 8.0, ROYAL)
    frieze(pic, [("ball", 0.07, 1.9, CREAM), ("dome", 0.17, 4.3, NAVY), ("bowl", 0.17, 2.6, SALMON), ("rod", 0.3, 1.4, CYAN),
                 ("ring", 0.42, 2.6, CYAN), ("dome", 0.56, 3.6, FROST), ("ball", 0.66, 1.5, SKY), ("bowl", 0.78, 2.8, CREAM),
                 ("dome", 0.92, 4.8, NIGHT)])
    return (2400, 300)


def shot_capsule_left(scene):
    """The sign-up scene's left capsule: 127 tall, from the screen's left edge to 572 across, seen from its
    rounded right end: a shelf of clay shapes on cyan, the busiest part at the right."""
    pic = Picture(scene, 5.4, CYAN)
    frieze(pic, [("dome", 0.08, 4.0, FROST), ("ball", 0.24, 1.6, NAVY), ("ring", 0.42, 2.7, ROYAL), ("bowl", 0.6, 2.6, SALMON),
                 ("ball", 0.6, 1.2, CREAM), ("dome", 0.8, 4.2, NAVY), ("ball", 0.93, 1.9, CREAM)])
    return (1620, 300)


# ---------------------------------------------------------------- four tiles of the grid


def shot_partners(scene):
    """The partners tile ("+12 banks"), in its tall layout's shape (357 by 486); the short layout shows its top 252,
    the words sit on the left. A balancing tower on the right, on royal blue: a navy dome, a salmon bowl on it,
    a cream ball in the bowl, a cyan ring standing on the ball, a small ball on the ring and a rod."""
    pic = Picture(scene, 357.0 / 486.0, ROYAL)
    dx, dz = pic.at(0.74, 1.0)
    cutout("dome", arc(dx, dz - 0.8, 2.6, 0.0, 180.0, 96), 1.0, clay("night", NIGHT))
    top = dz - 0.8 + 2.6
    cutout("bowl", arc(dx, top + 1.5, 1.5, 180.0, 360.0, 96), 1.0, clay("salmon", SALMON), front=0.1)
    ball("pearl", dx, top + 1.5 + 0.62, 0.62, clay("cream", CREAM), front=0.25)
    ring_z = top + 1.5 + 1.24 + 1.05 + 0.3
    ring("ring", dx, ring_z, 1.05, 0.3, clay("cyan", CYAN), front=0.15)
    ball("bead", dx + 0.75, ring_z + 1.05 + 0.3 + 0.34, 0.34, clay("frost", FROST), front=0.3)
    tube("rod", [(dx - 1.9, ring_z + 2.4), (dx + 1.1, ring_z - 0.6)], 0.07, clay("rod", "#3A86D0"), front=0.7)
    return (714, 972)


def shot_studio(scene):
    """The Card Studio tile (469 by 148), its words white in the middle: clay at both ends on navy, a pink arc
    and a ball at the left, a royal ring with a cream ball and a rod at the right."""
    pic = Picture(scene, 469.0 / 148.0, NAVY)
    ax, az = pic.at(0.1, 0.62)
    tube("arc", arc(ax, az, 2.6, 40.0, 300.0, 96), 0.55, clay("pink", "#E7A4A6"), front=0.1)
    ball("pearl", *pic.at(0.2, 0.2), 0.75, clay("cream", CREAM), front=0.3)
    rx, rz = pic.at(0.88, 0.6)
    ring("ring", rx, rz, 2.4, 0.62, clay("royal", ROYAL))
    ball("ball", rx - 2.1, rz + 2.6, 0.8, clay("cream2", CREAM), front=0.2)
    tube("rod", [pic.at(0.72, 0.05), pic.at(0.98, 0.42)], 0.07, clay("rod", "#2C8FD6"), front=1.0)
    return (1876, 592)


def shot_helper(scene):
    """The AI Concierge tile (469 by 149), its words blue in the middle: clay at both ends on periwinkle, a cyan
    dome with a royal ball at the left, a salmon bowl with a cream ball and a frost crescent at the right."""
    pic = Picture(scene, 469.0 / 149.0, "#C3D2EC")
    lx, _ = pic.at(0.08, 0.0)
    cutout("dome", arc(lx, -6.0, 5.0, 0.0, 180.0, 96), 0.9, clay("cyan", CYAN))
    ball("ball", lx + 0.6, -1.0 + 0.8, 0.8, clay("royal", ROYAL), front=0.2)
    bx, bz = pic.at(0.9, 0.62)
    cutout("bowl", arc(bx, bz, 2.1, 180.0, 360.0, 96), 0.9, clay("salmon", SALMON), front=0.1)
    ball("pearl", bx, bz + 0.85, 0.85, clay("cream", CREAM), front=0.25)
    cx, cz = pic.at(0.78, 0.98)
    cutout("crescent", arc(cx, cz, 1.6, 200.0, 340.0) + arc(cx, cz, 0.9, 340.0, 200.0), 0.8, clay("frost", FROST), front=0.4)
    return (1876, 596)


def shot_insight(scene):
    """The 3D Insights tile, in its tall layout's shape (364 by 483), its words at the top left: on blush, a royal
    ring standing at the right, a salmon block and a cream ball low on the left, a navy dome at the foot."""
    pic = Picture(scene, 364.0 / 483.0, "#F3D8D2")
    dx, dz = pic.at(0.3, 1.0)
    cutout("dome", arc(dx, dz - 1.2, 2.6, 0.0, 180.0, 96), 1.0, clay("navy", NAVY))
    top = dz - 1.2 + 2.6
    cutout("block", [(dx - 1.0, top), (dx + 1.1, top), (dx + 1.1, top + 1.4), (dx - 1.0, top + 1.4)], 1.0,
           clay("salmon", SALMON), bevel=0.14, front=0.1)
    ball("pearl", dx + 0.1, top + 1.4 + 0.6, 0.6, clay("cream", CREAM), front=0.25)
    rx, rz = pic.at(0.74, 0.62)
    ring("ring", rx, rz, 1.6, 0.48, clay("royal", ROYAL))
    ball("bead", rx + 0.9, rz - 1.6 - 0.48 - 0.4, 0.4, clay("cyan", CYAN), front=0.3)
    tube("rod", [pic.at(0.5, 0.95), pic.at(0.95, 0.75)], 0.07, clay("rod", "#3A86D0"), front=0.6)
    return (728, 966)


SHOTS = {"bars": shot_bars, "ring": shot_ring, "cubes": shot_cubes, "sheets": shot_sheets, "blocks": shot_blocks,
         "blush": shot_blush, "pill": shot_pill, "capsule-right": shot_capsule_right, "capsule-left": shot_capsule_left,
         "partners": shot_partners, "studio": shot_studio, "helper": shot_helper, "insight": shot_insight}


def main():
    arguments = sys.argv[sys.argv.index("--") + 1 :]
    work, mode, names = arguments[0], arguments[1], arguments[2:]
    if names == ["all"]:
        names = list(SHOTS)
    os.makedirs(work, exist_ok=True)
    for name in names:
        scene = lib.reset_scene("clay")
        width, height = SHOTS[name](scene)
        if mode == "preview":
            size, samples = (520, round(520 * height / width)), 64
        else:
            size, samples = (width, height), 256
        lib.render(scene, os.path.join(work, f"clay-{name}-{mode}.png"), size, samples, tag="clay")


main()
