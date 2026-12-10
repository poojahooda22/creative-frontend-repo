"""Builds the plaster scale-model homes for Daylight Homes in Blender 5.2 and makes their assets.

Run from the short's folder:

  blender -b --python bake/houses.py -- hero <work folder>
      Bakes the sky light of the hero model, exports src/assets/house.glb and
      src/assets/house.json, and saves bake/daylight-homes.blend.
  blender -b --python bake/houses.py -- stills <work folder>
      Renders every home at a morning and an evening hour, with its shadow on a clear background.
  blender -b --python bake/houses.py -- look <work folder> <home> <hour>
      Renders one quick still, to judge a model or a light before the full run.

Positions in this file use the page's axes: x east, y up, z south, in metres at model scale.
bake/pack_assets.py turns the raw results into the files the page loads.
"""

import json
import math
import os
import sys
import time

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
SHORT = os.path.dirname(HERE)
ASSETS = os.path.join(SHORT, "src", "assets")

# The colours of a card-and-plaster model. The page reads the same values from house.json.
PALETTE = {
    "plaster": "#ECE9E3",
    "card": "#D6D3CC",
    "wood": "#DDBB92",
    "glass": "#46525E",
    "water": "#9CC3CE",
    "canopy": "#D7DCCF",
    "trunk": "#A58C70",
}
LATITUDE = 41.0
SKY_PIXELS = 2048
CAMERA = {"azimuth": -0.56, "elevation": 0.5, "fov": 24.0}


def to_blender(x, y, z):
    return Vector((x, -z, y))


def srgb_to_linear(value):
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4


def linear_colour(hex_colour):
    return tuple(srgb_to_linear(int(hex_colour[i : i + 2], 16) / 255) for i in (1, 3, 5))


def sun_direction(hour, declination_degrees):
    """Unit vector towards the sun at a solar hour, in the page's axes. Below the horizon gives y < 0."""
    latitude = math.radians(LATITUDE)
    declination = math.radians(declination_degrees)
    hour_angle = math.radians(15.0 * (hour - 12.0))
    altitude = math.asin(
        math.sin(latitude) * math.sin(declination)
        + math.cos(latitude) * math.cos(declination) * math.cos(hour_angle)
    )
    # Azimuth measured from south, positive towards west.
    azimuth = math.atan2(
        math.sin(hour_angle),
        math.cos(hour_angle) * math.sin(latitude) - math.tan(declination) * math.cos(latitude),
    )
    return (
        -math.cos(altitude) * math.sin(azimuth),
        math.sin(altitude),
        math.cos(altitude) * math.cos(azimuth),
    )


