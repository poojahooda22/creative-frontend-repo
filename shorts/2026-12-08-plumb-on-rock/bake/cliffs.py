"""Version 4: the phone wedged in a narrow gap between two cliff faces made from scanned rock
(Poly Haven, CC0) shrunk to tabletop size. It follows the ls.graphics reference and the lighting plan
shared in chat: a long lens from further back, a key high above the gap, a back light on a grey
backdrop for the glow in the gap, a strip light for the phone's left edge, grey stone so only the
screen has colour. Where the plan and the measurements disagreed, the measurements won: the key is
above the gap, not behind the right wall, and the view is Standard, not AgX (see `lights`, `grade`).

  python bake/fetch_scans.py                      (once: downloads the scans into scans/)
  blender -b --python-exit-code 1 --python bake/cliffs.py -- <screen png> <out png> [preview|final]

Units are centimetres. The camera looks along +y at the phone, from a little below it. Positions in
the picture are measured from the reference, cropped to 4:3 like this render.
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

import lib  # noqa: E402  (the path line above has to run first)
import parts  # noqa: E402

TAG = "cliffs"
SCANS = os.path.join(os.path.dirname(HERE), "scans")

# The phone: its middle at 0.528 of the picture's width and 0.53 of its height, 0.67 of the height
# tall, its top leaning left, its left titanium edge turned towards the camera.
LEAN = math.radians(-8.0)  # top away from the camera
ROLL = math.radians(-11.0)  # top to the left
YAW = math.radians(22.0)  # left edge towards the camera
PHONE_AT = (0.83, 0.0, -0.65)
SCREEN_GLOW = 1.0  # the display's emission strength: with the Standard view, the screen shows as designed

# A 90 mm lens from 76 cm, a little below the phone, so the walls feel tall and barely converge.
CAMERA = Vector((0.0, -76.0, -3.0))
TARGET = Vector((0.0, 0.0, 0.0))
LENS = 90.0
FSTOP = 8.0

FORMATS = {"preview": ((1200, 900), 64), "final": ((2400, 1800), 512)}

SPACING = 0.08  # grid step of the rock faces, in cm
BEND = 0.6  # how far back a wall's face has bent by the time it reaches its free edge, in cm

# Each wall: the scan on it, the scan's tile in cm (a 5.7 m cliff shrunk to tabletop size, so its
# fractures look huge beside the phone), how deep the scan's height reaches in cm, where the scan's
# corner sits (u0, v0), how far the scan is turned in degrees (90: its strata run upright), how light
# its stone is, the grid's x and z ranges, the face's depth, and which way its free edge faces.
# Both walls use marble_cliff_03: marble_cliff_01's height map is smooth at large scale and swelled
# into clay-like bulges; the right wall takes another part of 03, turned, for upright fractures.
WALLS = {
    "rock-left": {"scan": "marble_cliff_03", "tile": 50.0, "depth": 12.0, "offset": (0.6, 0.6),
                  "angle": -12.0, "value": 0.23,
                  "x": (-22.0, 2.5), "z": (-15.0, 15.0), "face_y": 4.5, "side": 1, "salt": 30},
    "rock-right": {"scan": "marble_cliff_03", "tile": 40.0, "depth": 8.0, "offset": (0.15, 0.2),
                   "angle": 90.0, "value": 0.62,
                   "x": (3.5, 22.0), "z": (-15.0, 15.0), "face_y": -3.0, "side": -1, "salt": 40},
}


# ---------------------------------------------------------------- noise (copied forward from walls.py)


def hashed(ix, iz, salt):
    """A random number in [0, 1) for each integer lattice point (ix, iz), the same on every run."""
    h = ix.astype(np.int64) * 73856093 ^ iz.astype(np.int64) * 19349663 ^ salt * 83492791
    h = (h ^ (h >> 13)) * 1274126177  # wraps around in int64, which is what a hash wants
    h = h ^ (h >> 16)
    return (h & 0xFFFFFF) / float(0x1000000)


def value_noise(x, z, salt):
    """Smooth noise in [0, 1], one random value per lattice point, eased between them."""
    fx, fz = np.floor(x), np.floor(z)
    ix, iz = fx.astype(np.int64), fz.astype(np.int64)
    ux, uz = x - fx, z - fz
    ux, uz = ux * ux * (3.0 - 2.0 * ux), uz * uz * (3.0 - 2.0 * uz)
    a, b = hashed(ix, iz, salt), hashed(ix + 1, iz, salt)
    c, d = hashed(ix, iz + 1, salt), hashed(ix + 1, iz + 1, salt)
    low, high = a + (b - a) * ux, c + (d - c) * ux
    return low + (high - low) * uz


def fbm(x, z, salt, octaves=4):
    """Layered noise, about -1 to 1: each layer twice as fine and half as strong as the last."""
    total, weight, amplitude = 0.0, 0.0, 1.0
    for octave in range(octaves):
        total = total + amplitude * (2.0 * value_noise(x, z, salt + octave) - 1.0)
        weight += amplitude
        x, z = x * 2.03 + 0.37 * z, z * 2.03 - 0.37 * x  # each layer turned a little: no grid lines line up
        amplitude *= 0.5
    return total / weight


def jagged(z, salt, step, amount):
    """A broken line along z for a wall's edge: a random offset of up to `amount` cm every `step` cm,
    joined by straight runs, so the edge has corners like a fracture rather than waves."""
    phase = z / step
    knot = np.floor(phase)
    along = phase - knot
    zero = np.zeros_like(knot)
    here, above = hashed(knot, zero, salt), hashed(knot + 1.0, zero, salt)
    return amount * (2.0 * (here + (above - here) * along) - 1.0)


# ---------------------------------------------------------------- the scans


def scan_path(scan, kind):
    path = os.path.join(SCANS, scan, f"{scan}_{kind}_4k.{'exr' if kind in ('nor_gl', 'disp') else 'jpg'}")
    if not os.path.exists(path):
        raise FileNotFoundError(f"{path} is missing: run `python bake/fetch_scans.py` first")
    return path


def scan_height(scan, size=2048):
    """The scan's height map as a numpy array, rows from the bottom up as UVs run, at `size` square:
    2048 gives four samples to every grid step on a 40 cm tile, which is plenty for the geometry;
    the normal map carries the finer detail."""
    image = bpy.data.images.load(scan_path(scan, "disp"))
    image.colorspace_settings.name = "Non-Color"
    image.scale(size, size)
    pixels = np.empty(size * size * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    return pixels.reshape(size, size, 4)[:, :, 0]


def sample(height, u, v):
    """`height` read at UVs (u, v) with bilinear filtering, repeating past the tile's edges."""
    rows, cols = height.shape
    x, y = np.mod(u, 1.0) * cols - 0.5, np.mod(v, 1.0) * rows - 0.5
    x0, y0 = np.floor(x), np.floor(y)
    fx, fy = x - x0, y - y0
    x0, y0 = x0.astype(np.int64) % cols, y0.astype(np.int64) % rows
    x1, y1 = (x0 + 1) % cols, (y0 + 1) % rows
    top = height[y0, x0] * (1.0 - fx) + height[y0, x1] * fx
    bottom = height[y1, x0] * (1.0 - fx) + height[y1, x1] * fx
    return top * (1.0 - fy) + bottom * fy


