"""Mixamo clips put onto Santa's body: python3 clips.py <santa plain.glb> <folder with clips> <out.glb> name=File[#clip in it][:loop, hold or floor] ...
hold = the first frame held for three seconds, with a small breath. floor = he rolls on the ground: his lowest point (back, belly, boots) lies on it in every frame. Prints for looping steps how fast they walk on his legs and where the left foot passes under him (for WHO in body.js).
Plain = after `gltf-transform copy`. Every bone turns in the world as it does on the Mixamo figure, hips scaled to his short legs, every frame kept. ARMS=1 also solves the arms out of the belly with tools/stocky (slow, half the frames; Dec 24: made his arms twitch, only for ?fix=arms). Wandering taken out (moving is moves.js's job)."""
import sys, os, json, re, numpy as np
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1'); R0 = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'); sys.path.insert(0, os.path.join(R0, 'tools/stocky'))
from solve import *; from multiprocessing import Pool
SRC, DIR, OUT = sys.argv[1:4]; ARMS = os.environ.get('ARMS') == '1'; SOFT = float(os.environ.get('SOFT', 1.5)); STAY = float(os.environ.get('STAY', 5)); JOBS = [(a.split('=')[0], *(a.split('=')[1].split(':') + [''])[:2]) for a in sys.argv[4:]]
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
def one(job):
    name, f, loop = job; f, _, cn = f.partition('#'); s = Glb(os.path.join(DIR, f + '.glb')); s.S[:] = np.where(s.S < .5, s.S, 1.); cn = cn or next(iter(s.clips())); ts, R, T = s.sample(cn);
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
    if loop == 'hold': breathe(L, ts)
    h, hs = g.id['Hips'], s.id['Hips']; leg = lambda P, I: np.linalg.norm(P[0, I['LeftUpLeg']] - P[0, I['LeftLeg']]) + np.linalg.norm(P[0, I['LeftLeg']] - P[0, I['LeftFoot']]); sc = leg(q0, g.id) / leg(p0, s.id); d = WT[:, hs] - p0[0, hs]; trav = d[-1] - d[0]
    for a in (0, 2): d[:, a] -= np.linspace(0, trav[a], F); d[:, a] -= d[:, a].mean()
    pos = q0[0, h] + d * sc; TT[:, h] = pos if g.par[h] < 0 else qrot(qinv(t0[0, g.par[h]]), pos - q0[0, g.par[h]])
    # his boots on the ground: the lower ankle never sinks, on average it touches
    def low(): _, wt = g.fk(L, TT); return np.minimum(wt[:, g.id['LeftToeBase'], 1], wt[:, g.id['RightToeBase'], 1]), wt
    lo, _ = low(); toe = min(q0[0, g.id['LeftToeBase'], 1], q0[0, g.id['RightToeBase'], 1]); up = np.array([0, 1., 0]) * (toe - np.percentile(lo, 15)); TT[:, h] += up if g.par[h] < 0 else qrot(qinv(t0[0, g.par[h]]), up)
    if loop == 'floor': floor(L, TT)
    if not ARMS: calm(L, loop); L, out = wide(L, TT)
    if not ARMS: return name, ts, L, TT, round(float(np.linalg.norm(trav * sc)), 2), {k: v for k, v in rep.items() if v > 12}, f';  arms out {out} deg, {fps:.0f} fps, ground speed / left foot under him / share down {pace(L, TT, ts)}'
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