class Model:
    """One mesh built part by part. Every part names the material it is made of."""

    def __init__(self):
        self.bm = bmesh.new()
        self.slots = []

    def _finish(self, verts, material, smooth):
        if material not in self.slots:
            self.slots.append(material)
        index = self.slots.index(material)
        for face in {face for vert in verts for face in vert.link_faces}:
            face.material_index = index
            face.smooth = smooth

    def box(self, size, at, material, yaw=0.0):
        """A box `size` = (east-west, height, north-south) centred on `at`."""
        matrix = (
            Matrix.Translation(to_blender(*at))
            @ Matrix.Rotation(yaw, 4, "Z")
            @ Matrix.Diagonal((size[0], size[2], size[1], 1.0))
        )
        made = bmesh.ops.create_cube(self.bm, size=1.0, matrix=matrix)
        self._finish(made["verts"], material, False)

    def sphere(self, radius, at, material):
        made = bmesh.ops.create_icosphere(
            self.bm, subdivisions=3, radius=radius, matrix=Matrix.Translation(to_blender(*at))
        )
        self._finish(made["verts"], material, True)

    def post(self, radius, height, at, material, segments=14):
        """An upright cylinder standing on `at`."""
        centre = to_blender(at[0], at[1] + height / 2, at[2])
        made = bmesh.ops.create_cone(
            self.bm,
            cap_ends=True,
            cap_tris=False,
            segments=segments,
            radius1=radius,
            radius2=radius,
            depth=height,
            matrix=Matrix.Translation(centre),
        )
        self._finish(made["verts"], material, segments > 8)

    def gable(self, length, span, rise, at, material):
        """A pitched roof running east-west: `at` is the centre of its base, at eave height."""
        x0, x1 = at[0] - length / 2, at[0] + length / 2
        z0, z1 = at[2] - span / 2, at[2] + span / 2
        y0, y1 = at[1], at[1] + rise
        points = [(x0, y0, z0), (x0, y0, z1), (x0, y1, at[2]), (x1, y0, z0), (x1, y0, z1), (x1, y1, at[2])]
        verts = [self.bm.verts.new(to_blender(*point)) for point in points]
        for indices in ((0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)):
            self.bm.faces.new([verts[i] for i in indices])
        self._finish(verts, material, False)

    def tree(self, at, trunk_height, canopy_radius):
        self.post(0.07, trunk_height, at, "trunk", segments=8)
        self.sphere(canopy_radius, (at[0], at[1] + trunk_height + canopy_radius * 0.7, at[2]), "canopy")

    def slats(self, count, start_x, step, y, z, length, material="wood"):
        """Roof slats that run north-south, spaced east-west. They draw the striped shadows."""
        for i in range(count):
            self.box((0.12, 0.26, length), (start_x + i * step, y, z), material)

    def fins(self, count, start_x, step, z, height, material="wood"):
        """A screen of upright fins in an east-west row."""
        for i in range(count):
            self.box((0.07, height, 0.5), (start_x + i * step, height / 2 + 0.1, z), material)

    def window(self, size, at, facing):
        """A dark pane set just proud of a wall. `facing` is 'south', 'north', 'east' or 'west'."""
        if facing in ("south", "north"):
            self.box((size[0], size[1], 0.04), at, "glass")
        else:
            self.box((0.04, size[1], size[0]), at, "glass")

    def to_object(self, name, materials):
        self.bm.normal_update()
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces[:])
        mesh = bpy.data.meshes.new(name)
        self.bm.to_mesh(mesh)
        self.bm.free()
        for slot in self.slots:
            mesh.materials.append(materials[slot])
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        return obj


