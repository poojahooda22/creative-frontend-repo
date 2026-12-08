"""Renders the two built scenes of Lustre Wallet: the wall of dark cubes behind the phone, and the
two phones lying on concrete for the waitlist scene (plus two close-ups of it for the tiles).

  blender -b --python bake/scenes.py -- <work folder> preview wall wait planned people
  blender -b --python bake/scenes.py -- <work folder> final wall wait planned people

One Blender unit is 100 units of the page's 1400 by 1000 sheet. The wide pictures are 24 by 11.6
units with the sheet in the middle, so they still cover the screen when it is wider or taller than
the sheet. The app screens on the phones are the PNGs from bake/faces.mjs (<work>/faces).
"""

import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True  # no __pycache__ folder beside these scripts
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import lib  # noqa: E402  (the path line above has to run first)

WIDE = (24.0, 11.6)
ISO = Vector((1.0, -1.0, 1.0)).normalized()  # from the origin towards the isometric camera


def boxes(name, cells, material, bevel=0.0, segments=3):
    """One object made of many boxes. `cells` is a list of (centre, size) pairs."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    for centre, size in cells:
        matrix = Matrix.Translation(centre) @ Matrix.Diagonal((*size, 1.0))
        bmesh.ops.create_cube(bm, size=1.0, matrix=matrix)
    bm.to_mesh(mesh)
    bm.free()
    obj = lib.link_mesh(name, mesh)
    obj.data.materials.append(material)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    if bevel > 0.0:
        lib.soften(obj, bevel, segments, 40.0)
    return obj


def grid(x_range, y_range, z_range, pitch, gap):
    """Box cells that tile a volume. Each range is (start, end); the pitch is fitted to it."""
    cells = []
    spans = []
    for start, end in (x_range, y_range, z_range):
        count = max(1, round((end - start) / pitch))
        spans.append((start, (end - start) / count, count))
    for i in range(spans[0][2]):
        for j in range(spans[1][2]):
            for k in range(spans[2][2]):
                centre = [spans[a][0] + (index + 0.5) * spans[a][1] for a, index in enumerate((i, j, k))]
                size = [spans[a][1] - gap for a in range(3)]
                cells.append((Vector(centre), size))
    return cells


def concrete(name, light, dark, roughness=0.85):
    """Cast concrete: two greys mixed by a broad cloud, with a fine grain in the surface."""
    material, nodes, links, shader = lib.new_material(name)
    cloud = nodes.new("ShaderNodeTexNoise")
    cloud.inputs["Scale"].default_value = 1.7
    cloud.inputs["Detail"].default_value = 6.0
    shade = lib.mix_colour(nodes, links, cloud.outputs["Fac"], lib.colour(dark), lib.colour(light))
    links.new(shade, shader.inputs["Base Color"])
    grain = nodes.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value = 90.0
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.12
    links.new(grain.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    shader.inputs["Roughness"].default_value = roughness
    return material


def cube_wall(name, cells, hex_colour="#24272C", bevel=0.085):
    """The wall of dark cubes, softly rounded so every edge catches a faint line of light."""
    material = lib.plain(name, hex_colour, 0.6, **{"Coat Weight": 0.12, "Coat Roughness": 0.3})
    return boxes(name, cells, material, bevel=bevel, segments=4)


def phone(name, screen_png, width=4.87, length=10.56, thickness=0.55, mirror_side=False):
    """A phone lying on its back at the origin: width along x, top towards +y, glass facing +z.

    `mirror_side` True: the glass mirrors strongly along its -x side and hardly at all past the
    middle. That is how the reference's dark phone shows the wall it lies against: a bright band of
    mirrored cubes along the wall side of the screen, black glass beyond it.
    """
    shell = lib.plain(f"{name}-shell", "#0B0B0D", 0.22, **{"Metallic": 0.7, "Coat Weight": 0.6})
    body = lib.slab(name, width, length, thickness, width * 0.165, [shell, shell, shell], rim=thickness * 0.3, segments=16)
    glass, nodes, links, shader = lib.new_material(f"{name}-glass")
    image = nodes.new("ShaderNodeTexImage")
    image.image = bpy.data.images.load(screen_png, check_existing=True)
    image.extension = "EXTEND"
    links.new(image.outputs["Color"], shader.inputs["Emission Color"])
    # Black glass: the app shines through it, and it mirrors what stands beside the phone.
    lib.set_inputs(shader, {"Base Color": lib.colour("#000000"), "Emission Strength": 1.0, "Roughness": 0.06,
                            "Specular IOR Level": 0.35, "Coat Roughness": 0.02})
    if mirror_side:
        across = nodes.new("ShaderNodeSeparateXYZ")
        links.new(nodes.new("ShaderNodeTexCoord").outputs["Object"], across.inputs["Vector"])
        for input_name, strong, faint in (("Specular IOR Level", 1.0, 0.04), ("Coat Weight", 1.0, 0.0)):
            fade = nodes.new("ShaderNodeMapRange")
            fade.interpolation_type = "SMOOTHSTEP"
            lib.set_inputs(fade, {"From Min": -width / 2 + 0.6, "From Max": -width / 2 + 1.5, "To Min": strong, "To Max": faint})
            links.new(across.outputs["X"], fade.inputs["Value"])
            links.new(fade.outputs["Result"], shader.inputs[input_name])
    inset = width * 0.036
    screen = lib.slab(f"{name}-screen", width - 2 * inset, length - 2 * inset, 0.012, width * 0.165 - inset,
                      [glass, shell, shell], segments=16)
    # The glass is flat: smooth shading would bend its normals towards the rim, and the mirrored
    # wall would curve across the screen as in a fairground mirror.
    for polygon in screen.data.polygons:
        polygon.use_smooth = polygon.material_index == 1
    screen.location = (0, 0, thickness / 2 + 0.004)
    screen.parent = body
    for side, along, size in ((1, 0.18, 1.5), (-1, 0.24, 0.8), (-1, 0.1, 0.8)):
        button = lib.box(f"{name}-button", (0.07, size, thickness * 0.34), (side * (width / 2 + 0.02), length * along, 0),
                         (0, 0, 0), shell, bevel=0.02)
        button.parent = body
    return body


def on_screen(sx, sy, height):
    """World x, y of the point at `height` that the isometric camera sees at (sx, sy), measured
    in units from the middle of the picture, right and up."""
    total = sx * math.sqrt(2)
    difference = (sy - height * math.sqrt(2 / 3)) * math.sqrt(6)
    return (total - difference) / 2, (total + difference) / 2


# ---------------------------------------------------------------- the wall behind the phone


def scene_wall(scene, faces):
    lib.set_world(scene, "#14161A", 0.35)
    rng = random.Random(7)
    floor_top = -3.2
    cells = []
    # The grid sits where the reference has it: the seams between rows are at 116 + 125n on the
    # sheet, so the lowest row dips behind the floor, and the columns are 48 units left of centre.
    for column in range(-12, 13):
        for row in range(10):
            centre = Vector((column * 1.25 + 0.145, 0.6 + rng.uniform(-0.02, 0.02), floor_top + 0.165 + row * 1.25))
            cells.append((centre, (1.2, 1.2, 1.2)))
    cube_wall("wall", cells)
    stone = concrete("floor", "#4C4F56", "#3D4046")
    boxes("ledge", grid((-15, 15), (-2.5, 0), (floor_top - 1.2, floor_top), 2.5, 0.035), stone, bevel=0.03)
    boxes("step", grid((-15, 15), (-5.2, -2.5), (floor_top - 1.9, floor_top - 0.62), 2.5, 0.035), stone, bevel=0.03)
    boxes("front", grid((-15, 15), (-8.5, -5.2), (floor_top - 2.6, floor_top - 1.3), 2.5, 0.035), stone, bevel=0.03)
    dark = lib.plain("plinth", "#2A2C31", 0.5)
    lib.box("plinth", (1.7, 1.5, 1.25), (6.25, -0.8, floor_top + 0.625), (0, 0, 0), dark, bevel=0.03)
    lib.area_light("key", (-10, -13, 13), (0, 0, 0), (16, 16), 5200.0)
    lib.area_light("side", (14, -10, 3), (2, 0, -1), (10, 10), 380.0, "#C9D4FF")
    tilt = math.radians(10)
    lib.camera(scene, (0, -40 * math.cos(tilt), 40 * math.sin(tilt)), (0, 0, 0), ortho_scale=WIDE[0])
    return WIDE


# ---------------------------------------------------------------- the two phones on concrete


def build_wait(scene, faces):
    # A grey sky lights the scene; the camera sees a black void past the end of the block.
    lib.set_world(scene, "#9DA2AC", 0.13, backdrop="#050506")
    rng = random.Random(11)
    stone = concrete("stone", "#8D9098", "#777A82")
    block_top = 1.6
    # The raised block the dark phone lies on, the floor, and a lower step in front of the block,
    # each cast in slabs about three units across.
    boxes("block", grid((-4.6, 2.8), (-6.7, 5.6), (0, block_top), 2.96, 0.03), stone, bevel=0.03)
    boxes("floor", grid((-4.6, 19.0), (-19.0, 5.6), (-0.6, 0), 2.96, 0.03), stone, bevel=0.03)
    boxes("step", grid((-4.6, 1.32), (-9.66, -6.7), (0, 0.8), 2.96, 0.03), stone, bevel=0.03)

    thickness = 0.55
    dark = phone("dark", os.path.join(faces, "screen-activity.png"), thickness=thickness, mirror_side=True)
    x, y = on_screen(-0.795, 1.53, block_top + thickness)
    dark.location = (x, y, block_top + thickness / 2)

    # The wall stands on the block right against the dark phone's long side, as in the reference:
    # no concrete shows between them, and the phone's glass mirrors the cubes. Its rows start at the
    # block's top; the two below it are buried in the block and only reach the floor past its end.
    wall_x = x - 4.87 / 2 - 0.05 - 0.6
    cells = []
    for along in range(-17, 4):
        for row in range(-2, 11):
            centre = Vector((wall_x + rng.uniform(-0.02, 0.02), along * 1.25 + 0.625, block_top + 0.625 + row * 1.25))
            cells.append((centre, (1.2, 1.2, 1.2)))
    # Seen this close, the reference's cubes are slate and nearly flat, with a thin line of light on each edge.
    cube_wall("wall", cells, hex_colour="#232B35", bevel=0.04)

    light = phone("light", os.path.join(faces, "screen-balance.png"), thickness=thickness)
    # Measured: the corner where its top edge starts is at (0.47, -2.86) on the picture.
    corner_x, corner_y = on_screen(0.47, -2.86, thickness)
    light.rotation_euler = (0, 0, math.pi / 2)
    light.location = (corner_x + 10.56 / 2, corner_y + 4.87 / 2, thickness / 2)

    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = 5.2
    sun.angle = math.radians(14)
    lamp = bpy.data.objects.new("sun", sun)
    scene.collection.objects.link(lamp)
    # The sun stands behind the scene and to the right: shadows fall forward and to the left.
    lamp.rotation_euler = Vector((-0.45, -0.45, -0.77)).to_track_quat("-Z", "Y").to_euler()
    return dark, light


def iso_camera(scene, target, size):
    """The isometric camera. Blender measures an orthographic view along its longer side."""
    return lib.camera(scene, Vector(target) + ISO * 60, target, ortho_scale=max(size))


def scene_wait(scene, faces):
    build_wait(scene, faces)
    iso_camera(scene, (0, 0, 0), WIDE)
    return WIDE


def scene_planned(scene, faces):
    """Close on the dark phone's chart and list: the planned-payments tile (357 by 485 on the sheet).

    Measured on the reference: its tile is the waitlist picture itself, seen at 0.96 of the size and
    cut from (407, -46) to (779, 459) of the sheet. The waitlist picture's middle is at (682, 480) of
    the sheet, and a unit is 100 of it, so this view is centred 0.89 left and 2.735 up of the middle.
    """
    build_wait(scene, faces)
    size = (3.57 / 0.96, 4.85 / 0.96)
    x, y = on_screen(-0.89, 2.735, 0.0)
    iso_camera(scene, (x, y, 0.0), size)
    return size


def scene_people(scene, faces):
    """Close on the corner of the light phone: the active-wallets tile (364 by 471 on the sheet)."""
    _, light = build_wait(scene, faces)
    corner = light.location + Vector((-10.56 / 2, -4.87 / 2, 0.3))
    size = (4.4, 4.4 * 471 / 364)
    # The tile shows the right five sixths of this picture from its top edge down. Aimed so the
    # phone's corner comes 23 parts in and 35 down on the tile, where the reference has it: the
    # phone fills the upper right and the concrete below and left of it is free for the words.
    iso_camera(scene, corner + Vector((1.89, -1.01, 0.0)), size)
    return size


SCENES = {"wall": scene_wall, "wait": scene_wait, "planned": scene_planned, "people": scene_people}
# The wide pictures are rendered at two pixels per sheet unit, so a 4K screen at full size or a
# laptop at twice its pixel density still has a picture pixel for every screen pixel.
FINAL_WIDTH = {"wall": 4800, "wait": 4800, "planned": 1100, "people": 1100}


def main():
    arguments = sys.argv[sys.argv.index("--") + 1 :]
    work, mode, names = arguments[0], arguments[1], arguments[2:]
    faces = os.path.join(work, "faces")
    out = os.path.join(work, "scenes")
    os.makedirs(out, exist_ok=True)
    for name in names:
        scene = lib.reset_scene("scenes")
        width, height = SCENES[name](scene, faces)
        pixels = 900 if mode == "preview" else FINAL_WIDTH[name]
        if name in ("planned", "people") and mode == "preview":
            pixels = 420
        size = (pixels, round(pixels * height / width))
        samples = 64 if mode == "preview" else 256
        lib.render(scene, os.path.join(out, f"{name}-{mode}.png"), size, samples, tag="scenes")


main()
