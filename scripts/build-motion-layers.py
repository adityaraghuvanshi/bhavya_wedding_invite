"""
Builds the layered artwork used for the 3D pop-out couples and peacocks, floating
lotuses, swinging lanterns and swaying peacock tails, and (PARTS) the Pooja page's lamps,
kalash and flowers, cut straight out of the page.

    python scripts/build-motion-layers.py            # needs: pip install opencv-python-headless numpy pillow
    python scripts/build-motion-layers.py --debug    # also writes mask / placement previews to scripts/.layer-debug/

Inputs  (src/assets/patrika/):
    page-XX-*.jpg                      the flat page artwork
    Gemini_Generated_Image_*.png       transparent cut-outs (couples, peacocks, lotuses, a lantern; see CUTOUTS)

Outputs (src/assets/patrika/layers/):
    <page>-base.jpg      the page with every moving part painted out (inpainted), so a
                         layer that tilts or sways only ever uncovers background, never a
                         doubled copy of itself
    <page>-<layer>.webp  each moving part as a transparent image
    layers.json          where each layer sits, as % of the page artwork, and its pivot

The cut-outs are re-drawn versions of parts of the pages, so each one is located on its
page by masked multi-scale template matching rather than by hand. `region` limits the
search to a box of the page (x0, y0, x1, y1, page pixels) when a page holds several
similar things (two peacocks, six lanterns).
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

G = 'Gemini_Generated_Image_'

# Cut-outs per page, painted back to front in the order given.
#   kind      couple | peacock  pops off the page in 3D (lift, cast shadow, slow turn, mouse tilt)
#             lotus             floats on the water (gentle bob)
#             flower            sways on its stem, pivoting where the stem ends
#   pivot     (x, y) as fractions of the cut-out: the point the 3D turn pivots on (default: feet)
#   width     rough width on the page (page pixels): the search tries 1/spread … spread times it
#   overhang  how far (fraction of its size) the cut-out may run off the page or region
#   watermarks  (x, y) centres, in cut-out pixels, of stray generator marks to erase (marks
#             lying apart from the figure are removed automatically)
CUTOUTS = {
    'page-01-welcome': [{'file': f'{G}xyx4yxyx4yxyx4yx.png', 'kind': 'couple'}],
    'page-02-sangeet': [{'file': f'{G}xyx4yxyx4yxyx4yx (1).png', 'kind': 'couple', 'watermarks': [(636, 1222)]}],
    'page-04-engagement': [{'file': f'{G}xyx4yxyx4yxyx4yx (3).png', 'kind': 'couple', 'watermarks': [(1222, 636)]}],
    'page-05-haldi': [{'file': f'{G}d8vmw8d8vmw8d8vm.png', 'kind': 'couple', 'width': 335}],
    'page-06-haldi-lotus': [
        {'file': f'{G}ck3rd6ck3rd6ck3r.png', 'kind': 'couple', 'width': 580},
        # The floating lotuses are re-drawn in a different style, so they are placed by hand
        # (`at`: centre x, centre y and width of the flower, page pixels) over the painted
        # ones, which `paint_out` (every non-water pixel in the box) removes from the base.
        # The flower's golden heart sits at 49% across / 35% down the cut-out, the flower
        # spanning 64.5% of its width.
        {'file': f'{G}2h673x2h673x2h67 (2).png', 'kind': 'lotus', 'at': (148, 1266, 128), 'anchor': (0.49, 0.35, 0.645),
         'paint_out': (62, 1188, 240, 1308)},
        {'file': f'{G}2h673x2h673x2h67 (2).png', 'kind': 'lotus', 'at': (362, 1228, 102), 'anchor': (0.51, 0.35, 0.645),
         'paint_out': (300, 1184, 442, 1292), 'flip': True},
    ],
    'page-08-arch-peacocks': [
        {'file': f'{G}hnl3uyhnl3uyhnl3 (1).png', 'kind': 'peacock', 'region': (480, 480, 675, 1000), 'pivot': (0.55, 0.3)},
    ],
    # The remaining peacocks and the pink lotus are re-drawn with other proportions than the
    # painted ones, so they are placed by hand: `crest` (page pixels) is where the top of the
    # cut-out goes, at `scale`. `paint_out_poly` outlines the painted bird for removal
    # (GrabCut trims it); painted tails under a peacock cut-out are removed automatically.
    'page-09-varmala': [
        {'file': f'{G}2h673x2h673x2h67.png', 'kind': 'flower', 'at': (61, 318, 67), 'anchor': (0.48, 0.25, 0.94),
         'paint_out': (16, 280, 96, 372), 'paint_out_mode': 'petals'},
        {'file': f'{G}hnl3uyhnl3uyhnl3 (2).png', 'kind': 'peacock', 'flip': True, 'crest': (87, 785), 'scale': 0.376, 'pivot': (0.6, 0.3),
         'paint_out_poly': [(68, 774), (102, 774), (106, 830), (102, 878), (38, 888), (26, 860), (52, 834), (66, 808)]},
        # The re-drawn groom is slimmer than the painted one: erase the painted groom whole.
        {'file': f'{G}ck3rd6ck3rd6ck3r (2).png', 'kind': 'couple', 'width': 327,
         'paint_out_poly': [(392, 766), (424, 764), (448, 790), (472, 830), (484, 900), (482, 1000), (474, 1100), (470, 1200), (366, 1200), (356, 1000), (360, 900), (378, 830)]},
    ],
    'page-10-pavilion': [
        {'file': f'{G}hnl3uyhnl3uyhnl3 (3).png', 'kind': 'peacock', 'at': (502, 831, 354), 'anchor': (0.376, 0.015, 1.0),  # its crest; leaves rise as high 'pivot': (0.5, 1.0),
         'paint_out_poly': [(468, 812), (498, 812), (505, 850), (524, 895), (534, 952), (505, 962), (482, 915), (460, 876), (456, 840)]},
    ],
}
CUTOUT_SCALE = 2.0  # cut-outs are exported at 2x page resolution for sharp retina screens

# The Haldi lanterns, re-drawn from one lantern cut-out. Per lantern: the x of its string,
# the first y below the garland, and a box around the lantern body to search in.
LANTERN_CUTOUT = f'{G}2h673x2h673x2h67 (1).png'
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

# Peacock tails painted on the page: a generous outline around the tail, and the pivot
# where it joins the body. GrabCut trims the outline down to the feathers. A tail whose
# pivot is covered by a peacock cut-out is painted out instead (the whole bird moves).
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


# Parts cut straight out of a page (no separate cut-out image): the Panchkalyanak Pooja
# page's brass lamps, kalash, lotuses, flowers and bells. They are cut from the page's
# sharp 2x copy (src/assets/patrika/hires/<page>@2x.jpg, see build-pooja-artwork.py) when
# there is one, and a 2x base is written too.
#   kind     prop        pops off the page in 3D (a slow turn, cast shadow, sheen)
#            lantern     swings from `pivot` (a bell on its chain)
#   poly     outline around the part, a little outside it (page pixels)
#   how      grabcut (default): the part is told from the paper by colour within the outline
#            metal: only the gold / bronze inside the outline (a chain and bell among leaves)
#   front    parts drawn in front of this one (cut first): their pixels are not this part's,
#            and this part is continued a little way under them, so a turn never shows a gap
#   pivot    page pixels (default: bottom centre)
#   flames   lamp flames (cx, cy, rx, ry, page pixels): as pale as the paper, so outlined by
#            hand; each gets a flickering glow drawn with the part
#   sure, sure_ellipses   areas certainly the part's (pale jasmine, white petals)
#   not_metal  boxes where brass belongs to another part (a lamp behind the flowers)
#   protect  boxes (x0, y0, x1, y1) the base is not painted over beyond the part itself:
#            the page's straight gold border lines next to a part
# PART_DRAW_ORDER: back to front.
# Figures added to a page that are not in its painting (nothing is painted out under them),
# drawn on top of its other layers. `at`: centre x, top y and width on the page (page
# pixels). `erase`: boxes (cut-out pixels) whose pale grey pixels are a generator mark.
ADDED = {
    # A hand drawing mehendi on the bride's hand, large at the bottom in place of the painted
    # dancing couple (remove-painted-couples.py removes them from the page).
    'page-03-celebration': [
        {'name': 'mehendi', 'file': f'{G}63a97244361ca419.png', 'kind': 'prop', 'at': (368, 854, 520), 'erase': [(870, 870, 940, 940)]},
    ],
    # Lord Ganesh for the Ganesh Sthapna, seated at the bottom left where the painted couple
    # on the bench was (remove-painted-couples.py removes them from the page). Kept 60 px in
    # from the left edge, which phones crop off.
    'page-08-arch-peacocks': [
        {'name': 'ganesh', 'file': f'{G}adaf3d6ef7f872f7.png', 'kind': 'prop', 'at': (232, 826, 340), 'erase': [(882, 876, 934, 934)]},
    ],
}

POOJA_BORDER = [(12, 0, 22, 1308), (710, 0, 722, 1308)]
PARTS = {
    'page-07-pooja': [
        # The jasmine strands stay painted on the page: the gold corner filigree and the
        # leaves behind them cannot be told apart from them cleanly enough to move them.
        {'name': 'bell-1', 'kind': 'lantern', 'how': 'metal', 'pivot': (106, 45),
         'poly': [(101, 44), (111, 44), (112, 180), (124, 194), (129, 222), (113, 227), (106, 232), (99, 227), (85, 222), (89, 194), (100, 180)]},
        {'name': 'bell-2', 'kind': 'lantern', 'how': 'metal', 'pivot': (624, 72),
         'poly': [(618, 70), (630, 70), (631, 178), (642, 194), (647, 222), (631, 227), (625, 232), (618, 227), (604, 222), (609, 194), (616, 178)]},
        # Left: the lotus in front of the kalash, in front of the lamp.
        {'name': 'lotus-1', 'kind': 'prop', 'sure_ellipses': [(95, 1258, 30, 22)],
         'poly': [(44, 1272), (50, 1250), (62, 1232), (80, 1220), (97, 1213), (114, 1220), (130, 1232), (142, 1250), (145, 1268), (140, 1282), (144, 1306), (118, 1307), (96, 1302), (70, 1298), (52, 1290)]},
        # The kalash's jasmine garland is as pale as the paper: its body is marked as sure.
        {'name': 'kalash', 'kind': 'prop', 'front': ['lotus-1'],
         'sure': [[(122, 1152), (200, 1152), (210, 1175), (220, 1210), (214, 1245), (196, 1262), (134, 1262), (116, 1246), (106, 1215), (110, 1180)]],
         'poly': [(161, 1045), (173, 1056), (186, 1080), (195, 1094), (207, 1094), (213, 1110), (226, 1113), (244, 1130), (239, 1142), (222, 1144), (206, 1150), (214, 1170), (226, 1190), (230, 1215), (224, 1240), (210, 1258), (210, 1285), (128, 1288), (120, 1262), (106, 1246), (99, 1231), (96, 1215), (97, 1199), (101, 1184), (109, 1168), (119, 1152), (108, 1146), (82, 1143), (90, 1126), (100, 1113), (112, 1106), (125, 1098), (129, 1084), (138, 1078), (149, 1056)]},
        {'name': 'lamp-1', 'kind': 'prop', 'front': ['kalash', 'lotus-1'],
         'flames': [(22, 1061, 3, 8.5), (39, 1064, 3, 9), (62, 1065, 3, 8.5), (82, 1062, 3, 9), (101, 1056, 3.2, 11.5)],
         'poly': [(56, 1004), (67, 1004), (72, 1025), (75, 1046), (90, 1050), (99, 1040), (106, 1050), (111, 1062), (105, 1078), (93, 1090), (87, 1100), (82, 1112), (78, 1128), (82, 1152), (86, 1186), (96, 1198), (110, 1210), (114, 1248), (60, 1258), (23, 1252), (21, 1212), (35, 1198), (44, 1184), (47, 1152), (49, 1124), (43, 1110), (33, 1098), (23, 1088), (11, 1076), (11, 1058), (17, 1046), (26, 1050), (36, 1054), (48, 1046), (51, 1025)]},
        # Right: the bowl of flowers and lotuses in front of the lamp.
        # The lamp's base stands behind its flowers: brass in that box is the lamp's.
        {'name': 'offering', 'kind': 'prop', 'protect': POOJA_BORDER, 'not_metal': [(646, 1120, 724, 1234)],
         'sure_ellipses': [(476, 1238, 15, 17), (541, 1216, 17, 15), (708, 1177, 15, 15), (690, 1272, 30, 17), (622, 1222, 30, 17), (545, 1250, 35, 7)],
         'poly': [(448, 1240), (452, 1212), (470, 1205), (490, 1210), (505, 1198), (512, 1186), (545, 1184), (565, 1188), (571, 1176), (594, 1170), (598, 1154), (614, 1154), (624, 1160), (642, 1160), (655, 1146), (700, 1142), (736, 1148), (736, 1262), (728, 1282), (712, 1296), (692, 1308), (652, 1308), (636, 1300), (628, 1292), (618, 1282), (596, 1280), (584, 1272), (560, 1273), (530, 1270), (515, 1264), (495, 1262), (476, 1264), (458, 1262)]},
        {'name': 'lamp-2', 'kind': 'prop', 'front': ['offering'], 'protect': POOJA_BORDER,
         'flames': [(632, 1057, 3.2, 11.5), (649, 1062, 3, 9.5), (671, 1065, 3, 8.5), (692, 1061, 3, 9), (711, 1058, 3.2, 10)],
         'poly': [(664, 1004), (676, 1004), (680, 1025), (683, 1046), (698, 1050), (708, 1040), (716, 1044), (723, 1058), (717, 1078), (701, 1092), (691, 1102), (687, 1114), (690, 1152), (694, 1188), (704, 1198), (714, 1212), (718, 1250), (638, 1254), (628, 1214), (642, 1198), (651, 1188), (654, 1152), (655, 1114), (649, 1100), (635, 1092), (621, 1080), (616, 1062), (622, 1048), (634, 1050), (642, 1052), (657, 1046), (660, 1025)]},
    ],
}
PART_DRAW_ORDER = {'page-07-pooja': ['bell-1', 'bell-2', 'lamp-2', 'offering', 'lamp-1', 'kalash', 'lotus-1']}


def read_rgb(path):
    return cv2.imread(str(path), cv2.IMREAD_COLOR)


def debug_write(name, img):
    if DEBUG_ON:
        DEBUG.mkdir(parents=True, exist_ok=True)
        cv2.imwrite(str(DEBUG / name), img)


def pct(v, total):
    return round(100 * float(v) / total, 4)


def save_webp(path, bgra, quality=84):
    rgba = cv2.cvtColor(bgra, cv2.COLOR_BGRA2RGBA)
    Image.fromarray(rgba).save(path, 'WEBP', quality=quality, method=6, alpha_quality=90)


# ───────────────────────────── Cut-outs ─────────────────────────────

def clean_cutout(cut, watermarks=()):
    """Erase stray generator marks and specks lying apart from the figure."""
    alpha = cut[:, :, 3]
    n, labels, stats, cents = cv2.connectedComponentsWithStats((alpha > 0).astype(np.uint8), 8)
    main = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    mx0, my0 = stats[main, cv2.CC_STAT_LEFT] - 12, stats[main, cv2.CC_STAT_TOP] - 12
    mx1 = mx0 + stats[main, cv2.CC_STAT_WIDTH] + 24
    my1 = my0 + stats[main, cv2.CC_STAT_HEIGHT] + 24
    for i in range(1, n):
        if i == main:
            continue
        x, y, w, h = stats[i, :4]
        cx, cy = cents[i]
        near_mark = any(abs(cx - wx) < 90 and abs(cy - wy) < 90 for wx, wy in watermarks)
        apart = x > mx1 or y > my1 or x + w < mx0 or y + h < my0
        if near_mark or apart or stats[i, cv2.CC_STAT_AREA] < 40:
            alpha[labels == i] = 0
    cut[:, :, 3] = alpha
    return cut


def trim(cut):
    """Crop to the visible pixels; returns the crop and its offset in the original."""
    ys, xs = np.nonzero(cut[:, :, 3] > 8)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    return cut[y0:y1, x0:x1], x0, y0


def feathers(cut):
    """Alpha restricted to a peacock's teal, green and blue feathers: what is drawn around
    the bird (a ledge, a planter, flowers) differs from the page and would mislead matching."""
    hsv = cv2.cvtColor(cut[:, :, :3], cv2.COLOR_BGR2HSV)
    h, sat = hsv[:, :, 0], hsv[:, :, 1]
    return np.where((h >= 35) & (h <= 130) & (sat > 50), cut[:, :, 3], 0).astype(np.uint8)


def match_cutout(cut, page, region=None, width=None, spread=1.4, overhang=0.25, only_feathers=False):
    """Scale and page offset at which the (trimmed) cut-out best covers its original."""
    H, W = page.shape[:2]
    rx0, ry0, rx1, ry1 = region or (0, 0, W, H)
    rgb = cut[:, :, :3].astype(np.float32)
    a = feathers(cut) if only_feathers else cut[:, :, 3]
    area = page[ry0:ry1, rx0:rx1].astype(np.float32)

    def search(pg, scales):
        best = None
        for s in scales:
            w, h = int(round(cut.shape[1] * s)), int(round(cut.shape[0] * s))
            if w < 8 or h < 8:
                continue
            t = cv2.resize(rgb, (w, h), interpolation=cv2.INTER_AREA)
            k = 5 if min(w, h) > 60 else 3
            m = cv2.erode((cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA) > 250).astype(np.uint8), np.ones((k, k), np.uint8))
            if m.sum() < 20:
                continue
            # Parts may run a little off the page / region (a couple cut by the bottom edge).
            pad = int(max(w, h) * overhang)
            pp = cv2.copyMakeBorder(pg, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=(-1000, -1000, -1000))
            if pp.shape[0] < h or pp.shape[1] < w:
                continue
            r = cv2.matchTemplate(pp, t, cv2.TM_SQDIFF, mask=np.dstack([m] * 3).astype(np.float32)) / max(m.sum() * 3, 1)
            err, _, loc, _ = cv2.minMaxLoc(r)
            if best is None or err < best[0]:
                best = (err, s, loc[0] - pad, loc[1] - pad)
        return best

    # Coarse: the cut-out may cover anything from a sliver to the whole region.
    f = 0.35 if max(area.shape[:2]) > 600 else 0.6
    small = cv2.resize(area, None, fx=f, fy=f, interpolation=cv2.INTER_AREA)
    if width:
        s_min, s_max = width / spread / cut.shape[1], width * spread / cut.shape[1]
    else:
        s_max = min(area.shape[1] * 1.3 / cut.shape[1], area.shape[0] * 1.3 / cut.shape[0])
        s_min = s_max / 12
    coarse = search(small, np.geomspace(s_min * f, s_max * f, 70))
    s0 = coarse[1] / f
    err, s, x, y = search(area, np.linspace(s0 * 0.95, s0 * 1.05, 26))
    return s, x + rx0, y + ry0, float(np.sqrt(err))


def place(cut, s, x, y, page_shape):
    """The cut-out's alpha laid onto a page-sized mask."""
    H, W = page_shape[:2]
    pw, ph = int(round(cut.shape[1] * s)), int(round(cut.shape[0] * s))
    on_page = cv2.resize(cut[:, :, 3], (pw, ph), interpolation=cv2.INTER_AREA)
    m = np.zeros((H, W), np.uint8)
    ix, iy = int(round(x)), int(round(y))
    sx0, sy0 = max(ix, 0), max(iy, 0)
    sx1, sy1 = min(ix + pw, W), min(iy + ph, H)
    if sx1 > sx0 and sy1 > sy0:
        m[sy0:sy1, sx0:sx1] = on_page[sy0 - iy:sy1 - iy, sx0 - ix:sx1 - ix] > 8
    return m


