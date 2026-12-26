"""PAT, Karen's friend (pieces/town/pal.js) out of Colin's own model, models/characters/pat_rig.glb (never changed).
python3 -B pat.py pat_rig.glb plain.glb pat.png : a bone `jaw` that closes the mouth she always has open (lower lip and chin; at rest it is open as he made it), teal specks on her suit and orange paint on the strands over her earmuffs painted over, a second mesh `ink` for outline and shadow.
Then as for Karen (karen.py): HANDS=1 SOFT=1.2 python3 -B ../santa/clips.py plain.glb <retarget-anims/library/clips> clips.glb (list: CLIPS below), node karen.mjs clips.glb pat.glb <node_modules> pat, pat.png as pat.webp (1792), python3 ../santa/lit.py pat.webp, python3 tools/small.py pat.glb, node far_all.mjs"""
import sys, os, io, copy; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../tools/stocky'))
import numpy as np; from PIL import Image, ImageDraw; from scipy.ndimage import distance_transform_edt, binary_dilation, gaussian_filter; from glb import Glb, qinv, qrot
CLIPS = 'idle=Dwarf_Idle_3:loop'
# the rims of her open mouth [upper, lower], how far it goes to each side [inner, outer], where the jaw turns
UP, LOW, WIDE, HINGE = 1.2665, 1.2490, [.017, .040], [0, 1.262, .055]
sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
src, out, tex = sys.argv[1:4]; g = Glb(src); P, J, W, F = g.skin(); j = g.j; A = g.prim['attributes']; U = g.acc(A['TEXCOORD_0']); sk = j['skins'][0]
# ---- paint
v = j['bufferViews'][j['images'][0]['bufferView']]; o = v.get('byteOffset', 0); T = np.asarray(Image.open(io.BytesIO(bytes(g.bin[o:o + v['byteLength']]))).convert('RGB')).astype(float); N = len(T)
who = Image.new('I', (N, N), -1); d = ImageDraw.Draw(who)
for i, f in enumerate(F): d.polygon([tuple(U[k] * N) for k in f], fill=i)
who = np.asarray(who); i0 = distance_transform_edt(who < 0, return_distances=False, return_indices=True); near = who[i0[0], i0[1]]; mid = P[F].mean(1); lum = lambda c: c @ np.array([.3, .59, .11]); med = np.zeros((len(F), 3))
for i, f in enumerate(F): q = np.array([[.34, .33, .33], [.6, .2, .2], [.2, .6, .2], [.2, .2, .6], [.45, .45, .1], [.1, .45, .45], [.45, .1, .45]]) @ U[f] * N; q = q.astype(int) % N; med[i] = np.median(T[q[:, 1], q[:, 0]], 0)
r, gr, b = T[..., 0], T[..., 1], T[..., 2]; teal = (b > r + 12) & (gr > 100) & (b > gr * .78) & (mid[:, 1] < 1.2)[near]
key = {}; same = np.array([key.setdefault(tuple(np.round(q * 5e3).astype(int)), len(key)) for q in P]); up = list(range(len(key)))
def root(i):
    while up[i] != i: up[i] = up[up[i]]; i = up[i]
    return i
for f in F:
    for c in f[1:]: up[root(same[c])] = root(same[f[0]])
piece = np.array([root(i) for i in same]); most = np.bincount(piece[P[:, 1] > 1.3]).argmax(); ax = np.abs(P[:, 0]); lock = np.zeros(len(F), bool)
# the locks that hang in front of the earmuffs: the two small loose ones, and what belongs to the hair, lies outermost and ends over the muff
for c in np.unique(piece):
    q = P[piece == c]
    if np.abs(q[:, 0]).min() > .17 and np.abs(q[:, 0]).max() > .26 and q[:, 1].min() > 1.26: lock |= (piece[F] == c).all(1)
lock |= (piece[F] == most).all(1) & (np.abs(mid[:, 0]) > .185) & (mid[:, 2] > -.125) & (mid[:, 2] < .04) & (mid[:, 1] < 1.44)
ym, zm = np.zeros((N, N)), np.zeros((N, N)); yy, xx = np.mgrid[0:N, 0:N]
for i in np.where(lock)[0]:
    k = near == i; f = F[i]; B_ = np.linalg.lstsq(np.c_[U[f] * N, np.ones(3)], P[f][:, 1:], rcond=None)[0]; e = np.c_[xx[k], yy[k], np.ones(k.sum())] @ B_; ym[k] = e[:, 0]; zm[k] = e[:, 1]
