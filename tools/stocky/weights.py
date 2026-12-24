"""STOCKY WEIGHTS: python weights.py in.glb out.glb '{"sigma":.75}'  -- the belly as one round mass, hard things stiff. Arms, head, hands, feet are not touched.
  sigma  how far a spine joint reaches, in joint spacings (small = the belly keeps its girth, too small = a visible hinge)
  hard   balls [x, y, z, r] in the bind pose that must not bend (a buckle that is part of the body mesh); separate small pieces are found by themselves"""
import sys, json, re; from body import *; from scipy.sparse import coo_matrix, csr_matrix; from scipy.sparse.csgraph import connected_components
def pieces(P, F):
    u, inv = np.unique(np.round(P, 4), axis=0, return_inverse=True); inv = inv.ravel(); f = inv[F]; e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); n, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(u), len(u))), False); return u, inv, e, lab[inv], n
def reweight(g, o):
    P, J, W, F = g.skin(); N = len(g.names); D = np.zeros((len(P), N)); [np.add.at(D, (np.arange(len(P)), J[:, k]), W[:, k]) for k in range(4)]; u, inv, e, L, n = pieces(P, F)
    T = [g.id[k] for k in ('Hips', 'Spine', 'Spine1', 'Spine2')]; y = np.array([np.linalg.inv(g.ibm[t])[1, 3] for t in T]); sp = np.diff(y).mean(); tw = D[:, T].sum(1)
    h = P[:, 1] + o.get('drop', 0); K = np.exp(-.5 * ((h[:, None] - (y + sp * .5)) / (o['sigma'] * sp)) ** 2) + 1e-9; K /= K.sum(1, keepdims=True); D[:, T] = K * tw[:, None]
    # smooth the torso part over the surface (seam doubles as one point), arms and head keep their share
    A = csr_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(len(u), len(u))); A.data[:] = 1; A = csr_matrix(A.multiply(1 / np.maximum(A.sum(1), 1))); U = np.zeros((len(u), N)); c = np.bincount(inv, minlength=len(u)); np.add.at(U, inv, D); U /= c[:, None]; leg = [g.id['LeftUpLeg'], g.id['RightUpLeg']]; Q = T + leg; m = (U[:, Q].sum(1) > .3)[:, None]
    for _ in range(o.get('smooth', 6)): V = A @ U; k = U[:, Q].sum(1, keepdims=True); v = V[:, Q]; U[:, Q] = np.where(m, U[:, Q] * .5 + .5 * v / np.maximum(v.sum(1, keepdims=True), 1e-9) * k, U[:, Q])
    # a thigh may not pull the belly along above the hip crease
    up = np.clip((u[:, 1] - o.get('crease', [.80, .92])[0]) / (o.get('crease', [.80, .92])[1] - o.get('crease', [.80, .92])[0]), 0, 1); up = up * up * (3 - 2 * up)
    for q in leg: t = U[:, q] * up; U[:, q] -= t; U[:, T[0]] += t
    # hard things: one set of weights for the whole thing, taken where it touches him
    main = np.where(np.bincount(L) > len(L) * .1)[0]; bodyv = np.where(np.isin(L[np.unique(inv, return_index=True)[1]], main))[0]; tr = cKDTree(u[bodyv]); ul = np.zeros(len(u), int); ul[inv] = L
    def stiff(w):
        w = w.copy(); w[[i for i, nm in enumerate(g.names) if re.search('Head|Neck|Arm|Shoulder|Hand', nm)]] = 0; i = np.argsort(-w)[:2]; r = np.zeros(N); r[i] = w[i]; return r / r.sum()
    for k in range(n):
        if k in main: continue
        q = np.where(ul == k)[0]; d, i = tr.query(u[q]); near = bodyv[i[np.argsort(d)[:max(4, len(q) // 5)]]]; U[q] = stiff(U[near].mean(0))
    for x, yy, z, r in o.get('hard', []):
        d = np.linalg.norm(u - [x, yy, z], axis=1); w = stiff(U[d < r].mean(0)); k = np.clip((r * 1.7 - d) / (r * .7), 0, 1)[:, None]; k = k * k * (3 - 2 * k); U = U * (1 - k) + w * k
    D = U[inv]; i = np.argsort(-D, 1)[:, :4]; w = np.take_along_axis(D, i, 1); w /= w.sum(1, keepdims=True); g.newJ, g.newW = i, w; return i, w
def store(g, i, w):
    back = {int(n): k for k, n in enumerate(g.jn)}; a = g.prim['attributes']; g.put(a['JOINTS_0'], np.vectorize(lambda x: back.get(int(x), 0))(i)); g.put(a['WEIGHTS_0'], w.astype(float))
if __name__ == '__main__': g = Glb(sys.argv[1]); store(g, *reweight(g, json.loads(sys.argv[3]))); g.save(sys.argv[2])
