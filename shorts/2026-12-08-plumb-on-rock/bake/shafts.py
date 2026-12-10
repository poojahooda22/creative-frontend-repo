"""The first mockup (version 1): a phone standing on dark rock, lit from behind by shafts of white and
violet light, with the weight screen on its glass.

  blender -b --python bake/shafts.py -- <screen png> <out png> [preview|final]

Units are centimetres. The phone stands at the origin, its glass facing the camera (-y), turned so its
left edge (the buttons) comes towards the camera. The rock is a group of boulders whose front stone
hides the bottom of the phone, as in the reference.
"""

import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.dont_write_bytecode = True  # no __pycache__ folder beside these scripts
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import lib  # noqa: E402  (the path line above has to run first)
import parts  # noqa: E402

TAG = "plumb"
YAW = math.radians(30.0)  # left edge towards the camera
LEAN = math.radians(-2.0)  # top away from the camera

CAMERA = Vector((-2.5, -54.0, 1.8))
TARGET = Vector((0.4, 0.0, 7.9))
LENS = 72.0

FORMATS = {"preview": ((1200, 800), 64), "final": ((2400, 1600), 384)}


# ---------------------------------------------------------------- the rock


# Boulders: (centre, radii, turn about z in degrees, seed). Each is a sphere cut by random planes into a
# broken, faceted stone and then roughened. Together they make the outcrop: a front stone that hides
# the lower part of the button, a base the phone stands on, a tall stone on the left with a gap at its
# foot where the light shows, a lower one on the right, and pieces and a slab nearer the camera.
BOULDERS = [
    ((0.3, -4.3, -0.65), (6.4, 3.2, 3.1), 8, 1),
    ((0.0, 1.8, -3.05), (8.5, 5.0, 3.0), -6, 2),
    ((-9.5, -3.0, 0.4), (6.5, 5.0, 4.0), 22, 3),
    ((9.2, -3.6, -0.6), (6.0, 4.4, 3.2), -18, 4),
    ((-15.5, 0.5, -0.5), (6.0, 5.0, 3.6), 40, 10),
    ((15.5, 1.0, -1.2), (6.0, 5.0, 3.0), -35, 11),
    ((-22.0, -10.0, -2.5), (7.0, 5.0, 3.2), 35, 5),
    ((20.5, -9.0, -2.8), (7.0, 5.0, 3.0), -30, 6),
    ((-7.5, -14.0, -3.4), (8.0, 6.0, 3.4), 12, 7),
    ((7.5, -16.5, -3.6), (8.0, 6.0, 3.2), -10, 8),
    ((0.0, -30.0, -6.2), (42.0, 15.0, 5.6), 0, 9),
]


# The front stone's highest point in front of the phone. Its top slopes, so the part in the camera's
# sight of the button is lower: at 1.95 cm it hides about the lower third of the button, near the
# reference's rock.
BUTTON_COVER = 1.95


def outcrop():
    material = parts.stone("rock", "#050506", "#16161A")
    stones = [parts.boulder(f"rock-{seed}", centre, radii, turn, seed, material) for centre, radii, turn, seed in BOULDERS]
    # The front stone's top depends on its random cuts, so it is measured and set, not guessed.
    front = stones[0]
    bpy.context.view_layer.update()
    tops = [(front.matrix_world @ v.co).z for v in front.data.vertices
            if abs((front.matrix_world @ v.co).x) < 3.6 and (front.matrix_world @ v.co).y < -1.5]
    front.location.z += BUTTON_COVER - max(tops)
    print(f"[{TAG}] front stone raised by {BUTTON_COVER - max(tops):+.2f} cm to top out at {BUTTON_COVER} cm")
    return stones


# ---------------------------------------------------------------- the light behind


def shafts_image(width=2400, height=1600):
    """Vertical slats of light, painted as a float picture: a white core behind the phone, pink and
    then violet slats outwards, darkening to near black at the sides; brightest at the base."""
    u = (np.arange(width, dtype=np.float32) + 0.5) / width
    v = (np.arange(height, dtype=np.float32) + 0.5) / height
    rng = np.random.default_rng(17)
    # Slats: each a band with crisp edges and its own brightness; gaps between them are dimmer.
    slats = np.full(width, 0.4, np.float32)
    edge = 0.0035
    position = 0.0
    while position < 1.0:
        span = rng.uniform(0.02, 0.055)
        start, end = position + span * 0.12, position + span * 0.92
        level = rng.uniform(0.7, 1.2)
        inside = np.clip((u - start) / edge, 0, 1) * np.clip((end - u) / edge, 0, 1)
        slats = np.maximum(slats, inside * level)
        position += span
    # The right side falls off faster than the left, as in the reference.
    # Centred where the camera's line through the phone meets the backdrop (x = 3.3 cm: u = 0.545).
    middle = 0.545
    d = np.abs(u - middle) * np.where(u > middle, 1.12, 1.0)
    core = 5.5 * np.exp(-((d / 0.042) ** 2))
    near = 3.0 * np.exp(-((d / 0.12) ** 2))
    far = 0.55 * np.exp(-((d / 0.25) ** 2))
    # Colour by distance from the middle: white, pink, violet, deep violet, black.
    stops = np.array([0.0, 0.035, 0.09, 0.2, 0.34, 0.5])
    colours = np.array([
        (1.0, 0.96, 1.0), (1.0, 0.62, 0.97), (0.66, 0.2, 0.96), (0.33, 0.06, 0.64), (0.08, 0.012, 0.16), (0.01, 0.005, 0.02),
    ])
    tint = np.stack([np.interp(d, stops, colours[:, c]) for c in range(3)], axis=-1)
    above = np.maximum(v - 0.24, 0.0)  # height above the rock line
    top = 1.0 - np.clip((v - 0.62) / 0.38, 0.0, 1.0) ** 2 * (3 - 2 * np.clip((v - 0.62) / 0.38, 0.0, 1.0))
    rise = ((0.22 + 1.35 * np.exp(-above / 0.22)) * top)[:, None]  # brightest at the base, dark at the top
    core_rise = ((0.75 + 0.9 * np.exp(-above / 0.25)) * top)[:, None]
    level = (core[None, :] * core_rise + (near + far)[None, :] * rise) * slats[None, :]
    picture = level[..., None] * tint[None, :, :]
    # A faint warm haze low on the right, as in the reference.
    haze = 0.07 * np.exp(-(((u - 0.82) / 0.12) ** 2))[None, :] * np.exp(-above / 0.14)[:, None]
    picture += haze[..., None] * np.array([1.0, 0.82, 0.92])
    rgba = np.concatenate([picture, np.ones((height, width, 1), np.float32)], axis=-1).astype(np.float32)
    image = bpy.data.images.new("shafts", width, height, alpha=True, float_buffer=True)
    image.pixels.foreach_set(rgba.reshape(-1))
    image.pack()
    return image