def rock(name, scan, value):
    """The scan's colour, made grey and dark (the grade is monochrome), darkened in its crevices by
    the scan's AO, with its roughness and its normal map for the detail finer than the grid."""
    material, nodes, links, shader = lib.new_material(name)

    def image(kind, colour):
        node = nodes.new("ShaderNodeTexImage")
        node.image = bpy.data.images.load(scan_path(scan, kind), check_existing=True)
        node.image.colorspace_settings.name = "sRGB" if colour else "Non-Color"
        node.interpolation = "Cubic"
        return node

    colour = image("diff", True)
    grey = nodes.new("ShaderNodeHueSaturation")
    lib.set_inputs(grey, {"Saturation": 0.0, "Value": value})
    links.new(colour.outputs["Color"], grey.inputs["Color"])
    occlusion = image("ao", False)
    shaded = lib.mix_colour(nodes, links, 1.0, grey.outputs["Color"], occlusion.outputs["Color"])
    # mix_colour blends; for crevices darkened by the AO the blend is a multiply.
    shaded.node.blend_type = "MULTIPLY"
    links.new(shaded, shader.inputs["Base Color"])
    roughness = image("rough", False)
    rough_range = nodes.new("ShaderNodeMapRange")
    lib.set_inputs(rough_range, {"From Min": 0.0, "From Max": 1.0, "To Min": 0.75, "To Max": 0.95})
    links.new(roughness.outputs["Color"], rough_range.inputs["Value"])
    links.new(rough_range.outputs["Result"], shader.inputs["Roughness"])
    normal = image("nor_gl", False)
    normal_map = nodes.new("ShaderNodeNormalMap")
    normal_map.inputs["Strength"].default_value = 1.2
    links.new(normal.outputs["Color"], normal_map.inputs["Color"])
    links.new(normal_map.outputs["Normal"], shader.inputs["Normal"])
    lib.set_inputs(shader, {"Specular IOR Level": 0.35})
    return material


