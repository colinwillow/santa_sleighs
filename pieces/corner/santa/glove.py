"""Santa 3 gets the gloves Colin modelled (models/raw/santa_glove.glb, only read): the old hands and straps go, his glove goes on, turned round for the left hand. Bones, names and clips stay; only the finger joints move into the knuckles of the glove.
python3 -B glove.py <santa3.glb with the old hands> <its paint, png or webp> <folder>  ->  folder/santa3.glb, santa3.png. After that: lit.py for the paint, tools/small.py for the .glz, and the lists of faces (hat, long johns): glove.py writes them over itself (LISTS).
How it fits in every clip: weights first (each finger only its own three bones, soft over one ring at a joint), then the glove is bent back with those same weights from the way he modelled it to the way the bones lie at rest. So with the hand as relaxed as his model it is his model again."""
import sys, os; sys.dont_write_bytecode = True; H_ = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(H_, '../../..'); sys.path.insert(0, os.path.join(ROOT, 'tools/stocky'))
from glb import *
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); x2 = lambda a, b: a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]; nrm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
# ---- numbers, all in the glove's own measure: 1 = its whole length, y up to the cuff, x to the thumb, z out of the back of the hand
S = .37                      # its size on him
ROLL, YAW = 20., 6.           # degrees: knuckles level, and the hand a little to the thumb. The middle knuckle must lie straight ahead of the wrist joint: rig.js, grip.js, hold.js and others read from those two where his hand points
MID, TO = (-.04, .80, 0.), (-.704, .364, -.106)      # the middle of the strap, and where that lies on his right arm
JOINT = {'Index': ((.112, .425, .105), (.110, .245, .134), (.106, .140, .108), (.108, .045, .078)), 'Middle': ((-.030, .430, .085), (-.030, .235, .100), (-.029, .118, .060), (-.025, .005, .043)),
         'Ring': ((-.146, .425, .045), (-.148, .238, .022), (-.146, .130, -.014), (-.140, .030, -.040)), 'Pinky': ((-.250, .415, -.010), (-.253, .270, -.052), (-.249, .185, -.090), (-.244, .110, -.112)), 'Thumb': ((.115, .66, .005), (.236, .530, .015), (.264, .418, .025), (.292, .312, .038))}
FAN = {'Index': 3., 'Middle': 1., 'Ring': -1., 'Pinky': -3.}     # degrees to the thumb, seen from the middle of the glove, with straight fingers; closed they lean the other way, so the tips come together
# his finger bones stood crooked in the hand (15 to 25 degrees, each its own way), so a fist closed askew. Every finger gets a node of its own before the first bone (RightHandIndex0 ...) that turns it straight about its knuckle: names, clips and places stay as they are. Who sets a finger to a bend without a clip must begin from the bone's rest (userData.rest), not from nothing: hold.js, index.js, slope/walk.js do
LINE = {'Index': .112, 'Middle': -.030, 'Ring': -.146, 'Pinky': -.250}
SOFT = .042                  # half the width over which a joint bends
RINGS = {'Index': ((1, -.034), (1, .034), (2, .0)), 'Middle': ((1, -.034), (1, .034), (2, .0)), 'Ring': ((1, -.034), (1, .034), (2, .0)), 'Pinky': ((1, -.030), (1, .030), (2, .0)), 'Thumb': ((2, -.028), (2, .028))}
CUT = .672                   # his old hand and strap begin here (his arm is cut straight across)
TUCK = .92                   # his arm inside the cuff: this much of its opening
def weld(P, F):
    Q, k = np.unique(P.round(5), axis=0, return_inverse=True); F = k.ravel()[F]; return Q, F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
def slice_(P, F, sel, o, n, eps=.019):
    """cuts the faces chosen by sel(centre) along a plane: a new ring of points; corners that lie almost on it are used as they are"""
    P = list(P); d = lambda i: float((P[i] - o) @ n); new = {}; out = []
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in new: da, db = d(a), d(b); t = da / (da - db); P.append(P[a] + (P[b] - P[a]) * t); new[k] = len(P) - 1
        return new[k]
    pick = {i for i, f in enumerate(F) if sel(sum(P[j] for j in f) / 3)}; side = lambda f: [0 if abs(d(j)) < eps else (1 if d(j) > 0 else -1) for j in f]
    for i in pick:
        s = side(F[i])
        for a in range(3):
            if s[a] * s[(a + 1) % 3] < 0: mid(F[i][a], F[i][(a + 1) % 3])
    # an edge that is cut is cut for both its faces, so nothing ever opens there
    for f in F:
        f = [int(x) for x in f]; m = [new.get((min(f[a], f[(a + 1) % 3]), max(f[a], f[(a + 1) % 3]))) for a in range(3)]; k = sum(x is not None for x in m)
        if k == 0: out.append(tuple(f)); continue
        r = next(a for a in range(3) if (m[a] is not None if k == 1 else m[a] is None)); 
        if k == 1: A, B, C = f[r], f[(r + 1) % 3], f[(r + 2) % 3]; out += [(A, m[r], C), (m[r], B, C)]
        else:
            # the corner between the two cut edges is C, the uncut edge is A B
            A, B, C = f[r], f[(r + 1) % 3], f[(r + 2) % 3]; mb, ma = m[(r + 1) % 3], m[(r + 2) % 3]; out.append((ma, mb, C)); out += [(A, B, mb), (A, mb, ma)] if np.linalg.norm(P[A] - P[mb]) < np.linalg.norm(P[B] - P[ma]) else [(A, B, ma), (B, mb, ma)]
    return np.array(P), np.array(out)
