"""Santa's painted colours, calmed down to a few flat tones with ink where one material meets the next, for the street.
python3 bake.py santa.glb painted.png santa.webp [size]. The voting is done on the BODY (3D), so the thousand little UV islands do not show."""
import sys; sys.dont_write_bytecode = True
import json, struct, numpy as np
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
# pink shadows in the shirt and beard: whatever is pinkish and has enough cream around it becomes a warm grey cream
cloth = (GR <= 1) | ((GR == 3) & (X[:, 1] * H / 1.75 < .55)); pk = cloth & (wr < .8) & (wc < .95) & (sat < .72) & (mx > .25) & (hue < 38); cre = ((wc > .5) & cloth).astype('f4'); near = np.zeros(len(X), 'f4'); ix = np.where(pk)[0]; _, q = ts.query(X[ix], k=160, distance_upper_bound=.045, workers=-1); bad = q == len(sub); near[ix] = (np.where(bad, 0, cre[sub[np.where(bad, 0, q)]])).sum(1) / np.maximum((~bad).sum(1), 1)
sh = pk * st(.12, .32, near)
for _ in range(3):   # on the trunk, where no skin shows, it grows into the deepest folds
    m2 = (GR[ix] == 0) & (sh[ix] < .9); iy = ix[m2]; q2 = q[m2]; b2 = bad[m2]; cr2 = np.maximum(cre, sh); near = np.where(b2, 0, cr2[sub[np.where(b2, 0, q2)]]).sum(1) / np.maximum((~b2).sum(1), 1); sh[iy] = np.maximum(sh[iy], st(.12, .32, near))
sh = sh[:, None]; col = col * (1 - sh) + sh * np.array([.765, .70, .57]) * tone(step(mx / mc), .74, 1., 1.06)[:, None]; print('pink to grey cream', (sh > .5).mean())
# ink on the dark side of every strong edge
_, q = ts.query(X, k=14, distance_upper_bound=.0052, workers=-1); bad = q == len(sub); q = sub[np.where(bad, 0, q)]; ok = ~bad & ((NN[q] * NN[:, None]).sum(2) > .1); cl = col @ np.array([.3, .59, .11]); df = np.sqrt(((col[q] - col[:, None]) ** 2).sum(2)) * ok; up = np.where(ok, cl[q] - cl[:, None], 0)
e = (np.where(up > .02, df, 0)).max(1); k = st(.20, .34, e) * np.where(face, .75, .9); col = col * (1 - k[:, None]) + np.array([.10, .085, .06]) * k[:, None]
# tired eyes, laid on from the front (eyes.py): only on the skin that is seen from there
PLAIN = __import__('os').environ.get('PLAIN') == '1'; MAIL = 'mail' in out
if PLAIN: col = (gray + (c - gray) * .9) * np.array([.95, .91, .86])   # his own colours, only calmed: for a new character
if __import__('os').environ.get('DRAW') == '1':
    # DRAW=1: his own paint redrawn like the first Santa: each material in a few flat tones with clear edges, folds and shadow shapes kept, warm skin with red nose and cheeks
    s0 = H / 1.75; y = X[:, 1] * s0; flat = lambda v, cuts, tones, w=.035: sum((st(a - w, a + w, v)[:, None] * (np.array(t1) - np.array(t0)) for a, t0, t1 in zip(cuts, tones[:-1], tones[1:])), np.array(tones[0], 'f4')[None])
    ratio = G / np.maximum(R, 1e-3); isred = st(np.where(face, .30, .44), np.where(face, .24, .34), ratio) * st(.10, .16, R) * st(.55, .65, sat); skin = st(np.where(face, 15., 11.), np.where(face, 12., 8.), np.abs(hue - 16)) * st(.22, .30, sat) * st(np.where(face, .84, .78), np.where(face, .76, .68), sat) * st(np.where(face, .28, .42), np.where(face, .38, .55), mx) * st(np.where(face, .28, .40), np.where(face, .35, .47), ratio) * (GR != 5) * (GR != 4) * (1 - isred)
    WARM = __import__('os').environ.get('WARM') == '1'   # a painter whose cream is nearly as warm as skin: told apart by how much green is in it
    if WARM: skin = skin * st(.76, .69, ratio)
    pale = (np.maximum(st(.36, .26, sat), st(.70, .76, ratio) * st(.52, .44, sat)) if WARM else st(.36, .26, sat)) * (np.where(GR == 5, st(.30, .42, mx), st(.17, .25, mx)) if WARM else st(.30, .42, mx)) * (1 - isred) * (1 - skin); gold = st(27, 31, hue) * st(.50, .60, sat) * st(.40, .50, mx) * (1 - isred) * (1 - skin) * (1 - pale); rest = np.clip(1 - isred - skin - pale - gold, 0, 1)
    if MAIL: isred = st(.40, .30, ratio) * st(.10, .16, R) * st(.6, .7, sat)
    q = lambda m, v: np.quantile(v[m > .8], [.12, .5, .9]) if (m > .8).sum() > 500 else np.array([.3, .5, .8]); a_, b_, c_ = q(isred, mx); cr = flat(mx, [a_ + (b_ - a_) * .35, a_ + (b_ - a_) * .9, b_ + (c_ - b_) * .75], [(.30, .062, .062), (.47, .098, .085), (.655, .165, .118), (.77, .245, .160)], .022)
    cp = flat(lum, [.40, .56, .74, .90], [(.36, .335, .28), (.555, .545, .47), (.71, .675, .57), (.86, .80, .665), (.93, .885, .765)], .02); a_, b_, c_ = q(skin, lum); cs = flat(lum, [a_, a_ + (b_ - a_) * .75, b_ + (c_ - b_) * .8], [(.52, .235, .165), (.71, .375, .265), (.865, .545, .395), (.945, .675, .51)], .022)
    cg = flat(lum, [.34, .52, .70], [(.42, .24, .07), (.68, .42, .11), (.87, .60, .20), (.97, .80, .42)], .025); lr = np.round(lum * 11) / 11; cc = gray + (c - gray) * 1.12; co = cc / np.maximum(gray, 1e-3) * (.05 + .98 * lr)[:, None]; dull = st(.34, .2, sat)[:, None] * st(.5, .35, mx)[:, None]; co = co * (1 - dull) + dull * (co * .5 + .5 * lr[:, None] * np.array([1.12, 1.0, .80])); bo = (st(.45, .3, sat) * (GR == 5) * st(.62, .5, mx))[:, None]; co = co * (1 - bo) + bo * (.05 + 1.15 * lr[:, None]) * np.array([1.12, .84, .60]); co = np.maximum(co, np.array([.115, .085, .062]))
    if 'NOSE' in __import__('os').environ:
        nx, ny, nz, nr, kx, ky, kr = map(float, __import__('os').environ['NOSE'].split(',')); P3 = X * s0; d = lambda x, y_, z, r: np.exp(-(((P3 - np.array([x, y_, z])) ** 2).sum(1)) / (2 * r * r)); rosy = np.clip(d(nx, ny, nz, nr) + .8 * d(kx, ky, nz - .05, kr) + .8 * d(-kx, ky, nz - .05, kr), 0, 1) * skin; rosy = (np.round(rosy * 4) / 4)[:, None]; cs = cs * (1 - rosy * .75) + rosy * .75 * (np.array([.86, .30, .235]) * (cs @ np.array([.3, .59, .11]))[:, None] / .6)
    eye = face & (sat < .3) & (skin < .4) & (pale < .5); col = cr * isred[:, None] + cs * skin[:, None] + cp * pale[:, None] + cg * gold[:, None] + co * rest[:, None]; print('shares red skin pale gold rest', [round(float(x.mean()), 2) for x in (isred, skin, pale, gold, rest)])
    # ink where one material meets another
    M5 = np.stack([isred, skin, pale, gold, rest], 1).argmax(1); _, q5 = ts.query(X, k=16, distance_upper_bound=.0062, workers=-1); b5 = q5 == len(sub); q5 = sub[np.where(b5, 0, q5)]; cl = col @ np.array([.3, .59, .11]); oth5 = (~b5) & (M5[q5] != M5[:, None]) & ((NN[q5] * NN[:, None]).sum(2) > .1) & (cl[q5] - cl[:, None] > .03); k5 = st(.12, .30, oth5.mean(1)) * np.where(face, .55, .9); col = col * (1 - k5[:, None]) + np.array([.10, .078, .055]) * k5[:, None]
