"""Renders the abstract glass artwork that Lustre Wallet prints on its cards, tiles and capsules.
(The white card's and the ring card's pictures are painted instead: see plates.py.)

  blender -b --python bake/art.py -- <work folder> preview coin stairs
  blender -b --python bake/art.py -- <work folder> final all

Every shot is its own small scene, looked at by a long lens from far away so it reads almost flat
(the cubes card's window is drawn with an orthographic lens, so its parts sit at measured places).
`preview` renders small and fast to judge a shot; `final` renders the size the page needs.
"""

import math
import os
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True  # no __pycache__ folder beside these scripts
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import lib  # noqa: E402  (the path line above has to run first)

PI = math.pi
PINK_TO_BLUE = [(0.0, "#FFA24D"), (0.2, "#FF5C9A"), (0.45, "#EA3DD0"), (0.72, "#6D3DF2"), (1.0, "#1F3CF0")]
BLUES = [(0.0, "#1426C8"), (0.5, "#2F63FF"), (1.0, "#86BEFF")]
LAVENDER = [(0.0, "#FBF0FF"), (0.5, "#D2C8FF"), (1.0, "#9484FF")]


def lens(scene, focus=None, fstop=0.3, width=10.8, target=(0.0, 0.0, 0.0)):
    """A 100 mm lens placed so the picture is `width` units wide at the target."""
    distance = width / (2 * math.tan(math.atan(18 / 100)))
    return lib.camera(scene, (target[0], target[1] - distance, target[2]), target, lens=100.0,
                      focus=None if focus is None else distance + focus, fstop=fstop)


def studio(key=900.0, fill=300.0, key_from=(-7, -12, 9), fill_only=None, round_key=False):
    """A square softbox from the upper left, which is the one light glossy things show a picture
    of, and a fill from the lower right that lights without being reflected. `fill_only` names
    the objects the fill lights; a pearl left out of it keeps a single clean highlight."""
    lib.area_light("key", key_from, (0, 0, 0), (12, 12), key, disk=round_key)
    fill_light = lib.area_light("fill", (9, -10, -3), (0, 0, 0), (10, 10), fill, "#DCE4FF", mirrored=False)
    if fill_only is not None:
        lib.light_only(fill_light, fill_only)


def tilted(objects, tilt, turn, location=(0.0, 0.0, 0.0)):
    """Shows objects built on a floor (x-y, z up) from above: turned about z, then tipped to the camera."""
    frame = bpy.data.objects.new("frame", None)
    bpy.context.scene.collection.objects.link(frame)
    frame.matrix_world = Matrix.Translation(location) @ Matrix.Rotation(tilt, 4, "X") @ Matrix.Rotation(turn, 4, "Z")
    for obj in objects:
        obj.parent = frame
    return frame


COIN_TILE = (469.0, 148.0)  # the Card Studio tile, sheet units; the picture is this shape


def on_coin_tile(u, v, depth=0.0):
    """The world point under the tile point (u, v), `depth` behind the picture plane: a unit is 100 of the tile."""
    return Vector(((u - COIN_TILE[0] / 2) / 100.0, depth, (COIN_TILE[1] / 2 - v) / 100.0))


def glint(name, hex_colour, strength, start, end):
    """Light along part of a ring only: between the angles `start` and `end` (degrees from the ring's +x
    towards its +y) the surface glows, elsewhere it is clear."""
    material, nodes, links, shader = lib.new_material(name)
    nodes.remove(shader)
    coords = nodes.new("ShaderNodeTexCoord")
    angle = nodes.new("ShaderNodeTexGradient")
    angle.gradient_type = "RADIAL"  # atan2(y, x) / 2pi + 0.5
    links.new(coords.outputs["Object"], angle.inputs["Vector"])
    at = [(a / 360.0 + 0.5) % 1.0 for a in (start - 12.0, start, end, end + 12.0)]
    ramp = lib.ramp_node(nodes, [(at[0], "#000000"), (at[1], "#FFFFFF"), (at[2], "#FFFFFF"), (at[3], "#000000")])
    links.new(angle.outputs["Fac"], ramp.inputs["Fac"])
    clear = nodes.new("ShaderNodeBsdfTransparent")
    light = nodes.new("ShaderNodeEmission")
    lib.set_inputs(light, {"Color": lib.colour(hex_colour), "Strength": strength})
    mix = nodes.new("ShaderNodeMixShader")
    links.new(ramp.outputs["Color"], mix.inputs["Fac"])
    links.new(clear.outputs["BSDF"], mix.inputs[1])
    links.new(light.outputs["Emission"], mix.inputs[2])
    links.new(mix.outputs["Shader"], nodes["Material Output"].inputs["Surface"])
    return material


