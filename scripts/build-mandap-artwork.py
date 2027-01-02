"""
Makes the Mandap Muhurat page artwork without the painted couple on the bench, so that
Lord Ganesh (an added figure, see ADDED in build-motion-layers.py) sits in their place.

The page is a mirror-image design: the dome, columns, topiaries, banana leaves and lotuses
on the left match those on the right. Where the couple was, the scenery is taken from the
right half, mirrored. Where the mirrored spot is itself something drawn only once (the
second peacock, or the couple's own bench crossing the middle), it is filled in from the
surrounding pixels instead. Ganesh covers nearly all of the area; what shows around him is
mostly the mirrored scenery.

Reads  src/assets/patrika/originals/page-08-arch-peacocks.jpg   (the artwork as drawn)
Writes src/assets/patrika/page-08-arch-peacocks.jpg             (without the couple)

    python scripts/build-mandap-artwork.py
then
    python scripts/build-motion-layers.py --only=page-08-arch-peacocks
    python scripts/build-hires-artwork.py --esrgan path/to/realesrgan-ncnn-vulkan.exe --only page-08
    python scripts/build-pop-derivatives.py
    python scripts/build-artwork-previews.py
"""
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'src' / 'assets' / 'patrika'
SOURCE = ART / 'originals' / 'page-08-arch-peacocks.jpg'
TARGET = ART / 'page-08-arch-peacocks.jpg'

# Outline around the couple and their bench, a little outside them (page pixels).
COUPLE = [(38, 1200), (42, 1150), (52, 1112), (50, 1072), (92, 1040), (112, 1000), (118, 950), (128, 905),
          (150, 880), (170, 862), (200, 852), (222, 838), (250, 842), (265, 865), (268, 893), (292, 905),
          (304, 935), (310, 985), (322, 1045), (330, 1064), (360, 1066), (362, 1102), (344, 1110),
          (352, 1150), (370, 1200)]
# The peacock standing on the right, with its tail: drawn once, so never mirrored.
PEACOCK = [(350, 1200), (372, 1120), (410, 1050), (460, 1005), (530, 985), (555, 955), (600, 948),
           (615, 990), (600, 1040), (575, 1060), (560, 1110), (520, 1120), (470, 1160), (445, 1200)]


def polygon(shape, points):
    m = np.zeros(shape[:2], np.uint8)
    cv2.fillPoly(m, [np.array(points, np.int32)], 1)
    return m


def main():
    page = cv2.imread(str(SOURCE))
    hole = cv2.dilate(polygon(page.shape, COUPLE), np.ones((7, 7), np.uint8))
    # A mirrored pixel is usable unless its source is the peacock or the couple itself.
    unusable = cv2.flip(polygon(page.shape, PEACOCK) | hole, 1)
    filled = page.copy()
    mirror = (hole > 0) & (unusable == 0)
    filled[mirror] = cv2.flip(page, 1)[mirror]
    rest = ((hole > 0) & (unusable > 0)).astype(np.uint8)
    filled = cv2.inpaint(filled, rest, 5, cv2.INPAINT_TELEA)
    # A soft edge, so no seam shows where the fill meets the painting.
    soft = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 2)[:, :, None]
    out = page * (1 - soft) + filled * soft
    cv2.imwrite(str(TARGET), np.clip(out + 0.5, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])
    print(f'{TARGET.name}: couple removed, {int(mirror.sum())} px mirrored, {int(rest.sum())} px filled in')


if __name__ == '__main__':
    main()
