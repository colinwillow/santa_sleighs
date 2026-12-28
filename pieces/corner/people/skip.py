"""SKIP MERRIWEATHER, the rival (docs/STORY.md), out of Colin's own model, models/characters/skip_rig.glb (never changed).
python3 -B skip.py skip_rig.glb plain.glb skip.png [test folder]: bones `jaw` (lower teeth, tongue, lip, chin, beard; at rest open a finger wide as Colin made it), `brow_l`, `brow_r`; a second mesh `ink` for outline and shadow.
The three bones lie straight in the world's axes in his rest pose: jaw.rotation.x > 0 opens, about -.165 (-9.5 degrees) closes the teeth; brow.position.y up and down (.016 m is a lot), brow.rotation.z tilts it.
Then as for Pat (pat.py): clips.py, node karen.mjs clips.glb skip.glb <node_modules> skip, skip.png as skip.webp, lit.py, small.py, far_all.mjs"""
import sys, os, io, copy, math; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../tools/stocky'))
import numpy as np; from PIL import Image; from glb import Glb, qinv, qrot
CLIPS = 'idle=Dwarf_Idle_3:loop'
# where the jaw turns (in front of the lower half of his ears); the brows: inner and outer end [x, y], half as thick, how far the skin goes along; a brow's bone sits in its middle
HINGE, BROW, THICK, SOFT = [0, 1.700, .035], [[.018, 1.778], [.112, 1.826]], .019, .020
sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
src, out, tex = sys.argv[1:4]; g = Glb(src); P, J, W, F = g.skin(); j = g.j; A = g.prim['attributes']; sk = j['skins'][0]; nodes = j['nodes']
v = j['bufferViews'][j['images'][0]['bufferView']]; o = v.get('byteOffset', 0); Image.open(io.BytesIO(bytes(g.bin[o:o + v['byteLength']]))).convert('RGB').save(tex)
key = {}; same = np.array([key.setdefault(tuple(np.round(q * 5e3).astype(int)), len(key)) for q in P]); up = list(range(len(key)))
def root(i):
    while up[i] != i: up[i] = up[up[i]]; i = up[i]
    return i
for f in F:
    for c in f[1:]: up[root(same[c])] = root(same[f[0]])
piece = np.array([root(i) for i in same]); X, Y, Z = P.T; ax = np.abs(X)
def loose(lo, hi, wide): return next(c for c in np.unique(piece) if np.abs(P[piece == c][:, 1].min() - lo) < .012 and np.abs(P[piece == c][:, 1].max() - hi) < .012 and ax[piece == c].max() < wide)
top, low, tongue = [piece == loose(*q) for q in ((1.651, 1.721, .12), (1.590, 1.673, .12), (1.582, 1.628, .07))]
# the line between his teeth, over x: halfway between the lower edge of the upper row and the upper edge of the lower one
n = 9; e = np.linspace(0, .100, n + 1); c = (e[1:] + e[:-1]) / 2; mid = []
for a, b in zip(e[:-1], e[1:]): k = (ax >= a - .004) & (ax < b + .004); mid.append((Y[top & k].min() + Y[low & k].max()) / 2)
fit = np.polyfit(c ** 2, mid, 1); line = lambda x: np.polyval(fit, np.minimum(x, .112) ** 2); print('line between the teeth: middle %.4f, at the corner %.4f' % (line(0), line(.1)))
Ji, Wi = g.acc(A['JOINTS_0']).astype(int), g.acc(A['WEIGHTS_0']).astype(float); Wi /= Wi.sum(1, keepdims=True); hn = g.id['Head']; HEAD = sk['joints'].index(hn); onhead = (Wi * (Ji == HEAD)).sum(1)
# lower lip, chin and beard all of it; above the line nothing; at the corners of the grin it fades, so the cheek stretches; under the beard it runs out towards the neck and the ears
d = line(ax) - Y; wj = sm(d, -.004, .010 + .05 * sm(ax, .085, .125)) * (1 - .55 * sm(ax, .080, .118) * (1 - sm(d, .02, .10))) * sm(Z, -.02, .055) * (1 - sm(ax, .118, .165)); wj *= onhead; wj[top] = 0; wj[low | tongue] = 1
(x0, y0), (x1, y1) = BROW; L = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L; t = np.clip((ax - x0) * ux + (Y - y0) * uy, 0, L); off = np.hypot(ax - x0 - t * ux, Y - y0 - t * uy); wb = (1 - sm(off, THICK, THICK + SOFT)) * sm(Z, .03, .07) * onhead
WR, WT = g.fk(g.R[None], g.T[None]); HT, HQ = WT[0, hn], WR[0, hn]; HI = qinv(HQ); ib = g.acc(sk['inverseBindMatrices']).reshape(-1, 16); more = []; k = off < THICK; zb = float(np.percentile(Z[k & (Z > .03)], 80))
for name, at in (('jaw', HINGE), ('brow_l', [(x0 + x1) / 2, (y0 + y1) / 2, zb]), ('brow_r', [-(x0 + x1) / 2, (y0 + y1) / 2, zb])):
    nodes.append({'name': name, 'translation': qrot(HI, np.array(at) - HT).tolist(), 'rotation': HI.tolist()}); nodes[hn].setdefault('children', []).append(len(nodes) - 1); M = np.eye(4); M[:3, 3] = -np.array(at); more.append(M.T.reshape(1, 16)); sk['joints'].append(len(nodes) - 1)
