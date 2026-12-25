"""Santa 3's own steps. python3 -B three.py bones in.glb out.glb : cigar and the two bottles on his belt get a bone each (`cigar` under the head, turning at his lips; `bottle_1`, `bottle_2` under the hips), so each can wobble, shift or be gone.
python3 -B three.py paint in.png out.png : the two pale patches on the inside of his thighs become trousers."""
import sys, os; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../tools/stocky'))
from glb import *
if sys.argv[1] == 'paint':
    from PIL import Image; from scipy.ndimage import binary_dilation, gaussian_filter, label
    im = np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(float); n = im.shape[0]; Y, X = np.mgrid[0:n, 0:n] / n; mx, mn = im.max(2), im.min(2)
    boxes = [(.122, .447, .197, .562, None), (.278, .645, .388, .722, None)]; out = im.copy()
    for x0, y0, x1, y1, _ in boxes:
        b = (X > x0) & (X < x1) & (Y > y0) & (Y < y1); pale = b & (mx > 70) & ((mx - mn) / np.maximum(mx, 1) < .62)
        # only the patch itself, not the fur next to it: the biggest piece
        l, k = label(pale); big = l == (np.bincount(l[l > 0]).argmax()); m = binary_dilation(big, iterations=6) & (mx > 12); lum = gaussian_filter(im @ [.3, .59, .11], 6); t = np.clip((lum - 120) / 90, 0, 1)[..., None]; red = np.array([78., 26, 26]) * (1 - t) + np.array([94., 28, 28]) * t; e = gaussian_filter(m.astype(float), 2)[..., None]; e = np.where(m[..., None], np.maximum(e, .9), e * (mx > 12)[..., None]); out = out * (1 - e) + red * e; print('patch', m.sum(), 'px')
    Image.fromarray(out.clip(0, 255).astype('u1')).save(sys.argv[3]); sys.exit()
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
g = Glb(sys.argv[2]); P, _, _, F = g.skin(); _, k = np.unique(P.round(4), axis=0, return_inverse=True); k = k.ravel(); e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]]]); _, l = cc(coo_matrix((np.ones(len(e)), (k[e[:, 0]], k[e[:, 1]])), (k.max() + 1,) * 2)); L = l[k]; c = {i: (P[L == i].min(0), P[L == i].max(0)) for i in np.unique(L)}
small = [i for i in c if (L == i).sum() < 200]; cig = [i for i in small if c[i][0][1] > 1.3]; bot = sorted((i for i in small if c[i][0][1] < 1.2), key=lambda i: c[i][0][0]); groups = [('cigar', 'Head', cig)] + [(f'bottle_{q + 1}', 'Hips', [i for i in bot if (c[i][0][0] < -.35) == (q == 0)]) for q in (0, 1)]
sk = next(s for s in g.j['skins']); jn = sk['joints']; ib = list(g.acc(sk['inverseBindMatrices']).reshape(-1, 16)); at = g.prim['attributes']; J, W = g.acc(at['JOINTS_0']).astype(int), g.acc(at['WEIGHTS_0']).astype(float); WR, WT = g.fk(g.R[None], g.T[None])
# the skin's own place in the world (a packed file is scaled); here bind = rest
for name, par, parts in groups:
    m = np.isin(L, parts); p = P[m]; at0 = np.array([p[p[:, 2] < p[:, 2].min() + .02].mean(0)[0], p[p[:, 2] < p[:, 2].min() + .02].mean(0)[1], p[:, 2].min()]) if name == 'cigar' else np.array([(p[:, 0].min() + p[:, 0].max()) / 2, p[:, 1].max(), (p[:, 2].min() + p[:, 2].max()) / 2]); h = g.id[par]
    q = qinv(WR[0, h]); t = qrot(q, at0 - WT[0, h]); g.j['nodes'].append({'name': name, 'translation': [float(x) for x in t], 'rotation': [float(x) for x in q]}); i = len(g.j['nodes']) - 1; g.j['nodes'][h].setdefault('children', []).append(i); jn.append(i); M = np.eye(4); M[:3, 3] = -at0; ib.append(M.T.ravel()); J[m] = 0; J[m, 0] = len(jn) - 1; W[m] = [1, 0, 0, 0]
    tip = p[p[:, 2] > p[:, 2].max() - .015].mean(0) - at0; print(name, m.sum(), 'points at', at0.round(3), 'tip' if name == 'cigar' else 'low', (tip if name == 'cigar' else p.min(0) - at0).round(3))
A = g.j['accessors'][sk['inverseBindMatrices']]; g.put(sk['inverseBindMatrices'], np.array(ib, 'f4')); g.put(at['JOINTS_0'], J.astype(np.uint8 if len(jn) < 256 else np.uint16)); g.put(at['WEIGHTS_0'], W); g.save(sys.argv[3])
