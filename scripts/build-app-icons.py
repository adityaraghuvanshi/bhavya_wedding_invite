"""
Home-screen icons (Add to Home Screen on iPhone / Android, installed app) cut from the
welcome page's artwork: the couple beneath the domed pavilion.

Reads  src/assets/patrika/page-01-welcome.jpg
Writes public/icons/icon-192.png, icon-512.png       (any purpose)
       public/icons/icon-maskable-512.png             (Android adaptive icons: art inside the safe circle)
       public/icons/apple-touch-icon.png  (180 px)    (iOS rounds the corners itself)
    python scripts/build-app-icons.py
"""
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'src' / 'assets' / 'patrika' / 'page-01-welcome.jpg'
OUT = ROOT / 'public' / 'icons'
# The square around the pavilion and the couple, as fractions of the artwork.
CROP = (0.17, 0.60, 0.83, 0.97)  # left, top, right, bottom (width 0.66 x height 0.37 ≈ square)

OUT.mkdir(parents=True, exist_ok=True)
art = Image.open(SRC).convert('RGB')
w, h = art.size
l, t, r, b = CROP
side = round(min((r - l) * w, (b - t) * h))
cx, cy = (l + r) / 2 * w, (t + b) / 2 * h
square = art.crop((round(cx - side / 2), round(cy - side / 2), round(cx - side / 2) + side, round(cy - side / 2) + side))


def save(img, size, name):
    out = img.resize((size, size), Image.LANCZOS)
    if size > side:  # upscaled: a touch of sharpening keeps the lines crisp
        out = out.filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2))
    out.save(OUT / name, 'PNG', optimize=True)
    print(name, out.size, f'{(OUT / name).stat().st_size / 1024:.0f} KB')


save(square, 192, 'icon-192.png')
save(square, 512, 'icon-512.png')
save(square, 180, 'apple-touch-icon.png')

# Maskable: Android may cut the icon to a circle; keep the art inside the middle 80%.
# The padding is the artwork itself, enlarged and blurred, so no seam shows.
big = side * 5 // 4
pad = square.resize((big, big), Image.LANCZOS).filter(ImageFilter.GaussianBlur(side / 40))
mask = Image.new('L', (side, side), 0)
inset = side // 24
mask.paste(255, (inset, inset, side - inset, side - inset))
pad.paste(square, ((big - side) // 2, (big - side) // 2), mask.filter(ImageFilter.GaussianBlur(inset / 2)))
save(pad, 512, 'icon-maskable-512.png')
