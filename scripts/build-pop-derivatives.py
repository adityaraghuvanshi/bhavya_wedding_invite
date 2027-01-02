"""
Bakes the 3D cut-outs' shadow and sheen mask into small images (run after build-motion-layers.py).

For every pop-out layer (couple, peacock, lotus, prop) in src/assets/patrika/layers/layers.json:
  <name>-shadow.webp  the figure's silhouette, black and pre-blurred, at half size, with a
                      margin for the blur (recorded in pop-shadows.json)
  <name>-mask.webp    the figure's outline (alpha only), at half size, for the light sheen

Drawing these live (a blur filter over a full copy of the figure, and the full figure as a
mask) made the browser re-decode and redraw them on every page turn; baked, they cost a
small picture each.

    python scripts/build-pop-derivatives.py
"""
import json
from pathlib import Path

from PIL import Image, ImageFilter

LAYERS = Path('src/assets/patrika/layers')
POP_KINDS = {'couple', 'peacock', 'lotus', 'prop'}
SCALE = 0.5            # both are soft: half size is plenty
BLUR_SHARE = 0.017     # shadow blur radius, as a share of the figure's displayed width


def main():
    manifest = json.loads((LAYERS / 'layers.json').read_text(encoding='utf-8'))
    margins = {}
    for page in manifest.values():
        for layer in page['layers']:
            if layer['kind'] not in POP_KINDS:
                continue
            src = LAYERS / layer['src']
            stem = src.name[: -len(src.suffix)]
            figure = Image.open(src).convert('RGBA')
            w, h = figure.size
            small = figure.resize((max(1, round(w * SCALE)), max(1, round(h * SCALE))), Image.LANCZOS)
            alpha = small.getchannel('A')

            radius = max(1.0, small.width * BLUR_SHARE)
            pad = int(radius * 3)
            # The blur spills past the figure's box (as a live CSS blur does), so the shadow
            # picture is larger by `pad` on every side; the page places it with that margin.
            padded = Image.new('L', (small.width + 2 * pad, small.height + 2 * pad), 0)
            padded.paste(alpha, (pad, pad))
            soft = padded.filter(ImageFilter.GaussianBlur(radius))
            shadow = Image.new('RGBA', soft.size, (0, 0, 0, 0))
            shadow.putalpha(soft)
            shadow.save(LAYERS / f'{stem}-shadow.webp', quality=70, alpha_quality=70, method=6)
            margins[stem] = {'x': round(100 * pad / small.width, 3), 'y': round(100 * pad / small.height, 3)}

            mask = Image.new('RGBA', small.size, (255, 255, 255, 0))
            mask.putalpha(alpha)
            mask.save(LAYERS / f'{stem}-mask.webp', quality=60, alpha_quality=80, method=6)
            print(f'{stem}: shadow + mask {small.size}')
    # How far each shadow picture reaches past its figure's box (% of the box), for the page.
    (LAYERS / 'pop-shadows.json').write_text(json.dumps(margins, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
