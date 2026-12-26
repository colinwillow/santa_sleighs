"""python3 -B snow.py <glb with the clip rest (the elf: calm)> <folder with wound.json> <glb from clips.py with thr=Throw obj=Throw_Object on the same body> -> sb_storm.json, sb_fury.json, sb_push.json, sb_lift.json, sb_pat.json for act.js: the snowballs (assets/weapons/snowballs.js).
sb_storm: two throws, first the right hand, then the left, it goes round: while one throws, the other scoops from the ground. HIT = where in each half the ball leaves. sb_push: he rolls the big one before him. sb_lift: the heave. sb_pat: he pats his pockets, nothing, shrugs.
`ball` in a file: where the middle of the ball is, in the axes of Spine2, one place a frame; `size`: how big it is there. The shoulder joints are never turned, arms begin at the upper arm. Sizes in heights of the hips, so the elf's come out as his own.
At the end every move is measured, both arms, every frame (check): how far the elbow folds, round which axis, how far the upper arm is from the nearest thing a shoulder does in the recorded clips (all in the third file: throws, and others named ref...), how far a bone turns from one frame to the next."""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from pose import *
Q = Pose(sys.argv[1]); THROW = Glb(sys.argv[3]); g, I, fk, turn, limb = Q.g, Q.I, Q.fk, Q.turn, Q.limb; OUT = sys.argv[2]; FPS = 30; h = I['Hips']; R0, T0 = Q.first('rest' if 'rest' in g.clips() else 'calm'); W0, P0 = fk(R0, T0); pq = W0[g.par[h]]; Z = P0[h][1] / .78; ELF = 'rest' not in g.clips()
A = lambda *x: np.array(x, float) * Z; U = lambda *x: np.array(x, float); ARM = lambda s: (s + 'Arm', s + 'ForeArm', s + 'Hand'); LEG = lambda s: (s + 'UpLeg', s + 'Leg', s + 'Foot'); SPINE = ('Spine', 'Spine1', 'Spine2')
_w = json.load(open(os.path.join(OUT, 'wound.json')))['tr']; FIST = {I[k]: np.array(v[:4]) for k, v in _w.items() if k in I}
FR = [(I[k], I[k.replace('Right', 'Left')]) for k in I if 'RightHand' in k and k != 'RightHand' and I[k] in FIST and k.replace('Right', 'Left') in I]
short = [0.]
# ---- his arm: the elbow is a hinge. ELB = its axis in the bones of the upper arm, taken off the recorded clip (the same one in every clip to about two degrees); FLEX = as far as it folds
un_ = lambda a: a / np.linalg.norm(a, axis=-1, keepdims=True)
def elb(s):
    _, R, _ = THROW.sample('obj'); f = THROW.id[s + 'ForeArm']; d = un_(qrot(R[:, f], np.repeat(un_(THROW.T[THROW.id[s + 'Hand']])[None], len(R), 0))); a = np.repeat(un_(THROW.T[f])[None], len(R), 0); m = (d * a).sum(-1) < .75; return un_(un_(np.cross(a, d)[m]).mean(0))
def toward(R, s, g_):
    """how the upper arm stands to the chest, as one turn; the left one mirrored, so both compare"""
    W, _ = g_.fk(R, np.repeat(g_.T[None], len(R), 0)); r0, _ = g_.fk(g_.R[None], g_.T[None]); q = qmul(qmul(qinv(W[:, g_.id['Spine2']]), W[:, g_.id[s + 'Arm']]), np.repeat(qinv(qmul(qinv(r0[0, g_.id['Spine2']]), r0[0, g_.id[s + 'Arm']]))[None], len(R), 0)); return q * (np.array([1, -1, -1, 1]) if s == 'Left' else 1)
def fold(R, s):
    f = I[s + 'ForeArm']; q = qmul(R[:, f], np.repeat(qinv(g.R[f])[None], len(R), 0)); q = q * np.where(q[:, 3:] < 0, -1, 1); along = q[:, :3] @ ELB[s]; return np.degrees(2 * np.arctan2(along, q[:, 3])), np.degrees(2 * np.arcsin(np.clip(np.linalg.norm(q[:, :3] - along[:, None] * ELB[s], axis=1), 0, 1)))
