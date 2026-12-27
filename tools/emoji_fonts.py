#!/usr/bin/env python3
"""The site's pictures: every emoji written in src/ becomes a tiny font with Microsoft's Fluent 3D picture (MIT licence).

Run after using a new emoji:  pip install fonttools brotli imagequant numpy pillow && python3 tools/emoji_fonts.py
Writes public/pics/*.woff2 and their names in src/cabin/pictures.json; an emoji that has no 3D picture stays the phone's own.
"""
import io, json, re, subprocess, tempfile, urllib.parse, urllib.request
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path

import imagequant
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import newTable
from fontTools.ttLib.tables._g_l_y_f import Glyph as Outline
from fontTools.ttLib.tables.sbixGlyph import Glyph
from fontTools.ttLib.tables.sbixStrike import Strike
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).parent.parent
OUT, LIST = ROOT / 'public/pics', ROOT / 'src/cabin/pictures.json'
SET = 'microsoft/fluentui-emoji'
PX, EM = 136, 1000  # the picture's size in pixels; the font's units
ONE = '[\U0001F000-\U0001F1E5\U0001F200-\U0001F3FA\U0001F400-\U0001FAFF\u2300-\u23FF\u25A0-\u27BF\u2B00-\u2BFF\u2934\u2935]'
EMOJI = re.compile(f'{ONE}\uFE0F?(?:\u200D[{ONE[1:-1]}\u2640\u2642]\uFE0F?)*')
# groups that the set draws as black shapes: made of its faces
GROUPS = {'👨‍👩‍👧': '👨👩👧', '👪': '👨👩👦', '👩‍👧': '👩👧', '👨‍👦': '👨👦', '👫': '👦👧', '🧑‍🧒': '👩👦', '🧑‍🤝‍🧑': '👦👧'}
HUE = {'🟣': 14, '🟪': 14, '💜': 10, '🟠': 9, '🟧': 9, '🔶': 9}  # colours a child has to tell apart: purple/blue, orange/red

bare = lambda s: s.replace('\uFE0F', '')
code = lambda s: '-'.join(f'{ord(c):x}' for c in bare(s))


def get(path):
    url = f'https://raw.githubusercontent.com/{SET}/main/{urllib.parse.quote(path)}'
    for last in (False, False, True):
        try:
            return urllib.request.urlopen(url, timeout=30).read()
        except OSError:
            if last:
                raise


def used():
    """The emoji of the site. A sign that is text by nature (✔, ↔) counts only where it is always asked for as a picture."""
    found = set()
    for f in [*ROOT.glob('src/**/*.ts'), *ROOT.glob('src/**/*.svelte')]:
        found |= set(EMOJI.findall(f.read_text()))
    text = {e for e in found if len(e) == 1 and e < '\U0001F000' and e + '\uFE0F' in found} | set(SIGNS)
    return {bare(e) for e in found} - text


def pictures(want):
    """Emoji → its 3D picture."""
    with tempfile.TemporaryDirectory() as d:  # only the list of files
        subprocess.run(['git', 'clone', '-q', '--depth=1', '--filter=blob:none', '--no-checkout', f'https://github.com/{SET}', d], check=True)
        ls = ['git', '-C', d, '-c', 'core.quotepath=off', 'ls-tree', '-r', '--name-only', 'HEAD']
        files = subprocess.run(ls, check=True, capture_output=True, text=True).stdout.splitlines()
    png = {}
    for f in sorted(files, key=lambda f: '/Default/' not in f):  # yellow skin first
        if '/3D/' in f and f.endswith('.png'):
            png.setdefault(f.split('/')[1], f)
    with ThreadPoolExecutor(20) as pool:
        meta = [f for f in files if f.endswith('/metadata.json')]
        path = {bare(json.loads(m)['glyph']): png.get(f.split('/')[1]) for f, m in zip(meta, pool.map(get, meta))}
        faces = {bare(c) for e in want if e in GROUPS for c in GROUPS[e]}
        have = [e for e in want | faces if e not in GROUPS and path.get(e)]
        pic = {e: Image.open(io.BytesIO(b)).convert('RGBA') for e, b in zip(have, pool.map(lambda e: get(path[e]), have))}
    for e in want & GROUPS.keys():
        n = len(GROUPS[e])
        group = Image.new('RGBA', (256, 256))
        for i, face in enumerate(GROUPS[e]):
            m = pic[face].resize((150, 150))
            x, y = (i * 106, 53) if n == 2 else ((0, 20), (106, 20), (53, 106))[i]
            group.alpha_composite(m, (x, y))
        pic[e] = group
    return {e: p for e, p in pic.items() if e in want}


