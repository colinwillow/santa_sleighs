"""python3 -B snow.py <glb with the clips fall, rise, swig> <folder> [elf] -> <folder>/sit_snow.json : he drops onto his bottom in the snow, one hand behind him, takes a swig from the milk bottle and gets up again. Once, starts and ends standing.
Clips from clips.py: fall=Falling_Back_Death:floor rise=Getting_Up:floor swig=Sitting_Drinking. Everything is solved here; the game only plays it (sit.js: sitting(M, 'sit_snow')).
marks in the file, seconds: land = his bottom is down, drink, sip = the bottle at his lips, done, up = he begins to rise. glass = where the bottle's foot sits in his right hand (`at`, `turn`), as in sit_counter_drink; from, to: 0..1 of the clip in which he holds it."""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../tools/stocky'))
from glb import *
g = Glb(sys.argv[1]); OUT = sys.argv[2]; ELF = 'elf' in sys.argv[3:]; FPS = 30; un = lambda v: np.asarray(v, float) / np.linalg.norm(v)
# where the fall is cut and how it is hurried; the swig's piece of its clip and its speed; the rise
FALL, FAST, SWIG, QUICK, RISE, HURRY = .66, 1.15, (7.0, 12.4), 2.2, 1.65, 1.25
# the bottle: grip point and neck in his hand's own metres, LOW = how far up from its foot he holds it, HIGH = foot to opening (assets/weapons 'milk' at .82)
GRIP, NECK, LOW, HIGH = np.array([.02, .115, -.08]), un([-1, .1, .12]), .13, .385
MOUTH, TO = (np.array([-.065, .005, -.150]), un([.72, .42, .55])) if ELF else (np.array([0, -.075, .185]), un([.34, -.42, -.84]))
sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); h = g.id['Hips']
def take(c):
    t, R, T = g.sample(c); return lambda x: (R[int(np.abs(t - x).argmin())].copy(), T[int(np.abs(t - x).argmin())].copy())
