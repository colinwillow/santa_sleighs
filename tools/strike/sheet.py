# The drawings of assets/fx/strike.js: python3 tools/strike/sheet.py -> assets/fx/strike.webp (+ a look in colour when LOOK=<file>).
# One loaded brush, few frames, ink edge. Red = value (0 ink, .33 in the shade, .66 the colour, 1 lit), green = first or second colour, alpha. Colours are given in strike.js.
import sys, os, numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__)); from pen import *
pi = np.pi; W, H = 1024, 1280
INK, SH, BODY, LIT = 0., .33, .66, 1.
def lay(c, m, w=2.6, lit=True, R=14, mm=0.0, soft=2.0, hi=.55, lo=-.12):  # a solid shape: ink round it, a shaded underside, a lit top, both with a hard edge
    if not m.any(): return
    c.paint(c.grow(m, w), INK, 0.0); s = c.shade(m, R, soft=soft); c.paint(m, BODY, mm); c.paint(m & (s < lo), SH, mm)
    if lit: c.paint(m & (s > hi) & (c.depth(m) > 1.4), LIT, mm)
def blob(c, x, y, r, k, sq=1.0):  # a lump of snow, never round
    a = np.arctan2(c.y - y, c.x - x); return np.hypot(c.x - x, (c.y - y) / sq) < r * (1 + .13 * np.sin(3 * a + k) + .08 * np.sin(5 * a + 2.3 * k) + .05 * np.sin(8 * a + k * 5))
def wave(x0, x1, y, amp, k, ph, n=40): x = np.linspace(x0, x1, n); return np.c_[x, y + amp * np.sin(np.linspace(0, k, n) + ph)]
# ---- strokes, the head on the right
def bristle(c, S, D, W0, seed, dry, side=0):
    u = np.where(W0 > .1, D / np.maximum(W0, .1), 9); b = n1((u + 1) * 4, seed) * .75 + n1((u + 1) * 12, seed + 1) * .45; return (np.abs(u) < 1) & (b > dry), u
def stroke(c, f, cane):  # a crescent: a long dry tail that splits into bristles, fat just behind the head, the head a torn point
    a, b = [(0, 1), (.10, 1), (.30, .97)][f]; S, D = c.stroke(wave(8, 504, 64, 2, 2.4, .5)); q = np.clip((S - a) / (b - a), 0, 1); D = D + 2.2 * (n1(S, 3, 26) - .5) + 1.5 * (n1(S, 5, 60) - .5)
    W0 = (57 if cane else 52) * np.where((S > a) & (S < b), np.clip(q / .74, 0, 1) ** 1.15 * np.clip((1 - q) / .26, 0, 1) ** .62, 0) * [1, .9, .66][f]; W0 = np.where(q > .74, np.maximum(W0, 0), W0)
    u = np.where(W0 > .1, D / np.maximum(W0, .1), 9); line = n1((u + 1) * 5 + .6 * S, 51 + cane * 9) * .62 + n1((u + 1) * 15 + S, 52 + cane * 9) * .5; dry = np.clip(1.0 - q * 1.35, 0, 1) * .92 + np.clip(q - .86, 0, 1) * 2.2 + [0, .30, .56][f]
    m = (np.abs(u) < 1) & (line > dry); hair = (np.abs(u) < .97) & (np.abs(line - .52) < .035) & (q > .12) & (q < .84)     # hair = the lines the bristles leave
    c.paint(c.grow(m, 2.8 if f < 2 else 2.0), INK, 0); c.paint(m, BODY, 0); c.paint(m & (u > .36 + .22 * (n1(S, 7, 14) - .5) + .3 * (1 - q)), SH, 0)
    r0, r1 = (-.62, .16) if cane else (-.16, .20); c.paint(m & (u > r0 + .3 * (n1(S, 8, 18) - .5)) & (u < r1 + .3 * (n1(S, 9, 22) - .5)) & (n1(S * 26 + u * 3, 10) > [.12, .3][not cane]), BODY, 1)
    c.paint(m & (u < -.66) & (u > -.86) & (n1(S, 11, 9) > .42) & (q > .3), LIT, 0); c.paint(m & hair, INK, 0)