g.put(sk['inverseBindMatrices'], np.concatenate([ib, *more]).astype(float)); JAW = len(sk['joints']) - 3
for i in np.where((wj > .004) | (wb > .004))[0]:
    k = {int(a): c for a, c in zip(Ji[i], Wi[i]) if c > 0}
    for b, w in ((JAW, wj[i]), (JAW + (1 if X[i] > 0 else 2), wb[i])):
        if w > .004: k = {a: c * (1 - w) for a, c in k.items()}; k[b] = k.get(b, 0) + float(w)
    l = [(a, c) for a, c in sorted(k.items(), key=lambda t: -t[1]) if c > 1e-4][:4]; l += [(0, 0.)] * (4 - len(l)); s = sum(c for _, c in l); Ji[i] = [a for a, _ in l]; Wi[i] = [c / s for _, c in l]
g.put(A['JOINTS_0'], Ji); g.put(A['WEIGHTS_0'], Wi); print('corners: jaw', int((wj > .004).sum()), 'brows', int((wb > .004).sum()), 'brow z %.3f' % zb)
if len(sys.argv) > 4:
    # pictures to look at: the same file with the bones turned
    sh = lambda a, ax_=(1, 0, 0): [*(math.sin(math.radians(a) / 2) * q for q in ax_), math.cos(math.radians(a) / 2)]
    from glb import qmul
    keep = copy.deepcopy(nodes)
    for name, jaw_, bl, br in (('rest', 0, (0, 0), (0, 0)), ('shut', -9.5, (0, 0), (0, 0)), ('talk', 5, (.006, 0), (.006, 0)), ('wide', 13, (.016, 0), (.016, 0)), ('angry', -9.5, (-.008, 12), (-.008, -12)), ('sly', 2, (.018, -6), (-.006, -8))):
        for nd, r, lift in ((JAW, sh(jaw_), 0), (JAW + 1, sh(bl[1], (0, 0, 1)), bl[0]), (JAW + 2, sh(br[1], (0, 0, 1)), br[0])):
            q = nodes[sk['joints'][nd]]; q['rotation'] = [float(a) for a in qmul(HI, np.array(r))]; q['translation'] = (np.array(keep[sk['joints'][nd]]['translation']) + qrot(HI, np.array([0, lift, 0.]))).tolist()
        g.save(os.path.join(sys.argv[4], 'f_%s.glb' % name))
    for a, b in zip(nodes, keep): a.clear(); a.update(b)
body = next(x for x in nodes if x.get('mesh') is not None); j['meshes'][body['mesh']]['name'] = body['name'] = 'body'; p = copy.deepcopy(g.prim); acc_ = lambda i: (j['accessors'].append(copy.deepcopy(j['accessors'][i])), len(j['accessors']) - 1)[1]; p['attributes'] = {k: acc_(a) for k, a in p['attributes'].items() if 'TEX' not in k}; p['indices'] = acc_(p['indices']); j['meshes'].append({'name': 'ink', 'primitives': [p]}); nodes.append({'name': 'ink', 'mesh': len(j['meshes']) - 1, 'skin': body['skin']})
par = next((x for x in nodes if nodes.index(body) in x.get('children', [])), None); (par['children'] if par else j['scenes'][0]['nodes']).append(len(nodes) - 1)
j['materials'] = [{'name': 'skip'}]; [j.pop(k, None) for k in ('images', 'textures', 'samplers')]; [q.update(material=0) for m in j['meshes'] for q in m['primitives']]; g.save(out); print('triangles', len(F))
