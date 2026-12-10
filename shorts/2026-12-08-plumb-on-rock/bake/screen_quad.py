"""Prints where the phone's display lands in version 6's picture: the four corners of the screen
image (top-left, top-right, bottom-right, bottom-left, as the screen reads) in pixels, as JSON.

  blender -b --python-exit-code 1 --python bake/screen_quad.py -- <width> <height>

The display's UVs span its bounding rectangle once (lib.slab), so the screen image's corners are that
rectangle's corners: projected through version 6's camera, they place each film frame exactly.
"""

import json
import math
import os
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import cliffs  # noqa: E402
import crevice  # noqa: E402  (importing it only defines its scene's settings and helpers)
import lib  # noqa: E402
import parts  # noqa: E402


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    width, height = int(argv[0]), int(argv[1])
    scene = lib.reset_scene("quad")
    scene.render.resolution_x, scene.render.resolution_y = width, height
    blank = bpy.data.images.new("blank", 4, 4)
    blank.filepath_raw = os.path.join(bpy.app.tempdir, "quad-blank.png")
    blank.file_format = "PNG"
    blank.save()
    phone = parts.phone(blank.filepath_raw, yaw=crevice.YAW, lean=crevice.LEAN, roll=crevice.ROLL,
                        frame=parts.BLACK_TITANIUM, centred=True)
    phone.location = cliffs.PHONE_AT
    lib.camera(scene, tuple(cliffs.CAMERA), tuple(cliffs.TARGET), lens=cliffs.LENS)
    bpy.context.view_layer.update()
    display = bpy.data.objects["phone-display"]
    half_w = (parts.PHONE_W - 2 * parts.DISPLAY_INSET) / 2
    half_h = (parts.PHONE_H - 2 * parts.DISPLAY_INSET) / 2
    front = 0.003  # the display slab is 0.006 thick; its front face is half that out
    corners = []
    for x, y in ((-half_w, half_h), (half_w, half_h), (half_w, -half_h), (-half_w, -half_h)):
        view = world_to_camera_view(scene, scene.camera, display.matrix_world @ Vector((x, y, front)))
        corners.append([round(view.x * width, 3), round((1.0 - view.y) * height, 3)])
    radius = (parts.PHONE_RADIUS - parts.DISPLAY_INSET) / (2 * half_w)  # as a share of the display's width
    print("QUAD " + json.dumps({"width": width, "height": height, "corners": corners, "radius": round(radius, 5)}))


main()