def coin(name, centre, radius, thick, face, wall, pitch, yaw, dome=0.2, lip=0.13, edge_light=None, roll=0.0):
    """A coin: a short cylinder whose front face bulges a little inside a raised lip. Built facing the
    camera (-y), then tipped `pitch` (face down), turned `yaw` (negative: face to the left) and last leaned
    `roll` about the line of sight (positive: its top to the right). `edge_light` is a glint material laid
    over part of the lip."""
    parts = [
        lib.cylinder(f"{name}-wall", radius, thick, (0.0, 0.0, 0.0), (PI / 2, 0.0, 0.0), wall, bevel=0.03),
        lib.sphere(f"{name}-face", radius - lip, (0.0, -thick / 2, 0.0), face, scale=(1.0, dome / (radius - lip), 1.0)),
        lib.torus(f"{name}-lip", radius - lip / 2, lip / 2, (0.0, -thick / 2, 0.0), (PI / 2, 0.0, 0.0), wall),
    ]
    if edge_light is not None:
        # A fine line along the lip's outer front edge. In the ring's own plane +y is up the coin (it is
        # turned a quarter about x), so 90 degrees is the coin's top.
        parts.append(lib.torus(f"{name}-glint", radius - lip * 0.55, 0.026, (0.0, -thick / 2 - lip * 0.3, 0.0), (PI / 2, 0.0, 0.0),
                               edge_light))
    frame = bpy.data.objects.new(f"{name}-frame", None)
    bpy.context.scene.collection.objects.link(frame)
    frame.location = centre
    frame.rotation_mode = "XZY"  # tip about x, then turn about z, then lean about the line of sight (y)
    frame.rotation_euler = (pitch, roll, yaw)
    for part in parts:
        part.parent = frame
    return frame


def shot_coin(scene):
    """A glossy coin, pink through violet to blue, in a pale lip whose wall shows along the top right; a
    second coin cut off at the left; a peach bar and blue at the right: the Card Studio tile, in its shape
    (469 by 148).

    Measured on the reference's tile (sheet units from its top left): the coin's face spans 75 to 415 across
    and comes to 12 from the top, its middle below the tile; pink #ED6BB1 left, hot pink #F466C8 low in the
    middle, lilac #A781D0 high in the middle, violet #6B78DE and deep blue #1641DD to the right. The lip's wall
    is #F1CBF5 to #C1ABF5, an orange glint #EB8584 runs along the top left of the lip. The left coin's face is
    #6471F3; the bar #FCCECE; the blue above and below it #788FEE and #596EC8."""
    lib.set_world(scene, "#E6D8FA", 0.75)
    lib.plane("back", (30.0, 12.0), on_coin_tile(234.5, 74.0, 4.0), (PI / 2, 0.0, 0.0), flat_sweep(
        "back", [(0.0, "#F1C6E6"), (0.45, "#DCC8F6"), (0.75, "#9FA8F2"), (1.0, "#7C8EEC")], scale=5.0))
    # The face runs from pink low on the left, through hot pink low in the middle and lilac high in the
    # middle, to violet and deep blue on the right: a sweep rising to the right.
    face = lib.sweep("coin-face", [(0.0, "#E890D8"), (0.38, "#EE78BE"), (0.53, "#F466C8"), (0.63, "#B670D6"), (0.7, "#7A70DC"),
                                   (0.77, "#3448D8"), (0.86, "#0E36D0")],
                     rotation=(0.0, 0.55, 0.0), scale=0.25, offset=0.5, emit=0.4, roughness=0.18, coat=0.6)
    # The wall's colour runs round the coin, pale pink-lilac at its top to lavender at its foot.
    wall = lib.sweep("coin-wall", [(0.0, "#F0D0F6"), (0.5, "#DCC4F5"), (1.0, "#BBA6F2")], rotation=(0.0, 0.0, PI / 2), scale=0.28,
                     offset=0.5, rim="#FFFFFF", rim_amount=0.2, emit=0.2, roughness=0.15, coat=0.8)
    # The wall is widest along the top right and narrow down the right side: a coin 0.9 thick, tipped 30
    # degrees down and turned 12 to the left. Its face, radius 1.73 inside the 1.85 coin's lip, spans about
    # 354 across through the lens and 300 down; its top at 10 puts its middle at (245, 160). Tipping and
    # turning move the front face 8 left of the coin's middle and 22 down: the coin stands at (253, 138).
    coin("coin", on_coin_tile(253.0, 138.0, 0.0), 1.85, 0.9, face, wall, math.radians(30.0), math.radians(-12.0),
         lip=0.12, edge_light=glint("coin-glint", "#F7915F", 2.0, 92.0, 138.0))
    blue_face = lib.sweep("left-face", [(0.0, "#8C96F6"), (0.5, "#6471F3"), (1.0, "#3C48D8")], rotation=(0.0, 0.6, 0.0),
                          scale=0.3, offset=0.5, emit=0.45, roughness=0.2, coat=0.7)
    # The left one faces right, seen nearly edge on and leaning right: pale at the tile's left edge, then its
    # lip as a steep arc from (20, 148) to (100, 0), then its blue face, which runs on behind the big coin.
    coin("left", on_coin_tile(86.7, 208.5, 3.5), 2.71, 0.2, blue_face, wall, 0.0, math.radians(65.0), roll=math.radians(28.0))
    peach = lib.sweep("peach", [(0.0, "#FCC8BC"), (1.0, "#F5BDB8")], scale=0.25, offset=0.5, emit=0.25, roughness=0.3)
    lib.box("bar", (1.6, 0.3, 0.16), on_coin_tile(470.0, 62.0, 1.4), (0.0, 0.0, 0.0), peach, bevel=0.07)
    blue = lib.sweep("blue", [(0.0, "#4558BE"), (0.5, "#6177DE"), (1.0, "#7E92EC")], rotation=(0.0, PI / 2, 0.0), scale=0.4,
                     offset=0.5, emit=0.45, roughness=0.25, coat=0.4)
    lib.box("blue-block", (1.4, 0.6, 1.8), on_coin_tile(500.0, 70.0, 1.9), (0.0, 0.0, 0.0), blue, bevel=0.12)
    lib.box("stroke1", (0.9, 0.04, 0.035), on_coin_tile(445.0, 122.0, 0.8), (0.0, -0.6, 0.0), lib.emitter("stroke", "#F6F2FF", 1.1))
    studio(key=520.0, fill=200.0)
    # A broad soft lamp in front and above: the glossy face mirrors it as the lilac haze high in its middle.
    lib.area_light("sheen", (1.5, -9.0, 5.0), (0.3, 0.0, -0.5), (5.0, 5.0), 130.0)
    lens(scene, width=COIN_TILE[0] / 100.0)
    return (1876, 592)