def off(R, s): return np.degrees(2 * np.arccos(np.clip(np.abs(toward(R, s, g) @ REAL.T).max(1), 0, 1)))
def check(name, R):
    for s in ('Left', 'Right'):
        a, b = fold(R, s); j = [I[s + n] for n in ('Arm', 'ForeArm', 'Hand')]; jump = np.degrees(2 * np.arccos(np.clip(np.abs((R[1:, j] * R[:-1, j]).sum(-1)), 0, 1))).max(0); d = off(R, s)
        print(f'   {name:9s}{s:6s}elbow {a.min():4.0f}..{a.max():4.0f}, off its axis {b.max():3.0f} | shoulder: furthest from anything recorded {d.max():3.0f} at frame {d.argmax()}, mean {d.mean():3.0f} | most in one frame', jump.round().astype(int).tolist())
        if os.environ.get('FRAMES'): print(d.round().astype(int).tolist())
REAL = np.concatenate([toward(THROW.sample(c)[1][::3], s, THROW) for c in THROW.clips() if c in ('thr', 'obj', 'pitch', 'pitch1', 'goal', 'gren2', 'rung') or c.startswith('ref') for s in ('Left', 'Right')])
ELB = {s: elb(s) for s in ('Left', 'Right')}; FLEX = 140
def frame(a, b): a = un_(a); b = un_(b - a * (a @ b)); return np.stack([a, b, np.cross(a, b)], 1)
def arm(R, T, s, goal, pole):
    """upper arm and forearm so that the hand comes to goal, the elbow towards pole, only ever folded round its own axis; the wrist stays straight. Returns how far it fell short"""
    from scipy.spatial.transform import Rotation as RO
    a, f, e = [I[n] for n in ARM(s)]; W, P = fk(R, T); la, lb = np.linalg.norm(P[f] - P[a]), np.linalg.norm(P[e] - P[f]); v = goal - P[a]; far = np.linalg.norm(v); near = np.sqrt(la * la + lb * lb + 2 * la * lb * np.cos(np.radians(FLEX))); d = float(np.clip(far, near, (la + lb) * .985)); v = un(v); side = un(pole - v * (pole @ v)); c = (la * la + d * d - lb * lb) / (2 * la * d); mid = v * la * c + side * la * np.sqrt(max(0, 1 - c * c)); w2 = v * d - mid; axis = np.cross(un(mid), un(w2))
    up = un_(g.T[f]); ang = np.arccos(np.clip(un(mid) @ un(w2), -1, 1)); wa = RO.from_matrix(frame(mid, axis) @ frame(up, ELB[s]).T).as_quat(); R[a] = qmul(qinv(W[g.par[a]]), wa); R[f] = qmul(rotvec((ELB[s] * ang)[None])[0], g.R[f]); R[e] = g.R[e].copy(); return max(0, far - (la + lb))
