"""Compares a live screenshot with a Blender still of the same model, camera and hour.

usage: compare.py <live png> <blender png> [sheet to write]
Prints the mean linear colour of the same regions in both, and the ratio of their brightness.
"""
import sys

import numpy as np
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
PAPER = np.array([239, 239, 235], dtype=np.float64) / 255.0

# Regions as (name, x0, y0, x1, y1) in pixels of the 1120 x 900 frame.
REGIONS = [
    ("board, front right", 640, 660, 700, 690),
    ("board, front left", 300, 600, 350, 625),
    ("wing roof", 250, 330, 330, 360),
    ("wing west wall", 222, 395, 252, 440),
    ("west window", 185, 420, 215, 470),
    ("wing south wall", 330, 470, 370, 510),
    ("deck", 600, 520, 660, 545),
    ("water", 820, 560, 880, 580),
    ("table shadow", 60, 470, 110, 500),
]


def to_linear(rgb):
    return np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)


def load(path):
    image = np.asarray(Image.open(path).convert("RGBA"), dtype=np.float64) / 255.0
    alpha = image[:, :, 3:4]
    # Put transparent renders on the page's paper colour, as the page does.
    return image[:, :, :3] * alpha + PAPER * (1.0 - alpha)


def show(values):
    return " ".join(f"{value:.3f}" for value in values)


live, still = load(sys.argv[1]), load(sys.argv[2])
print("sizes", live.shape[:2], still.shape[:2])
print(f"{'region':22s} {'live rgb':>20s} {'blender rgb':>20s} {'live/blender':>12s}")
for name, x0, y0, x1, y1 in REGIONS:
    a = to_linear(live[y0:y1, x0:x1].reshape(-1, 3)).mean(axis=0)
    b = to_linear(still[y0:y1, x0:x1].reshape(-1, 3)).mean(axis=0)
    print(f"{name:22s} {show(a):>20s} {show(b):>20s} {a.mean() / max(b.mean(), 1e-6):12.2f}")

if len(sys.argv) > 3:
    both = np.concatenate([live, still], axis=1)
    red = (1.0, 0.0, 0.0)
    for name, x0, y0, x1, y1 in REGIONS:
        for offset in (0, live.shape[1]):
            both[y0:y1, x0 + offset] = red
            both[y0:y1, x1 + offset] = red
            both[y0, x0 + offset : x1 + offset] = red
            both[y1, x0 + offset : x1 + offset] = red
    sheet = Image.fromarray(np.round(both * 255).astype(np.uint8))
    sheet.resize((1400, 562), Image.LANCZOS).save(sys.argv[3], quality=88)