# ---------------------------------------------------------------- the walls


def wall(name, spec, edge):
    """A cliff face seen from the front: a grid over the spec's x and z ranges at y = face_y, pushed
    towards the camera by a gentle form and by the scan's height. `edge(z)` is the x of the free edge;
    over the last BEND cm before it the face bends back, so the wall shows a narrow side, and the
    columns past 0.3 cm beyond it are squeezed onto that line. UVs map the scan's tile to `tile` cm."""
    xs = np.arange(spec["x"][0], spec["x"][1] + SPACING / 2, SPACING)
    zs = np.arange(spec["z"][0], spec["z"][1] + SPACING / 2, SPACING)
    x, z = np.meshgrid(xs, zs)  # rows run along z, columns along x
    side = spec["side"]
    edge_x = edge(z)
    inside = np.maximum((edge_x - x) * side, -0.3)  # cm from the free edge, positive on the wall
    x = edge_x - inside * side
    bend = np.where(inside >= BEND, 0.0, np.where(inside >= 0.0, BEND * (1.0 - inside / BEND) ** 2,
                                                  BEND - 2.0 * inside + 6.0 * inside * inside))
    turn = math.radians(spec["angle"])  # the scan turned on the wall: its strata tilt, or stand upright at 90
    u = (x * math.cos(turn) + z * math.sin(turn)) / spec["tile"] + spec["offset"][0]
    v = (z * math.cos(turn) - x * math.sin(turn)) / spec["tile"] + spec["offset"][1]
    height = sample(scan_height(spec["scan"]), u, v)
    relief = spec["depth"] * (height - np.median(height))  # the scan's high parts come towards the camera
    form = 2.0 * fbm(x / 14.0, z / 14.0, spec["salt"], 3)
    y = spec["face_y"] - form - relief + bend
    points = np.stack([x, y, z], axis=-1).reshape(-1, 3)
    index = np.arange(x.size).reshape(x.shape)
    # Corners in this order face -y, towards the camera.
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
    mesh.shade_smooth()
    obj = lib.link_mesh(name, mesh)
    obj.data.materials.append(rock(name, spec["scan"], spec["value"]))
    return obj


def left_edge(z):
    """The left wall's free edge: x = 0.2 at the top of the picture and -2.6 at the bottom, as the
    reference's gap runs at this depth, broken at two scales."""
    fine = 0.12 * fbm(np.full_like(z, 0.5), z / 0.6, 300, 2)
    return -1.2 + 0.13 * z + jagged(z, 301, 3.0, 1.0) + jagged(z, 302, 1.1, 0.4) + fine


def right_edge(z):
    """The right wall's free edge: x = 7.7 at the top of the picture and 5.1 at the bottom, broken
    at two scales. The wall stands nearer the camera than the phone, and a bite at the height of the
    phone's lower right corner (z = -7: the corner reaches x = 5.5 there, the edge was at 5.65) brings
    the edge 0.8 cm in, so the rock crosses in front of that corner, as in the reference; it fades out
    within 1 cm, so the Continue button, 1.4 cm higher, stays clear."""
    fine = 0.12 * fbm(np.full_like(z, 0.5), z / 0.6, 400, 2)
    bite = 0.8 * np.exp(-(((z + 7.0) / 0.6) ** 2))
    return 6.4 + 0.12 * z + jagged(z, 401, 3.5, 1.1) + jagged(z, 402, 1.2, 0.4) + fine - bite


# ---------------------------------------------------------------- backdrop, lights, grade


def backdrop():
    """A matt dark grey wall well behind the rocks. The back light makes the glow in the gap on it."""
    lib.plane("backdrop", (150.0, 150.0), (0.0, 60.0, 5.0), (math.radians(90.0), 0.0, 0.0),
              lib.plain("backdrop", "#3A3A3A", 1.0))


def spot(name, location, target, energy, size_degrees, blend):
    data = bpy.data.lights.new(name, "SPOT")
    data.energy = energy
    data.spot_size = math.radians(size_degrees)
    data.spot_blend = blend
    light = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(light)
    light.location = location
    lib.aim(light, target)
    return light


