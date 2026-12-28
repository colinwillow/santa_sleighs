"""The titan's one sheet of paint (assets/titan/paint.webp), ten squares one under the other. python3 tools/titan_paint.py <folder with the ten pictures>
Squares that take a colour are levelled so that their middle is .5 in red, green and blue: colour times picture times two keeps the colour. roof and plate keep their own."""
import sys, numpy as np
from PIL import Image
N, D = 768, sys.argv[1]
KEEP = dict(boards=.62, brick=.9, wood=.9, red=.95, gold=.95, cream=.75, iron=.9, locks=1)
def smooth(a, w=90):
    """edges run into each other, so that it can be repeated"""
    for ax in (0, 1):
        a = np.moveaxis(a, ax, 0); n = a.shape[0] - w; k = np.linspace(0, 1, w)[:, None, None]; k = (k > .5).astype(float) * .0 + k * k * (3 - 2 * k); b = a[:n].copy(); b[:w] = a[:w] * k + a[n:] * (1 - k); a = np.moveaxis(b, 0, ax)
    return a
out = []
for n in 'boards roof brick wood red gold cream iron plate locks'.split():
    im = Image.open(f'{D}/{n}.png').convert('RGB')
    if n == 'plate':
        q = im.width / 400; C = [(14, 2, 188, 191), (214, 2, 388, 191), (34, 206, 171, 397), (228, 215, 374, 361)]; p = Image.new('RGB', (N, N))
        for i, c in enumerate(C): p.paste(im.crop([round(v * q) for v in c]).resize((N // 2, N // 2), Image.LANCZOS), (i % 2 * N // 2, i // 2 * N // 2))
        im = p
    else:
        a = np.asarray(im, float)
        if n in ('red', 'gold', 'cream', 'locks'): a = smooth(a, 90 if n == 'cream' else 36)
        im = Image.fromarray(a.clip(0, 255).astype('uint8')).resize((N, N), Image.LANCZOS)
        if n in KEEP: a = np.asarray(im, float) / 255; m = a.mean((0, 1)); a = .5 * (1 + (a / m - 1) * KEEP[n]); im = Image.fromarray((a.clip(0, 1) * 255).astype('uint8'))
    out.append(im)
s = Image.new('RGB', (N, N * len(out)))
for i, im in enumerate(out): s.paste(im, (0, i * N))
s.save('assets/titan/paint.webp', quality=82, method=6)