J3 = {f: [np.array(q, float) for q in v] for f, v in JOINT.items()}
bis = lambda f, i: nrm(nrm(J3[f][i] - J3[f][i - 1]) + nrm(J3[f][i + 1] - J3[f][i]))      # across a joint
def thumbness(p):
    """0 palm .. 1 thumb: beside the web sharp, soft over the ball of the thumb"""
    x, y = p[..., 0], p[..., 1]; line = .193 - np.maximum(y - .45, 0) * .22; hw = .006 + .075 * sm(.42, .58, y); return sm(-1, 1, (x - line) / hw) * sm(.74, .60, y) * (y > .29)
def between(p):
    """signed distances to the three planes between neighbouring fingers, + = to the thumb: first|middle, middle|ring, ring|little. The fingers lie in an arc, so the planes are not upright on x"""
    p = np.asarray(p, float); at = []
    for f in LINE: j = np.array(J3[f])[::-1]; at.append(np.stack([np.interp(p[..., 1], j[:, 1], j[:, k]) for k in (0, 2)], -1))
    q = p[..., [0, 2]]; return [((q - (a + b) / 2) * nrm(a - b)).sum(-1) for a, b in zip(at, at[1:])]
which = lambda p: sum((e < 0).astype(int) for e in between(p))
def fingers(P, F):
    """0 to 3 for what hangs free below the webs, first finger to little finger, by how it holds together; -1 = the rest. His fingers are four closed tubes below y = .33; the highest line at which exactly four big parts hang free is taken"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    for top in np.arange(.352, .25, -.004):
        m = (P[:, 1] < top) & (thumbness(P) < .5); f = F[m[F].all(1)]; l = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (len(P),) * 2))[1]; big = [q for q in np.unique(l[m]) if (m & (l == q)).sum() > 15]
        if len(big) == 4: break
    else: sys.exit('the four fingers do not come apart')
    out = np.full(len(P), -1); big.sort(key=lambda q: -P[l == q].mean(0)[0])
    for i, q in enumerate(big): out[l == q] = i
    print('fingers free below', round(float(top), 3), [int((out == i).sum()) for i in range(4)]); return out
def weights(P, F):
    names = ['ForeArm', 'Hand'] + [f'Hand{f}{i}' for f in JOINT for i in (1, 2, 3)]; W = np.zeros((len(P), len(names))); ix = {n: i for i, n in enumerate(names)}; x, y = P[:, 0], P[:, 1]
    th = thumbness(P); arm = sm(.60, .715, y); hw = .004 + .030 * sm(.355, .44, y); e = [sm(-1, 1, b / hw) for b in between(P)]; own = {'Index': e[0], 'Middle': (1 - e[0]) * e[1], 'Ring': (1 - e[1]) * e[2], 'Pinky': 1 - e[2]}; loose = fingers(P, F); own = {f: np.where(loose >= 0, loose == i, v) for i, (f, v) in enumerate(own.items())}; rest = np.ones(len(P))
    for f in JOINT:
        a = th if f == 'Thumb' else (1 - th) * own[f] * sm(J3[f][0][1] + .055, J3[f][0][1] - .055, y); a2, a3 = (sm(-SOFT, SOFT, (P - J3[f][i]) @ bis(f, i)) for i in (1, 2)); a2 = a2 * sm(.45, .95, th) if f == 'Thumb' else a2; W[:, ix[f'Hand{f}1']] = a * (1 - a2); W[:, ix[f'Hand{f}2']] = a * a2 * (1 - a3); W[:, ix[f'Hand{f}3']] = a * a2 * a3; rest -= a
    W[:, 0] = rest * arm; W[:, 1] = rest * (1 - arm); W[W < .02] = 0; k = np.argsort(-W, 1)[:, 4:]; np.put_along_axis(W, k, 0, 1); W = W / W.sum(1, keepdims=True); s = {n: round(float(v), 1) for n, v in zip(names, W.sum(0))}; print('weights', s)
    if min(s.values()) < 5: sys.exit('a bone that moves nearly nothing: ' + min(s, key=s.get))
    return names, W
def glove():
    g = Glb(os.path.join(ROOT, 'models/raw/santa_glove.glb')); p = g.j['meshes'][0]['primitives'][0]; P0 = g.acc(p['attributes']['POSITION']).astype(float); F0 = g.acc(p['indices']).reshape(-1, 3).astype(int); P, F = weld(P0, F0)
    # the lid on top: nobody sees it, his arm goes in there
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); n = nrm(n); lid = (P[F][:, :, 1].min(1) > .93) & (n[:, 1] > .75); F = F[~lid]; print('lid', lid.sum(), 'left', len(F))
    for f, rows in RINGS.items():
        for i, d in rows:
            b = bis(f, i); o = J3[f][i] + b * d; ax = LINE.get(f)
            sel = (lambda c: thumbness(c) > .5 and c[1] < .60) if f == 'Thumb' else (lambda c, k=list(LINE).index(f): c[1] < .37 and thumbness(c) < .5 and which(c) == k); P, F = slice_(P, F, sel, o, b)
    print('triangles a hand', len(F), 'points', len(P)); return P, F
def rot(axis, deg): a = np.radians(deg) / 2; return np.r_[np.array(axis, float) * np.sin(a), np.cos(a)]
PUT = qmul(rot((0, 1, 0), -YAW), rot((1, 0, 0), ROLL)); AX = np.array([[0, 1, 0], [0, 0, 1], [1, 0, 0]], float)
put = lambda p: qrot(PUT, (np.asarray(p, float) - MID) @ AX.T * S) + TO; turn = lambda v: qrot(PUT, np.asarray(v, float) @ AX.T)
WEB = (.180, .475, .035), .075     # the skin between thumb and first finger: a deep fold in his model, which opened like a mouth in a fist
FOLD = (.165, .445, .045), .085
def ease(V, P, F):
    k = np.clip(1.4 - np.linalg.norm(P - WEB[0], axis=1) / WEB[1], 0, .6)[:, None]; e = np.unique(np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1), axis=0); e = np.r_[e, e[:, ::-1]]
    for _ in range(3): s = np.zeros_like(V); n = np.zeros(len(V)); np.add.at(s, e[:, 0], V[e[:, 1]]); np.add.at(n, e[:, 0], 1); V = V + (s / n[:, None] - V) * k
    return V
def fit(g, P, F, W, names):
    """-> the glove at rest on the right arm, where its joints lie there, and how each finger is turned (the node before its first bone)"""
    B = {n: np.linalg.inv(g.ibm[g.id['Right' + n]]) for n in names}; q = lambda M: nrm(M[:3, :3].T).T; X = put(P); at, M, C = {}, {'ForeArm': (np.eye(3), np.zeros(3)), 'Hand': (np.eye(3), np.zeros(3))}, {}
    ts, R, T = g.sample('calm'); WR, WT = g.fk(R[:1], T[:1]); R0, T0 = g.fk(g.R[None], g.T[None]); mat = lambda a: np.stack([qrot(a, e) for e in np.eye(3)], 1); rel = lambda k, WR: qmul(qinv(WR[0, g.id['RightHand']]), WR[0, g.id['Right' + k]])
    out, fwd, back = turn((1, 0, 0)), turn((0, -1, 0)), turn((0, 0, 1))
    for f, J in J3.items():
        a = put(J[0]); pb = a.copy(); C[f] = np.eye(3)
        if f != 'Thumb':
            b = q(B[f'Hand{f}1']); x, y = b[:, 0], b[:, 1]; fan = np.radians(FAN[f]); fl = fwd * np.cos(fan) + out * np.sin(fan); ax = np.cross(fl, back); ax *= np.sign(ax @ x); up = y @ back; y2 = fl * np.sqrt(1 - up * up) + back * up; fr = lambda x, y: np.stack([x, y, np.cross(x, y)], 1); C[f] = fr(ax, y2) @ fr(x, y).T
        for i in (1, 2, 3):
            n = f'Hand{f}{i}'; here = put(J[i - 1]); d = nrm(put(J[i]) - here); L = np.linalg.norm(put(J[i]) - here); b = C[f] @ q(B[n])
            if f == 'Thumb': h = mat(R0[0, g.id['RightHand']]); Q = h @ mat(qmul(rel(n, WR), qinv(rel(n, R0)))) @ h.T
            else: Q = mat(qbetween(b[:, 1], d))
            at[n] = pb.copy(); M[n] = (Q, here - Q @ pb); pb = pb + Q.T @ (d * L)
        at[f'Hand{f}4'] = pb
    A = sum(W[:, k, None, None] * M[n][0] for k, n in enumerate(names)); t = sum(W[:, k, None] * M[n][1] for k, n in enumerate(names)); V = np.linalg.solve(A, (X - t)[..., None])[..., 0]; return ease(V, P, F), at, C
# ---- paint: three charts (back, palm, strap) in the holes of his own sheet; both hands share them, so nothing is drawn or loaded twice
RED, MID_, DARK, INKC, SCUFF = (np.array(c, float) for c in ((197, 58, 40), (160, 38, 28), (112, 22, 21), (44, 16, 13), (216, 88, 58)))
LEATHER, LDARK, GOLD, GDARK = (np.array(c, float) for c in ((118, 68, 40), (80, 47, 28), (218, 150, 44), (168, 104, 30)))
def source():
    import io; from PIL import Image; g = Glb(os.path.join(ROOT, 'models/raw/santa_glove.glb')); im = g.j['images'][0]; v = g.j['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0); p = g.j['meshes'][0]['primitives'][0]
    return np.asarray(Image.open(io.BytesIO(bytes(g.bin[o:o + v['byteLength']]))).convert('RGB')).astype(float), g.acc(p['attributes']['POSITION']).astype(float), g.acc(p['attributes']['TEXCOORD_0']).astype(float), g.acc(p['indices']).reshape(-1, 3).astype(int)
def sample_source(Q):
    """what his own paint shows at these points of the glove (the nearest of its faces)"""
    from scipy.spatial import cKDTree
    im, P, U, F = source(); h, w = im.shape[:2]; n = 12; b = np.array([(i, j, n - i - j) for i in range(n + 1) for j in range(n + 1 - i)], float) / n; X = np.einsum('kc,fcd->fkd', b, P[F]).reshape(-1, 3); _, k = cKDTree(X).query(Q); T = F[k // len(b)]
    A, e1, e2 = P[T[:, 0]], P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]; v = Q - A; dot = lambda a, b: (a * b).sum(1); d11, d12, d22, dv1, dv2 = dot(e1, e1), dot(e1, e2), dot(e2, e2), dot(v, e1), dot(v, e2); D = np.maximum(d11 * d22 - d12 * d12, 1e-14); u = np.clip((d22 * dv1 - d12 * dv2) / D, 0, 1); s = np.clip((d11 * dv2 - d12 * dv1) / D, 0, 1); z = np.maximum(u + s, 1); u, s = u / z, s / z
    q = U[T[:, 0]] * (1 - u - s)[:, None] + U[T[:, 1]] * u[:, None] + U[T[:, 2]] * s[:, None]; return im[(q[:, 1] % 1 * h).astype(int).clip(0, h - 1), (q[:, 0] % 1 * w).astype(int).clip(0, w - 1)]
def unroll(V, F, uv, rounds=60):
    """the chart laid flat with every face as near to its own shape as it goes (as rigid as possible), beginning from uv"""
    from scipy.sparse import coo_matrix; from scipy.sparse.linalg import splu
    u = np.unique(F); back = np.zeros(len(V), int); back[u] = np.arange(len(u)); f = back[F]; X = V[u]; q = uv[u].copy(); T = X[f]; e1 = nrm(T[:, 1] - T[:, 0]); n = nrm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])); e2 = np.cross(n, e1); L = np.stack([((T - T[:, :1]) * e1[:, None]).sum(2), ((T - T[:, :1]) * e2[:, None]).sum(2)], 2)
    if np.sign(x2(q[f][:, 1] - q[f][:, 0], q[f][:, 2] - q[f][:, 0])).sum() < 0: L[..., 1] *= -1
    ij = [(0, 1, 2), (1, 2, 0), (2, 0, 1)]; w = np.stack([(lambda a, b: np.clip((a * b).sum(1) / np.maximum(np.abs(x2(a, b)), 1e-9), .05, 5))(L[:, i] - L[:, k], L[:, j] - L[:, k]) for i, j, k in ij], 1); r = np.concatenate([f[:, i] for i, _, _ in ij]); c = np.concatenate([f[:, j] for _, j, _ in ij]); s = w.T.ravel(); N = len(u); A = coo_matrix((np.r_[s, s, -s, -s, 1e-6 * np.ones(N)], (np.r_[r, c, r, c, np.arange(N)], np.r_[r, c, c, r, np.arange(N)])), (N, N)).tocsc(); lu = splu(A)
    for _ in range(rounds):
        S_ = sum(w[:, a, None, None] * np.einsum('fa,fb->fab', L[:, i] - L[:, j], q[f[:, i]] - q[f[:, j]]) for a, (i, j, _) in enumerate(ij)); U, _, Vt = np.linalg.svd(S_); D = np.ones((len(f), 2)); D[:, 1] = np.sign(np.linalg.det(U) * np.linalg.det(Vt)); R = np.einsum('fba,fb,fcb->fac', Vt, D, U); b = 1e-6 * q
        for a, (i, j, _) in enumerate(ij): d = w[:, a, None] * np.einsum('fab,fb->fa', R, L[:, i] - L[:, j]); np.add.at(b, f[:, i], d); np.add.at(b, f[:, j], -d)
        q = lu.solve(b)
    # the long side level, so that it packs well
    q -= q.mean(0); a = np.linalg.eigh(q.T @ q)[1][:, ::-1]; q = q @ a * [1, np.sign(np.linalg.det(a))]; out = np.zeros((len(V), 2)); out[u] = q; g = x2(q[f][:, 1] - q[f][:, 0], q[f][:, 2] - q[f][:, 0]); print('chart', len(f), 'faces, turned over', int((g * np.sign(g.sum()) <= 0).sum())); return out
def charts(P, B, F, W):
    """-> per face its chart, and per chart the flat place of every point in his own units (metres of the mesh)"""
    y = P[F][:, :, 1]; strap = y.min(1) > .695; n = nrm(np.cross(B[F[:, 1]] - B[F[:, 0]], B[F[:, 2]] - B[F[:, 0]])); c = np.where(strap, 2, np.where(n[:, 1] > -.02, 0, 1))
    # a face alone among others goes with them
    from collections import defaultdict; E = defaultdict(list)
    for i, f in enumerate(F):
        for a in range(3): E[tuple(sorted((f[a], f[(a + 1) % 3])))].append(i)
    N = defaultdict(list); [(N[a].append(b), N[b].append(a)) for a, b in (v for v in E.values() if len(v) == 2)]
    for _ in range(4):
        for i in range(len(F)):
            q = [c[k] for k in N[i] if c[k] < 2]
            if c[i] < 2 and len(q) > 1 and q.count(1 - c[i]) > q.count(c[i]) and abs(n[i, 1]) < .5: c[i] = 1 - c[i]
    flat = [unroll(B, F[c == k], B[:, [0, 2]] * [1, 1 if k == 0 else -1]) for k in (0, 1)]; a = np.arctan2(P[:, 0] - MID[0], P[:, 2]); cyl = np.stack([(a / (2 * np.pi)) * .50, P[:, 1] * S * 1.15], 1); return c, flat, cyl
def pack(occ, masks):
    """a free place for each shape in the sheet (tries four turns)"""
    from scipy.signal import fftconvolve; from scipy.ndimage import binary_dilation; out = []; occ = occ.copy()
    for m in masks:
        best = None
        for k in (0, 1, 2, 3):
            q = np.rot90(m, k); f = fftconvolve(occ.astype('f4'), q[::-1, ::-1].astype('f4'), 'valid'); at = np.argwhere(f < .5)
            if len(at): best = (k, *at[len(at) // 2]); break
        if not best: return None
        k, y, x = best; q = np.rot90(m, k); occ[y:y + q.shape[0], x:x + q.shape[1]] |= q; out.append(best)
    return out
def raster(uv, F, shape):
    """-> per dot its face (-1 = none) and its place in that face; a dot of rim round every chart"""
    own = np.full(shape, -1); bc = np.zeros(shape + (3,))
    for i, f in enumerate(F):
        a = uv[f]; x0, y0 = np.floor(a.min(0)).astype(int) - 3; x1, y1 = np.ceil(a.max(0)).astype(int) + 3; X, Y = np.meshgrid(np.arange(max(0, x0), min(shape[1], x1)), np.arange(max(0, y0), min(shape[0], y1))); d = (a[1, 1] - a[2, 1]) * (a[0, 0] - a[2, 0]) + (a[2, 0] - a[1, 0]) * (a[0, 1] - a[2, 1])
        if abs(d) < 1e-6 or not X.size: continue
        l0 = ((a[1, 1] - a[2, 1]) * (X + .5 - a[2, 0]) + (a[2, 0] - a[1, 0]) * (Y + .5 - a[2, 1])) / d; l1 = ((a[2, 1] - a[0, 1]) * (X + .5 - a[2, 0]) + (a[0, 0] - a[2, 0]) * (Y + .5 - a[2, 1])) / d; l = np.stack([l0, l1, 1 - l0 - l1], -1); m = (l >= -1e-6).all(-1); own[Y[m], X[m]] = i; bc[Y[m], X[m]] = l[m]
    return own, bc
def draw(P, F, own, bc):
    """his own paint for the glove in the flat tones of the sheet: hard steps, hard lines, no shine"""
    from scipy.ndimage import gaussian_filter, distance_transform_edt, median_filter
    on = own >= 0; f = own[on]; Q = np.einsum('kc,kcd->kd', bc[on], P[F[f]]); c = np.zeros(own.shape + (3,)); c[on] = sample_source(Q); i = distance_transform_edt(~on, return_indices=True)[1]; c = c[i[0], i[1]]; y = np.zeros(own.shape); y[on] = Q[:, 1]; y = y[i[0], i[1]]; web = np.zeros(own.shape); web[on] = np.linalg.norm(Q - WEB[0], axis=1) < .115; web = web[i[0], i[1]] > 0
    r, g, b = c[..., 0], c[..., 1], c[..., 2]; lum = c @ [.3, .59, .11]; brown = (g > .42 * r) & (y > .69); gold = brown & (r > 180) & (g > 105); soft = gaussian_filter(lum, 5); wide = gaussian_filter(lum, 18); tone = median_filter(gaussian_filter(lum, 4), 15); pick = lambda *v: np.select([m[..., None] for m, _ in v[:-1]], [k for _, k in v[:-1]], v[-1])
    red = pick((tone < 44, DARK), (tone < 74, MID_), (tone > 121, SCUFF), RED); line = (gaussian_filter(lum, 1.6) < wide - 13); red = np.where(line[..., None], np.where((lum < 52)[..., None], INKC, DARK), red); red = np.where(web[..., None] & (red.sum(-1, keepdims=True) < MID_.sum()), MID_, red)
    lea = pick((tone < 74, LDARK), LEATHER); lea = np.where((gaussian_filter(lum, 1.6) < wide - 16)[..., None], INKC, lea); gol = pick((soft < 140, GDARK), GOLD); gol = np.where((lum < 110)[..., None], INKC, gol); return np.where(gold[..., None], gol, np.where(brown[..., None], lea, red))
def smooth_normals(V, F, key, rounds=2):
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros((key.max() + 1, 3)); [np.add.at(N, key[F[:, a]], n) for a in range(3)]; N = nrm(N)
    for _ in range(rounds):
        Q = N.copy()
        for a, b in ((0, 1), (1, 2), (2, 0), (1, 0), (2, 1), (0, 2)): u, v = key[F[:, a]], key[F[:, b]]; d = (N[u] * N[v]).sum(1) > .3; np.add.at(Q, u[d], N[v[d]] * .2)
        N = nrm(Q)
    return N[key]
def across(g):
    """cuts both arms straight across at CUT, in the body and in his line: every point carries a share of its neighbours' numbers"""
    sk = g.j['skins'][0]['joints']; arm = [k for k, n in enumerate(sk) if 'Hand' in g.names[n] or 'ForeArm' in g.names[n]]; out = {}
    for m in g.j['meshes']:
        p = m['primitives'][0]; a = p['attributes']; D = {k: g.acc(i).astype(float) for k, i in a.items()}; I = g.acc(p['indices']).reshape(-1, 3).astype(int); X = D['POSITION']; J, w = D['JOINTS_0'].astype(int), D['WEIGHTS_0']; A = np.where(np.isin(J, arm), w, 0).sum(1) / w.sum(1); d = np.abs(X[:, 0]) - CUT; keep = []; src = []; new = {}; add = {k: [] for k in D}; n0 = len(X)
        def mid(i, j):
            k = (min(i, j), max(i, j))
            if k not in new:
                t = d[i] / (d[i] - d[j]); new[k] = n0 + len(new)
                for q in D:
                    if q not in ('JOINTS_0', 'WEIGHTS_0'): add[q].append(D[q][i] + (D[q][j] - D[q][i]) * t)
                s = {}
                for v, f in ((i, 1 - t), (j, t)):
                    for b, x in zip(J[v], w[v] / w[v].sum()): s[b] = s.get(b, 0) + x * f
                s = sorted(s.items(), key=lambda e: -e[1])[:4]; s += [(0, 0.)] * (4 - len(s)); add['JOINTS_0'].append([b for b, _ in s]); add['WEIGHTS_0'].append([x for _, x in s])
            return new[k]
        for n, f in enumerate(I):
            o = [bool(A[i] > .5 and d[i] > 0) for i in f]; k = sum(o)
            if k == 0: keep.append(tuple(f)); src.append(n)
            elif k < 3:
                r = next(i for i in range(3) if o[i] == (k == 1)); a_, b_, c_ = f[r], f[(r + 1) % 3], f[(r + 2) % 3]; x, y = mid(a_, b_), mid(a_, c_)
                for z in ([(x, b_, c_), (x, c_, y)] if k == 1 else [(a_, x, y)]): keep.append(z); src.append(n)
        out[m['name']] = ({k: np.concatenate([v, np.array(add[k], float).reshape(-1, v.shape[1])]) for k, v in D.items()}, np.array(keep), np.array(src), len(I))
    return out
