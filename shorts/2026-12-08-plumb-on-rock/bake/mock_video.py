"""Lays each frame of the screen film onto the phone in a still picture of the scene, with fresh film
grain on every frame, for check/film.mjs to encode.

  python bake/mock_video.py <plate png> <matte png> <quad json> <frames dir> <out dir> [grain=0.015]

<plate png> is the scene rendered without grain (bake/crevice.py ... plate), and <matte png> the same
view with only the display lit (bake/crevice.py ... matte): white where the display shows, black where
the rock stands in front of it, with the same depth of field. <quad json> is the line
bake/screen_quad.py prints (after "QUAD "), for the size the film is made at; plate and matte are
scaled to that size once. Each frame is warped onto the display's quadrilateral and shown through the
matte, so the rock stays in front of the screen's corner. That is exact here because the screen
neither reflects nor lights anything in the scene.

For a mockup photograph instead of a render, bake/swap_screen.py with a film directory writes the
plate, matte and quad; use grain 0 there, so the film matches the still.

Each frame is shrunk first (Lanczos) to about 1.5 times the width it lands at, as swap_screen.py does
for the still: a bicubic warp straight from the 2x frames aliases the text and the slider's ticks, and
in a film the aliasing crawls as they move.
"""

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

OVERLAP = 0.6  # px the screen reaches past the display's edge, so no sliver of the still's screen shows


def perspective_coefficients(source, target):
    """PIL's PERSPECTIVE coefficients mapping each output (target) point back to its source point."""
    rows, rhs = [], []
    for (x, y), (u, v) in zip(target, source):
        rows.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); rhs.append(u)
        rows.append([0, 0, 0, x, y, 1, -v * x, -v * y]); rhs.append(v)
    return np.linalg.solve(np.array(rows, float), np.array(rhs, float))


def grown(corners, by):
    """The quadrilateral moved `by` px outwards from its centre along each corner's direction."""
    centre = corners.mean(axis=0)
    out = corners - centre
    return centre + out * (1.0 + by / np.linalg.norm(out, axis=1, keepdims=True))


def main():
    plate_path, matte_path, quad_path, frames_dir, out_dir = sys.argv[1:6]
    grain = float(sys.argv[6]) if len(sys.argv) > 6 else 0.015
    if not 0.0 <= grain < 1.0:
        raise ValueError(f"grain is a fraction of full scale in [0, 1); got {grain}")
    quad = json.loads(Path(quad_path).read_text(encoding="utf-8"))
    width, height = quad["width"], quad["height"]
    corners = grown(np.array(quad["corners"], float), OVERLAP)
    plate = Image.open(plate_path).convert("RGB").resize((width, height), Image.LANCZOS)
    matte = Image.open(matte_path).convert("L").resize((width, height), Image.LANCZOS)
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    frames = sorted(Path(frames_dir).glob("f_*.png"))
    if not frames:
        raise FileNotFoundError(f"no f_*.png frames in {frames_dir}")
    # Warp into the display's bounding box only, then paste: far less work than a full-size warp.
    left, top = np.floor(corners.min(axis=0)).astype(int) - 2
    right, bottom = np.ceil(corners.max(axis=0)).astype(int) + 2
    box = (int(left), int(top), int(right), int(bottom))
    local = corners - np.array([left, top], float)
    shows = matte.crop(box)  # where the display is seen: its rounded shape, less the rock in front
    with Image.open(frames[0]) as first:
        frame_size = first.size
    scale = min(1.0, 1.5 * float(np.linalg.norm(corners[1] - corners[0])) / frame_size[0])
    small = (round(frame_size[0] * scale), round(frame_size[1] * scale))
    source = [(0, 0), (small[0], 0), (small[0], small[1]), (0, small[1])]
    coefficients = tuple(perspective_coefficients(source, [tuple(c) for c in local]))
    print(f"frames {frame_size[0]}x{frame_size[1]} shrunk to {small[0]}x{small[1]} before the warp")
    rng = np.random.default_rng(7)
    for index, path in enumerate(frames):
        screen = Image.open(path).convert("RGB")
        if screen.size != frame_size:
            raise ValueError(f"{path.name} is {screen.size}, the first frame {frame_size}")
        if small != frame_size:
            screen = screen.resize(small, Image.LANCZOS)
        warped = screen.transform((box[2] - box[0], box[3] - box[1]), Image.PERSPECTIVE, coefficients, Image.BICUBIC)
        frame = plate.copy()
        frame.paste(warped, box[:2], shows)
        if grain > 0.0:
            pixels = np.asarray(frame).astype(np.float32)
            pixels += rng.normal(0.0, grain * 255.0, size=(height, width, 1)).astype(np.float32)
            frame = Image.fromarray(np.clip(pixels, 0, 255).astype(np.uint8))
        # Quality 97 with full-size colour (no 4:2:0), so this step is not the film's weakest.
        frame.save(out / f"m_{index:05d}.jpg", quality=97, subsampling=0)
        if index % 120 == 0:
            print(f"  frame {index} of {len(frames)}")
    print(f"{len(frames)} frames in {out}")


if __name__ == "__main__":
    main()