# ─────────────────────── Precise (sub-pixel) placement ───────────────────────
# A placement is a 2x3 affine map A from page pixels to cut-out pixels. Matching gives a
# first estimate (scale + offset); ECC image alignment then refines it to sub-pixel
# precision, allowing the slight scale / skew differences of a re-drawn cut-out.

def to3(a):
    return np.vstack([a, [0, 0, 1]])


def affine_of(s, px, py):
    """Page → cut-out pixels for a cut-out scaled by s whose top-left sits at (px, py)."""
    return np.array([[1 / s, 0, -px / s], [0, 1 / s, -py / s]], np.float64)


def page_scale(A):
    """Page pixels per cut-out pixel."""
    return 1 / np.sqrt(abs(np.linalg.det(A[:, :2])))


def page_box(A, shape):
    """Bounding box (x0, y0, x1, y1), in page pixels, of a cut-out of this shape."""
    inv = cv2.invertAffineTransform(A)
    h, w = shape[:2]
    c = inv @ np.array([[0, w, 0, w], [0, 0, h, h], [1, 1, 1, 1]], np.float64)
    return c[0].min(), c[1].min(), c[0].max(), c[1].max()


def ecc_align(tmpl, inp, mask, W0):
    """ECC affine alignment, coarse (half size) then fine. Returns the warp or None."""
    crit = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 400, 1e-7)
    W = W0.astype(np.float32)
    try:
        if min(tmpl.shape) > 120 and min(inp.shape) > 120:
            half = lambda im: cv2.resize(im, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
            Wh = W.copy()
            Wh[:, 2] *= 0.5
            _, Wh = cv2.findTransformECC(half(tmpl), half(inp), Wh, cv2.MOTION_AFFINE, crit, half(mask), 5)
            W = Wh.copy()
            W[:, 2] *= 2
        _, W = cv2.findTransformECC(tmpl, inp, W, cv2.MOTION_AFFINE, crit, mask, 5)
        return W
    except cv2.error:
        return None


def align_map(img, how):
    """What ECC aligns. 'gray': the picture itself (a cut-out of the same drawing). For
    cut-outs re-drawn in another style, a colour silhouette both drawings share:
    'feathers' a peacock's blue-teal plumage, 'petals' pink lotus petals, 'bloom' a
    lotus flower (pale or pink petals and its golden heart; not its leaf or the water)."""
    if how == 'gray':
        return cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    h, sat, val = hsv[:, :, 0].astype(int), hsv[:, :, 1].astype(int), hsv[:, :, 2].astype(int)
    if how == 'feathers':
        m = (h >= 70) & (h <= 130) & (sat > 60) & (val > 40)
    elif how == 'petals':
        m = ((h >= 140) | (h <= 8)) & (sat > 50) & (val > 120)
    else:  # bloom
        m = ((val > 170) & ((sat < 110) | (h >= 140) | (h <= 8))) | ((h >= 15) & (h <= 35) & (sat > 100) & (val > 150))
        m &= ~((h >= 35) & (h <= 110) & (sat > 50))
    return cv2.GaussianBlur(m.astype(np.float32) * 255, (0, 0), 2.0)


def refine(cut, A, page, how='gray'):
    """Sub-pixel alignment of the cut-out over its painted original. Returns the refined
    placement (or A when alignment does not improve the fit) and the fit before / after."""
    H, W = page.shape[:2]
    x0, y0, x1, y1 = page_box(A, cut.shape)
    m = 0.12 * max(x1 - x0, y1 - y0)
    rx0, ry0 = int(max(x0 - m, 0)), int(max(y0 - m, 0))
    rx1, ry1 = int(min(x1 + m, W)), int(min(y1 + m, H))
    tmpl = align_map(page[ry0:ry1, rx0:rx1], how)
    f = min(1.0, 1.5 * page_scale(A))  # align near page resolution
    small = cv2.resize(cut, None, fx=f, fy=f, interpolation=cv2.INTER_AREA)
    inp = align_map(np.ascontiguousarray(small[:, :, :3]), how)
    mask = cv2.erode((small[:, :, 3] > 200).astype(np.uint8), np.ones((3, 3), np.uint8))
    shift = np.array([[1, 0, rx0], [0, 1, ry0], [0, 0, 1]], np.float64)
    scale = np.diag([f, f, 1.0])

    def warp_of(Ap):  # template (page crop) → small cut-out
        return (scale @ to3(Ap) @ shift)[:2].astype(np.float32)

    def fit(Wm):
        size = (tmpl.shape[1], tmpl.shape[0])
        warped = cv2.warpAffine(inp, Wm, size, flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
        wm = cv2.warpAffine(mask, Wm, size, flags=cv2.INTER_NEAREST | cv2.WARP_INVERSE_MAP)
        return cv2.computeECC(tmpl, warped, wm) if wm.any() else -1.0

    W0 = warp_of(A)
    cc0 = fit(W0)
    # Start from a few scales around the estimate (about the cut-out's centre): ECC only
    # converges from close by, and a hand placement or a style difference can be ~15% off.
    c = np.array([cut.shape[1] / 2, cut.shape[0] / 2, 1.0])
    centre = cv2.invertAffineTransform(A) @ c
    best = (cc0, A)
    for k in (1.0, 0.92, 1.08, 0.85, 1.16):
        zoom = np.array([[k, 0, centre[0] * (1 - k)], [0, k, centre[1] * (1 - k)], [0, 0, 1]])
        Ak = (to3(A) @ np.linalg.inv(zoom))[:2]  # the cut-out k times larger about its centre
        W1 = ecc_align(tmpl, inp, mask, warp_of(Ak))
        if W1 is None:
            continue
        cc1 = fit(W1)
        A1 = (np.linalg.inv(scale) @ to3(W1.astype(np.float64)) @ np.linalg.inv(shift))[:2]
        # Keep it plausible: the same figure, a little bigger / smaller / turned / moved.
        rel = cv2.invertAffineTransform(A1)[:, :2] @ A[:, :2]
        u, sv, vt = np.linalg.svd(rel)
        turn = np.degrees(abs(np.arctan2((u @ vt)[1, 0], (u @ vt)[0, 0])))
        moved = np.linalg.norm(cv2.invertAffineTransform(A1) @ c - centre)
        sane = 0.75 < sv.min() and sv.max() < 1.3 and sv.max() / sv.min() < 1.15 and turn < 8 and moved < 0.2 * max(x1 - x0, y1 - y0)
        if sane and cc1 > best[0] + 0.003:
            best = (cc1, A1)
        if best[0] > 0.95:
            break
    return best[1], cc0, best[0]


def render(cut, A, page_shape, scale=CUTOUT_SCALE):
    """The cut-out warped into page space at `scale`x page resolution, trimmed; with its
    page box (x0, y0, w, h) and its mask on the page."""
    H, W = page_shape[:2]
    x0, y0, x1, y1 = page_box(A, cut.shape)
    f = min(1.0, scale * page_scale(A) * 1.2)
    small = cv2.resize(cut, None, fx=f, fy=f, interpolation=cv2.INTER_AREA).astype(np.float32)
    # Premultiply so transparent pixels never bleed a dark fringe into the edges.
    a = small[:, :, 3:4] / 255
    small[:, :, :3] *= a
    As = (np.diag([f, f, 1.0]) @ to3(A))
    out = np.array([[1 / scale, 0, x0], [0, 1 / scale, y0], [0, 0, 1]], np.float64)
    ow, oh = int(np.ceil((x1 - x0) * scale)) + 2, int(np.ceil((y1 - y0) * scale)) + 2
    layer = cv2.warpAffine(small, (As @ out)[:2], (ow, oh), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
    alpha = layer[:, :, 3:4] / 255
    layer[:, :, :3] = np.where(alpha > 0, layer[:, :, :3] / np.maximum(alpha, 1e-6), 0)
    layer = np.clip(layer, 0, 255).astype(np.uint8)
    ys, xs = np.nonzero(layer[:, :, 3] > 4)
    lx0, ly0 = xs.min(), ys.min()
    layer = layer[ly0:ys.max() + 1, lx0:xs.max() + 1]
    bx, by = x0 + lx0 / scale, y0 + ly0 / scale
    bw, bh = layer.shape[1] / scale, layer.shape[0] / scale
    on_page = cv2.warpAffine(small[:, :, 3], As[:2], (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
    return layer, (bx, by, bw, bh), (on_page > 8).astype(np.uint8)


def pivot_of(cut, kind, spec):
    """Pivot of a cut-out, as fractions of its trimmed size."""
    if 'pivot' in spec:
        return spec['pivot']
    if kind == 'flower':
        # The end of the stem: the lowest opaque point.
        ys, xs = np.nonzero(cut[:, :, 3] > 128)
        i = int(np.argmax(ys))
        return xs[i] / cut.shape[1], ys[i] / cut.shape[0]
    if kind == 'lotus':
        return 0.5, 0.6
    return 0.5, 1.0


def paint_out_mask(page, box, mode='water'):
    """The painted original inside the box: with mode 'water' everything that is not water
    (a lotus and its leaves), with 'petals' the pink and orange petals and the flower heart."""
    H, W = page.shape[:2]
    x0, y0, x1, y1 = box
    hsv = cv2.cvtColor(page[y0:y1, x0:x1], cv2.COLOR_BGR2HSV)
    h, sat, val = hsv[:, :, 0].astype(int), hsv[:, :, 1].astype(int), hsv[:, :, 2].astype(int)
    if mode == 'petals':
        keep = ((h >= 140) | (h <= 25)) & (sat > 55) & (val > 140)
    else:
        keep = ~((h >= 82) & (h <= 108) & (sat > 70))
    m = np.zeros((H, W), np.uint8)
    m[y0:y1, x0:x1] = keep
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, labels, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    keep = np.zeros(n, bool)
    keep[1:] = stats[1:, cv2.CC_STAT_AREA] > 60
    return keep[labels].astype(np.uint8)


def build_cutout(name, idx, spec, page, base_mask, manifest, overlay):
    kind = spec['kind']
    cut = clean_cutout(cv2.imread(str(ART / spec['file']), cv2.IMREAD_UNCHANGED), spec.get('watermarks', ()))
    cut, _, _ = trim(cut)
    if spec.get('flip'):
        cut = np.ascontiguousarray(cut[:, ::-1])
    if 'at' in spec:
        # `anchor`: where the flower's centre sits in the cut-out (fractions) and how much of
        # the cut-out's width the flower takes. Default: the lotus on its leaf.
        cx, cy, fw = spec['at']
        ax, ay, span = spec.get('anchor', (0.5, 0.4, 0.45))
        s = fw / span / cut.shape[1]
        px, py, rmse = cx - ax * cut.shape[1] * s, cy - ay * cut.shape[0] * s, float('nan')
    elif 'crest' in spec:
        ys, xs = np.nonzero(cut[:6, :, 3] > 128)
        s = spec['scale']
        px, py, rmse = spec['crest'][0] - xs.mean() * s, spec['crest'][1], float('nan')
    else:
        s, px, py, rmse = match_cutout(cut, page, spec.get('region'), spec.get('width'), spec.get('spread', 1.4), spec.get('overhang', 0.25), kind == 'peacock')
    H, W = page.shape[:2]
    A = affine_of(s, px, py)
    cc0 = cc1 = float('nan')
    if spec.get('refine', True):
        how = spec.get('align', {'peacock': 'feathers', 'flower': 'petals', 'lotus': 'bloom'}.get(kind, 'gray'))
        A, cc0, cc1 = refine(cut, A, page, how)
    layer, (px, py, pw, ph), m = render(cut, A, page.shape)

    layer_name = f'{name}-{kind}' if kind == 'couple' else f'{name}-{kind}-{idx}'
    save_webp(OUT / f'{layer_name}.webp', layer)

    # Paint out everything under the cut-out (and a margin), so a lifted, tilting figure
    # never reveals the flat original behind it.
    grow = {'couple': 19, 'peacock': 19, 'flower': 5}.get(kind, 11)
    base_mask |= cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (grow, grow)))
    removed = np.zeros_like(base_mask)
    if 'paint_out' in spec:
        removed |= cv2.dilate(paint_out_mask(page, spec['paint_out'], spec.get('paint_out_mode', 'water')), np.ones((7, 7), np.uint8))
    if 'paint_out_poly' in spec:
        removed |= cv2.dilate(tail_mask(page, {'poly': spec['paint_out_poly']}), np.ones((9, 9), np.uint8))
    base_mask |= removed
    overlay.append((m, (px, py, pw, ph), layer_name))

    # The pivot, carried through the placement into the layer's own box.
    ox, oy = pivot_of(cut, kind, spec)
    pvx, pvy = cv2.invertAffineTransform(A) @ np.array([ox * cut.shape[1], oy * cut.shape[0], 1.0])
    manifest.append({
        'kind': kind,
        'src': f'{layer_name}.webp',
        'left': pct(px, W), 'top': pct(py, H), 'width': pct(pw, W), 'height': pct(ph, H),
        'originX': round(100 * (pvx - px) / pw, 2), 'originY': round(100 * (pvy - py) / ph, 2),
    })
    print(f'  {kind:8s} {spec["file"][len(G):]:30s} scale {page_scale(A):.4f}  at ({px:6.1f}, {py:6.1f})  size {pw:6.1f}x{ph:6.1f}  '
          f'rmse {rmse:5.1f}  fit {cc0:.3f} -> {cc1:.3f}')
    return m, removed


# ───────────────────────────── Lanterns ─────────────────────────────

def lantern_mask(page, spec):
    """The lantern as painted on the page: its body plus the string above it."""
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
    filled = body.copy()
    cnts, _ = cv2.findContours(body, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    cv2.drawContours(filled, cnts, -1, 1, cv2.FILLED)
    sx, top = spec['x'], spec['top']
    filled[top:y0 + 12, sx - 2:sx + 2] = 1
    return filled


def lantern_parts(cut):
    """Split the lantern cut-out into its string (thin rows on top) and its body."""
    widths = (cut[:, :, 3] > 128).sum(axis=1)
    body_top = int(np.argmax(widths > cut.shape[1] * 0.08))
    return body_top


def build_lantern(name, idx, spec, page, cut, body_top, base_mask, manifest, overlay):
    """Matches the lantern body on the page, then extends its string up to the garland."""
    H, W = page.shape[:2]
    body = cut[body_top:]
    x0, y0, x1, y1 = spec['box']
    pad = 30
    region = (max(x0 - pad, 0), max(y0 - pad, 0), min(x1 + pad, W), min(y1 + pad, H))
    s, bx, by, rmse = match_cutout(body, page, region)

    # In page pixels: the whole cut-out (string included) starts body_top * s above the body.
    cut_top_y = by - body_top * s
    top_y = min(spec['top'], cut_top_y)
    extra = int(round((cut_top_y - top_y) / s))  # string rows to add, in cut-out pixels
    # The string at the very top of the cut-out, repeated upwards.
    string_row = cut[:1].copy()
    full = np.concatenate([np.repeat(string_row, extra, axis=0), cut], axis=0) if extra > 0 else cut
    full, tx, _ = trim(full)
    px, py = bx + tx * s, top_y
    pw, ph = full.shape[1] * s, full.shape[0] * s

    layer_name = f'{name}-lantern-{idx}'
    layer = cv2.resize(full, (int(round(pw * CUTOUT_SCALE)), int(round(ph * CUTOUT_SCALE))), interpolation=cv2.INTER_AREA)
    save_webp(OUT / f'{layer_name}.webp', layer)

    m = place(full, s, px, py, page.shape) | lantern_mask(page, spec)
    base_mask |= cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    overlay.append((m, (px, py, pw, ph), layer_name))

    # Swing from the top of the string.
    ys, xs = np.nonzero(full[:3, :, 3] > 64)
    ox = (xs.mean() / full.shape[1]) if len(xs) else 0.5
    manifest.append({
        'kind': 'lantern',
        'src': f'{layer_name}.webp',
        'left': pct(px, W), 'top': pct(py, H), 'width': pct(pw, W), 'height': pct(ph, H),
        'originX': round(100 * ox, 2), 'originY': 0.0,
    })
    print(f'  lantern  #{idx}  scale {s:.4f}  at ({px:6.1f}, {py:6.1f})  size {pw:5.1f}x{ph:5.1f}  rmse {rmse:5.1f}')


# ───────────────────────────── Peacock tails ─────────────────────────────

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


def tail_mask(page, spec):
    H, W = page.shape[:2]
    poly = np.array(spec['poly'], np.int32)
    gc = np.full((H, W), cv2.GC_BGD, np.uint8)
    cv2.fillPoly(gc, [poly], cv2.GC_PR_FGD)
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
        warm = (h <= 25) & (s > 35) & (v > 150)
        m[cv2.dilate(warm.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, labels, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    keep = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    m = (labels == keep).astype(np.uint8)
    cnts, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cv2.drawContours(m, cnts, -1, 1, cv2.FILLED)
    return m


# ───────────────────────── Figures added to a page ─────────────────────────

def build_added(name, spec, page_shape):
    """A figure laid over the page where `at` says (see ADDED), at CUTOUT_SCALE x the page."""
    H, W = page_shape[:2]
    cut = cv2.imread(str(ART / spec['file']), cv2.IMREAD_UNCHANGED)
    for x0, y0, x1, y1 in spec.get('erase', ()):
        box = cut[y0:y1, x0:x1]
        hsv = cv2.cvtColor(np.ascontiguousarray(box[:, :, :3]), cv2.COLOR_BGR2HSV)
        box[:, :, 3][hsv[:, :, 1] < 60] = 0
    cut, _, _ = trim(clean_cutout(cut))
    cx, top, width = spec['at']
    s = width / cut.shape[1]  # page pixels per cut-out pixel
    out_w, out_h = round(cut.shape[1] * s * CUTOUT_SCALE), round(cut.shape[0] * s * CUTOUT_SCALE)
    # Premultiplied while shrinking, so the clear pixels' hidden colour never fringes the edge.
    f = cut.astype(np.float32)
    f[:, :, :3] *= f[:, :, 3:4] / 255
    small = cv2.resize(f, (out_w, out_h), interpolation=cv2.INTER_AREA)
    a = small[:, :, 3:4]
    small[:, :, :3] = np.where(a > 0, small[:, :, :3] * 255 / np.maximum(a, 1e-6), 0)
    layer = np.clip(small + 0.5, 0, 255).astype(np.uint8)
    layer_name = f'{name}-{spec["name"]}'
    save_webp(OUT / f'{layer_name}.webp', layer, quality=88)
    w, h = cut.shape[1] * s, cut.shape[0] * s
    print(f'  {spec["kind"]:8s} {spec["name"]:10s} at ({cx - w / 2:6.1f}, {top:6.1f})  size {w:6.1f}x{h:6.1f}  (added)')
    return {
        'kind': spec['kind'], 'src': f'{layer_name}.webp',
        'left': pct(cx - w / 2, W), 'top': pct(top, H), 'width': pct(w, W), 'height': pct(h, H),
        'originX': 50.0, 'originY': 100.0,
    }


# ───────────────────── Parts cut straight out of a page ─────────────────────

def fill_poly(shape, polys, scale):
    m = np.zeros(shape[:2], np.uint8)
    for p in polys:
        cv2.fillPoly(m, [np.round(np.array(p, np.float64) * scale).astype(np.int32)], 1)
    return m


def paper_difference(img, scale):
    """How far each pixel is from the plain paper around it (a colour distance, Lab): the
    paper is smooth and evenly cream, so a pale flame stands out from it by its warmer,
    brighter yellow even where its colour is close to the paper's."""
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    s, v = hsv[:, :, 1].astype(int), hsv[:, :, 2].astype(int)
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32)
    # Plain paper: bright, a little cream (never the bluer white of a petal), and smooth.
    grey = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
    edges = cv2.GaussianBlur(np.abs(cv2.Laplacian(grey, cv2.CV_32F)), (0, 0), 2)
    plain = (v > 234) & (s > 15) & (s < 55) & (edges < 3)
    known = cv2.erode(plain.astype(np.uint8), np.ones((7, 7), np.uint8)).astype(np.float32)
    paper = np.zeros_like(lab)
    todo = np.ones(known.shape, bool)
    for sigma in (12 * scale, 30 * scale, 75 * scale):
        den = cv2.GaussianBlur(known, (0, 0), sigma)
        num = cv2.GaussianBlur(lab * known[:, :, None], (0, 0), sigma)
        ok = todo & (den > 0.05)
        paper[ok] = num[ok] / den[ok][:, None]
        todo &= ~ok
    d = lab - paper
    return np.sqrt(d[:, :, 0] ** 2 + (1.6 * d[:, :, 1]) ** 2 + (1.6 * d[:, :, 2]) ** 2)


def metal_of(bgr):
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    h, s, v = hsv[:, :, 0].astype(int), hsv[:, :, 1].astype(int), hsv[:, :, 2].astype(int)
    return ((h >= 6) & (h <= 32) & (s > 60) & (v < 250)) | ((v < 120) & ((h <= 34) | (h >= 160)))


def fill_holes(m):
    cnts, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    out = m.copy()
    cv2.drawContours(out, cnts, -1, 1, cv2.FILLED)
    return out


def part_mask(img, spec, taken, scale, diff):
    """The part's pixels (0/1, page-sized): GrabCut within its outline, or its metal."""
    H, W = img.shape[:2]
    region = fill_poly(img.shape, [spec['poly']], scale)
    region[taken > 0] = 0
    ys, xs = np.nonzero(region)
    pad = int(14 * scale)
    x0, y0 = max(xs.min() - pad, 0), max(ys.min() - pad, 0)
    x1, y1 = min(xs.max() + pad + 1, W), min(ys.max() + pad + 1, H)
    crop, reg = img[y0:y1, x0:x1], region[y0:y1, x0:x1]
    sure = fill_poly(img.shape, spec.get('sure', ()), scale)
    for cx, cy, rx, ry in spec.get('sure_ellipses', ()):
        cv2.ellipse(sure, (int(cx * scale), int(cy * scale)), (int(rx * scale), int(ry * scale)), 0, 0, 360, 1, -1)
    sure = sure[y0:y1, x0:x1] & reg
    # Boxes where brass belongs to another part (a lamp standing behind flowers).
    no_metal = np.zeros(reg.shape, bool)
    for bx0, by0, bx1, by1 in spec.get('not_metal', ()):
        box = np.zeros((H, W), bool)
        box[int(by0 * scale):int(by1 * scale), int(bx0 * scale):int(bx1 * scale)] = True
        no_metal |= box[y0:y1, x0:x1]
    no_metal &= metal_of(crop)
    how = spec.get('how', 'grabcut')
    if how == 'metal':
        m = (reg & metal_of(crop)).astype(np.uint8)
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    else:
        gc = np.full(reg.shape, cv2.GC_BGD, np.uint8)
        gc[reg > 0] = cv2.GC_PR_FGD
        gc[sure > 0] = cv2.GC_FGD
        gc[no_metal & (sure == 0)] = cv2.GC_BGD
        bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
        cv2.grabCut(crop, gc, None, bgd, fgd, 8, cv2.GC_INIT_WITH_MASK)
        m = ((gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD)).astype(np.uint8)
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        m |= sure
    n, labels, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    if n > 1:
        big = stats[1:, cv2.CC_STAT_AREA].max()
        keep = np.zeros(n, bool)
        keep[1:] = stats[1:, cv2.CC_STAT_AREA] >= max(big * 0.02, 12 * scale * scale)
        m = keep[labels].astype(np.uint8)
    if spec['kind'] == 'prop':
        m = fill_holes(m) & reg
        # Filling may close flowers around brass behind them: keep that brass out (but not
        # a flower's small golden heart).
        nm = (no_metal & (sure == 0)).astype(np.uint8)
        n, labels, stats, _ = cv2.connectedComponentsWithStats(nm, 8)
        big = np.zeros(n, bool)
        big[1:] = stats[1:, cv2.CC_STAT_AREA] > 150 * scale * scale
        m[big[labels]] = 0
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    if spec.get('flames'):
        # A flame is as pale as the paper behind it: its outline is given, and within it
        # only what is not plain paper is kept.
        flames = np.zeros((H, W), np.uint8)
        for cx, cy, rx, ry in spec['flames']:
            cv2.ellipse(flames, (round(cx * scale), round(cy * scale)), (round(rx * scale), round(ry * scale)), 0, 0, 360, 1, -1)
        flames = flames[y0:y1, x0:x1] & (diff[y0:y1, x0:x1] > 3)
        m |= cv2.morphologyEx(flames.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    out = np.zeros((H, W), np.uint8)
    out[y0:y1, x0:x1] = m
    return out


def spread_colours(img, known, where, sigmas=(3, 8, 20)):
    """Colours for the `where` pixels, carried over from the nearest `known` ones."""
    out = img.astype(np.float32).copy()
    todo = where.astype(bool) & ~known.astype(bool)
    k = known.astype(np.float32)
    for s in sigmas:
        if not todo.any():
            break
        den = cv2.GaussianBlur(k, (0, 0), s)
        num = cv2.GaussianBlur(out * k[:, :, None], (0, 0), s)
        ok = todo & (den > 0.02)
        out[ok] = num[ok] / den[ok][:, None]
        k = k.copy()
        k[ok] = 1
        todo &= ~ok
    return np.clip(out, 0, 255).astype(np.uint8)


def build_parts_page(name):
    """Cuts every part of a PARTS page out of its (2x) artwork; writes the layers and base."""
    page1 = read_rgb(ART / f'{name}.jpg')
    H, W = page1.shape[:2]
    hires = ART / 'hires' / f'{name}@2x.jpg'
    page = read_rgb(hires) if hires.exists() else page1
    S = page.shape[1] / W  # source pixels per page pixel
    specs = {spec['name']: spec for spec in PARTS[name]}
    masks, taken = {}, np.zeros(page.shape[:2], np.uint8)
    diff = paper_difference(page, S)
    # Front parts first, so each part behind knows what covers it.
    todo = list(specs)
    while todo:
        ready = [n for n in todo if all(f in masks for f in specs[n].get('front', ()))]
        if not ready:
            sys.exit(f'{name}: PARTS `front` lists form a loop')
        for part in ready:
            front = np.zeros_like(taken)
            for f in specs[part].get('front', ()):
                front |= masks[f]
            masks[part] = part_mask(page, specs[part], front, S, diff)
            todo.remove(part)

    base_mask = np.zeros(page.shape[:2], np.uint8)
    layers, overlay = [], []
    bleed = int(round(6 * S))
    for part in PART_DRAW_ORDER.get(name, list(specs)):
        spec, m = specs[part], masks[part]
        kind = spec['kind']
        # Continued a little under the parts in front, in its own colours.
        front = np.zeros_like(m)
        for f in spec.get('front', ()):
            front |= masks[f]
        tuck = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(12 * S) | 1,) * 2)) & front
        whole = m | tuck
        soft = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.45 * S)
        alpha = np.where(tuck > 0, 1.0, np.clip(soft * (cv2.dilate(m, np.ones((3, 3), np.uint8)) > 0), 0, 1))
        colours = spread_colours(page, m, tuck) if tuck.any() else page

        ys, xs = np.nonzero(whole)
        x0, y0, x1, y1 = xs.min() - 2, ys.min() - 2, xs.max() + 3, ys.max() + 3
        # Parts cut by the page edge get a little bleed, so a turn never shows a gap there.
        px0, py0 = max(0, -x0) + (bleed if x0 <= 2 else 0), max(0, -y0) + (bleed if y0 <= 2 else 0)
        px1 = max(0, x1 - page.shape[1]) + (bleed if x1 >= page.shape[1] - 2 else 0)
        py1 = max(0, y1 - page.shape[0]) + (bleed if y1 >= page.shape[0] - 2 else 0)
        x0, y0 = max(x0, 0), max(y0, 0)
        x1, y1 = min(x1, page.shape[1]), min(y1, page.shape[0])
        rgba = np.dstack([colours[y0:y1, x0:x1], (alpha[y0:y1, x0:x1] * 255 + 0.5).astype(np.uint8)])
        rgba = cv2.copyMakeBorder(rgba, py0, py1, px0, px1, cv2.BORDER_REPLICATE)
        # Cut-outs are kept at CUTOUT_SCALE x the page (the 2x source already is).
        target = CUTOUT_SCALE / S
        if abs(target - 1) > 1e-3:
            rgba = cv2.resize(rgba, None, fx=target, fy=target, interpolation=cv2.INTER_AREA if target < 1 else cv2.INTER_CUBIC)
        layer_name = f'{name}-{part}'
        save_webp(OUT / f'{layer_name}.webp', rgba, quality=88)

        lx, ly = (x0 - px0) / S, (y0 - py0) / S
        lw, lh = (x1 - x0 + px0 + px1) / S, (y1 - y0 + py0 + py1) / S
        pvx, pvy = spec.get('pivot', ((xs.min() + xs.max()) / 2 / S, ys.max() / S))
        entry = {
            'kind': kind, 'src': f'{layer_name}.webp',
            'left': pct(lx, W), 'top': pct(ly, H), 'width': pct(lw, W), 'height': pct(lh, H),
            'originX': round(100 * (pvx - lx) / lw, 2), 'originY': round(100 * (pvy - ly) / lh, 2),
        }
        if 'flames' in spec:
            entry['glows'] = [[round(100 * (gx - lx) / lw, 2), round(100 * (gy - ly) / lh, 2)] for gx, gy, _, _ in spec['flames']]
        layers.append(entry)

        grow = cv2.dilate(whole, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(5 * S) | 1,) * 2))
        for bx0, by0, bx1, by1 in spec.get('protect', ()):
            sl = np.s_[int(by0 * S):int(by1 * S), int(bx0 * S):int(bx1 * S)]
            grow[sl] = whole[sl]
        base_mask |= grow
        overlay.append((cv2.resize(m, (W, H), interpolation=cv2.INTER_NEAREST), (lx, ly, lw, lh), layer_name))
        print(f'  {kind:8s} {part:10s} at ({lx:6.1f}, {ly:6.1f})  size {lw:6.1f}x{lh:6.1f}  {int(m.sum() / S / S)} px')

    base = cv2.inpaint(page, base_mask, int(round(5 * S)), cv2.INPAINT_TELEA)
    base1 = cv2.resize(base, (W, H), interpolation=cv2.INTER_AREA) if S != 1 else base
    cv2.imwrite(str(OUT / f'{name}-base.jpg'), base1, [cv2.IMWRITE_JPEG_QUALITY, 88])
    if S >= 2:
        b2 = cv2.resize(base, (W * 2, H * 2), interpolation=cv2.INTER_AREA) if S != 2 else base
        Image.fromarray(cv2.cvtColor(b2, cv2.COLOR_BGR2RGB)).save(OUT / f'{name}-base@2x.webp', 'WEBP', quality=82, method=6)
    preview(name, page1, cv2.resize(base_mask, (W, H), interpolation=cv2.INTER_NEAREST), overlay)
    debug_write(f'{name}-base.png', base1)
    composite(name, base1, layers)
    return {'base': f'{name}-base.jpg', 'width': W, 'height': H, 'layers': layers}


