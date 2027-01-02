"""
Pre-renders the Sangeet stage-light beams (one picture per colour) into src/assets/patrika/disco/.

Each beam used to be a conic gradient faded by a CSS mask; eight masked layers had to be
recomposited on every frame. As plain pictures they cost nothing to move. The geometry
matches the old CSS: a 14-degree cone hanging from the top centre, full strength in its
middle 5 degrees, fading out from 8% to 80% of its length. Colours from constants/theme.js.

    python scripts/build-disco-beams.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path('src/assets/patrika/disco')
W, H = 300, 511  # the beam box (120cqw x 115cqh) at the artwork's usual proportions
COLOURS = [(255, 46, 160, 0.30), (0, 200, 255, 0.28), (150, 80, 255, 0.28), (255, 196, 40, 0.32)]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    y, x = np.mgrid[0:H, 0:W].astype(float)
    dx, dy = x + 0.5 - W / 2, y + 0.5
    off = np.degrees(np.arctan2(dx, dy))  # 0 = straight down
    cone = np.clip((7 - np.abs(off)) / 4.5, 0, 1)  # full within 2.5 degrees, gone at 7
    t = y / H
    fade = np.clip((0.80 - t) / (0.80 - 0.08), 0, 1)
    strength = cone * fade
    for i, (r, g, b, a) in enumerate(COLOURS):
        img = np.zeros((H, W, 4), np.uint8)
        img[..., 0], img[..., 1], img[..., 2] = r, g, b
        img[..., 3] = np.round(strength * a * 255).astype(np.uint8)
        Image.fromarray(img).save(OUT / f'beam-{i}.webp', quality=85, alpha_quality=90, method=6)
        print(f'beam-{i}.webp')


if __name__ == '__main__':
    main()
