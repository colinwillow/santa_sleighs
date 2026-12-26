"""What the moves into a car and out of it are made with (small/moves.py, cab/moves.py): play(name, how long, C) writes name.json. C: lists of places over time, see small/moves.py. C['hinge']: where the door turns, else the small hatchback's."""
import sys, os, json
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '../../../../pieces/corner/santa'))
from pose import *
from scipy.interpolate import PchipInterpolator
Q = Pose(sys.argv[1]); g, I, fk, turn, limb = Q.g, Q.I, Q.fk, Q.turn, Q.limb; OUT = sys.argv[2]; FPS = 30; K = 1.15; h = I['Hips']; A = lambda *x: np.array(x, float)
R0, T0 = Q.first('calm'); W0, P0 = fk(R0, T0); pq = W0[g.par[h]]; SIT = json.load(open(os.path.join(H, '../../../../pieces/corner/santa/sit/three/sit_sleigh.json')))['tr']
FIST = {g.names.index(n): np.array(v[:4]) for n, v in SIT.items() if 'Hand' in n and not n.endswith('Hand')}
ARM = lambda s: (s + 'Arm', s + 'ForeArm', s + 'Hand'); LEG = lambda s: (s + 'UpLeg', s + 'Leg', s + 'Foot')
HINGE = A(.83, 0, .69); SWING = 1.22; ANK = P0[I['LeftFoot']][1]
def keys(*k): k = np.array(k, float); f = PchipInterpolator(k[:, 0], k[:, 1:], axis=0); a, b = k[0, 0], k[-1, 0]; return lambda t: f(np.clip(t, a, b))
def doorpt(p, a, h=HINGE): c, s = np.cos(a), np.sin(a); return h + A(c * p[0] - s * p[2], p[1], s * p[0] + c * p[2])
def tocar(p, lean, drop): p = A(p[0], p[1] + drop, p[2]); c, s = np.cos(-lean), np.sin(-lean); return A(c * p[0] - s * p[1], s * p[0] + c * p[1], p[2])
def tilt(R, T, n, dx, dz):
    "the bone leans over towards +x and +z, degrees"
    turn(R, T, n, dz, 0, -dx)
