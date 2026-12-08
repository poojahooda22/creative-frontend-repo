"""Turns the raw renders in the work folder into the images the page loads.

  python bake/pack.py <work folder> art
  python bake/pack.py <work folder> clay
  python bake/pack.py <work folder> scenes
  python bake/pack.py <work folder> hero
  python bake/pack.py <work folder> responsive

Each job names a render, an optional crop (left, top, right, bottom as fractions of the picture),
the width to save at and the WebP quality. Jobs whose render is missing are reported, not skipped
silently.

The responsive job saves each large picture at several widths, which src/ui/pictures.ts offers to
the browser as a srcset: a phone downloads and decodes the size it draws, a 4K screen gets a
picture pixel for every screen pixel.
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
        # The two wide tiles span a tablet's width, so these keep their full render width.
        ("clay/clay-studio-final.png", FULL, 1876, 86, "clay/studio.webp"),
        ("clay/clay-helper-final.png", FULL, 1876, 86, "clay/helper.webp"),
        ("clay/clay-insight-final.png", FULL, 728, 86, "clay/insight.webp"),
    ],
    # The two wide scene pictures are in the responsive job.
    "scenes": [
        ("scenes/planned-final.png", FULL, 1100, 82, "scenes/planned.webp"),
        ("scenes/people-final.png", FULL, 900, 82, "scenes/people.webp"),
    ],
}

# Upright and square screens see only the middle of the two wide scene pictures. These crops are the
# middle 45% of their width at full height, at the render's full resolution; wall.css, waitlist.css
# and bento.css draw them in a box of that share of the picture.
UPRIGHT = (0.275, 0.0, 0.725, 1.0)

RESPONSIVE = [
    # (render, crop, widths to save at, quality, destination with {w} for the width)
    # 4800 is two pixels per unit of the 2400-unit picture: a 4K screen at full size needs about that.
    ("scenes/wall-final.png", FULL, (1200, 1800, 2400, 3600, 4800), 82, "scenes/wall-{w}.webp"),
    ("scenes/wait-final.png", FULL, (1200, 1800, 2400, 3600, 4800), 82, "scenes/wait-{w}.webp"),
    # 1620 is the largest a phone is given (PHONE_MAX in src/ui/pictures.tsx); 2160 is for tablets.
    ("scenes/wall-final.png", UPRIGHT, (1080, 1620, 2160), 82, "scenes/wall-upright-{w}.webp"),
    ("scenes/wait-final.png", UPRIGHT, (1080, 1620, 2160), 82, "scenes/wait-upright-{w}.webp"),
    # The hero's settled fan, the pair in its corner and the cards hanging over the sign-up.
    ("hero/fan.png", FULL, (1400, 2100, 2800), 90, "hero/fan-{w}.webp"),
    ("hero/corner.png", FULL, (1000, 1400, 2000, 2800), 90, "hero/corner-{w}.webp"),
    ("hero/hang.png", FULL, (1000, 1400, 2000, 2800), 90, "hero/hang-{w}.webp"),
]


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
    """The card fly-in: small frames for the blurred flight, as bake/cards.py names them. (The
    large stills of the settled fan, the corner pair and the hanging cards are in the responsive
    job.)"""
    frames = sorted((work / "hero").glob("fly_*.png"))
    if not frames:
        raise SystemExit(f"no fly_*.png frames in {work / 'hero'}")
    total = 0
    for index, path in enumerate(frames, start=1):
        target, _ = save(Image.open(path), FULL, 720, 78, f"hero/f_{index:03d}.webp")
        total += target.stat().st_size
    print(f"hero: {len(frames)} frames, {total / 1024:.0f} kB")


def pack_responsive(work):
    missing = [str(work / render) for render, *_ in RESPONSIVE if not (work / render).exists()]
    if missing:
        raise SystemExit("missing renders:\n  " + "\n  ".join(missing))
    for render, crop, widths, quality, destination in RESPONSIVE:
        with Image.open(work / render) as image:
            left, _, right, _ = crop
            available = round((right - left) * image.width)
            for width in widths:
                # A size larger than the render would only be the render enlarged.
                if width > available:
                    raise SystemExit(f"{render}: {width} wide asked for, the crop has {available}")
                target, size = save(image, crop, width, quality, destination.format(w=width))
                print(f"{target.relative_to(ASSETS).as_posix()} {size[0]}x{size[1]} {target.stat().st_size / 1024:.0f} kB")


def main():
    work, job = Path(sys.argv[1]), sys.argv[2]
    if job == "hero":
        pack_hero(work)
        return
    if job == "responsive":
        pack_responsive(work)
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
