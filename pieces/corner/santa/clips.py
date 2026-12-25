"""Mixamo clips put onto Santa's body: python3 clips.py <santa plain.glb> <folder with clips> <out.glb> name=File[#clip in it][:loop, hold, floor or step/metres a cycle/cycles/longest way a foot is down] ...
hold = the first frame held for three seconds, with a small breath. floor = he rolls on the ground: his lowest point (back, belly, boots) lies on it in every frame. Prints for looping steps how fast they walk on his legs and where the left foot passes under him (for WHO in body.js).
Plain = after `gltf-transform copy`. Every bone turns in the world as it does on the Mixamo figure, hips scaled to his short legs, every frame kept. ARMS=1 also solves the arms out of the belly with tools/stocky (slow, half the frames; Dec 24: made his arms twitch, only for ?fix=arms). Wandering taken out (moving is moves.js's job)."""
import sys, os, json, re, numpy as np
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1'); R0 = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'); sys.path.insert(0, os.path.join(R0, 'tools/stocky'))
from solve import *; from multiprocessing import Pool
SRC, DIR, OUT = sys.argv[1:4]; ARMS = os.environ.get('ARMS') == '1'; HANDS = os.environ.get('HANDS') == '1'; SOFT = float(os.environ.get('SOFT', 1.5)); STAY = float(os.environ.get('STAY', 5)); STRAIGHT = float(os.environ.get('STRAIGHT', .97)); FOLD = float(os.environ.get('FOLD', .42)); JOBS = [(a.split('=')[0], *(a.split('=')[1].split(':') + [''])[:2]) for a in sys.argv[4:]]
LIMB = {'Arm': 'ForeArm', 'ForeArm': 'Hand', 'UpLeg': 'Leg', 'Leg': 'Foot'}
def start():
    global g, A; g = Glb(SRC); g.skin(); A = Arms(g, Body(g))
def calm(L, loop):
    """Mixamo's own one-frame jerks in arms and fingers, smoothed once, about a frame and a half wide"""
    for i, n in enumerate(g.names):
        if re.search('(Left|Right)(Shoulder|Arm|ForeArm|Hand)', n) and n.startswith('mixamorig_'):
            q = L[:, i].copy()
            for k in range(1, len(q)):
                if (q[k] * q[k - 1]).sum() < 0: q[k] = -q[k]
            if loop == 'loop' and (q[0] * q[-1]).sum() > .999: q = np.concatenate([smooth_t(q[:-1], True, SOFT), q[:1]]); q[-1] = q[0]
            else: q = smooth_t(q, False, SOFT)
            L[:, i] = qnorm(q)
# HANDS=1: fingers as hinges. A finger only closes (about its own -X, measured on santa3 and the elf), never backwards, no twist; how far comes from the clip. The thumb's axis is another one than Mixamo's, so it follows the four fingers instead.
# Empty hands half closed: EASY = clips where he holds nothing and nothing happens to him, how far: index to little finger, first to third joint. In all others (falls, throws, blows) the clip decides.
EASY = re.compile('calm|walk|jog|legs_|di\\d|dwalk|drun|djog|breath|dwarf|sad|sigh|dis$|owalk|swalk'); EASE = {'Index': (.44, .58, .36), 'Middle': (.46, .60, .38), 'Ring': (.52, .62, .40), 'Pinky': (.60, .65, .42)}; THUMB = (.05, .22, .25); SHUT = (.05, .32, .34)
# clips in which the right hand holds something all the time: fingers and thumb round it
HELD = {'swig': ((.62, .80, .50), (.25, .42, .40))}
def hands(L, name):
    r = .85 if EASY.match(name) else 0.; k = 1.25 if re.match('jog|legs_|drun|djog', name) else 1.
    for S in ('Left', 'Right'):
        shut = np.zeros(len(L))
        for f, e in EASE.items():
            for q in range(3):
                i = g.id.get(f'{S}Hand{f}{q + 1}')
                if i is None: continue
                d = qmul(qinv(g.R[i])[None], L[:, i]); d = d * np.where(d[:, 3:] < 0, -1, 1); c = np.clip(-2 * np.arctan2(d[:, 0], d[:, 3]), .06, 1.6); c = c * (1 - r) + e[q] * k * r; c = c * 0 + HELD[name][0][q] if S == 'Right' and name in HELD else c; shut += c / 12; L[:, i] = qmul(np.repeat(g.R[None, i], len(L), 0), rotvec(np.stack([-c, c * 0, c * 0], 1)))
        for q in range(3):
            i = g.id.get(f'{S}HandThumb{q + 1}')
            if i is not None: c = THUMB[q] + (SHUT[q] - THUMB[q]) * np.clip((shut - .5) / .6, 0, 1); c = c * 0 + HELD[name][1][q] if S == 'Right' and name in HELD else c; L[:, i] = qmul(np.repeat(g.R[None, i], len(L), 0), rotvec(np.stack([-c, c * 0, c * 0], 1)))
