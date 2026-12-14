"""
Tiny blurred previews of each page's artwork, shown the instant a page appears while the
real picture is still downloading (so a fast swipe never lands on an empty page).

Reads  src/assets/patrika/page-*.jpg
Writes src/assets/patrika/previews.json   { "page-01-welcome": "data:image/webp;base64,…", … }

Each preview is a 24 px wide WebP of a few hundred bytes, inlined into the app's code; the
browser blurs it back up to page size. Re-run after replacing any page artwork:
    python scripts/build-artwork-previews.py
"""
import base64
import io
import json
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'src' / 'assets' / 'patrika'
WIDTH = 24
QUALITY = 45

previews = {}
for path in sorted(ART.glob('page-*.jpg')):
    with Image.open(path) as img:
        img = img.convert('RGB')
        height = round(img.height * WIDTH / img.width)
        # A light blur before shrinking keeps the colours smooth instead of noisy.
        small = img.filter(ImageFilter.GaussianBlur(img.width / WIDTH / 2)).resize((WIDTH, height), Image.LANCZOS)
        buf = io.BytesIO()
        small.save(buf, 'WEBP', quality=QUALITY, method=6)
    previews[path.stem] = 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode('ascii')

out = ART / 'previews.json'
out.write_text(json.dumps(previews, indent=2) + '\n', encoding='utf-8')
total = sum(len(v) for v in previews.values())
print(f'{len(previews)} previews, {total / 1024:.1f} KB in all -> {out.relative_to(ROOT)}')