def court_house(m):
    """The hero: a solid sleeping wing, an open living pavilion under a slatted roof, a deck and a pool."""
    m.box((13.0, 0.25, 10.0), (0, -0.125, 0), "card")
    # Sleeping wing, north-west.
    m.box((4.4, 3.0, 3.6), (-3.4, 1.5, -2.2), "plaster")
    m.box((4.4, 0.25, 0.15), (-3.4, 3.125, -3.925), "plaster")
    m.box((4.4, 0.25, 0.15), (-3.4, 3.125, -0.475), "plaster")
    m.box((0.15, 0.25, 3.6), (-5.525, 3.125, -2.2), "plaster")
    m.box((0.15, 0.25, 3.6), (-1.275, 3.125, -2.2), "plaster")
    m.box((0.5, 1.0, 0.5), (-4.6, 3.5, -3.2), "plaster")
    m.window((1.2, 1.5), (-4.75, 1.6, -0.38), "south")
    m.window((1.2, 1.5), (-2.15, 1.6, -0.38), "south")
    m.box((0.9, 2.1, 0.05), (-3.45, 1.05, -0.375), "wood")
    m.window((1.6, 1.2), (-5.62, 1.75, -2.2), "west")
    # Living pavilion, east: a floor, posts, a back wall and a roof of slats.
    m.box((6.6, 0.16, 4.2), (1.9, 0.08, -1.9), "plaster")
    for x in (-1.28, 0.84, 2.96, 5.08):
        for z in (-3.88, 0.08):
            m.box((0.12, 2.6, 0.12), (x, 1.46, z), "plaster")
    m.box((6.6, 2.6, 0.14), (1.9, 1.46, -3.93), "plaster")
    m.box((0.14, 2.6, 1.9), (5.13, 1.46, -3.0), "plaster")
    m.box((6.7, 0.3, 0.16), (1.9, 2.91, -3.88), "wood")
    m.box((6.7, 0.3, 0.16), (1.9, 2.91, 0.08), "wood")
    m.slats(15, -1.18, 0.44, 3.19, -1.9, 4.4)
    # Furniture, as blocks.
    m.box((2.8, 0.02, 2.0), (0.6, 0.17, -2.2), "card")
    m.box((2.2, 0.4, 0.9), (0.4, 0.36, -2.95), "plaster")
    m.box((2.2, 0.75, 0.22), (0.4, 0.535, -3.4), "plaster")
    m.box((0.9, 0.4, 1.4), (-0.25, 0.36, -1.8), "plaster")
    m.box((1.0, 0.3, 0.6), (0.95, 0.31, -1.8), "wood")
    m.box((1.9, 0.72, 0.9), (3.6, 0.52, -1.6), "wood")
    for x in (3.0, 3.6, 4.2):
        for z in (-2.3, -0.9):
            m.box((0.36, 0.44, 0.36), (x, 0.38, z), "plaster")
    m.box((2.2, 0.9, 0.7), (3.3, 0.61, -3.3), "plaster")
    # Outside: a deck, a screen of fins, a pool, a garden wall and three trees.
    m.box((8.6, 0.1, 2.0), (0.7, 0.05, 1.4), "wood")
    m.fins(10, -5.5, 0.42, 0.75, 2.3)
    m.box((4.0, 0.1, 0.12), (-3.6, 2.45, 0.75), "wood")
    m.box((4.4, 0.04, 1.5), (2.6, 0.02, 3.5), "water")
    m.box((4.7, 0.1, 0.15), (2.6, 0.05, 2.675), "card")
    m.box((4.7, 0.1, 0.15), (2.6, 0.05, 4.325), "card")
    m.box((0.15, 0.1, 1.8), (0.325, 0.05, 3.5), "card")
    m.box((0.15, 0.1, 1.8), (4.875, 0.05, 3.5), "card")
    m.box((0.18, 1.3, 4.6), (6.0, 0.65, -2.4), "plaster")
    m.tree((-5.2, 0, 3.3), 1.8, 1.15)
    m.tree((5.7, 0, 3.6), 1.2, 0.8)
    m.tree((-0.2, 0, -4.3), 2.4, 1.0)


def stack_house(m):
    """Two boxes, the upper one turned and hanging over the entrance, with a roof garden."""
    m.box((10.0, 0.25, 9.0), (0, -0.125, 0), "card")
    m.box((5.6, 2.7, 3.4), (-0.4, 1.35, -0.4), "plaster")
    m.box((3.4, 2.5, 5.0), (0.9, 3.95, 0.1), "plaster")
    m.window((2.4, 1.5), (0.9, 4.0, 2.62), "south")
    m.window((1.6, 1.4), (-2.0, 1.5, 1.32), "south")
    m.box((0.9, 2.1, 0.05), (-0.2, 1.05, 1.325), "wood")
    m.window((1.8, 1.3), (-3.22, 1.6, -0.4), "west")
    # Roof garden on the lower box, under a short run of slats.
    m.box((0.12, 1.5, 0.12), (-3.0, 3.45, -1.9), "wood")
    m.box((0.12, 1.5, 0.12), (-3.0, 3.45, 1.1), "wood")
    m.box((2.3, 0.14, 0.12), (-1.95, 4.2, -1.9), "wood")
    m.box((2.3, 0.14, 0.12), (-1.95, 4.2, 1.1), "wood")
    m.slats(6, -2.95, 0.4, 4.36, -0.4, 3.2)
    m.box((0.9, 0.5, 0.9), (-2.3, 2.95, 0.4), "plaster")
    m.sphere(0.5, (-2.3, 3.6, 0.4), "canopy")
    # Stairs up the east side.
    for i in range(9):
        m.box((0.9, 0.3 * (i + 1), 0.34), (2.95, 0.15 * (i + 1), 2.1 - i * 0.34), "plaster")
    m.box((3.6, 0.1, 2.2), (-1.4, 0.05, 2.5), "wood")
    m.tree((3.6, 0, -2.9), 2.0, 1.2)
    m.tree((-3.9, 0, 3.2), 1.3, 0.85)


