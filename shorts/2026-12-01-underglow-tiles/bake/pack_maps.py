"""Packs the raw light arrays from blender_bake.py into the four textures the page loads.

Run from the short's folder:  python bake/pack_maps.py <work folder>

Each texture carries one formation per colour channel (red, green, blue = formation 0, 1, 2):

  tiles-ambient.png  soft key and sky light on the tiles, stored as sqrt(light / scale)
  tiles-glow.png     light from the strips on the tiles, per unit of strip brightness, sqrt-encoded
  floor-shade.png    how much darker the floor is than open floor, 0..1, stored as is
  floor-glow.png     light from the strips on the floor, per unit of strip brightness, sqrt-encoded

The scales are written to src/assets/bake.json. A sheet of all maps goes to the work folder.
"""

import json
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(os.path.dirname(HERE), "src", "assets")
FORMATIONS = 3
FLOOR_SIZE = 9.0
ATLAS = {"columns": 3, "rows": 2}


def load(work, name):
    # Rows run from the bottom up, as Blender stores them. A light blur removes sampling noise.
    return gaussian_filter(np.load(os.path.join(work, name)).astype(np.float64), sigma=0.8)


def encode_sqrt(layers, scale):
    stacked = np.stack([np.sqrt(np.clip(layer / scale, 0.0, 1.0)) for layer in layers], axis=-1)
    return np.round(stacked * 255.0).astype(np.uint8)


def encode_linear(layers):
    stacked = np.stack([np.clip(layer, 0.0, 1.0) for layer in layers], axis=-1)
    return np.round(stacked * 255.0).astype(np.uint8)


def save(pixels, name):
    # Flip so the top row of the file is v = 1, the way glTF texture coordinates expect it.
    path = os.path.join(ASSETS, name)
    Image.fromarray(pixels[::-1], "RGB").save(path, optimize=True)
    print(f"{name}: {pixels.shape[1]}x{pixels.shape[0]}  {os.path.getsize(path) / 1024:.0f} kB")


def main():
    work = sys.argv[1]
    os.makedirs(ASSETS, exist_ok=True)
    tile_ambient = [load(work, f"tiles-ambient-{i}.npy") for i in range(FORMATIONS)]
    tile_glow = [load(work, f"tiles-glow-{i}.npy") for i in range(FORMATIONS)]
    floor_ambient = [load(work, f"floor-ambient-{i}.npy") for i in range(FORMATIONS)]
    floor_glow = [load(work, f"floor-glow-{i}.npy") for i in range(FORMATIONS)]
    floor_open = load(work, "floor-open.npy")

    lit = np.concatenate([layer[layer > 1e-4] for layer in tile_ambient])
    ambient_scale = float(np.percentile(lit, 99.8) * 1.05)
    tile_glow_scale = float(max(layer.max() for layer in tile_glow))
    floor_glow_scale = float(max(layer.max() for layer in floor_glow))
    floor_shade = [layer / np.maximum(floor_open, 1e-6) for layer in floor_ambient]

    save(encode_sqrt(tile_ambient, ambient_scale), "tiles-ambient.png")
    save(encode_sqrt(tile_glow, tile_glow_scale), "tiles-glow.png")
    save(encode_linear(floor_shade), "floor-shade.png")
    save(encode_sqrt(floor_glow, floor_glow_scale), "floor-glow.png")

    manifest = {
        "floorSize": FLOOR_SIZE,
        "atlas": ATLAS,
        "tileAmbientScale": round(ambient_scale, 5),
        "tileGlowScale": round(tile_glow_scale, 5),
        "floorGlowScale": round(floor_glow_scale, 5),
        # Light on open floor, to relate the baked tile light to the page's own floor light.
        "openFloorLight": round(float(np.median(floor_open)), 5),
    }
    with open(os.path.join(ASSETS, "bake.json"), "w", encoding="utf-8") as handle:
        json.dump(manifest, handle, indent=2)
        handle.write("\n")
    print("bake.json:", manifest)
    print(
        "tile ambient percentiles (lit texels) 5/50/95:",
        [round(float(v), 3) for v in np.percentile(lit, [5, 50, 95])],
    )
    print("floor shade min per formation:", [round(float(layer.min()), 3) for layer in floor_shade])

    # One sheet to look at: formation 0 of each map, top row tiles, bottom row floor.
    def gray(layer, scale):
        return np.round(np.clip(layer / scale, 0, 1) ** 0.5 * 255).astype(np.uint8)[::-1]

    top = np.concatenate([gray(tile_ambient[0], ambient_scale), gray(tile_glow[0], tile_glow_scale * 0.25)], axis=1)
    bottom = np.concatenate([gray(floor_shade[0], 1.0), gray(floor_glow[0], floor_glow_scale * 0.1)], axis=1)
    width = min(top.shape[1], bottom.shape[1])
    sheet = np.concatenate([top[:, :width], bottom[:, :width]], axis=0)
    Image.fromarray(sheet, "L").resize((sheet.shape[1] // 2, sheet.shape[0] // 2), Image.LANCZOS).save(
        os.path.join(work, "sheet.png")
    )


main()
