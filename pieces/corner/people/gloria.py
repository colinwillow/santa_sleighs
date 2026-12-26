"""GLORIA (docs/CLUB.md) for the game, out of Colin's own model (models/raw/gloria_open.glb, never changed).
python3 -B gloria.py ../../../models/raw/gloria_open.glb plain.glb gloria.webp   then clips.py (CLIPS below), gloria.mjs, ../santa/lit.py, tools/small.py
What it does, and nothing to her shape: metres, her soles on the floor; the hat joins her mesh. The bones get the axes of the rest of our people (waitress.glb), arms out to the sides as rest pose: in the pose Colin made she looks exactly as he made her.
Weights: her trunk hung on two bones and bent like a barrel, now it goes evenly from hips to chest; the neck bends; bangles, buckle, bows and earrings stay whole. Own bones: belly, seat (they lag a little), hat_01, hat_02, ear_l, ear_r."""
import sys, os, io; sys.dont_write_bytecode = True; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '../../../tools/stocky'))
from glb import *
from PIL import Image
TALL = 1.78
CLIPS = open(os.path.join(H, 'gloria_clips.txt')).read().split() if os.path.exists(os.path.join(H, 'gloria_clips.txt')) else []
st = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1); sm = lambda x: x * x * (3 - 2 * x)
def rot(q): return np.stack([qrot(q, e) for e in np.eye(3)], 1)
def quat(m):
    from scipy.spatial.transform import Rotation; return Rotation.from_matrix(m).as_quat()