line = np.abs(((zm * (1 - 1.2 * (ym - 1.27)) + .003 * np.sin(ym * 40 + zm * 90)) / .023) % 1 - .5) < .055; hair = np.where(line[..., None], [62, 34, 20.], [116, 66, 42.]); m = (lock[near] * (((r - gr > 62) & (r > 125) & (ym < 1.46)) | (gr > b * 1.02) & (gr > r * .72) & (lum(T) > 85) & (ym > 1.30)) * sm(-ym, -1.405, -1.365))[..., None]; m = np.minimum(1, gaussian_filter(m[..., 0], 1.5) * 1.15)[..., None]; T = T * (1 - m) + hair * m; print('locks', int(lock.sum()), 'painted over', int((m > .5).sum()))
for name, m, base, wide in (('teal', teal, [122, 146, 100.], 10),): m = gaussian_filter(binary_dilation(m, iterations=wide).astype(float), 2)[..., None]; base = np.array(base); T = T * (1 - m) + base * np.clip(lum(T)[..., None] / lum(base), .4, 1.08) * m; print('painted over:', name, int((m > .5).sum()))
Image.fromarray(T.clip(0, 255).round().astype('u1')).save(tex)
# ---- the jaw
WR, WT = g.fk(g.R[None], g.T[None]); hn = g.id['Head']; HT, HQ = WT[0, hn], WR[0, hn]; HI = qinv(HQ); nodes = j['nodes']; nodes.append({'name': 'jaw', 'translation': qrot(HI, np.array(HINGE) - HT).tolist(), 'rotation': HI.tolist()}); nodes[hn].setdefault('children', []).append(len(nodes) - 1)
ib = g.acc(sk['inverseBindMatrices']).reshape(-1, 16); M = np.eye(4); M[:3, 3] = -np.array(HINGE); sk['joints'].append(len(nodes) - 1); g.put(sk['inverseBindMatrices'], np.concatenate([ib, M.T.reshape(1, 16)]).astype(float)); JAW, HEAD = len(sk['joints']) - 1, sk['joints'].index(hn)
Ji, Wi = g.acc(A['JOINTS_0']).astype(int), g.acc(A['WEIGHTS_0']).astype(float); Wi /= Wi.sum(1, keepdims=True); x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
w = sm(-y, -UP, -LOW) * (1 - .90 * sm(x, *WIDE) * (1 - sm(-y, -LOW + .004, -LOW + .030))) * sm(y, 1.165, 1.200) * sm(z, .11, .16) * (1 - sm(x, .070, .115)) * (Wi * (Ji == HEAD)).sum(1)
for i in np.where(w > .004)[0]: k = {int(a): c for a, c in zip(Ji[i], Wi[i]) if c > 0}; k[HEAD] = k[HEAD] - w[i]; k[JAW] = w[i]; l = [(a, c) for a, c in sorted(k.items(), key=lambda t: -t[1]) if c > 1e-4][:4]; l += [(0, 0.)] * (4 - len(l)); s = sum(c for _, c in l); Ji[i] = [a for a, _ in l]; Wi[i] = [c / s for _, c in l]
g.put(A['JOINTS_0'], Ji); g.put(A['WEIGHTS_0'], Wi); print('corners the jaw moves', int((w > .004).sum()))
# ---- the ink, no picture in the file
body = next(x for x in nodes if x.get('mesh') is not None); j['meshes'][body['mesh']]['name'] = body['name'] = 'body'; p = copy.deepcopy(g.prim); acc_ = lambda i: (j['accessors'].append(copy.deepcopy(j['accessors'][i])), len(j['accessors']) - 1)[1]; p['attributes'] = {k: acc_(a) for k, a in p['attributes'].items() if 'TEX' not in k}; p['indices'] = acc_(p['indices']); j['meshes'].append({'name': 'ink', 'primitives': [p]}); nodes.append({'name': 'ink', 'mesh': len(j['meshes']) - 1, 'skin': body['skin']})
par = next(x for x in nodes if nodes.index(body) in x.get('children', [])) if any(nodes.index(body) in x.get('children', []) for x in nodes) else None; (par['children'] if par else j['scenes'][0]['nodes']).append(len(nodes) - 1)
j['materials'] = [{'name': 'pat'}]; [j.pop(k, None) for k in ('images', 'textures', 'samplers')]; [q.update(material=0) for m in j['meshes'] for q in m['primitives']]; g.save(out); print('triangles', len(F))