def shot_disc(scene):
    """Blue rings inside each other around a pale knob, with a red block: the short capsule."""
    lib.set_world(scene, "#DDD3F2", 1.0)
    lib.plane("back", (40, 24), (0, 6, 0), (PI / 2, 0, 0), lib.emitter("back", "#E9D8E6", 1.0))
    for index, (major, minor) in enumerate(((0.95, 0.42), (1.85, 0.5), (2.9, 0.58), (4.1, 0.66))):
        lib.torus(f"ring{index}", major, minor, (0.4, index * 0.35, 0.0), (PI / 2 - 0.16, 0.1, 0.0), lib.sweep(
            f"ring{index}", [(0.0, "#C6E4FF"), (0.3, "#3E7BFF"), (0.7, "#1737DC"), (1.0, "#101F9C")],
            rotation=(0, 0.6 + index * 0.5, 0), scale=0.2 / (1 + index * 0.5), offset=0.5, shift=0.45,
            rim="#E3F0FF", rim_amount=0.45))
    lib.sphere("knob", 0.62, (0.4, -0.5, 0.0), lib.plain("knob", "#F3E3EE", 0.25, **{"Coat Weight": 1.0}))
    lib.box("block", (2.6, 2.0, 6.0), (-6.0, 1.5, 0.0), (0, 0, 0.1), lib.sweep(
        "block", [(0.0, "#FF7A2E"), (0.5, "#FF3B2A"), (1.0, "#E8201C")], rotation=(0, PI / 2, 0), scale=0.12, offset=0.5, emit=0.8),
        bevel=0.12)
    studio()
    lens(scene, focus=-0.6, fstop=0.35, width=11.5)
    return (1600, 900)


def shot_stripes(scene):
    """Slanted bars of pink, blue and clear glass with a pearl bead: the pill in the hero's headline."""
    lib.set_world(scene, "#FBF6FC", 1.0)
    back = lib.plane("back", (40, 40), (0, 3.2, 0), (PI / 2, 0, 0), lib.plain("back", "#FBF6FC", 0.9))
    slant = (0, 0.62, 0)
    red = lib.box("red", (14, 0.7, 0.85), (0.2, 0.7, 3.0), slant, lib.sweep(
        "red", [(0.0, "#FFB4C0"), (0.5, "#FF5672"), (1.0, "#EE2238")], scale=0.07, offset=0.5, rim="#FFE2E8", rim_amount=0.4),
        bevel=0.07)
    blue = lib.box("blue", (14, 0.6, 0.2), (-0.4, 1.1, 1.95), slant, lib.sweep(
        "bluebar", [(0.0, "#1F3CF0"), (1.0, "#6E97FF")], scale=0.07, offset=0.5, rim="#CFE0FF", rim_amount=0.4), bevel=0.07)
    clear = lib.box("clear", (14, 1.0, 0.6), (0.4, 0.2, 1.35), slant, lib.glass(
        "clear", tint="#F4EEFF", roughness=0.1, absorb="#C4A8FF", density=0.5), bevel=0.1)
    # A third of the card's height across, lying below the bars and in front of them.
    lib.sphere("bead", 0.92, (0.54, -2.6, 0.1), lib.pearl("pearl", base="#EBC9DC", film=380.0, roughness=0.2, metallic=0.2))
    studio(key=700.0, fill=250.0, fill_only=[back, red, blue, clear])
    lens(scene, width=7.2, target=(0.0, 0.0, 0.6))
    return (1000, 1400)


