"""python3 -B snow.py <glb with the clip rest (the elf: calm)> <folder with wound.json> -> sb_storm.json, sb_push.json, sb_lift.json, sb_pat.json for act.js: the snowballs (assets/weapons/snowballs.js).
sb_storm: two throws, first the right hand, then the left, one goes round: while one throws, the other scoops from the ground. HIT = where in each half the ball leaves. sb_push: he rolls the big one before him. sb_lift: the heave. sb_pat: he pats his pockets, nothing, shrugs.
`ball` in a file: where the middle of the ball is, in the axes of Spine2, one place a frame; `size`: how big it is there. The shoulder joints are never turned, arms begin at the upper arm. Sizes in heights of the hips, so the elf's come out as his own."""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from pose import *
Q = Pose(sys.argv[1]); g, I, fk, turn, limb = Q.g, Q.I, Q.fk, Q.turn, Q.limb; OUT = sys.argv[2]; FPS = 30; h = I['Hips']; R0, T0 = Q.first('rest' if 'rest' in g.clips() else 'calm'); W0, P0 = fk(R0, T0); pq = W0[g.par[h]]; Z = P0[h][1] / .78; ELF = 'rest' not in g.clips()
A = lambda *x: np.array(x, float) * Z; U = lambda *x: np.array(x, float); ARM = lambda s: (s + 'Arm', s + 'ForeArm', s + 'Hand'); LEG = lambda s: (s + 'UpLeg', s + 'Leg', s + 'Foot'); SPINE = ('Spine', 'Spine1', 'Spine2')
_w = json.load(open(os.path.join(OUT, 'wound.json')))['tr']; FIST = {I[k]: np.array(v[:4]) for k, v in _w.items() if k in I}
FR = [(I[k], I[k.replace('Right', 'Left')]) for k in I if 'RightHand' in k and k != 'RightHand' and I[k] in FIST and k.replace('Right', 'Left') in I]
short = [0.]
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
        o = p.get('pole', ((.8, -.15, -.6), (.8, -.15, -.6)))[k]; short[0] = max(short[0], limb(R, T, ARM(s), goal, RB(A(o[0] * x, *o[1:])), None))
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
    json.dump({'fps': FPS, 'frames': len(RR), 'hips': [round(float(v), 4) for v in TT.ravel()], 'tr': {n: [round(float(v), 4) for v in RR[:, i].ravel()] for i, n in enumerate(g.names) if n.startswith('mixamorig')}, **more}, open(os.path.join(OUT, name + '.json'), 'w'), separators=(',', ':'))
def play(name, K, soft=lambda u: u * u * (3 - 2 * u)):
    """key poses [(second, pose)]; every bone turns straight from one into the next"""
    D = [(t, *put(p), p) for t, p in K]; RR, TT, BB, SS = [], [], [], []
    for i in range(int(round(K[-1][0] * FPS)) + 1):
        t = i / FPS; n = next((k for k in range(1, len(D)) if t <= D[k][0] + 1e-6), len(D) - 1); a, b = D[n - 1], D[n]; u = soft(float(np.clip((t - a[0]) / (b[0] - a[0]), 0, 1))); RR.append(mix(a[1], b[1], u)); TT.append(a[2] * (1 - u) + b[2] * u)
        if a[3] is not None and b[3] is not None: BB.append(a[3] * (1 - u) + b[3] * u); SS.append(a[4]['ball'][2] * (1 - u) + b[4]['ball'][2] * u)
        elif BB: BB.append(BB[-1]); SS.append(SS[-1])
    save(name, RR, TT, {'ball': [round(float(v), 4) for v in np.array(BB).ravel()], 'size': [round(float(v) * Z, 4) for v in SS]} if BB else {})
OUTW, LOWP = (.9, -.1, -.5), (.6, .1, -.8)
WIDE = dict(foot=((.13, 0, .12), (.13, 0, -.12)), toe=((0, 14), (0, 14))); WIDE['toe'] = (4, 14); RUNB = lambda **k: {**WIDE, **k}
# ---- the storm. COCK: the right one back beside his ear, the left one deep at the ground. LET: the right one has thrown, the left one has its snow
COCK = RUNB(hips=(-.03, -.27, -.04), tilt=24, spine=10, neck=-17, yaw=-36, hand=((.14, -.56, .16), (.26, .24, -.20)), pole=(LOWP, (.9, .1, -.5)), fist=.5)
MIDL = RUNB(hips=(.0, -.31, .02), tilt=29, spine=12, neck=-21, yaw=2, hand=((.18, -.58, .0), (.12, .36, .26)), pole=(LOWP, (.9, .2, -.2)), fist=.5)
LET = RUNB(hips=(.03, -.25, .08), tilt=28, spine=12, neck=-20, yaw=36, hand=((.24, -.44, -.18), (.0, .02, .56)), pole=(LOWP, (.8, -.1, -.3)), fist=.25)
OVER = RUNB(hips=(.03, -.25, .02), tilt=26, spine=11, neck=-18, yaw=42, hand=((.36, -.06, -.30), (-.06, -.40, .38)), pole=((.9, .1, -.5), LOWP), fist=.5)
E = 1.2 / 2
K = [(0, COCK), (.12, MIDL), (.2, LET), (.4, OVER), (E, flip(COCK))]; K += [(E + t, flip(p)) for t, p in K[1:]]; play('sb_storm', K, lambda u: u * (.5 + u * (1.5 - u)))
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