def quat(m):
    from scipy.spatial.transform import Rotation; return [float(x) for x in Rotation.from_matrix(m).as_quat()]
def write(g, path):
    """only what is used, in the small number formats of the old file"""
    A, B = g.j['accessors'], bytearray(); views, accs, seen = [], [], {}
    def keep(i, as_=None):
        if i in seen: return seen[i]
        a = dict(A[i]); r = g.acc(i); ty = np.dtype(CT[a['componentType']])
        if as_: ty = np.dtype(as_[0]); full = np.iinfo(ty).max; r = np.round(np.asarray(r, float) * full).clip(-full, full); a.update(componentType={v: k for k, v in CT.items()}[as_[0]], normalized=True)
        elif a.get('normalized'): r = np.round(r * np.iinfo(ty).max)
        r = r.astype(ty.newbyteorder('<')).reshape(a['count'], -1); w = r.shape[1] * ty.itemsize; st = w + -w % 4 if 'POSITION' in (as_ or ()) or w % 4 and as_ else w; buf = np.zeros((len(r), st), 'u1'); buf[:, :w] = np.frombuffer(r.tobytes(), 'u1').reshape(len(r), w)
        while len(B) % 4: B.append(0)
        v = {'buffer': 0, 'byteOffset': len(B), 'byteLength': buf.size}
        if st != w: v['byteStride'] = st
        B.extend(buf.tobytes()); views.append(v); a.update(bufferView=len(views) - 1, count=len(r)); a.pop('byteOffset', None)
        if 'min' in a: q = r.reshape(len(r), -1); a['min'] = q.min(0).tolist(); a['max'] = q.max(0).tolist()
        accs.append(a); seen[i] = len(accs) - 1; return seen[i]
    form = {'POSITION': ('i2', 'POSITION'), 'NORMAL': ('i1', 'n'), 'TEXCOORD_0': ('u2', 'u'), 'WEIGHTS_0': ('u1', 'w')}
    for m in g.j['meshes']:
        for p in m['primitives']: p['attributes'] = {k: keep(i, form.get(k)) for k, i in p['attributes'].items()}; p['indices'] = keep(p['indices'])
    for s in g.j['skins']: s['inverseBindMatrices'] = keep(s['inverseBindMatrices'])
    for a in g.j['animations']:
        for s in a['samplers']: s['input'] = keep(s['input']); s['output'] = keep(s['output'])
    g.j['accessors'], g.j['bufferViews'], g.bin = accs, views, B; g.save(path)