def shot_cubes(scene):
    """A block of frosted glass cubes, white with a coral glow low in its left face, cut off by the bottom
    of the picture, beside a strip of cobalt: the top card's picture. It fills the card's left 69.2% and
    top 64.2% (692 by 405 of the card's 1000 by 631); the window beside it is shot_window.

    Laid out on the reference's front card, flattened with the pose bake/cards.py solved for it: a cube
    is 140 parts of the card across, its rows are 111 parts tall (the cells are a little flatter than
    square), and the block's front top corner is at (375, 185)."""
    # White light makes the frosted glass glow white; the camera itself sees the card's colour behind.
    lib.set_world(scene, "#FFFFFF", 1.12, backdrop="#FAF6FB")
    # How coral each cube is, from 0 (white) to 1. i 0 is the block's left face, j 0 its right face, k 2
    # its top. The reference glows in the middle column of the left face, low down, and less in the
    # first column of the right face. Cubes not named are nearly clear.
    heat = {
        (0, 1, 0): 1.0, (0, 1, 1): 0.95,
        (0, 0, 0): 0.5, (0, 0, 1): 0.42,
        (1, 0, 0): 0.26, (1, 0, 1): 0.2,
        (0, 2, 0): 0.25, (0, 2, 1): 0.2,
        (1, 1, 0): 0.3, (1, 2, 0): 0.3, (1, 2, 1): 0.25,
        (2, 1, 0): 0.2, (2, 2, 0): 0.15, (2, 1, 1): 0.15, (2, 2, 1): 0.1,
        (2, 0, 0): 0.08, (2, 0, 1): 0.06,
    }
    glasses = {}

    def glow_for(level):
        # The coral cubes give off a little coral light. The top layer gives off a little white, so its
        # faces stay white over the coral below, as the reference's do; more than that, added up
        # through stacked glass, turns the whole block white.
        if level >= 0.3:
            return ("#FF6478", 0.35 * level ** 2)
        return ("#FFFFFF", 0.015) if level < 0.05 else None

    def frost(level):
        # Levels that round to the same tenth share one glass, made from the first of them.
        key = round(level * 10)
        if key not in glasses:
            absorb = "#FFF7F8" if level < 0.1 else ("#FFE9EE" if level < 0.2 else (
                "#FFB8C2" if level < 0.45 else ("#FF8A98" if level < 0.7 else "#FF5468")))
            glasses[key] = lib.glass(f"frost{key}", tint="#FFFFFF", roughness=0.55, absorb=absorb,
                                     density=0.02 + 1.9 * level ** 1.6,
                                     glow=glow_for(level),
                                     coat=0.05, shade="#FFD6DC" if level > 0.3 else "#FFF3F5")
        return glasses[key]

    made = []
    pitch = 1.06
    for i in range(3):
        for j in range(3):
            for k in range(3):
                at = ((i - 1) * pitch, (j - 1) * pitch, (k - 1) * pitch)
                if (i, j, k) == (1, 1, 1):
                    # The cube in the middle is a lamp: its light comes out softly through the others.
                    made.append(lib.box("lamp", (0.9, 0.9, 0.9), at, (0, 0, 0), lib.emitter("lamp", "#FF6A7A", 1.0)))
                    continue
                level = heat.get((i, j, k), 0.03 if k == 2 else 0.06)
                made.append(lib.box(f"cube{i}{j}{k}", (1, 1, 1), at, (0, 0, 0), frost(level), bevel=0.07))
    # Turned 42 degrees about its upright, tipped 26 towards the lens, and squashed to 0.81 of its
    # height: the reference's rows are 111 parts tall where its cubes are 140 across.
    block = bpy.data.objects.new("block", None)
    scene.collection.objects.link(block)
    block.matrix_world = (Matrix.Rotation(math.radians(26.0), 4, "X") @ Matrix.Rotation(math.radians(42.0), 4, "Z")
                          @ Matrix.Diagonal((1.0, 1.0, 0.81, 1.0)))
    for obj in made:
        obj.parent = block
    # The cobalt at the left edge: a pane behind the block's left side crossed by a dark band that runs
    # down to the right, and a paler blue below it.
    pane = lib.box("pane", (1.6, 0.5, 3.6), (-2.75, 2.2, 0.0), (0, 0, 0.12), lib.sweep(
        "pane", [(0.0, "#D2DCFF"), (0.3, "#7AA8FF"), (0.62, "#3E6CF0"), (1.0, "#1C3CC4")], rotation=(0, PI / 2, 0), scale=0.26,
        offset=0.5, rim="#DCE8FF", rim_amount=0.35, emit=0.7, roughness=0.18, coat=0.8), bevel=0.06)
    stripe = lib.box("stripe", (1.66, 0.54, 0.22), (-2.75, 2.16, 0.25), (0, 0.45, 0.12),
                     lib.plain("stripe", "#0A1370", 0.25, **{"Coat Weight": 0.6}), bevel=0.02)
    pale = lib.box("pale", (2.2, 0.4, 0.8), (-2.6, 1.2, -1.55), (0, 0.35, 0.1), lib.sweep(
        "pale", [(0.0, "#EEF1FF"), (1.0, "#C4D0FF")], scale=0.5, offset=0.5, rim="#F2F8FF", rim_amount=0.4, emit=0.5), bevel=0.05)
    studio(key=780.0, fill=360.0, fill_only=[block, pane, stripe, pale], round_key=True)
    lift = lib.area_light("lift", (0, -9, -7), (0, 0, -1), (9, 9), 300.0, "#FFE9EC", mirrored=False)
    lib.light_only(lift, [block, pane, stripe, pale])
    width, size = 5.24, (1384, 810)
    camera = lens(scene, width=width, target=(-0.42, 0.0, 0.307))
    # Move the camera until the block's front top corner is where the reference has it: (375, 185) of
    # the 692 by 405 picture. The projection depends on the picture's shape, so that is set first.
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    corner = Vector((-(pitch + 0.5), -(pitch + 0.5), pitch + 0.5))
    per_part = width / 692
    for _ in range(2):
        bpy.context.view_layer.update()
        seen = world_to_camera_view(scene, camera, block.matrix_world @ corner)
        camera.location.x -= (375 - seen.x * 692) * per_part
        camera.location.z += (185 - (1 - seen.y) * 405) * per_part
    return size


