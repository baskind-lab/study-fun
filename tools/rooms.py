#!/usr/bin/env python3
"""The rooms behind the subjects' doors, from photographs that look all the way round (Poly Haven, CC0).

Run after a change here:  pip install numpy scipy pillow && python3 tools/rooms.py [folder that keeps the photographs]
Writes src/images/rooms/<subject>.webp, a strip of the whole room that joins its own end, and src/images/rooms/<subject>-blurred.webp,
what one sees there looking straight ahead, a little out of focus, for behind the screens.
"""
import sys, tempfile, urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageEnhance, ImageFilter
from scipy.ndimage import map_coordinates

OUT = Path(__file__).parent.parent / 'src/images/rooms'
PHOTOS = Path(sys.argv[1] if len(sys.argv) > 1 else tempfile.gettempdir())
WIDE, HIGH = 2080, 300
SIDE = 900  # of the picture behind the screens
ROOMS = {  # the photograph; the strip: where it begins (0-1 of the way round) and its middle (0.5 is the horizon);
    # and behind the screens: where to look, and how many degrees down
    'math': ('pine_attic', 0.36, 0.49, 0.54, -14),
    'heb': ('reading_room', 0.52, 0.52, 0.72, 14),
    'eng': ('leadenhall_market', 0.3, 0.46, 0.5, 4),
    'tanakh': ('small_cave', 0.38, 0.5, 0.6, 4),
    'sci': ('hall_of_finfish', 0.12, 0.5, 0.25, -2),
    'mol': ('lookout', 0.28, 0.5, 0.45, 8),
}


def ahead(whole, look, pitch):
    """A plain photograph, 95 degrees wide, taken out of the one that looks all the way round."""
    a = np.asarray(whole, float)
    h, w, _ = a.shape
    y, x = (np.mgrid[0:SIDE, 0:SIDE] / SIDE * 2 - 1) * np.tan(np.radians(95 / 2))
    p = np.radians(pitch)
    down, front = y * np.cos(p) + np.sin(p), np.cos(p) - y * np.sin(p)
    u = (look + np.arctan2(x, front) / (2 * np.pi)) % 1 * (w - 1)
    v = (0.5 + np.arctan2(down, np.hypot(x, front)) / np.pi) * (h - 1)
    im = Image.fromarray(np.stack([map_coordinates(a[..., c], (v, u), order=1) for c in range(3)], -1).astype('uint8'))
    return ImageEnhance.Brightness(im.filter(ImageFilter.GaussianBlur(2))).enhance(0.85)


OUT.mkdir(exist_ok=True)
for name, (photo, first, down, look, pitch) in ROOMS.items():
    file = PHOTOS / f'{photo}.jpg'
    if not file.exists():
        url = f'https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/{photo}.jpg'
        file.write_bytes(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'rooms.py'})).read())
    im = Image.open(file)
    im.draft('RGB', (WIDE, WIDE // 2))
    whole = im.convert('RGB')
    w, h = whole.size
    tall = w * HIGH // WIDE
    top = int(h * down - tall / 2)
    im = whole.crop((0, top, w, top + tall)).resize((WIDE, HIGH), Image.LANCZOS)
    im = ImageChops.offset(im, -int(WIDE * first), 0)
    im.save(OUT / f'{name}.webp', quality=72, method=6)
    ahead(whole, look, pitch).save(OUT / f'{name}-blurred.webp', quality=72, method=6)