# where hands hold on
WR, WC, WT = .165 * K, A(.325, .80, .125) * K, -1.02
def rim(a): p = A(np.sin(a) * WR, 0, -np.cos(a) * WR); c, s = np.cos(WT), np.sin(WT); return WC + A(p[0], c * p[1] - s * p[2], s * p[1] + c * p[2])
def play(name, END, C):
    # slow: stretches that take longer than the lists say, (from, until, times)
    far = [END + sum((b - a) * (f - 1) for a, b, f in C['slow'])][0]; back = np.linspace(0, END, 2000); there = np.array([x + sum((min(max(x, a), b) - a) * (f - 1) for a, b, f in C['slow']) for x in back]); C['marks'] = {k: round(float(np.interp(v, back, there)), 3) for k, v in C['marks'].items()}
    n = int(round(far * FPS)) + 1; RR, TT, D = [], [], dict(lean=[], drop=[], door=[]); short = {}; was = {}
    for i in range(n):
        t = float(np.interp(i / FPS, there, back)); R, T = R0.copy(), T0.copy(); lean, drop, door = float(C['lean'](t)[0]), float(C['drop'](t)[0]), float(C['door'](t)[0]); car = lambda p: tocar(p, lean, drop)
        x, y, z, yaw = C['hip'](t); gr = float(C['ground'](t)[0]); p = A(x, y, z); p = car(p) * gr + p * (1 - gr); T[h] = T0[h] + qrot(qinv(pq), p - P0[h]); turn(R, T, 'Hips', 0, yaw, 0); a, b, c, d, e, f, hy = C['body'](t); tilt(R, T, 'Hips', a, b)
        for q in ('Spine', 'Spine1', 'Spine2'): tilt(R, T, q, c, d)
        turn(R, T, 'Neck', 0, hy * .4, 0); turn(R, T, 'Head', 0, hy * .6, 0); tilt(R, T, 'Neck', e * .45, f * .45); tilt(R, T, 'Head', e * .55, f * .55)
        for sd, s in (('Left', 1), ('Right', -1)):
            L = C['foot' + sd[0]]; fx = L(t); pos = A(*fx[:3]) + A(0, ANK, 0); gg = fx[5]; pos = car(pos) * gg + pos * (1 - gg); yw, pt = np.radians(fx[3]), np.radians(fx[4]); turnq = qmul(rotvec(A(0, yw, 0)[None])[0], rotvec(A(pt, 0, 0)[None])[0]); by = np.radians(yaw) * .5 + yw * .5; kn = A(np.sin(by), 0, np.cos(by)) + A(np.cos(by), 0, -np.sin(by)) * s * fx[6] + A(0, fx[7], 0)
            m = limb(R, T, LEG(sd), pos, kn, qmul(turnq, W0[I[sd + 'Foot']]))
            if m > short.get(sd + ' leg', (0,))[0]: short[sd + ' leg'] = (round(m, 3), round(t, 2))
        W, X = fk(R, T)
        for sd, s in (('Left', 1), ('Right', -1)):
            seq = C['hand' + sd[0]]; rest = X[I[sd + 'Hand']].copy(); el0 = un(X[I[sd + 'ForeArm']] - X[I[sd + 'Arm']]); at = lambda q: rest if q is None else (car(np.asarray(q[1])) if q[0] == 'w' else doorpt(q[1], door, C.get('hinge', HINGE)) if q[0] == 'door' else np.asarray(q[1]))
            # seq: (from, until, place, elbow, fist); between two of them it is on its way
            j = max(k for k in range(len(seq)) if seq[k][0] <= t or k == 0); a = seq[j]; goal, pole, fist, held = at(a[2]), a[3], a[4], a[2] is not None
            if t > a[1] and j + 1 < len(seq): b = seq[j + 1]; u = float(sm(t, a[1], b[0])); q1 = at(b[2]); goal = goal * (1 - u) + q1 * u + np.sin(np.pi * u) * A(*(a[5] if len(a) > 5 else (0, .04, 0))); pa = el0 if a[3] is None else un(A(*a[3])); pb = el0 if b[3] is None else un(A(*b[3])); pole = pa * (1 - u) + pb * u; fist = a[4] * (1 - u) + b[4] * u; held = True
            if held and (goal is not rest):
                # solved twice: from the hanging arm, and from the picture before, which never flips round its own length; the second one, drawn slowly to the first
                pl = un(A(*(el0 if pole is None else pole))); two = [I[k] for k in ARM(sd)[:2]]; hang = R[two].copy(); R2 = R.copy(); m = limb(R2, T, ARM(sd), goal, pl, None); key = sd + ' arm'
                if sd in was: R[two] = was[sd]; limb(R, T, ARM(sd), goal, pl, None); R[two] = mix(R[two], R2[two], .10); limb(R, T, ARM(sd), goal, pl, None)
                else: R = R2
                to = float(sm(t, a[1], seq[j + 1][0])) if t > a[1] and j + 1 < len(seq) and seq[j + 1][2] is None else 0; to = float(sm(to, .35, 1)); R[two] = mix(R[two], hang, to); was[sd] = R[two].copy()
                if a[0] <= t <= a[1] and m > short.get(key, (0,))[0]: short[key] = (round(m, 3), round(t, 2))
            else: was[sd] = R[[I[k] for k in ARM(sd)[:2]]].copy()
            for f_ in FIST:
                if g.names[f_].replace('mixamorig_', '').startswith(sd): R[f_] = mix(R0[f_], FIST[f_], fist)
        # the hat lies down as soon as there is a roof over it
        sq = float(C['hat'](t)[0])
        for nm, dg in (('hat_01', 34), ('hat_02', 40), ('hat_03', 30)): turn(R, T, nm, -dg * sq * .9, 0, dg * sq * .25)
        RR.append(R); TT.append(T.copy()); D['lean'].append(lean); D['drop'].append(drop); D['door'].append(door)
    RR, TT = np.array(RR), np.array(TT)
    for i in range(1, n): RR[i] *= np.where((RR[i] * RR[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    ang = np.degrees(2 * np.arccos(np.clip(np.abs((RR[1:] * RR[:-1]).sum(-1)), 0, 1))); w = np.unravel_index(ang.argmax(), ang.shape); top = sorted(((round(float(ang[:, k].max())), g.names[k].replace('mixamorig_', ''), round(ang[:, k].argmax() / FPS, 2)) for k in range(ang.shape[1])), reverse=True)[:5]
    print(name, n, 'pictures; fastest turns (degrees a picture):', top, '| too short by:', short)
    json.dump({'fps': FPS, 'frames': n, 'marks': C['marks'], **{k: [round(float(v), 4) for v in D[k]] for k in D}, 'hips': [round(float(v), 4) for v in TT[:, h].ravel()], 'tr': {x: [round(float(v), 3 if 'Hand' in x and not x.endswith('Hand') else 4) for v in RR[:, k].ravel()] for k, x in enumerate(g.names) if (x.startswith('mixamorig') or x.startswith('hat_')) and (np.ptp(RR[:, k], 0).max() > 1e-4 or 1)}}, open(os.path.join(OUT, name + '.json'), 'w'), separators=(',', ':'))
    return RR, TT, D