def main(src, sheet, out):
    from PIL import Image, ImageDraw; from scipy.ndimage import binary_dilation, distance_transform_edt
    g = Glb(src); P, F = glove(); names, W = weights(P, F); g.skin(); B, at, C = fit(g, P, F, W, names); im = np.asarray(Image.open(sheet).convert('RGB')).astype(float).copy(); H, Wd = im.shape[:2]
    # ---- his body without the old hands
    todo = across(g); prim = {m['name']: m['primitives'][0] for m in g.j['meshes']}; D, I = todo['body'][:2]; U = D['TEXCOORD_0']
    occ = Image.new('L', (Wd, H)); d = ImageDraw.Draw(occ); [d.polygon([tuple(q * (Wd, H)) for q in U[t]], fill=255, outline=255) for t in I]; occ = binary_dilation(np.asarray(occ) > 0, iterations=4)
    c, flat, cyl = charts(P, B, F, W); size = 1000.; Fc = [F[c == k] for k in range(3)]
    # the strap's seam lies at the back of the arm
    while True:
        V = []; mk = []
        for k in range(3):
            v = (flat[k] if k < 2 else cyl) * size; f = Fc[k]
            if k == 2:
                # faces across the seam: their far corner goes round; those corners are points of their own
                v = v.copy(); add = {}; f = f.copy()
                for i, t in enumerate(f):
                    if np.ptp(v[t][:, 0]) > .25 * size:
                        for q in range(3):
                            if v[t[q], 0] < 0: f[i, q] = add.setdefault(t[q], len(v) + len(add))
                v = np.r_[v, np.array([v[o] + (.50 * size, 0) for o in add]).reshape(-1, 2)]; src_ = np.r_[np.arange(len(P)), list(add)].astype(int)
            else: src_ = np.arange(len(P))
            u = np.unique(f); lo = v[u].min(0) - 5; sh = tuple(np.ceil(v[u].max(0) + 5 - lo).astype(int)[::-1]); own, _ = raster(v - lo, f, sh); V.append((v - lo, f, src_, sh)); mk.append(binary_dilation(own >= 0, iterations=3))
        put_ = pack(occ, mk)
        if put_: break
        size *= .96
    print('paint: dots a metre of him', round(size), [m.shape for m in mk])
    verts = []; faces = []; n0 = 0
    for (v, f, s_, sh), (k, y0, x0), m in zip(V, put_, mk):
        own, bc = raster(v * 3, f, (sh[0] * 3, sh[1] * 3)); col = draw(P[s_], f, own, bc).reshape(sh[0], 3, sh[1], 3, 3).mean((1, 3)); own = m; r = lambda a: np.rot90(a, k); mr, cr = r(m), r(col); h, w_ = own.shape; im[y0:y0 + mr.shape[0], x0:x0 + mr.shape[1]][mr] = cr[mr]
        u = np.unique(f); x, y = v[u].T; x, y = {0: (x, y), 1: (y, w_ - x), 2: (w_ - x, h - y), 3: (h - y, x)}[k]; new = np.zeros(len(v), int); new[u] = np.arange(len(u)) + n0; verts.append((s_[u], np.stack([(x + x0) / Wd, (y + y0) / H], 1))); faces.append(new[f]); n0 += len(u)
    vi = np.concatenate([a for a, _ in verts]); uv = np.concatenate([b for _, b in verts]); GF = np.concatenate(faces); strapF = np.r_[np.zeros(len(faces[0]) + len(faces[1]), bool), np.ones(len(faces[2]), bool)]; N = smooth_normals(B[vi], GF, vi); print('points a hand', len(vi))
    Image.fromarray(im.clip(0, 255).astype('u1')).save(os.path.join(out, 'santa3.png'))
    jn = g.j['skins'][0]['joints']; short = [g.names[k].replace('mixamorig_', '').replace('mixamorig:', '') for k in jn]; moved = {}
    ibm = np.array([g.ibm[int(k)] for k in jn])
    for sd, x in (('Right', 1), ('Left', -1)):
        M = {}
        G = np.diag([x, 1., 1.])
        for f in JOINT:
            hand = np.linalg.inv(ibm[short.index(f'{sd}Hand')])
            for i in (1, 2, 3):
                k = short.index(f'{sd}Hand{f}{i}'); b = np.linalg.inv(ibm[k]); b[:3, :3] = G @ C[f] @ G @ b[:3, :3]; b[:3, 3] = at[f'Hand{f}{i}'] * [x, 1, 1]; ibm[k] = np.linalg.inv(b); M[i] = b; nd = g.j['nodes'][jn[k]]; t = np.linalg.solve(hand if i == 1 else M[i - 1], b)[:3, 3]; old = np.array(nd.get('translation', [0, 0, 0])); moved[f'{sd}{f}{i}'] = (old, t)
                if i > 1 or f == 'Thumb': nd['translation'] = [float(q) for q in t]; continue
                nd['translation'] = [float(q) for q in t]; h3 = nrm(hand[:3, :3].T).T; r = h3.T @ G @ C[f] @ G @ h3; t = t - r @ t; up = g.j['nodes'][jn[short.index(f'{sd}Hand')]]; me = up['children'].index(jn[k]); g.j['nodes'].append({'name': g.names[jn[k]][:-1] + '0', 'translation': [float(q) for q in t], 'rotation': quat(r), 'children': [jn[k]]}); up['children'][me] = len(g.j['nodes']) - 1
    for s in g.j['skins']: assert s['joints'] == jn; g.put(s['inverseBindMatrices'], ibm.transpose(0, 2, 1).reshape(-1, 16).astype('f4'))
    lists = {}
    rim = B[(P[:, 1] > .93)]; hole = (rim.min(0) + rim.max(0)) / 2, np.ptp(rim, axis=0) / 2
    for name, (D, I, src, n_old) in todo.items():
        p = prim[name]; at_ = p['attributes']; body = name == 'body'; s_, f_ = (vi, GF) if body else (np.arange(len(P)), F); nn = N if body else smooth_normals(B, F, np.arange(len(P))); X, J, w = D['POSITION'].copy(), D['JOINTS_0'].astype(int), D['WEIGHTS_0']; w = w / w.sum(1, keepdims=True)
        # the end of his arm goes into the cuff
        ax = np.abs(X[:, 0]); end = ax > CUT - .004; e = X[end & (np.isin(J, [short.index(q + 'ForeArm') for q in ('Left', 'Right')]) * w).sum(1).__gt__(.3)]; em, eh = (e[:, 1:].min(0) + e[:, 1:].max(0)) / 2, np.ptp(e[:, 1:], axis=0) / 2; k = sm(.555, .618, ax)[:, None] * ((np.isin(J, [short.index(q + z) for q in ('Left', 'Right') for z in ('ForeArm', 'Hand')]) * w).sum(1) > .5)[:, None]; X[:, 1:] += ((X[:, 1:] - em) / eh * hole[1][1:] * TUCK + hole[0][1:] - X[:, 1:]) * k
        parts = [(X, D['NORMAL'], J, w, D.get('TEXCOORD_0'), I)]
        for sd, x in (('Right', 1), ('Left', -1)):
            ix = np.array([short.index(sd + n) for n in names]); o = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, o, 1); j4 = np.where(w4 > 0, ix[o], 0); parts.append((B[s_] * [x, 1, 1], nn * [x, 1, 1], j4[s_], w4[s_], uv if body else None, f_ if x > 0 else f_[:, ::-1]))
        # the fold between thumb and first finger turns over when the thumb goes across: there his skin is painted on both sides
        if body:
            fold = np.linalg.norm(P[vi][GF].mean(1) - FOLD[0], axis=1) < FOLD[1]; print('faces with two sides', fold.sum())
            for i in (1, 2): a = parts[i]; parts[i] = (*a[:5], np.r_[a[5], a[5][fold][:, ::-1]])
        off = np.cumsum([0] + [len(a[0]) for a in parts]); tri = np.concatenate([a[5] + o for a, o in zip(parts, off)]); cat = lambda k: np.concatenate([a[k] for a in parts]); used = np.unique(tri); back = np.zeros(off[-1], int); back[used] = np.arange(len(used))
        for key, k in (('POSITION', 0), ('NORMAL', 1), ('JOINTS_0', 2), ('WEIGHTS_0', 3), ('TEXCOORD_0', 4)):
            if key in at_: g.put(at_[key], cat(k)[used].astype(float if k != 2 else np.uint8))
        g.j['accessors'][p['indices']]['type'] = 'SCALAR'; g.put(p['indices'], back[tri].reshape(-1).astype(np.uint16)); lists[name] = (src, n_old, len(tri)); print(name, 'triangles', n_old, '->', len(tri), 'points', len(used))
    write(g, os.path.join(out, 'santa3.glb')); return lists, moved
