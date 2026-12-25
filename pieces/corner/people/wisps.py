"""python3 -B wisps.py in.glb out.glb x,y,z ... : takes loose scraps out of a model (a wisp of hair that is one sheet thick shows as a black fleck from behind). Without places it lists the small pieces: middle, size, triangles. CUT=3881-3884,6556 also takes these triangles (scraps that hang on the rest)."""
import sys, os; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../tools/stocky'))
from glb import *
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
g = Glb(sys.argv[1]); P, J, W, F = g.skin(); _, w = np.unique(P.round(5), axis=0, return_inverse=True); w = w.ravel(); f = w[F]; n = w.max() + 1
c = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (n, n)), directed=False)[1][f[:, 0]]; drop = np.zeros(len(F), bool); at = [np.array(list(map(float, a.split(',')))) for a in sys.argv[3:]]
for k in np.unique(c):
    q = P[F[c == k]].reshape(-1, 3); m = (q.min(0) + q.max(0)) / 2; hit = any(np.abs(m - a).max() < .006 for a in at)
    if not at and (c == k).sum() < 260: print(m.round(3).tolist(), (q.max(0) - q.min(0)).round(3).tolist(), (c == k).sum())
    if hit: drop |= c == k
for a in filter(None, os.environ.get('CUT', '').split(',')): b = a.split('-'); drop[int(b[0]):int(b[-1]) + 1] = True
if at or drop.any():
    p = g.j['meshes'][0]['primitives'][0]; a = g.j['accessors'][p['indices']]; v = g.j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); t = {5123: '<u2', 5125: '<u4'}[a['componentType']]; keep = F[~drop].ravel().astype(t); g.bin[o:o + keep.nbytes] = keep.tobytes(); a['count'] = len(keep); a.pop('min', 0); a.pop('max', 0); g.save(sys.argv[2]); print(drop.sum(), 'triangles gone')
