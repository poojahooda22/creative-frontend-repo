"""Builds the Underglow Tiles scene in Blender from bake/layout.json, then previews or bakes it.

Run from the short's folder with Blender 5.2:

  blender -b --python bake/blender_bake.py -- preview <work folder> [formation]
  blender -b --python bake/blender_bake.py -- bake <work folder>

preview  renders one still of a formation with Cycles, to judge the light before baking.
bake     bakes the soft light of every formation into raw arrays in the work folder, exports the
         tile meshes to src/assets/tiles.glb and saves bake/underglow-tiles.blend.

The raw arrays are packed into textures by bake/pack_maps.py.
"""

import json
import math
import os
import sys
import time

import bmesh
import bpy
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
SHORT = os.path.dirname(HERE)

# The atlas holds one cell per tile, three across and two up.
ATLAS_COLUMNS = 3
ATLAS_ROWS = 2
CELL_PIXELS = 512
FLOOR_SIZE = 9.0
FLOOR_PIXELS = 1024
RIM_LIFT = 0.003

# Light. The key sits where the page's key light sits, as a wide soft box.
KEY_POSITION_THREE = (-4.5, 8.0, -3.5)
KEY_SIZE = 7.0
KEY_POWER = 2600.0
SKY_STRENGTH = 0.22
# Surface colours, as linear grey values, so bounced light is right.
TILE_ALBEDO = 0.60
DISPLAY_ALBEDO = 0.010
FLOOR_ALBEDO = 0.10
GLOW_COLOR = (0.34, 0.47, 1.0)
GLOW_RADIANCE = 3.4


def three_to_blender(x, y, z):
    """three.js is y-up with z towards the viewer; Blender is z-up with y away from the viewer."""
    return Vector((x, -z, y))


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    chosen = "CPU"
    for kind in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = kind
            if hasattr(prefs, "refresh_devices"):
                prefs.refresh_devices()
            else:
                prefs.get_devices()
            usable = [d for d in prefs.devices if d.type == kind]
            if usable:
                for device in prefs.devices:
                    device.use = device.type == kind
                chosen = kind
                break
        except Exception as error:  # the device type is not available in this build
            print(f"[bake] {kind} not usable: {error}")
    scene.cycles.device = "GPU" if chosen != "CPU" else "CPU"
    print(f"[bake] Cycles device: {chosen}")
    return scene


def make_tile_mesh(name, outline, height, bevel):
    """A prism over the outline with both rims rounded. The widest point stays on the outline."""
    bm = bmesh.new()
    bottom = [bm.verts.new((x, y, 0.0)) for x, y in outline]
    top = [bm.verts.new((x, y, height)) for x, y in outline]
    count = len(outline)
    bm.faces.new(list(reversed(bottom)))
    bm.faces.new(top)
    for i in range(count):
        j = (i + 1) % count
        bm.faces.new((bottom[i], bottom[j], top[j], top[i]))
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    rims = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6]
    bmesh.ops.bevel(
        bm,
        geom=rims,
        offset=bevel,
        offset_type="OFFSET",
        segments=8,
        profile=0.5,
        affect="EDGES",
        clamp_overlap=True,
    )
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    return mesh


def make_rim_mesh(name, inner, outer):
    """The flat strip of light under a tile, between two outlines with matching points."""
    bm = bmesh.new()
    count = len(outer)
    a = [bm.verts.new((x, y, RIM_LIFT)) for x, y in inner]
    b = [bm.verts.new((x, y, RIM_LIFT)) for x, y in outer]
    for i in range(count):
        j = (i + 1) % count
        bm.faces.new((a[i], b[i], b[j], a[j]))
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def unwrap(obj):
    """Smart-projects the object's faces into the 0..1 square."""
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0.03)
    bpy.ops.object.mode_set(mode="OBJECT")