fall, rise, swig = take('fall'), take('rise'), take('swig'); land = FALL / FAST; long = (SWIG[1] - SWIG[0]) / QUICK; up = land + .10 + long; end = up + RISE / HURRY; n = int(round(end * FPS)) + 1
def arc(a, b): a, b = un(a), un(b); v = np.r_[np.cross(a, b), 1 + a @ b]; return un(v)
def part(r, e): r = r * (1 if r[3] >= 0 else -1); return un(np.r_[r[:3] * e, 1 - e + r[3] * e])
def mix(a, b, k): b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b); return qnorm(a * (1 - k) + b * k)
W0, X0 = [x[0] for x in g.fk(g.R[None], g.T[None])]; pq = W0[g.par[h]]; toW = lambda v: qrot(pq, v); toL = lambda v: qrot(qinv(pq), v)
ARM = [g.id[k] for k in g.id if k.startswith('Right') and any(s in k for s in ('Shoulder', 'Arm', 'Hand'))]; FING = [g.id[k] for k in g.id if k.startswith('RightHand') and k != 'RightHand']; a, f, hd, head = [g.id[k] for k in ('RightArm', 'RightForeArm', 'RightHand', 'Head')]
f0, f1, r0, r1 = toW(fall(0)[1][h]), toW(fall(FALL)[1][h]), toW(rise(0)[1][h]), toW(rise(RISE)[1][h]); flat = np.array([1, 0, 1.]); RR, TT = [], []
sip = (.9, 4.75)
for i in range(n):
    t = i / FPS; seat, st = rise(0)
    if t < up: R, X = seat, toW(st[h]) - r0 * flat + (f1 - f0) * flat
    else: x = (t - up) * HURRY; R, q = rise(min(RISE, x)); X = toW(q[h]) - r0 * flat + (f1 - f0) * flat * (1 - sm(x / RISE)) - (r1 - r0) * flat * sm(x / RISE)
    s = t - land
    if s < .22:
        F, q = fall(min(FALL, max(0, t) * FAST)); Y = toW(q[h]) - f0 * flat; k = sm((s + .06) / .28); R = mix(F, R, k); X = Y * (1 - k) + X * k
    # the thud goes through him, then he breathes
    jolt = np.exp(-max(0, s) * 7) * np.sin(max(0, s) * 21) * (s > 0) * (t < up); W = None
    for nme, deg in (('Spine1', 7), ('Spine2', 6), ('Neck', 9)):
        W, _ = [x[0] for x in g.fk(R[None], np.where(np.arange(len(g.T))[:, None] == h, toL(X), g.T)[None])]; j = g.id[nme]; R[j] = qmul(qinv(W[g.par[j]]), qmul(rotvec(np.array([[np.radians(deg) * jolt, 0, 0]]))[0], W[j]))
    T = g.T.copy(); T[h] = toL(X); u = (t - land - .02) * QUICK
    if u > 0 and t < up + .3:
        Q, _ = swig(SWIG[0] + min(u, SWIG[1] - SWIG[0])); k = sm(u / .5) * (1 - sm((t - up + .1) / .35))
        for j in ARM: R[j] = mix(R[j], Q[j], k)
        e = sm((u - .15) / .75) * sm((sip[1] - u) / .7); W, P = [x[0] for x in g.fk(R[None], T[None])]
        # head back while it runs down his throat
        tip = sm((u - .9) / .9) * sm((4.4 - u) / .7)
        for nme, deg in (('Neck', -7), ('Head', -13)): j = g.id[nme]; R[j] = qmul(qinv(W[g.par[j]]), qmul(rotvec(np.array([[np.radians(deg) * tip, 0, 0]]))[0], W[j])); W, P = [x[0] for x in g.fk(R[None], T[None])]
        if e > 0:
            to = qrot(W[head], TO); H = qmul(part(arc(qrot(W[hd], NECK), to), e), W[hd]); goal = P[head] + qrot(W[head], MOUTH) - to * (HIGH - LOW) - qrot(H, GRIP); goal = P[hd] + (goal - P[hd]) * e
            la, lb = np.linalg.norm(P[f] - P[a]), np.linalg.norm(P[hd] - P[f]); v = goal - P[a]; short = np.linalg.norm(v) - la - lb; L = min(np.linalg.norm(v), (la + lb) * .995); v = un(v); side = P[f] - P[a]; side = un(side - v * (side @ v)); c = (la * la + L * L - lb * lb) / (2 * la * L); el = P[a] + v * la * c + side * la * np.sqrt(max(0, 1 - c * c))
            for j, x, y in ((a, P[f] - P[a], el - P[a]), (f, None, None)):
                if j == f: x, y = P[hd] - P[f], goal - P[f]
                R[j] = qmul(qinv(W[g.par[j]]), qmul(arc(x, y), W[j])); W, P = [z[0] for z in g.fk(R[None], T[None])]
            R[hd] = qmul(qinv(W[f]), H)
            if abs(u - 2.8) < .04: print('bottle to lips short by cm', round(max(0, short) * 100, 1))
    RR.append(R); TT.append(T[h])
RR, TT = np.array(RR), np.array(TT)
for i in range(1, n): RR[i] *= np.where((RR[i] * RR[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
W, P = g.fk(RR, np.where(np.arange(len(g.T))[None, :, None] == h, TT[:, None], g.T[None])); print('hips high', P[::12, h, 1].round(2), 'z', P[::12, h, 2].round(2), 'jump', round(float(np.degrees(2 * np.arccos(np.clip(np.abs((RR[1:] * RR[:-1]).sum(-1)), 0, 1))).max())))
m = dict(land=land, drink=land + .02, sip=land + .02 + sip[0] / QUICK, done=land + .02 + sip[1] / QUICK, up=up, end=(n - 1) / FPS)
json.dump({'name': 'sit_snow', 'fps': FPS, 'frames': n, 'once': 1, 'marks': {k: round(float(v), 3) for k, v in m.items()}, 'glass': {'at': [round(float(v), 4) for v in GRIP - NECK * LOW], 'turn': [round(float(v), 4) for v in arc([0, 1, 0], NECK)], 'from': round((land + .1) / m['end'], 4), 'to': round((up + .1) / m['end'], 4)},
  'hips': [round(float(v), 4) for v in TT.ravel()], 'tr': {x: [round(float(v), 4) for v in RR[:, i].ravel()] for i, x in enumerate(g.names) if x.startswith('mixamorig') and np.abs(RR[:, i] - g.R[i]).max() > 1e-4}}, open(os.path.join(OUT, 'sit_snow.json'), 'w'), separators=(',', ':')); print(n, 'frames', m)
