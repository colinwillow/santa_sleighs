"""Santa's painted colours, calmed down to a few flat tones with ink where one material meets the next, for the street.
python3 bake.py santa.glb painted.png santa.webp [size]. The voting is done on the BODY (3D), so the thousand little UV islands do not show."""
import sys, json, struct, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
glb, tex, out = sys.argv[1:4]; N = int(sys.argv[4]) if len(sys.argv) > 4 else 1792
d = open(glb, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + n]); B = d[28 + n:]
T = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; C = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = np.dtype(T[a['componentType']]); c = C[a['type']]; s = v.get('byteStride') or t.itemsize * c; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    r = np.lib.stride_tricks.as_strided(np.frombuffer(B, 'u1', offset=o)[:], (a['count'], s) if a['count'] * s <= len(B) - o else (a['count'], s), (s, 1)) if 0 else np.stack([np.frombuffer(B, t, c, o + k * s) for k in range(a['count'])])
    r = r.astype('f8'); return r / {'i1': 127, 'u1': 255, 'i2': 32767, 'u2': 65535}[t.str[1:]] if a.get('normalized') else r
P = J['meshes'][0]['primitives'][0]; at = P['attributes']; V = acc(at['POSITION']); UV = acc(at['TEXCOORD_0']); NR = acc(at['NORMAL']); I = acc(P['indices']).astype(int).reshape(-1, 3)
# the quantised mesh carries its size on the node
for nd in J['nodes']:
    if 'mesh' in nd: V = V * np.array(nd.get('scale', [1, 1, 1])) + np.array(nd.get('translation', [0, 0, 0]))
if V.max() - V.min() < 1.2 or V.max() - V.min() > 3:
    ib = acc(J['skins'][0]['inverseBindMatrices']); m = ib[0].reshape(4, 4).T; print('size from file', V.min(0), V.max(0))
