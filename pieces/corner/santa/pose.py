"""Building a move by hand: turn a bone in the world, put a hand or a foot somewhere (elbow and knee follow), mix two poses. Used by reach/reach.py and act/moves.py.
P = Pose(glb); every pose is R (rotations, all bones) and T (places, all bones)."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../tools/stocky'))
from glb import *
un = lambda v: np.asarray(v, float) / np.linalg.norm(v)
sm = lambda x, a=0., b=1.: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1))
def arc(a, b): a, b = un(a), un(b); return un(np.r_[np.cross(a, b), 1 + a @ b])
def mix(a, b, k): b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b); return qnorm(a * (1 - k) + b * k)
class Pose:
    def __init__(s, path): s.g = Glb(path); s.I = s.g.id
    def first(s, c, x=0): t, R, T = s.g.sample(c); k = int(np.abs(t - x).argmin()); return R[k].copy(), T[k].copy()
    def fk(s, R, T): return [x[0] for x in s.g.fk(R[None], T[None])]
    def turn(s, R, T, n, x=0, y=0, z=0): W, _ = s.fk(R, T); j = s.I[n]; R[j] = qmul(qinv(W[s.g.par[j]]), qmul(rotvec(np.radians(np.array([[x, y, z]], float)))[0], W[j]))
    # names: the three bones, goal: where the last one goes, pole: which way the middle one points, end: its turn in the world or None. Returns how far it fell short
    def limb(s, R, T, names, goal, pole, end):
        a, f, e = [s.I[n] for n in names]; W, P = s.fk(R, T); la, lb = np.linalg.norm(P[f] - P[a]), np.linalg.norm(P[e] - P[f]); v = goal - P[a]; far = np.linalg.norm(v); d = min(far, (la + lb) * .985); v = un(v); side = un(pole - v * (pole @ v)); c = (la * la + d * d - lb * lb) / (2 * la * d); mid = P[a] + v * la * c + side * la * np.sqrt(max(0, 1 - c * c)); tip = P[a] + v * d
        R[a] = qmul(qinv(W[s.g.par[a]]), qmul(arc(P[f] - P[a], mid - P[a]), W[a])); W, P = s.fk(R, T); R[f] = qmul(qinv(W[s.g.par[f]]), qmul(arc(P[e] - P[f], tip - P[f]), W[f])); W, _ = s.fk(R, T); R[e] = qmul(qinv(W[f]), end if end is not None else W[e]); return max(0, far - (la + lb))
