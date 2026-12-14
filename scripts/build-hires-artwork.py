"""
Sharper page backgrounds for iPads and high-resolution phone screens.

The page artwork exists only at about 675-736 px wide; on an iPad (and on 3x phones) it is
drawn 2-2.5 times larger than that, so it looks soft. This makes a 2x copy of each layer
base (the page with its moving parts painted out, which is what guests see) with AI
super-resolution (Real-ESRGAN): edges and brush strokes are redrawn crisply instead of
blurred. It cannot invent detail the artist never drew; for that, ask for 2x exports.

Reads  src/assets/patrika/layers/*-base.jpg
Writes src/assets/patrika/layers/*-base@2x.webp   (served via srcset; see artworkLayers.js)

Needs the portable Real-ESRGAN (realesrgan-ncnn-vulkan, runs on the graphics card):
    https://github.com/xinntao/Real-ESRGAN/releases  (realesrgan-ncnn-vulkan-*-windows.zip)
    python scripts/build-hires-artwork.py --esrgan path/to/realesrgan-ncnn-vulkan.exe
        [--model realesrgan-x4plus] [--only page-07] [--quality 82]
The 3D cut-outs need nothing: they are already rendered at 2x or more from their sources.
"""
import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
LAYERS = ROOT / 'src' / 'assets' / 'patrika' / 'layers'
# Colour lock: everything coarser than this (px, at 2x) is taken from the original, so the
# upscaler can sharpen lines but never shift colours (the 1x flat page shows first, then the
# base appears over it: any colour change would be visible).
COLOUR_SIGMA = 6
# Paper grain the upscaler smooths away, put back from the original: page -> strength.
GRAIN = {'page-01-welcome': 1.0}
GRAIN_SIGMA = 3


def blur(img, sigma):
    return cv2.GaussianBlur(img, (0, 0), sigma)


def finish(original_2x, upscaled, grain):
    """Upscaler's fine detail on top of the original's colours (and, optionally, its grain)."""
    orig = original_2x.astype(np.float32)
    up = upscaled.astype(np.float32)
    out = up - blur(up, COLOUR_SIGMA) + blur(orig, COLOUR_SIGMA)
    if grain:
        texture = orig - blur(orig, GRAIN_SIGMA)
        out = out - (up - blur(up, GRAIN_SIGMA)) * grain + texture * grain
    return np.clip(out + 0.5, 0, 255).astype(np.uint8)

parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
parser.add_argument('--esrgan', required=True, help='path to realesrgan-ncnn-vulkan(.exe)')
# realesrgan-x4plus keeps watercolour texture and paper grain; the -anime model flattens them.
parser.add_argument('--model', default='realesrgan-x4plus')
parser.add_argument('--only', default='', help='only bases whose name contains this')
parser.add_argument('--quality', type=int, default=82, help='WebP quality of the 2x copies')
args = parser.parse_args()

esrgan = Path(args.esrgan).resolve()
if not esrgan.exists():
    sys.exit(f'Real-ESRGAN not found: {esrgan}')

bases = [p for p in sorted(LAYERS.glob('*-base.jpg')) if args.only in p.name]
with tempfile.TemporaryDirectory() as tmp:
    for base in bases:
        up = Path(tmp) / f'{base.stem}-x4.png'
        # Upscale 4x (the models are trained for 4x), then shrink to exactly 2x: cleaner than a 2x model.
        subprocess.run([str(esrgan), '-i', str(base), '-o', str(up), '-n', args.model, '-s', '4'],
                       check=True, cwd=esrgan.parent, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        with Image.open(base) as src, Image.open(up) as big:
            size = (src.width * 2, src.height * 2)
            upscaled = np.asarray(big.convert('RGB').resize(size, Image.LANCZOS))
            original = np.asarray(src.convert('RGB').resize(size, Image.LANCZOS))
        page = base.stem.removesuffix('-base')
        out = Image.fromarray(finish(original, upscaled, GRAIN.get(page, 0)))
        dest = base.with_name(f'{base.stem}@2x.webp')
        out.save(dest, 'WEBP', quality=args.quality, method=6)
        print(f'{dest.name}  {out.width}x{out.height}  {dest.stat().st_size / 1024:.0f} KB')
