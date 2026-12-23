# python3 pieces/houses/_gen/sheet.py  -> pieces/houses/_rt/sheet_wood.webp : the painted sheet cut into 16 clean tiles (4 x 4 of 512 px), the soft ones made to repeat
import os, sys, numpy as np
from PIL import Image
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
def cells(path, n=4):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32); s = im.shape[0] // n; out = []
    for r in range(n):
        for c in range(n):
            t = im[r * s:(r + 1) * s, c * s:(c + 1) * s]; L = t.max(2)
            def edge(a):  # first line from the rim whose mean is not the black grid
                k = 0
                while k < 40 and (a[k] < 45): k += 1
                return k + 3
            t0, t1, l0, l1 = edge(L.mean(1)), edge(L.mean(1)[::-1]), edge(L.mean(0)), edge(L.mean(0)[::-1])
            out.append(t[t0:s - t1, l0:s - l1])
    return out
def size(t, w=512, h=512): return np.asarray(Image.fromarray(t.clip(0, 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(np.float32)
def wrap(t, ax, k=90):  # blend the end into the start so it repeats
    t = np.moveaxis(t, ax, 0); n = t.shape[0]; a = np.linspace(0, 1, k)[:, None, None]; a = a * a * (3 - 2 * a)
    b = t[:n - k].copy(); b[:k] = t[:k] * a + t[n - k:] * (1 - a); return np.moveaxis(b, 0, ax)
def boards(t):  # four stacked boards: find the three dark gaps, make every row exactly a quarter
    L = t.max(2).mean(1); n = len(L); cut = [0]
    for q in (1, 2, 3): c = int(n * q / 4); w = n // 12; cut.append(c - w + int(np.argmin(L[c - w:c + w])))
    cut.append(n); return np.concatenate([size(t[cut[i] + 2:cut[i + 1] - 1], 512, 128) for i in range(4)])
def main(src, dst, brd, wrp):
    out = []
    for i, t in enumerate(cells(src)):
        if i in brd: t = boards(t)
        if i in wrp:
            for ax in wrp[i]: t = wrap(t, ax)
        out.append(size(t))
    S = np.concatenate([np.concatenate(out[r * 4:r * 4 + 4], 1) for r in range(4)]); Image.fromarray(S.astype(np.uint8)).save(dst, quality=88); print(dst, os.path.getsize(dst) // 1024, 'KB')
if __name__ == '__main__':
    main(f'{R}/images/reference/houses/sheet_wood.webp', f'{R}/pieces/houses/_rt/sheet_wood.webp', {0, 1, 2, 3}, {4: (0, 1), 5: (0, 1), 6: (0, 1), 7: (0, 1), 13: (0, 1), 14: (0, 1), 15: (0, 1)})