# ---- the window in the cubes card's top right ----
# Its parts are placed in the card's own units (1000 by 631), read off the reference's front card,
# flattened. The window is x 692 to 1000 and y 0 to 405 of the card; one Blender unit is 100 parts.
WINDOW = (692.0, 0.0, 1000.0, 405.0)
WINDOW_MIDDLE = ((WINDOW[0] + WINDOW[2]) / 2, (WINDOW[1] + WINDOW[3]) / 2)
PARTS = 100.0


def on_card(x, y, depth=0.0):
    """Where the card point (x, y) is in the window's scene; depth is distance behind the picture."""
    return (x - WINDOW_MIDDLE[0]) / PARTS, depth, (WINDOW_MIDDLE[1] - y) / PARTS


def flat_sweep(name, stops, rotation=(0.0, 0.0, 0.0), scale=1.0, offset=0.5):
    """An unlit surface showing exactly the colours of `stops` along one direction (object space)."""
    material, nodes, links, shader = lib.new_material(name)
    nodes.remove(shader)
    coords = nodes.new("ShaderNodeTexCoord")
    mapping = nodes.new("ShaderNodeMapping")
    mapping.inputs["Rotation"].default_value = rotation
    mapping.inputs["Scale"].default_value = (scale, scale, scale)
    mapping.inputs["Location"].default_value = (offset, 0.0, 0.0)
    links.new(coords.outputs["Object"], mapping.inputs["Vector"])
    gradient = nodes.new("ShaderNodeTexGradient")
    links.new(mapping.outputs["Vector"], gradient.inputs["Vector"])
    ramp = lib.ramp_node(nodes, stops)
    links.new(gradient.outputs["Fac"], ramp.inputs["Fac"])
    emission = nodes.new("ShaderNodeEmission")
    links.new(ramp.outputs["Color"], emission.inputs["Color"])
    links.new(emission.outputs["Emission"], nodes["Material Output"].inputs["Surface"])
    return material


def rod(name, start, end, thick, depth, stops):
    """A glossy bar from card point `start` to `end`, its colour running through `stops` along it."""
    (x0, y0), (x1, y1) = start, end
    length = math.hypot(x1 - x0, y1 - y0) / PARTS
    material = lib.sweep(name, stops, scale=1.0 / length, offset=0.5, rim="#FFE6EE", rim_amount=0.35, emit=0.5,
                         roughness=0.24, coat=0.9)
    # Turning about the depth axis by the bar's angle on the card slants it down to the right.
    return lib.box(name, (length, thick / PARTS * 0.55, thick / PARTS), on_card((x0 + x1) / 2, (y0 + y1) / 2, depth),
                   (0.0, math.atan2(y1 - y0, x1 - x0), 0.0), material, bevel=thick / PARTS * 0.3)


def hatching(name, box, spacing, line, hex_colour, depth):
    """Thin lines rising to the right on a clear plane: printed hatching, in the scene so the marble can
    bend it. `box` is (x0, y0, x1, y1) on the card; spacing and line width are card parts too."""
    x0, y0, x1, y1 = box
    material, nodes, links, shader = lib.new_material(name)
    nodes.remove(shader)
    coords = nodes.new("ShaderNodeTexCoord")
    xyz = nodes.new("ShaderNodeSeparateXYZ")
    links.new(coords.outputs["Object"], xyz.inputs["Vector"])
    # Distance across the lines in whole periods: (x + y) / sqrt(2) / spacing, x and y in card parts.
    across = nodes.new("ShaderNodeMath")
    across.operation = "ADD"
    links.new(xyz.outputs["X"], across.inputs[0])
    links.new(xyz.outputs["Y"], across.inputs[1])
    periods = nodes.new("ShaderNodeMath")
    periods.operation = "MULTIPLY"
    periods.inputs[1].default_value = PARTS / (spacing * math.sqrt(2.0))
    links.new(across.outputs["Value"], periods.inputs[0])
    fraction = nodes.new("ShaderNodeMath")
    fraction.operation = "FRACT"
    links.new(periods.outputs["Value"], fraction.inputs[0])
    ink_here = nodes.new("ShaderNodeMath")
    ink_here.operation = "LESS_THAN"
    ink_here.inputs[1].default_value = line / spacing
    links.new(fraction.outputs["Value"], ink_here.inputs[0])
    clear = nodes.new("ShaderNodeBsdfTransparent")
    ink = nodes.new("ShaderNodeEmission")
    ink.inputs["Color"].default_value = lib.colour(hex_colour)
    mix = nodes.new("ShaderNodeMixShader")
    links.new(ink_here.outputs["Value"], mix.inputs["Fac"])
    links.new(clear.outputs["BSDF"], mix.inputs[1])
    links.new(ink.outputs["Emission"], mix.inputs[2])
    links.new(mix.outputs["Shader"], nodes["Material Output"].inputs["Surface"])
    sheet = lib.plane(name, ((x1 - x0) / PARTS, (y1 - y0) / PARTS), on_card((x0 + x1) / 2, (y0 + y1) / 2, depth),
                      (PI / 2, 0, 0), material)
    # lib.plane keeps its size as a scale; put it in the mesh, so object coordinates are Blender units.
    sheet.data.transform(Matrix.Diagonal((sheet.scale[0], sheet.scale[1], 1.0, 1.0)))
    sheet.scale = (1.0, 1.0, 1.0)
    return sheet