def lights(phone, walls):
    # The key: high above the gap, a little in front and right, raking down the walls. Tops, ledges and
    # ridges catch it, faces towards the camera only graze it, so the strata and fractures read. (A key
    # behind the walls, as the plan suggested, reaches only their backs: they face the camera.)
    key = lib.area_light("key", (20.0, -15.0, 60.0), (3.0, 4.0, 0.0), (40.0, 15.0), 115000.0, "#FFFFFF", disk=False)
    # Linked to the walls and the phone: on the backdrop it washed the gap light grey (90 where the
    # reference's gap is 15). The backdrop takes the back light alone.
    lib.light_only(key, [*walls, phone])
    # The back light: a disc aimed at the backdrop, so the gap shows a soft grey glow, brightest at
    # the top middle.
    back = lib.area_light("back", (0.0, 40.0, 6.0), (0.0, 60.0, 4.0), (30.0, 30.0), 900.0, "#FFFFFF")
    back.data.spread = math.radians(60.0)
    # A spot from behind and left, into the gap: it lights the right wall's side facing the gap.
    spot("gap-rim", (-35.0, 30.0, 35.0), (5.0, 1.0, 2.0), 120000.0, 25.0, 0.6)
    # The phone's edge light: a long upright strip at camera left, unseen by the camera and lighting
    # the phone alone, for one thin line down the left titanium edge.
    strip = lib.area_light("phone-strip", (-30.0, -25.0, 15.0), PHONE_AT, (8.0, 60.0), 60000.0, "#FFFFFF", disk=False)
    strip.visible_camera = False
    lib.light_only(strip, [phone])


def grade(scene, width, keep=0.65, centre=0.56):
    """The Standard view, so the screen shows exactly as designed: AgX (the plan's choice) turned the
    volt olive, 156 168 74 where the design is 213 247 73. The lights give the rocks their contrast;
    the compositor adds a faint glow on the screen's brightest parts and a vignette, darker below."""
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    tree = bpy.data.node_groups.new("grade", "CompositorNodeTree")
    tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    nodes, links = tree.nodes, tree.links
    layers = nodes.new("CompositorNodeRLayers")
    glare = nodes.new("CompositorNodeGlare")
    glare.inputs["Type"].default_value = "Fog Glow"
    lib.set_inputs(glare, {"Threshold": 1.2, "Strength": 0.15, "Size": 0.5})
    links.new(layers.outputs["Image"], glare.inputs["Image"])
    ellipse = nodes.new("CompositorNodeEllipseMask")
    ellipse.inputs["Position"].default_value = (0.5, centre)  # a little high: the bottom darkens more
    ellipse.inputs["Size"].default_value = (0.95, 0.95)
    blur = nodes.new("CompositorNodeBlur")
    blur.inputs["Size"].default_value = (width / 12.0, width / 12.0)
    links.new(ellipse.outputs["Mask"], blur.inputs["Image"])
    lift = nodes.new("ShaderNodeMath")
    lift.operation = "MULTIPLY_ADD"  # mask * (1 - keep) + keep: the corners keep `keep` of their light
    lift.inputs[1].default_value = 1.0 - keep
    lift.inputs[2].default_value = keep
    links.new(blur.outputs["Image"], lift.inputs[0])
    vignette = lib.mix_colour(nodes, links, 1.0, glare.outputs["Image"], lift.outputs["Value"])
    vignette.node.blend_type = "MULTIPLY"
    output = nodes.new("NodeGroupOutput")
    links.new(vignette, output.inputs["Image"])
    scene.compositing_node_group = tree
    scene.render.use_compositing = True


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    # Absolute, because Blender reads a relative image path against the .blend file, not the shell.
    screen_png, out_png = os.path.abspath(argv[0]), os.path.abspath(argv[1])
    quality = argv[2] if len(argv) > 2 else "preview"
    scene = lib.reset_scene(TAG)
    lib.set_world(scene, "#000000", 0.0)
    phone = parts.phone(screen_png, yaw=YAW, lean=LEAN, roll=ROLL, frame=parts.BLACK_TITANIUM, centred=True)
    phone.location = PHONE_AT
    bpy.data.materials["display"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = SCREEN_GLOW
    # The screen lights nothing and shows in nothing's gloss: its glow tinted the right rock volt (by
    # diffuse light, then as a faint sheen in the stone's gloss), and the rocks are monochrome.
    display = bpy.data.objects["phone-display"]
    display.visible_diffuse = False
    display.visible_glossy = False
    walls = [wall("rock-left", WALLS["rock-left"], left_edge), wall("rock-right", WALLS["rock-right"], right_edge)]
    backdrop()
    lights(phone, walls)
    focus = (Vector(PHONE_AT) - CAMERA).length
    lib.camera(scene, tuple(CAMERA), tuple(TARGET), lens=LENS, focus=focus, fstop=FSTOP)
    size, samples = FORMATS[quality]
    grade(scene, size[0])
    lib.render(scene, out_png, size, samples, tag=TAG)


if __name__ == "__main__":  # Blender runs this file as __main__; crevice.py imports its helpers
    main()