def move_uvs_into_cell(mesh, column, row):
    layer = mesh.uv_layers.active.data
    uvs = np.empty(len(layer) * 2, dtype=np.float32)
    layer.foreach_get("uv", uvs)
    uvs = uvs.reshape(-1, 2)
    uvs[:, 0] = (uvs[:, 0] + column) / ATLAS_COLUMNS
    uvs[:, 1] = (uvs[:, 1] + row) / ATLAS_ROWS
    layer.foreach_set("uv", uvs.ravel())
    mesh.update()


def surface_material(name, albedo, roughness, image):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (albedo, albedo, albedo, 1.0)
    shader.inputs["Roughness"].default_value = roughness
    target = nodes.new("ShaderNodeTexImage")
    target.image = image
    nodes.active = target  # baking writes into the active image node
    return material


def emission_material(name):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    for node in list(nodes):
        nodes.remove(node)
    output = nodes.new("ShaderNodeOutputMaterial")
    emission = nodes.new("ShaderNodeEmission")
    links.new(emission.outputs["Emission"], output.inputs["Surface"])
    return material


def set_emission(material, color, strength):
    node = material.node_tree.nodes["Emission"]
    node.inputs["Color"].default_value = (color[0], color[1], color[2], 1.0)
    node.inputs["Strength"].default_value = strength


def build(scene, layout):
    atlas = bpy.data.images.new(
        "tile-atlas", ATLAS_COLUMNS * CELL_PIXELS, ATLAS_ROWS * CELL_PIXELS, alpha=False, float_buffer=True
    )
    floor_image = bpy.data.images.new("floor-map", FLOOR_PIXELS, FLOOR_PIXELS, alpha=False, float_buffer=True)
    for image in (atlas, floor_image):
        image.colorspace_settings.name = "Non-Color"

    tile_material = surface_material("tile", TILE_ALBEDO, 0.62, atlas)
    display_material = surface_material("display", DISPLAY_ALBEDO, 0.75, atlas)
    floor_material = surface_material("floor", FLOOR_ALBEDO, 0.94, floor_image)

    # One unwrapped mesh per kind of tile. Every tile then gets its own copy with its own atlas cell.
    base_meshes = {}
    tiles = []
    for index, spec in enumerate(layout["tiles"]):
        kind = spec["kind"]
        if kind not in base_meshes:
            mesh = make_tile_mesh(f"{kind}-base", spec["outline"], spec["height"], layout["bevel"])
            holder = bpy.data.objects.new(f"{kind}-base", mesh)
            scene.collection.objects.link(holder)
            unwrap(holder)
            weighted = holder.modifiers.new("soft-normals", "WEIGHTED_NORMAL")
            weighted.keep_sharp = False
            weighted.weight = 100
            base_meshes[kind] = holder
        base = base_meshes[kind]
        mesh = base.data.copy()
        mesh.name = f"tile-{spec['id']}"
        move_uvs_into_cell(mesh, index % ATLAS_COLUMNS, index // ATLAS_COLUMNS)
        mesh.materials.append(display_material if kind == "display" else tile_material)
        tile = bpy.data.objects.new(f"tile-{spec['id']}", mesh)
        scene.collection.objects.link(tile)
        weighted = tile.modifiers.new("soft-normals", "WEIGHTED_NORMAL")
        weighted.keep_sharp = False
        weighted.weight = 100

        rim_mesh = make_rim_mesh(f"rim-{spec['id']}", spec["rimInner"], spec["rimOuter"])
        rim_material = emission_material(f"rim-{spec['id']}")
        rim_mesh.materials.append(rim_material)
        rim = bpy.data.objects.new(f"rim-{spec['id']}", rim_mesh)
        scene.collection.objects.link(rim)
        rim.parent = tile
        # The strip is a light source only: the camera and the bake see its light, not the strip.
        rim.visible_camera = True
        tiles.append({"object": tile, "rim": rim, "rim_material": rim_material, "kind": kind})

    for holder in base_meshes.values():
        holder.hide_render = True
        holder.hide_viewport = True

    half = FLOOR_SIZE / 2
    floor_mesh = bpy.data.meshes.new("floor")
    floor_mesh.from_pydata(
        [(-half, -half, 0), (half, -half, 0), (half, half, 0), (-half, half, 0)], [], [(0, 1, 2, 3)]
    )
    floor_mesh.uv_layers.new(name="UVMap")
    for loop, uv in zip(floor_mesh.uv_layers.active.data, ((0, 0), (1, 0), (1, 1), (0, 1))):
        loop.uv = uv
    floor_mesh.materials.append(floor_material)
    floor = bpy.data.objects.new("floor", floor_mesh)
    scene.collection.objects.link(floor)

    key_data = bpy.data.lights.new("key", "AREA")
    key_data.shape = "DISK"
    key_data.size = KEY_SIZE
    key_data.energy = KEY_POWER
    key = bpy.data.objects.new("key", key_data)
    scene.collection.objects.link(key)
    key.location = three_to_blender(*KEY_POSITION_THREE)
    key.rotation_euler = (Vector((0, 0, 0)) - key.location).to_track_quat("-Z", "Y").to_euler()

    world = bpy.data.worlds.new("sky")
    world.use_nodes = True
    background = world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.86, 0.89, 1.0, 1.0)
    background.inputs["Strength"].default_value = SKY_STRENGTH
    scene.world = world

    return {
        "tiles": tiles,
        "floor": floor,
        "key": key_data,
        "background": background,
        "atlas": atlas,
        "floor_image": floor_image,
        "base_meshes": base_meshes,
    }


