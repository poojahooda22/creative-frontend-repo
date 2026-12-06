"""Renders the 3D wallet cards of Lustre Wallet: the fan in the hero, the pair in its corner and the
two cards that hang into the sign-up scene.

  blender -b --python bake/cards.py -- <work folder> preview fan corner hang
  blender -b --python bake/cards.py -- <work folder> final fan corner hang
  blender -b --python bake/cards.py -- <work folder> fly

The card faces are the PNGs that bake/faces.mjs photographs from the page (<work>/faces), with
chips.json beside them: where each face's chip is, which this script makes metal.
Poses are written the way they were measured on the reference: where a card sits on the 685 by 489
picture, and which way its long and short edges point on screen. `fly` renders the frames of the
cards arriving; the other modes render stills on a clear background.
"""

import json
import math
import os
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

sys.dont_write_bytecode = True  # no __pycache__ folder beside these scripts
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import lib  # noqa: E402  (the path line above has to run first)

# The picture: 14 units wide and 10 high at the focus distance, the same shape as the reference panel.
PANEL_W, PANEL_H = 685.0, 489.0
FRAME_W = 14.0
LENS = 85.0
DISTANCE = FRAME_W / (2 * math.tan(math.atan(18 / LENS)))
UNITS_PER_PX = FRAME_W / PANEL_W

# A card measured on the reference: its long edge is 245 px of the 685 px panel when it is in focus.
# (Three corners of the settled front card, read off a contrast-stretched frame, fix its pose and
# its size together with this camera: 246.9 px. The cards behind it sit right at 237 to 245.)
CARD_W = 245.0 * UNITS_PER_PX
CARD_H = CARD_W / 1.586
CARD_T = 0.065
CARD_R = CARD_W * 0.05

# Screen axes (x right, y up, z towards the viewer) to Blender's (x right, y away, z up).
TO_WORLD = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))

# The fan's picture and the arrival's frames reach this far above the 1400 by 1000 sheet, in sheet
# units, so no card ever touches their top edge. The front card's top corner rises 76.5 units above
# the sheet once it has settled, and no frame of the arrival goes higher (every vertex projected,
# across the shutter, lens blur added); the other 23.5 keep its soft edge clear. The page sets the
# taller picture so that its sheet part stays exactly where it was (hero.css).
HEADROOM = 100.0
SHEET_H = 1000.0


def with_headroom(scene, size):
    """The render size with HEADROOM added above, and the lens shifted up by that much, so the scale
    and the place of everything already in the frame are unchanged. The frame is wider than tall, so
    the lens fits its width and a shift is counted in widths."""
    width, height = size
    extra = round(height * HEADROOM / SHEET_H)
    scene.camera.data.shift_y = extra / 2 / width
    return (width, height + extra)


def chip_metal(material, chip):
    """Makes a card's chip metal: inside the plate's rounded rectangle, as faces.mjs measured it on the
    page, the face reflects like metal; the print around it stays as it is. Lengths are worked in card
    widths, so the corners stay round on the card's 1.586 shape."""
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shader = nodes["Principled BSDF"]
    tall = 1.0 / 1.586
    radius = chip["radius"]
    centre = (chip["left"] + chip["width"] / 2, (1.0 - chip["top"] - chip["height"] / 2) * tall, 0.0)
    inner = (chip["width"] / 2 - radius, chip["height"] / 2 * tall - radius, 0.0)

    def vector_math(operation, a, b=None):
        node = nodes.new("ShaderNodeVectorMath")
        node.operation = operation
        links.new(a, node.inputs[0])
        if isinstance(b, tuple):
            node.inputs[1].default_value = b
        elif b is not None:
            links.new(b, node.inputs[1])
        return node

    uv = nodes.new("ShaderNodeTexCoord").outputs["UV"]
    point = vector_math("MULTIPLY", uv, (1.0, tall, 0.0)).outputs["Vector"]
    offset = vector_math("ABSOLUTE", vector_math("SUBTRACT", point, centre).outputs["Vector"]).outputs["Vector"]
    outside = vector_math("MAXIMUM", vector_math("SUBTRACT", offset, inner).outputs["Vector"], (0.0, 0.0, 0.0))
    distance = vector_math("LENGTH", outside.outputs["Vector"]).outputs["Value"]
    # 1 inside the plate, 0 outside, over a band a pixel or so wide at the front card's size.
    mask = nodes.new("ShaderNodeMapRange")
    mask.clamp = True
    links.new(distance, mask.inputs["Value"])
    mask.inputs["From Min"].default_value = radius + 0.0008
    mask.inputs["From Max"].default_value = radius - 0.0008
    # Satin metal, lifted a little: fully metal, the plate mirrors this rig's soft grey surround and
    # renders at 167 of 255 (median) against the reference chips' 193; 60% metal on a colour 15% lighter
    # brings it to the reference while it still shifts with the light as metal does.
    metal = nodes.new("ShaderNodeMath")
    metal.operation = "MULTIPLY"
    links.new(mask.outputs["Result"], metal.inputs[0])
    metal.inputs[1].default_value = 0.6
    links.new(metal.outputs["Value"], shader.inputs["Metallic"])
    printed = shader.inputs["Base Color"].links[0].from_socket
    lighter = vector_math("SCALE", printed)
    lighter.inputs["Scale"].default_value = 1.15
    colour = nodes.new("ShaderNodeMix")
    colour.data_type = "RGBA"
    links.new(mask.outputs["Result"], lib.socket(colour.inputs, "Factor_Float"))
    links.new(printed, lib.socket(colour.inputs, "A_Color"))
    links.new(lighter.outputs["Vector"], lib.socket(colour.inputs, "B_Color"))
    links.new(lib.socket(colour.outputs, "Result_Color"), shader.inputs["Base Color"])
    # Brushed contact metal: a little smoother than the printed face around it.
    rough = nodes.new("ShaderNodeMapRange")
    rough.clamp = True
    links.new(mask.outputs["Result"], rough.inputs["Value"])
    rough.inputs["To Min"].default_value = shader.inputs["Roughness"].default_value
    rough.inputs["To Max"].default_value = 0.3
    links.new(rough.outputs["Result"], shader.inputs["Roughness"])