def wide(L, TT):
    """The clips were made on a slim man. His arms hang further out by ONE angle for the whole clip (upper arm and forearm, each side), the smallest that keeps them out of his belly as well as one angle can. The same in every frame, so it cannot make them jerk."""
    from scipy.optimize import least_squares
    k = np.unique(np.linspace(0, len(L) - 1, 40).astype(int)); R, T = L[k], TT[k]; out = {}
    for S in ('Left', 'Right'):
        a, f = g.id[S + 'Arm'], g.id[S + 'ForeArm']; pts = np.concatenate([A.pts[S, 'ForeArm'], A.pts[S, 'Hand']]); h = g.id[S + 'Hand']
        def put(x, R): R = R.copy(); R[:, a] = qmul(rotvec(x[None, :3]), R[:, a]); R[:, f] = qmul(rotvec(x[None, 3:]), R[:, f]); return R
        def cost(x):
            Q = put(x, R); WR, WT = g.fk(Q, T); d, _ = A.B.depth(A.B.skinned(pts, WR, WT), WR, WT); u = WT[:, f] - WT[:, a]; v = WT[:, h] - WT[:, f]; c = (u * v).sum(1) / np.linalg.norm(u, axis=1) / np.linalg.norm(v, axis=1); flex = np.degrees(np.arccos(np.clip(c, -1, 1)))
            return np.concatenate([(np.maximum(0, d + .01) * 10).ravel(), x * STAY, np.maximum(0, flex - 140) * .05])
        x = least_squares(cost, np.zeros(6), diff_step=1e-2, max_nfev=25).x if STAY else np.zeros(6); L = put(x, L); out[S] = [round(float(np.degrees(np.linalg.norm(x[i:i + 3])))) for i in (0, 3)]
    return L, out
def breathe(L, ts):
    w = .5 - .5 * np.cos(2 * np.pi * ts / ts[-1]); WR, _ = g.fk(L, np.repeat(g.T[None], len(L), 0))
    for n, ax, deg in (('Spine1', 0, -1.), ('Spine2', 0, -1.2), ('Neck', 0, 1.9), ('LeftArm', 2, 1.5), ('RightArm', 2, -1.5)):
        i = g.id[n]; pw = WR[:, g.par[i]]; a = np.zeros((len(L), 3)); a[:, ax] = np.radians(deg) * w; L[:, i] = qmul(qmul(qmul(qinv(pw), rotvec(a)), pw), L[:, i])
def pace(L, TT, ts):
    """metres a second over the ground: how fast a foot that is down goes back under him; and when the left foot passes under the hips"""
    _, wt = g.fk(L, TT); f = wt[:, [g.id['LeftToeBase'], g.id['RightToeBase']]]; v = -np.gradient(f[..., 2], ts, axis=0); low = f[..., 1] < f[..., 1].min(0) + .035; m = low & (v > 0); z = f[:, 0, 2] - wt[:, g.id['Hips'], 2] - (g.fk(g.R[None], g.T[None])[1][0, g.id['LeftToeBase'], 2] - g.T[g.id['Hips'], 2]) * 0; c = [k for k in range(1, len(ts)) if z[k - 1] > z.mean() >= z[k] and low[k, 0]]
    return round(float(np.median(v[m])), 2) if m.any() else 0, [round(float(ts[k] / ts[-1]), 3) for k in c], round(float(low.mean()), 2)
