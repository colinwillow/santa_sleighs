# python3 pieces/houses/_gen/sheet_trailer.py -> pieces/houses/_rt/sheet_trailer.webp : the wood sheet + a fifth row: ribbed tin (white, to be tinted), riveted iron, awning stripes, plaid
import os, numpy as np
from PIL import Image
from sheet import R
rd = lambda n: np.asarray(Image.open(f'{R}/pieces/houses/_rt/{n}.webp').convert('RGB')).astype(np.float32); A, B = rd('sheet_wood'), rd('sheet_dark'); cell = lambda S, i: S[i // 4 * 512:i // 4 * 512 + 512, i % 4 * 512:i % 4 * 512 + 512]
yy, xx = np.mgrid[0:512, 0:512]; pl = cell(B, 7).mean(2); br = cell(A, 6).mean(2); br = br / br.mean(); w = lambda a: 3 * np.sin(xx * 2 * np.pi / 512 * a + 1) + 2 * np.sin(yy * 2 * np.pi / 512 * 3)
def out(a): return a.clip(0, 255).astype(np.float32)
v = ((yy + w(2) * .6) % 64) / 64; rib = np.where(v < .1, .5, np.where(v < .25, 1.08, np.where(v > .86, .8, .97))); g = np.random.default_rng(8); rust = np.zeros((512, 512))
for _ in range(26):   # rust bleeding down from the ribs
    x, y, l, s = g.integers(0, 512), g.integers(0, 8) * 64, g.integers(20, 90), g.uniform(3, 10)
    for oy in (-512, 0): dy = yy - y - oy; rust = np.maximum(rust, np.exp(-((xx - x + 2 * np.sin(yy / 9)) / s) ** 2) * (dy > 0) * np.clip(1 - dy / l, 0, 1))
tin = out((np.array([232, 232, 240]) * (rib * (.55 + .45 * br))[..., None]) * (1 - rust[..., None] * .75) + np.array([150, 78, 44]) * rust[..., None] * .75)
k = ((xx + w(2)) % 128) / 128; red = k < .5; e = np.minimum(np.abs(k - .5), np.minimum(k, 1 - k)) * 128; awn = np.where(red[..., None], [186, 34, 44], [240, 226, 210]) * (.72 + .28 * br)[..., None]; awn = np.where((e < 2.5)[..., None], awn * .55, awn)
u, t = (xx + w(3)) % 128 / 128, (yy + w(2)) % 128 / 128; pd = np.zeros((512, 512, 3)) + [36, 92, 62]; pd = np.where((u < .4)[..., None], pd * .5 + np.array([176, 34, 44]) * .5, pd); pd = np.where((t < .4)[..., None], pd * .5 + np.array([176, 34, 44]) * .5, pd); pd = np.where(((np.abs(u - .7) < .03) | (np.abs(t - .7) < .03))[..., None], [226, 190, 110], pd) * (.72 + .28 * br)[..., None]
S = np.concatenate([A, np.concatenate([tin, cell(B, 3), out(awn), out(pd)], 1)]).clip(0, 255).astype(np.uint8); d = f'{R}/pieces/houses/_rt/sheet_trailer.webp'; Image.fromarray(S).save(d, quality=88); print(d, S.shape, os.path.getsize(d) // 1024, 'KB')
