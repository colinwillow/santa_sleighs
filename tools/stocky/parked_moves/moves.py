"""HIS OWN WAY OF MOVING: clips made from scratch for a short, round, strong body (no donor clip). Every pose = hips, spine, head, two feet, two hands; legs and arms are solved to his real bone lengths,
planted feet stand on the street, a body that rolls or lies touches the ground with its own skin. solve.py then keeps the arms out of the belly.
    python moves.py santa in_plain.glb out_plain.glb        writes own_<clip> next to the old clips (07h_stocky picks which one plays)
x = his left, y = up, z = forward. Angles in degrees: pitch + = leans forward, roll + = leans to his left, yaw + = turns to his left."""
import sys, os, json
os.environ.setdefault('OPENBLAS_NUM_THREADS', '4'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from solve import *
FPS = 30; rad = np.radians; V = lambda *a: np.array(a, float)
def rot(pitch=0, yaw=0, roll=0): return qmul(qmul(rotvec(V(0, rad(yaw), 0)), rotvec(V(rad(pitch), 0, 0))), rotvec(V(0, 0, -rad(roll))))
def ease(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def track(t, *keys):
    """a value over time from (time, value) keys, soft at each key"""
    for (a, x), (b, y) in zip(keys, keys[1:]):
        if t < b: return np.asarray(x, float) + (np.asarray(y, float) - np.asarray(x, float)) * ease((t - a) / (b - a))
    return np.asarray(keys[-1][1], float)
def basis(d, h):
    """rotation whose columns are d, the hinge h (made square to d) and their cross"""
    d = d / np.linalg.norm(d); h = h - d * (h @ d); h = h / np.linalg.norm(h); return np.stack([d, h, np.cross(d, h)], 1)
def m2q(m):
    from scipy.spatial.transform import Rotation; return Rotation.from_matrix(m).as_quat()
class Rig:
    def __init__(s, g):
        s.g = g; WR, WT = g.fk(g.R[None], g.T[None]); s.wr, s.wt = WR[0], WT[0]; s.id = g.id; P, J, W, F = g.skin(); s.P, s.J, s.W = P, J, W
        nm = [g.names[d].replace('mixamorig_', '') for d in J[np.arange(len(P)), W.argmax(1)]]; s.foot = {S: P[[n.startswith(S + 'Foot') or n.startswith(S + 'Toe') for n in nm]] - s.wt[g.id[S + 'Foot']] for S in ('Left', 'Right')}
        s.skinpts = np.array([i for i, n in enumerate(nm) if not re.match('hat|weapon|.*(Hand|Arm)', n)])[::5]; s.body = Body(g)
        # closed fists and the wrist's rest from his own calm clip
        _, R, _ = g.sample('calm'); s.loc = {i: R[0, i] for i, n in enumerate(g.names) if re.search('Hand', n)}
        s.len = {k: np.linalg.norm(s.wt[g.id[a]] - s.wt[g.id[b]]) for k, a, b in (('th', 'LeftUpLeg', 'LeftLeg'), ('sh', 'LeftLeg', 'LeftFoot'), ('ua', 'LeftArm', 'LeftForeArm'), ('fa', 'LeftForeArm', 'LeftHand'))}; s.short = 0
    def ankle(s, S, D): return -qrot(D[None], s.foot[S])[:, 1].min()
    def two(s, a, b, c, A, T, pole, l1, l2, hinge):
        """bones a -> b -> c from A to T; hinge = the rest pose's bending axis -> world turns of a and b"""
        d = T - A; L = np.linalg.norm(d); s.short = max(s.short, L - (l1 + l2)); L = np.clip(L, abs(l1 - l2) + .02, (l1 + l2) * .995); u = d / max(np.linalg.norm(d), 1e-6); p = pole - u * (pole @ u); p /= max(np.linalg.norm(p), 1e-6); k = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L); K = A + u * l1 * k + p * l1 * np.sqrt(max(0, 1 - k * k)); T2 = A + u * L
        h = np.cross(K - A, T2 - K); h = h / max(np.linalg.norm(h), 1e-6); r = lambda x, y: s.wt[s.id[y]] - s.wt[s.id[x]]
        return m2q(basis(K - A, h) @ basis(r(a, b), hinge).T), m2q(basis(T2 - K, h) @ basis(r(b, c), hinge).T)
    def pose(s, f):
        """f: hips [x, y, z], turn = q, back = (pitch, yaw, roll) over the spine, head = (..), foot[S] = (ankle place or height over the ground, q, knee pole), hand[S] = (place in the chest's frame, elbow pole)"""
        g, id = s.g, s.id; D = {}; H = f['turn']; D['Hips'] = H; hip = np.asarray(f['hips'], float); q = H; b = np.asarray(f.get('back', (0, 0, 0)), float); WP = {'Hips': hip}; prev = 'Hips'
        for n in ('Spine', 'Spine1', 'Spine2'): WP[n] = WP[prev] + qrot(D[prev], s.wt[id[n]] - s.wt[id[prev]]); q = qmul(q, rot(*(b / 3))); D[n] = q; prev = n
        hd = np.asarray(f.get('head', (0, 0, 0)), float); D['Neck'] = qmul(q, rot(*(hd * .4))); D['Head'] = qmul(q, rot(*hd))
        for S, sg in (('Left', 1), ('Right', -1)):
            A = hip + qrot(H, s.wt[id[S + 'UpLeg']] - s.wt[id['Hips']]); p, fq, pole = f['foot'][S]; T = np.asarray(p, float)
            D[S + 'UpLeg'], D[S + 'Leg'] = s.two(S + 'UpLeg', S + 'Leg', S + 'Foot', A, T, np.asarray(pole, float), s.len['th'], s.len['sh'], V(1, 0, 0)); D[S + 'Foot'] = D[S + 'ToeBase'] = fq
            sh = V(*f.get('shrug', {}).get(S, (0, 0, 0))); D[S + 'Shoulder'] = qmul(q, rotvec(V(0, 0, sg * rad(sh[0]))))
            sj = WP['Spine2'] + qrot(q, s.wt[id[S + 'Shoulder']] - s.wt[id['Spine2']]); A = sj + qrot(D[S + 'Shoulder'], s.wt[id[S + 'Arm']] - s.wt[id[S + 'Shoulder']]); h, pl = f['hand'][S]; T = WP['Spine2'] + qrot(q, np.asarray(h, float) * V(sg, 1, 1)); pl = qrot(q, np.asarray(pl, float) * V(sg, 1, 1))
            D[S + 'Arm'], D[S + 'ForeArm'] = s.two(S + 'Arm', S + 'ForeArm', S + 'Hand', A, T, pl, s.len['ua'], s.len['fa'], V(0, -sg, 0))
        R = s.g.R.copy(); T = s.g.T.copy()
        for n, d in D.items(): i = id[n]; D[n] = (i, qmul(d, s.wr[i]))
        W = {i: q for i, q in D.values()}
        def world(i): return W[i] if i in W else (qmul(world(g.par[i]), R[i]) if g.par[i] >= 0 else R[i])
        for i in s.loc: R[i] = s.loc[i]
        for i, q in W.items(): R[i] = qmul(qinv(world(g.par[i])), q)
        T[id['Hips']] = qrot(qinv(s.wr[g.par[id['Hips']]]), hip - s.wt[g.par[id['Hips']]]); return qnorm(R), T
    def low(s, R, T): WR, WT = s.g.fk(R, T); return s.body.skinned(s.skinpts, WR, WT)[:, :, 1].min(1)
    def clip(s, dur, fn, loop=False, ground=None):
        """ground(t) = how far his lowest skin point is above the street (None = the pose says where he is)"""
        n = max(3, round(dur * FPS)) + 1; ts = np.linspace(0, dur, n); X = [s.pose(fn(t)) for t in ts]
        if loop: X[-1] = X[0]
        R = np.stack([x[0] for x in X]); T = np.stack([x[1] for x in X]); h = s.id['Hips']
        if ground:
            lo = s.low(R, T); w = np.array([ground(t) for t in ts], object); m = np.array([x is not None for x in w]); d = np.zeros(n); d[m] = np.array([float(x) for x in w[m]]) - lo[m]
            if m.any() and not m.all(): d = np.interp(ts, ts[m], d[m]) * np.array([1. if k else 0. for k in m])
            T[:, h, 1] += d
        return ts, R, T

# ---- the moves
def gait(r, o):
    """a round man's run: wide feet, the whole body over the foot that stands, belly in front, a stamp and a bounce per step"""
    L, c = o['len'], o['contact']; TAU = 2 * np.pi
    def leg(S, sg, p):
        p %= 1; x = sg * o['wide']; half = L * c / 2
        if p < c: k = p / c; z = o.get('ahead', .03) + half - L * p; pit = track(k, (0, -14), (.25, 0), (.6, 0), (1, 34)); up = 0
        else:
            k = (p - c) / (1 - c); z = o.get('ahead', .03) + (-half * (1 + 1.1 * np.sin(np.pi * min(1, k * 1.5)) * .35) + (2 * half) * ease((k - .06) / .9)); pit = track(k, (0, 34), (.22, o['kick']), (.7, -8), (1, -14)); up = o['lift'] * np.sin(np.pi * k ** .8) ** 1.2
        q = rot(pit, sg * o['toe'], 0); return (V(x, r.ankle(S, q) + up, z), q, V(sg * .35, 0, 1))
    def f(t):
        u = t / o['dur']; a = TAU * (u - c / 2); side = np.cos(a); y = o['hip'] - o['bounce'] * np.cos(2 * a); tw = np.cos(TAU * (u - .02)); nod = np.cos(2 * a - .9)
        sway = o['sway'] * side; ft = {}
        for S, sg, ph in (('Left', 1, 0), ('Right', -1, .5)): p, q, pole = leg(S, sg, u + ph); p[0] -= sway; ft[S] = (p, q, pole)
        hand = {S: (V(o['hand'][0] - .03 * abs(s_), o['hand'][1] + o['pump'][1] * s_, o['hand'][2] + o['pump'][0] * s_), V(.8, -.15, -.75)) for S, s_ in (('Left', -tw), ('Right', tw))}
        return dict(hips=(0, y, -.026), turn=rot(o['lean'], -o['twist'] * tw, o['roll'] * side), back=(o['back'] + 3 * nod, 1.9 * o['twist'] * tw, -.55 * o['roll'] * side), head=(-o['lean'] - o['back'] + 3 - 4 * nod, -.9 * o['twist'] * tw, -.35 * o['roll'] * side), foot=ft, hand=hand, shrug={'Left': (4 + 4 * nod,), 'Right': (4 + 4 * nod,)})
    return r.clip(o['dur'], f, loop=True)
STAND = lambda r, w=.27, z=.02, toe=14: {S: (V(sg * w, r.ankle(S, rot(0, sg * toe)), z), rot(0, sg * toe), V(sg * .5, 0, 1)) for S, sg in (('Left', 1), ('Right', -1))}
def air(r, o):
    """in the air: the short legs pedal, the arms row, the belly leads"""
    TAU = 2 * np.pi
    def f(t):
        u = t / o['dur']; ft = {}; ha = {}
        for S, sg, ph in (('Left', 1, 0), ('Right', -1, .5)): a = TAU * (u * o['steps'] + ph); q = rot(18 + 26 * np.sin(a + .9), sg * 16); ft[S] = (V(sg * .25, .36 + .09 * np.sin(a), .04 + .17 * np.cos(a)), q, V(sg * .5, .1, 1)); b = TAU * (u * o['flaps'] + ph * .3); ha[S] = (V(.52 + .02 * np.cos(b), .10 + .13 * np.sin(b), -.02 + .10 * np.cos(b)), V(.3, -.5, -.8))
        w = np.sin(TAU * u); return dict(hips=(0, o['hip'], -.026), turn=rot(-6 + 2 * w, 3 * w, 4 * np.cos(TAU * u)), back=(-10, 0, -3 * np.cos(TAU * u)), head=(20, 0, 0), foot=ft, hand=ha, shrug={'Left': (8,), 'Right': (8,)})
    return r.clip(o['dur'], f, loop=True)
def takeoff(r, o):
    """the push off the street: stretched to the toes, both fists thrown up, then the legs come after him"""
    def f(t):
        h = track(t, (0, .60), (.09, .80), (.3, o['hip']), (.62, o['hip'])); p = float(track(t, (0, 10), (.1, 48), (.3, 30), (.62, 20))); ft = {}
        for S, sg in (('Left', 1), ('Right', -1)): q = rot(p, sg * 14); ft[S] = (V(sg * .25, float(track(t, (0, r.ankle(S, rot(10))), (.09, h - .53), (.32, .38), (.62, .36))), float(track(t, (0, -.02), (.1, -.10), (.35, .04 + sg * .1), (.62, .04 + sg * .17)))), q, V(sg * .5, 0, 1))
        y = float(track(t, (0, -.25), (.12, .26), (.35, .18), (.62, .10))); ha = V(.46 + .06 * ease(t / .3), y, float(track(t, (0, -.1), (.1, .16), (.4, .0))))
        return dict(hips=(0, float(h), -.026), turn=rot(float(track(t, (0, 14), (.12, -8), (.62, -6)))), back=(float(track(t, (0, 12), (.12, -12), (.62, -10))), 0, 0), head=(float(track(t, (0, -10), (.12, 18), (.62, 20))), 0, 0), foot=ft, hand={'Left': (ha, V(.4, -.4, -.8)), 'Right': (ha, V(.4, -.4, -.8))}, shrug={'Left': (10,), 'Right': (10,)})
    return r.clip(.62, f)
def plump(r, o):
    """a soft landing: he sits down into his boots, belly between the knees, arms out, and comes up again"""
    def f(t):
        k = float(track(t, (0, .2), (.25, 1), (.31, 1), (.47, .38), (.6, .12), (.75, 0))); ft = STAND(r, .27 + .05 * k, .04, 14 + 14 * k)
        ha = V(.44 + .10 * k, -.27 + .22 * k, .05 + .10 * k); return dict(hips=(0, .70 - .21 * k, -.026 - .09 * k), turn=rot(16 * k), back=(16 * k - 4, 0, 0), head=(4 - 26 * k, 0, 0), foot=ft, hand={'Left': (ha, V(.7, -.2, -.7)), 'Right': (ha, V(.7, -.2, -.7))}, shrug={'Left': (4 + 12 * k,), 'Right': (4 + 12 * k,)})
    return r.clip(.75, f)
def flop(r, o):
    """a hard landing, belly first: smack, skid on the round of the belly with arms and legs in the air, one bounce, and he is on his feet"""
    def f(t):
        p = float(track(t, (0, 46), (.10, 86), (.34, 82), (.58, 42), (.78, 26), (1.05, 6), (1.35, 4))); fly = float(track(t, (0, 1), (.08, 1), (.36, 1), (.62, .0), (1.35, 0))); sq = float(track(t, (.5, 0), (.76, 1), (1.05, .15), (1.35, 0)))
        H = rot(p, 0, 5 * np.sin(t * 9) * fly); hip = V(0, .69 - .17 * sq, -.03 - .05 * sq); ft = {}; ST = STAND(r, .30, .05, 18); kick = np.sin(t * 24)
        for S, sg in (('Left', 1), ('Right', -1)):
            L = hip + qrot(H, V(sg * .27, -.42, -.24 + .07 * sg * kick)); q = qmul(H, rot(28, sg * 16)); a, b, pl = ST[S]; ft[S] = (L * fly + a * (1 - fly), qnorm(slerp(b[None], q[None], np.array([[fly]])))[0], qrot(H, V(sg * .6, 0, 1)) * fly + pl * (1 - fly))
        ha = V(.50, .16 + .05 * np.sin(t * 22), .14) * fly + V(.48, -.12 - .1 * (1 - sq), .08) * (1 - fly); ha2 = ha + V(0, -.10 * np.sin(t * 22) * fly, 0)
        return dict(hips=hip, turn=H, back=(-26 * fly + 14 * sq, 0, 0), head=(-34 * fly - 14 * sq, 0, 0), foot=ft, hand={'Left': (ha, V(.5, -.2, -.8)), 'Right': (ha2, V(.5, -.2, -.8))}, shrug={'Left': (14,), 'Right': (14,)})
    return r.clip(1.35, f, ground=lambda t: 0 if t < .36 else (.16 * np.sin(np.pi * (t - .36) / .36) if t < .72 else 0))
def ball(r, o):
    """the roll: he makes himself a ball, goes once round on his back, and the ball throws him back onto his feet"""
    def f(t):
        k = float(track(t, (0, .35), (.13, 1), (.74, 1), (.98, 0), (1.2, 0))); th = float(track(t, (0, 18), (.10, 52), (.74, 338), (.92, 366), (1.2, 366))) if t > .1 else float(track(t, (0, 18), (.10, 52)))
        if .10 < t < .74: th = 52 + (338 - 52) * (t - .10) / .64
        H = rot(th); hip = V(0, .62, 0); sq = float(track(t, (.8, 0), (.96, 1), (1.2, .1))); ft = {}; ST = STAND(r, .28, .05, 16)
        for S, sg in (('Left', 1), ('Right', -1)): L = hip + qrot(H, V(sg * .25, -.20, .30)); q = qmul(H, rot(20, sg * 14)); a, b, pl = ST[S]; ft[S] = (L * k + a * (1 - k), qnorm(slerp(b[None], q[None], np.array([[k]])))[0], qrot(H, V(sg * .8, .3, 1)) * k + pl * (1 - k))
        ha = V(.40, -.20, .30) * k + V(.52, .05 * sq - .1, .05) * (1 - k); return dict(hips=hip, turn=H, back=(50 * k + 10 * sq, 0, 0), head=(34 * k - 10 * sq, 0, 0), foot=ft, hand={'Left': (ha, V(.8, .1, -.4)), 'Right': (ha, V(.8, .1, -.4))}, shrug={'Left': (10,), 'Right': (10,)})
    return r.clip(1.2, f, ground=lambda t: 0 if t < .78 else (.14 * np.sin(np.pi * (t - .78) / .3) if t < 1.08 else 0))
def bum(r, o):
    """the slide: on his backside, boots first, arms up for joy; at the end the boots bite and stand him up"""
    def f(t):
        k = float(track(t, (0, 0), (.42, .6), (.54, 1), (1.34, 1), (1.66, 0), (1.8, 0))); w = np.sin(t * 13); H = rot(-24 * k + 10 * (1 - k), 4 * w * k, 7 * np.sin(t * 8) * k); hip = V(0, .60, -.03); ft = {}; ST = STAND(r, .28, .08, 14)
        for S, sg in (('Left', 1), ('Right', -1)): L = hip + V(sg * (.27 + .03 * w * sg), .04 + .05 * w * sg, .47); q = rot(-52, sg * 20); a, b, pl = ST[S]; ft[S] = (L * k + a * (1 - k), qnorm(slerp(b[None], q[None], np.array([[k]])))[0], V(sg * .7, 1, .25) * k + pl * (1 - k))
        up = np.sin(t * 17); L = V(.46, .20 + .05 * up, .0) * k + V(.50, -.18, .10) * (1 - k); R = V(.46, .20 - .05 * up, .0) * k + V(.50, -.18, .10) * (1 - k)
        return dict(hips=hip, turn=H, back=(10 * k + 6, 0, -5 * np.sin(t * 8) * k), head=(8 * k, 0, 0), foot=ft, hand={'Left': (L, V(.9, -.3, -.3)), 'Right': (R, V(.9, -.3, -.3))}, shrug={'Left': (16 * k,), 'Right': (16 * k,)})
    return r.clip(1.8, f, ground=lambda t: 0)
KIND = {'gait': gait, 'air': air, 'takeoff': takeoff, 'plump': plump, 'flop': flop, 'ball': ball, 'bum': bum}
if __name__ == '__main__':
    who, SRC, OUT = sys.argv[1:4]; row = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bodies.json')))[who]
    if not row.get('moves'): import shutil; shutil.copy(SRC, OUT); sys.exit(0)
    g = Glb(SRC); r = Rig(g); A = Arms(g, r.body); only = sys.argv[4].split(',') if len(sys.argv) > 4 else None
    J = g.j; keep = [a for a in J['animations'] if not a['name'].startswith('own_')]; J['animations'] = keep; bones = [i for i, n in enumerate(g.names) if n.startswith('mixamorig')]
    for n, o in row['moves'].items():
        if only and n not in only: continue
        r.short = 0; ts, R, T = KIND[o['kind']](r, o); Rn, rep = solve_clip(g, A, ts, R, T, {'loop': o['kind'] in ('gait', 'air'), 'pair': 0, 'keep': .5, 'margin': .015, **o.get('solve', {})}); lo = r.low(Rn, T); J['animations'].append({'name': 'own_' + n, 'samplers': [], 'channels': []})
        for i in bones: g.write_rot('own_' + n, i, ts, Rn[:, i])
        g.write_rot('own_' + n, g.id['Hips'], ts, Rn[:, g.id['Hips']]); g.write_pos('own_' + n, g.id['Hips'], ts, T[:, g.id['Hips']]); print(f"own_{n:9s} {ts[-1]:.2f} s  legs too short by {max(0, r.short) * 100:.1f} cm, arms {rep['left_cm']:.1f} cm in the body, lowest skin {lo.min() * 100:.1f} to {lo.max() * 100:.1f} cm")
    g.save(OUT)
