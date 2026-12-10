"""The mockup: a black titanium phone floating in the gap between two walls of dark rock, with only
the bend slider on its glass. Monochrome, so the slider's volt is the only colour in the picture.

  blender -b --python bake/walls.py -- <screen png> <out png> [preview|final]

Units are centimetres. The phone's middle is just right of the origin, its glass facing the camera
(-y), tipped back, its top leaning left and turned a little so its left edge shows. The two walls
stand behind it, one to each side, with a narrow gap between them.

Each wall is a cliff face seen from the front: a fine grid whose relief (plates, fractures, ledges)
is computed in numpy and pushed towards the camera, bending back at the wall's free edge.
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

TAG = "walls"
LEAN = math.radians(-14.0)  # top away from the camera
ROLL = math.radians(-9.0)  # top to the left
YAW = math.radians(8.0)  # left edge a little towards the camera
PHONE_AT = (1.5, 0.0, -0.5)  # a little right of the middle and below it, as in the reference

CAMERA = Vector((0.0, -58.0, 4.0))
TARGET = Vector((0.6, 0.0, 0.0))
LENS = 60.0

FORMATS = {"preview": ((1200, 800), 64), "final": ((2400, 1600), 384)}

SPACING = 0.08  # grid step of the rock faces, in cm: 5 px at the final size
# Rock plates at five sizes, big blocks down to grit: (width, height, drop, slope, seam) in cm, and
# whether the size shows only in patches, so the face is calm in places and broken in others.
PLATE_SIZES = (
    (10.0, 15.0, 3.0, 0.30, 0.25, False),
    (3.2, 4.5, 1.2, 0.30, 0.20, True),
    (1.4, 1.9, 0.15, 0.10, 0.16, True),
    (0.6, 0.8, 0.06, 0.10, 0.16, False),
    (0.25, 0.3, 0.03, 0.15, 0.08, False),
)
BEND = 0.6  # how far back a wall's face has bent by the time it reaches its free edge, in cm


# ---------------------------------------------------------------- noise, in numpy over a whole grid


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


def worley(x, z, salt):
    """The two feature points nearest each point, on a grid with one jittered point per unit cell:
    distances f1 <= f2, and for each point its cell and position as {"cx", "cz", "px", "pz"}."""
    ix, iz = np.floor(x), np.floor(z)
    f1, f2 = np.full(x.shape, np.inf), np.full(x.shape, np.inf)
    near = {key: np.zeros(x.shape) for key in ("cx", "cz", "px", "pz")}
    far = {key: np.zeros(x.shape) for key in ("cx", "cz", "px", "pz")}
    for dx in (-1.0, 0.0, 1.0):
        for dz in (-1.0, 0.0, 1.0):
            cx, cz = ix + dx, iz + dz
            px, pz = cx + hashed(cx, cz, salt), cz + hashed(cx, cz, salt + 101)
            distance = np.hypot(x - px, z - pz)
            nearer = distance < f1
            between = ~nearer & (distance < f2)
            here = {"cx": cx, "cz": cz, "px": px, "pz": pz}
            for key in near:
                far[key] = np.where(nearer, near[key], np.where(between, here[key], far[key]))
                near[key] = np.where(nearer, here[key], near[key])
            f2 = np.where(nearer, f1, np.where(between, distance, f2))
            f1 = np.where(nearer, distance, f1)
    return f1, f2, near, far


def smoothstep(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


# ---------------------------------------------------------------- the rock's relief


def plates(x, z, salt, width, height, drop, slope, seam):
    """Rock plates: Voronoi cells `width` by `height` cm, each a flat plate sunk up to `drop` cm and
    tilted up to `slope`. Two plates meet in a steep ramp about `seam` cm wide, never a hard step.
    Neighbouring plates sink by similar amounts (a smooth noise read at each plate's seed), and about
    one plate in three has broken out of the face and sits deeper: most borders are small steps and
    only the broken-out blocks are outlined, not every tile."""
    f1, f2, near, far = worley(x / width, z / height, salt)

    def plate(cell):
        seed_x, seed_z = cell["px"] * width, cell["pz"] * height
        sunk = 0.6 * value_noise(seed_x / (3.0 * width), seed_z / (3.0 * height), salt + 4)
        broken_out = hashed(cell["cx"], cell["cz"], salt + 1) > 0.65
        sunk = sunk + 0.4 * broken_out * (0.5 + 0.5 * hashed(cell["cx"], cell["cz"], salt + 9))
        tilt_x = 2.0 * hashed(cell["cx"], cell["cz"], salt + 2) - 1.0
        tilt_z = 2.0 * hashed(cell["cx"], cell["cz"], salt + 3) - 1.0
        return -drop * sunk + slope * (tilt_x * (x - seed_x) + tilt_z * (z - seed_z))

    inside = smoothstep((f2 - f1) * min(width, height) / seam)  # 0 on a border, 1 well inside a cell
    beyond = plate(far)
    return beyond + (plate(near) - beyond) * (0.5 + 0.5 * inside)


def fractures(x, z, salt, width, height, depth, groove, share):
    """V-shaped grooves `groove` cm wide along the borders of Voronoi cells `width` by `height` cm,
    on about `share` of the borders. Tall cells make the fractures run mostly upright."""
    f1, f2, near, far = worley(x / width, z / height, salt)
    border = hashed(near["cx"] + far["cx"], near["cz"] + far["cz"], salt + 5)  # same from either side
    return -depth * np.clip(1.0 - (f2 - f1) * width / groove, 0.0, 1.0) * (border < share)


def ledges(x, z, salt, band, lip):
    """Wavy horizontal bands `band` cm tall, each receding up to `lip` cm towards its top and coming
    back out in its last eighth, so the band above overhangs it. Present only in places."""
    phase = z / band + 0.6 * fbm(x / 9.0, z / 9.0, salt, 3)
    index = np.floor(phase)
    along = phase - index
    rise = np.where(along < 0.88, along / 0.88, (1.0 - along) / 0.12)
    present = np.clip(2.0 * fbm(x / 14.0, z / 14.0, salt + 10, 2) - 0.1, 0.0, 1.0)
    size = lip * present * (0.6 + 0.4 * hashed(index, np.zeros_like(index), salt + 20))
    return -size * rise ** 1.5


def warp(x, z, salt, amount, size):
    """The grid pushed sideways by noise, so cells drawn on it get ragged outlines, not polygons."""
    return (x + amount * fbm(x / size, z / size, salt, 3),
            z + amount * fbm(x / size + 31.7, z / size + 12.9, salt + 7, 3))


def jagged(z, salt, step, amount):
    """A broken line along z for a wall's edge: a random offset of up to `amount` cm every `step` cm,
    joined by straight runs, so the edge has corners like a fracture rather than waves."""
    phase = z / step
    knot = np.floor(phase)
    along = phase - knot
    zero = np.zeros_like(knot)
    here, above = hashed(knot, zero, salt), hashed(knot + 1.0, zero, salt)
    return amount * (2.0 * (here + (above - here) * along) - 1.0)


def relief(x, z, salt):
    """How far the rock face stands out at each grid point, in cm, as two parts: the form (bulges and
    hollows 10 to 25 cm across, which move the face towards the camera) and the detail (plates,
    fractures, ledges and grit, which stand out from the face wherever it points)."""
    form = 4.0 * fbm(x / 14.0, z / 14.0, salt, 3)
    # Warped twice: broadly, so the plates are not polygons, then finely, so their borders are jagged
    # breaks rather than smooth curves.
    wx, wz = warp(x, z, salt + 5, 1.0, 6.0)
    wx, wz = warp(wx, wz, salt + 8, 0.35, 1.2)
    broken = np.clip(1.5 * fbm(x / 12.0, z / 12.0, salt + 6, 2) + 0.6, 0.0, 1.0)
    detail = np.zeros_like(x)
    for i, (width, height, drop, slope, seam, patchy) in enumerate(PLATE_SIZES):
        layer = plates(wx, wz, salt + 10 + 10 * i, width, height, drop, slope, seam)
        detail += layer * broken if patchy else layer
    detail += fractures(wx, wz, salt + 60, 6.0, 18.0, 1.2, 0.22, 0.2)
    detail += ledges(x, z, salt + 70, 2.4, 0.35)
    detail += 0.05 * fbm(x / 0.5, z / 0.5, salt + 80, 2)
    return form, detail


# ---------------------------------------------------------------- the walls


def wall(name, x_range, z_range, face_y, edge, side, salt, material):
    """A wall of rock seen from the front: a grid over `x_range` by `z_range` at y = `face_y`, its
    relief pushed towards the camera. `edge(z)` is the x of the wall's free edge; `side` +1 means that
    edge is the wall's right edge, -1 its left. Over the last BEND cm before the edge the face bends
    back, so the wall shows a narrow side. The grid's columns past 0.3 cm beyond the edge are squeezed
    onto that line, so the side ends on the edge's own line, not on a staircase of dropped quads.
    The edge's outline comes from `edge`; the relief moves the face towards the camera only."""
    xs = np.arange(x_range[0], x_range[1] + SPACING / 2, SPACING)
    zs = np.arange(z_range[0], z_range[1] + SPACING / 2, SPACING)
    x, z = np.meshgrid(xs, zs)  # rows run along z, columns along x
    edge_x = edge(z)
    inside = np.maximum((edge_x - x) * side, -0.3)  # cm from the free edge, positive on the wall
    x = edge_x - inside * side
    bend = np.where(inside >= BEND, 0.0, np.where(inside >= 0.0, BEND * (1.0 - inside / BEND) ** 2,
                                                  BEND - 2.0 * inside + 6.0 * inside * inside))
    form, detail = relief(x, z, salt)
    y = face_y - form - detail + bend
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
    mesh.shade_smooth()
    obj = lib.link_mesh(name, mesh)
    obj.data.materials.append(material)
    return obj


def left_edge(z):
    """The left wall's free edge, measured from the reference: x = 0.3 at the top of the picture,
    -1.9 at the bottom, broken at two scales."""
    fine = 0.12 * fbm(np.full_like(z, 0.5), z / 0.6, 300, 2)
    return -0.8 + 0.08 * z + jagged(z, 301, 3.0, 1.2) + jagged(z, 302, 1.1, 0.45) + fine


def right_edge(z):
    """The right pillar's free edge: before the breaks, x = 11 at the top of the picture, 7 halfway and
    8 at the bottom; the breaks bring the bottom in, and the gap measured in the render ends at 0.735
    of the width at the top and 0.629 at the bottom, against the reference's 0.738 and 0.636."""
    fine = 0.12 * fbm(np.full_like(z, 0.5), z / 0.6, 400, 2)
    return 6.9 + 0.13 * z + 0.016 * z * z + jagged(z, 401, 3.5, 1.3) + jagged(z, 402, 1.2, 0.5) + fine


def wall_stone():
    """Dark grey stone: a fine grain in the bump, weathered patches and mineral specks in the colour,
    hollows darker than ridges. The cracks are in the geometry (`fractures`), not painted on."""
    material, nodes, links, shader = lib.new_material("wall")
    coords = nodes.new("ShaderNodeNewGeometry")
    grain = nodes.new("ShaderNodeTexNoise")
    lib.set_inputs(grain, {"Scale": 9.0, "Detail": 12.0, "Roughness": 0.62})
    links.new(coords.outputs["Position"], grain.inputs["Vector"])
    broad = nodes.new("ShaderNodeTexNoise")
    lib.set_inputs(broad, {"Scale": 0.35, "Detail": 4.0, "Roughness": 0.5})
    links.new(coords.outputs["Position"], broad.inputs["Vector"])
    bump = nodes.new("ShaderNodeBump")
    lib.set_inputs(bump, {"Strength": 0.9, "Distance": 0.05})
    links.new(grain.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    tone = lib.mix_colour(nodes, links, broad.outputs["Fac"], lib.colour("#141415"), lib.colour("#5E5E62"))
    # Weathered patches a few centimetres across, and pale mineral grains under a millimetre.
    patches = nodes.new("ShaderNodeTexNoise")
    lib.set_inputs(patches, {"Scale": 1.2, "Detail": 6.0, "Roughness": 0.6})
    links.new(coords.outputs["Position"], patches.inputs["Vector"])
    patchy = nodes.new("ShaderNodeMapRange")
    lib.set_inputs(patchy, {"From Min": 0.4, "From Max": 0.65, "To Min": 0.0, "To Max": 0.45})
    links.new(patches.outputs["Fac"], patchy.inputs["Value"])
    tone = lib.mix_colour(nodes, links, patchy.outputs["Result"], tone, lib.colour("#777779"))
    specks = nodes.new("ShaderNodeTexNoise")
    lib.set_inputs(specks, {"Scale": 22.0, "Detail": 2.0, "Roughness": 0.5})
    links.new(coords.outputs["Position"], specks.inputs["Vector"])
    speckled = nodes.new("ShaderNodeMapRange")
    lib.set_inputs(speckled, {"From Min": 0.6, "From Max": 0.72, "To Min": 0.0, "To Max": 0.5})
    links.new(specks.outputs["Fac"], speckled.inputs["Value"])
    tone = lib.mix_colour(nodes, links, speckled.outputs["Result"], tone, lib.colour("#9A9A9C"))
    # Hollows dark, ridges light: the mesh's own curvature, as weathered stone wears.
    worn = nodes.new("ShaderNodeMapRange")
    lib.set_inputs(worn, {"From Min": 0.46, "From Max": 0.56, "To Min": 0.0, "To Max": 1.0})
    links.new(coords.outputs["Pointiness"], worn.inputs["Value"])
    tone = lib.mix_colour(nodes, links, worn.outputs["Result"], lib.colour("#060606"), tone)
    links.new(tone, shader.inputs["Base Color"])
    lib.set_inputs(shader, {"Roughness": 0.86, "Specular IOR Level": 0.3})
    return material


def backdrop():
    """A dark grey glow between the walls, lighter towards the top middle."""
    material, nodes, links, shader = lib.new_material("backdrop")
    nodes.remove(shader)
    coords = nodes.new("ShaderNodeTexCoord")
    mapping = nodes.new("ShaderNodeMapping")
    mapping.inputs["Location"].default_value = (-0.5, -0.62, 0.0)  # glow centre: middle, a little above
    mapping.inputs["Scale"].default_value = (1.6, 1.6, 1.0)
    links.new(coords.outputs["Generated"], mapping.inputs["Vector"])
    gradient = nodes.new("ShaderNodeTexGradient")
    gradient.gradient_type = "SPHERICAL"
    links.new(mapping.outputs["Vector"], gradient.inputs["Vector"])
    ramp = lib.ramp_node(nodes, [(0.0, "#0B0B0C"), (0.7, "#1F1F21"), (1.0, "#2C2C2F")])
    links.new(gradient.outputs["Fac"], ramp.inputs["Fac"])
    emission = nodes.new("ShaderNodeEmission")
    links.new(ramp.outputs["Color"], emission.inputs["Color"])
    links.new(emission.outputs["Emission"], nodes["Material Output"].inputs["Surface"])
    plane = lib.plane("backdrop", (140.0, 96.0), (2.0, 60.0, 4.0), (math.radians(90.0), 0.0, 0.0), material)
    plane.visible_diffuse = False  # a glow to see, not a lamp
    return plane


def lights():
    # The key: a big soft box high on the left, raking across the walls: faces turned up and left catch
    # it, faces towards the camera only graze it, so every plate and ledge shows, as in the reference.
    lib.area_light("key", (-45.0, -4.0, 42.0), (5.0, 8.0, 0.0), (30.0, 30.0), 170000.0, "#F4F2EE", disk=False)
    # A second key for the right pillar alone, from high on the left, so its faces turned up and left
    # stand out bright against the gap as the reference's do. Light linking keeps it off the left wall
    # and the phone.
    pillar = lib.area_light("pillar-key", (-40.0, -10.0, 45.0), (12.0, 9.0, 3.0), (20.0, 20.0), 240000.0, "#F4F2EE", disk=False)
    lib.light_only(pillar, [bpy.data.objects["wall-right"]])
    # A rim from behind on the right for the phone's edges, linked to the phone alone: on the walls it
    # lit the left wall's side into a pale ribbon beside the phone, where the reference is dark.
    rim = lib.area_light("rim", (24.0, 34.0, 22.0), (0.0, 0.0, 0.0), (10.0, 30.0), 9000.0, "#E6E8F0", disk=False)
    lib.light_only(rim, [bpy.data.objects["phone-root"]])
    # A faint fill from the front, so the faces towards the camera keep a little shape. Cycles ignores
    # a lamp's specular factor (lib's `mirrored`), so the lamp is hidden from glossy rays instead:
    # otherwise the phone's glass shows the disc as a grey arc over the screen.
    fill = lib.area_light("fill", (10.0, -60.0, 10.0), (0.0, 8.0, 0.0), (40.0, 40.0), 600.0, "#DDE0E8", mirrored=False)
    fill.visible_glossy = False


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    # Absolute, because Blender reads a relative image path against the .blend file, not the shell.
    screen_png, out_png = os.path.abspath(argv[0]), os.path.abspath(argv[1])
    quality = argv[2] if len(argv) > 2 else "preview"
    scene = lib.reset_scene(TAG)
    lib.set_world(scene, "#000000", 0.0)
    phone = parts.phone(screen_png, yaw=YAW, lean=LEAN, roll=ROLL, frame=parts.BLACK_TITANIUM, centred=True)
    phone.location = PHONE_AT
    material = wall_stone()
    wall("wall-left", (-24.0, 3.5), (-17.0, 16.0), 8.0, left_edge, 1, 30, material)
    wall("wall-right", (3.0, 25.0), (-17.0, 16.0), 9.0, right_edge, -1, 40, material)
    backdrop()
    lights()
    lib.camera(scene, tuple(CAMERA), tuple(TARGET), lens=LENS, focus=(TARGET - CAMERA).length, fstop=14.0)
    size, samples = FORMATS[quality]
    lib.render(scene, out_png, size, samples, tag=TAG)


main()
