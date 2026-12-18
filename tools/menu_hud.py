#!/usr/bin/env python3
"""HUD COOKIES (lane C): every HUD art set swaps Cyanide's VOLTS for COOKIES, same files, same sizes.
  * the yellow DIAMOND icon (the volts socket) -> the chocolate-chip COOKIE from the v3 repaint (images/feedback/menu_raw_hud.webp);
    the white _w variants get the same cookie in their grey at the base file's spot
  * a painted VOLTS label -> COOKIES in a matching yellow italic, fitted to the old word's height
Originals are kept once, losslessly, as images/feedback/menu_hud_orig_<name>.webp, and every run starts from them.   python3 tools/menu_hud.py"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = lambda *a: os.path.join(root, *a)
SETS = ['hud_bars_slant', 'hud_bars_square', 'hud_bars_strip', 'hud_stack', 'hud_top_open', 'hud_top_closed']
WHITE = {'hud_bars_slant': 'hud_bars_slant_w'}
FONT = '/usr/share/fonts/truetype/freefont/FreeSansBoldOblique.ttf'
def orig(n):
    o = P('images/feedback', 'menu_hud_orig_' + n + '.webp')
    if not os.path.exists(o): Image.open(P('images/ui', n + '.webp')).save(o, lossless=True)
    return Image.open(o).convert('RGBA')
def comps(m):
    """4-connected components of a boolean mask -> [(x0, y0, x1, y1, count)]"""
    H, W = m.shape; seen = np.zeros_like(m, bool); out = []
    ys, xs = np.nonzero(m)
    for y, x in zip(ys, xs):
        if seen[y, x]: continue
        st = [(y, x)]; seen[y, x] = True; x0 = x1 = x; y0 = y1 = y; n = 0
        while st:
            cy, cx = st.pop(); n += 1; x0 = min(x0, cx); x1 = max(x1, cx); y0 = min(y0, cy); y1 = max(y1, cy)
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = cy + dy, cx + dx
                if 0 <= ny < H and 0 <= nx < W and m[ny, nx] and not seen[ny, nx]: seen[ny, nx] = True; st.append((ny, nx))
        out.append((x0, y0, x1 + 1, y1 + 1, n))
    return out
def yellow(a): r, g, b, al = (a[..., i].astype(int) for i in range(4)); return (r > 190) & (g > 140) & (b < 110) & (al > 160) & (r - b > 120)
# the COOKIE sprite, cut from the v3 repaint (its octagon socket, 5.12 x the HUD crop at (8, 324))
R = np.asarray(Image.open(P('images/feedback/menu_raw_hud.webp')).convert('RGB')).astype(int); k = 1536 / 300; cx, cy, rr = 68 * k, 48 * k, 21 * k
C = R[int(cy - rr):int(cy + rr), int(cx - rr):int(cx + rr)]; yy, xx = np.mgrid[:C.shape[0], :C.shape[1]]; d = np.hypot(xx - rr, yy - rr) / rr
warm = ((C[..., 0] - C[..., 2]) > 45) & (C[..., 0] > 80)
al = np.clip((warm * 1.0) * np.clip((1 - d) * 6, 0, 1), 0, 1)
al = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)))
COOKIE = Image.fromarray(np.dstack([C, al]).astype(np.uint8), 'RGBA'); bb = COOKIE.getbbox(); COOKIE = COOKIE.crop(bb)
def stamp(img, box, grey=False):
    x0, y0, x1, y1 = box; a = np.asarray(img).copy(); w, h = x1 - x0, y1 - y0
    # erase: every yellow-ish / light pixel of the icon (dilated) takes the socket's median colour from a ring round it
    pad = max(3, int(w * .25)); X0, Y0, X1, Y1 = max(0, x0 - pad), max(0, y0 - pad), min(a.shape[1], x1 + pad), min(a.shape[0], y1 + pad)
    reg = a[Y0:Y1, X0:X1]; icon = (yellow(reg) if not grey else (reg[..., :3].min(-1) > 150)) & (reg[..., 3] > 100)
    ic = np.asarray(Image.fromarray((icon * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
    inner = np.zeros_like(ic); inner[pad:pad + h, pad:pad + w] = True; ic &= inner
    bgpx = reg[~ic & inner & (reg[..., 3] > 200)][:, :3]
    col = np.median(bgpx, 0) if len(bgpx) else np.array([30, 25, 40]); reg[ic, :3] = col; a[Y0:Y1, X0:X1] = reg
    out = Image.fromarray(a, 'RGBA'); s = max(w, h) * 1.12; ck = COOKIE.resize((int(s), int(s * COOKIE.size[1] / COOKIE.size[0])), Image.LANCZOS)
    if grey: g = ck.convert('LA'); L, A = g.split(); L = L.point(lambda v: int(120 + v * .5)); ck = Image.merge('RGBA', (L, L, L, A))
    tmp = Image.new('RGBA', out.size, (0, 0, 0, 0)); tmp.paste(ck, (int((x0 + x1) / 2 - ck.size[0] / 2), int((y0 + y1) / 2 - ck.size[1] / 2)), ck)
    a2 = np.asarray(out).copy(); t = np.asarray(tmp).astype(float); al2 = t[..., 3:4] / 255
    a2[..., :3] = (a2[..., :3] * (1 - al2) + t[..., :3] * al2).astype(np.uint8); return Image.fromarray(a2, 'RGBA')
def relabel(img, letters):
    """letters: the VOLTS components -> erased + COOKIES drawn over the same baseline, height-matched"""
    a = np.asarray(img).copy(); x0 = min(l[0] for l in letters); y0 = min(l[1] for l in letters); x1 = max(l[2] for l in letters); y1 = max(l[3] for l in letters)
    reg = a[y0 - 2:y1 + 2, x0 - 2:x1 + 2]; m = np.asarray(Image.fromarray((yellow(reg) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
    bg = reg[~m & (reg[..., 3] > 200)][:, :3]; col = np.median(bg, 0) if len(bg) else np.array([25, 20, 35]); reg[m, :3] = col; a[y0 - 2:y1 + 2, x0 - 2:x1 + 2] = reg
    txt = np.asarray(img)[y0:y1, x0:x1]; ym = yellow(txt); tc = tuple(int(v) for v in np.median(txt[ym][:, :3], 0)) if ym.any() else (255, 215, 40)
    out = Image.fromarray(a, 'RGBA'); h = y1 - y0
    fs = int(h * 1.32); F = ImageFont.truetype(FONT, fs); W0 = x1 - x0
    lay = Image.new('RGBA', (int(W0 * 2.2) + 20, h * 2 + 10), (0, 0, 0, 0)); dl = ImageDraw.Draw(lay)
    dl.text((6, 2), 'COOKIES', font=F, fill=tc + (255,), stroke_width=max(1, h // 9), stroke_fill=(20, 12, 24, 255)); lay = lay.crop(lay.getbbox())
    lay = lay.resize((min(lay.size[0] * h // lay.size[1], int(W0 * 1.6)), h), Image.LANCZOS)
    out.alpha_composite(lay, (x0, y0)); return out
for n in SETS:
    if not os.path.exists(P('images/ui', n + '.webp')): continue
    img = orig(n); a = np.asarray(img); cs = [c for c in comps(yellow(a)) if c[4] > 25]
    ym = yellow(a)
    def isdia(c):   # a diamond: squarish, ~half its box filled, and it spans its full centre row AND centre column (a lightning bolt doesn't)
        x0, y0, x1, y1, n = c; w, h = x1 - x0, y1 - y0
        if w < 8 or not (.7 < w / h < 1.4) or not (.38 < n / (w * h) < .7): return False
        return ym[(y0 + y1) // 2, x0:x1].mean() > .75 and ym[y0:y1, (x0 + x1) // 2].mean() > .75
    dia = sorted([c for c in cs if isdia(c)], key=lambda c: -c[4])[:1]
    if not dia: print(n, 'no diamond found'); continue
    D = dia[0]; out = stamp(img, D[:4])
    if os.environ.get('DBG'): print(n, 'right of diamond:', [c for c in cs if c[0] > D[2] and abs((c[1] + c[3]) / 2 - (D[1] + D[3]) / 2) < (D[3] - D[1])][:12])
    lets = [c for c in cs if c is not D and c[0] > D[2] and abs((c[1] + c[3]) / 2 - (D[1] + D[3]) / 2) < (D[3] - D[1]) * .6 and (c[3] - c[1]) > 4 and (c[2] - c[0]) < (c[3] - c[1]) * 2.2 and c[0] - D[2] < (D[2] - D[0]) * 9]
    if len(lets) >= 4: lets = sorted(lets, key=lambda c: c[0])[:5]; out = relabel(out, lets)
    out.save(P('images/ui', n + '.webp'), quality=92, method=6); print('images/ui/' + n + '.webp', img.size, 'diamond', D[:4], 'label' if len(lets) >= 4 else 'no label')
    if n in WHITE and os.path.exists(P('images/ui', WHITE[n] + '.webp')):
        wi = orig(WHITE[n]); s = wi.size[0] / img.size[0]; box = tuple(int(v * s) for v in D[:4])
        stamp(wi, box, grey=True).save(P('images/ui', WHITE[n] + '.webp'), quality=92, method=6); print('images/ui/' + WHITE[n] + '.webp', wi.size, 'grey cookie at', box)