def shot_window(scene):
    """The cubes card's top right: two glossy bars running from blue into red, slanting down to the
    right, a small blue block, printed hatching, a pink bead and a clear marble, on lilac."""
    # A lilac grey world gives the marble a darker rim than plain white would.
    lib.set_world(scene, "#DCD6EA", 1.0, backdrop="#E9E5F6")
    back = lib.plane("back", (12, 12), on_card(*WINDOW_MIDDLE, 3.0), (PI / 2, 0, 0), flat_sweep(
        "back", [(0.0, "#E9DCEE"), (0.45, "#E5E1F6"), (1.0, "#F1F3FC")], rotation=(0.0, PI / 2, 0.0), scale=1.0 / 4.2))
    made = [
        rod("bandA", (790, 46), (1060, 170), 38, 0.6, [(0.0, "#141E86"), (0.45, "#2430B8"), (0.72, "#D8204C"), (1.0, "#B0123C")]),
        rod("bandB", (640, 88), (952, 242), 36, 0.6,
            [(0.0, "#1450A8"), (0.32, "#2440C8"), (0.62, "#E8406A"), (0.86, "#F7A6C6"), (1.0, "#FFE2EE")]),
        lib.box("block", (0.44, 0.3, 0.3), on_card(838, 256, 0.25), (0, math.radians(25), 0), lib.sweep(
            "block", [(0.0, "#4A3CC8"), (1.0, "#6E60F0")], scale=1 / 0.44, offset=0.5, rim="#C8C0FF", rim_amount=0.4, emit=0.5),
            bevel=0.04),
        hatching("hatch", (680, 232, 858, 420), 11.5, 2.4, "#B4466A", 1.2),
        lib.box("line", (0.78, 0.05, 0.035), on_card(792, 346, 0.1), (0, math.radians(-4), 0), lib.emitter("line", "#9FD6FF", 1.0)),
    ]
    lib.sphere("bead", 0.22, on_card(777, 73, 0.3), lib.glass(
        "bead", tint="#FFD3DE", roughness=0.06, ior=1.45, absorb="#E0507A", density=0.9, film=420.0, coat=0.03, shade="#F2B8C8"))
    # In front of everything, so it bends the bars' pale end, the block and the hatching behind it.
    lib.sphere("marble", 0.56, on_card(908, 310, -0.3), lib.glass(
        "marble", tint="#FFFFFF", roughness=0.02, ior=1.52, absorb="#E06890", density=0.5, film=450.0, coat=0.02, shade="#EADFF2"))
    studio(key=700.0, fill=260.0, fill_only=made + [back], round_key=True)
    # An upright picture: the orthographic scale spans its height, the longer side.
    lib.camera(scene, on_card(*WINDOW_MIDDLE, -12.0), on_card(*WINDOW_MIDDLE),
               ortho_scale=max(WINDOW[2] - WINDOW[0], WINDOW[3] - WINDOW[1]) / PARTS)
    return (616, 810)

def shot_sheets(scene):
    """Clear panes of blue glass stacked above each other, their edges catching the light: the
    partner tile and the last card of the fan."""
    lib.set_world(scene, "#86AEFF", 1.0)
    lib.plane("back", (40, 30), (0, 9, 0), (PI / 2, 0, 0), lib.sweep(
        "back", [(0.0, "#0A1A70"), (0.5, "#1B3FD2"), (1.0, "#3A72FF")], rotation=(0, 0, PI / 2 + 0.5), scale=2.2, offset=0.5,
        emit=1.0, roughness=1.0, coat=0.0))
    made = []
    # A sheet of light under the stack: seen through the panes it is what makes their faces pale.
    made.append(lib.plane("glow", (4.5, 4.5), (-0.1, -0.1, -2.05), (0, 0, 0), lib.emitter("glow", "#8FBEFF", 1.1)))
    edge = lib.emitter("edge", "#D8ECFF", 1.25)
    for index in range(5):
        if index == 0:
            pane = lib.sweep("pane0", [(0.0, "#0C1C78"), (1.0, "#1D43D6")], scale=0.2, offset=0.5, emit=0.6)
        elif index == 2:
            pane = lib.sweep("pane2", [(0.0, "#1E4CE4"), (1.0, "#58A6FF")], rotation=(0, 0, 0.8), scale=0.2, offset=0.5, emit=0.7)
        elif index == 1:
            pane = lib.glass("pane1", tint="#DCEAFF", roughness=0.05, absorb="#2F63FF", density=0.9)
        else:
            pane = lib.glass(f"pane{index}", tint="#F2F7FF", roughness=0.24, absorb="#8FC0FF", density=0.35)
        sheet = lib.slab(f"pane{index}", 4.5, 4.5, 0.22, 0.36, [pane, edge, pane], rim=0.05)
        sheet.location = (index * 0.12, index * 0.12, -1.7 + index * 0.8)
        made.append(sheet)
    tilted(made, math.radians(52), math.radians(45), (3.4, 0, -0.1))
    lib.area_light("key", (7.5, -10, 9), (3.5, 0, 0), (9, 9), 1700.0)
    lib.area_light("rim", (-7.5, 4, 3), (3.5, 0, 0), (5, 5), 1500.0, "#DCEBFF")
    lib.area_light("under", (3.5, -6, -8), (3.5, 0, 0), (8, 8), 600.0, "#9FC0FF")
    lens(scene, width=9.0)
    return (1400, 1400)

