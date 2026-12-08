"""Shared Blender 5.2 helpers for the Lustre Wallet renders: scene setup, materials, shapes, lights, camera.

Imported by the other scripts in this folder, which run as `blender -b --python bake/<script>.py -- ...`.
Blender's axes are used as they are: x right, y away from the camera, z up.
"""

import math
import os
import time

import bmesh
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
SHORT = os.path.dirname(HERE)
ASSETS = os.path.join(SHORT, "src", "assets")


# ---------------------------------------------------------------- colour


def srgb_to_linear(value):
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4


def colour(hex_colour, alpha=1.0):
    """'#RRGGBB' as the linear RGBA tuple Blender's shader inputs expect."""
    return (*(srgb_to_linear(int(hex_colour[i : i + 2], 16) / 255) for i in (1, 3, 5)), alpha)


# ---------------------------------------------------------------- scene


def reset_scene(tag="lustre"):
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
        except Exception as error:  # this kind of GPU rendering is not available on this machine
            print(f"[{tag}] {kind} not usable: {error}")
    scene.cycles.device = "GPU" if device != "CPU" else "CPU"
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.cycles.max_bounces = 12
    scene.cycles.transmission_bounces = 12
    scene.cycles.glossy_bounces = 6
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False
    print(f"[{tag}] Cycles device: {device}")
    return scene


def set_world(scene, hex_colour, strength, backdrop=None):
    """Lights the scene evenly with one colour. `backdrop` is what the camera itself sees behind
    everything, when that should differ from the light (a black void lit by a grey sky)."""
    world = scene.world or bpy.data.worlds.new("world")
    world.use_nodes = True
    nodes, links = world.node_tree.nodes, world.node_tree.links
    background = nodes["Background"]
    background.inputs["Color"].default_value = colour(hex_colour)
    background.inputs["Strength"].default_value = strength
    if backdrop is not None:
        seen = nodes.new("ShaderNodeBackground")
        seen.inputs["Color"].default_value = colour(backdrop)
        seen.inputs["Strength"].default_value = 1.0
        path = nodes.new("ShaderNodeLightPath")
        mix = nodes.new("ShaderNodeMixShader")
        links.new(path.outputs["Is Camera Ray"], mix.inputs["Fac"])
        links.new(background.outputs["Background"], mix.inputs[1])
        links.new(seen.outputs["Background"], mix.inputs[2])
        links.new(mix.outputs["Shader"], nodes["World Output"].inputs["Surface"])
    scene.world = world


def render(scene, path, size, samples, transparent=False, tag="lustre"):
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.render.film_transparent = transparent
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.filepath = path
    started = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"[{tag}] {os.path.basename(path)} {size[0]}x{size[1]} {samples} samples: {time.time() - started:.1f}s")


# ---------------------------------------------------------------- node helpers


def socket(sockets, identifier):
    """A socket by identifier. Mix nodes have several sockets with the same display name."""
    for item in sockets:
        if item.identifier == identifier:
            return item
    raise KeyError(f"no socket {identifier!r}; have {[s.identifier for s in sockets]}")


def set_inputs(node, values):
    for name, value in values.items():
        if name not in node.inputs:
            raise KeyError(f"{node.bl_idname} has no input {name!r}; has {[s.name for s in node.inputs]}")
        node.inputs[name].default_value = value


def new_material(name):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    return material, nodes, material.node_tree.links, nodes["Principled BSDF"]


def ramp_node(nodes, stops, interpolation="EASE"):
    """A colour ramp from [(position, '#hex'), ...]."""
    node = nodes.new("ShaderNodeValToRGB")
    ramp = node.color_ramp
    ramp.interpolation = interpolation
    while len(ramp.elements) < len(stops):
        ramp.elements.new(0.5)
    for element, (position, hex_colour) in zip(ramp.elements, stops):
        element.position = position
        element.color = colour(hex_colour)
    return node


