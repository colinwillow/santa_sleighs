"""KEEP THE ARMS OUTSIDE HIM: for every frame of a clip, the smallest change of both arms (upper arm, forearm, the hand's own tilt) that puts hands, forearms and upper arms outside the collision body,
smooth over time, elbows inside human limits, and with the two hands kept together wherever the clip has them together (a sword handle, a rifle).
    solve_clip(g, B, name, o) -> {node: new local rotations}, report"""
from body import *
def fps_pick(P, k):
    i = [int(P[:, 1].argmin())]; d = np.full(len(P), 9.)
    while len(i) < min(k, len(P)): d = np.minimum(d, np.linalg.norm(P - P[i[-1]], axis=1)); i.append(int(d.argmax()))
    return np.array(i)
class Arms:
    SEG = [('Arm', 'upper', 7), ('ForeArm', 'fore', 11), ('Hand', 'hand', 15)]
    def __init__(s, g, B):
        s.g, s.B = g, B; s.pts = {(S, n): (lambda a: a[fps_pick(B.P[a], k)])(B.arm_points(S, p, 1)) for S in ('Left', 'Right') for n, p, k in s.SEG}
def lim(a, m):
    """soft limit of an angle"""
    return np.where(np.abs(a) < m * .6, a, np.sign(a) * (m * .6 + m * .4 * np.tanh((np.abs(a) - m * .6) / (m * .4))))
def torso(g, R, o):
    """a barrel does not fold: the spine joints' bend is softly limited (deg per joint)"""
    if not o.get('spine'): return R
    R = R.copy()
    for n in ('Spine', 'Spine1', 'Spine2'):
        i = g.id[n]; d = qnorm(qmul(R[:, i], qinv(g.R[i])[None])); d = np.where(d[:, 3:4] < 0, -d, d); v = np.linalg.norm(d[:, :3], axis=1, keepdims=True); a = 2 * np.arctan2(v, d[:, 3:4]); k = lim(a, np.radians(o['spine'])); R[:, i] = qmul(np.concatenate([d[:, :3] / np.maximum(v, 1e-9) * np.sin(k / 2), np.cos(k / 2)], 1), np.repeat(g.R[i][None], len(R), 0))
    return R
def smooth_t(x, loop, s):
    from scipy.ndimage import gaussian_filter1d; return gaussian_filter1d(x, s, axis=0, mode='wrap' if loop else 'nearest')