STAIRS_TILE = (357.0, 486.0)  # the partners tile in its tall layout, sheet units; the picture is this shape
STAIRS_TILT = math.radians(35.0)  # how far the camera looks down
STAIRS_TURN = math.radians(40.0)  # how far the slabs are turned about the upright


def stair_slab(name, corner, side, thick, materials, depth=0.0):
    """A square slab turned STAIRS_TURN, placed so the left corner of its top face falls on the tile
    point `corner` (sheet units from the tile's top left). `depth` is how far back it stands."""
    u, v = corner
    across, up = (u - STAIRS_TILE[0] / 2) / 100.0, (STAIRS_TILE[1] / 2 - v) / 100.0
    # That corner is the square's (-side/2, +side/2) turned STAIRS_TURN; the camera looks along +y, tipped down.
    corner_x = -(side / 2) * (math.cos(STAIRS_TURN) + math.sin(STAIRS_TURN))
    corner_y = (side / 2) * (math.cos(STAIRS_TURN) - math.sin(STAIRS_TURN))
    height = (up - (depth + corner_y) * math.sin(STAIRS_TILT)) / math.cos(STAIRS_TILT) - thick / 2
    slab = lib.slab(name, side, side, thick, 0.05, materials, rim=min(0.035, thick * 0.3))
    slab.location = (across - corner_x, depth, height)
    slab.rotation_euler = (0.0, 0.0, STAIRS_TURN)
    return slab


def shot_stairs(scene):
    """Square slabs of blue glass stepping down like stairs, cut off by the right edge: the partners
    tile, in the shape of its tall layout (357 by 486). The short layout shows its top 252 parts, so the
    picture hangs from the tile's top edge and never moves.

    Measured on the reference's tile (sheet units from its top left): the top faces' left corners are at
    (236, 96) and (226, 157), the thick block's at (212, 195), the pane under it at (220, 310); a long slab
    under them all crosses the bottom left through (200, 315). Edges leave each corner 26 degrees up and
    34 down: slabs turned 40 degrees, seen from 35 degrees above. Ground #396BE5 to #2158D7, panes #4299F1
    to #74C3FB, the block #95D2F6 (the short layout's colours; the tall one is these at 0.54)."""
    lib.set_world(scene, "#5C8CF2", 0.55)
    target = Vector((0.0, 0.0, 0.0))
    view = Vector((0.0, math.cos(STAIRS_TILT), -math.sin(STAIRS_TILT)))
    # The ground: a plane square to the camera far behind the slabs. Its colours are the reference's, lightest
    # at the top left and deepest to the right, behind the stairs (the gaps between the panes show it there).
    lib.plane("ground", (30.0, 30.0), target + view * 12.0, (PI / 2 - STAIRS_TILT, 0.0, 0.0),
              flat_sweep("ground", [(0.18, "#396BE5"), (0.36, "#2B62DF"), (0.5, "#2158D7"), (0.64, "#1A4EC4"), (0.82, "#1446B2")],
                         rotation=(0.0, 0.0, 0.29), scale=4.0))
    # Frosted pale-blue glass: lighter than the ground behind it, as the reference's panes are.
    pane = lib.glass("pane", tint="#CFF0FF", roughness=0.22, absorb="#45B4FF", density=0.35, glow=("#52B6FF", 0.1), coat=0.03)
    block = lib.glass("block", tint="#E0F2FF", roughness=0.3, absorb="#5CC0FF", density=0.2, glow=("#8ED2FF", 0.2), coat=0.04)
    # The long slab at the bottom is the palest: lit from above, frosted.
    frost = lib.glass("frost", tint="#E8F4FF", roughness=0.35, absorb="#7CC4FF", density=0.2, glow=("#A4DCFF", 0.45), coat=0.04)
    # The pane above the tile's top edge is dark: only its corner shows, as the navy wedge at the top right.
    deep = lib.glass("deep", tint="#4A5CA8", roughness=0.1, absorb="#0A1A70", density=2.5, coat=0.03)
    edge = lib.emitter("edge", "#D6EEFF", 1.3)
    # The panes are thin, so their lit sides read as the reference's fine lines of light; the block's sides
    # are its own glass.
    stair_slab("pane-z", (262, -15), 4.0, 0.06, [deep, edge, deep])
    stair_slab("pane-a", (236, 96), 4.0, 0.06, [pane, edge, pane])
    stair_slab("pane-b", (226, 157), 4.0, 0.06, [pane, edge, pane])
    stair_slab("block-c", (212, 195), 4.0, 1.2, [block, block, block])
    stair_slab("pane-d", (220, 310), 4.0, 0.06, [pane, edge, pane])
    stair_slab("base-e", (-130, 470), 7.0, 0.12, [frost, edge, frost])
    # Lit from the front left, so the faces towards the camera are pale and the tops show the blue behind.
    lib.area_light("key", (-6.0, -10.0, 4.0), (2.0, 0.0, 0.0), (9.0, 9.0), 400.0, "#EAF3FF")
    lib.area_light("top", (0.0, -2.0, 10.0), (2.0, 0.0, 0.0), (8.0, 8.0), 400.0, "#DCEBFF")
    lib.area_light("back", (5.0, 7.0, -2.0), (2.5, 0.0, 0.0), (8.0, 8.0), 500.0, "#9CCBFF")
    lib.camera(scene, target - view * 20.0, target, ortho_scale=STAIRS_TILE[1] / 100.0)
    return (1200, 1634)


