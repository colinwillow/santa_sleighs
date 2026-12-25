"""python3 -B reach.py <glb with the clips rest, rum, swig> <folder> -> <folder>/reach_high.json, reach_low.json : his right arm goes in up to the shoulder, he looks away while he rummages (a loop), then he tears it out and has to take a step back.
high: an opening about as high as his chest (dumpster, mailbox, car boot). low: a sack on the ground, a bin. Clips from clips.py: rum=Rummaging (his fingers in there), swig=Sitting_Drinking (his fist afterwards), rest (tired.py).
All solved here, feet planted; the game only plays it (reach.js). marks, seconds: in = the hand is inside, loop, round = the loop's beginning and end, tug = he pulls, free = the hand is out, end. go = how far he has moved back at each frame, metres. edge = the opening he was made for: height, near edge in front of him."""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../tools/stocky'))
from glb import *
g = Glb(sys.argv[1]); OUT = sys.argv[2]; FPS = 30; I = g.id; un = lambda v: np.asarray(v, float) / np.linalg.norm(v); sm = lambda x, a=0., b=1.: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1))
def first(c, x=0): t, R, T = g.sample(c); k = int(np.abs(t - x).argmin()); return R[k].copy(), T[k].copy()
R0, T0 = first('rest'); RUM, FIST = first('rum', 1.5)[0], first('swig', 9)[0]; h = I['Hips']; F = [I[k] for k in I if k.startswith('RightHand') and k != 'RightHand']; FL = [I[k] for k in I if k.startswith('LeftHand') and k != 'LeftHand']
fk = lambda R, T: [x[0] for x in g.fk(R[None], T[None])]; W0, P0 = fk(R0, T0); pq = W0[g.par[h]]
def arc(a, b): a, b = un(a), un(b); return un(np.r_[np.cross(a, b), 1 + a @ b])
def mix(a, b, k): b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b); return qnorm(a * (1 - k) + b * k)
def turn(R, T, n, x=0, y=0, z=0): W, _ = fk(R, T); j = I[n]; R[j] = qmul(qinv(W[g.par[j]]), qmul(rotvec(np.radians(np.array([[x, y, z]], float)))[0], W[j]))
def limb(R, T, names, goal, pole, end):
    a, f, e = [I[n] for n in names]; W, P = fk(R, T); la, lb = np.linalg.norm(P[f] - P[a]), np.linalg.norm(P[e] - P[f]); v = goal - P[a]; far = np.linalg.norm(v); d = min(far, (la + lb) * .985); v = un(v); side = un(pole - v * (pole @ v)); c = (la * la + d * d - lb * lb) / (2 * la * d); mid = P[a] + v * la * c + side * la * np.sqrt(max(0, 1 - c * c)); tip = P[a] + v * d
    R[a] = qmul(qinv(W[g.par[a]]), qmul(arc(P[f] - P[a], mid - P[a]), W[a])); W, P = fk(R, T); R[f] = qmul(qinv(W[g.par[f]]), qmul(arc(P[e] - P[f], tip - P[f]), W[f])); W, _ = fk(R, T); R[e] = qmul(qinv(W[f]), end if end is not None else W[e]); return max(0, far - (la + lb))
# the two ways: hips (back, down), lean of hips and spine, twist and drop of the right shoulder, where the hand digs, where the left hand holds on, the edge
SETS = {'high': dict(hips=(.02, -.07), pitch=9, lean=(9, 8, 7), twist=9, drop=5, dig=(-.17, .90, .74), hold=(.30, 1.16, .50), edge=(1.10, .37), head=(-14, 46, 8), room=(.12, .07, .08), down=(.05, -.75, .65), elbow=(-.8, -.1, -.25)),
        'low': dict(hips=(-.17, -.10), pitch=28, lean=(18, 15, 12), twist=9, drop=6, dig=(-.05, .50, .565), hold=(.24, .87, .42), edge=(.80, .27), head=(-50, 48, 6), room=(.055, .05, .035), down=(.05, -1, .3), elbow=(-.5, .6, .1))}