def relist(lists):
    """the lists of faces that others keep of him (hat, long johns): the same faces under their new numbers"""
    import json; b, n0, n1 = lists['body']; k, k0, k1 = lists['ink']
    def flat(l, m): s = set(l); return [int(i) for i in np.where(np.isin(m, list(s)))[0]]
    def runs(l, m):
        a = flat([i for s, c in zip(l[::2], l[1::2]) for i in range(s, s + c)], m); o = []
        for x in a:
            if o and x == o[-2] + o[-1]: o[-1] += 1
            else: o += [x, 1]
        return o
    # both begin from the lists of the body without gloves (glove_lists.json), so this can be run as often as you like
    base = json.load(open(os.path.join(H_, 'glove_lists.json'))); bare, hat = base['bare'], base['hat']; assert bare['n'] == n0 * 3 == hat['skin'] and hat['ink'] == k0 * 3, 'glove_lists.json is not made for this body'
    f = os.path.join(ROOT, 'assets/garage/bare.json'); j = {q: (n1 * 3 if q == 'n' else runs(v, b) if isinstance(v, list) and len(v) % 2 == 0 else v) for q, v in bare.items()}; json.dump(j, open(f, 'w'), separators=(',', ':')); print('garage/bare.json')
    f = os.path.join(ROOT, 'assets/houses/hat.json'); j = json.load(open(f)); r = j[-1]
    for q, m in (('hat', b), ('also', b), ('line', k)):
        if q in hat: r[q] = flat(hat[q], m)
    r['skin'], r['ink'] = n1 * 3, k1 * 3; json.dump(j, open(f, 'w'), separators=(',', ':')); print('houses/hat.json')
if __name__ == '__main__' and len(sys.argv) > 3:
    r, moved = main(*sys.argv[1:4]); print({k: (np.linalg.norm(a - b).round(3)) for k, (a, b) in moved.items() if k[0] == 'R'})
    # `lists`: the new body goes into the game, and with it every list of its faces: long johns, hat, and the hat that flies (act/hatcut.py)
    if 'lists' in sys.argv:
        import shutil, subprocess; relist(r); shutil.copy(os.path.join(sys.argv[3], 'santa3.glb'), os.path.join(H_, 'santa3.glb')); subprocess.run([sys.executable, '-B', os.path.join(H_, 'act/hatcut.py')], check=True)
