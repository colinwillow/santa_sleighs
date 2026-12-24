"""FINGERS from the hand's own geometry: every finger bends about the line across the palm, so a shape is three angles, not a clip.  shape(g, [a1, a2, a3], thumb) -> {node: local rotation};
close_gaps: where a clip closes the middle finger and the pinky but leaves the ring (and index) finger straight, those two follow."""
from glb import *; from scipy.spatial.transform import Rotation as Ro
FN = ('Index', 'Middle', 'Ring', 'Pinky'); SHAPES = dict(open=([0, 0, 0], 0), palm=([8, 10, 8], 5), hug=([22, 30, 20], 15), hook=([45, 80, 55], 10), grip=([58, 68, 45], 35), fist=([78, 95, 60], 50))
def frame(g, S):
    B = lambda n: np.linalg.inv(g.ibm[g.id[n]]); h, k = B(S + 'Hand')[:3, 3], B(S + 'HandMiddle1')[:3, 3]; x = (k - h) / np.linalg.norm(k - h); n = np.array([0, -1., 0]); n -= x * (n @ x); n /= np.linalg.norm(n); return x, n, np.cross(x, n)
def axis(g, S, node):
    """the bend axis in the joint's own space: + = toward the palm"""
    a = frame(g, S)[2]; M = np.linalg.inv(g.ibm[node])[:3, :3]; return M.T @ a
def bindloc(g, i): p = g.par[i]; return (Ro.from_matrix(np.linalg.inv(g.ibm[p])[:3, :3]).inv() * Ro.from_matrix(np.linalg.inv(g.ibm[i])[:3, :3])).as_quat()
def shape(g, name, S, index=None):
    a, th = SHAPES[name]; out = {}
    for f in FN:
        for k in range(3): i = g.id.get(f'{S}Hand{f}{k + 1}'); v = (index or a)[k] if f == 'Index' else a[k]; out[i] = (Ro.from_quat(bindloc(g, i)) * Ro.from_rotvec(axis(g, S, i) * np.radians(v))).as_quat()
    x, n, s = frame(g, S); side = np.cross(n, x); Bp = lambda k: np.linalg.inv(g.ibm[g.id[f'{S}HandThumb{k}']])[:3, 3]; d = Bp(3) - Bp(1); d /= np.linalg.norm(d); ax = np.cross(d, n * .6 + x * .3 + (Bp(1) * 0)); ax /= np.linalg.norm(ax)
    for k in range(3): i = g.id[f'{S}HandThumb{k + 1}']; M = np.linalg.inv(g.ibm[i])[:3, :3]; out[i] = (Ro.from_quat(bindloc(g, i)) * Ro.from_rotvec(M.T @ ax * np.radians(th * (.6, 1, .8)[k]))).as_quat()
    return out
def bend(g, S, i, q): d = Ro.from_quat(bindloc(g, i)).inv() * Ro.from_quat(q); return np.degrees(d.as_rotvec() @ axis(g, S, i))
def close_gaps(g, R, index=True):
    """R [frames, nodes, 4] of one clip, changed in place -> the nodes that changed"""
    ch = []
    for S in ('Left', 'Right'):
        for f in ('Ring', 'Index') if index else ('Ring',):
            for k in '123':
                i, m, p = (g.id[f'{S}Hand{x}{k}'] for x in (f, 'Middle', 'Pinky')); bm, bp = bend(g, S, m, R[:, m]), bend(g, S, p, R[:, p]); want = (bm + bp) / 2 if f == 'Ring' else bm * .92; add = np.clip(want - bend(g, S, i, R[:, i]), 0, 110)
                if add.max() > 8: R[:, i] = (Ro.from_quat(R[:, i]) * Ro.from_rotvec(axis(g, S, i)[None] * np.radians(add)[:, None])).as_quat(); ch.append(i)
    return ch
