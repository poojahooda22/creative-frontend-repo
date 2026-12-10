"""The pieces both mockups share: the phone with the screen on its glass, and stones.

Imported by bake/shafts.py and bake/walls.py. Units are centimetres; the phone is iPhone 16 Pro sized.
"""

import math

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Vector, noise

import lib

PHONE_W, PHONE_H, PHONE_T = 7.15, 14.96, 0.825
PHONE_RADIUS = 1.06
DISPLAY_INSET = 0.235

NATURAL_TITANIUM = "#B7BBC2"
BLACK_TITANIUM = "#2E2F33"


# ---------------------------------------------------------------- materials


def titanium(hex_colour=NATURAL_TITANIUM, roughness=0.26):
    """Bead-blasted titanium: soft reflections in the frame's own colour."""
    return lib.plain("titanium", hex_colour, roughness, **{"Metallic": 1.0, "Coat Weight": 0.15, "Coat Roughness": 0.2})


def black_glass():
    return lib.plain("black-glass", "#060607", 0.03, **{"Coat Weight": 1.0, "Coat Roughness": 0.02, "Specular IOR Level": 0.6})


def display(screen_png):
    """The screen: the app shines through dark glass that still mirrors a little of the room."""
    material, nodes, links, shader = lib.new_material("display")
    image = nodes.new("ShaderNodeTexImage")
    image.image = bpy.data.images.load(screen_png, check_existing=True)
    image.extension = "EXTEND"
    links.new(image.outputs["Color"], shader.inputs["Emission Color"])
    lib.set_inputs(shader, {
        "Base Color": lib.colour("#000000"), "Emission Strength": 1.0, "Roughness": 0.04,
        "Specular IOR Level": 0.22, "Coat Weight": 0.35, "Coat Roughness": 0.02,
    })
    return material


def stone(name, dark, light, layers=3.5, bump=1.4, roughness=0.65, cracks=0.0):
    """Stone: fine wavy layers, a grain over them, two tones mixed by the grain. `cracks` darkens thin
    Voronoi cracks into the surface and cuts them into the bump. Texture is in world centimetres, so it
    is the same on every stone however the stone is stretched."""
    material, nodes, links, shader = lib.new_material(name)
    coords = nodes.new("ShaderNodeNewGeometry")
    strata = nodes.new("ShaderNodeTexWave")
    strata.wave_type = "BANDS"
    strata.bands_direction = "Z"
    lib.set_inputs(strata, {"Scale": layers, "Distortion": 3.0, "Detail": 5.0, "Detail Scale": 2.0, "Detail Roughness": 0.6})
    links.new(coords.outputs["Position"], strata.inputs["Vector"])
    grain = nodes.new("ShaderNodeTexNoise")
    lib.set_inputs(grain, {"Scale": 4.0, "Detail": 8.0, "Roughness": 0.55})
    links.new(coords.outputs["Position"], grain.inputs["Vector"])
    height = nodes.new("ShaderNodeMath")
    height.operation = "MULTIPLY_ADD"
    links.new(strata.outputs["Fac"], height.inputs[0])
    height.inputs[1].default_value = 0.55
    links.new(grain.outputs["Fac"], height.inputs[2])
    tone = lib.mix_colour(nodes, links, grain.outputs["Fac"], lib.colour(dark), lib.colour(light))
    if cracks > 0.0:
        cells = nodes.new("ShaderNodeTexVoronoi")
        cells.feature = "DISTANCE_TO_EDGE"
        lib.set_inputs(cells, {"Scale": 0.9, "Randomness": 1.0})
        links.new(coords.outputs["Position"], cells.inputs["Vector"])
        crack = nodes.new("ShaderNodeMapRange")
        lib.set_inputs(crack, {"From Min": 0.0, "From Max": 0.035, "To Min": 1.0, "To Max": 0.0})
        links.new(cells.outputs["Distance"], crack.inputs["Value"])
        deepen = nodes.new("ShaderNodeMath")
        deepen.operation = "MULTIPLY_ADD"
        links.new(crack.outputs["Result"], deepen.inputs[0])
        deepen.inputs[1].default_value = -cracks
        links.new(height.outputs["Value"], deepen.inputs[2])
        height = deepen
        tone = lib.mix_colour(nodes, links, crack.outputs["Result"], tone, lib.colour("#050505"))
    bumps = nodes.new("ShaderNodeBump")
    lib.set_inputs(bumps, {"Strength": bump, "Distance": 0.08})
    links.new(height.outputs["Value"], bumps.inputs["Height"])
    links.new(bumps.outputs["Normal"], shader.inputs["Normal"])
    links.new(tone, shader.inputs["Base Color"])
    lib.set_inputs(shader, {"Roughness": roughness, "Specular IOR Level": 0.35})
    return material