def mix_colour(nodes, links, factor, a, b):
    """Mixes two colour outputs (or constants) by a factor output (or constant)."""
    node = nodes.new("ShaderNodeMix")
    node.data_type = "RGBA"
    for identifier, value in (("Factor_Float", factor), ("A_Color", a), ("B_Color", b)):
        target = socket(node.inputs, identifier)
        if hasattr(value, "is_linked"):
            links.new(value, target)
        else:
            target.default_value = value
    return socket(node.outputs, "Result_Color")


# ---------------------------------------------------------------- materials


def plain(name, hex_colour, roughness=0.5, **extra):
    """An opaque single-colour surface. `extra` are Principled inputs by their socket names."""
    material, _, _, shader = new_material(name)
    set_inputs(shader, {"Base Color": colour(hex_colour), "Roughness": roughness, **extra})
    return material


def emitter(name, hex_colour, strength=1.0):
    material, nodes, links, shader = new_material(name)
    nodes.remove(shader)
    emission = nodes.new("ShaderNodeEmission")
    set_inputs(emission, {"Color": colour(hex_colour), "Strength": strength})
    links.new(emission.outputs["Emission"], nodes["Material Output"].inputs["Surface"])
    return material


def glass(name, tint="#FFFFFF", roughness=0.05, ior=1.45, absorb=None, density=0.0, film=None, glow=None,
          coat=None, shade=None):
    """Clear or frosted glass. `absorb` colours the inside, stronger where the glass is thicker.
    `film` is the thickness in nanometres of a thin coating, which turns its reflections iridescent.
    `glow` is ('#hex', strength): light the glass gives off itself, as if lit from within.
    `coat` is the roughness of a clear coat over the glass: a frosted body then still has a
    polished skin, and its edges catch a crisp line of light.
    `shade` is the colour of the shadow the glass throws ('#hex'): light passes through it tinted,
    as it does through real glass, in place of the solid shadow the renderer would give it."""
    material, nodes, links, shader = new_material(name)
    set_inputs(shader, {"Base Color": colour(tint), "Roughness": roughness, "IOR": ior, "Transmission Weight": 1.0})
    if film is not None:
        set_inputs(shader, {"Thin Film Thickness": film, "Thin Film IOR": 1.33})
    if glow is not None:
        set_inputs(shader, {"Emission Color": colour(glow[0]), "Emission Strength": glow[1]})
    if coat is not None:
        set_inputs(shader, {"Coat Weight": 1.0, "Coat Roughness": coat})
    if shade is not None:
        output = nodes["Material Output"]
        path = nodes.new("ShaderNodeLightPath")
        clear = nodes.new("ShaderNodeBsdfTransparent")
        clear.inputs["Color"].default_value = colour(shade)
        mix = nodes.new("ShaderNodeMixShader")
        links.new(path.outputs["Is Shadow Ray"], mix.inputs["Fac"])
        links.new(shader.outputs["BSDF"], mix.inputs[1])
        links.new(clear.outputs["BSDF"], mix.inputs[2])
        links.new(mix.outputs["Shader"], output.inputs["Surface"])
    if absorb:
        volume = nodes.new("ShaderNodeVolumeAbsorption")
        set_inputs(volume, {"Color": colour(absorb), "Density": density})
        links.new(volume.outputs["Volume"], nodes["Material Output"].inputs["Volume"])
    return material