H = V[:, 1].max() - V[:, 1].min(); V = V * 1.75 / H; print('box', V.min(0).round(2), V.max(0).round(2))
pos = np.zeros((N, N, 3), 'f4'); nor = np.zeros((N, N, 3), 'f4'); cov = np.zeros((N, N), bool); grp = np.zeros((N, N), 'i1')
# which part of the body a point sits on: 0 trunk and legs, 1 arm, 2 hand, 3 head, 4 hat, 5 foot
JN = [J['nodes'][j]['name'] for j in J['skins'][0]['joints']]; JG = np.array([2 if 'Hand' in a else 1 if 'Arm' in a else 4 if 'hat' in a else 3 if 'Head' in a or 'Neck' in a else 5 if 'Foot' in a or 'Toe' in a else 0 for a in JN])
WG = acc(at['WEIGHTS_0']); JO = acc(at['JOINTS_0']).astype(int); VG = JG[JO[np.arange(len(V)), WG.argmax(1)]]
for t in I:
    u = UV[t] * N - .5; lo = np.floor(u.min(0)).astype(int); hi = np.ceil(u.max(0)).astype(int); lo = np.clip(lo, 0, N - 1); hi = np.clip(hi, 0, N - 1)
    gx, gy = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); a, b, c = u; D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
    if abs(D) < 1e-9: continue
    w1 = ((gx - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (gy - a[1])) / D; w2 = ((b[0] - a[0]) * (gy - a[1]) - (gx - a[0]) * (b[1] - a[1])) / D; w0 = 1 - w1 - w2; e = -.02; k = (w0 >= e) & (w1 >= e) & (w2 >= e)
    if not k.any(): continue
    y, x = gy[k], gx[k]; W = np.stack([w0[k], w1[k], w2[k]], 1); pos[y, x] = W @ V[t]; nor[y, x] = W @ NR[t]; cov[y, x] = 1; grp[y, x] = VG[t][W.argmax(1)]
im = np.asarray(Image.open(tex).convert('RGB').resize((N, N), Image.LANCZOS)).astype('f4') / 255
X = pos[cov].astype('f4'); GR = grp[cov]; NN = nor[cov]; NN /= np.linalg.norm(NN, axis=1, keepdims=True) + 1e-9; c = im[cov].copy(); print('texels', len(X))
face = (GR == 3) & (X[:, 2] > .02)
# flat areas with their own sharp borders: every point takes the mean of its neighbours ON THE BODY that already have nearly its colour, a few times over. Finer steps on the face.
rs = np.random.default_rng(1); sub = np.sort(rs.permutation(len(X))[:len(X) // 3]); ts = cKDTree(X[sub])
def calm(idx, r, k, sig, times):
    global c
    _, q = ts.query(X[idx], k=k, distance_upper_bound=r, workers=-1); bad = q == len(sub); q = sub[np.where(bad, 0, q)]; ok = (~bad & ((NN[q] * NN[idx][:, None]).sum(2) > .2)).astype('f4')
    for _ in range(times):
        d = ((c[q] - c[idx][:, None]) ** 2).sum(2); w = ok * np.exp(-d / (2 * sig * sig)); n = w.sum(1, keepdims=True); a = c.copy(); a[idx] = np.where(n > .5, (c[q] * w[..., None]).sum(1) / np.maximum(n, 1e-6), c[idx]); c = a
def parts(m, *a):
    ix = np.where(m)[0]
    for h in np.array_split(ix, max(1, len(ix) // 400000)): calm(h, *a)
parts(face, .004, 10, .07, 3); parts(~face, .007, 20, .08, 3); parts(~face, .014, 28, .075, 3)
# the street's colours: worn red, cream instead of pink, calmer browns
R, G, Bl = c.T; mx = c.max(1); mn = c.min(1); sat = (mx - mn) / np.maximum(mx, 1e-3); lum = c @ np.array([.3, .59, .11], 'f4'); st = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1)
wr = st(.36, .26, G / np.maximum(R, 1e-3)) * st(.12, .2, R); boot = (GR == 5) & (wr > .1); wr[boot] = 0; wr[face] *= .45; hair = (GR == 4) | ((GR == 3) & ~face); wc = np.where(hair, st(.66, .54, sat), st(.50, .36, sat)) * st(.35, .6, mx) * (1 - wr)
tone = lambda v, lo, md, hi: np.where(v < 1, lo + (md - lo) * st(.45, .95, v), md + (hi - md) * st(1.05, 1.5, v))   # few steps of light and dark inside one colour
step = lambda v: np.round(v * 5) / 5
mr = np.median(mx[wr > .9]); mc = np.median(mx[wc > .9]); print('medians', mr, mc, 'shares', (wr > .5).mean(), (wc > .5).mean())
red = np.array([.60, .178, .135]) * tone(step(mx / mr), .60, 1., 1.12)[:, None]; crm = np.array([.83, .765, .625]) * tone(step(mx / mc), .66, 1., 1.03)[:, None]; crm[face] = (np.array([.83, .765, .625]) * (.45 + .55 * mx[face] / mc)[:, None])
gray = lum[:, None]; oth = (gray + (c - gray) * .84) * np.array([.92, .87, .82]); hue = np.degrees(np.arctan2(np.sqrt(3) * (G - Bl), 2 * R - G - Bl))
lea = (st(.55, .68, sat) * st(.72, .58, mx) * st(32, 27, hue) * (GR != 1) * (~face | (hue < 40)))[:, None]; oth = oth * (1 - lea) + lea * (gray + (c - gray) * .62) * np.array([.72, .69, .68]); oth[boot] = (np.array([.34, .235, .165]) * step(lum / np.median(lum[boot])).clip(.5, 1.5)[:, None])[boot]; col = red * wr[:, None] + crm * wc[:, None] + oth * np.clip(1 - wr - wc, 0, 1)[:, None]
# ink on the dark side of every strong edge
_, q = ts.query(X, k=14, distance_upper_bound=.0052, workers=-1); bad = q == len(sub); q = sub[np.where(bad, 0, q)]; ok = ~bad & ((NN[q] * NN[:, None]).sum(2) > .1); cl = col @ np.array([.3, .59, .11]); df = np.sqrt(((col[q] - col[:, None]) ** 2).sum(2)) * ok; up = np.where(ok, cl[q] - cl[:, None], 0)
e = (np.where(up > .02, df, 0)).max(1); k = st(.20, .34, e) * np.where(face, .75, .9); col = col * (1 - k[:, None]) + np.array([.10, .085, .06]) * k[:, None]
I2 = np.zeros((N, N, 3), 'f4'); I2[cov] = col; m = cov.copy()
for _ in range(8):   # colour runs over the island edges, for the smaller mip levels
    acc2 = np.zeros_like(I2); cn = np.zeros((N, N, 1), 'f4')
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): acc2 += np.roll(I2 * m[..., None], (dy, dx), (0, 1)); cn += np.roll(m[..., None], (dy, dx), (0, 1))
    f = ~m & (cn[..., 0] > 0); I2[f] = (acc2 / np.maximum(cn, 1))[f]; m |= f
Image.fromarray((I2.clip(0, 1) * 255).round().astype('u1')).save(out, lossless=True) if out.endswith('.png') else Image.fromarray((I2.clip(0, 1) * 255).round().astype('u1')).save(out, quality=92, method=6)