def gable_house(m):
    """A long pitched-roof bar with a porch, a chimney and a row of trees."""
    m.box((11.0, 0.25, 8.6), (0, -0.125, 0), "card")
    m.box((7.4, 2.5, 3.2), (-0.3, 1.25, -0.8), "plaster")
    m.gable(7.9, 3.8, 1.7, (-0.3, 2.5, -0.8), "plaster")
    m.box((0.6, 1.9, 0.6), (1.9, 3.6, -1.3), "plaster")
    for x in (-3.2, -1.7, 1.1):
        m.window((1.0, 1.3), (x, 1.45, 0.82), "south")
    m.box((0.9, 2.05, 0.05), (-0.3, 1.025, 0.825), "wood")
    # Porch: posts, a flat roof and a deck.
    for x in (-1.5, 0.9):
        m.box((0.12, 2.3, 0.12), (x, 1.15, 2.1), "wood")
    m.box((3.0, 0.14, 1.5), (-0.3, 2.37, 1.5), "wood")
    m.box((3.4, 0.1, 1.7), (-0.3, 0.05, 1.6), "wood")
    # A low garden wall and a line of trees along the east side.
    m.box((0.18, 0.9, 5.0), (4.3, 0.45, 0.2), "plaster")
    for z, radius in ((-2.6, 0.9), (-0.6, 1.05), (1.5, 0.85)):
        m.tree((4.9, 0, z), 1.5, radius)
    m.tree((-4.5, 0, 2.6), 2.1, 1.25)
    m.box((2.4, 0.04, 1.0), (-3.4, 0.02, 2.9), "water")


def patio_house(m):
    """Three low wings around a planted court, with round skylights."""
    m.box((10.6, 0.25, 9.4), (0, -0.125, 0), "card")
    m.box((7.6, 2.4, 2.4), (0, 1.2, -2.6), "plaster")
    m.box((2.4, 2.4, 4.4), (-2.6, 1.2, 0.8), "plaster")
    m.box((2.4, 2.4, 4.4), (2.6, 1.2, 0.8), "plaster")
    for x in (-2.2, 0.0, 2.2):
        m.post(0.42, 0.22, (x, 2.4, -2.6), "glass", segments=20)
    for z in (0.0, 1.8):
        m.post(0.36, 0.22, (-2.6, 2.4, z), "glass", segments=20)
        m.post(0.36, 0.22, (2.6, 2.4, z), "glass", segments=20)
    m.window((2.4, 1.6), (0.0, 1.3, -1.38), "south")
    m.window((2.6, 1.5), (-1.38, 1.3, 0.9), "east")
    m.window((2.6, 1.5), (1.38, 1.3, 0.9), "west")
    # The court: a deck, one tree, a bench and a narrow pool.
    m.box((2.8, 0.08, 4.4), (0, 0.04, 0.8), "wood")
    m.tree((0.2, 0.08, 0.6), 1.7, 1.0)
    m.box((1.6, 0.42, 0.4), (-0.4, 0.29, 2.4), "plaster")
    m.box((6.0, 0.04, 0.8), (0, 0.02, 3.9), "water")
    m.fins(7, -1.26, 0.42, 3.15, 2.0)
    m.tree((-4.4, 0, -3.6), 1.4, 0.9)


