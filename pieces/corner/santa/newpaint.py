"""Colin's new paint for Santa 3 (Dec 26: unwrapped anew first, then painted: eyes, beard and lines are much cleaner). Same model, other layout.
python3 -B newpaint.py <first model.glb, old layout> <new model.glb, new layout> <santa3.glb> <santa3.webp> <bare.webp> <houses/hat.json> <act/three/hat.json> <folder>
Every corner of our body is looked up in the old layout and gets its place in the new one. Faces keep their ORDER, so rig, clips and all lists of face numbers stay valid; only points along new seams are doubled.
Below his sheet a strip (1/9 of the height): the gloves (their paint is ours) and little spots of plain colour for hat.json. Lines stay as he painted them; only the colours are turned to the street's."""
import sys, json, struct, io, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt, label
from scipy.spatial import cKDTree
OLD, NEW, BODY, MAP, BARE, H1, H2, OUT = sys.argv[1:9]; W, HB, HT = 2048, 2048, 2304; GLOVE = 4776   # faces from here on are his gloves (glove.py puts them last)
DT = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
class G:
    def __init__(s, f): b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.j = json.loads(b[20:20 + n]); s.b = b[28 + n:]
    def view(s, i): v = s.j['bufferViews'][i]; o = v.get('byteOffset', 0); return s.b[o:o + v['byteLength']]
    def acc(s, i):
        a = s.j['accessors'][i]; v = s.j['bufferViews'][a['bufferView']]; t = np.dtype(DT[a['componentType']]); c = NC[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or t.itemsize * c
        return np.stack([np.frombuffer(s.b, t, c, o + k * st) for k in range(a['count'])])
    def mesh(s): p = s.j['meshes'][0]['primitives'][0]; return p['attributes'], s.acc(p['indices']).astype(int).reshape(-1, 3)
    def image(s): return Image.open(io.BytesIO(s.view(s.j['images'][0]['bufferView']))).convert('RGB')
o, n, g = G(OLD), G(NEW), G(BODY); oa, oi = o.mesh(); na, ni = n.mesh(); ga, gi = g.mesh(); oP, oU, nP, nU = (x.acc(a[k]).astype(float) for x, a in ((o, oa), (n, na)) for k in ('POSITION', 'TEXCOORD_0'))
# the same face in both files, and its corners in the same order
d, m = cKDTree(nP[ni].mean(1)).query(oP[oi].mean(1), k=4); NF = np.zeros(oi.shape + (2,)); bad = 0
for k in range(len(oi)):
    best = None
    for q in m[k]:
        for r in ((0, 1, 2), (1, 2, 0), (2, 0, 1), (0, 2, 1), (2, 1, 0), (1, 0, 2)):
            e = np.abs(nP[ni[q][list(r)]] - oP[oi[k]]).max()
            if best is None or e < best[0]: best = (e, q, r)
    NF[k] = nU[ni[best[1]][list(best[2])]]; bad += best[0] > 1e-4
print('faces without a twin', bad); OF = oU[oi]
gU = g.acc(ga['TEXCOORD_0']) / 65535.
# old place -> face and weights in the old layout
lo, hi = OF.min(1), OF.max(1); det = (OF[:, 1, 0] - OF[:, 0, 0]) * (OF[:, 2, 1] - OF[:, 0, 1]) - (OF[:, 2, 0] - OF[:, 0, 0]) * (OF[:, 1, 1] - OF[:, 0, 1])
def bary(k, u): a, b, c = OF[k].swapaxes(0, 1) if np.ndim(k) else OF[k]; D = det[k]; u = np.asarray(u); w1 = ((u[..., 0] - a[..., 0]) * (c[..., 1] - a[..., 1]) - (c[..., 0] - a[..., 0]) * (u[..., 1] - a[..., 1])) / D; w2 = ((b[..., 0] - a[..., 0]) * (u[..., 1] - a[..., 1]) - (u[..., 0] - a[..., 0]) * (b[..., 1] - a[..., 1])) / D; return np.stack([1 - w1 - w2, w1, w2], -1)
def find(u, e=.003): k = np.where((lo[:, 0] - e <= u[0]) & (hi[:, 0] + e >= u[0]) & (lo[:, 1] - e <= u[1]) & (hi[:, 1] + e >= u[1]) & (np.abs(det) > 1e-12))[0]; w = bary(k, np.broadcast_to(u, (len(k), 2))); i = w.min(1).argmax(); return k[i], w[i], w[i].min()
CU = np.zeros((len(gi), 3, 2)); worst = []
for f in range(GLOVE):
    U = gU[gi[f]]; k, w, e = find(U.mean(0)); worst.append(e); CU[f] = bary(np.array([k] * 3), U) @ NF[k]
worst = np.array(worst); print('faces whose middle lies outside every old face', (worst < -.02).sum(), 'from the edge at most', worst.min().round(3)); CU[..., 1] *= HB / HT
# his gloves: their islands go into the strip, as big as they were
im0 = Image.open(MAP).convert('RGB'); n0 = im0.width; gl = gi[GLOVE:]; key = np.unique(gU[gl].reshape(-1, 2).round(5), axis=0, return_inverse=True)[1].reshape(-1, 3); par = np.arange(key.max() + 1)
def top(i):
    while par[i] != i: par[i] = par[par[i]]; i = par[i]
    return i
for a, b, c in key: par[top(a)] = top(b); par[top(b)] = top(c)
isl = np.array([top(k[0]) for k in key]); strip = Image.new('RGB', (W, HT - HB), (150, 30, 28)); x = y = 6; row = 0; box = []
for i in np.unique(isl): U = gU[gl[isl == i]] * n0; box.append((i, np.floor(U.min((0, 1))).astype(int) - 4, np.ceil(U.max((0, 1))).astype(int) + 4))
box.sort(key=lambda b: -(b[2] - b[1])[1]); moves = []
for i, a, b in box:
    w, h = b - a
    if x + w > W - 110: x = 6; y += row + 4; row = 0
    assert y + h <= HT - HB, 'the strip is full'
    strip.paste(im0.crop((*a, *b)), (x, y)); moves.append((a, b, (x, y))); f = np.where(isl == i)[0] + GLOVE; CU[f] = (gU[gi[f]] * n0 - a + [x, y + HB]) / [W, HT]; x += w + 4; row = max(row, h)
print(len(box), 'islands of the gloves, used down to', y + row, 'of', HT - HB)
# spots of plain colour, taken from the old sheet
old = np.asarray(im0); spots = 0; h1 = json.load(open(H1)); h2 = json.load(open(H2))
def spot(u):
    global spots
    p = (np.array([float(u[0]) * n0, float(u[1]) * n0])).astype(int); c = old[max(0, p[1] - 1):p[1] + 2, max(0, p[0] - 1):p[0] + 2].reshape(-1, 3).mean(0); X, Y = W - 100 + (spots % 3) * 32, 4 + (spots // 3) * 32; spots += 1; strip.paste(tuple(int(v) for v in c), (X, Y, X + 30, Y + 30)); return (X + 15) / W, (Y + 15 + HB) / HT
for k, u in h1[-1]['paint'].items(): a = spot(u); h1[-1]['paint'][k] = [f'{a[0]:.4f}', f'{a[1]:.4f}']
h2['skin'] = [round(v, 4) for v in spot(h2['skin'])]; json.dump(h1, open(OUT + '/hat1.json', 'w'), separators=(',', ':')); json.dump(h2, open(OUT + '/hat2.json', 'w'), separators=(',', ':'))
# where every dot of the new sheet lies: on which old face
face = np.full((HB, W), -1); old_at = np.zeros((HB, W, 2), 'f4'); where = np.zeros((HB, W, 3), 'f4')
for k in range(len(oi)):
    a = NF[k] * [W, HB]; x0, y0 = np.maximum(np.floor(a.min(0)).astype(int) - 1, 0); x1, y1 = np.minimum(np.ceil(a.max(0)).astype(int) + 1, [W - 1, HB - 1]); D = (a[1, 0] - a[0, 0]) * (a[2, 1] - a[0, 1]) - (a[2, 0] - a[0, 0]) * (a[1, 1] - a[0, 1])
    if abs(D) < 1e-9 or x1 < x0 or y1 < y0: continue
    X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); w1 = ((X + .5 - a[0, 0]) * (a[2, 1] - a[0, 1]) - (a[2, 0] - a[0, 0]) * (Y + .5 - a[0, 1])) / D; w2 = ((a[1, 0] - a[0, 0]) * (Y + .5 - a[0, 1]) - (X + .5 - a[0, 0]) * (a[1, 1] - a[0, 1])) / D; w = np.stack([1 - w1 - w2, w1, w2], -1); q = w.min(-1) > -.001
    face[Y[q], X[q]] = k; old_at[Y[q], X[q]] = w[q] @ OF[k]; where[Y[q], X[q]] = w[q] @ oP[oi[k]]
on = face >= 0; near = distance_transform_edt(~on, return_distances=False, return_indices=True); print('of the sheet in use', on.mean().round(3))
def carry(sheet):   # a sheet in the old layout, brought into the new one
    a = np.asarray(sheet.convert('RGB')).astype('f4'); h, w = a.shape[:2]; p = old_at[near[0], near[1]] * [w, h] - .5; f = np.floor(p).astype(int); t = p - f; c = lambda dx, dy: a[np.clip(f[..., 1] + dy, 0, h - 1), np.clip(f[..., 0] + dx, 0, w - 1)]; tx, ty = t[..., :1], t[..., 1:]
    r = (c(0, 0) * (1 - tx) + c(1, 0) * tx) * (1 - ty) + (c(0, 1) * (1 - tx) + c(1, 1) * tx) * ty; s = Image.new('RGB', (W, HT), (150, 30, 28)); s.paste(Image.fromarray(r.clip(0, 255).astype('u1')), (0, 0))
    for A, B, at in moves: s.paste(sheet.convert('RGB').resize((n0, n0)).crop((*A, *B)), (at[0], at[1] + HB))
    return s
np.savez_compressed(OUT + '/where.npz', on=on, where=where); was = carry(im0); was.save(OUT + '/was_in_new.png'); carry(Image.open(BARE)).save(OUT + '/bare_carried.png'); n.image().save(OUT + '/his.png'); strip.save(OUT + '/strip.png')
# the body with its new places: points along new seams doubled, faces in the same order
ring = {}   # corners of one point that mean the same place get exactly the same number
for f in range(len(gi)):
    for c in range(3):
        l = ring.setdefault(gi[f, c], []); k = next((q for q in l if np.abs(q - CU[f, c]).max() < .0012), None)
        if k is None: l.append(CU[f, c].copy())
        else: CU[f, c] = k
UQ = np.clip(np.round(CU * 65535), 0, 65535).astype('<u2'); C = np.concatenate([gi[..., None], UQ.astype(int)], -1).reshape(-1, 3); uq, first, ix = np.unique(C, axis=0, return_index=True, return_inverse=True); ix = ix.ravel(); J = g.j; new = {}
for k, a in ga.items(): v = g.acc(a)[uq[:, 0]]; new[a] = uq[:, 1:].astype('<u2') if k == 'TEXCOORD_0' else v
new[J['meshes'][0]['primitives'][0]['indices']] = ix.astype('<u2').reshape(-1, 1); buf = b''; done = {}
byv = {a['bufferView']: i for i, a in enumerate(J['accessors'])}; assert len(byv) == len(J['accessors']) and not any('byteOffset' in a and a['byteOffset'] for a in J['accessors'])
for i, v in enumerate(J['bufferViews']):
    a = byv.get(i)
    if a in new:
        x = new[a]; s = v.get('byteStride'); raw = x.tobytes() if not s else np.concatenate([x.view('u1').reshape(len(x), -1), np.zeros((len(x), s - x.shape[1] * x.itemsize), 'u1')], 1).tobytes(); J['accessors'][a]['count'] = len(x)
    else: raw = g.view(i)
    buf += b'\0' * (-len(buf) % 4); v['byteOffset'] = len(buf); v['byteLength'] = len(raw); buf += raw
buf += b'\0' * (-len(buf) % 4); J['buffers'] = [{'byteLength': len(buf)}]; js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
open(OUT + '/santa3.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(buf)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(buf), 0x004E4942) + buf); print('points', len(gU), '->', len(uq), 'faces', len(ix) // 3)

# ---- the paint: his lines and shadows stay, every material is only turned to the colour it has on the street (measured on the old sheet at the same places)
st = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1)
c = np.asarray(n.image()).astype('f4') / 255; ref = np.asarray(was).astype('f4')[:HB] / 255; mx = c.max(2); mn = c.min(2); sat = (mx - mn) / np.maximum(mx, 1e-3); R, Gn, Bl = np.moveaxis(c, 2, 0); hue = np.degrees(np.arctan2(np.sqrt(3) * (Gn - Bl), 2 * R - Gn - Bl))
wasred = (ref[..., 1] < .45 * ref[..., 0]) & (ref[..., 0] > .25); H = where[..., 1]; legs = on & (H > .12) & (H < .45)
red = st(.42, .32, Gn / np.maximum(R, 1e-3)) * st(.10, .2, R); cream = st(.52, .38, sat) * st(.38, .55, mx) * (1 - red); skin = st(.40, .48, sat) * st(.68, .60, sat) * st(.62, .75, mx) * st(24, 19, hue) * (1 - red); cream *= 1 - skin; leather = st(.42, .52, sat) * st(.62, .5, mx) * st(8, 14, hue) * (1 - red) * (1 - cream)
out = c.copy(); T_ = {}
def turn(w, name, k=1., gam=1.):
    global out
    m = (w > .85) & on; m &= mx > np.quantile(mx[m], .4); a = np.median(c[m], 0); q = m & (np.abs(ref - np.median(ref[m], 0)).max(2) < .25); b = np.median(ref[q], 0); T_[name] = (a.round(3), b.round(3)); new = b * (c / a) ** gam; out = out * (1 - (w * k)[..., None]) + new * (w * k)[..., None]
turn(red, 'red'); turn(cream, 'cream', 1., .92); turn(skin, 'skin', .8); turn(leather, 'leather', .8, .9); print({k: [x.tolist() for x in v] for k, v in T_.items()})
# the pale patches on the inside of his thighs are trousers
patch = legs & wasred & (red < .5) & (mx > .2) & (sat < .66); l, k = label(patch); size = np.bincount(l.ravel()); size[0] = 0; patch = size[l] > 500; soft = gaussian_filter(np.maximum.reduce([np.roll(np.roll(patch, i, 0), j, 1) for i in (-5, 0, 5) for j in (-5, 0, 5)]).astype('f4'), 2)[..., None]; out = out * (1 - soft) + gaussian_filter(ref, (3, 3, 0)) * soft; print('patches on the trousers', patch.sum())
s = Image.new('RGB', (W, HT)); s.paste(Image.fromarray((out.clip(0, 1) * 255).round().astype('u1')), (0, 0)); s.paste(strip, (0, HB)); s.save(OUT + '/santa3.png'); s.save(OUT + '/santa3.webp', quality=90, method=6)
# the undershirt: scraps of leather and old seams on his chest and back become cloth, in the cream of the new shirt
b = np.asarray(Image.open(OUT + '/bare_carried.png').convert('RGB')).astype('f4') / 255; bb = b[:HB]; bm = bb.max(2); bs = (bm - bb.min(2)) / np.maximum(bm, 1e-3); blank = np.abs(bb - np.array([122, 111, 92]) / 255).max(2) < .03; shirt = on & (H > .50) & (H < .80) & ~blank
good = shirt & (bs < .30) & (bm > .72); scrap = shirt & ~good; scrap = gaussian_filter(scrap.astype('f4'), 2.5) > .12; good &= ~scrap; iy, ix_ = distance_transform_edt(~good, return_distances=False, return_indices=True); sm_ = gaussian_filter(bb[iy, ix_], (9, 9, 0)); soft = gaussian_filter((scrap & (H > .50) & (H < .80)).astype('f4'), 1.5)[..., None]; bb = bb * (1 - soft) + sm_ * soft
k = T_['cream'][1] / np.median(bb[good], 0); top_ = (st(.49, .51, H) * st(.82, .80, H) * on * ~blank)[..., None]; bb = bb * (1 - top_) + bb * (.5 + .5 * k) * top_; b[:HB] = bb; Image.fromarray((b.clip(0, 1) * 255).round().astype('u1')).save(OUT + '/bare_clean.png'); print('scraps', scrap.sum())
Image.open(OUT + '/bare_clean.png').resize((1536, 1728), Image.LANCZOS).save(OUT + '/bare.webp', quality=88, method=6)