def put(p):
    """p: hips (moved by), tilt, spine (each of three), neck: degrees forward; yaw: degrees to his left, half in the hips, the rest in the spine; hand = {side: from that shoulder (x outwards, up, forward)} or ball = (up, forward, radius, angle below its middle at which his hands lie), both from the middle between the shoulders; pole = elbows; foot, toe; base: the turn all places go along with, degrees to his left; fist; knee: how far the knees are apart"""
    R, T = R0.copy(), T0.copy(); T[h] = T0[h] + qrot(qinv(pq), A(*p['hips'])); y = p.get('yaw', 0); turn(R, T, 'Hips', p['tilt'], y * .35)
    for n in SPINE: turn(R, T, n, p['spine'], y * .22)
    turn(R, T, 'Neck', p['neck'], -y * .4); turn(R, T, 'Head', p['neck'], -y * .4)
    W, X = fk(R, T); RB = lambda v: qrot(rotvec(np.radians(U(0, p.get('base', 0) * 1.01, 0)[None]))[0], v); mid = (X[I['LeftArm']] + X[I['RightArm']]) / 2; c = None
    if 'ball' in p: up, fw, r, a = p['ball']; c = mid + RB(A(0, up, fw))
    for k, (s, x) in enumerate((('Left', 1), ('Right', -1))):
        f = p['foot'][k]; end = qmul(rotvec(np.radians(U(p['toe'][k], 0, 0))[None])[0], W0[I[s + 'Foot']]); limb(R, T, LEG(s), P0[I[s + 'Foot']] + A(f[0] * x, f[1], f[2]), A(p.get('knee', .3) * x, 0, 1), end)
        e = p['hand'][k] if 'hand' in p and p['hand'][k] is not None else None
        if e is None and 'at' not in p: a = np.radians(p['ball'][3]); q = p['ball'][2]; goal = c + RB(A(q * np.cos(a) * x, -q * np.sin(a), -.06))
        elif e is not None: goal = X[I[s + 'Arm']] + RB(A(e[0] * x, e[1], e[2]))
        if 'at' in p: goal = p['at'][k]
        o = p.get('pole', ((.8, -.15, -.6), (.8, -.15, -.6)))[k]; short[0] = max(short[0], arm(R, T, s, goal, RB(A(o[0] * x, *o[1:]))))
    for j, l in FR:
        F = FIST[j]; R[j] = mix(R0[j], F, p.get('fist', .55)); R[l] = mix(R0[l], np.array([F[0], -F[1], -F[2], F[3]]), p.get('fist', .55))
    W, X = fk(R, T); s2 = I['Spine2']; b = None if c is None else qrot(qinv(W[s2]), c - X[s2]); return R, T[h], b
def flip(p):
    q = dict(p); q['yaw'] = -p.get('yaw', 0)
    for k in ('hand', 'foot', 'toe', 'pole'):
        if k in p: q[k] = (p[k][1], p[k][0])
    return q