HOMES = {
    "court": {"build": court_house, "target": (0.0, 1.0, -0.2), "distance": 36.0},
    "stack": {"build": stack_house, "target": (0.0, 2.2, 0.0), "distance": 33.0},
    "gable": {"build": gable_house, "target": (0.0, 1.4, 0.0), "distance": 33.0},
    "patio": {"build": patio_house, "target": (0.0, 1.0, 0.2), "distance": 32.0},
}
# Each home at the two hours the page shows: its listed "best hour" and the other end of the day.
STILL_HOURS = {"court": (8.4, 17.2), "stack": (9.3, 16.6), "gable": (8.0, 17.6), "patio": (10.2, 16.2)}


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    device = "CPU"
    for kind in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = kind
            prefs.refresh_devices() if hasattr(prefs, "refresh_devices") else prefs.get_devices()
            if any(d.type == kind for d in prefs.devices):
                for d in prefs.devices:
                    d.use = d.type == kind
                device = kind
                break
        except Exception as error:  # this kind of GPU rendering is not available here
            print(f"[homes] {kind} not usable: {error}")
    scene.cycles.device = "GPU" if device != "CPU" else "CPU"
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    print(f"[homes] Cycles device: {device}")
    return scene


def make_materials(bake_image=None):
    materials = {}
    for name, hex_colour in PALETTE.items():
        material = bpy.data.materials.new(name)
        material.use_nodes = True
        nodes = material.node_tree.nodes
        shader = nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = (*linear_colour(hex_colour), 1.0)
        shader.inputs["Roughness"].default_value = 0.35 if name in ("glass", "water") else 0.9
        if bake_image is not None:
            target = nodes.new("ShaderNodeTexImage")
            target.image = bake_image
            nodes.active = target
        materials[name] = material
    return materials


def set_world(scene, colour, strength):
    world = scene.world or bpy.data.worlds.new("sky")
    world.use_nodes = True
    background = world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (*colour, 1.0)
    background.inputs["Strength"].default_value = strength
    scene.world = world


def add_camera(scene, target, distance):
    azimuth, elevation = CAMERA["azimuth"], CAMERA["elevation"]
    position = (
        target[0] + distance * math.sin(azimuth) * math.cos(elevation),
        target[1] + distance * math.sin(elevation),
        target[2] + distance * math.cos(azimuth) * math.cos(elevation),
    )
    data = bpy.data.cameras.new("camera")
    data.sensor_fit = "VERTICAL"
    data.angle_y = math.radians(CAMERA["fov"])
    camera = bpy.data.objects.new("camera", data)
    scene.collection.objects.link(camera)
    camera.location = to_blender(*position)
    camera.rotation_euler = (to_blender(*target) - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = camera


def add_sun(scene, hour, declination):
    direction = sun_direction(hour, declination)
    data = bpy.data.lights.new("sun", "SUN")
    data.angle = math.radians(2.4)
    # Low sun is warmer and weaker, as it is through more air.
    height = max(direction[1], 0.0)
    warmth = 1.0 - min(height / 0.55, 1.0)
    data.color = (1.0, 0.96 - 0.2 * warmth, 0.9 - 0.42 * warmth)
    data.energy = 2.2 + 0.5 * min(height / 0.6, 1.0)
    sun = bpy.data.objects.new("sun", data)
    scene.collection.objects.link(sun)
    sun.rotation_euler = (-to_blender(*direction)).to_track_quat("-Z", "Y").to_euler()
    return warmth


def render_still(scene, home, hour, path, samples=128, size=(1120, 900)):
    spec = HOMES[home]
    model = Model()
    spec["build"](model)
    model.to_object(home, make_materials())
    catcher_mesh = bpy.data.meshes.new("table")
    catcher_mesh.from_pydata([(-60, -60, -0.25), (60, -60, -0.25), (60, 60, -0.25), (-60, 60, -0.25)], [], [(0, 1, 2, 3)])
    catcher = bpy.data.objects.new("table", catcher_mesh)
    scene.collection.objects.link(catcher)
    catcher.is_shadow_catcher = True
    warmth = add_sun(scene, hour, 0.0)
    set_world(scene, (0.74 + 0.16 * warmth, 0.83, 1.0 - 0.1 * warmth), 0.27)
    add_camera(scene, spec["target"], spec["distance"])
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = path
    started = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"[homes] {home} at {hour:.1f}h: {time.time() - started:.1f}s -> {os.path.basename(path)}")


