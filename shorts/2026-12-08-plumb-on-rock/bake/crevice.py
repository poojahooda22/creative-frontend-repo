"""Version 6: the phone wedged inside a crevice between two masses of scanned cliff rock (Poly Haven, CC0).

Version 4's walls faced the camera square and read flat; version 5 made each rock a mass, but the phone
still floated in front of both, lit evenly. Here the right rock steps forward and out at its foot, in
front of the phone's lower right corner and against it, so the phone is held in the crack; the key
comes from high behind, so the rock faces fall dark and only ledges and the gap-facing side catch light.

Seen from above, each rock's front runs in from beyond the picture's side, rounds a corner, and its
inner face runs back beside the phone, so perspective shows that face as a strip receding into the dark.

  python bake/fetch_scans.py                       (once: downloads the scans into scans/)
  blender -b --python-exit-code 1 --python bake/crevice.py -- <screen png> <out png> [preview|final|plate|matte]

`plate` is `final` without the film grain: the background for the screen film (bake/mock_video.py),
which grains every frame afresh. `matte` is the same picture with everything black but the display,
which glows white: where the rock stands in front of the screen it is black, so the film shows only
where the display does, with the same depth of field.

It builds on bake/cliffs.py (version 4) and imports its helpers: the noise, the scans, the backdrop, the
spot lamp, the grade, and the camera. Units are centimetres; the camera looks along +y.
"""

import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.dont_write_bytecode = True  # no __pycache__ folder beside these scripts
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import cliffs  # noqa: E402  (version 4; importing it only defines its helpers)
import lib  # noqa: E402
import parts  # noqa: E402

TAG = "crevice"
FORMATS = {"preview": ((1200, 900), 64), "final": ((2400, 1800), 512), "plate": ((2400, 1800), 512),
           "matte": ((2400, 1800), 128)}
SPACING = 0.1  # grid step along each rock's plan and up it, in cm
FSTOP = 4.5  # the right rock's foot and the far inner faces soften: depth

# The phone's pose: its left titanium edge leans 9.3 degrees from upright in the picture, against the
# reference's 9.0 (version 5's roll of 11 degrees made it 13).
LEAN = math.radians(-8.0)  # top away from the camera
ROLL = math.radians(-7.0)  # top to the left
YAW = math.radians(22.0)  # left edge towards the camera
GRAIN = 0.015  # film grain, as a fraction of white: about 4 grey levels

# Each rock's plan, seen from above at mid height: points (x, y) joined by a smooth curve. The path keeps
# the rock on its left, so the face's outward side, towards the camera and the gap, is on its right.
# The far end of each inner face makes the gap's outline in the picture. Measured from the reference
# cropped to 4:3, that outline runs from 0.507 to 0.738 of the width at the top and from 0.42 to 0.645
# at the bottom. `lean` moves the plan with height to follow it, and `low_lean` adds to that below
# mid height: version 5's gap at the bottom ran 0.35 to 0.70, too wide.
# The right rock's `block`: a knob of rock between z = top and z = bottom (the phone's lower right
# corner is at about -7, the Continue button's bottom edge at -6.45), stepping dx out into the gap
# and dy towards the camera over `blend` cm at the top and `fade` cm at the bottom, so it stands in
# front of the phone's corner and against it, covering about 6 % of the phone's width, and leaves the
# gap below the phone its measured width.
# `soften` averages the scan's relief over that many grid rows up the rock (its sheer steps fell
# between rows as combed slabs); `form` is the broad swell, smaller than version 5's 2.5 cm, which
# read as wax.
ROCKS = {
    "rock-left": {
        "plan": [(-40.0, 10.0), (-24.0, 7.0), (-12.0, 4.2), (-6.0, 3.0), (-3.6, 3.6), (-2.9, 6.5),
                 (-2.4, 14.0), (-2.1, 22.0), (-1.9, 32.0), (-3.5, 38.0), (-10.0, 42.0)],
        "lean": 0.139, "low_lean": -0.25, "block": None,
        "scan": "marble_cliff_03", "tile": 50.0, "depth": 9.0, "offset": (0.6, 0.6),
        "angle": -12.0, "value": 0.25, "salt": 30, "soften": 1, "form": 2.0,
    },
    "rock-right": {
        "plan": [(18.0, 42.0), (11.0, 36.0), (7.84, 28.0), (8.0, 16.0), (8.3, 4.0), (8.8, -2.0),
                 (10.3, -4.2), (14.0, -7.0), (25.0, -13.0), (40.0, -20.0)],
        "lean": 0.154, "low_lean": 0.167,
        "block": {"top": -6.55, "blend": 0.5, "bottom": -8.5, "fade": 1.0, "dx": -1.8, "dy": -1.5},
        "scan": "marble_cliff_03", "tile": 40.0, "depth": 8.0, "offset": (0.35, 0.1),
        "angle": 10.0, "value": 0.34, "salt": 40, "soften": 1, "form": 1.5,
    },
}
HEIGHT = (-22.0, 22.0)  # the rocks' z range: past the picture's top and bottom even 45 cm back