def solve_clip(g, A, ts, R, T, o, iters=26):
    B = A.B; loop = o.get('loop', False); R0 = R; R = torso(g, R, o); WR, WT = g.fk(R, T); F = len(ts); id = g.id; margin = o.get('margin', .012); sides = ('Left', 'Right'); seg = {}; base = {}
    for S in sides:
        for n, _, k in A.SEG: b = id[S + n]; p = B.skinned(A.pts[S, n], WR, WT); seg[S, n] = qrot(qinv(WR[:, b])[:, None], p - WT[:, b][:, None])
        base[S] = {n: (WR[:, id[S + n]], WT[:, id[S + n]]) for n in ('Arm', 'ForeArm', 'Hand')}
    fold = {S: qrot(qinv(base[S]['Arm'][0]), base[S]['ForeArm'][1] - base[S]['Arm'][1]) for S in sides}; hoff = {S: qrot(qinv(base[S]['ForeArm'][0]), base[S]['Hand'][1] - base[S]['ForeArm'][1]) for S in sides}
    H0 = {S: base[S]['Hand'][1] for S in sides}; gap = H0['Left'] - H0['Right']; near = np.clip((o.get('pair', .34) - np.linalg.norm(gap, axis=1)) / .1, 0, 1) if o.get('pair', .34) else np.zeros(F); near = smooth_t(near, loop, 1.5) if F > 3 else near
    def pose(S, x):
        """x [F, 8]: turn of the upper arm (3), of the forearm (3), of the hand against the world it had (2 used of 3)"""
        q0, p0 = base[S]['Arm']; qa = qmul(rotvec(x[:, :3]), q0); E = p0 + qrot(qa, fold[S]); qf = qmul(rotvec(x[:, 3:6]), qmul(rotvec(x[:, :3]), base[S]['ForeArm'][0])); H = E + qrot(qf, hoff[S]); qh = qmul(rotvec(x[:, 6:9]), base[S]['Hand'][0]); return qa, p0, qf, E, qh, H
    lam_s, lam_p = o.get('smooth', 6.), o.get('stay', .10); pw = o.get('push', 14.)
    def res(S, x):
        qa, p0, qf, E, qh, H = pose(S, x); P = np.concatenate([p0[:, None] + qrot(qa[:, None], seg[S, 'Arm']), E[:, None] + qrot(qf[:, None], seg[S, 'ForeArm']), H[:, None] + qrot(qh[:, None], seg[S, 'Hand'])], 1)
        d, _ = B.depth(P, WR, WT); nu = seg[S, 'Arm'].shape[1]; m = np.full(P.shape[1], margin); m[:nu] = -.012; pen = np.maximum(0, d + m) * pw
        fa = qrot(qf, np.broadcast_to(hoff[S], E.shape)); ua = E - p0; c = (fa * ua).sum(1) / (np.linalg.norm(fa, axis=1) * np.linalg.norm(ua, axis=1)); flex = np.degrees(np.arccos(np.clip(c, -1, 1))); lm = np.maximum(0, flex - 140) * .05
        # the wrist: the hand may not bend further off the forearm than it did, plus a little
        rel = qmul(qinv(qf), qh); r0 = qmul(qinv(base[S]['ForeArm'][0]), base[S]['Hand'][0]); ang = 2 * np.arccos(np.clip(np.abs((rel * r0).sum(1)), 0, 1)); wr = np.maximum(0, ang - .5) * .8
        return np.concatenate([pen, x[:, :6] * lam_p, x[:, 6:9] * o.get('hand', .3), (H - H0[S]) * o.get('keep', .35), lm[:, None], wr[:, None]], 1), H, d
    X = {S: np.zeros((F, 9)) for S in sides}; eps = 2e-3
    D2 = np.zeros((F, F)); I = np.arange(F)
    if F > 3:
        for a in I:
            if loop: D2[a, a] -= 2; D2[a, (a - 1) % F] += 1; D2[a, (a + 1) % F] += 1
            elif 0 < a < F - 1: D2[a, [a - 1, a, a + 1]] = [1, -2, 1]
            else: D2[a, a] = 1; D2[a, 1 if a == 0 else F - 2] = -1
    fps = (F - 1) / max(ts[-1], 1e-3) if F > 1 else 30; SM = (D2.T @ D2) * lam_s * (fps / 30) ** 2; mu = .02
    for it in range(iters):
        for S in sides:
            O = 'Right' if S == 'Left' else 'Left'; x = X[S]; r, H, _ = res(S, x); Hq = pose(O, X[O])[5]; want = gap * (1 if S == 'Left' else -1); pr = (H - Hq - want) * near[:, None] * o.get('pairw', 3.); r = np.concatenate([r, pr], 1); Jc = np.zeros((*r.shape, 9))
            for k in range(9): y = x.copy(); y[:, k] += eps; r2, H2, _ = res(S, y); Jc[:, :, k] = (np.concatenate([r2, (H2 - Hq - want) * near[:, None] * o.get('pairw', 3.)], 1) - r) / eps
            A_ = np.einsum('fra,frb->fab', Jc, Jc); b = np.einsum('fra,fr->fa', Jc, r)
            # one big linear system: every frame's 9 numbers + the smoothness between frames
            n = F * 9; M = np.zeros((n, n)); 
            for f in I: M[f * 9:f * 9 + 9, f * 9:f * 9 + 9] = A_[f] + np.eye(9) * mu
            for k in range(9): M[k::9, k::9] += SM * .01
            rhs = -(b + .01 * SM @ x).ravel(); dx = np.linalg.solve(M, rhs).reshape(F, 9); m = np.abs(dx).max(1, keepdims=True); X[S] = x + dx * np.minimum(1, .25 / np.maximum(m, 1e-9))
        if max(np.abs(dx).max(), 0) < 2e-3 and it > 6: break
    out = {}; Rn = R.copy(); deep = 0
    for S in sides:
        qa, p0, qf, E, qh, H = pose(S, X[S]); sh = WR[:, g.par[id[S + 'Arm']]]; Rn[:, id[S + 'Arm']] = qmul(qinv(sh), qa); Rn[:, id[S + 'ForeArm']] = qmul(qinv(qa), qf); Rn[:, id[S + 'Hand']] = qmul(qinv(qf), qh); deep = max(deep, res(S, X[S])[2][:, A.pts[S, 'Arm'].size:].max())
    return Rn, dict(left_cm=deep * 100, turn=float(np.degrees(max(np.abs(X[S]).max() for S in sides))), it=it + 1)