def orientation(long_edge, short_edge):
    """Rotation of a card whose long and short edges point along two screen-space directions."""
    u = Vector(long_edge).normalized()
    v = Vector(short_edge)
    v = (v - u * v.dot(u)).normalized()
    n = u.cross(v)
    screen = Matrix((u, v, n)).transposed()
    return (TO_WORLD @ screen).to_quaternion()


def from_angles(roll, pitch, yaw):
    """A card facing the viewer, then pitched back about its long edge, yawed about its short edge
    and rolled about the line of sight. Angles in degrees."""
    screen = (
        Matrix.Rotation(math.radians(roll), 3, "Z")
        @ Matrix.Rotation(math.radians(yaw), 3, "Y")
        @ Matrix.Rotation(math.radians(-pitch), 3, "X")
    )
    return (TO_WORLD @ screen).to_quaternion()


def place(px, py, depth):
    """World position of a point seen at (px, py) on the reference panel, `depth` units behind focus."""
    spread = (DISTANCE + depth) / DISTANCE
    return Vector(((px - PANEL_W / 2) * UNITS_PER_PX * spread, depth, -(py - PANEL_H / 2) * UNITS_PER_PX * spread))


def centre_from_bottom_edge(mid_px, rotation, depth):
    """Centre of a card whose bottom edge has its middle at `mid_px` on the panel."""
    short_edge = TO_WORLD.inverted() @ (rotation @ Vector((0, 1, 0)))
    reach = 0.5 * CARD_H / UNITS_PER_PX * DISTANCE / (DISTANCE + depth)
    return place(mid_px[0] + short_edge.x * reach, mid_px[1] - short_edge.y * reach, depth)


# ---- the fan: five cards, the top one nearest ----

# The fan as it rests when it has settled, 2.7 s into the reference. Corners of each card were read
# off a contrast-stretched frame (top left, bottom left and bottom right of the front card; bottom
# left, bottom right and top right of the three at the back), and the pose that puts those corners
# there with this camera was solved for: which way the long and short edges point, where the middle
# of the bottom edge is on the panel, and how far behind the focus the card is. The cards stand a
# good way behind one another, which is why each drops a wide soft shadow on the next and why the
# back ones are out of focus. Only one corner of the ring card can be read, with the slope of its
# bottom edge: it is placed between its neighbours to fit those. The ring card lies upside down.
FAN = (
    # kind, long edge, short edge, middle of the bottom edge on the panel, depth, upside down
    ("cubes", (0.7634, 0.3955, 0.5105), (-0.3163, 0.9183, -0.2386), (247.8, 156.1), 0.0, False),
    ("ring", (0.8611, 0.2791, 0.4249), (-0.1280, 0.9279, -0.3501), (289.6, 181.5), 1.85, True),
    ("bars", (0.9052, 0.1931, 0.3787), (-0.0167, 0.9063, -0.4223), (330.6, 202.7), 2.975, False),
    ("blocks", (0.8891, 0.0784, 0.4509), (0.1898, 0.8334, -0.5190), (375.1, 225.5), 3.284, False),
    ("sheets", (0.8873, 0.0140, 0.4610), (0.3168, 0.7079, -0.6313), (422.1, 248.6), 3.926, False),
)
# The lens is focused just behind the front card and stopped down far enough that the back of the
# fan is soft but still readable, as it is in the reference.
FOCUS_BEHIND = 0.45
STILL_FSTOP = 3.2