def sweep(name, stops, rotation=(0.0, 0.0, 0.0), scale=1.0, offset=0.0, shift=0.0, rim=None, rim_amount=0.6,
          emit=0.55, roughness=0.35, coat=0.25, space="Object"):
    """A surface whose colour sweeps through `stops` along one direction. This is the soft
    pink-to-blue look of the reference's rings and discs.

    rotation turns the sweep direction (radians, on the texture coordinates); scale stretches it.
    shift slides the colour along the stops where the surface turns away from the camera, which is
    what makes it read as iridescent. rim adds a thin light edge at the silhouette.
    """
    material, nodes, links, shader = new_material(name)
    coords = nodes.new("ShaderNodeTexCoord")
    mapping = nodes.new("ShaderNodeMapping")
    mapping.inputs["Rotation"].default_value = rotation
    mapping.inputs["Scale"].default_value = (scale, scale, scale)
    mapping.inputs["Location"].default_value = (offset, 0.0, 0.0)
    links.new(coords.outputs[space], mapping.inputs["Vector"])
    gradient = nodes.new("ShaderNodeTexGradient")
    gradient.gradient_type = "LINEAR"
    links.new(mapping.outputs["Vector"], gradient.inputs["Vector"])
    facing = nodes.new("ShaderNodeLayerWeight")
    facing.inputs["Blend"].default_value = 0.5
    position = gradient.outputs["Fac"]
    if shift != 0.0:
        # position + shift * (facing - 0.5)
        turned = nodes.new("ShaderNodeMath")
        turned.operation = "MULTIPLY_ADD"
        links.new(facing.outputs["Facing"], turned.inputs[0])
        turned.inputs[1].default_value = shift
        turned.inputs[2].default_value = -0.5 * shift
        moved = nodes.new("ShaderNodeMath")
        moved.operation = "ADD"
        moved.use_clamp = True
        links.new(position, moved.inputs[0])
        links.new(turned.outputs["Value"], moved.inputs[1])
        position = moved.outputs["Value"]
    ramp = ramp_node(nodes, stops)
    links.new(position, ramp.inputs["Fac"])
    surface = ramp.outputs["Color"]
    if rim:
        edge = nodes.new("ShaderNodeMath")
        edge.operation = "POWER"
        edge.inputs[1].default_value = 3.0
        links.new(facing.outputs["Facing"], edge.inputs[0])
        amount = nodes.new("ShaderNodeMath")
        amount.operation = "MULTIPLY"
        amount.inputs[1].default_value = rim_amount
        links.new(edge.outputs["Value"], amount.inputs[0])
        surface = mix_colour(nodes, links, amount.outputs["Value"], surface, colour(rim))
    links.new(surface, shader.inputs["Base Color"])
    links.new(surface, shader.inputs["Emission Color"])
    set_inputs(shader, {"Emission Strength": emit, "Roughness": roughness, "Coat Weight": coat, "Coat Roughness": 0.22})
    return material


def pearl(name, base="#F3D9E6", film=420.0, roughness=0.12, metallic=0.35):
    """A glossy ball with a thin-film sheen, like the pearl beads on the reference's cards."""
    material, _, _, shader = new_material(name)
    set_inputs(shader, {
        "Base Color": colour(base), "Roughness": roughness, "Metallic": metallic,
        "Coat Weight": 1.0, "Coat Roughness": 0.03, "Thin Film Thickness": film, "Thin Film IOR": 1.45,
    })
    return material


def textured(name, image_path, roughness=0.35, coat=0.6, emit=0.0, extension="EXTEND"):
    """A surface that shows an image through its UV map, with a glossy coat over it."""
    material, nodes, links, shader = new_material(name)
    image = nodes.new("ShaderNodeTexImage")
    image.image = bpy.data.images.load(image_path, check_existing=True)
    image.extension = extension
    links.new(image.outputs["Color"], shader.inputs["Base Color"])
    if emit > 0.0:
        links.new(image.outputs["Color"], shader.inputs["Emission Color"])
    set_inputs(shader, {"Roughness": roughness, "Coat Weight": coat, "Coat Roughness": 0.05, "Emission Strength": emit})
    return material


# ---------------------------------------------------------------- shapes


def _finish(obj, material, smooth=True):
    if material is not None:
        obj.data.materials.append(material)
    if smooth:
        for polygon in obj.data.polygons:
            polygon.use_smooth = True
    return obj


def link_mesh(name, mesh):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def soften(obj, width, segments=3, angle=30.0):
    """Rounds every edge sharper than `angle` and keeps the flat faces looking flat."""
    bevel = obj.modifiers.new("bevel", "BEVEL")
    bevel.width = width
    bevel.segments = segments
    bevel.limit_method = "ANGLE"
    bevel.angle_limit = math.radians(angle)
    normals = obj.modifiers.new("normals", "WEIGHTED_NORMAL")
    normals.keep_sharp = False
    normals.weight = 80
    return obj