def lit(shape, paint, depth):
    """A shape (a mask) in this paint, `depth` pixels thick, rounded at its edges and lit from the top left."""
    z = np.asarray(shape.filter(ImageFilter.GaussianBlur(depth)), float) / 255 * depth * 2.2
    dy, dx = np.gradient(z)
    n = np.dstack([-dx, -dy, np.ones_like(z)]) / np.sqrt(dx**2 + dy**2 + 1)[..., None]
    light = np.array([-0.5, -0.6, 0.62])
    glint = np.clip(n @ (light + [0, 0, 1]) / np.linalg.norm(light + [0, 0, 1]), 0, 1) ** 40
    rgb = np.asarray(paint.convert('RGB'), float) * (0.45 + 0.88 * np.clip(n @ light, 0, 1))[..., None] + 90 * glint[..., None]
    out = Image.fromarray(np.clip(rgb, 0, 255).astype('uint8')).convert('RGBA')
    out.putalpha(shape)
    return out


def sign(strokes):
    """A sign of thick strokes, in gilded wood with a dark rim, so it shows on every board."""
    rim, face = (Image.new('L', (512, 512)) for _ in range(2))
    for mask, w in (rim, 128), (face, 74):
        draw = ImageDraw.Draw(mask)
        for line in strokes:
            draw.line(line, 255, w, joint='curve')
            for x, y in line:
                draw.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), 255)
    im = lit(rim, Image.new('RGB', rim.size, '#3f1c06'), 8)
    im.alpha_composite(lit(face, Image.new('RGB', face.size, '#ffd36b'), 12))
    return im


def flag():
    """Israel's flag, waving."""
    w, h = 480, 348
    cloth = Image.new('RGB', (w, h), '#fbfbff')
    draw, blue = ImageDraw.Draw(cloth), '#1550c0'
    for y in 34, h - 34 - 54:
        draw.rectangle((0, y, w, y + 54), blue)
    for turn in 0, 180:
        draw.regular_polygon((w / 2, h / 2, 66), 3, turn, outline=blue, width=13)
    wave = lambda x: 24 * np.sin(x / w * 2 * np.pi * 1.1)
    xs = np.arange(w)
    out = np.zeros((512, 512, 4), 'uint8')
    slope = np.gradient(wave(xs))
    for x in xs:
        top = int(82 + wave(x))
        shade = 0.86 - slope[x] * 0.42
        out[top : top + h, x + 16, :3] = np.clip(np.asarray(cloth)[:, x] * shade, 0, 255)
        out[top : top + h, x + 16, 3] = 255
    return Image.fromarray(out)


def arc(a, b, r=150):
    return [(256 + r * np.cos(t), 256 + r * np.sin(t)) for t in np.radians(np.linspace(a, b, 24))]


# drawn here: the signs on the buttons, and the flag (the 3D set has no flags)
SIGNS = {
    '✔': [[(90, 270), (205, 385), (420, 130)]],
    '✕': [[(120, 120), (392, 392)], [(392, 120), (120, 392)]],
    '➜': [[(80, 256), (425, 256)], [(290, 115), (430, 256), (290, 397)]],
    '▶': [[(170, 110), (400, 256), (170, 402), (170, 110)], [(220, 256), (300, 256)], [(215, 200), (215, 312)]],
    '◀': [[(342, 110), (112, 256), (342, 402), (342, 110)], [(292, 256), (212, 256)], [(297, 200), (297, 312)]],
    '↺': [arc(-60, 230), [(70, 90), (110, 190), (215, 165)]],
    '⌫': [[(180, 120), (60, 256), (180, 392), (450, 392), (450, 120), (180, 120)], [(235, 205), (345, 307)], [(345, 205), (235, 307)]],
}
FLAG = '🇮🇱'