def dash(c, f):
    a, b = [(0, 1), (.2, .96), (.5, .9)][f]; m = np.zeros((c.H, c.W), bool)
    for y, w, x0, x1 in [(64, 17, 8, 246), (34, 8, 50, 216), (95, 9, 36, 226), (14, 4, 96, 190), (114, 4, 90, 200)]:
        S, D = c.stroke(wave(x0, x1, y, 2, 3, y)); q = np.clip((S - a) / (b - a), 0, 1); w0 = w * np.where((S > a) & (S < b), q ** .7 * np.clip((1 - q) * 9, 0, 1) ** .5, 0) * [1, .8, .5][f]; k, u = bristle(c, S, D, w0, y, [.12, .3, .5][f] * (1.2 - q)); m |= k
    lay(c, m, 2.2, R=9, hi=.5)
# ---- a burst of snow standing on the ground (y = 184), 0 low and wide .. 2 full .. 4 crumbs
TONG = [(-1.0, .50, 20), (-.62, .84, 27), (-.18, .70, 30), (.20, 1.0, 30), (.62, .72, 26), (1.02, .56, 20)]  # lean, height, half width: one torn crown, not one like the other
def plume(c, f):
    h = [58, 118, 150, 156, 156][f]; base = 185; m = np.zeros((c.H, c.W), bool); inner = m.copy()
    for i, (a, k, w) in enumerate(TONG):
        L = h * k; x0, x1 = 96 + a * 44, 96 + a * [62, 70, 80, 84, 86][f]; pts = [(x0 + (x1 - x0) * t ** 2.1, base - L * (1 - (1 - t) ** 1.25)) for t in np.linspace(0, 1, 16)]; S, D = c.stroke(pts); R = np.random.RandomState(i + 30)
        ww = w * [1.1, 1.05, 1, 1, 1][f] * np.clip(1 - S, 0, 1) ** .85 * (1 + .13 * np.sin(S * 15 + i * 2.1)); k0 = (np.abs(D) < ww) & (S > 0) & (S < 1) & (c.y < base + 1); m |= k0; inner |= (np.abs(D + ww * .55) < 1.5 * np.clip(1.1 - S, 0, 1)) & (S > .2) & (S < .72) & (i % 2 == 0)
        d = np.array(pts[-1]) - np.array(pts[-4]); d = d / (np.hypot(*d) + 1e-6)
        for j in range([1, 2, 3, 3, 3][f]): t = [9, 19, 28][j] * [.6, .8, 1, 1.15, 1.2][f]; X, Y = pts[-1][0] + d[0] * t + R.uniform(-6, 6), pts[-1][1] + d[1] * t + R.uniform(-2, 8); m |= blob(c, np.clip(X, 9, 183), max(11, Y), [6.2, 4.4, 2.8][j] * [.7, .9, 1, 1, .8][f], j + i, 1.25)
    if f < 3:  # its foot: heaps that run out flat to both sides, never a straight cut
        for j, x in enumerate([-60, -42, -22, 0, 21, 42, 61]): m |= blob(c, 96 + x, base - 9 + 3 * np.sin(j * 2.3), [13, 18, 22, 24, 22, 18, 13][j] * [.8, 1, 1.05][f], j * 1.9, .72)
        m &= c.y < base + 2 + 2.5 * np.sin(c.x * .31 + f) - 14 * (np.abs(c.x - 96) / 80) ** 4
    if f > 2:  # it tears: from below and in the middle, the crumbs fall
        g = c.noise(26, 6) * .75 + c.noise(11, 9) * .35; low = np.clip((c.y - 70) / 115, 0, 1); m &= g > [.34, .53][f - 3] + low * [.42, .5][f - 3]; m = c.grow(m, -1.2)
    lay(c, m, 3.0, R=17, soft=2.6, lo=-.10, hi=.6); 
    if f < 3: c.paint(inner & c.grow(m, -5), INK, 0)