from eyes import paint
if not PLAIN:
    E = np.asarray(paint()).astype('f4') / 255; s0 = H / 1.75; ex = (X[:, 0] * s0 + .3) / .6 * 1000; ey = (.8 - X[:, 1] * s0) / .4 * 667; on = np.where((GR >= 3) & (GR <= 4) & (NN[:, 2] > .05) & (ex > 1) & (ex < 998) & (ey > 1) & (ey < 665))[0]
    g = np.full((168, 251), -9., 'f4'); np.maximum.at(g, ((ey[on] / 4).astype(int), (ex[on] / 4).astype(int)), X[on, 2]); on = on[X[on, 2] > g[(ey[on] / 4).astype(int), (ex[on] / 4).astype(int)] - .035]; on = on[~((ey[on] > 306) & ((wc[on] > .4) | (np.abs(ex[on] - 525) < 100)))]
    x0 = ex[on].astype(int); y0 = ey[on].astype(int); fx = (ex[on] - x0)[:, None]; fy = (ey[on] - y0)[:, None]; px = (E[y0, x0] * (1 - fx) + E[y0, x0 + 1] * fx) * (1 - fy) + (E[y0 + 1, x0] * (1 - fx) + E[y0 + 1, x0 + 1] * fx) * fy; col[on] = col[on] * (1 - px[:, 3:]) + px[:, :3] * px[:, 3:]
I2 = np.zeros((N, N, 3), 'f4'); I2[cov] = col; m = cov.copy()
for _ in range(8):   # colour runs over the island edges, for the smaller mip levels
    acc2 = np.zeros_like(I2); cn = np.zeros((N, N, 1), 'f4')
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): acc2 += np.roll(I2 * m[..., None], (dy, dx), (0, 1)); cn += np.roll(m[..., None], (dy, dx), (0, 1))
    f = ~m & (cn[..., 0] > 0); I2[f] = (acc2 / np.maximum(cn, 1))[f]; m |= f
Image.fromarray((I2.clip(0, 1) * 255).round().astype('u1')).save(out, lossless=True) if out.endswith('.png') else Image.fromarray((I2.clip(0, 1) * 255).round().astype('u1')).save(out, quality=92, method=6)
