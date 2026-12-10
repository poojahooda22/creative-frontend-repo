"""Turns the raw results of bake/houses.py into the files the page loads.

Run from the short's folder:  python bake/pack_assets.py <work folder>

  sky.npy              ->  src/assets/house-sky.webp   sky light on the hero model, 0..1, greyscale
  still-<home>-am.png  ->  src/assets/home-<home>-am.webp   and the same for pm, with a clear background

It also writes sheet.jpg to the work folder: every still on the page's paper colour, to look at.
"""

import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(os.path.dirname(HERE), "src", "assets")
HOMES = ("court", "stack", "gable", "patio")
PAPER = (239, 239, 235)


def main():
    work = sys.argv[1]
    os.makedirs(ASSETS, exist_ok=True)

    sky = gaussian_filter(np.load(os.path.join(work, "sky.npy")).astype(np.float64), sigma=0.6)
    # Rows come bottom-up from Blender; the file's top row must be v = 1 for glTF texture coordinates.
    pixels = np.round(np.clip(sky, 0.0, 1.0) * 255.0).astype(np.uint8)[::-1]
    target = os.path.join(ASSETS, "house-sky.webp")
    Image.fromarray(pixels, "L").save(target, quality=92, method=6)
    print(f"house-sky.webp: {pixels.shape[1]}x{pixels.shape[0]}  {os.path.getsize(target) / 1024:.0f} kB")

    tiles = []
    for home in HOMES:
        for label in ("am", "pm"):
            image = Image.open(os.path.join(work, f"still-{home}-{label}.png")).convert("RGBA")
            target = os.path.join(ASSETS, f"home-{home}-{label}.webp")
            image.save(target, quality=88, method=6)
            print(f"home-{home}-{label}.webp: {image.size[0]}x{image.size[1]}  {os.path.getsize(target) / 1024:.0f} kB")
            flat = Image.new("RGBA", image.size, (*PAPER, 255))
            flat.alpha_composite(image)
            tiles.append(flat.convert("RGB").resize((image.size[0] // 2, image.size[1] // 2), Image.LANCZOS))
    width, height = tiles[0].size
    sheet = Image.new("RGB", (width * 4, height * 2), PAPER)
    for index, tile in enumerate(tiles):
        # Mornings on the top row, evenings below, one column per home.
        sheet.paste(tile, ((index // 2) * width, (index % 2) * height))
    sheet.save(os.path.join(work, "sheet.jpg"), quality=86)


main()