def png(job):
    e, im = job
    if e in HUE:
        h, s, v = im.convert('RGB').convert('HSV').split()
        rgb = Image.merge('HSV', (h.point(lambda x: (x + HUE[e]) % 256), s, v)).convert('RGB')
        im = Image.merge('RGBA', (*rgb.split(), im.getchannel('A')))
    im = ImageOps.contain(im, (PX, PX), Image.LANCZOS)
    out = io.BytesIO()
    imagequant.quantize_pil_image(im, dithering_level=0.6, max_colors=64).save(out, 'PNG', optimize=True)
    return e, out.getvalue()


def font(name, pics):
    """One woff2 with these pictures; joined emoji (👨‍🍳) are ligatures of their parts."""
    chars = sorted({c for e in pics for c in e} | {'\uFE0F'})
    glyphs = {e: f'e{i}' for i, e in enumerate(sorted(pics))}
    part = {c: glyphs.get(c, f'u{ord(c):x}') for c in chars}
    order = ['.notdef', *dict.fromkeys([*part.values(), *glyphs.values()])]
    wide = 1200
    fb = FontBuilder(EM, isTTF=True)
    DAY = 3_800_000_000  # any fixed day, in seconds since 1904
    fb.setupHead(unitsPerEm=EM, created=DAY, modified=DAY)
    fb.font.recalcTimestamp = False  # the same pictures make the same files
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap({ord(c): g for c, g in part.items()})
    pen = TTGlyphPen(None)  # an outline with no area: it only says how much room the picture takes
    pen.moveTo((50, -200))
    pen.lineTo((1150, 900))
    pen.closePath()
    box = pen.glyph()
    fb.setupGlyf({g: box if g in glyphs.values() else Outline() for g in order})
    fb.setupHorizontalMetrics({g: (wide if g in glyphs.values() else 0, 0) for g in order})
    fb.setupHorizontalHeader(ascent=950, descent=-250)
    fb.setupNameTable({'familyName': 'Pics', 'styleName': 'Regular'})
    fb.setupOS2(sTypoAscender=950, sTypoDescender=-250, usWinAscent=950, usWinDescent=250)
    fb.setupPost(keepGlyphNames=False)
    joined = [e for e in pics if len(e) > 1]
    if joined:
        lig = '\n'.join(f"sub {' '.join(part[c] for c in e)} by {glyphs[e]};" for e in sorted(joined, key=lambda e: (-len(e), e)))
        fb.addOpenTypeFeatures(f'feature ccmp {{ {lig} }} ccmp;')
    strike = Strike(ppem=round(PX / 1.1), resolution=72)
    for g in order:
        strike.glyphs[g] = Glyph(glyphName=g)
    for e, data in pics.items():
        strike.glyphs[glyphs[e]] = Glyph(glyphName=glyphs[e], graphicType='png ', imageData=data)
    fb.font['sbix'] = sbix = newTable('sbix')
    sbix.strikes = {strike.ppem: strike}
    fb.font.flavor = 'woff2'
    fb.save(OUT / f'{name}.woff2')
    return ','.join(f'U+{ord(c):X}' for c in chars if c != '\uFE0F')


def main():
    want = used()
    pics = pictures(want) | {e: sign(s) for e, s in SIGNS.items()} | {FLAG: flag()}
    OUT.mkdir(exist_ok=True)
    with ProcessPoolExecutor() as pool:
        pics = dict(pool.map(png, pics.items()))
    # a joined emoji (👩‍🚀) needs one font with all its parts; a part that also stands alone has its own small font
    joined = {e: p for e, p in pics.items() if len(e) > 1 and e != FLAG}
    for old in OUT.glob('*.woff2'):
        old.unlink()
    single = [e for e in pics if e not in joined]
    for e in single:
        font(code(e), {e: pics[e]})
    LIST.write_text(json.dumps({'joined': font('joined', joined), 'single': sorted(map(code, single))}) + '\n')
    print(len(single) + 1, 'fonts;', 'the phone draws:', ' '.join(sorted(want - pics.keys())) or 'none')


main()