def smoothstep(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def soften_rows(field, rows):
    """`field` averaged over `rows` neighbouring rows (an odd count), edges held: a step falling
    between two rows becomes a ramp `rows` rows long."""
    if rows <= 1:
        return field
    pad = rows // 2
    total = np.cumsum(np.pad(field, ((pad, pad), (0, 0)), mode="edge"), axis=0)
    total = np.vstack([np.zeros((1, field.shape[1])), total])
    return (total[rows:] - total[:-rows]) / rows


def plan_curve(points, spacing):
    """A Catmull-Rom curve through `points`, resampled every `spacing` cm of its length: the distance
    along it, the points, and each point's outward normal (the path's right side)."""
    p = np.array(points, dtype=float)
    p = np.vstack([2.0 * p[0] - p[1], p, 2.0 * p[-1] - p[-2]])  # mirrored ends, so the curve reaches them
    t = np.linspace(0.0, 1.0, 400, endpoint=False)[:, None]
    dense = []
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
        dense.append(0.5 * (2.0 * p1 + (p2 - p0) * t + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t ** 2
                            + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t ** 3))
    dense.append(p[-2][None])
    dense = np.vstack(dense)
    arc = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(dense, axis=0), axis=1))])
    along = np.arange(0.0, arc[-1], spacing)
    xy = np.stack([np.interp(along, arc, dense[:, 0]), np.interp(along, arc, dense[:, 1])], axis=1)
    tangent = np.gradient(xy, axis=0)
    tangent /= np.linalg.norm(tangent, axis=1, keepdims=True)
    return along, xy, np.stack([tangent[:, 1], -tangent[:, 0]], axis=1)


