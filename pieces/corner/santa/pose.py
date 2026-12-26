"""Building a move by hand: turn a bone in the world, put a hand or a foot somewhere (elbow and knee follow), mix two poses. Used by reach/reach.py and act/moves.py.
P = Pose(glb); every pose is R (rotations, all bones) and T (places, all bones)."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../tools/stocky'))
from glb import *
un = lambda v: np.asarray(v, float) / np.linalg.norm(v)
sm = lambda x, a=0., b=1.: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1))
def arc(a, b): a, b = un(a), un(b); return un(np.r_[np.cross(a, b), 1 + a @ b])
def mix(a, b, k): b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b); return qnorm(a * (1 - k) + b * k)
def quat(m): w = np.array([1 + m[0, 0] + m[1, 1] + m[2, 2], 1 + m[0, 0] - m[1, 1] - m[2, 2], 1 - m[0, 0] + m[1, 1] - m[2, 2], 1 - m[0, 0] - m[1, 1] + m[2, 2]]); i = w.argmax(); return un([[m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1], w[0]], [w[1], m[0, 1] + m[1, 0], m[0, 2] + m[2, 0], m[2, 1] - m[1, 2]], [m[0, 1] + m[1, 0], w[2], m[1, 2] + m[2, 1], m[0, 2] - m[2, 0]], [m[0, 2] + m[2, 0], m[1, 2] + m[2, 1], w[3], m[1, 0] - m[0, 1]]][i])
class Pose:
    def __init__(s, path): s.g = Glb(path); s.I = s.g.id
    def first(s, c, x=0): t, R, T = s.g.sample(c); k = int(np.abs(t - x).argmin()); return R[k].copy(), T[k].copy()
    def fk(s, R, T): return [x[0] for x in s.g.fk(R[None], T[None])]
    def turn(s, R, T, n, x=0, y=0, z=0): W, _ = s.fk(R, T); j = s.I[n]; R[j] = qmul(qinv(W[s.g.par[j]]), qmul(rotvec(np.radians(np.array([[x, y, z]], float)))[0], W[j]))
    # the bind pose: how a bone stood and where (from the skin), so that elbow and knee know their hinge
    def rest(s, j):
        if not hasattr(s, 'ibm'): s.g.skin(); s.ibm = s.g.ibm; s.bind = {}
        if j not in s.bind: m = np.linalg.inv(s.ibm[j]); s.bind[j] = (m[:3, :3] / np.linalg.norm(m[:3, :3], axis=0), m[:3, 3])
        return s.bind[j]
    # ONE RIG (rig.js says the same, docs/PLAY.md): names: the three bones, goal: where the last one goes, end: its turn in the world or None (it goes on as it is on the bone above).
    # pole: which way the middle one points; None = where it belongs: elbow out, back and down in the axes of the chest, knee forward. The joint bends like a hinge, one way only, up to about 145 degrees. Returns how far it fell short
    def limb(s, R, T, names, goal, pole=None, end=None):
        a, f, e = [s.I[n] for n in names]; arm = 'Arm' in names[0]; W, P = s.fk(R, T); la, lb = np.linalg.norm(P[f] - P[a]), np.linalg.norm(P[e] - P[f]); v = goal - P[a]; far = np.linalg.norm(v); least = np.sqrt(la * la + lb * lb + 2 * la * lb * np.cos(2.53)); d = np.clip(far, least, (la + lb) * .998); v = un(v); mat = lambda q: np.stack([qrot(q, x) for x in np.eye(3)], 1); D = lambda j: mat(W[j]) @ s.rest(j)[0].T
        if pole is None:
            k = 1 if 'Left' in names[0] else -1; C = D(s.I['Spine2' if arm else 'Hips']); pole = C @ np.array([.62 * k, -.58, -.52]) if arm else np.cross(v, C[:, 0] + .6 * D(e)[:, 0]) + .12 * k * C[:, 0]
        side = un(pole - v * (pole @ v)); c = np.clip((la * la + d * d - lb * lb) / (2 * la * d), -1, 1); mid = P[a] + v * la * c + side * la * np.sqrt(max(0, 1 - c * c)); tip = P[a] + v * d; keep = qmul(qinv(W[f]), W[e])
        # both bones by two directions each: along the bone, and the way the joint bends
        sq = lambda x, y: un(y - x * (x @ y)); base = lambda x, y: np.stack([x, sq(x, y), np.cross(x, sq(x, y))], 1); flex = np.array([0, 0, 1. if arm else -1.]); (A0, p0), (F0, p1), (_, p2) = [s.rest(j) for j in (a, f, e)]; u, w = un(mid - P[a]), un(tip - mid); b = w - u * (u @ w); b = -side if np.linalg.norm(b) < 1e-3 else un(b); ax = np.cross(u, b)
        def put(j, d0, d1, b1, B0): m = base(d1, b1) @ base(d0, flex).T @ B0; W, _ = s.fk(R, T); R[j] = qmul(qinv(W[s.g.par[j]]), quat(m))
        put(a, un(p1 - p0), u, b, A0); put(f, un(p2 - p1), w, np.cross(ax, w), F0); W, _ = s.fk(R, T); R[e] = qmul(qinv(W[f]), end) if end is not None else keep; return max(0, abs(far - d))