def sphere(name, radius, location, material, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=radius, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    return _finish(obj, material)


def torus(name, major, minor, location, rotation, material, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major, minor_radius=minor, major_segments=128, minor_segments=48,
        location=location, rotation=rotation,
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    return _finish(obj, material)


def cylinder(name, radius, depth, location, rotation, material, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=radius, depth=depth, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    _finish(obj, material)
    if bevel > 0.0:
        soften(obj, bevel, 4, 60.0)
    return obj


def box(name, size, location, rotation, material, bevel=0.0, segments=4):
    """A box of `size` (x, y, z) with softened edges."""
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    _finish(obj, material)
    if bevel > 0.0:
        soften(obj, bevel, segments)
    return obj


def rounded_outline(width, height, radius, segments=12):
    points = []
    for cx, cy, start in (
        (width / 2 - radius, height / 2 - radius, 0),
        (-width / 2 + radius, height / 2 - radius, 90),
        (-width / 2 + radius, -height / 2 + radius, 180),
        (width / 2 - radius, -height / 2 + radius, 270),
    ):
        for i in range(segments + 1):
            angle = math.radians(start + 90 * i / segments)
            points.append((cx + radius * math.cos(angle), cy + radius * math.sin(angle)))
    return points


def slab(name, width, height, thickness, radius, materials, rim=0.0, segments=12):
    """A flat rounded rectangle lying in x-y, facing +z. Material slots: 0 front, 1 edge, 2 back.

    The front and back faces carry a UV map that spans the whole face once, so an image fills it.
    """
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    outline = rounded_outline(width, height, radius, segments)
    top = [bm.verts.new((x, y, thickness / 2)) for x, y in outline]
    bottom = [bm.verts.new((x, y, -thickness / 2)) for x, y in outline]
    front = bm.faces.new(top)
    back = bm.faces.new(list(reversed(bottom)))
    front.material_index, back.material_index = 0, 2
    for face, mirror in ((front, False), (back, True)):
        for loop in face.loops:
            u = (loop.vert.co.x + width / 2) / width
            loop[uv].uv = (1.0 - u if mirror else u, (loop.vert.co.y + height / 2) / height)
    count = len(outline)
    for i in range(count):
        j = (i + 1) % count
        side = bm.faces.new((top[i], bottom[i], bottom[j], top[j]))
        side.material_index = 1
        side.smooth = True
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = link_mesh(name, mesh)
    for material in materials:
        obj.data.materials.append(material)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    if rim > 0.0:
        soften(obj, rim, 3, 40.0)
    return obj


def plane(name, size, location, rotation, material):
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (size[0], size[1], 1.0)
    return _finish(obj, material, smooth=False)


# ---------------------------------------------------------------- lights and camera


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def area_light(name, location, target, size, energy, hex_colour="#FFFFFF", disk=True, mirrored=True):
    """`mirrored` False keeps the lamp out of reflections: it lights the scene but no glossy
    surface shows a picture of it."""
    data = bpy.data.lights.new(name, "AREA")
    data.shape = "ELLIPSE" if disk else "RECTANGLE"
    data.size, data.size_y = size
    data.energy = energy
    data.specular_factor = 1.0 if mirrored else 0.0
    data.color = colour(hex_colour)[:3]
    light = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(light)
    light.location = location
    aim(light, target)
    return light


def light_only(light, objects):
    """Makes a lamp light these objects (and their children) and nothing else in the scene."""
    group = bpy.data.collections.new(f"{light.name}-lights")
    for obj in objects:
        group.objects.link(obj)
        for child in obj.children_recursive:
            group.objects.link(child)
    light.light_linking.receiver_collection = group
    return light


def camera(scene, location, target, lens=85.0, ortho_scale=None, focus=None, fstop=2.8):
    data = bpy.data.cameras.new("camera")
    if ortho_scale is not None:
        data.type = "ORTHO"
        data.ortho_scale = ortho_scale
    else:
        data.lens = lens
    if focus is not None:
        data.dof.use_dof = True
        data.dof.focus_distance = focus
        data.dof.aperture_fstop = fstop
    cam = bpy.data.objects.new("camera", data)
    scene.collection.objects.link(cam)
    cam.location = location
    aim(cam, target)
    scene.camera = cam
    return cam