def stone(name, scan, value):
    """The scan's stone, grey and gritty:
      colour: the scan's grey with its contrast raised, darkened to `value`, blotched ±15 % over a few
              centimetres, flecked with pale mineral grains, its crevices darkened by the scan's AO
              raised to a power, its convex ridges lifted by the mesh's pointiness;
      shine:  rough (0.85 to 1 from the scan) and less so on ridges, which catch the light in points;
      detail: the scan's normal map, with a fine grain and tiny cells bumped over it.
    Sheer step faces, where the UV-mapped scan would smear, take a dark grain instead."""
    material, nodes, links, shader = lib.new_material(name)
    geometry = nodes.new("ShaderNodeNewGeometry")

    def image(kind, colour):
        node = nodes.new("ShaderNodeTexImage")
        node.image = bpy.data.images.load(cliffs.scan_path(scan, kind), check_existing=True)
        node.image.colorspace_settings.name = "sRGB" if colour else "Non-Color"
        node.interpolation = "Cubic"
        return node

    def multiply(a, b):
        result = lib.mix_colour(nodes, links, 1.0, a, b)
        result.node.blend_type = "MULTIPLY"
        return result

    def ranged(source, low, high, to_low, to_high):
        node = nodes.new("ShaderNodeMapRange")
        lib.set_inputs(node, {"From Min": low, "From Max": high, "To Min": to_low, "To Max": to_high})
        links.new(source, node.inputs["Value"])
        return node.outputs["Result"]

    def noise(scale, detail):
        node = nodes.new("ShaderNodeTexNoise")
        lib.set_inputs(node, {"Scale": scale, "Detail": detail, "Roughness": 0.55})
        links.new(geometry.outputs["Position"], node.inputs["Vector"])
        return node.outputs["Fac"]

    grey = nodes.new("ShaderNodeHueSaturation")
    lib.set_inputs(grey, {"Saturation": 0.0, "Value": 1.0})
    links.new(image("diff", True).outputs["Color"], grey.inputs["Color"])
    # Contrast on the scan's own grey, whose middle sits near the node's 0.5 pivot; darkening comes
    # after. (Darkened first, the left rock's tones fell below the pivot and were crushed to black.)
    contrast = nodes.new("ShaderNodeBrightContrast")
    lib.set_inputs(contrast, {"Bright": 0.0, "Contrast": 0.35})
    links.new(grey.outputs["Color"], contrast.inputs["Color"])
    tone = multiply(contrast.outputs["Color"], (value, value, value, 1.0))
    tone = multiply(tone, ranged(noise(0.8, 4.0), 0.3, 0.7, 0.85, 1.15))  # blotches over a few cm
    cells = nodes.new("ShaderNodeTexVoronoi")
    lib.set_inputs(cells, {"Scale": 20.0})  # cells half a millimetre across
    links.new(geometry.outputs["Position"], cells.inputs["Vector"])
    tone = multiply(tone, ranged(cells.outputs["Distance"], 0.0, 0.12, 1.4, 1.0))  # pale flecks at their hearts
    deep = nodes.new("ShaderNodeMath")
    deep.operation = "POWER"
    links.new(image("ao", False).outputs["Color"], deep.inputs[0])
    deep.inputs[1].default_value = 1.8
    tone = multiply(tone, deep.outputs["Value"])
    ridge = ranged(geometry.outputs["Pointiness"], 0.5, 0.56, 0.0, 1.0)  # 0 flat or hollow, 1 on a ridge
    tone = multiply(tone, ranged(ridge, 0.0, 1.0, 1.0, 1.4))
    # Sheer step faces (the "steep" attribute rock_mass stores): there the UV-mapped scan smears, so
    # they take a dark grain read from world position instead, and the normal map fades out, as
    # crevice walls sit in shadow. `sheer` runs 0 on faces up to 45 degrees to 1 from about 76.
    steep = nodes.new("ShaderNodeAttribute")
    steep.attribute_type = "GEOMETRY"
    steep.attribute_name = "steep"
    sheer = nodes.new("ShaderNodeMapRange")
    sheer.interpolation_type = "SMOOTHSTEP"
    lib.set_inputs(sheer, {"From Min": 1.0, "From Max": 4.0, "To Min": 0.0, "To Max": 1.0})
    links.new(steep.outputs["Fac"], sheer.inputs["Value"])
    wall_tone = lib.mix_colour(nodes, links, noise(3.0, 8.0), (0.012, 0.012, 0.012, 1.0), (0.05, 0.05, 0.05, 1.0))
    links.new(lib.mix_colour(nodes, links, sheer.outputs["Result"], tone, wall_tone), shader.inputs["Base Color"])
    # Roughness from the scan, 0.85 to 1, eased 0.15 lower on ridges.
    rough = nodes.new("ShaderNodeMath")
    rough.operation = "MULTIPLY_ADD"
    links.new(ridge, rough.inputs[0])
    rough.inputs[1].default_value = -0.15
    links.new(ranged(image("rough", False).outputs["Color"], 0.0, 1.0, 0.85, 1.0), rough.inputs[2])
    links.new(rough.outputs["Value"], shader.inputs["Roughness"])
    normal_map = nodes.new("ShaderNodeNormalMap")
    fade = nodes.new("ShaderNodeMath")  # strength 1.5, fading to 0 on sheer faces
    fade.operation = "MULTIPLY_ADD"
    links.new(sheer.outputs["Result"], fade.inputs[0])
    fade.inputs[1].default_value = -1.5
    fade.inputs[2].default_value = 1.5
    links.new(fade.outputs["Value"], normal_map.inputs["Strength"])
    links.new(image("nor_gl", False).outputs["Color"], normal_map.inputs["Color"])
    fine = nodes.new("ShaderNodeTexVoronoi")
    lib.set_inputs(fine, {"Scale": 80.0})  # an eighth of a millimetre
    links.new(geometry.outputs["Position"], fine.inputs["Vector"])
    micro = lib.mix_colour(nodes, links, 0.5, noise(40.0, 2.0), fine.outputs["Distance"])
    bump = nodes.new("ShaderNodeBump")
    lib.set_inputs(bump, {"Strength": 0.35, "Distance": 0.01})
    links.new(micro, bump.inputs["Height"])
    links.new(normal_map.outputs["Normal"], bump.inputs["Normal"])
    links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    lib.set_inputs(shader, {"Specular IOR Level": 0.12})  # dry stone: sharper gloss read as wet coal
    return material


