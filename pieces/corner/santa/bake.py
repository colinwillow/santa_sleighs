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
yx = np.argwhere(cov); X = pos[cov]; GR = grp[cov]; NN = nor[cov]; NN /= np.linalg.norm(NN, axis=1, keepdims=True) + 1e-9; c = im[cov]; print('texels', len(X))
# a small blur on the body itself first, so brush strokes do not decide
tr = cKDTree(X); _, q = tr.query(X[:], k=12, distance_upper_bound=.006, workers=-1); q[q == len(X)] = -1
own = np.arange(len(X))[:, None]; q = np.where((q < 0), own, q); ok = (NN[q] * NN[:, None]).sum(2) > .3; w = ok[..., None].astype('f4'); s = (c[q] * w).sum(1) / np.maximum(w.sum(1), 1)
R, G, Bl = s.T; mx = s.max(1); mn = s.min(1); sat = (mx - mn) / np.maximum(mx, 1e-3); hue = np.degrees(np.arctan2(np.sqrt(3) * (G - Bl), 2 * R - G - Bl))
# materials: 0 red cloth, 1 cream (shirt, beard, fur), 2 skin, 3 dark leather, 4 tan leather, 5 brass, 6 near black
L = np.full(len(X), 1)
red = (hue < 14) & ((sat > .8) | (sat > .68) & (mx > .5)); L[red] = 0
brass = (hue > 29) & (sat > .62) & (mx > .5); L[brass] = 5
lea = ~red & ~brass & (mx < .40); L[lea] = 3
tan = ~red & ~brass & ~lea & (sat > .56) & (hue >= 14) & (mx < .78); L[tan] = 4
skin = ~red & ~brass & ~lea & ~tan & (sat > .43) & (mx > .7); L[skin] = 2
L[(mx < .13)] = 6
# his body tells more than the paint: no bare skin on the trunk or in the hat, boots are all leather, the face is only the warm part of the head
L[(L == 2) & np.isin(GR, (0, 4, 5))] = 1; L[(L == 4) & (GR == 0) & (X[:, 1] > .2) & (sat < .72) & (mx > .47)] = 1; L[(L == 2) & (GR == 3) & (sat < .5)] = 1; L[(L == 0) & (GR == 5)] = 3; L[(L == 4) & (GR == 3) & (sat < .66)] = 1; L[(L == 4) & (GR == 4)] = 1
L[(L == 2) & (GR == 1) & (abs(X[:, 0]) < .43)] = 1; L[np.isin(L, (2, 4)) & (GR == 3) & (X[:, 2] < -.03)] = 1; L[(L == 0) & (GR == 3) & (X[:, 1] < .5) & (X[:, 2] < 0)] = 1
np.savez('/tmp/bake_dbg.npz', X=X, s=s, L=L, hue=hue, sat=sat, mx=mx) if '-d' in sys.argv else None
# votes among neighbours on the body. Shirt, skin and tan leather share their brown shadows: those three also ask a wider ring
rs = np.random.default_rng(1); sub = rs.permutation(len(X))[:130000]; ts = cKDTree(X[sub])
def vote(r, k, only=None):
    global L
    i = np.arange(len(X)) if only is None else np.where(np.isin(L, only))[0]; _, q = ts.query(X[i], k=k, distance_upper_bound=r, workers=-1); bad = q == len(sub); q = sub[np.where(bad, 0, q)]; ok = ~bad & ((NN[q] * NN[i][:, None]).sum(2) > .2); lq = L[q]
    w = ok * np.clip(.3 + mx[q], 0, 1.2); v = np.stack([((lq == m) * w).sum(1) if only is None or m in only else np.zeros(len(i)) for m in range(7)], 1); L2 = L.copy(); g = v.sum(1) > 0; L2[i[g]] = v.argmax(1)[g]; L = L2
vote(.011, 20); vote(.04, 60, (1, 2, 4)); vote(.04, 60, (1, 2, 4)); vote(.011, 20)
print('share', np.bincount(L, minlength=7) / len(L))
# the painter's deep folds stay, as ONE darker tone with a hard edge
lum = s @ np.array([.3, .59, .11]); med = np.array([np.median(lum[L == m]) if (L == m).any() else 1 for m in range(7)]); rel = lum / med[L]; _, q = tr.query(X, k=16, distance_upper_bound=.009, workers=-1); q = np.where(q == len(X), own, q); rel = rel[q].mean(1)
fold = rel < np.array([.60, .70, .70, .55, .62, .55, 0])[L]
PAL = np.array([[.66, .15, .125], [.80, .755, .64], [.80, .50, .355], [.205, .145, .105], [.385, .215, .115], [.72, .50, .135], [.085, .09, .075]]); DK = np.array([.62, .125 * 4.2, .66])
col = PAL[L]; col[fold] *= np.array([.60, .60, .62]); 
# ink where materials meet
ink = np.zeros(len(X), bool)
for m in range(7):
    a = L == m
    if not a.any() or a.all(): continue
    o = cKDTree(X[~a]); dd, qi = o.query(X[a], distance_upper_bound=.004, workers=-1); hit = dd < (.0030 if m in (3, 6) else .0022); ink[np.where(a)[0][hit]] = 1
col[ink] = [.082, .094, .06]
I2 = np.zeros((N, N, 3), 'f4'); I2[cov] = col; m = cov.copy()
for _ in range(8):   # colour runs over the island edges, for the smaller mip levels
    acc2 = np.zeros_like(I2); cn = np.zeros((N, N, 1), 'f4')
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): acc2 += np.roll(I2 * m[..., None], (dy, dx), (0, 1)); cn += np.roll(m[..., None], (dy, dx), (0, 1))
    f = ~m & (cn[..., 0] > 0); I2[f] = (acc2 / np.maximum(cn, 1))[f]; m |= f
Image.fromarray((I2.clip(0, 1) * 255).round().astype('u1')).save(out, lossless=True) if out.endswith('.png') else Image.fromarray((I2.clip(0, 1) * 255).round().astype('u1')).save(out, quality=92, method=6)
