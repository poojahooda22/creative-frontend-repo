"""Lays a screen photograph (check/screen.mjs, 1179 by 2556) onto the phone in a mockup photograph.

  python bake/swap_screen.py <mockup photo> <screen png> <out png> TLx,TLy TRx,TRy BRx,BRy BLx,BLy [film dir]

The four corners are rough guesses (in the mockup's pixels) for the display's top-left, top-right,
bottom-right and bottom-left, as the phone's screen is oriented. The script finds the display's real
edges near them: along the middle of each edge it samples across the border, finds where the black
bezel turns into the lit display, fits a straight line, and intersects the four lines. The screen is
then warped onto that quadrilateral with the display's rounded corners.

Given a film directory, it also writes there what bake/mock_video.py needs to lay the screen film onto
the same photograph: plate.png (the photograph cut to even sides, as H.264 needs), matte.png (where the
screen shows: the alpha this still was laid with) and quad.json (the display's corners).

Mockup photographs from paid packs (ls.graphics and the like) are only for private drafts unless the
pack is licensed; keep them in third-party/, which git ignores.
"""

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

THRESHOLD = 70.0  # grey level between the bezel (about 20) and the display (130 and up)
CORNER_RADIUS = 165  # the display's corner radius in the screen photograph's pixels (55 points at 3x)
OVERLAP = 1.0  # px the screen reaches past the found edges, so no lit fringe of the old display shows


def grey_at(grey, xs, ys):
    """Bilinear samples of a grey image at float positions."""
    h, w = grey.shape
    xs, ys = np.clip(xs, 0, w - 1.001), np.clip(ys, 0, h - 1.001)
    x0, y0 = np.floor(xs).astype(int), np.floor(ys).astype(int)
    fx, fy = xs - x0, ys - y0
    top = grey[y0, x0] * (1 - fx) + grey[y0, x0 + 1] * fx
    bottom = grey[y0 + 1, x0] * (1 - fx) + grey[y0 + 1, x0 + 1] * fx
    return top * (1 - fy) + bottom * fy


def fit_edge(grey, a, b, centre, span, clear):
    """The display's edge near the guessed segment a-b: a line (point, direction) fitted through
    border crossings at points along `span` of a-b. Walking inwards across the border (60 px each
    way), a crossing is where the grey level rises through THRESHOLD and the next `clear` px stay
    mostly lit, as the display does; the rock outside has dark cracks beside light patches, but not
    that. Along the top edge the status bar's text and the island sit about 9 px in, so `clear` is
    smaller there."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    along = (b - a) / np.linalg.norm(b - a)
    inward = np.array([-along[1], along[0]])
    if np.dot(centre - a, inward) < 0:
        inward = -inward
    step = 0.25
    steps = np.arange(-60.0, 60.0, step)
    ahead = int(clear / step)
    found = []
    for t in np.linspace(span[0], span[1], 64):
        p = a + t * (b - a)
        profile = grey_at(grey, p[0] + steps * inward[0], p[1] + steps * inward[1])
        best = None
        for i in np.nonzero((profile[:-1] <= THRESHOLD) & (profile[1:] > THRESHOLD))[0] + 1:
            lit = np.mean(profile[i:i + ahead] > THRESHOLD) if i + ahead <= len(profile) else 0.0
            if lit >= 0.8 and (best is None or abs(steps[i]) < abs(steps[best])):
                best = i
        if best is None:
            continue
        k = steps[best - 1] + (THRESHOLD - profile[best - 1]) / (profile[best] - profile[best - 1]) * step
        found.append(p + k * inward)
    found = np.array(found)
    for _ in range(3):  # fit, drop points more than 1.5 px off the line, fit again
        if len(found) < 12:
            raise RuntimeError(f"edge near {a}-{b}: only {len(found)} consistent border points")
        centre_pt = found.mean(axis=0)
        direction = np.linalg.svd(found - centre_pt)[2][0]
        normal = np.array([-direction[1], direction[0]])
        found = found[np.abs((found - centre_pt) @ normal) < 1.5]
    if len(found) < 12:
        raise RuntimeError(f"edge near {a}-{b}: only {len(found)} consistent border points")
    centre_pt = found.mean(axis=0)
    direction = np.linalg.svd(found - centre_pt)[2][0]
    residual = np.abs((found - centre_pt) @ np.array([-direction[1], direction[0]]))
    print(f"  {len(found)} points, worst residual {residual.max():.2f} px")
    return centre_pt - OVERLAP * inward, direction, len(found)


def intersect(p1, d1, p2, d2):
    t = np.linalg.solve(np.array([d1, -d2]).T, p2 - p1)
    return p1 + t[0] * d1


def perspective_coefficients(source, target):
    """PIL's PERSPECTIVE coefficients mapping each output (target) point back to its source point."""
    rows, rhs = [], []
    for (x, y), (u, v) in zip(target, source):
        rows.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); rhs.append(u)
        rows.append([0, 0, 0, x, y, 1, -v * x, -v * y]); rhs.append(v)
    return np.linalg.solve(np.array(rows, float), np.array(rhs, float))