def fan_poses():
    poses = []
    for kind, long_edge, short_edge, mid, depth, flipped in FAN:
        rotation = orientation(long_edge, short_edge)
        location = centre_from_bottom_edge(mid, rotation, depth)
        if flipped:
            rotation = rotation @ Quaternion((0, 0, 1), math.pi)
        poses.append((kind, location, rotation))
    return poses


# ---- the pair in the hero's bottom right corner, nearer to the camera ----

# What the hero shows is the card's bottom left corner: its bottom edge runs down to the right,
# towards the viewer, and its left edge up to the right, away. Measured on the reference: where
# that corner is on the panel, and that the card is 1.55 times its in-focus size there.
CORNER = orientation((0.766, -0.3575, 0.534), (0.6375, 0.5305, -0.5594))
CORNER_AT = (485.0, 370.0)
CORNER_DEPTH = DISTANCE / 1.546 - DISTANCE
# This near the lens the pair is well out of focus; the aperture is chosen for the softness the
# reference shows, where the dots on the card can still just be told apart.
CORNER_FSTOP = 1.6


def corner_poses():
    top = place(*CORNER_AT, CORNER_DEPTH) + CORNER @ Vector((CARD_W / 2, CARD_H / 2, 0))
    normal = CORNER @ Vector((0, 0, 1))
    short_edge = CORNER @ Vector((0, 1, 0))
    return [
        ("blocks", top, CORNER),
        ("blush", top - normal * 0.42 - short_edge * 0.34, CORNER),
    ]


# ---- the two cards that hang into the sign-up scene from the top edge ----

RIGHT_TURN = 8.0  # degrees the right hanging card is turned clockwise on the screen
RIGHT_SHIFT = (12.0, 18.0)  # panel px it is moved left and down, towards the left card


def hang_poses():
    left = orientation((0.0, 0.9087, 0.4165), (-0.648, 0.317, -0.692))
    # The right card leans in towards the left one: turned clockwise about the line of sight, so its long
    # edge falls about 55 degrees as the settled reference's does, and the gap between the two narrows.
    right = Quaternion((0.0, -1.0, 0.0), math.radians(-RIGHT_TURN)) @ orientation((-0.6008, 0.7096, -0.367), (-0.724, -0.2897, 0.6255))
    return [
        # Both hang a little behind the focus: there a card is the 230 px long it measures in that scene.
        ("blocks", place(351.0, 61.5, 2.1), left),
        ("bars", place(500.4 - RIGHT_SHIFT[0], 51.4 + RIGHT_SHIFT[1], 2.4), right),
    ]


SETS = {"fan": fan_poses, "corner": corner_poses, "hang": hang_poses}


def build_card(kind, faces):
    face = lib.textured(f"face-{kind}", os.path.join(faces, f"card-{kind}.png"), roughness=0.4, coat=0.14)
    # Less mirror in the print, so the bright surround does not wash the colours out at a slant.
    # (A full coat with a light panel in its mirror direction was tried: it hides the print.)
    face.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.18
    with open(os.path.join(faces, "chips.json"), encoding="utf-8") as file:
        chip_metal(face, json.load(file)[kind])
    edge = lib.plain(f"edge-{kind}", "#F4F1F8", 0.35, **{"Coat Weight": 0.5})
    card = lib.slab(f"card-{kind}", CARD_W, CARD_H, CARD_T, CARD_R, [face, edge, edge], rim=CARD_T * 0.3)
    card.rotation_mode = "QUATERNION"
    return card


def light_rig(scene):
    # A soft surround fills the shadows; the key lamp from the upper left gives the cards their
    # direction, so each one drops a soft shadow on the card below it.
    # Chosen by rendering the fan beside the reference's and sampling both: the lit white of a
    # card comes out near 247 of 255 and the shade one card drops on the next near 170 to 200.
    lib.set_world(scene, "#FFFFFF", 0.38)
    # A large soft key from the upper left, which the cards face; a strip behind and to the right
    # that rims their far edges; a weak fill from below so no underside goes black.
    lib.area_light("key", (-14, -11, 10), (0, 0, 0), (16, 16), 2500.0)
    lib.area_light("rim", (9, 9, 8), (0, 0, 0), (12, 3), 1200.0, "#EEF2FF", disk=False)
    lib.area_light("fill", (10, -12, -4), (0, 0, 0), (12, 12), 300.0, "#E6E9FF")