def save(name, RR, TT, more={}):
    RR, TT = np.array(RR), np.array(TT)
    for i in range(1, len(RR)): RR[i] *= np.where((RR[i] * RR[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    ang = np.degrees(2 * np.arccos(np.clip(np.abs((RR[1:] * RR[:-1]).sum(-1)), 0, 1))); w = np.unravel_index(ang.argmax(), ang.shape); print(name, len(RR), 'frames, biggest turn', round(float(ang.max())), g.names[w[1]], 'at', w[0], 'short', round(short[0], 3)); short[0] = 0
    check(name, RR)
    json.dump({'fps': FPS, 'frames': len(RR), 'hips': [round(float(v), 4) for v in TT.ravel()], 'tr': {n: [round(float(v), 4) for v in RR[:, i].ravel()] for i, n in enumerate(g.names) if n.startswith('mixamorig')}, **more}, open(os.path.join(OUT, name + '.json'), 'w'), separators=(',', ':'))
def play(name, K, soft=lambda u: u * u * (3 - 2 * u)):
    """key poses [(second, pose)]; every bone turns straight from one into the next"""
    D = [(t, *put(p), p) for t, p in K]; RR, TT, BB, SS = [], [], [], []
    for i in range(int(round(K[-1][0] * FPS)) + 1):
        t = i / FPS; n = next((k for k in range(1, len(D)) if t <= D[k][0] + 1e-6), len(D) - 1); a, b = D[n - 1], D[n]; u = soft(float(np.clip((t - a[0]) / (b[0] - a[0]), 0, 1))); RR.append(mix(a[1], b[1], u)); TT.append(a[2] * (1 - u) + b[2] * u)
        if a[3] is not None and b[3] is not None: BB.append(a[3] * (1 - u) + b[3] * u); SS.append(a[4]['ball'][2] * (1 - u) + b[4]['ball'][2] * u)
        elif BB: BB.append(BB[-1]); SS.append(SS[-1])
    save(name, RR, TT, {'ball': [round(float(v), 4) for v in np.array(BB).ravel()], 'size': [round(float(v) * Z, 4) for v in SS]} if BB else {})
# ---- the storm: a real throw (Mixamo's Throw, put onto his body by clips.py), the arm at the same angle in space as the thrower's, turned to where his chest looks (his chest leans and lifts its shoulder, ours only leans). One arm goes round once in two halves: 0 = drawn back (upper arm level, elbow bent, hand behind it and above), HIT = it lets go, then down across him, a hand full of snow off the ground, up behind him again. The other arm is the same one, mirrored, a half later. His hips turn first, then the chest, then the arm.
E = 1.2 / 2; HIT = 1 / 3; TC, TH, TF, TW = .70, .855, 1.10, .46; DUG = 1.62
def cr(xs, ys, x):
    """a smooth curve through points that goes round after 2, without shooting over"""
    from scipy.interpolate import PchipInterpolator
    X = np.array([a - 2 for a in xs] + list(xs) + [a + 2 for a in xs]); return float(PchipInterpolator(X, list(ys) * 3)(x % 2))
YAW, HIPY, BOW, DIP, TILT, LEAN = (38, 20), .10, (0, 22), (.07, .33), (-3, 30), 4
def twist(x):
    """-1 = turned away to his right (the right arm is back), 1 = to his left"""
    return cr((0, HIT, .62, 1, 1 + HIT, 1.62), (-1, .30, 1, 1, -.30, -1), x)
def low(x): return cr((0, .18, HIT, .62, .72, 1, 1.18, 1 + HIT, 1.62, 1.72), (.10, 0, .22, 1, .92, .10, 0, .22, 1, .92), x)
def lean(x): return cr((0, .22, HIT, .62, 1, 1.22, 1 + HIT, 1.62), (-.4, 1, 1, .3, .4, -1, -1, -.3), x)
def body(x):
    R, T = R0.copy(), T0.copy(); d = low(x); T[h] = T0[h] + qrot(qinv(pq), A(twist(x + HIPY) * .03, -(DIP[0] + (DIP[1] - DIP[0]) * d), .02 - .05 * d)); turn(R, T, 'Hips', TILT[0] + (TILT[1] - TILT[0]) * d, twist(x + HIPY) * YAW[1])
    for n in SPINE: turn(R, T, n, BOW[0] + (BOW[1] - BOW[0]) * d, (twist(x) * YAW[0] - twist(x + HIPY) * YAW[1] * .3) / 3, -LEAN * lean(x))
    k = TILT[0] + 3 * BOW[0] + (TILT[1] - TILT[0] + 3 * (BOW[1] - BOW[0])) * d
    for n in ('Neck', 'Head'): turn(R, T, n, -k * .42, -(twist(x) * YAW[0] + twist(x + HIPY) * YAW[1] * .7) * .46, LEAN * lean(x) * 1.2)
    for (s, q) in (('Left', 1), ('Right', -1)): limb(R, T, LEG(s), P0[I[s + 'Foot']] + A(.13 * q, 0, .10 * q), A(.35 * q, 0, 1), W0[I[s + 'Foot']])
    return R, T
def facing(W): v = qrot(W[..., :], np.array([0, 0, 1.])); return np.arctan2(v[..., 0], v[..., 2])
S2 = THROW.id['Spine2']; REST2 = THROW.fk(THROW.R[None], THROW.T[None])[0][0, S2]; ts_, RC, TC_ = THROW.sample('thr'); WC = THROW.fk(RC, TC_)[0]; YC = facing(qmul(WC[:, S2], np.repeat(qinv(REST2)[None], len(ts_), 0))); spinY = lambda a: rotvec(np.array([[0, a, 0]]))[0]
WA = np.array([qmul(np.repeat(spinY(-y)[None], 3, 0), w[[THROW.id['Right' + n] for n in ('Arm', 'ForeArm', 'Hand')]]) for y, w in zip(YC, WC)]); WA[:, 1:] = RC[:, [THROW.id['RightForeArm'], THROW.id['RightHand']]]
# the same arm against his chest: for everything but the throw itself, there he is bent
WB = WA.copy(); WB[:, 0] = qmul(qinv(WC[:, S2]), WC[:, THROW.id['RightArm']])
def clip3(t, WA=WB): i = np.clip(np.searchsorted(ts_, t) - 1, 0, len(ts_) - 2); u = (t - ts_[i]) / (ts_[i + 1] - ts_[i]); return mix(WA[i], WA[i + 1], u)
chest = lambda W: float(facing(qmul(W[I['Spine2']], qinv(W0[I['Spine2']]))))
def snow3():
    """the hand at the ground, down from his shoulder. Where exactly and where the elbow goes: whatever is nearest to a recorded arm"""
    R, T = body(DUG); W, X = fk(R, T); a = X[I['RightArm']]; best = None
    for ox in (-.45, -.35, -.25, -.15, -.05, .05):
        for oz in (-.1, 0, .1, .2, .3, .4):
            for po in ((-1, .1, -.5), (-1, 0, 0), (-1, .5, 0), (-.7, 0, -1), (-1, .3, .6), (-.2, .3, -1)):
                Q_ = R.copy(); to = a + A(ox, 0, oz); to[1] = Z * .10; sh = arm(Q_, T, 'Right', to, A(*po)); d = off(Q_[None], 'Right')[0]; c = d + 200 * sh / Z
                if best is None or c < best[0]: best = (c, d, sh, ox, oz, po, Q_)
    print('at the snow: from a recorded arm', round(best[1]), 'short', round(best[2], 3), best[3:6]); R = best[6]; W, _ = fk(R, T); return np.stack([qmul(qinv(W[I['Spine2']]), W[I['RightArm']]), R[I['RightForeArm']], R[I['RightHand']]])
def right3(x):
    x %= 2
    if x < HIT: return clip3(TC + (TH - TC) * x / HIT)
    if x < .85: return clip3(TH + (TF - TH) * (1 - (1 - (x - HIT) / (.85 - HIT)) ** 1.5))
    if x < DUG: u = (x - .85) / (DUG - .85); return mix(clip3(TF), SN, u * u * (3 - 2 * u))
    u = (x - DUG) / (2 - DUG); return mix(SN, clip3(TW + (TC - TW) * u), sm(u, 0, .7))
# sb_fury: the same arms, for when he throws ten a second: his body stays half down, only turning, or he would shake up and down
for name_, (BOW, DIP, TILT) in (('sb_storm', (BOW, DIP, TILT)), ('sb_fury', ((7, 13), (.17, .23), (6, 14)))):
    SN = snow3()
    RR, TT = [], []; N = int(round(2 * E * FPS))
    for i in range(N + 1):
        x = i / N * 2; R, T = body(x)
        for s, y in (('Right', x), ('Left', x + 1)):
            q = right3(y); k = sm(y % 2, HIT, .62) * (1 - sm(y % 2, 1.80, 2)); thr = clip3(TC + (TH - TC) * (y % 2) / HIT if y % 2 < HIT else TC if y % 2 > 1 else min(TF, TH + (y % 2 - HIT) * .6), WA)
            W, _ = fk(R, T); up = qinv(W[I[s + 'Shoulder']]); mir = lambda v: v if s == 'Right' else v * np.array([1, -1, -1, 1]); R[I[s + 'Arm']] = qmul(up, mix(qmul(spinY(chest(W)), mir(thr[0])), qmul(W[I['Spine2']], mir(q[0])), k))
            for n, v in zip(('ForeArm', 'Hand'), q[1:]): R[I[s + n]] = mir(v)
            z = y % 2; f = np.interp(z, (0, HIT, HIT + .08, 1.45, 1.62, 2), (.55, .5, .15, .1, .55, .55))
            for r, l in FR:
                F = FIST[r]
                if s == 'Right': R[r] = mix(R0[r], F, f)
                else: R[l] = mix(R0[l], np.array([F[0], -F[1], -F[2], F[3]]), f)
        RR.append(R); TT.append(T[h])
    save(name_, RR, TT)
# ---- he rolls it: one frame for each size, `size` = its radius there. The ball lies on the ground before him, his hands high on its near side. Small: he is bent right down to it, big: he leans into it. The legs are not used, snowballs.js lets his own walk and only sinks the hips by `sink` (down, back)
R1 = dict(foot=((.12, 0, .06), (.12, 0, -.06)), toe=(2, 8))
def onball(r, gap, high, side):
    y = high - r; z = -np.sqrt(max(0, r * r - y * y - side * side)); return [A(x * side, high, gap + r + z) for x in (1, -1)]
PUSH = [(.10, .40, .17, .07, 30, .38, .10, -24), (.22, .42, .37, .13, 27, .30, .11, -21), (.38, .46, .62, .19, 21, .16, .12, -16), (.58, .54, .82, .23, 20, .15, .19, -15), (.92, .62, .98, .25, 19, .15, .25, -13)]
K = [(i / 10, {**R1, 'hips': (0, -dn, -bk), 'tilt': 0, 'spine': sp, 'neck': nk, 'at': onball(r, gap, hi, sd), 'pole': ((1, -.1, -.5), (1, -.1, -.5)), 'fist': .12}) for i, (r, gap, hi, sd, sp, dn, bk, nk) in enumerate(PUSH)]
play('sb_push', K, lambda u: u)
_f = os.path.join(OUT, 'sb_push.json'); _j = json.load(open(_f)); _n = _j['frames']; _j['size'] = [round(float(np.interp(i / FPS, [k[0] for k in K], [x[0] * Z for x in PUSH])), 4) for i in range(_n)]; _j['gap'] = [round(float(np.interp(i / FPS, [k[0] for k in K], [x[1] * Z for x in PUSH])), 4) for i in range(_n)]; _j['sink'] = [round(float(np.interp(i / FPS, [k[0] for k in K], [x[c] * Z for x in PUSH])), 4) for i in range(_n) for c in (5, 6)]; json.dump(_j, open(_f, 'w'), separators=(',', ':'))
# ---- the heave, all of it one movement: hands under it, deep in the knees, up past his chest, over his head and out. LIFTED = it is over him, GONE = it leaves
def hold(r, up, fw, a, hips=(0, -.05, -.03), tilt=2, spine=2, neck=8, yaw=0, knee=.35, **k): return {**R1, 'hips': hips, 'tilt': tilt, 'spine': spine, 'neck': neck, 'yaw': yaw, 'ball': (up, fw, r, a), 'knee': knee, 'fist': .2, 'pole': ((1, -.35, -.3), (1, -.35, -.3)), **k}
BIGR = .36; WIDER = dict(foot=((.19, 0, .10), (.19, 0, -.10)), knee=.6)
play('sb_lift', [(0, hold(BIGR, -.42, .52, 25, hips=(0, -.24, -.13), tilt=30, spine=11, neck=-14, **WIDER)), (.17, hold(BIGR, -.40, .47, 55, hips=(0, -.34, -.15), tilt=30, spine=10, neck=-10, **WIDER)),
     (.36, hold(BIGR, -.08, .46, 62, hips=(0, -.12, -.06), tilt=2, spine=-1, neck=0, pole=((1, 0, 0), (1, 0, 0)), foot=WIDER['foot'])), (.5, hold(BIGR, .47 + BIGR * .86, .02, 62, hips=(0, -.01, .02), tilt=-9, spine=-5, neck=-8, pole=((1, .1, .1), (1, .1, .1)), foot=WIDER['foot'])),
     (.64, hold(BIGR, .36, .50, 50, hips=(0, -.05, .14), tilt=14, spine=7, neck=-12, pole=((1, .2, .1), (1, .2, .1)), foot=WIDER['foot'], fist=.1)), (.75, hold(BIGR, -.12, .56, 20, hips=(0, -.17, .18), tilt=28, spine=12, neck=-18, foot=WIDER['foot'], fist=.1)), (.92, hold(BIGR, -.30, .50, 10, hips=(0, -.20, .14), tilt=30, spine=12, neck=-18, foot=WIDER['foot'])), (1.15, hold(.2, -.40, .30, 0))])
P1 = lambda y, l, r, **k: {**R1, **dict(hips=(0, -.03, 0), tilt=4, spine=4, neck=13, yaw=y, hand=(l, r), fist=.15, pole=((1, -.1, -.6), (1, -.1, -.6))), **k}
ON, OFF_ = (.20, -.47, .10), (.34, -.40, .16)
play('sb_pat', [(0, P1(0, OFF_, OFF_)), (.1, P1(9, ON, OFF_)), (.2, P1(-9, OFF_, ON)), (.3, P1(9, ON, OFF_)), (.4, P1(-9, OFF_, ON)), (.62, P1(0, (.42, -.18, .26), (.42, -.18, .26), tilt=-3, spine=-2, neck=-5)), (.95, P1(0, (.44, -.16, .26), (.44, -.16, .26), tilt=-3, spine=-2, neck=-6)), (1.15, P1(0, (.24, -.42, .06), (.24, -.42, .06), tilt=0, spine=0, neck=0))])