def rock_mass(name, spec):
    """One rock: its plan swept up through HEIGHT, moving with height (`lean`, `low_lean`, breaks, and
    the `block` at its foot), then pushed out along the plan's normal by a broad form and by the scan's
    height. UVs run along the plan's length and up the surface's own length, so the scan wraps round
    the corner and over the block's top without a seam or a smear."""
    along, xy, normal = plan_curve(spec["plan"], SPACING)
    zs = np.arange(HEIGHT[0], HEIGHT[1] + SPACING / 2, SPACING)
    salt = spec["salt"]
    fine = 0.1 * cliffs.fbm(np.full_like(zs, 0.5), zs / 0.6, salt + 300, 2)
    shift_x = (spec["lean"] * zs + spec["low_lean"] * np.minimum(zs, 0.0) + fine
               + cliffs.jagged(zs, salt + 301, 3.0, 0.7) + cliffs.jagged(zs, salt + 302, 1.1, 0.3))
    shift_y = np.zeros_like(zs)
    block = spec["block"]
    if block is not None:
        below = smoothstep((block["top"] - zs) / block["blend"])  # 0 above the block's top, 1 under it
        below = below * (1.0 - smoothstep((block["bottom"] - zs) / block["fade"]))  # and gone below it
        shift_x = shift_x + block["dx"] * below
        shift_y = shift_y + block["dy"] * below
    base_x = xy[None, :, 0] + shift_x[:, None]
    base_y = xy[None, :, 1] + shift_y[:, None]
    s = np.broadcast_to(along[None, :], base_x.shape)
    z = np.broadcast_to(zs[:, None], base_x.shape)
    # Up the rock, the distance along the surface itself: over the block's top the rows spread out.
    steps = np.sqrt(np.diff(base_x, axis=0) ** 2 + np.diff(base_y, axis=0) ** 2 + SPACING ** 2)
    rise = zs[0] + np.vstack([np.zeros((1, len(along))), np.cumsum(steps, axis=0)])
    turn = math.radians(spec["angle"])
    u = (s * math.cos(turn) + rise * math.sin(turn)) / spec["tile"] + spec["offset"][0]
    v = (rise * math.cos(turn) - s * math.sin(turn)) / spec["tile"] + spec["offset"][1]
    height = cliffs.sample(cliffs.scan_height(spec["scan"]), u, v)
    relief = soften_rows(spec["depth"] * (height - np.median(height)), spec["soften"])
    push = relief + spec["form"] * cliffs.fbm(s / 14.0, rise / 14.0, salt, 3)
    # How steep the relief is at each point (cm out per cm along the surface). The scan's fracture steps
    # are sheer: on a step the UVs barely move while the surface runs centimetres, so the scan's colour
    # and normal map smear across it. `stone` hands those faces a dark grain that needs no UVs instead.
    steep = np.hypot(np.gradient(push, SPACING, axis=1), np.gradient(push, axis=0) / np.gradient(rise, axis=0))
    x = base_x + normal[None, :, 0] * push
    y = base_y + normal[None, :, 1] * push
    points = np.stack([x, y, z], axis=-1).reshape(-1, 3)
    index = np.arange(x.size).reshape(x.shape)
    # Corners in this order face the plan's outward side.
    quads = np.stack([index[:-1, :-1], index[:-1, 1:], index[1:, 1:], index[1:, :-1]], axis=-1).reshape(-1, 4)
    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(len(points))
    mesh.vertices.foreach_set("co", points.astype(np.float32).ravel())
    mesh.loops.add(quads.size)
    mesh.loops.foreach_set("vertex_index", quads.astype(np.int32).ravel())
    mesh.polygons.add(len(quads))
    mesh.polygons.foreach_set("loop_start", np.arange(0, quads.size, 4, dtype=np.int32))
    mesh.update(calc_edges=True)
    if mesh.validate():
        raise RuntimeError(f"{name}: the grid mesh was malformed and Blender had to repair it")
    uvs = np.stack([u, v], axis=-1).reshape(-1, 2)[quads.ravel()]
    mesh.uv_layers.new(name="UVMap").data.foreach_set("uv", uvs.astype(np.float32).ravel())
    mesh.attributes.new("steep", "FLOAT", "POINT").data.foreach_set("value", steep.astype(np.float32).ravel())
    mesh.shade_smooth()
    obj = lib.link_mesh(name, mesh)
    obj.data.materials.append(stone(name, spec["scan"], spec["value"]))
    return obj


def clean_screen():
    """The screen shows the app and nothing else: no reflection in its glass (the rocks showed in it),
    no light thrown on the rocks, no sheen of it in the stone."""
    shader = bpy.data.materials["display"].node_tree.nodes["Principled BSDF"]
    lib.set_inputs(shader, {"Specular IOR Level": 0.0, "Coat Weight": 0.0, "Emission Strength": cliffs.SCREEN_GLOW})
    display = bpy.data.objects["phone-display"]
    display.visible_diffuse = False
    display.visible_glossy = False


