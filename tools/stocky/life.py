"""SWAY BONES: a few extra joints that no clip moves (life_belly, life_beard_1 > life_beard_2, life_hair), for the springs in src/07h_stocky.js. At rest the body is exactly as before.
    python life.py <id> in.glb out.glb      settings: bodies.json "life": [{ name, parent, at: [x, y, z], from: bones whose weight it takes, and how much (max) over which area }]
area: ball = [x, y, z, rx, ry, rz] (full in the middle, 0 at the edge) | down = [y0, y1, z0, z1] (0 at height y0, full at y1; 0 at depth z0, full at z1) | out = [cx, cz, r0, r1, z0, z1] (0 at r0 from the axis, full at r1; 0 at depth z0, full at z1)
Loose pieces (pouches, buttons) and the hard balls of "weights" move as one."""
import sys, json, os
from body import *
from weights import pieces, store
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def area(d, P):
    if 'ball' in d: b = np.array(d['ball']); return 1 - sm(.15, 1, np.linalg.norm((P - b[:3]) / b[3:], axis=1))
    if 'down' in d: a = d['down']; return sm(a[0], a[1], P[:, 1]) * sm(a[2], a[3], P[:, 2])
    a = d['out']; return sm(a[2], a[3], np.hypot(P[:, 0] - a[0], P[:, 2] - a[1])) * sm(a[4], a[5], P[:, 2])
def add(g, name, par, at):
    """a joint at `at` (bind pose, model space), its axes along the model's"""
    N = g.j['nodes']; n = len(N); B = np.linalg.inv(g.ibm[par]); R = B[:3, :3]; q = matq(R.T); N.append({'name': name, 'translation': [float(x) for x in R.T @ (np.array(at) - B[:3, 3])], 'rotation': [float(x) for x in q]}); N[par].setdefault('children', []).append(n)
    K = next(k for k in g.j['skins'] if par in k['joints']); K['joints'].append(n); M = np.eye(4); M[:3, 3] = -np.array(at); ib = np.concatenate([g.acc(K['inverseBindMatrices']), M.T.reshape(1, 16)]); g.put(K['inverseBindMatrices'], ib.astype(float)); g.ibm[n] = M; return n
def matq(m):
    w = np.sqrt(max(0, 1 + m[0, 0] + m[1, 1] + m[2, 2])) / 2
    if w > 1e-3: return np.array([m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1], 4 * w * w]) / (4 * w)
    v, e = np.linalg.eigh(m + m.T); return np.append(e[:, 2], 0)
def run(who, a, b):
    ROW = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/bodies.json'))[who]; g = Glb(a); P, J, W, F = g.skin(); L = pieces(P, F)[3]; big = np.bincount(L) > len(L) * .1; new = {}
    for d in ROW.get('life', []):
        f = area(d, P); src = np.isin(J, [new.get(k, g.id.get(k)) for k in d['from']]); f *= d.get('max', 1)
        for l in np.where(~big)[0]: m = L == l; f[m] = f[m].mean()
        for h in (ROW.get('weights') or {}).get('hard', []): m = np.linalg.norm(P - np.array(h[:3]), axis=1) < h[3]; f[m] = f[m].mean()
        n = add(g, d['name'], new.get(d['parent'], g.id.get(d['parent'])), d['at']); new[d['name']] = n; f = np.where(f > .01, f, 0)
        take = W * src * f[:, None]; W = np.concatenate([W - take, take.sum(1, keepdims=True)], 1); J = np.concatenate([J, np.full((len(J), 1), n)], 1); print(d['name'], 'points', int((take.sum(1) > .01).sum()), 'most %.2f' % take.sum(1).max())
        o = np.argsort(-W, 1, kind='stable')[:, :4]; W = np.take_along_axis(W, o, 1); J = np.take_along_axis(J, o, 1); W /= W.sum(1, keepdims=True)
    K = next(k for k in g.j['skins'] if g.jn[0] in k['joints']); g.jn = np.array(K['joints']); store(g, J, W); g.save(b)
if __name__ == '__main__': run(*sys.argv[1:4])
