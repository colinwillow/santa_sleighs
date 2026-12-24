# python3 pieces/houses/_gen/sheet_ginger.py -> pieces/houses/_rt/sheet_ginger.webp : 16 painted tiles + a fifth row drawn here from their paint (candy stripes red / green / pink, a lollipop)
import math, os, numpy as np
from PIL import Image
from sheet import R, boards, size, wrap
im = np.asarray(Image.open(f'{R}/images/reference/houses/sheet_ginger.webp').convert('RGB')).astype(np.float32)
X, Y = [(8, 380), (392, 763), (776, 1147), (1158, 1530)], [(6, 378), (390, 761), (774, 1111), (1125, 1529)]
trim = {0: (30, 30), 2: (24, 24), 3: (4, 74)}
out = []
for i in range(16):
    (x0, x1), (y0, y1) = X[i % 4], Y[i // 4]; a, b = trim.get(i, (0, 0)); t = im[y0:y1, x0 + a:x1 - b]
    if i < 4: t = wrap(boards(t), 1, 70)
    if i in (4, 6, 7, 13, 14): t = wrap(wrap(t, 0), 1)
    if i == 5: t = t[3:-3, 3:-3]
    if i == 15: t = wrap(t, 1, 60)
    out.append(size(t))
sug = out[13].mean(2) / out[13].mean(); g = np.random.default_rng(4); yy, xx = np.mgrid[0:512, 0:512] / 512.
def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)
wob = sum(a * np.sin(2 * math.pi * (k * xx + m * yy) + p) for k, m, a, p in ((2, 3, .012, 0), (5, -3, .008, 1), (7, 9, .005, 2), (1, -2, .014, 3), (13, 6, .004, 4)))
def candy(f, col, dark, n):   # f = where along the stripes, 0..n
    k = (f % 1); e = np.minimum(np.abs(k - 0), np.minimum(np.abs(k - .52), np.abs(k - 1))); red = (k < .52); a = np.where(red[..., None], rgb(col), rgb('fbf0ea')); sh = np.where(red, .82 + .3 * np.sin(math.pi * k / .52), .84 + .2 * np.sin(math.pi * (k - .52) / .48)); edge = np.clip(e * n_px(n) / 5, 0, 1)[..., None]
    a = a * sh[..., None] * (.8 + .2 * sug[..., None]); return a * edge + rgb(dark) * (1 - edge) * .55 + a * (1 - edge) * .45
def n_px(n): return 512 / n
row = [candy((xx + yy + wob) * 3, c, d, 3) for c, d in (('d01c2c', '5a1024'), ('2f8a4a', '123a30'))]
dx, dy = xx - .5, yy - .5; rr, th = np.hypot(dx, dy), np.arctan2(dy, dx) / (2 * math.pi); row.append(candy(rr * 7 - th + wob, 'e8486e', '5a1840', 7)); row.append(candy((xx + yy + wob) * 3, 'f08aa8', '8a3a60', 3)); out += row
S = np.concatenate([np.concatenate(out[r * 4:r * 4 + 4], 1) for r in range(5)]).clip(0, 255).astype(np.uint8); d = f'{R}/pieces/houses/_rt/sheet_ginger.webp'; Image.fromarray(S).save(d, quality=88); print(d, S.shape, os.path.getsize(d) // 1024, 'KB')