# ---------------------------------------------------------------- the phone


def phone(screen_png, yaw=0.0, lean=0.0, roll=0.0, frame=NATURAL_TITANIUM, centred=False):
    """The phone under an empty that turns it: `lean` tips the top away from the camera (about x),
    `roll` turns it in the picture's plane (about y, negative leans the top left), `yaw` turns it about
    the vertical. Standing (`centred` False) its bottom edge is at z = 0; centred, its middle is."""
    metal, glass = titanium(frame), black_glass()
    body = lib.slab("phone", PHONE_W, PHONE_H, PHONE_T, PHONE_RADIUS, [glass, metal, metal], rim=0.13, segments=24)
    screen = lib.slab("phone-display", PHONE_W - 2 * DISPLAY_INSET, PHONE_H - 2 * DISPLAY_INSET, 0.006,
                      PHONE_RADIUS - DISPLAY_INSET, [display(screen_png), glass, glass], segments=24)
    # The display is flat glass: smooth shading would bend its normals and warp what it mirrors.
    for polygon in screen.data.polygons:
        polygon.use_smooth = polygon.material_index == 1
    screen.location = (0.0, 0.0, PHONE_T / 2 + 0.004)
    screen.parent = body
    # Buttons, measured from the middle of the long side: action, volume up and down on the left;
    # the side button and the camera control on the right.
    for side, along, length in ((-1, 0.300, 0.62), (-1, 0.205, 1.15), (-1, 0.115, 1.15), (1, 0.18, 1.75), (1, -0.11, 1.9)):
        button = lib.box("phone-button", (0.09, length, PHONE_T * 0.36), (side * (PHONE_W / 2 + 0.025), PHONE_H * along, 0.0),
                         (0, 0, 0), metal, bevel=0.03)
        button.parent = body
    # Stand it up: the slab lies in x-y facing +z; this turns +y up and the glass towards -y.
    body.rotation_euler = (math.radians(90.0), 0.0, 0.0)
    body.location = (0.0, 0.0, 0.0 if centred else PHONE_H / 2)
    root = bpy.data.objects.new("phone-root", None)
    bpy.context.scene.collection.objects.link(root)
    body.parent = root
    root.rotation_euler = (lean, roll, yaw)
    return root


# ---------------------------------------------------------------- stones


def boulder(name, centre, radii, turn, seed, material, subdivisions=6, planes=14, rough=1.0, tilt=6.0):
    """A sphere cut by `planes` random planes into a broken, faceted stone, roughened by noise at three
    scales (`rough` scales it), then stretched to `radii`, turned and placed."""
    rng = np.random.default_rng(seed)
    cuts = []
    for _ in range(planes):
        direction = Vector(rng.normal(size=3)).normalized()
        cuts.append((direction, rng.uniform(0.62, 0.94)))
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdivisions, radius=1.0)
    offset = Vector((seed * 7.3, seed * 3.1, seed * 5.7))
    for vertex in bm.verts:
        d = vertex.co.normalized()
        r = 1.12
        for normal, distance in cuts:
            facing = d.dot(normal)
            if facing > 1e-4:
                r = min(r, distance / facing)
        point = d * r + offset
        r += rough * (0.07 * noise.noise(point * 3.0) + 0.028 * noise.noise(point * 9.0) + 0.01 * noise.noise(point * 27.0))
        vertex.co = d * r
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = lib.link_mesh(name, mesh)
    obj.data.materials.append(material)
    for polygon in obj.data.polygons:
        polygon.use_smooth = False  # the cut faces stay flat and their edges sharp
    obj.scale = radii
    obj.rotation_euler = Euler((math.radians(rng.uniform(-tilt, tilt)), math.radians(rng.uniform(-tilt, tilt)), math.radians(turn)))
    obj.location = centre
    return obj
