"""THE BARKEEP OF THE NORTH POLE (assets/club/barkeep.js) out of Colin's own model, models/characters/barkeep_rig.glb (never changed).
python3 -B barkeep.py barkeep_rig.glb plain.glb barkeep.png : TALL metres tall, the weights a little softer at shoulders, elbows and waist, a bone for each eyebrow (brow_l, brow_r: along their own x, y, z like the model), a second mesh `ink` for outline and shadow. No clips: barkeep.js moves him.
Then node karen.mjs plain.glb barkeep.glb <node_modules> barkeep, barkeep.png as barkeep.webp (2048, his UVs stay, the drawn mouths lie on them), python3 ../santa/lit.py barkeep.webp barkeep_mouths.webp, python3 tools/small.py barkeep.glb, node far_all.mjs"""
import sys, os, io, copy; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../tools/stocky'))
import numpy as np; from PIL import Image; from glb import Glb, qinv, qrot
TALL, SOFT = 2.0, 3
src, out, tex = sys.argv[1:4]; g = Glb(src); P, J, W, F = g.skin(); j = g.j; A = g.prim['attributes']; sk = j['skins'][0]; nodes = j['nodes']; U = g.acc(A['TEXCOORD_0'])
v = j['bufferViews'][j['images'][0]['bufferView']]; o = v.get('byteOffset', 0); im = Image.open(io.BytesIO(bytes(g.bin[o:o + v['byteLength']]))).convert('RGB'); im.save(tex); T = np.asarray(im).astype(float); N = len(T)
# ---- places that are the same place
key = {}; same = np.array([key.setdefault(tuple(np.round(q * 5e3).astype(int)), len(key)) for q in P]); n = len(key); E = np.concatenate([same[F][:, [0, 1]], same[F][:, [1, 2]], same[F][:, [2, 0]]]); E = np.unique(np.sort(E, 1), axis=0); E = E[E[:, 0] != E[:, 1]]; PP = np.zeros((n, 3)); PP[same] = P
# ---- softer weights: every place takes some of its neighbours', not in the head, the hands and the feet
K = len(sk['joints']); at = {a: i for i, a in enumerate(sk['joints'])}; full = np.zeros((len(P), K)); np.add.at(full, (np.arange(len(P))[:, None], np.vectorize(at.get)(J)), W); D = np.zeros((n, K)); D[same] = full; name = [nodes[a]['name'] for a in sk['joints']]
stiff = D[:, [i for i, s in enumerate(name) if any(k in s for k in ('Hand', 'Head', 'Foot', 'Toe'))]].sum(1); deg = np.bincount(E.ravel(), minlength=n)
for _ in range(SOFT):
    M = np.zeros_like(D); np.add.at(M, E[:, 0], D[E[:, 1]]); np.add.at(M, E[:, 1], D[E[:, 0]]); M /= np.maximum(deg, 1)[:, None]; k = (.5 * np.clip(1 - stiff * 2, 0, 1))[:, None]; D = D * (1 - k) + M * k
# ---- the eyebrows: the dark triangles over his eyes, the biggest connected heap on each side
b = np.array([[1, 1, 1], [2, 1, 1], [1, 2, 1], [1, 1, 2], [3, 1, 1], [1, 3, 1], [1, 1, 3]], float); b /= b.sum(1, keepdims=True); q = (np.einsum('kj,fjc->fkc', b, U[F]) * N).astype(int).clip(0, N - 1); lum = np.median(T[q[..., 1], q[..., 0]] @ [.3, .59, .11], 1); mid = P[F].mean(1)
hair = (lum < 78) & (mid[:, 1] > .862) & (mid[:, 1] < .915) & (mid[:, 2] > .015); brow = {}
for s, side in ((1, 'l'), (-1, 'r')):
    f = same[F[hair & (mid[:, 0] * s > 0)]]; up = {a: a for a in np.unique(f)}
    def root(a):
        while up[a] != a: a = up[a]
        return a
    for t in f:
        for c in t[1:]: up[root(c)] = root(t[0])
    r = {a: root(a) for a in up}; big = max(set(r.values()), key=list(r.values()).count); brow[side] = np.array([a for a in r if r[a] == big]); q = PP[brow[side]]; print('brow', side, len(q), q.min(0).round(3), q.max(0).round(3))
WR, WT = g.fk(g.R[None], g.T[None]); hn = g.id['Head']; Hq = WR[0, hn]; S = TALL / P[:, 1].max(); ib = g.acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).astype(float); HM = np.linalg.inv(ib[sk['joints'].index(hn)].T); new = []
for side, ids in brow.items():
    c = PP[ids].mean(0); M = np.eye(4); M[:3, 3] = c; L = np.linalg.inv(HM) @ M; sc = np.linalg.norm(L[:3, 0]); R = L[:3, :3] / sc; w = np.sqrt(max(0, 1 + np.trace(R))) / 2; rot = [(R[2, 1] - R[1, 2]) / (4 * w), (R[0, 2] - R[2, 0]) / (4 * w), (R[1, 0] - R[0, 1]) / (4 * w), w]
    nodes.append({'name': 'brow_' + side, 'translation': L[:3, 3].tolist(), 'rotation': [float(x) for x in rot], 'scale': [float(sc)] * 3}); nodes[hn].setdefault('children', []).append(len(nodes) - 1); sk['joints'].append(len(nodes) - 1); new.append(np.linalg.inv(M).T)
    col = np.zeros(n); col[ids] = 1; m = np.zeros(n); np.add.at(m, E[:, 0], col[E[:, 1]]); np.add.at(m, E[:, 1], col[E[:, 0]]); ring = (m > 0) & (col == 0) & (PP[:, 1] > .85); col[ring] = .30; D = np.c_[D * (1 - col)[:, None], col]
ib = np.concatenate([ib, np.array(new)])
Dv = D[same]; top = np.argsort(-Dv, 1)[:, :4]; wt = np.take_along_axis(Dv, top, 1); wt[wt < .01] = 0; wt /= wt.sum(1, keepdims=True); top[wt == 0] = 0; g.put(A['JOINTS_0'], top.astype(int)); g.put(A['WEIGHTS_0'], wt.astype(float))
# ---- his size: places and distances between the bones, not the turns
g.put(A['POSITION'], (P * S).astype(float)); ib[:, 3, :3] *= S; g.put(sk['inverseBindMatrices'], ib.reshape(-1, 16).astype(float))
for x in nodes:
    if 'translation' in x: x['translation'] = [t * S for t in x['translation']]
body = next(x for x in nodes if x.get('mesh') is not None); i0 = nodes.index(body); j['meshes'][body['mesh']]['name'] = body['name'] = 'body'; p = copy.deepcopy(g.prim); acc_ = lambda i: (j['accessors'].append(copy.deepcopy(j['accessors'][i])), len(j['accessors']) - 1)[1]
p['attributes'] = {k: acc_(a) for k, a in p['attributes'].items() if 'TEX' not in k}; p['indices'] = acc_(p['indices']); j['meshes'].append({'name': 'ink', 'primitives': [p]}); nodes.append({'name': 'ink', 'mesh': len(j['meshes']) - 1, 'skin': body['skin']})
par = next((x for x in nodes if i0 in x.get('children', [])), None); (par['children'] if par else j['scenes'][0]['nodes']).append(len(nodes) - 1)
j['materials'] = [{'name': 'barkeep'}]; [j.pop(k, None) for k in ('images', 'textures', 'samplers', 'extensionsUsed', 'extensionsRequired')]; [q.update(material=0) for m in j['meshes'] for q in m['primitives']]; g.save(out); print('triangles', len(F), 'scale', round(S, 3))
