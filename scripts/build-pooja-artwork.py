"""
Makes the Panchkalyanak Pooja page artwork from the pooja background
("Luxury Blank Indian Wedding Invitation Template ... .jpg", 736 x 1104, 2:3).

Every other page is 9:16 (736 x 1308 or 675 x 1200), so the background is made taller by
stretching two bands of plain paper in its open middle (between the hanging garlands and
the side flourishes, and between those and the lamps): only cream paper and the straight
gold border lines run through them, so nothing drawn is distorted.

It is also upscaled with AI super-resolution (Real-ESRGAN, as build-hires-artwork.py), so
the 3D cut-outs (lamps, kalash, lotuses, bells, garlands; see build-motion-layers.py PARTS)
are cut from a sharp 2x copy.

Writes
    src/assets/patrika/page-07-pooja.jpg          the page, 736 x 1308 (flat artwork)
    src/assets/patrika/hires/page-07-pooja@2x.jpg the page at 2x, 1472 x 2616 (cut-out source)

    python scripts/build-pooja-artwork.py --esrgan path/to/realesrgan-ncnn-vulkan.exe
then
    python scripts/build-motion-layers.py --only=page-07-pooja
    python scripts/build-pop-derivatives.py
    python scripts/build-artwork-previews.py
"""
import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'src' / 'assets' / 'patrika'
SOURCE = ART / 'Luxury Blank Indian Wedding Invitation Template _ Elegant Gold & Ivory Design.jpg'
NAME = 'page-07-pooja'
TARGET_H = 1308  # 9:16 at the source's 736 px width
# Plain paper bands (source rows, 1x) and how many rows each gains: +204 in all.
BANDS = [((385, 520), 80), ((575, 790), 124)]
COLOUR_SIGMA = 6  # as build-hires-artwork.py: the upscaler sharpens, the original keeps the colours


def stretch(img, scale):
    """Rows of the bands stretched (smoothly: a resize, never a repeat) to the new height."""
    parts, at = [], 0
    for (y0, y1), grow in BANDS:
        y0, y1, grow = y0 * scale, y1 * scale, grow * scale
        parts.append(img[at:y0])
        parts.append(cv2.resize(img[y0:y1], (img.shape[1], y1 - y0 + grow), interpolation=cv2.INTER_CUBIC))
        at = y1
    parts.append(img[at:])
    return np.concatenate(parts, axis=0)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--esrgan', required=True, help='path to realesrgan-ncnn-vulkan(.exe)')
    args = parser.parse_args()
    esrgan = Path(args.esrgan).resolve()
    if not esrgan.exists():
        sys.exit(f'Real-ESRGAN not found: {esrgan}')

    src = cv2.imread(str(SOURCE), cv2.IMREAD_COLOR)
    h, w = src.shape[:2]
    if h + sum(g for _, g in BANDS) != TARGET_H:
        sys.exit(f'unexpected source size {w}x{h}')
    with tempfile.TemporaryDirectory() as tmp:
        inp, up = Path(tmp) / 'in.png', Path(tmp) / 'x4.png'
        cv2.imwrite(str(inp), src)
        subprocess.run([str(esrgan), '-i', str(inp), '-o', str(up), '-n', 'realesrgan-x4plus', '-s', '4'],
                       check=True, cwd=esrgan.parent, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        x4 = cv2.imread(str(up), cv2.IMREAD_COLOR)

    size2 = (w * 2, h * 2)
    up2 = cv2.resize(x4, size2, interpolation=cv2.INTER_AREA).astype(np.float32)
    orig2 = cv2.resize(src, size2, interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
    blur = lambda im: cv2.GaussianBlur(im, (0, 0), COLOUR_SIGMA)
    hires = np.clip(up2 - blur(up2) + blur(orig2) + 0.5, 0, 255).astype(np.uint8)

    page2 = stretch(hires, 2)
    page1 = cv2.resize(page2, (w, TARGET_H), interpolation=cv2.INTER_AREA)
    (ART / 'hires').mkdir(exist_ok=True)
    cv2.imwrite(str(ART / 'hires' / f'{NAME}@2x.jpg'), page2, [cv2.IMWRITE_JPEG_QUALITY, 95])
    cv2.imwrite(str(ART / f'{NAME}.jpg'), page1, [cv2.IMWRITE_JPEG_QUALITY, 90])
    print(f'{NAME}.jpg {page1.shape[1]}x{page1.shape[0]}, hires/{NAME}@2x.jpg {page2.shape[1]}x{page2.shape[0]}')


if __name__ == '__main__':
    main()
