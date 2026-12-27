# The flying hat gets the paint of the hat he wears (Colin, Dec 27: nobody should see the change): python3 pieces/corner/santa/act/hatsame.py shapes.json
# Run hatpaint.py first (trim, lining, bobble). Its red part is then replaced, point for point, by what his model has at the same place, while the whole hat is pressed onto it (HAT.fit). Where his model has the strap, the cloth above it goes on.
# shapes.json, out of the running game: L, uv, ix = his model's hat (axes of his head), wp, wuv, wix = the whole hat worn
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); D = json.load(open(sys.argv[1])); W = 512; H = int(.603 * W)
A = np.array(D['L'])[np.array(D['ix']).reshape(-1, 3)]; AU = np.array(D['uv']).reshape(-1, 2)[np.array(D['ix']).reshape(-1, 3)]
P = np.array(D['wp']).reshape(-1, 3); U = np.array(D['wuv']).reshape(-1, 2); T = np.array(D['wix']).reshape(-1, 3)
# where in space every pixel of the red part lies
at = np.full((H, W, 3), np.nan)
for t in T:
    u = U[t] * W
    if U[t][:, 1].max() > .6001: continue
    x0, x1 = int(max(0, u[:, 0].min() - 1)), int(min(W - 1, u[:, 0].max() + 1)); y0, y1 = int(max(0, u[:, 1].min() - 1)), int(min(H - 1, u[:, 1].max() + 1)); X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
    a, b, c = u; d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
    if abs(d) < 1e-9: continue
    v = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; w = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; m = (v > -.02) & (w > -.02) & (v + w < 1.02)
    at[Y[m].astype(int), X[m].astype(int)] = P[t[0]] * (1 - v - w)[m][:, None] + P[t[1]] * v[m][:, None] + P[t[2]] * w[m][:, None]
ok = ~np.isnan(at[..., 0]); Q = at[ok]
def near(q, t):
    'nearest places on one triangle: barycentric, squared distance'
    a, b, c = t; ab, ac = b - a, c - a; n = np.cross(ab, ac); nn = n @ n
    if nn < 1e-14: return None
    r = q - a; v = (np.cross(r, ac) @ n) / nn; w = (np.cross(ab, r) @ n) / nn; best = np.stack([1 - v - w, v, w], 1); out = (best < 0).any(1); dist = np.full(len(q), 1e9); res = best.copy(); dist[~out] = ((best[~out] @ t - q[~out]) ** 2).sum(1)
    for i, j in ((0, 1), (1, 2), (2, 0)):
        e = t[j] - t[i]; s = np.clip((q[out] - t[i]) @ e / max(e @ e, 1e-12), 0, 1); p = t[i] + s[:, None] * e; d = ((p - q[out]) ** 2).sum(1); k = np.zeros((len(s), 3)); k[:, i] = 1 - s; k[:, j] = s; cur = dist[out]; m = d < cur; idx = np.where(out)[0][m]; dist[idx] = d[m]; res[idx] = k[m]
    return res, dist
best = np.full(len(Q), 1e9); uv = np.zeros((len(Q), 2))
for t, tu in zip(A, AU):
    z = near(Q, t)
    if z is None: continue
    m = z[1] < best; best[m] = z[1][m]; uv[m] = z[0][m] @ tu
print('furthest from his model: %.1f mm, half of it nearer than %.1f mm' % (best.max() ** .5 * 1000, np.median(best) ** .5 * 1000))
red = None
for name, src in (('hat.webp', 'santa3.webp'), ('hat_lit.webp', 'santa3_lit.webp')):
    im = np.array(Image.open(os.path.join(HERE, src)).convert('RGB')).astype(float); h, w = im.shape[:2]; c = np.zeros((H, W, 3)); y, x = uv[:, 1] * h - .5, uv[:, 0] * w - .5
    for k in range(3): c[..., k][ok] = ndimage.map_coordinates(im[..., k], [y, x], order=1, mode='nearest')
    if red is None: red = ok & (c[..., 0] - c[..., 1] > 62) & (c[..., 0] > 1.75 * c[..., 2]) & (c[..., 0] > 2.0 * c[..., 1]); red = ndimage.binary_erosion(red, iterations=2) ; lab, n = ndimage.label(red); size = ndimage.sum(red, lab, range(1, n + 1)); red &= np.isin(lab, [i + 1 for i, s in enumerate(size) if s > 900]); print('taken from him: %.0f %%' % (red.mean() * 100))
    three = np.concatenate([c, c, c], 1); r3 = np.concatenate([red] * 3, 1); i = ndimage.distance_transform_edt(~r3, return_distances=False, return_indices=True); fill = three[i[0], i[1]]; soft = np.stack([ndimage.gaussian_filter(fill[..., k], 5, mode='nearest') for k in range(3)], 2); far = np.clip((ndimage.distance_transform_edt(~r3) - 2) / 10, 0, 1)[..., None]; three = np.where(r3[..., None], three, fill * (1 - far) + soft * far); c = three[:, W:2 * W]
    f = os.path.join(HERE, name); o = np.array(Image.open(f).convert('RGB')); o[:H] = np.clip(c, 0, 255); Image.fromarray(o).save(f, quality=93, method=6)
