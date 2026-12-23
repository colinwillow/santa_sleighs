# The painted decal grids (4 x 4, transparent) -> trimmed, halos taken off, packed -> decals.webp + decals_uv.js (uv box + aspect).  python3 pieces/surfaces/tools/decals.py [check.jpg]
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'); REF = ROOT + '/images/reference/surfaces/'; OUT = ROOT + '/pieces/surfaces/'; W = 2048; PAD = 10; SCALE = .71
GRIDS = { 'decals_signs.png': 'badge beGood bellRight thisWayUp gearFlake checklist mindElves mitten starCrossed mine tally noCarols coalFace framed candyBones santaOwes'.split(),
          'decals_marks.png': 'soot oil rustRun scorch cracks dent claws frostCorner frost splat boots hops crumbs milk wax hand'.split() }
DARK = {'soot', 'scorch', 'cracks', 'claws', 'hand', 'dent'}
items = []
def trim(im, name):
    a = np.asarray(im).astype(float); L = a[..., :3] @ [.3, .59, .11]; al = a[..., 3]
    if name in DARK: al *= np.clip(((150 if name == 'dent' else 125) - L) / 45, 0, 1)
    if name == 'rustRun': sat = a[..., :3].max(2) - a[..., :3].min(2); y = np.arange(a.shape[0])[:, None] / a.shape[0]; al *= np.where(y > .34, np.clip((sat - 40) / 30, 0, 1), np.where((sat < 30) & (L > 150), 0, 1))
    if name in ('beGood', 'thisWayUp', 'mindElves'): r, g, b = a[..., 0], a[..., 1], a[..., 2]; dull = (np.abs(r - g) < 60) & (r > g) & (g > b); a[..., :3] = np.where(dull[..., None], np.clip(a[..., :3] * [1.55, 1.45, 1.1], 0, 255), a[..., :3]); al = np.clip(al * 1.5, 0, 255)      # the brass words came out thin
    a[..., 3] = np.where(al < 10, 0, al); on = a[..., 3] > 24; ys = np.flatnonzero(on.sum(1) > 1); xs = np.flatnonzero(on.sum(0) > 1)
    return Image.fromarray(a.astype('uint8'), 'RGBA').crop((xs[0], ys[0], xs[-1] + 1, ys[-1] + 1))
for f, names in GRIDS.items():
    im = Image.open(REF + f); c = im.width // 4
    for i, n in enumerate(names):
        q = im.crop((i % 4 * c, max(0, i // 4 * c - 10), i % 4 * c + c, i // 4 * c + c - 10)); q = trim(q, n)
        if n == 'boots':
            al = np.asarray(q)[..., 3].astype(float); m = q.width // 2; k = al[:, m - 40:m + 40].sum(0).argmin() + m - 40; items += [('bootL', trim(q.crop((0, 0, k, q.height)), n)), ('bootR', trim(q.crop((k, 0, q.width, q.height)), n))]
        else: items.append((n, q))
items = [(n, q.resize((max(1, round(q.width * SCALE)), max(1, round(q.height * SCALE))), Image.LANCZOS)) for n, q in items]
x = y = PAD; row = 0; place = {}
for n, q in sorted(items, key=lambda t: -t[1].height):
    if x + q.width + PAD > W: x = PAD; y += row + PAD * 2; row = 0
    place[n] = (x, y, q); x += q.width + PAD * 2; row = max(row, q.height)
H = -(-(y + row + PAD) // 64) * 64; sheet = Image.new('RGBA', (W, H))
for n, (x, y, q) in place.items(): sheet.paste(q, (x, y))
a = np.asarray(sheet).astype(float); al = a[..., 3:] / 255; rgb = a[..., :3] * al; fill = np.zeros_like(rgb); have = np.zeros_like(al)      # colour bled into the clear parts: no dark or light rims in the mips
for r in (2, 5, 12, 40):
    bl = lambda v: np.asarray(Image.fromarray(np.clip(v, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float); k = bl(al[..., 0] * 255)[..., None] / 255; c = np.where(k > .02, bl(rgb) / np.maximum(k, .02), 0); new = (have == 0) & (k > .02); fill = np.where(new, np.clip(c, 0, 255), fill); have = np.where(new, 1, have)
a[..., :3] = np.where(al > .15, a[..., :3], fill); sheet = Image.fromarray(a.astype('uint8'), 'RGBA'); sheet.save(OUT + 'decals.webp', quality=84, method=6, exact=True)
J = {n: [round(v, 5) for v in (x / W, 1 - (y + q.height) / H, (x + q.width) / W, 1 - y / H, q.width / q.height)] for n, (x, y, q) in place.items()}
open(OUT + 'decals_uv.js', 'w').write('// made by tools/decals.py: name -> [u0, v0, u1, v1, width / height]\nexport const UV = ' + json.dumps(J).replace('], ', '],\n  ') + ';\n'); print((W, H), len(J), 'decals', os.path.getsize(OUT + 'decals.webp') // 1024, 'kB')
if len(sys.argv) > 1: b = Image.new('RGB', sheet.size, (150, 110, 95)); b.paste(sheet, (0, 0), sheet); b.save(sys.argv[1], quality=86)