def backdrop():
    material, nodes, links, shader = lib.new_material("shafts")
    nodes.remove(shader)
    texture = nodes.new("ShaderNodeTexImage")
    texture.image = shafts_image()
    texture.extension = "EXTEND"
    emission = nodes.new("ShaderNodeEmission")
    emission.inputs["Strength"].default_value = 1.0
    links.new(texture.outputs["Color"], emission.inputs["Color"])
    links.new(emission.outputs["Emission"], nodes["Material Output"].inputs["Surface"])
    plane = lib.plane("shafts", (74.0, 80.0), (0.0, 72.0, 22.0), (math.radians(90.0), 0.0, 0.0), material)
    plane.visible_diffuse = False  # it shows in glossy edges, and does not wash the rock's faces violet
    return plane


def lights():
    # Behind the phone: a tall white strip and two violet ones, for the rims on the phone and rock.
    lib.area_light("rim-core", (0.0, 14.0, 9.0), (0.0, 0.0, 6.0), (1.2, 26.0), 9000.0, "#FFF4FF", disk=False)
    lib.area_light("rim-left", (-13.0, 12.0, 4.0), (-2.0, 0.0, 2.0), (2.0, 16.0), 3500.0, "#B36BFF", disk=False, mirrored=False)
    lib.area_light("rim-right", (13.0, 12.0, 4.0), (2.0, 0.0, 2.0), (2.0, 16.0), 2600.0, "#D98CFF", disk=False, mirrored=False)
    # A large soft box off to the left front: what the titanium side mirrors.
    # The titanium side mirrors what lies behind it and to the left (the reflected view ray), so the
    # soft box stands there, out of frame: the side shows as a bright silver strip.
    softbox = lib.area_light("softbox", (-37.0, 19.0, 11.0), (-3.4, -1.7, 7.0), (30.0, 40.0), 70000.0, "#F2F4FA", disk=False)
    # Only the frame and buttons see it: on the display it would lie over the app as a grey sheen.
    # Linked one by one: lib.light_only also takes children, and the display is the body's child.
    receivers = bpy.data.collections.new("softbox-receivers")
    for obj in bpy.data.objects:
        if obj.type == "MESH" and obj.name.startswith("phone") and obj.name != "phone-display":
            receivers.objects.link(obj)
    softbox.light_linking.receiver_collection = receivers
    # A white light from above and behind that only the stones see: their tops show grey, with their layers.
    stone_top = lib.area_light("stone-top", (0.0, 22.0, 26.0), (0.0, -6.0, 0.0), (60.0, 20.0), 5000.0, "#F4F1FF", disk=False)
    stones = bpy.data.collections.new("stone-top-receivers")
    for obj in bpy.data.objects:
        if obj.name.startswith("rock-"):
            stones.objects.link(obj)
    stone_top.light_linking.receiver_collection = stones
    # A faint fill from the camera side so the rock's faces are not pure black.
    lib.area_light("fill", (6.0, -60.0, 14.0), (0.0, -10.0, 0.0), (30.0, 20.0), 450.0, "#DDE0FF", mirrored=False)


# ---------------------------------------------------------------- compose and render


def compose(scene):
    """Bloom on what is brighter than white: the core of the light and its edges on the phone."""
    tree = bpy.data.node_groups.new("compose", "CompositorNodeTree")
    tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    layers = tree.nodes.new("CompositorNodeRLayers")
    glare = tree.nodes.new("CompositorNodeGlare")
    glare.inputs["Type"].default_value = "Bloom"
    lib.set_inputs(glare, {"Threshold": 1.2, "Strength": 0.4, "Size": 0.6})
    output = tree.nodes.new("NodeGroupOutput")
    tree.links.new(layers.outputs["Image"], glare.inputs["Image"])
    tree.links.new(glare.outputs["Image"], output.inputs["Image"])
    scene.compositing_node_group = tree
    scene.render.use_compositing = True


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    screen_png, out_png = argv[0], argv[1]
    quality = argv[2] if len(argv) > 2 else "preview"
    scene = lib.reset_scene(TAG)
    lib.set_world(scene, "#000000", 0.0)
    parts.phone(screen_png, yaw=YAW, lean=LEAN)
    outcrop()
    backdrop()
    lights()
    lib.camera(scene, tuple(CAMERA), tuple(TARGET), lens=LENS, focus=(TARGET - CAMERA).length, fstop=5.6)
    compose(scene)
    size, samples = FORMATS[quality]
    lib.render(scene, out_png, size, samples, tag=TAG)


main()