def build(scene, names, faces):
    cards = []
    for name in names:
        for kind, location, rotation in SETS[name]():
            card = build_card(kind, faces)
            card.location = location
            card.rotation_quaternion = rotation
            cards.append(card)
    light_rig(scene)
    lib.camera(scene, (0, -DISTANCE, 0), (0, 0, 0), lens=LENS)
    return cards


def ease_out(p):
    return 1 - (1 - p) ** 4


def run_fly(work, faces, frames=32, fps=30, size=(840, 600), samples=96):
    """The fan arriving: every card starts off to the right, nearer the camera and rolled over, and
    settles one after the other while the lens pulls them into focus."""
    scene = lib.reset_scene("cards")
    cards = build(scene, ["fan"], faces)
    camera = scene.camera
    camera.data.dof.use_dof = True
    scene.render.fps = fps
    scene.frame_start, scene.frame_end = 1, frames
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
    finals = [(card.location.copy(), card.rotation_quaternion.copy()) for card in cards]
    travel = 0.85
    for frame in range(1, frames + 1):
        t = (frame - 1) / fps
        for index, (card, (location, rotation)) in enumerate(zip(cards, finals)):
            p = ease_out(max(0.0, min(1.0, (t - index * 0.045) / travel)))
            away = Vector((7.5 + index * 1.4, -(7.0 + index * 0.8), -(1.2 + index * 1.5)))
            roll = Quaternion((0, 1, 0), math.radians(55 + index * 7))
            start_rotation = roll @ rotation
            card.location = location + away * (1 - p)
            card.rotation_quaternion = start_rotation.slerp(rotation, p)
            card.keyframe_insert("location", frame=frame)
            card.keyframe_insert("rotation_quaternion", frame=frame)
        # The lens starts focused far behind the cards and wide open, and ends on them stopped down.
        focus = ease_out(min(1.0, t / 0.95))
        camera.data.dof.focus_distance = DISTANCE + FOCUS_BEHIND + 70.0 * (1 - focus) ** 2
        camera.data.dof.aperture_fstop = 0.1 + (STILL_FSTOP - 0.1) * focus ** 3
        camera.data.dof.keyframe_insert("focus_distance", frame=frame)
        camera.data.dof.keyframe_insert("aperture_fstop", frame=frame)
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.6
    # No persistent data: with it on, Cycles rendered frame 28 with the front card about 20% too dark
    # (front card's mean 94 against 118 on every frame round it, the scene's transforms, focus and lights
    # identical across 27 to 29), the same frame on every run; off, every frame matches its neighbours.
    # On the page that one frame flickered dark as the front card landed.
    size = with_headroom(scene, size)
    out = os.path.join(work, "hero")
    os.makedirs(out, exist_ok=True)
    for frame in range(1, frames + 1):
        scene.frame_set(frame)
        lib.render(scene, os.path.join(out, f"fly_{frame:03d}.png"), size, samples, transparent=True, tag="cards")


def run_stills(work, faces, mode, names):
    out = os.path.join(work, "hero")
    os.makedirs(out, exist_ok=True)
    for name in names:
        scene = lib.reset_scene("cards")
        build(scene, [name], faces)
        if name in ("fan", "corner"):
            # The same focus the arrival ends on: the front cards sharp, the last one a little soft,
            # and the pair in the corner, far in front of it, blurred.
            scene.camera.data.dof.use_dof = True
            scene.camera.data.dof.focus_distance = DISTANCE + FOCUS_BEHIND
            scene.camera.data.dof.aperture_fstop = STILL_FSTOP if name == "fan" else CORNER_FSTOP
        # Twice the sheet's 1400 by 1000 for the final, so the cards stay sharp on a dense screen.
        size, samples = ((1050, 750), 64) if mode == "preview" else ((2800, 2000), 512)
        if name == "fan":
            size = with_headroom(scene, size)
        suffix = "-preview" if mode == "preview" else ""
        lib.render(scene, os.path.join(out, f"{name}{suffix}.png"), size, samples, transparent=True, tag="cards")


def main():
    arguments = sys.argv[sys.argv.index("--") + 1 :]
    work, mode, names = arguments[0], arguments[1], arguments[2:]
    faces = os.path.join(work, "faces")
    if mode == "fly":
        run_fly(work, faces)
    elif mode in ("preview", "final"):
        run_stills(work, faces, mode, names)
    else:
        raise SystemExit(f"unknown mode {mode}")


main()