def shot_slabs(scene):
    """A few large panes of frosted white glass lying over each other, beside a pane of blue: the
    helper tile."""
    lib.set_world(scene, "#E8ECFF", 0.95)
    white = lib.plain("white", "#F1EFFC", 0.4, **{"Coat Weight": 0.3})
    frost = lib.plain("frost", "#FFFFFF", 0.3, **{"Coat Weight": 0.5})
    made = [lib.plane("floor", (80, 80), (0, 0, -0.17), (0, 0, 0), lib.plain("floor", "#EEF0FF", 0.8))]
    for name, size, at, turn, material in (
        ("base1", (11.5, 6.0), (1.75, 0.6, 0.0), 0.0, white),
        ("base2", (7.6, 8.4), (6.6, 0.2, -0.01), 0.0, white),
        ("pane1", (6.6, 4.2), (-1.2, -0.6, 0.34), 0.0, frost),
        ("pane2", (6.6, 4.2), (3.4, 1.4, 0.68), 0.0, frost),
        ("pane3", (5.6, 3.8), (7.6, -0.4, 0.34), 0.0, frost),
    ):
        pane = lib.slab(name, size[0], size[1], 0.32, 0.34, [material, material, material], rim=0.06)
        pane.location = at
        pane.rotation_euler = (0, 0, turn)
        made.append(pane)
    blue = lib.sweep("blue", [(0.0, "#8FD0FF"), (0.45, "#3D8BFF"), (1.0, "#1B3FE0")], rotation=(0, 0, 0.6), scale=0.16,
                     offset=0.5, rim="#DDF0FF", rim_amount=0.4, emit=0.7)
    block = lib.slab("blue", 5.4, 5.4, 0.5, 0.4, [blue, blue, blue], rim=0.08)
    block.location = (-5.6, 2.6, 0.2)
    made.append(block)
    tilted(made, math.radians(50), math.radians(34))
    lib.area_light("key", (-6, -9, 11), (0, 0, 0), (10, 10), 380.0)
    lib.area_light("fill", (8, -8, 2), (0, 0, 0), (8, 8), 220.0, "#BFD0FF")
    lib.area_light("front", (0, -14, 5), (0, 0, 0), (12, 12), 260.0)
    lens(scene, focus=0.0, fstop=0.3, width=12.0)
    return (1800, 720)

def shot_stats(scene):
    """Bright blocks and a blue ring seen through frosted panes: the insights tile."""
    lib.set_world(scene, "#F5F1F4", 1.05)
    lib.plane("back", (40, 30), (0, 5, 0), (PI / 2, 0, 0), lib.plain("back", "#F1ECF0", 0.9))
    lib.box("orange", (1.9, 1.6, 1.9), (-4.25, 1.0, -0.9), (0, 0, 0), lib.sweep(
        "orange", [(0.0, "#FFB13D"), (1.0, "#FF6A14")], rotation=(0, PI / 2, 0), scale=0.4, offset=0.5), bevel=0.12)
    lib.box("red", (5.4, 1.6, 2.2), (2.4, 1.2, -3.6), (0, 0, 0), lib.sweep(
        "redblock", [(0.0, "#FF7A2E"), (0.5, "#FA3C1E"), (1.0, "#EE2A1E")], scale=0.16, offset=0.5), bevel=0.12)
    lib.torus("ring", 2.3, 0.95, (6.0, 0.8, 1.2), (PI / 2 - 0.15, 0.2, 0.0), lib.sweep(
        "ring", BLUES, rotation=(0, 0.9, 0), scale=0.2, offset=0.5, shift=0.5, rim="#D6E6FF", rim_amount=0.45))
    frost = lib.glass("frost", tint="#FDFAFC", roughness=0.4)
    for name, size, at in (("tall", (4.6, 5.4), (-0.6, -1.3, 1.6)), ("low", (3.4, 3.0), (-2.4, -0.9, -2.4))):
        pane = lib.slab(name, size[0], size[1], 0.22, 0.22, [frost, frost, frost], rim=0.04)
        pane.location = at
        pane.rotation_euler = (PI / 2, 0, 0)
    studio(key=800.0, fill=280.0)
    lens(scene, width=10.0)
    return (1400, 1400)

SHOTS = {
    "coin": shot_coin, "disc": shot_disc, "stripes": shot_stripes,
    "cubes": shot_cubes, "window": shot_window, "sheets": shot_sheets, "stairs": shot_stairs, "slabs": shot_slabs,
    "stats": shot_stats,
}


def main():
    arguments = sys.argv[sys.argv.index("--") + 1 :]
    work, mode, names = arguments[0], arguments[1], arguments[2:]
    if names == ["all"]:
        names = list(SHOTS)
    os.makedirs(work, exist_ok=True)
    for name in names:
        scene = lib.reset_scene("art")
        width, height = SHOTS[name](scene)
        if mode == "preview":
            size, samples = (720, round(720 * height / width)), 64
        else:
            size, samples = (width, height), 320
        lib.render(scene, os.path.join(work, f"art-{name}-{mode}.png"), size, samples, tag="art")


main()
