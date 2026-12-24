"""GUN HOLDS FOR A STOCKY BODY: python holds.py <who> char_plain.glb poses_in.glb poses_out.glb      settings: bodies.json "holds"
Every hold is one pose: the chest turned by `chest` degrees (minus = to his right), the gun dead ahead and level in the right fist, the left hand on the fore-end, nothing inside him. The arms look
for the place themselves: what counts as a natural shoulder / elbow / wrist is learned from all his clips. World here: +Z = where he shoots, -X = his right."""
import sys, json, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from solve import *; from scipy.optimize import least_squares; from scipy.spatial.transform import Rotation as Ro
SG = np.array([1, 1, 1.])
def rv(q): return Ro.from_quat(np.asarray(q)).as_rotvec()
def natural(g):
    """mean and spread of the local shoulder / elbow / wrist turns over all clips"""
    o = {}; X = {}
    for c in g.clips():
        if c.startswith('pose_'): continue
        ts, R, T = g.sample(c)
        for S in ('Left', 'Right'):
            for n in ('Shoulder', 'Arm', 'ForeArm', 'Hand'): X.setdefault((S, n), []).append(R[::max(1, len(ts) // 12), g.id[S + n]])
    for k, v in X.items():
        q = np.concatenate(v); m = Ro.from_quat(q).mean(); d = (m.inv() * Ro.from_quat(q)).as_rotvec(); C = np.cov(d.T) + np.eye(3) * .02; o[k] = (m.as_quat(), np.linalg.inv(np.linalg.cholesky(C)))
    return o
def seg_d(p, a, b): d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(p - a - t[:, None] * d, axis=1)
def ap(q, v): return qrot(q, np.broadcast_to(np.asarray(v, float), q.shape[:-1] + (3,)))
class Hold:
    N = 19  # 18 arm numbers + the chest's turn
    def __init__(s, g, base, nat, B):
        s.g, s.nat, s.B = g, nat, B; s.A = Arms(g, B); s.R0, s.T0 = base; id = g.id; s.bind = {n: Ro.from_matrix(np.linalg.inv(g.ibm[id[n]])[:3, :3]) for n in ('Spine', 'Spine1', 'Spine2')}
        WR, WT = g.fk(g.R[None], g.T[None]); s.rig = {}
        for (S, n), idx in s.A.pts.items(): b = id[S + n]; I = np.linalg.inv(g.ibm[b]); s.rig[S, n] = (B.P[idx] - I[:3, 3]) @ np.linalg.inv(I[:3, :3]).T
    def pose(s, h, X):
        g = s.g; id = g.id; F = len(X); R = np.repeat(s.R0[None], F, 0); T = np.repeat(s.T0[None], F, 0); WR, _ = g.fk(R[:1], T[:1]); pr = np.repeat(WR[:, id['Hips']], F, 0); hy = h.get('hips', -43); ch = X[:, 18] * 30 + h['chest']
        for i, n in enumerate(('Spine', 'Spine1', 'Spine2')): w = (Ro.from_euler('y', np.radians(hy + (ch - hy) * (i + 1) / 3)[:, None]) * Ro.from_euler('x', np.radians(h.get('lean', 3))) * s.bind[n]).as_quat(); R[:, id[n]] = qmul(qinv(pr), w); pr = w
        k = 0
        for S in ('Right', 'Left'):
            R[:, id[S + 'Shoulder']] = s.nat[S, 'Shoulder'][0]
            for n in ('Arm', 'ForeArm', 'Hand'): R[:, id[S + n]] = qmul(s.nat[S, n][0][None], rotvec(X[:, k:k + 3])); k += 3
        WR, WT = g.fk(R, T); return R, WR, WT
    def solve(s, h, tries=8, seed=0):
        g = s.g; id = g.id; rng = np.random.default_rng(seed); jr, jl = id['weapon_root_right'], id['weapon_root_left']; bar = np.array(h['bar'], float); bar /= np.linalg.norm(bar); lo, hi = np.array(h['box'])
        bx = np.stack(np.meshgrid(*[np.linspace(lo[i], hi[i], n) for i, n in enumerate((10, 3, 2))], indexing='ij'), -1).reshape(-1, 3); up = np.array([0, 1., 0]); up -= bar * (up @ bar); up /= np.linalg.norm(up); side = np.cross(up, bar); gp = bx[:, :1] * bar + bx[:, 1:2] * up + bx[:, 2:] * side
        sup = h.get('support'); sl = None if sup is None else sup[0] * bar + sup[1] * up + sup[2] * side; want = np.array(h['fist']); sd = np.array(h.get('loose', [.06, .06, .08])); hl = np.array(h.get('left', [0, 0, 0.])); wt = dict(aim=14, gun=22, body=45, sup=45); wt.update(h.get('w', {}))
        def res(X):
            X = np.atleast_2d(X); R, WR, WT = s.pose(h, X); r = []; J = lambda n: (WR[:, n], WT[:, n]); f = ap(WR[:, jr], bar); u = ap(WR[:, jr], up)
            r += [(f - [0, 0, 1.]) * wt['aim'], (u - [0, 1., 0]) * [9, 3, 9], (WT[:, jr] - want) / sd * .8, X[:, 18:] * 1.2]; k = 0; G = WT[:, jr][:, None] + qrot(WR[:, jr][:, None], gp[None]); pts = []; ms = []
            for S in ('Right', 'Left'):
                for n in ('Arm', 'ForeArm', 'Hand'): r.append(X[:, k:k + 3] @ s.nat[S, n][1].T * h.get('nat', .32)); k += 3; b = id[S + n]; q = s.rig[S, n]; pts.append(WT[:, b][:, None] + qrot(WR[:, b][:, None], q[None])); ms += [-.012 if n == 'Arm' else .012] * len(q)
            d, _ = s.B.depth(np.concatenate(pts + [G], 1), WR, WT); na = len(ms); r += [np.maximum(0, d[:, :na] + ms) * wt['body'], np.maximum(0, d[:, na:] + h.get('gap', .015)) * wt['gun']]
            for S in ('Right', 'Left'):
                a, b, c = (WT[:, id[S + n]] for n in ('Arm', 'ForeArm', 'Hand')); c = b + (c - b) * .6
                for p, q, rad in ((a, b, .085), (b, c, .06)): v = q - p; t = np.clip(((G - p[:, None]) * v[:, None]).sum(2) / (v * v).sum(1)[:, None], 0, 1); r.append(np.maximum(0, rad - np.linalg.norm(G - p[:, None] - t[..., None] * v[:, None], axis=2)) * 10)
                r.append(np.maximum(0, (b - a)[:, 1:2] + h.get('elbow', .06)) * h.get('elbowk', 14))
            if sl is not None: r += [(WT[:, jl] - WT[:, jr] - ap(WR[:, jr], sl)) * wt['sup'], np.maximum(0, np.cos(np.radians(h.get('cross', 40))) - (ap(WR[:, jl], [0, 1., 0]) * f).sum(1))[:, None] * 5]
            else: r.append((WT[:, jl] - hl) / .05 * .6)
            return np.concatenate(r, 1), R, WR, WT, G
        N = s.N
        def fun(x): return res(x)[0][0]
        def jac(x): V = res(np.concatenate([x[None], x + np.eye(N) * 1e-4]))[0]; return ((V[1:] - V[0]) / 1e-4).T
        L = []
        for t in range(tries): x0 = rng.normal(0, .45 if t else 0, N); x0[18] *= .5; z = least_squares(fun, x0, jac=jac, max_nfev=80); L.append((2 * z.cost, z.x))
        L.sort(key=lambda q: q[0]); x = L[0][1]; v, R, WR, WT, G = res(x); q = lambda a: np.asarray(a).round(2).tolist(); f = ap(WR[:, jr], bar)[0]
        rep = dict(cost=[round(c, 1) for c, _ in L[:4]], chest=round(x[18] * 30 + h['chest']), fist=q(WT[0, jr]), aim=round(float(np.degrees(np.arccos(min(1, f[2])))), 1), gun_in=round(100 * float(s.B.depth(G, WR, WT)[0].max()), 1)); k = 0
        for S in ('Right', 'Left'):
            p = s.B.skinned(s.B.arm_points(S), WR, WT); rep[S[0] + '_in'] = round(100 * float(np.percentile(s.B.depth(p, WR, WT)[0], 97)), 1); rep[S[0] + '_elbow'] = q(WT[0, id[S + 'ForeArm']] - WT[0, id[S + 'Arm']])
            rep[S[0] + '_odd'] = [round(float(np.linalg.norm(s.nat[S, n][1] @ x[k + i * 3:k + i * 3 + 3])), 1) for i, n in enumerate(('Arm', 'ForeArm', 'Hand'))]; k += 9
        if sl is not None: rep['left_off'] = round(100 * float(np.linalg.norm(WT[0, jl] - WT[0, jr] - ap(WR[:, jr], sl)[0])), 1)
        return R[0], rep
def fingers(g, R, clip, S='Left', t=.3):
    ts, Q, _ = g.sample(clip); k = int(t * (len(ts) - 1))
    for n, i in g.id.items():
        if n.startswith(S + 'Hand') and n != S + 'Hand': R[i] = Q[k, i]
if __name__ == '__main__':
    who, src, pin, pout = sys.argv[1:5]; ROW = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bodies.json')))[who]; only = sys.argv[5].split(',') if len(sys.argv) > 5 else None
    g = Glb(src); B = Body(g); nat = natural(g); p = Glb(pin); p.skin() if hasattr(p, 'skin') and False else None; bt, bR, bT = g.sample(ROW['stand'][0]); k = int(ROW['stand'][1] * (len(bt) - 1)); H = Hold(g, (bR[k], bT[k]), nat, B)
    for S in ('weapon_root_right', 'weapon_root_left'): H.R0[g.id[S]] = g.R[g.id[S]]; H.T0[g.id[S]] = g.T[g.id[S]]
    if 'joint' in ROW:
        for S, q in ROW['joint'].items(): H.R0[g.id[S]] = q
    for n, h in ROW['holds'].items():
        if only and n not in only: continue
        R, rep = H.solve(h); print(n, json.dumps(rep), flush=True)
        for S, c in h.get('fingers', {}).items(): fingers(g, R, c, S)
        ts, Q, _ = p.sample(n)
        for name, i in g.id.items():
            if name in p.id and not name.startswith(('weapon', 'gun', 'hat')): p.write_rot(n, p.id[name], ts, np.repeat(R[i][None], len(ts), 0))
    p.save(pout)
