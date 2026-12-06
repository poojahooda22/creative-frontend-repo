"""Turns the raw renders in the work folder into the images the page loads.

  python bake/pack.py <work folder> art
  python bake/pack.py <work folder> clay
  python bake/pack.py <work folder> scenes
  python bake/pack.py <work folder> hero

Each job names a render, an optional crop (left, top, right, bottom as fractions of the picture),
the width to save at and the WebP quality. Jobs whose render is missing are reported, not skipped
silently.
"""

import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ASSETS = HERE.parent / "src" / "assets"

FULL = (0.0, 0.0, 1.0, 1.0)

JOBS = {
    "art": [
        # (render, crop, saved width, quality, destination under src/assets)
        ("art/art-ring-final.png", FULL, 2234, 88, "art/ring.webp"),
        ("art/art-bars-final.png", FULL, 1050, 90, "art/bars.webp"),
        ("art/art-stripes-final.png", FULL, 800, 84, "art/stripes.webp"),
        ("art/art-cubes-final.png", FULL, 1000, 86, "art/cubes.webp"),
        ("art/art-window-final.png", FULL, 450, 86, "art/window.webp"),
        ("art/art-sheets-final.png", FULL, 900, 84, "art/sheets.webp"),
        ("art/art-stairs-final.png", FULL, 800, 86, "art/stairs.webp"),
        ("art/art-coin-final.png", FULL, 1600, 88, "art/coin.webp"),
        ("art/art-disc-final.png", FULL, 1200, 84, "art/disc.webp"),
        ("art/art-slabs-final.png", FULL, 1200, 84, "art/slabs.webp"),
        ("art/art-stats-final.png", FULL, 900, 84, "art/stats.webp"),
    ],
    # The clay pictures (bake/clay.py): card artwork at 1400 parts across a card, its own width elsewhere.
    "clay": [
        ("clay/clay-bars-final.png", FULL, 660, 86, "clay/bars.webp"),
        ("clay/clay-ring-final.png", FULL, 1400, 86, "clay/ring.webp"),
        ("clay/clay-cubes-final.png", FULL, 1400, 86, "clay/cubes.webp"),
        ("clay/clay-sheets-final.png", FULL, 1400, 86, "clay/sheets.webp"),
        ("clay/clay-blocks-final.png", FULL, 1400, 86, "clay/blocks.webp"),
        ("clay/clay-blush-final.png", FULL, 1400, 86, "clay/blush.webp"),
        ("clay/clay-pill-final.png", FULL, 800, 86, "clay/pill.webp"),
        ("clay/clay-capsule-right-final.png", FULL, 2400, 86, "clay/capsule-right.webp"),
        ("clay/clay-capsule-left-final.png", FULL, 1620, 86, "clay/capsule-left.webp"),
        ("clay/clay-partners-final.png", FULL, 714, 86, "clay/partners.webp"),
        ("clay/clay-studio-final.png", FULL, 1000, 86, "clay/studio.webp"),
        ("clay/clay-helper-final.png", FULL, 1000, 86, "clay/helper.webp"),
        ("clay/clay-insight-final.png", FULL, 728, 86, "clay/insight.webp"),
    ],
    "scenes": [
        ("scenes/wall-final.png", FULL, 2400, 82, "scenes/wall.webp"),
        ("scenes/wait-final.png", FULL, 2400, 82, "scenes/wait.webp"),
        ("scenes/planned-final.png", FULL, 720, 82, "scenes/planned.webp"),
        ("scenes/people-final.png", FULL, 900, 82, "scenes/people.webp"),
    ],
}


def save(image, crop, width, quality, destination):
    left, top, right, bottom = crop
    box = (round(left * image.width), round(top * image.height), round(right * image.width), round(bottom * image.height))
    piece = image.crop(box)
    if piece.width > width:
        piece = piece.resize((width, round(width * piece.height / piece.width)), Image.LANCZOS)
    target = ASSETS / destination
    target.parent.mkdir(parents=True, exist_ok=True)
    piece.save(target, "WEBP", quality=quality, method=6)
    return target, piece.size


def pack_hero(work):
    """The card fly-in: small frames for the blurred flight, then large stills of the settled fan,
    the pair in the corner and the hanging cards, as bake/cards.py names them."""
    frames = sorted((work / "hero").glob("fly_*.png"))
    if not frames:
        raise SystemExit(f"no fly_*.png frames in {work / 'hero'}")
    total = 0
    for index, path in enumerate(frames, start=1):
        target, _ = save(Image.open(path), FULL, 720, 78, f"hero/f_{index:03d}.webp")
        total += target.stat().st_size
    print(f"hero: {len(frames)} frames, {total / 1024:.0f} kB")
    for name, width in (("fan", 2800), ("corner", 2000), ("hang", 2000)):
        source = work / "hero" / f"{name}.png"
        if not source.exists():
            raise SystemExit(f"missing {source}")
        target, size = save(Image.open(source), FULL, width, 90, f"hero/{name}.webp")
        print(f"hero/{name}.webp {size[0]}x{size[1]} {target.stat().st_size / 1024:.0f} kB")


def main():
    work, job = Path(sys.argv[1]), sys.argv[2]
    if job == "hero":
        pack_hero(work)
        return
    missing = []
    for render, crop, width, quality, destination in JOBS[job]:
        source = work / render
        if not source.exists():
            missing.append(str(source))
            continue
        target, size = save(Image.open(source), crop, width, quality, destination)
        print(f"{destination} {size[0]}x{size[1]} {target.stat().st_size / 1024:.0f} kB")
    if missing:
        raise SystemExit("missing renders:\n  " + "\n  ".join(missing))


main()