# ───────────────────────────── Debug previews ─────────────────────────────

def preview(name, page, base_mask, overlay):
    if not DEBUG_ON:
        return
    over = page.copy()
    over[base_mask > 0] = (0.45 * over[base_mask > 0] + 0.55 * np.array([255, 0, 255])).astype(np.uint8)
    for m, (x, y, w, h), label in overlay:
        cnts, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        cv2.drawContours(over, cnts, -1, (0, 255, 0), 1)
        cv2.rectangle(over, (int(x), int(y)), (int(x + w), int(y + h)), (0, 200, 255), 1)
    debug_write(f'{name}-mask.png', over)


def composite(name, base, layers):
    """The rebuilt page at rest (base + every layer), to compare with the original."""
    if not DEBUG_ON:
        return
    H, W = base.shape[:2]
    canvas = base.astype(np.float32)
    for layer in layers:
        img = cv2.imread(str(OUT / layer['src']), cv2.IMREAD_UNCHANGED)
        x, y = layer['left'] * W / 100, layer['top'] * H / 100
        w, h = layer['width'] * W / 100, layer['height'] * H / 100
        img = cv2.resize(img, (max(int(round(w)), 1), max(int(round(h)), 1)), interpolation=cv2.INTER_AREA)
        ix, iy = int(round(x)), int(round(y))
        sx0, sy0, sx1, sy1 = max(ix, 0), max(iy, 0), min(ix + img.shape[1], W), min(iy + img.shape[0], H)
        part = img[sy0 - iy:sy1 - iy, sx0 - ix:sx1 - ix].astype(np.float32)
        a = part[:, :, 3:4] / 255
        canvas[sy0:sy1, sx0:sx1] = canvas[sy0:sy1, sx0:sx1] * (1 - a) + part[:, :, :3] * a
    debug_write(f'{name}-composite.png', canvas.astype(np.uint8))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    names = sorted(set(CUTOUTS) | set(LANTERNS) | set(TAILS) | set(PARTS) | set(ADDED))
    # --only page-09-varmala,page-10-pavilion rebuilds just those pages.
    only = next((a.split('=', 1)[1].split(',') for a in sys.argv if a.startswith('--only=')), None)
    manifest = {}
    if only:
        manifest = json.loads((OUT / 'layers.json').read_text(encoding='utf-8'))
        manifest = {k: v for k, v in manifest.items() if k in names}  # pages no longer layered
        names = [n for n in names if n in only]
    for old in OUT.glob('*.webp'):
        if not only or any(old.name.startswith(n + '-') for n in names):
            old.unlink()
    lantern = clean_cutout(cv2.imread(str(ART / LANTERN_CUTOUT), cv2.IMREAD_UNCHANGED))
    lantern, _, _ = trim(lantern)
    lantern_body_top = lantern_parts(lantern)

    for name in names:
        print(name)
        if name in PARTS:
            manifest[name] = build_parts_page(name)
            continue
        page = read_rgb(ART / f'{name}.jpg')
        H, W = page.shape[:2]
        base_mask = np.zeros((H, W), np.uint8)
        covered = np.zeros((H, W), np.uint8)
        layers, overlay = [], []
        counts = {}
        drawn = np.zeros((H, W), np.uint8)   # what the cut-outs cover at rest
        removed = np.zeros((H, W), np.uint8)  # painted originals erased from the base
        for spec in CUTOUTS.get(name, []):
            counts[spec['kind']] = counts.get(spec['kind'], 0) + 1
            m, r = build_cutout(name, counts[spec['kind']], spec, page, base_mask, layers, overlay)
            drawn |= m
            removed |= r
            if spec['kind'] == 'peacock':
                covered |= cv2.dilate(m, np.ones((25, 25), np.uint8))
        for i, spec in enumerate(LANTERNS.get(name, [])):
            build_lantern(name, i + 1, spec, page, lantern, lantern_body_top, base_mask, layers, overlay)
        tails = []
        for spec in TAILS.get(name, []):
            px, py = spec['pivot']
            if covered[min(py, H - 1), min(px, W - 1)]:
                # The whole bird is a cut-out now: paint the old tail out from under it.
                gone = cv2.dilate(tail_mask(page, spec), np.ones((9, 9), np.uint8))
                base_mask |= gone
                removed |= gone
                print(f'  tail at {spec["pivot"]} painted out: its peacock is a cut-out')
                continue
            tails.append(spec)
        # Painted tails sit behind the cut-outs: they are part of the scenery.
        tail_layers = []
        for i, spec in enumerate(tails):
            cut_layer(page, tail_mask(page, spec), spec['pivot'], f'{name}-tail-{i + 1}', 'tail', base_mask, tail_layers)
        layers = tail_layers + layers
        added = [build_added(name, spec, page.shape) for spec in ADDED.get(name, [])]
        layers += added
        if added:
            # The flat picture (weak devices, or while layers fail to load) must show the
            # added figures too: the page with them laid on, as they sit at rest.
            flat = page.astype(np.float32)
            for entry in added:
                img = cv2.imread(str(OUT / entry['src']), cv2.IMREAD_UNCHANGED).astype(np.float32)
                x, y = entry['left'] * W / 100, entry['top'] * H / 100
                w, h = entry['width'] * W / 100, entry['height'] * H / 100
                # Sub-pixel placement: resample straight into page space.
                m = np.array([[img.shape[1] / w, 0, -x * img.shape[1] / w], [0, img.shape[0] / h, -y * img.shape[0] / h]])
                img[:, :, :3] *= img[:, :, 3:4] / 255
                on = cv2.warpAffine(img, m, (W, H), flags=cv2.INTER_AREA | cv2.WARP_INVERSE_MAP)
                flat = flat * (1 - on[:, :, 3:4] / 255) + on[:, :, :3]
            cv2.imwrite(str(OUT / f'{name}-flat.jpg'), np.clip(flat + 0.5, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90])

        # Erased originals the new cut-outs do not cover show as inpainting even at rest.
        bare = int((removed & ~drawn).sum())
        if removed.any():
            print(f'  erased but uncovered: {bare} px ({100 * bare / max(int(removed.sum()), 1):.0f}% of what was erased)')
        base = cv2.inpaint(page, base_mask, 7, cv2.INPAINT_TELEA)
        cv2.imwrite(str(OUT / f'{name}-base.jpg'), base, [cv2.IMWRITE_JPEG_QUALITY, 88])
        preview(name, page, base_mask, overlay)
        debug_write(f'{name}-base.png', base)
        composite(name, base, layers)
        manifest[name] = {'base': f'{name}-base.jpg', 'width': W, 'height': H, 'layers': layers}

    (OUT / 'layers.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    print(f'wrote {OUT / "layers.json"}')


if __name__ == '__main__':
    main()
