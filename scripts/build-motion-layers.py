"""
Builds the layered artwork used for the 3D pop-out couples, swaying lanterns and
moving peacock tails.

    python scripts/build-motion-layers.py            # needs: pip install opencv-python-headless numpy pillow
    python scripts/build-motion-layers.py --debug    # also writes mask previews to scripts/.layer-debug/

Inputs  (src/assets/patrika/):
    page-XX-*.jpg                      the flat page artwork
    Gemini_Generated_Image_*.png       transparent cut-outs of the couples (see CUTOUTS)

Outputs (src/assets/patrika/layers/):
    <page>-base.jpg      the page with every moving part painted out (inpainted), so a
                         layer that tilts or sways only ever uncovers background, never a
                         doubled copy of itself
    <page>-<layer>.webp  each moving part as a transparent image
    layers.json          where each layer sits, as % of the page artwork, and its pivot

The cut-outs are re-drawn versions of the couples, so each one is located on its page
by masked multi-scale template matching rather than by hand.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'src' / 'assets' / 'patrika'
OUT = ART / 'layers'
DEBUG = ROOT / 'scripts' / '.layer-debug'
DEBUG_ON = '--debug' in sys.argv

# Couple cut-out per page. `watermarks`: (x, y) centres, in cut-out pixels, of stray
# generator marks to erase.
CUTOUTS = {
    'page-01-welcome': {'file': 'Gemini_Generated_Image_xyx4yxyx4yxyx4yx.png', 'watermarks': []},
    'page-02-sangeet': {'file': 'Gemini_Generated_Image_xyx4yxyx4yxyx4yx (1).png', 'watermarks': [(636, 1222)]},
    'page-03-celebration': {'file': 'Gemini_Generated_Image_xyx4yxyx4yxyx4yx (2).png', 'watermarks': []},
    'page-04-engagement': {'file': 'Gemini_Generated_Image_xyx4yxyx4yxyx4yx (3).png', 'watermarks': [(1222, 636)]},
}
CUTOUT_SCALE = 2.0  # cut-outs are exported at 2x page resolution for sharp retina screens

# Hanging lanterns on the Haldi page: string x, first y below the garland, body box.
LANTERNS = {
    'page-05-haldi': [
        {'x': 90, 'top': 60, 'box': (64, 245, 116, 330)},
        {'x': 167, 'top': 86, 'box': (136, 200, 198, 304)},
        {'x': 243, 'top': 62, 'box': (204, 128, 282, 265)},
        {'x': 482, 'top': 60, 'box': (444, 128, 521, 265)},
        {'x': 558, 'top': 84, 'box': (528, 198, 590, 303)},
        {'x': 636, 'top': 58, 'box': (610, 243, 663, 330)},
    ],
}

# Peacock tails: a generous outline around the tail, and the pivot where it joins the
# body. GrabCut trims the outline down to the feathers.
TAILS = {
    'page-02-sangeet': [
        {'pivot': (100, 884), 'poly': [(106, 870), (80, 876), (55, 898), (34, 938), (14, 984), (4, 1032), (52, 1036), (72, 1004), (92, 964), (107, 924), (112, 892)]},
    ],
    'page-08-arch-peacocks': [
        {'pivot': (606, 636), 'poly': [(582, 628), (576, 652), (570, 700), (560, 733), (557, 767), (560, 800), (565, 830), (586, 858), (608, 878), (642, 882), (662, 862), (665, 800), (672, 767), (671, 733), (667, 683), (657, 652), (642, 626), (612, 620)]},
        {'pivot': (500, 1018), 'poly': [(502, 984), (470, 994), (438, 1008), (416, 1033), (399, 1064), (388, 1092), (378, 1120), (366, 1150), (357, 1177), (352, 1200), (421, 1200), (444, 1158), (467, 1114), (484, 1081), (492, 1054), (499, 1028), (507, 1004)]},
    ],
    'page-09-varmala': [
        {'pivot': (52, 852), 'poly': [(56, 834), (30, 846), (8, 876), (0, 900), (0, 1046), (46, 1042), (64, 1002), (65, 940), (62, 892), (72, 860)]},
    ],
    'page-10-pavilion': [
        {'pivot': (540, 922), 'no_warm': True, 'poly': [(546, 900), (516, 920), (518, 990), (550, 1058), (578, 1106), (604, 1150), (628, 1200), (675, 1200), (675, 1050), (654, 1024), (622, 984), (590, 944), (562, 904)]},
        {'pivot': (55, 924), 'poly': [(58, 914), (36, 912), (14, 922), (0, 928), (0, 974), (26, 964), (46, 946), (60, 934)]},
    ],
}


def read_rgb(path):
    return cv2.imread(str(path), cv2.IMREAD_COLOR)


def debug_write(name, img):
    if DEBUG_ON:
        DEBUG.mkdir(parents=True, exist_ok=True)
        cv2.imwrite(str(DEBUG / name), img)


def pct(v, total):
    return round(100 * v / total, 4)


def save_webp(path, bgra, quality=84):
    rgba = cv2.cvtColor(bgra, cv2.COLOR_BGRA2RGBA)
    Image.fromarray(rgba).save(path, 'WEBP', quality=quality, method=6, alpha_quality=90)


# ───────────────────────────── Couples ─────────────────────────────

def clean_cutout(cut, watermarks):
    """Erase stray generator marks and fully-transparent junk around the cut-out."""
    alpha = cut[:, :, 3]
    n, labels, stats, cents = cv2.connectedComponentsWithStats((alpha > 0).astype(np.uint8), 8)
    for i in range(1, n):
        cx, cy = cents[i]
        near_mark = any(abs(cx - mx) < 90 and abs(cy - my) < 90 for mx, my in watermarks)
        if near_mark or stats[i, cv2.CC_STAT_AREA] < 40:
            alpha[labels == i] = 0
    cut[:, :, 3] = alpha
    return cut


def match_cutout(cut, page):
    """Scale and offset at which the cut-out best covers its original on the page."""
    rgb = cut[:, :, :3].astype(np.float32)
    a = cut[:, :, 3]

    def search(pg, scales):
        best = None
        for s in scales:
            w, h = int(round(cut.shape[1] * s)), int(round(cut.shape[0] * s))
            t = cv2.resize(rgb, (w, h), interpolation=cv2.INTER_AREA)
            m = cv2.erode((cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA) > 250).astype(np.uint8), np.ones((5, 5), np.uint8))
            pad = max(w, h)
            pp = cv2.copyMakeBorder(pg, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=(-1000, -1000, -1000))
            r = cv2.matchTemplate(pp, t, cv2.TM_SQDIFF, mask=np.dstack([m] * 3).astype(np.float32)) / max(m.sum(), 1)
            err, _, loc, _ = cv2.minMaxLoc(r)
            if best is None or err < best[0]:
                best = (err, s, loc[0] - pad, loc[1] - pad)
        return best

    page = page.astype(np.float32)
    f = 0.35
    coarse = search(cv2.resize(page, None, fx=f, fy=f, interpolation=cv2.INTER_AREA), np.arange(0.12, 0.6, 0.01))
    s0 = coarse[1] / f
    _, s, x, y = search(page, np.arange(s0 - 0.02, s0 + 0.02, 0.002))
    return s, x, y


def build_couple(name, spec, page, base_mask, manifest):
    cut = clean_cutout(cv2.imread(str(ART / spec['file']), cv2.IMREAD_UNCHANGED), spec['watermarks'])
    s, x, y = match_cutout(cut, page)
    H, W = page.shape[:2]

    # Trim to the visible pixels, then express placement in page pixels.
    ys, xs = np.nonzero(cut[:, :, 3] > 8)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    cut = cut[y0:y1, x0:x1]
    px, py = x + x0 * s, y + y0 * s
    pw, ph = (x1 - x0) * s, (y1 - y0) * s

    out_w, out_h = int(round(pw * CUTOUT_SCALE)), int(round(ph * CUTOUT_SCALE))
    layer = cv2.resize(cut, (out_w, out_h), interpolation=cv2.INTER_AREA)
    save_webp(OUT / f'{name}-couple.webp', layer)

    # Paint out everything under the cut-out (and a margin), so a lifted, tilting couple
    # never reveals the flat original behind it.
    on_page = cv2.resize(cut[:, :, 3], (int(round(pw)), int(round(ph))), interpolation=cv2.INTER_AREA)
    m = np.zeros((H, W), np.uint8)
    ix, iy = int(round(px)), int(round(py))
    sx0, sy0 = max(ix, 0), max(iy, 0)
    sx1, sy1 = min(ix + on_page.shape[1], W), min(iy + on_page.shape[0], H)
    m[sy0:sy1, sx0:sx1] = on_page[sy0 - iy:sy1 - iy, sx0 - ix:sx1 - ix] > 8
    base_mask |= cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19)))

    manifest.append({
        'kind': 'couple',
        'src': f'{name}-couple.webp',
        'left': pct(px, W), 'top': pct(py, H), 'width': pct(pw, W), 'height': pct(ph, H),
    })
    print(f'  couple  scale {s:.4f}  at ({px:.1f}, {py:.1f})  size {pw:.1f}x{ph:.1f}')


# ─────────────────────── Lanterns & peacock tails ───────────────────────

def cut_layer(page, mask, pivot, name, kind, base_mask, manifest, pad=10):
    """Crop a masked part of the page into its own transparent layer."""
    H, W = page.shape[:2]
    ys, xs = np.nonzero(mask)
    x0, x1 = xs.min() - pad, xs.max() + 1 + pad
    y0, y1 = ys.min() - pad, ys.max() + 1 + pad
    # Parts that run off the page edge get a little bleed so a sway never shows a gap.
    big = cv2.copyMakeBorder(page, pad, pad, pad, pad, cv2.BORDER_REPLICATE)
    soft = cv2.GaussianBlur(mask.astype(np.float32), (3, 3), 0)
    soft_big = cv2.copyMakeBorder(soft, pad, pad, pad, pad, cv2.BORDER_REPLICATE)
    crop = big[y0 + pad:y1 + pad, x0 + pad:x1 + pad]
    alpha = (np.clip(soft_big[y0 + pad:y1 + pad, x0 + pad:x1 + pad], 0, 1) * 255).astype(np.uint8)
    save_webp(OUT / f'{name}.webp', np.dstack([crop, alpha]), quality=88)
    base_mask |= cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    manifest.append({
        'kind': kind,
        'src': f'{name}.webp',
        'left': pct(x0, W), 'top': pct(y0, H), 'width': pct(x1 - x0, W), 'height': pct(y1 - y0, H),
        'originX': pct(pivot[0] - x0, x1 - x0), 'originY': pct(pivot[1] - y0, y1 - y0),
    })


def lantern_mask(page, spec):
    H, W = page.shape[:2]
    hsv = cv2.cvtColor(page, cv2.COLOR_BGR2HSV)
    sat, val = hsv[:, :, 1].astype(int), hsv[:, :, 2].astype(int)
    x0, y0, x1, y1 = spec['box']
    body = np.zeros((H, W), np.uint8)
    region = (sat[y0:y1, x0:x1] > 115) | (val[y0:y1, x0:x1] < 150)
    body[y0:y1, x0:x1] = region
    body = cv2.morphologyEx(body, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, labels, stats, _ = cv2.connectedComponentsWithStats(body, 8)
    keep = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    body = (labels == keep).astype(np.uint8)
    # Fill holes (the lantern is solid).
    filled = body.copy()
    cnts, _ = cv2.findContours(body, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    cv2.drawContours(filled, cnts, -1, 1, cv2.FILLED)
    # The string: a 4px column from below the garland down to the lantern.
    sx, top = spec['x'], spec['top']
    filled[top:y0 + 12, sx - 2:sx + 2] = 1
    return filled


def tail_mask(page, spec):
    H, W = page.shape[:2]
    poly = np.array(spec['poly'], np.int32)
    gc = np.full((H, W), cv2.GC_BGD, np.uint8)
    cv2.fillPoly(gc, [poly], cv2.GC_PR_FGD)
    # The core of the outline is certainly tail.
    inner = np.zeros((H, W), np.uint8)
    cv2.fillPoly(inner, [poly], 1)
    inner = cv2.erode(inner, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23, 23)))
    gc[inner > 0] = cv2.GC_FGD
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(page, gc, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
    m = ((gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD)).astype(np.uint8)
    # Pink lotuses and peonies in front of a tail stay on the page: no feather is pink.
    hsv = cv2.cvtColor(page, cv2.COLOR_BGR2HSV)
    h, s, v = hsv[:, :, 0], hsv[:, :, 1], hsv[:, :, 2]
    pink = ((h >= 150) | (h <= 6)) & (s > 60) & (v > 120)
    m[cv2.dilate(pink.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0] = 0
    if spec.get('no_warm'):
        # A teal tail with peach peonies in front of it: drop every warm, light pixel too.
        warm = (h <= 25) & (s > 35) & (v > 150)
        m[cv2.dilate(warm.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, labels, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    keep = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    m = (labels == keep).astype(np.uint8)
    # Fill holes (eye-spots caught by the colour filters): only flowers on the edge stay out.
    cnts, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cv2.drawContours(m, cnts, -1, 1, cv2.FILLED)
    return m


def preview(name, page, base_mask):
    over = page.copy()
    over[base_mask > 0] = (0.45 * over[base_mask > 0] + 0.55 * np.array([255, 0, 255])).astype(np.uint8)
    debug_write(f'{name}-mask.png', over)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {}
    names = sorted(set(CUTOUTS) | set(LANTERNS) | set(TAILS))
    for name in names:
        print(name)
        page = read_rgb(ART / f'{name}.jpg')
        H, W = page.shape[:2]
        base_mask = np.zeros((H, W), np.uint8)
        layers = []
        if name in CUTOUTS:
            build_couple(name, CUTOUTS[name], page, base_mask, layers)
        for i, spec in enumerate(LANTERNS.get(name, [])):
            cut_layer(page, lantern_mask(page, spec), (spec['x'], spec['top']), f'{name}-lantern-{i + 1}', 'lantern', base_mask, layers, pad=4)
        for i, spec in enumerate(TAILS.get(name, [])):
            cut_layer(page, tail_mask(page, spec), spec['pivot'], f'{name}-tail-{i + 1}', 'tail', base_mask, layers)

        base = cv2.inpaint(page, base_mask, 7, cv2.INPAINT_TELEA)
        cv2.imwrite(str(OUT / f'{name}-base.jpg'), base, [cv2.IMWRITE_JPEG_QUALITY, 88])
        preview(name, page, base_mask)
        debug_write(f'{name}-base.png', base)
        manifest[name] = {'base': f'{name}-base.jpg', 'width': W, 'height': H, 'layers': layers}

    (OUT / 'layers.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    print(f'wrote {OUT / "layers.json"}')


if __name__ == '__main__':
    main()
