# Painted swatch sheets (3 x 3 on black, images/reference/surfaces/sheet_*.webp) -> cells that really tile -> one .webp per set.
#   python3 pieces/surfaces/tools/tile.py main [check.jpg]
# Per axis: 'cut' = find the period that repeats best, then join along the cheapest path. 'edge' = the swatch ends in a joint already: crop and wrap.
# rows = [offsets]: boards; each board is slid along by its own offset so the ends don't line up. The check picture shows every cell 2 x 2.
import sys, json, os, hashlib, tempfile
import numpy as np
from PIL import Image, ImageDraw
from concurrent.futures import ProcessPoolExecutor
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'); REF = ROOT + '/images/reference/surfaces/'; OUT = ROOT + '/pieces/surfaces/'; N = 512; COLS = 4
SETS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sets.json')))
lum = lambda a: a @ np.array([.3, .59, .11])
def spans(v, t=12, least=200):
    on = np.concatenate([[0], (v > t).astype(int), [0]]); d = np.diff(on); a = np.flatnonzero(d == 1); b = np.flatnonzero(d == -1); m = [[a[0], b[0]]]
    for x, y in zip(a[1:], b[1:]):
        if x - m[-1][1] < 7: m[-1][1] = y
        else: m.append([x, y])
    return [s for s in m if s[1] - s[0] > least]
def grid(im):
    L = np.asarray(im.convert('L')).astype(float); W = L.shape[0] // 3; out = []
    for r in range(3):
        for c in range(3):
            s = L[max(0, r * W - 6):(r + 1) * W + 6, max(0, c * W - 6):(c + 1) * W + 6]
            y0, y1 = max(spans(s.mean(1)), key=lambda q: q[1] - q[0]); x0, x1 = max(spans(s[y0:y1].mean(0)), key=lambda q: q[1] - q[0])
            oy, ox = max(0, r * W - 6), max(0, c * W - 6); out.append(tuple(int(v) for v in (ox + x0, oy + y0, ox + x1, oy + y1)))
    return out
def path(cost):
    n, w = cost.shape; D = cost.copy(); I = np.zeros((n, w), int)
    for i in range(1, n):
        p = np.pad(D[i - 1], 1, constant_values=1e9); s = np.stack([p[:-2], p[1:-1], p[2:]]); k = s.argmin(0); D[i] += s[k, np.arange(w)]; I[i] = k - 1
    j = int(D[-1].argmin()); tot = D[-1, j]; P = np.zeros(n, int)
    for i in range(n - 1, -1, -1): P[i] = j; j = min(w - 1, max(0, j + I[i, j]))
    return tot / n, P