# ---- the hit: a hard star of strokes, hollow as soon as it opens, so that one sees whom it hit
def star(c, f, thin=False):
    R = np.random.RandomState(9 if thin else 4); n = 9 if thin else 8; r1 = ([54, 86, 90] if thin else [52, 84, 88, 90])[f]; st = ([0, .30, .62] if thin else [0, .26, .52, .72])[f]; m = np.zeros((c.H, c.W), bool)
    for i in range(n):
        an = i / n * 2 * pi + R.uniform(-.16, .16) + .2; k = 1 if i % 2 == 0 else R.uniform(.55, .74); w = (9 if thin else 17) * (1 if i % 2 == 0 else .75) * [1, 1, .72, .42][f]
        S, D = c.stroke([(96 + np.cos(an) * r1 * k * st, 96 + np.sin(an) * r1 * k * st), (96 + np.cos(an) * r1 * k, 96 + np.sin(an) * r1 * k)], 60); m |= np.abs(D) < w * np.where((S > 0) & (S < 1), np.clip(S * 7 + (st == 0), 0, 1) * (1 - S) ** .8 * 1.15, 0)
    if f == 0: m |= c.poly(jag(96, 96, 24, 62, 9, 3))
    c.paint(c.grow(m, 3.2 if f < 2 else 2.4), INK, 0); c.paint(m, BODY, 0); d = c.depth(m); an = np.arctan2(c.y - 96, c.x - 96); rr = np.hypot(c.x - 96, c.y - 96)
    if f == 0: c.paint(m & c.poly(jag(96, 96, 17, 46, 9, 3)) & (d > 2), BODY, 1); c.paint(m & c.poly(jag(96, 96, 9, 27, 7, 8)), LIT, 0)
    else: c.paint(m & (d > 2.2) & (rr < r1 * ([.62, .74, .86][f - 1] + .07 * np.sin(an * 13))), BODY, 1); c.paint(m & (d > 3.4) & (rr < r1 * ([.44, 0, 0][f - 1] + .05 * np.sin(an * 11))), LIT, 0)
def puff(c, f):
    m = np.zeros((c.H, c.W), bool); g = [.62, 1, 1.12, 1.2][f]
    for x, y, r in [(0, 10, 22), (-23, 14, 16), (24, 15, 17), (-11, -8, 17), (13, -6, 16), (1, -21, 11)]: m |= blob(c, 64 + x * g, 68 + y * g, r * [.8, 1, .82, .5][f], x + y)
    if f > 1: m &= c.noise(17, 4) > [0, 0, .33, .42][f]
    lay(c, m, 2.4, R=11)
def chip(c, i):
    R = np.random.RandomState(i * 3 + 1); k = i // 4  # 0-3 lumps, 4-7 slush: a drop with a tail, 8-11 splinters, 12-15 tin and glass slivers, 16-19 threads and wool, 20-23 needles and grit
    if k == 0: m = blob(c, 32, 33, 14 + 2.5 * (i % 4), i * 2.1, .85); lay(c, m, 2.3, R=9); return
    if k == 1:
        S, D = c.stroke(wave(6, 54, 32, 4, 2.5, i)); m = np.abs(D) < 10 * np.where((S > 0) & (S < 1), S ** 1.1 * np.clip((1 - S) * 6, 0, 1) ** .5, 0); m |= blob(c, 13 + 3 * (i % 3), 40, 3, i)
    elif k == 2: a = R.uniform(-.2, .2); m = c.poly([(7, 32 + R.uniform(-3, 3)), (24, 24 + 2 * (i % 3)), (57, 27 + R.uniform(-3, 3)), (47, 34), (55, 40), (22, 39)])
    elif k == 3: m = c.poly([(10, 34), (30, 18 + R.uniform(-3, 3)), (54, 26), (38, 46 + R.uniform(-4, 3))])
    elif k == 4: S, D = c.stroke(wave(10, 54, 32, 9, 5, i)); m = np.abs(D) < 5.4 * np.where((S > 0) & (S < 1), np.clip(np.minimum(S, 1 - S) * 6, 0, 1), 0)
    else: m = c.poly([(8, 33), (30, 28), (57, 32), (30, 37)]) if i % 2 else (blob(c, 24, 30, 7, i) | blob(c, 42, 38, 5, i + 1))
    lay(c, m, 2.1, R=6, mm=1.0 if k == 2 and i % 2 else 0.0)