def frame(a, b): a = a / np.linalg.norm(a); b = b - a * (a @ b); b = b / np.linalg.norm(b); return np.stack([a, b, np.cross(a, b)], 1)
if __name__ == '__main__':
    src, out, web = sys.argv[1:4]; g = Glb(src); r = Glb(os.path.join(H, 'waitress.glb')); wr, xr = [v[0] for v in r.fk(r.R[None], r.T[None])]; xg = g.fk(g.R[None], g.T[None])[1][0]
    # everything of hers in one list of points; which loose piece each belongs to
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    P, N, U, F, G, C = [], [], [], [], [], []; n0 = 0; jn = np.array(g.j['skins'][0]['joints']); names = [x.replace('mixamorig_', '') for x in g.names]
    for m in g.j['meshes']:
        p = m['primitives'][0]; a = p['attributes']; q = g.acc(a['POSITION']); f = g.acc(p['indices']).reshape(-1, 3).astype(int); k = np.unique((q * 2e4).round().astype(int), axis=0, return_inverse=True)[1].reshape(-1); e = k[f]; nk = k.max() + 1
        l = connected_components(coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 2]])), (nk, nk)), False)[1][k]; w = np.zeros((len(q), len(names))); J = jn[g.acc(a['JOINTS_0']).astype(int)]; W = g.acc(a['WEIGHTS_0']).astype(float)
        for i in range(4): np.add.at(w, (np.arange(len(q)), J[:, i]), W[:, i])
        P.append(q); N.append(g.acc(a['NORMAL'])); U.append(g.acc(a['TEXCOORD_0'])); F.append(f + n0); G.append(w); C.append(l + 100 * len(C)); n0 += len(q)
    P, N, U, F, G, C = [np.concatenate(v).astype(float if i not in (3, 5) else int) for i, v in enumerate((P, N, U, F, G, C))]; G /= G.sum(1, keepdims=True); ix = {n: i for i, n in enumerate(names)}; old = {n: G[:, i].copy() for n, i in ix.items()}
    # --- weights (her own measure: 1 = her whole height)
    B = {}; x, y, z = P.T; ax = sum(old[n] for n in ('Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head')); hd = old['Head'] / np.maximum(ax, 1e-6)
    def trunk(y):
        t = np.interp(y, [.445, .505, .565, .62], [0, 1, 2, 3]); a = np.floor(np.minimum(t, 2.999)).astype(int); f = sm(t - a); o = np.zeros((len(y), 4)); o[np.arange(len(y)), a] = 1 - f; o[np.arange(len(y)), a + 1] = f; return o
    tr = trunk(y); up = sm(st(.648, .668, y)); rad = np.hypot(x, z); inn = sm(st(.092, .072, rad)); hi = sm(st(.685, .725, y)); lo = sm(st(.645, .675, y)); far = np.where(hd > .5, 1., 0.)
    for i, n in enumerate(('Hips', 'Spine', 'Spine1', 'Spine2')): B[n] = ax * (1 - up) * tr[:, i]
    B['Head'] = ax * up * (inn * hi + (1 - inn) * far); B['Neck'] = ax * up * inn * (1 - hi) * lo; B['Spine2'] = B['Spine2'] + ax * up * (inn * (1 - hi) * (1 - lo) + (1 - inn) * (1 - far))
    # face, hair: all of it stays with the head
    whole = (y > .735) | ((hd > .97) & (rad > .092)); 
    for n in B: B[n] = np.where(whole, ax * (n == 'Head'), B[n])
    for n in names:
        if n not in B and n in old and old[n].max() > 0: B[n] = old[n].copy()
    def only(m, d):
        for n in B: B[n][m] = 0
        for n, v in d.items(): B.setdefault(n, np.zeros(len(P)))[m] = v
    for c in np.unique(C):
        m = C == c; q = P[m]; mid = (q.min(0) + q.max(0)) / 2
        if m.sum() > 1000: continue
        if c >= 100:
            t = sm(st(.905, .955, y[m])); only(m, {'hat_01': 1 - t, 'hat_02': t}); continue
        if mid[1] > .79: only(m, {'Head': 1.})
        elif mid[1] > .71 and abs(mid[0]) > .055: only(m, {'ear_l' if mid[0] > 0 else 'ear_r': 1.})
        elif mid[1] > .66: only(m, {'Neck': .45, 'Spine2': .55})
        elif abs(mid[0]) > .2: only(m, {('Left' if mid[0] > 0 else 'Right') + 'ForeArm': 1.})
        else: only(m, dict(zip(('Hips', 'Spine', 'Spine1', 'Spine2'), trunk(mid[1:2])[0])))
    # what hangs: belly in front, seat behind; most where it stands out farthest
    body = C == 0; b = body * sm(st(.04, .15, z)) * sm(st(.545, .50, y)) * sm(st(.37, .42, y)) * sm(st(.19, .09, abs(x))) * .75; s_ = body * sm(st(-.03, -.12, z)) * sm(st(.52, .46, y)) * sm(st(.33, .39, y)) * .55
    B['belly'] = b.copy(); B['seat'] = s_.copy()
    for n in B:
        if n not in ('belly', 'seat'): B[n] = B[n] * (1 - b - s_)
    # --- bones: [name, parent, place]
    S = TALL / 1.; X = {names[i]: xg[i] * .01 * S for i in range(len(names)) if 'mixamorig' in g.names[i]}
    keep = [n.replace('mixamorig_', '') for n in r.names if n.startswith('mixamorig_') and n.replace('mixamorig_', '') in X]; par = {n: r.names[r.par[r.id[n]]].replace('mixamorig_', '') if r.par[r.id[n]] >= 0 else None for n in keep}; par['Hips'] = None
    kid = {n: next((c for c in (n[:-1] + str(int(n[-1]) + 1) if n[-1].isdigit() and 'Hand' in n else {'LeftHand': 'LeftHandMiddle1', 'RightHand': 'RightHandMiddle1', 'Spine2': 'Neck', 'Hips': 'Spine'}.get(n, ''), *(k for k in keep if par[k] == n)) if c in X), None) for n in keep}
    WA, WT = {}, {}; order = []; todo = ['Hips']
    while todo: n = todo.pop(0); order.append(n); todo += [k for k in keep if par[k] == n]
    limb = lambda n: any(k in n for k in ('Arm', 'Hand'))
    for n in order:
        R0 = wr[r.id[n]]; c = kid[n]; dm = X[c] - X[n] if c else None; dr = xr[r.id[c]] - xr[r.id[n]] if c and c in r.id else None
        if not limb(n): WA[n] = WT[n] = qmul(qbetween(dr, dm), R0) if dm is not None and dr is not None else (WA[par[n]] if par[n] and 'Hand' in n else R0); continue
        WT[n] = R0; s = 'Left' if n.startswith('Left') else 'Right'
        if 'Hand' in n:
            pts = lambda X_: (X_[s + 'HandMiddle1'] - X_[s + 'Hand'], X_[s + 'HandIndex1'] - X_[s + 'HandPinky1']); xr_ = {k: xr[r.id[k]] for k in keep}; T = quat(frame(*pts(X)) @ frame(*pts(xr_)).T)
            if n == s + 'Hand' or c is None or 'Hand' not in (c or ''): WA[n] = qmul(T, R0) if n == s + 'Hand' else qmul(qmul(WA[par[n]], qinv(WT[par[n]])), R0)
            else: WA[n] = qmul(qbetween(qrot(T, dr), dm), qmul(T, R0))
        else: WA[n] = qmul(qbetween(dr, dm), R0)
    # the forearm takes half of how the hand is turned round it
    for s in ('Left', 'Right'):
        d = X[s + 'Hand'] - X[s + 'ForeArm']; d /= np.linalg.norm(d); q = qmul(qmul(WA[s + 'Hand'], qinv(WT[s + 'Hand'])), qinv(qmul(WA[s + 'ForeArm'], qinv(WT[s + 'ForeArm'])))); tw = 2 * np.arctan2(q[:3] @ d, q[3]); tw = np.arctan2(np.sin(tw), np.cos(tw)); print(s, 'hand turned', round(float(np.degrees(tw))), 'degrees round the forearm'); WA[s + 'ForeArm'] = qmul(rotvec(d * tw * .5), WA[s + 'ForeArm'])
    # rest pose (arms out): places from the lengths she has
    XT = {}
    for n in order: p = par[n]; XT[n] = X[n] if not p else XT[p] + qrot(qmul(WT[p], qinv(WA[p])), X[n] - X[p])
    own = {'belly': ('Hips', [0, .47, .06]), 'seat': ('Hips', [0, .45, -.03]), 'hat_01': ('Head', [-.01, .893, .058]), 'hat_02': ('hat_01', [-.008, .918, .058]), 'ear_l': ('Head', [.077, .742, .022]), 'ear_r': ('Head', [-.077, .742, .022])}; I4 = np.array([0, 0, 0, 1.])
    for n, (p, at) in own.items(): par[n] = p; X[n] = XT[n] = np.array(at) * S; WA[n] = WT[n] = I4; order.append(n)
    # the four strongest of each point; then the mesh laid into the rest pose, so that in Colin's own pose every point is where he put it
    W = np.stack([B.get(n, np.zeros(len(P))) for n in order], 1); k = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, k, 1); print('lost beyond four bones: most', (1 - w.sum(1) / W.sum(1)).max().round(3)); w /= w.sum(1, keepdims=True)
    M = np.zeros((len(order), 3, 4))
    for i, n in enumerate(order): q = rot(qmul(WA[n], qinv(WT[n]))); M[i, :, :3] = q; M[i, :, 3] = X[n] - q @ XT[n]
    A = (M[k] * w[..., None, None]).sum(1); Q = np.linalg.solve(A[:, :, :3], (P * S - A[:, :, 3])[..., None])[..., 0]; NN = np.linalg.solve(A[:, :, :3], N[..., None])[..., 0]; print('worst squeeze', np.linalg.det(A[:, :, :3]).min().round(2))
    # normals in big calm curves, as with everybody (make.mjs)
    key = np.unique(np.c_[(P * 2e4).round(), C].astype(int), axis=0, return_inverse=True)[1].reshape(-1); m = np.zeros((key.max() + 1, 3)); nn = lambda v: v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9); np.add.at(m, key, nn(NN)); m = nn(m); e = key[F]
    for _ in range(3):
        o = m.copy()
        for a in range(3):
            for b_ in range(3):
                if a != b_: d = (m[e[:, a]] * m[e[:, b_]]).sum(1, keepdims=True); np.add.at(o, e[:, a], m[e[:, b_]] * .5 * (d > .1))
        m = nn(o)
    NN = m[key]
    # --- the file
    j = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'skins': [], 'accessors': [], 'bufferViews': [], 'buffers': [{}], 'materials': [{'name': 'gloria'}]}; o = Glb.__new__(Glb); o.j = j; o.bin = bytearray(); o.extra = {}; id_ = {n: i for i, n in enumerate(order)}
    def add(arr, ty, ct=5126, **kw): j['accessors'].append({'componentType': ct, 'type': ty, 'count': len(arr), 'bufferView': 0, **kw}); o.put(len(j['accessors']) - 1, arr); return len(j['accessors']) - 1
    for n in order:
        p = par[n]; T = XT[n] if not p else qrot(qinv(WT[p]), XT[n] - XT[p]); R = WT[n] if not p else qmul(qinv(WT[p]), WT[n]); j['nodes'].append({'name': n if n in own else 'mixamorig_' + n, 'translation': [float(v) for v in T], 'rotation': [float(v) for v in qnorm(R)]}); ch = [id_[c] for c in order if par[c] == n]
        if ch: j['nodes'][-1]['children'] = ch
    ib = np.zeros((len(order), 4, 4)); ib[:, 3, 3] = 1
    for i, n in enumerate(order): q = rot(WT[n]).T; ib[i, :3, :3] = q; ib[i, :3, 3] = -q @ XT[n]
    j['skins'].append({'joints': list(range(len(order))), 'inverseBindMatrices': add(ib.transpose(0, 2, 1).reshape(-1, 16).astype(float), 'MAT4')})
    pr = {'attributes': {'POSITION': add(Q, 'VEC3', min=[0], max=[0]), 'NORMAL': add(NN, 'VEC3'), 'TEXCOORD_0': add(U, 'VEC2'), 'JOINTS_0': add(k, 'VEC4', 5123), 'WEIGHTS_0': add(w, 'VEC4')}, 'indices': add(F.reshape(-1, 1), 'SCALAR', 5123), 'material': 0}; j['meshes'].append({'name': 'body', 'primitives': [pr]})
    j['nodes'] += [{'name': 'body', 'mesh': 0, 'skin': 0}, {'name': 'gloria', 'children': [0, len(order)]}]; j['scenes'][0]['nodes'] = [len(order) + 1]; o.save(out); print(len(P), 'points', len(F), 'triangles', len(order), 'bones')
    # --- paint: his picture, in the street's calmer colours (bake.py's numbers without its flattening: fishnet and curls are drawn already)
    v = g.j['bufferViews'][g.j['images'][0]['bufferView']]; a_ = v.get('byteOffset', 0); c = np.asarray(Image.open(io.BytesIO(bytes(g.bin[a_:a_ + v['byteLength']]))).convert('RGB').resize((1792, 1792), Image.LANCZOS)).astype('f4') / 255
    R, Gr, Bl = c[..., 0], c[..., 1], c[..., 2]; mx = c.max(2); gray = (c @ np.array([.3, .59, .11], 'f4'))[..., None]; red = (st(.42, .28, Gr / np.maximum(R, 1e-3)) * st(.2, .35, R))[..., None]; pale = (st(.34, .20, (mx - c.min(2)) / np.maximum(mx, 1e-3)) * st(.5, .75, mx))[..., None]
    a = (gray + (c - gray) * .84) * np.array([.94, .885, .84]); a = a * (1 - red) + red * c * np.array([.88, .98, .95]); a = a * (1 - pale) + pale * c * np.array([.89, .86, .80]); Image.fromarray((a.clip(0, 1) * 255).round().astype('u1')).save(web, quality=90, method=6)
