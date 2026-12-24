# python3 pieces/houses/_gen/sheet_dark.py -> pieces/houses/_rt/sheet_dark.webp : 16 painted tiles + a fifth row of STOLEN things: red boards, green boards, a red door (from the wood sheet), torn wrapping paper
import os, numpy as np
from PIL import Image
from sheet import R, boards, size, wrap
im = np.asarray(Image.open(f'{R}/images/reference/houses/sheet_dark.webp').convert('RGB')).astype(np.float32)
X, Y = [(8, 380), (392, 763), (775, 1146), (1158, 1530)], [(7, 376), (390, 760), (774, 1144), (1156, 1529)]; out = []
for i in range(16):
    (x0, x1), (y0, y1) = X[i % 4], Y[i // 4]; t = im[y0:y1, x0:x1]
    if i < 4: t = boards(t)
    if i in (4, 5, 6, 7, 10, 13, 14, 15): t = wrap(wrap(t, 0, 50), 1, 50)
    out.append(size(t))
old = np.asarray(Image.open(f'{R}/pieces/houses/_rt/sheet_wood.webp').convert('RGB')).astype(np.float32); cell = lambda i: old[i // 4 * 512:i // 4 * 512 + 512, i % 4 * 512:i % 4 * 512 + 512]
out += [cell(0), cell(3), cell(12)]; g = np.random.default_rng(2); yy, xx = np.mgrid[0:512, 0:512]; pap = np.zeros((512, 512, 3), np.float32) + np.array([176, 32, 48]); lum = out[7].mean(2, keepdims=True); lum = lum / lum.mean()
for a in range(5):
    for b in range(5):
        cx, cy = (a + .5 * (b % 2) + .25) * 102.4, (b + .5) * 102.4
        for ox in (-512, 0, 512): d = np.hypot(xx - cx - ox, yy - cy) + 3 * np.sin(np.arctan2(yy - cy, xx - cx - ox) * 3 + a); pap[d < 25] = (90, 20, 44); pap[d < 22] = (236, 214, 200)
out.append(pap * (.7 + .3 * lum)); S = np.concatenate([np.concatenate(out[r * 4:r * 4 + 4], 1) for r in range(5)]).clip(0, 255).astype(np.uint8); d = f'{R}/pieces/houses/_rt/sheet_dark.webp'; Image.fromarray(S).save(d, quality=88); print(d, S.shape, os.path.getsize(d) // 1024, 'KB')