def crater(c, f):  # seen from above: a rim of pushed snow, a dark hollow, cracks running out. Its light comes from the upper left as everywhere
    a = np.arctan2(c.y - 128, c.x - 128); d = np.hypot(c.x - 128, c.y - 128); wob = 1 + .10 * np.sin(5 * a + 1) + .06 * np.sin(9 * a + 2) + .05 * np.sin(14 * a); out = d < 96 * wob; inn = d < 68 * (1 + .08 * np.sin(6 * a + 2) + .05 * np.sin(11 * a)); m = out.copy(); R = np.random.RandomState(3)
    for i in range(11): an = i / 11 * 2 * pi + R.uniform(-.2, .2); m |= blob(c, 128 + np.cos(an) * 99, 128 + np.sin(an) * 99, R.uniform(8, 17), i)
    lay(c, m, 2.6, R=16); ang = -(c.x - 128) * .55 - (c.y - 128) * .83; c.paint(c.grow(inn, 2.0), INK, 0); c.paint(inn, .19, 0); c.paint(inn & (ang < -26 + 9 * np.sin(a * 7)), SH, 0)
    for i in range(7): an = i / 7 * 2 * pi + .3; S, D = c.stroke([(128 + np.cos(an) * 14, 128 + np.sin(an) * 14), (128 + np.cos(an + .16) * 38, 128 + np.sin(an + .16) * 38), (128 + np.cos(an - .05) * 63, 128 + np.sin(an - .05) * 63)], 50); c.paint(np.abs(D) < 2.6 * np.where((S > 0) & (S < 1), 1 - S * .7, 0), INK, 0)
AT = [(lambda c, f: stroke(c, f, False), [(0, 0, 512, 128), (512, 0, 512, 128), (0, 128, 512, 128)]), (lambda c, f: stroke(c, f, True), [(512, 128, 512, 128), (0, 256, 512, 128), (512, 256, 512, 128)]), (plume, [(192 * i, 384, 192, 192) for i in range(5)]), (star, [(192 * i, 576, 192, 192) for i in range(4)]),
      (puff, [(128 * i, 768, 128, 128) for i in range(4)]), (chip, [(512 + 64 * (i % 8), 768 + 64 * (i // 8), 64, 64) for i in range(16)] + [(768 + 64 * (i % 4), 896 + 64 * (i // 4), 64, 64) for i in range(8)]), (dash, [(256 * i, 896, 256, 128) for i in range(3)]), (crater, [(0, 1024, 256, 256)]), (lambda c, f: star(c, f, True), [(256 + 192 * i, 1024, 192, 192) for i in range(3)])]
if __name__ == '__main__':
    from PIL import Image; S = np.zeros((H, W, 3), np.float32)
    for k, (draw, cells) in enumerate(AT):
        for f, (x, y, w, h) in enumerate(cells): c = Cel(w, h, 11 + 7 * k); draw(c, f); S[y:y + h, x:x + w] = c.out()
    im = (np.dstack([S[..., 0], S[..., 1], np.zeros_like(S[..., 0]), S[..., 2]]) * 255 + .5).astype(np.uint8); f = os.path.join(os.path.dirname(__file__), '../../assets/fx/strike.webp'); Image.fromarray(im, 'RGBA').save(f, lossless=True, exact=True, method=6); print(os.path.getsize(f) // 1024, 'KB')
    if os.environ.get('LOOK'):
        P = np.array([[[.07, .09, .07], [.36, .55, .52], [.87, .82, .68], [.99, .96, .86]], [[.07, .09, .07], [.40, .12, .10], [.72, .22, .16], [.9, .45, .3]]], np.float32); v, g, a = S[..., 0:1] * 3, S[..., 1:2], S[..., 2:3]; i = np.clip(np.floor(v[..., 0]).astype(int), 0, 2); u = v - i[..., None]; col = [P[k][i] * (1 - u) + P[k][i + 1] * u for k in (0, 1)]; Image.fromarray((np.clip((col[0] * (1 - g) + col[1] * g) * a + np.array([.17, .32, .31]) * (1 - a), 0, 1) * 255).astype(np.uint8)).save(os.environ['LOOK'])