def lights(phone, rocks):
    # The key: high on the left and behind the rocks' fronts, so faces towards the camera fall dark and
    # light lands on ledge tops, ridges and the right rock's gap-facing side, as in the reference.
    # Linked to the rocks and the phone so it leaves the backdrop dark.
    key = lib.area_light("key", (-25.0, 0.0, 60.0), (3.0, 6.0, 0.0), (40.0, 15.0), 115000.0, "#FFFFFF", disk=False)
    lib.light_only(key, [*rocks, phone])
    # A large weak fill from the front, on the rocks alone and seen in no reflection: the reference's
    # shadows hold detail (its darkest quarter of rock sits at 17 of 255; without this, ours sat at 2).
    fill = lib.area_light("rock-fill", (0.0, -60.0, 40.0), (0.0, 10.0, 0.0), (100.0, 100.0), 45000.0, "#FFFFFF", disk=False)
    fill.visible_glossy = False
    lib.light_only(fill, rocks)
    # The back light: a disc aimed at the backdrop, for the dark glow seen down the crevice.
    back = lib.area_light("back", (2.0, 40.0, 6.0), (3.0, 60.0, 4.0), (30.0, 30.0), 900.0, "#FFFFFF")
    back.data.spread = math.radians(60.0)
    # From behind and left, down the crevice onto the right rock's inner face: its ridges catch it.
    cliffs.spot("gap-rim", (-35.0, 30.0, 35.0), (8.0, 12.0, 2.0), 160000.0, 25.0, 0.6)
    # The phone's edge light: a long upright strip at camera left, for the thin line down its left edge.
    strip = lib.area_light("phone-strip", (-30.0, -25.0, 15.0), cliffs.PHONE_AT, (8.0, 60.0), 60000.0, "#FFFFFF", disk=False)
    strip.visible_camera = False
    lib.light_only(strip, [phone])


def matte_only():
    """Everything black but the display's face, which glows pure white; no grade, no glare."""
    black = lib.plain("matte-black", "#000000", 1.0, **{"Specular IOR Level": 0.0})
    white, nodes, links, shader = lib.new_material("matte-white")
    lib.set_inputs(shader, {"Base Color": lib.colour("#000000"), "Emission Color": lib.colour("#FFFFFF"),
                            "Emission Strength": 1.0, "Specular IOR Level": 0.0})
    for obj in bpy.data.objects:
        if obj.type != "MESH":
            continue
        for index, slot in enumerate(obj.material_slots):
            slot.material = white if obj.name == "phone-display" and index == 0 else black


def add_grain(path, amount, seed):
    """Monochrome film grain on the saved picture: the same normal noise on all three channels."""
    image = bpy.data.images.load(path)
    width, height = image.size
    pixels = np.empty(width * height * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(height, width, 4)
    grain = np.random.default_rng(seed).normal(0.0, amount, size=(height, width, 1)).astype(np.float32)
    pixels[:, :, :3] = np.clip(pixels[:, :, :3] + grain, 0.0, 1.0)
    image.pixels.foreach_set(pixels.ravel())
    image.save()


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    # Absolute, because Blender reads a relative image path against the .blend file, not the shell.
    screen_png, out_png = os.path.abspath(argv[0]), os.path.abspath(argv[1])
    quality = argv[2] if len(argv) > 2 else "preview"
    scene = lib.reset_scene(TAG)
    lib.set_world(scene, "#000000", 0.0)
    phone = parts.phone(screen_png, yaw=YAW, lean=LEAN, roll=ROLL, frame=parts.BLACK_TITANIUM, centred=True)
    phone.location = cliffs.PHONE_AT
    clean_screen()
    rocks = [rock_mass(name, spec) for name, spec in ROCKS.items()]
    cliffs.backdrop()
    lights(phone, rocks)
    focus = (Vector(cliffs.PHONE_AT) - cliffs.CAMERA).length
    lib.camera(scene, tuple(cliffs.CAMERA), tuple(cliffs.TARGET), lens=cliffs.LENS, focus=focus, fstop=FSTOP)
    size, samples = FORMATS[quality]
    if quality == "matte":
        matte_only()
        lib.render(scene, out_png, size, samples, tag=TAG)
        return
    cliffs.grade(scene, size[0], keep=0.6, centre=0.58)  # corners keep 60 %, the bottom darkens more
    lib.render(scene, out_png, size, samples, tag=TAG)
    if quality != "plate":
        add_grain(out_png, GRAIN, seed=6)


if __name__ == "__main__":
    main()