def run_hero(scene, work):
    image = bpy.data.images.new("sky-light", SKY_PIXELS, SKY_PIXELS, alpha=False, float_buffer=True)
    image.colorspace_settings.name = "Non-Color"
    materials = make_materials(image)
    model = Model()
    court_house(model)
    house = model.to_object("house", materials)

    bpy.ops.object.select_all(action="DESELECT")
    house.select_set(True)
    bpy.context.view_layer.objects.active = house
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0025)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Sky light only: an even white sky and no sun. An open, upward face comes out as 1.
    set_world(scene, (1.0, 1.0, 1.0), 1.0)
    scene.cycles.samples = 640
    scene.cycles.use_denoising = False
    settings = scene.render.bake
    settings.use_pass_direct = True
    settings.use_pass_indirect = True
    settings.use_pass_color = False
    settings.margin = 6
    settings.use_clear = True
    settings.target = "IMAGE_TEXTURES"
    started = time.time()
    bpy.ops.object.bake(type="DIFFUSE")
    pixels = np.empty(SKY_PIXELS * SKY_PIXELS * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    sky = pixels.reshape(SKY_PIXELS, SKY_PIXELS, 4)[:, :, 0]
    np.save(os.path.join(work, "sky.npy"), sky)
    print(f"[homes] sky bake: {time.time() - started:.1f}s  max {sky.max():.3f}  mean {sky.mean():.3f}")

    # A scene someone can open: the model with a mid-morning sun, the sky and the page's camera.
    add_sun(scene, 9.5, 0.0)
    set_world(scene, (0.78, 0.85, 1.0), 0.27)
    add_camera(scene, HOMES["court"]["target"], HOMES["court"]["distance"])
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "daylight-homes.blend"))

    # One mesh per material, so the page can colour each from house.json.
    bpy.ops.object.select_all(action="DESELECT")
    house.select_set(True)
    bpy.context.view_layer.objects.active = house
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.separate(type="MATERIAL")
    bpy.ops.object.mode_set(mode="OBJECT")
    parts = [obj for obj in scene.objects if obj.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    triangles = 0
    for part in parts:
        used = part.data.polygons[0].material_index
        name = part.material_slots[used].name
        part.name = name
        part.data.name = name
        part.select_set(True)
        triangles += sum(len(polygon.vertices) - 2 for polygon in part.data.polygons)
    bpy.context.view_layer.objects.active = parts[0]
    os.makedirs(ASSETS, exist_ok=True)
    target = os.path.join(ASSETS, "house.glb")
    bpy.ops.export_scene.gltf(
        filepath=target,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="NONE",
        export_cameras=False,
        export_lights=False,
    )
    manifest = {
        "palette": PALETTE,
        "latitude": LATITUDE,
        "camera": {**CAMERA, "target": HOMES["court"]["target"], "distance": HOMES["court"]["distance"]},
        "parts": sorted(part.name for part in parts),
        "triangles": triangles,
    }
    with open(os.path.join(ASSETS, "house.json"), "w", encoding="utf-8") as handle:
        json.dump(manifest, handle, indent=2)
        handle.write("\n")
    print(f"[homes] exported house.glb ({os.path.getsize(target)} bytes, {triangles} triangles), parts {manifest['parts']}")


def main():
    arguments = sys.argv[sys.argv.index("--") + 1 :]
    mode, work = arguments[0], arguments[1]
    os.makedirs(work, exist_ok=True)
    if mode == "hero":
        run_hero(reset_scene(), work)
    elif mode == "look":
        home, hour = arguments[2], float(arguments[3])
        render_still(reset_scene(), home, hour, os.path.join(work, f"look-{home}-{hour:.1f}.png"), samples=64)
    elif mode == "stills":
        for home, hours in STILL_HOURS.items():
            for label, hour in zip(("am", "pm"), hours):
                render_still(reset_scene(), home, hour, os.path.join(work, f"still-{home}-{label}.png"))
    else:
        raise SystemExit(f"unknown mode {mode}")


main()