def pose_tiles(rig, formation):
    for tile, pose in zip(rig["tiles"], formation["poses"]):
        tile["object"].location = three_to_blender(pose["x"], pose["y"], pose["z"])
        tile["object"].rotation_euler = (0.0, 0.0, pose["yaw"])
    bpy.context.view_layer.update()


def light_setup(rig, formation, ambient, glow, colored):
    """Turns the two kinds of light on or off: the key and sky, and the strips under the tiles."""
    rig["key"].energy = KEY_POWER if ambient else 0.0
    rig["background"].inputs["Strength"].default_value = SKY_STRENGTH if ambient else 0.0
    for tile, weight in zip(rig["tiles"], formation["glow"]):
        color = GLOW_COLOR if colored else (1.0, 1.0, 1.0)
        strength = (GLOW_RADIANCE if colored else 1.0) * weight if glow else 0.0
        set_emission(tile["rim_material"], color, strength)


def read_pixels(image):
    """The image as rows from the bottom up, one channel: all three are equal for grey light."""
    pixels = np.empty(image.size[0] * image.size[1] * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    return pixels.reshape(image.size[1], image.size[0], 4)[:, :, 0].copy()


def bake_objects(scene, objects, image, label):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    settings = scene.render.bake
    settings.use_pass_direct = True
    settings.use_pass_indirect = True
    settings.use_pass_color = False
    settings.margin = 10
    settings.use_clear = True
    settings.target = "IMAGE_TEXTURES"
    started = time.time()
    bpy.ops.object.bake(type="DIFFUSE")
    values = read_pixels(image)
    print(f"[bake] {label}: {time.time() - started:.1f}s  max {values.max():.3f}  mean {values.mean():.4f}")
    return values


def run_bake(scene, rig, layout, work):
    scene.cycles.samples = 768
    scene.cycles.use_denoising = False
    tile_objects = [tile["object"] for tile in rig["tiles"]]
    floor = rig["floor"]

    # The floor with nothing on it, to turn every later floor bake into "how much darker than open floor".
    for tile in rig["tiles"]:
        tile["object"].hide_render = True
        tile["rim"].hide_render = True
    light_setup(rig, layout["formations"][0], ambient=True, glow=False, colored=False)
    np.save(os.path.join(work, "floor-open.npy"), bake_objects(scene, [floor], rig["floor_image"], "floor open"))
    for tile in rig["tiles"]:
        tile["object"].hide_render = False
        tile["rim"].hide_render = False

    for index, formation in enumerate(layout["formations"]):
        pose_tiles(rig, formation)
        light_setup(rig, formation, ambient=True, glow=False, colored=False)
        np.save(
            os.path.join(work, f"tiles-ambient-{index}.npy"),
            bake_objects(scene, tile_objects, rig["atlas"], f"tiles ambient {index}"),
        )
        np.save(
            os.path.join(work, f"floor-ambient-{index}.npy"),
            bake_objects(scene, [floor], rig["floor_image"], f"floor ambient {index}"),
        )
        light_setup(rig, formation, ambient=False, glow=True, colored=False)
        np.save(
            os.path.join(work, f"tiles-glow-{index}.npy"),
            bake_objects(scene, tile_objects, rig["atlas"], f"tiles glow {index}"),
        )
        np.save(
            os.path.join(work, f"floor-glow-{index}.npy"),
            bake_objects(scene, [floor], rig["floor_image"], f"floor glow {index}"),
        )


def export_tiles(rig):
    """One mesh per kind of tile, at the origin, with UVs in the 0..1 square of its own atlas cell."""
    for holder in rig["base_meshes"].values():
        holder.hide_render = False
        holder.hide_viewport = False
    bpy.ops.object.select_all(action="DESELECT")
    for kind, holder in rig["base_meshes"].items():
        holder.name = kind
        holder.data.name = kind
        holder.select_set(True)
    bpy.context.view_layer.objects.active = next(iter(rig["base_meshes"].values()))
    target = os.path.join(SHORT, "src", "assets", "tiles.glb")
    os.makedirs(os.path.dirname(target), exist_ok=True)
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
    for holder in rig["base_meshes"].values():
        holder.hide_render = True
        holder.hide_viewport = True
    print(f"[bake] exported {target} ({os.path.getsize(target)} bytes)")


def add_camera(scene, distance=11.5):
    azimuth, elevation = -0.62, 0.6
    target = Vector((0.0, 0.2, 0.0))
    position = Vector(
        (
            target.x + distance * math.sin(azimuth) * math.cos(elevation),
            target.y + distance * math.sin(elevation),
            target.z + distance * math.cos(azimuth) * math.cos(elevation),
        )
    )
    data = bpy.data.cameras.new("camera")
    data.sensor_fit = "VERTICAL"
    data.angle_y = math.radians(24)
    camera = bpy.data.objects.new("camera", data)
    scene.collection.objects.link(camera)
    camera.location = three_to_blender(*position)
    look = three_to_blender(*target) - camera.location
    camera.rotation_euler = look.to_track_quat("-Z", "Y").to_euler()
    scene.camera = camera


def run_preview(scene, rig, layout, work, index):
    formation = layout["formations"][index]
    pose_tiles(rig, formation)
    light_setup(rig, formation, ambient=True, glow=True, colored=True)
    scene.cycles.samples = 160
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 800
    scene.render.filepath = os.path.join(work, f"preview-{index}.png")
    scene.render.image_settings.file_format = "PNG"
    started = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"[bake] preview {index}: {time.time() - started:.1f}s -> {scene.render.filepath}")


def main():
    arguments = sys.argv[sys.argv.index("--") + 1 :]
    mode, work = arguments[0], arguments[1]
    os.makedirs(work, exist_ok=True)
    with open(os.path.join(HERE, "layout.json"), encoding="utf-8") as handle:
        layout = json.load(handle)
    scene = reset_scene()
    rig = build(scene, layout)
    add_camera(scene)
    if mode == "preview":
        run_preview(scene, rig, layout, work, int(arguments[2]) if len(arguments) > 2 else 0)
    elif mode == "bake":
        run_bake(scene, rig, layout, work)
        export_tiles(rig)
        pose_tiles(rig, layout["formations"][0])
        light_setup(rig, layout["formations"][0], ambient=True, glow=True, colored=True)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "underglow-tiles.blend"))
        print("[bake] saved bake/underglow-tiles.blend")
    else:
        raise SystemExit(f"unknown mode {mode}")


main()