IN, LOOP, TUG, OUT_T, STEP = .62, 2.4, .34, .16, .62; BACK = .34
for name, C in SETS.items():
    loop = IN + .1; tug = loop + LOOP; free = tug + TUG + OUT_T; end = free + STEP + .42; n = int(round(end * FPS)) + 1; RR, TT, GO, short, sh = [], [], [], 0, []
    for i in range(n):
        t = i / FPS; w = (t - loop) / LOOP * 2 * np.pi if loop <= t < tug else 0.; s = np.sin; into = sm(t, .04, IN); s2 = t - tug; pull = sm(s2, 0, .12) * (1 - sm(s2, TUG - .02, TUG + .05)); rip = sm(s2, TUG, TUG + OUT_T); after = t - free; k = into * (1 - rip * .85 - .15 * sm(after, 0, .35)); rock = sm(s2, TUG, TUG + .14) * (1 - sm(after, .12, .62))
        busy = sm(t, loop, loop + .1) * (1 - sm(t, tug - .1, tug)); bob = busy * s(2 * w)
        # he moves back over his feet: right foot first, then the left one
        go = -BACK * sm(after, -.06, .50); T = T0.copy(); R = R0.copy()
        P = P0[h] + np.array([0, 0, 0.]) if False else np.zeros(3); d = np.array([-.03 * k, C['hips'][1] * k - .015 * bob - .05 * pull - .05 * rock, C['hips'][0] * k + .015 * busy * s(w) - .07 * pull - .02 * rock]); T[h] = T0[h] + qrot(qinv(pq), d)
        turn(R, T, 'Hips', C['pitch'] * k - 5 * rock)
        for q, a in zip(('Spine', 'Spine1', 'Spine2'), C['lean']): turn(R, T, q, a * k + bob * 1.2 - 5 * pull - 6 * rock, (C['twist'] + 3 * busy * s(w)) * k, (C['drop'] + 1.6 * busy * s(w + 1)) * k)
        turn(R, T, 'RightShoulder', 0, 16 * k, 8 * k); a, b, c = C['head']; look = into * (1 - sm(after, -.12, .25)); turn(R, T, 'Neck', a * .4 * look + 3 * bob, b * .4 * look, c * .4 * look); turn(R, T, 'Head', a * .6 * look - 6 * pull + 8 * rock, b * .6 * look + 4 * busy * s(w * 2 + .5), c * .6 * look)
        W, X = fk(R, T); dig = np.array(C['dig']) + busy * np.array(C['room']) * np.array([s(w), s(2 * w + .7), s(3 * w)]) + pull * np.array([.02, .05, -.09]); mouth = np.array([-.20, C['edge'][0] + .16, C['edge'][1] + .06]); show = np.array([-.30, 1.13, .46]); rest = X[I['RightHand']].copy()
        if t < loop: u = sm(t, .04, .34); v = sm(t, .30, IN); goal = (rest * (1 - u) + mouth * u) * (1 - v) + dig * v
        elif s2 < TUG: goal = dig
        else: u = sm(s2, TUG, TUG + OUT_T * .7); v = sm(s2, TUG + OUT_T * .4, TUG + OUT_T + .14); z = sm(after, .42, STEP + .34); goal = ((dig * (1 - u) + mouth * u) * (1 - v) + show * v) * (1 - z) + rest * z
        e = sm(t, .02, .2) * (1 - sm(after, .5, STEP + .38)); goal = rest + (goal - rest) * e if e < 1 else goal
        inn = sm(t, .30, IN) * (1 - rip); W, X = fk(R, T); fore = un(goal - X[I['RightArm']]); el = X[I['RightForeArm']] - X[I['RightArm']]; pole = un(el * (1 - e) + np.array([-.8, -.35, -.25]) * e * (1 - inn) + np.array(C['elbow']) * e * inn); d0 = np.array(C['down']); short = max(short, limb(R, T, ('RightArm', 'RightForeArm', 'RightHand'), goal, pole, None) * (e > .5) * (into >= 1))
        if inn > 0: W, X = fk(R, T); j = I['RightHand']; q = arc(qrot(W[j], np.array([0, 1, 0.])), d0); q = q if q[3] >= 0 else -q; R[j] = qmul(qinv(W[g.par[j]]), qmul(un(np.r_[q[:3] * inn, 1 - inn + q[3] * inn]), W[j]))
        # the left hand holds on to the edge, lets go when it gives
        hold = sm(t, .08, .42) * (1 - sm(after, -.04, .22)); W, X = fk(R, T); lr = X[I['LeftHand']].copy(); lp = X[I['LeftForeArm']] - X[I['LeftArm']]
        if hold > 0:
            limb(R, T, ('LeftArm', 'LeftForeArm', 'LeftHand'), lr + (np.array(C['hold']) - lr) * hold, un(lp * (1 - hold) + np.array([.85, .1, -.35]) * hold), None); W, X = fk(R, T); j = I['LeftHand']; y = qrot(W[j], np.array([0, 1, 0.])); flat = arc(y, un([-.25, -.10, .95])); flat = flat if flat[3] >= 0 else -flat; R[j] = qmul(qinv(W[g.par[j]]), qmul(un(np.r_[flat[:3] * hold * .8, 1 - hold * .8 + flat[3] * hold * .8]), W[j]))
        fist = sm(t, tug - .15, tug)
        for j in F: R[j] = mix(mix(R0[j], RUM[j], into), FIST[j], fist * (1 - sm(after, .6, STEP + .4)))
        for foot, x0, x1 in (('Right', -.05, .24), ('Left', .22, .52)):
            u = sm(after, x0, x1); up = .07 * np.sin(np.pi * np.clip((after - x0) / (x1 - x0), 0, 1)); goal = P0[I[foot + 'Foot']] + np.array([0, up, -BACK * u - go]); kn = P0[I[foot + 'Leg']] - P0[I[foot + 'UpLeg']]; limb(R, T, (foot + 'UpLeg', foot + 'Leg', foot + 'Foot'), goal, np.array([.22 if foot == 'Left' else -.22, 0, 1.]), W0[I[foot + 'Foot']])
        W, X = fk(R, T); sh.append(X[I['RightArm']]); RR.append(R); TT.append(T[h]); GO.append(go)
    # the first and the last picture are his ordinary stance
    RR, TT, GO = np.array(RR), np.array(TT), np.array(GO)
    for i in range(1, n): RR[i] *= np.where((RR[i] * RR[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    for i in range(n): k = min(1, i / 4, (n - 1 - i) / 6); RR[i] = mix(R0 * np.where((R0 * RR[i]).sum(-1, keepdims=True) < 0, -1, 1), RR[i], k * k * (3 - 2 * k))
    ang = np.degrees(2 * np.arccos(np.clip(np.abs((RR[1:] * RR[:-1]).sum(-1)), 0, 1))); wst = np.unravel_index(ang.argmax(), ang.shape); mid = int((loop + .8) * FPS); print(name, n, 'frames, arm short by cm', round(short * 100, 1), 'right shoulder in there', sh[mid].round(2), 'biggest turn between two frames', round(float(ang.max())), g.names[wst[1]], round(wst[0] / FPS, 2))
    m = dict(loop=loop, round=tug, tug=tug, free=free, end=(n - 1) / FPS); m['in'] = IN
    json.dump({'name': 'reach_' + name, 'fps': FPS, 'frames': n, 'marks': {k: round(float(v), 3) for k, v in m.items()}, 'edge': C['edge'], 'go': [round(float(v), 4) for v in GO], 'hips': [round(float(v), 4) for v in TT.ravel()], 'tr': {x: [round(float(v), 4) for v in RR[:, i].ravel()] for i, x in enumerate(g.names) if x.startswith('mixamorig')}}, open(os.path.join(OUT, f'reach_{name}.json'), 'w'), separators=(',', ':'))