def floor(L, TT):
    P, J, Wt, _ = g.skin(); hat = (Wt * np.array(['hat' in n for n in g.names])[J]).sum(1); k = np.where(hat < .05)[0][::3]; y = A.B.skinned(k, *g.fk(L, TT))[..., 1].min(1); d = smooth_t(-y, False, 1.2); h = g.id['Hips']
    TT[:, h] += (np.array([0, 1., 0]) * d[:, None]) if g.par[h] < 0 else qrot(qinv(g.fk(g.R[None], g.T[None])[0][0, g.par[h]]), np.array([0, 1., 0]) * d[:, None])
def lift(TT, y):
    h = g.id['Hips']; up = np.array([0, 1., 0]) * y[:, None]; TT[:, h] += up if g.par[h] < 0 else qrot(qinv(g.fk(g.R[None], g.T[None])[0][0, g.par[h]]), up)
def plant(L, TT, ts, down, o):
    """Steps for his short legs and big boots. down[f, 2] = the Mixamo figure's foot is on the ground. While a foot carries him its sole lies ON the ground and goes back at exactly the speed of the road (o: metres a step cycle, cycles in the clip, longest way a foot stays down); in the air it flies as in the clip, led over from one footprint to the next.
    Legs solved here once, feet keep their angle. A knee points where hip and foot point; the clip only has a say where the leg is well bent: nearly straight its side is chance, and it flipped behind the leg and back (Colin, Dec 25: "his knees pop"). STRAIGHT = how long a leg may get, part of its full length: the last few hundredths turn the knee by many degrees for a few millimetres of the foot."""
    from scipy.ndimage import gaussian_filter1d as ga, maximum_filter1d as mx
    from scipy.spatial.transform import Rotation, Slerp
    ts = ts - ts[0]; D = ts[-1]; n = int(round(D * 60)); t = np.arange(n + 1) / n * D; L = np.stack([Slerp(ts, Rotation.from_quat(L[:, i]))(np.minimum(t, D)).as_quat() for i in range(L.shape[1])], 1); TT = np.stack([[np.interp(t, ts, TT[:, i, a]) for a in range(3)] for i in range(TT.shape[1])]).transpose(2, 0, 1); L[-1] = L[0]; TT[-1] = TT[0]
    step, cyc, most, high = (list(o) + [.045])[:4]; V = step * cyc / D; dt = D / n; P, J, W, _ = g.skin(); W0, X0 = g.fk(L[:n], TT[:n]); k = np.arange(n); sm = lambda x, s: ga(x, s, mode='wrap'); fix = []; info = []
    for q, S in enumerate(('Left', 'Right')):
        w = sum((W * (J == g.id[S + x])).sum(1) for x in ('Foot', 'ToeBase')); so = np.where((w > .5) & (P[:, 1] < .05))[0]; y = A.B.skinned(so, W0, X0)[..., 1].min(1); toe = X0[:, g.id[S + 'ToeBase']]; on = np.interp(t[:n], ts, down[:, q].astype(float)) > .5; runs = []
        if on.all() or not on.any(): raise SystemExit('no steps in ' + S)
        z = int(np.where(~on)[0][0]); u = np.roll(on, -z); a = 0
        while a < n:
            if not u[a]: a += 1; continue
            b = a
            while b < n and u[b:b + 4].any(): b += 1
            runs.append((a + z, b - 1 + z)); a = b
        runs = [x for x in runs if x[1] - x[0] > .07 / dt]; m = int(most / V / dt); near = X0[:, g.id['Hips'], 2]; F = np.full((n, 3), np.nan); carry = np.zeros(n, bool)
        for a, b in runs:
            if b - a > m:
                # the part of the step in which the foot is under him
                c = min(range(a + m // 2, b - m // 2 + 1), key=lambda i: abs(toe[i % n, 2] - near[i % n] - .02)); a, b = c - m // 2, c + m // 2
            i = np.arange(a, b + 1); j = i % n; mid = (a + b) / 2; F[j, 2] = toe[j, 2].mean() - V * (i - mid) * dt - toe[j, 2]; F[j, 0] = toe[j, 0].mean() - toe[j, 0]; F[j, 1] = -y[j]; carry[j] = True; info.append(round((b - a) * dt * V, 2))
        ok = np.where(carry)[0]; O = np.zeros((n, 3)); up_ = np.zeros(n)
        for i in k:
            if carry[i]: O[i] = F[i]; continue
            a = max([x - n for x in ok] + [x for x in ok if x < i], key=lambda x: x if x < i else -1e9); b = min([x for x in ok if x > i] + [x + n for x in ok]); f = (i - a) / (b - a); up_[i] = high * np.sin(np.pi * f) ** .6; f = f * f * (3 - 2 * f); O[i] = F[a % n] * (1 - f) + F[b % n] * f
        free = ~carry; O[free, 1] = np.maximum(O[free, 1], up_[free] - y[free]); O[free] = np.stack([sm(O[:, a], 1.3) for a in range(3)], 1)[free]; fix.append((S, O, carry))
    # his hips: as much higher or lower as the carrying foot asks for, slowly; then low enough that the legs reach
    num = sum(np.where(c, O[:, 1], 0) for _, O, c in fix); den = sum(c.astype(float) for *_, c in fix); s0 = .07 * n / cyc; hy = sm(num, s0) / np.maximum(sm(den, s0), 1e-3); X = X0.copy(); reach = []
    for S, O, _ in fix:
        u, f, a = (g.id[S + x] for x in ('UpLeg', 'Leg', 'Foot')); ll = np.linalg.norm(X0[0, f] - X0[0, u]) + np.linalg.norm(X0[0, a] - X0[0, f]); g_ = X0[:, a] + O; h = X0[:, u] + [0, 1, 0] * hy[:, None]; flat = np.hypot(g_[:, 0] - h[:, 0], g_[:, 2] - h[:, 2]); top = g_[:, 1] + np.sqrt(np.maximum((ll * STRAIGHT) ** 2 - flat ** 2, .01)); reach.append(np.maximum(0, h[:, 1] - top))
    need = np.max(reach, 0); w = max(3, int(n / cyc * .08)); hy = hy - sm(mx(need, 2 * w + 1, mode='wrap'), w * .6); lift(TT, np.r_[hy, hy[0]]); X = X0 + [0, 1, 0] * hy[:, None, None]
    for S, O, _ in fix:
        u, f, a = (g.id[S + x] for x in ('UpLeg', 'Leg', 'Foot')); goal = X0[:, a] + O; la, lb = np.linalg.norm(X0[0, f] - X0[0, u]), np.linalg.norm(X0[0, a] - X0[0, f]); full = la + lb; d = goal - X[:, u]
        # on short legs a heel thrown up meets the hip, and the knee whirls round: such a foot stays lower
        dn, tight = -d[:, 1], np.sqrt(np.maximum((FOLD * full) ** 2 - d[:, 0] ** 2 - d[:, 2] ** 2, 0)); so_ = .05 * full; lower = tight + so_ * np.logaddexp(0, (dn - tight) / so_) - dn; d[:, 1] -= sm(lower * np.clip(tight / (.3 * FOLD * full), 0, 1), 1.); goal = X[:, u] + d; l = np.linalg.norm(d, axis=1); s_ = STRAIGHT - .03; l = np.where(l > full * s_, full * (s_ + .045 * (1 - np.exp(-(l / full - s_) / .045))), l); d /= np.linalg.norm(d, axis=1)[:, None]; e = X0[:, f] - X0[:, u]; old = X0[:, a] - X0[:, u]; sd = e - d * (e * d).sum(1)[:, None]; bent = np.linalg.norm(sd, axis=1) / la; sd /= np.maximum(bent * la, 1e-6)[:, None]
        # where hip and foot point, square to the leg: up when the leg is held out in front, down when the shin is thrown back
        fw = X0[:, g.id[S + 'ToeBase']] - X0[:, a]; fw[:, 1] = 0; fw /= np.maximum(np.linalg.norm(fw, axis=1), 1e-6)[:, None]; fw = fw * .5 * np.clip(fw[:, 2:] * 2, 0, 1) + [0, 0, 1]; fw = np.stack([sm(fw[:, i], 2.) for i in range(3)], 1); pole = np.cross(d, np.cross([0, 1, 0], fw)); pole /= np.linalg.norm(pole, axis=1)[:, None]
        w_ = np.clip((bent - .25) / .3, 0, 1) * np.clip((sd * pole).sum(1) * 2 - .6, 0, 1); w_ = (w_ * w_ * (3 - 2 * w_))[:, None]; sd = pole * (1 - w_) + sd * w_; sd = np.stack([sm(sd[:, i], 1.5) for i in range(3)], 1); sd -= d * (sd * d).sum(1)[:, None]; sd /= np.linalg.norm(sd, axis=1)[:, None]
        c = (la * la + l * l - lb * lb) / (2 * la * l); knee = X[:, u] + d * (la * c)[:, None] + sd * (la * np.sqrt(np.maximum(0, 1 - c * c)))[:, None]; foot = X[:, u] + d * l[:, None]; w1 = qmul(qbetween(e, knee - X[:, u]), W0[:, u]); w2 = qmul(qbetween(X0[:, a] - X0[:, f], foot - knee), W0[:, f]); up = W0[:, g.par[u]]
        for i, v in ((u, qmul(qinv(up), w1)), (f, qmul(qinv(w1), w2)), (a, qmul(qinv(w2), W0[:, a]))): L[:n, i] = qnorm(v); L[-1, i] = L[0, i]
    left = next(c for S, _, c in fix if S == 'Left'); zz = X0[:, g.id['LeftToeBase'], 2] - X0[:, g.id['Hips'], 2] + fix[0][1][:, 2]; under = [round(i / n, 3) for i in k if left[i] and zz[i - 1] > .02 >= zz[i]]
    return L, TT, t, f'STEPS {V:.2f} m/s at normal pace, {step} m a cycle, feet down over {info} m, left foot under him {under}, hips moved {hy.min() * 100:.0f}..{hy.max() * 100:.0f} cm'
def one(job):
    name, f, loop = job; how = loop.split('/'); loop = how[0]; f, _, cn = f.partition('#'); s = Glb(os.path.join(DIR, f + '.glb')); s.S[:] = np.where(s.S < .5, s.S, 1.); cn = cn or next(iter(s.clips())); ts, R, T = s.sample(cn);
    if loop == 'part': a, b = [int(np.abs(ts - float(v)).argmin()) for v in how[1:3]]; R = R[a:b + 1]; T = T[a:b + 1]; ts = ts[a:b + 1] - ts[a]; loop = 'once'
    if loop == 'cut':
        # a piece out of a long clip, from:to:blend in seconds, closed to a loop: its end melts into what came just before its beginning
        a, b, x = [int(np.abs(ts - v).argmin()) for v in (float(how[1]), float(how[2]), float(how[3]))]; k = (np.arange(x) + 1)[:, None, None] / (x + 1); k = k * k * (3 - 2 * k); r, q = R[a:b].copy(), T[a:b].copy(); r[-x:] = slerp(r[-x:], R[a - x:a], k); q[-x:] = q[-x:] * (1 - k) + T[a - x:a] * k; R = np.r_[r, r[:1]]; T = np.r_[q, q[:1]]; ts = np.arange(len(R)) * (ts[1] - ts[0]); loop = 'loop'
    if loop == 'hold': ts = np.arange(91) / 30; R = np.repeat(R[:1], 91, 0); T = np.repeat(T[:1], 91, 0)
    fps = (len(ts) - 1) / ts[-1]
    if ARMS and len(ts) > 40: k = np.unique(np.r_[np.arange(0, len(ts), 2), len(ts) - 1]); ts, R, T = ts[k], R[k], T[k]
    WR, WT = s.fk(R, T); w0, p0 = s.fk(s.R[None], s.T[None]); t0, q0 = g.fk(g.R[None], g.T[None]); F = len(ts); L = np.repeat(g.R[None], F, 0); TT = np.repeat(g.T[None], F, 0); W = {}; rep = {}
    for i in g.order:
        n = g.names[i].replace('mixamorig_', ''); par = g.par[i]; pw = W[par] if par >= 0 else np.tile([0, 0, 0, 1.], (F, 1))
        if n in s.id and g.names[i].startswith('mixamorig_'):
            j = s.id[n]; al = np.array([0, 0, 0, 1.]); base = re.sub('^(Left|Right)', '', n)
            if base in LIMB:
                c = n.replace(base, LIMB[base]); a = q0[0, g.id[c]] - q0[0, i]; b = p0[0, s.id[c]] - p0[0, j]; al = qbetween(a[None], b[None])[0]; rep[n] = round(float(np.degrees(2 * np.arccos(np.clip(abs(al[3]), 0, 1)))))
            W[i] = qnorm(qmul(qmul(WR[:, j], qinv(w0[0, j])[None]), qmul(al, t0[0, i])[None])); L[:, i] = qmul(qinv(pw), W[i])
        else: W[i] = qmul(pw, L[:, i])
    if HANDS: hands(L, name)
    if loop == 'hold': breathe(L, ts)
    h, hs = g.id['Hips'], s.id['Hips']; leg = lambda P, I: np.linalg.norm(P[0, I['LeftUpLeg']] - P[0, I['LeftLeg']]) + np.linalg.norm(P[0, I['LeftLeg']] - P[0, I['LeftFoot']]); sc = leg(q0, g.id) / leg(p0, s.id); d = WT[:, hs] - p0[0, hs]; trav = d[-1] - d[0]
    for a in (0, 2): d[:, a] -= np.linspace(0, trav[a], F); d[:, a] -= d[:, a].mean()
    pos = q0[0, h] + d * sc; TT[:, h] = pos if g.par[h] < 0 else qrot(qinv(t0[0, g.par[h]]), pos - q0[0, g.par[h]])
    # his boots on the ground: the lower ankle never sinks, on average it touches
    def low(): _, wt = g.fk(L, TT); return np.minimum(wt[:, g.id['LeftToeBase'], 1], wt[:, g.id['RightToeBase'], 1]), wt
    lo, _ = low(); toe = min(q0[0, g.id['LeftToeBase'], 1], q0[0, g.id['RightToeBase'], 1]); up = np.array([0, 1., 0]) * (toe - np.percentile(lo, 15)); TT[:, h] += up if g.par[h] < 0 else qrot(qinv(t0[0, g.par[h]]), up)
    steps = ''
    if loop == 'step':
        rel = np.stack([np.minimum(WT[:, s.id[S + 'Foot'], 1] - p0[0, s.id[S + 'Foot'], 1], WT[:, s.id[S + 'ToeBase'], 1] - p0[0, s.id[S + 'ToeBase'], 1]) for S in ('Left', 'Right')], 1) * sc; back = np.stack([-np.gradient(WT[:, s.id[S + 'ToeBase'], 2]) for S in ('Left', 'Right')], 1) > 0; loop = 'loop'; L, TT, ts, steps = plant(L, TT, ts, (rel < np.percentile(rel, 5) + .035) & back, [float(x) for x in how[1:]]); F = len(ts); fps = (F - 1) / ts[-1]
    if loop == 'floor': floor(L, TT)
    if not ARMS: calm(L, loop); L, out = wide(L, TT)
    if not ARMS: return name, ts, L, TT, round(float(np.linalg.norm(trav * sc)), 2), {k: v for k, v in rep.items() if v > 12}, f';  arms out {out} deg, {fps:.0f} fps, ground speed / left foot under him / share down {pace(L, TT, ts)} {steps}'
    Rn, r = solve_clip(g, A, ts, L, TT, {'spine': 22, 'loop': bool(loop)}); return name, ts, Rn, TT, round(float(np.linalg.norm(trav * sc)), 2), {k: v for k, v in rep.items() if v > 12}, r.get('left_cm')
if __name__ == '__main__':
    start(); g.j.setdefault('animations', [])
    with Pool(4, start) as p:
        for name, ts, R, T, tr, rep, left in p.imap_unordered(one, JOBS):
            g.j['animations'] = [a for a in g.j['animations'] if a['name'] != name]; g.j['animations'].append({'name': name, 'channels': [], 'samplers': []})
            for i, n in enumerate(g.names):
                if n.startswith('mixamorig_') and not re.search('_End$|(Thumb|Index|Middle|Ring|Pinky)4', n): g.write_rot(name, i, ts, R[:, i])
            a = g.clips()[name]; h = g.id['Hips']; ti = a['samplers'][0]['input']; g.j['accessors'].append({'componentType': 5126, 'type': 'VEC3', 'count': len(ts), 'bufferView': 0}); g.put(len(g.j['accessors']) - 1, T[:, h]); a['samplers'].append({'input': ti, 'output': len(g.j['accessors']) - 1, 'interpolation': 'LINEAR'}); a['channels'].append({'sampler': len(a['samplers']) - 1, 'target': {'node': h, 'path': 'translation'}})
            print(f'{name:12s} {ts[-1]:.2f} s, travelled {tr} m, rest pose differs {rep}, deepest point of the arms left inside {left} cm', flush=True)
    g.save(OUT)