def cut_x(a, lo=.66, hi=1, band=70, trim=5, period=None):           # a: H x W x 3 -> H x p x 3 that wraps in x
    a = a[:, trim:-trim]; H, W, _ = a.shape
    def look(a, ps, band):
        W = a.shape[1]; best = None
        for p in ps:
            o = min(W - p, band)
            if o < 3: continue
            g, P = path(np.abs(a[:, :o] - a[:, p:p + o]).mean(2)); s = g * (1 + .9 * (1 - p / W))
            if best is None or s < best[0]: best = (s, p, o, P)
        return best
    if period: ps = [int(period * W)]
    else: q = a[:H // 3 * 3, :W // 3 * 3].reshape(H // 3, 3, W // 3, 3, -1).mean((1, 3)); c = look(q, range(int(W // 3 * lo), int(min(W // 3 - 4, W // 3 * hi))), band // 3)[1] * 3; ps = range(c - 4, min(c + 5, W - 12))      # a small copy finds the period, the full size sharpens it
    best = look(a, ps, band)
    s, p, o, P = best; r = a[:, :p].copy(); x = np.arange(o)[None]; w = np.clip((x - P[:, None]) / 3 + .5, 0, 1)[..., None]
    r[:, :o] = a[:, p:p + o] * (1 - w) + a[:, :o] * w; return r
def edge_x(a, keep): return a[:, keep:a.shape[1] - keep]
def cut_y(a, **k):
    W = a.shape[1]; t = np.concatenate([a, a, a], 1).transpose(1, 0, 2); return cut_x(t, **k).transpose(1, 0, 2)[:, W:2 * W]
def boards(a, off):                                          # slide each board; in the joints the darker of the two neighbours wins
    H, W, _ = a.shape; n = len(off); L = lum(a).mean(1); js = [0]
    for i in range(1, n): c = int(H * i / n); r = H // n // 4; js.append(c - r + int(L[c - r:c + r].argmin()))
    js.append(H); out = np.full_like(a, 255); B = 9
    for i in range(n):
        s = np.roll(a, int(off[i] * W), 1); y0, y1 = js[i] - (B if i else 0), js[i + 1] + (B if i < n - 1 else 0); d = out[y0:y1]; q = s[y0:y1]; m = (lum(q) < lum(d))[..., None]; out[y0:y1] = np.where(m, q, d)
    return out
def fit(a): return np.asarray(Image.fromarray(np.clip(a, 0, 255).astype('uint8')).resize((N, N), Image.LANCZOS)).astype(float)
def fit_wrap(a):                                             # resize without a seam: resize a 3 x 3 repeat's middle
    H, W, _ = a.shape; b = np.concatenate([a[-32:], a, a[:32]], 0); b = np.concatenate([b[:, -32:], b, b[:, :32]], 1)
    return np.asarray(Image.fromarray(np.clip(b, 0, 255).astype('uint8')).resize((N, N), Image.LANCZOS, box=(32, 32, 32 + W, 32 + H))).astype(float)
def one(j):
    k, src, cell = j; im = Image.open(REF + src).convert('RGB'); a = np.asarray(im.crop(cell)).astype(float)
    if 'crop' in k: H, W, _ = a.shape; q = k['crop']; a = a[int(q[1] * H):int(q[3] * H), int(q[0] * W):int(q[2] * W)]
    if k.get('x', 'cut') == 'cut': a = cut_x(a, **k.get('xo', {}))
    else: a = edge_x(a, k.get('kx', 1))
    if k.get('y', 'cut') == 'cut': a = cut_y(a, **k.get('yo', {}))
    else: a = edge_x(a.transpose(1, 0, 2), k.get('ky', 1)).transpose(1, 0, 2)
    if 'rows' in k: a = boards(a, k['rows'])
    a = fit_wrap(a); g = k.get('gain', 1); a = lum(a)[..., None] + (a - lum(a)[..., None]) * k.get('sat', 1); return np.clip(a * g, 0, 255)
def make(j):                                                  # finished cells are remembered, so only what changed is worked out again
    h = hashlib.md5((json.dumps(j) + str(os.path.getmtime(REF + j[1])) + open(__file__).read()).encode()).hexdigest(); f = os.path.join(tempfile.gettempdir(), 'tile_' + h + '.npy')
    if os.path.exists(f): return np.load(f)
    a = make1(j); np.save(f, a.astype('float32')); return a
def make1(j):
    how = j[0]['from'][1] if 'from' in j[0] else j[0].get('then')
    if not how: return one(j)
    a = one((j[3], j[1], j[2]) if 'from' in j[0] else j)
    if how == 'shear': return np.stack([np.roll(a[y], y, 0) for y in range(N)])
    g = lum(a); g = np.clip(232 + (g - g.mean()) * .62, 0, 255); return np.repeat(g[..., None], 3, 2)
if __name__ == '__main__':
    S = SETS[sys.argv[1]]; jobs = []; by = {}; G = {}
    for k in S.get('cells', []): f = k['src']; G.setdefault(f, None) or G.update({f: grid(Image.open(REF + f))}); jobs.append((k, f, G[f][k['i']]))      # cells picked from any sheet
    for src, cells in S.get('sheets', {}).items():
        for k, c in zip(cells, grid(Image.open(REF + src))): jobs.append((k, src, c)); by[k['name']] = jobs[-1]
    for k in S.get('made', []): q = by[k['from'][0]]; jobs.append((k, q[1], q[2], q[0]))
    with ProcessPoolExecutor() as ex: cells = list(ex.map(make, jobs))
    R = -(-len(cells) // COLS); sheet = np.zeros((R * N, COLS * N, 3)); mean = {}
    for i, a in enumerate(cells):
        sheet[i // COLS * N:(i // COLS + 1) * N, i % COLS * N:(i % COLS + 1) * N] = a; wx = np.abs(a[:, 0] - a[:, -1]).mean(); wy = np.abs(a[0] - a[-1]).mean(); ix = np.abs(np.diff(a, axis=1)).mean((0, 2)); iy = np.abs(np.diff(a, axis=0)).mean((1, 2))
        m = ((a / 255) ** 2.2).mean((0, 1)) ** (1 / 2.2) * 255; mean[jobs[i][0]['name']] = '#%02x%02x%02x' % tuple(int(v) for v in m)
        print(f"{i:2d} {jobs[i][0]['name']:12s} {mean[jobs[i][0]['name']]}  seam x {wx:5.1f} (inside {ix.mean():.1f}, most {ix.max():.1f})  y {wy:5.1f} (inside {iy.mean():.1f}, most {iy.max():.1f})")
    f = OUT + S['out']; Image.fromarray(sheet.astype('uint8')).save(f, quality=S.get('q', 82), method=6); print(f, os.path.getsize(f) // 1024, 'kB'); print(json.dumps(mean))
    if len(sys.argv) > 2:
        c = 400; K = Image.new('RGB', (COLS * (c + 8), R * (c + 8)), (255, 0, 255))
        for i, a in enumerate(cells): K.paste(Image.fromarray(np.tile(a, (2, 2, 1)).astype('uint8')).resize((c, c), Image.LANCZOS), (i % COLS * (c + 8), i // COLS * (c + 8)))
        for i, j in enumerate(jobs): d = ImageDraw.Draw(K); x, y = i % COLS * (c + 8), i // COLS * (c + 8); d.rectangle([x, y, x + 15 * len(j[0]['name']) + 12, y + 34], fill=(13, 11, 24)); d.text((x + 6, y + 3), j[0]['name'], fill=(255, 238, 210), font_size=26)
        K.save(sys.argv[2], quality=88)