def main():
    photo_path, screen_path, out_path = sys.argv[1:4]
    guesses = [np.array([float(c) for c in arg.split(",")]) for arg in sys.argv[4:8]]
    photo = Image.open(photo_path).convert("RGB")
    grey = np.asarray(photo.convert("L")).astype(float)
    centre = np.mean(guesses, axis=0)
    # The middle of each edge only: the corners round off, and widgets near them can be dark.
    spans = [(0.2, 0.8), (0.15, 0.55), (0.45, 0.85), (0.25, 0.75)]
    clear = [6.0, 20.0, 20.0, 20.0]
    lines = []
    for i in range(4):
        p, d, n = fit_edge(grey, guesses[i], guesses[(i + 1) % 4], centre, spans[i], clear[i])
        lines.append((p, d))
        print(f"edge {i}: {n} border points")
    corners = [intersect(*lines[i - 1], *lines[i]) for i in range(4)]  # corner i joins edges i-1 and i
    for name, c in zip(("top-left", "top-right", "bottom-right", "bottom-left"), corners):
        print(f"{name:12s} {c[0]:8.2f} {c[1]:8.2f}")
    screen = Image.open(screen_path).convert("RGBA")
    mask = Image.new("L", screen.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, screen.width - 1, screen.height - 1], CORNER_RADIUS, fill=255)
    screen.putalpha(mask)
    # Shrink first, to about 1.5 times the size it lands at, so the warp does not alias the text.
    width = np.linalg.norm(corners[1] - corners[0])
    scale = min(1.0, 1.5 * width / screen.width)
    small = screen.resize((round(screen.width * scale), round(screen.height * scale)), Image.LANCZOS)
    source = [(0, 0), (small.width, 0), (small.width, small.height), (0, small.height)]
    coefficients = perspective_coefficients(source, [tuple(c) for c in corners])
    warped = small.transform(photo.size, Image.PERSPECTIVE, tuple(coefficients), Image.BICUBIC)
    out = photo.convert("RGBA")
    out.alpha_composite(warped)
    out.convert("RGB").save(out_path)
    print(f"wrote {out_path}")
    if len(sys.argv) > 8:
        film = Path(sys.argv[8])
        film.mkdir(parents=True, exist_ok=True)
        box = (0, 0, photo.width - photo.width % 2, photo.height - photo.height % 2)
        photo.crop(box).save(film / "plate.png")
        warped.getchannel("A").crop(box).save(film / "matte.png")
        quad = {"width": box[2], "height": box[3], "corners": [[round(float(x), 3), round(float(y), 3)] for x, y in corners]}
        (film / "quad.json").write_text(json.dumps(quad), encoding="utf-8")
        print(f"wrote plate.png, matte.png and quad.json ({box[2]}x{box[3]}) to {film}")


if __name__ == "__main__":
    main()
