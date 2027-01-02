"""
Removes the painted couple from pages where an added figure takes their place (see ADDED
in build-motion-layers.py): the mehendi hands on the Mehandi page, Lord Ganesh on the
Mandap Muhurat page.

Both pages are mirror-image designs: the domes, columns, topiaries, banana leaves and
lotuses on one side match those on the other. Where the couple was, the scenery is taken
from the other half, mirrored. Where the mirrored spot is itself something drawn only once
(a peacock, or the couple's own dress or bench crossing the middle), it is filled with
`texture` (the page's own bushes, shifted across) or, failing that, from the surrounding
pixels. The added figure covers most of the area.

Reads  src/assets/patrika/originals/<page>.jpg   (the artwork as drawn)
Writes src/assets/patrika/<page>.jpg             (without the couple)

    python scripts/remove-painted-couples.py [--only page-03-celebration]
then, for each page changed
    python scripts/build-motion-layers.py --only=<page>
    python scripts/build-hires-artwork.py --esrgan path/to/realesrgan-ncnn-vulkan.exe --only <page>
    python scripts/build-pop-derivatives.py
    python scripts/build-artwork-previews.py
"""
import argparse
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'src' / 'assets' / 'patrika'

# Per page (page pixels):
#   couple   outline around the couple (and bench), a little outside them
#   unique   outlines of things drawn once, never to be mirrored
#   texture  (from_y, shift): below from_y, spots that cannot be mirrored take the page's
#            own pixels from `shift` px to the left (bushes continued behind the figure)
PAGES = {
    'page-03-celebration': {
        'couple': [(334, 1308), (338, 1250), (348, 1185), (364, 1120), (384, 1055), (408, 985), (428, 905),
                   (442, 845), (452, 795), (464, 758), (490, 728), (512, 714), (545, 718), (552, 745),
                   (585, 745), (605, 730), (640, 728), (668, 750), (675, 790), (705, 805), (736, 818), (736, 1308)],
        'texture': (1150, 170),
    },
    'page-08-arch-peacocks': {
        'couple': [(38, 1200), (42, 1150), (52, 1112), (50, 1072), (92, 1040), (112, 1000), (118, 950), (128, 905),
                   (150, 880), (170, 862), (200, 852), (222, 838), (250, 842), (265, 865), (268, 893), (292, 905),
                   (304, 935), (310, 985), (322, 1045), (330, 1064), (360, 1066), (362, 1102), (344, 1110),
                   (352, 1150), (370, 1200)],
        # The peacock standing on the right, with its tail.
        'unique': [[(350, 1200), (372, 1120), (410, 1050), (460, 1005), (530, 985), (555, 955), (600, 948),
                    (615, 990), (600, 1040), (575, 1060), (560, 1110), (520, 1120), (470, 1160), (445, 1200)]],
    },
}


def polygon(shape, points):
    m = np.zeros(shape[:2], np.uint8)
    cv2.fillPoly(m, [np.array(points, np.int32)], 1)
    return m


def remove_couple(name, spec):
    page = cv2.imread(str(ART / 'originals' / f'{name}.jpg'))
    hole = cv2.dilate(polygon(page.shape, spec['couple']), np.ones((7, 7), np.uint8))
    drawn_once = hole.copy()
    for points in spec.get('unique', ()):
        drawn_once |= polygon(page.shape, points)
    # A mirrored pixel is usable unless its source is drawn only once (or is the couple).
    unusable = cv2.flip(drawn_once, 1)
    filled = page.copy()
    mirror = (hole > 0) & (unusable == 0)
    filled[mirror] = cv2.flip(page, 1)[mirror]
    rest = (hole > 0) & (unusable > 0)
    textured = np.zeros_like(rest)
    if 'texture' in spec:
        from_y, shift = spec['texture']
        textured = rest & (np.arange(page.shape[0])[:, None] >= from_y)
        filled[textured] = np.roll(page, shift, axis=1)[textured]
    filled = cv2.inpaint(filled, (rest & ~textured).astype(np.uint8), 5, cv2.INPAINT_TELEA)
    # A soft edge, so no seam shows where the fill meets the painting.
    soft = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 2)[:, :, None]
    out = page * (1 - soft) + filled * soft
    cv2.imwrite(str(ART / f'{name}.jpg'), np.clip(out + 0.5, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])
    print(f'{name}.jpg: couple removed, {int(mirror.sum())} px mirrored, {int(textured.sum())} px textured, '
          f'{int((rest & ~textured).sum())} px filled in')


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--only', default='', help='only pages whose name contains this')
    args = parser.parse_args()
    for name, spec in PAGES.items():
        if args.only in name:
            remove_couple(name, spec)


if __name__ == '__main__':
    main()
