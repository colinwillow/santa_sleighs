"""KAREN'S FOREARMS REACH INTO HER SLEEVES. python3 -B sleeves.py in.glb out.glb : after neck.py, before tools/small.py and far_all.mjs.
In her model each forearm was a short open pipe that ended in the mouth of the sleeve, and sleeve and pipe hung a little on her hips and thighs: with the arm up those corners stayed behind, a pointed flap at the elbow. Now the arms belong to the arms alone, and the pipe goes on, thinner, up to the elbow and is shut there."""
import os, sys; import numpy as np
# from here outward (metres from the middle) nothing of an arm belongs to hips and legs any more, and above which height it is an arm; THIN: the pipe's old end pulled in to the middle of the sleeve, so no corner looks out below; rings of the longer forearm: how far from the hand's end to the elbow (0..1), how thick
FREE, HIGH, THIN, RINGS = [.24, .38], [1.0, 1.15], .78, [[.30, .85], [.62, .72], [.97, .55]]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'neck.py')).read().split('\ng, o = File')[0].split('"""', 2)[2])
g = File(sys.argv[1]); body = next(x for x in g.j['meshes'] if x['name'] == 'body')['primitives'][0]; q0 = g.get(body['attributes']['POSITION']); SC = 32767. if q0.dtype.kind == 'i' else 1.
LOWER = [i for i, n in enumerate(g.names) if n == 'Hips' or 'Leg' in n or 'Foot' in n];
rest = g.rest; el = {s: g.names.index(n + 'ForeArm') for s, n in ((-1, 'Right'), (1, 'Left'))}; tall = np.ptp(q0[:, 1] / SC); ground = (q0[:, 1] / SC).min(); K = 1.86 / tall
def free(P, J, W):
    full = W.sum(1).max(); X = np.abs(P[:, 0]) * K; k = sm(X, *FREE) * sm((P[:, 1] - ground) * K, *HIGH); low = np.isin(J, LOWER); W = W.astype(float); a = (W * low).sum(1); r = W * np.where(low, (1 - k)[:, None], 1); m = (a > 0) & (k > 0) & ((W * ~low).sum(1) > 0); r[~m] = W[~m]; r[m] *= (full / r[m].sum(1))[:, None]; R = np.round(r); R[np.arange(len(R)), R.argmax(1)] += full - R.sum(1); J = J.copy(); J[R == 0] = 0; print('freed', int(m.sum()), 'most', round(float((a / full)[m].max()), 2)); return J, R
def loops(P, F):
    """the open ends of her forearms, in order round"""
    w = np.unique(np.round(P, 4), axis=0, return_inverse=True)[1].reshape(-1); e = {}
    for t in F:
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): e[(w[a], w[b])] = (a, b)
    nxt = {a: (b, v) for (a, b), v in e.items() if (b, a) not in e}; out = []
    while nxt:
        a0 = a = next(iter(nxt)); l = []
        while a in nxt: b, v = nxt.pop(a); l.append(v); a = b
        out.append((l, a == a0))
    return out
for name in ('body', 'ink'):
    p = next(x for x in g.j['meshes'] if x['name'] == name)['primitives'][0]; A = p['attributes']; D = {k: g.get(v) for k, v in A.items()}; P = D['POSITION'] / SC; F = g.get(p['indices']).reshape(-1, 3).astype(int); D['JOINTS_0'], D['WEIGHTS_0'] = free(P, D['JOINTS_0'], D['WEIGHTS_0']); add = {k: [] for k in D}; T = []; n = len(P); full = D['WEIGHTS_0'].sum(1).max()
    for l, shut in loops(P, F):
        c = np.mean([P[a] for a, _ in l], 0); s = int(np.sign(c[0])); E = rest[el[s]]
        if not shut or not .60 < abs(c[0]) < .66 or abs(c[1] - E[1]) > .05 or len(l) > 14: continue
        # the rim itself belongs to the forearm alone
        ids = [a for a, _ in l] + [b for _, b in l]; near = np.where((np.abs(P[:, None] - P[ids][None]).max(2) < 1e-4).any(1))[0]; D['JOINTS_0'][near] = [el[s], 0, 0, 0]; D['WEIGHTS_0'][near] = [full, 0, 0, 0]; c2 = c + (E - c) * [0, .9, .9]; P[near] = c2 + (P[near] - c) * THIN; c = c2; D['POSITION'][near, :3] = np.round(P[near] * SC) if SC > 1 else P[near]
        m = len(l); r0 = [a for a, _ in l]; prev = r0
        for t, r in RINGS:
            mid = c + (E - c) * t; row = []
            for a in r0:
                d = P[a] - c; d[0] *= 1 - min(1, t * 3); v = mid + d * r; row.append(n + len(add['POSITION'])); add['POSITION'].append(v * SC)
                nr = d * [0, 1, 1]; nr = nr / (np.linalg.norm(nr) + 1e-9); [add[k].append(x) for k, x in (('NORMAL', nr * (127 if D['NORMAL'].dtype.kind == 'i' else 1)), ('JOINTS_0', [el[s], 0, 0, 0]), ('WEIGHTS_0', [full, 0, 0, 0]), ('TEXCOORD_0', D['TEXCOORD_0'][a] if 'TEXCOORD_0' in D else None)) if k in add]
            for i in range(m): a, b, x, y = prev[i], prev[(i + 1) % m], row[i], row[(i + 1) % m]; T += [[b, a, x], [b, x, y]]
            prev = row
        T += [[prev[i + 1], prev[i], prev[0]] for i in range(1, m - 1)]; print(name, 'forearm', s, 'corners', m)
    for k in A: new = D[k] if not add[k] else np.concatenate([D[k], np.round(np.array(add[k], float))]); A[k] = g.new(A[k], new, 34962)
    p['indices'] = g.new(p['indices'], np.concatenate([F, T]).reshape(-1, 1) if T else F.reshape(-1, 1), 34963); print(name, len(F), '->', len(F) + len(T), 'triangles')
# what nobody uses any more goes out of the file
def tidy(g):
    j = g.j; hold = [(d, k) for m in j['meshes'] for p in m['primitives'] for d, k in [(p, 'indices')] + [(p['attributes'], k) for k in p['attributes']]] + [(k, 'inverseBindMatrices') for k in j['skins']] + [(x, k) for a in j.get('animations', []) for x in a['samplers'] for k in ('input', 'output')]
    use = sorted({d[k] for d, k in hold}); at = {o: i for i, o in enumerate(use)}; A = [j['accessors'][i] for i in use]; assert not any('sparse' in a for a in A) and 'images' not in j
    for d, k in hold: d[k] = at[d[k]]
    vs = sorted({a['bufferView'] for a in A}); to = {o: i for i, o in enumerate(vs)}; b = bytearray(); V = []
    for i in vs: v = dict(j['bufferViews'][i]); o = v.get('byteOffset', 0); b += b'\0' * (-len(b) % 4); v['byteOffset'] = len(b); b += g.b[o:o + v['byteLength']]; V.append(v)
    for a in A: a['bufferView'] = to[a['bufferView']]
    j['accessors'], j['bufferViews'], g.b = A, V, b
tidy(g); g.save(sys.argv[2])
