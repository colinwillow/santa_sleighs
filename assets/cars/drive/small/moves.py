"""python3 -B moves.py <santa3.glb undone with gltf-transform copy> <folder> [check] -> in.json, out.json : how he gets into the small hatchback (../../small.js) and out again.
Everything is in the car's own axes (metres, ground 0, nose +z, his door at +x), so hands and feet stay where they hold on while the car sinks: `lean` (radians round z, minus = down on his side), `drop` and `door` (radians) are in the file for every picture and the game plays them with him.
A hand or a foot has a list of places and when it is there; between two places it goes in an arc. The shoulder joints are never turned.
check: how deep any of his skin stands in the car, picture by picture (elbow and hat may)."""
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
def doorpt(p, a): c, s = np.cos(a), np.sin(a); return HINGE + A(c * p[0] - s * p[2], p[1], s * p[0] + c * p[2])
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
            seq = C['hand' + sd[0]]; rest = X[I[sd + 'Hand']].copy(); el0 = un(X[I[sd + 'ForeArm']] - X[I[sd + 'Arm']]); at = lambda q: rest if q is None else (car(np.asarray(q[1])) if q[0] == 'w' else doorpt(q[1], door) if q[0] == 'door' else np.asarray(q[1]))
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
LEAN, DROP = -.066, .022
# the seat: his hips on it. y = its top, squashed, and 13 cm from there to the joint
SX, SY, SZ = .315, .42, -.355; HANDLE = A(.90, .79, -.47); ROOF = A(.70, 1.515, -.10)
GRAB = A(-.02, 1.01, -.56); LG, RG = rim(1.8), rim(-1.85); up = (0, .05, 0)
DOWN = (.6, -.5, -.5)
SITB = (0, -15, 0, 7, 0, 14, 0)
IN = dict(slow=[(1.66, 2.10, 1.4), (2.56, 3.10, 1.25)], marks=dict(handle=.30, open=.44, foot=2.0, sit=2.5, leg=3.02, slam1=3.38, slam2=4.02, wheel=4.4, a=3.30, b=3.86),
  hip=keys((0, 1.33, .705, -.83, -66), (.30, 1.31, .68, -.80, -62), (.44, 1.33, .69, -.83, -62), (.90, 1.66, .70, -1.04, -48), (1.25, 1.52, .685, -.66, -24), (1.62, 1.22, .69, -.23, -2), (1.80, 1.17, .69, -.17, 4), (2.05, 1.06, .66, -.17, 14), (2.42, .64, .455, -.28, 42), (2.55, .60, .43, -.30, 44), (2.75, .55, .445, -.31, 30), (3.10, .43, .43, -.33, 8), (3.38, .40, .425, -.34, 0), (3.55, .40, .425, -.34, 4), (3.72, .335, .435, -.35, -5), (3.90, .31, .43, SZ, -2), (4.05, .32, .42, SZ, 0), (4.5, SX, SY, SZ, 0)),
  ground=keys((0, 1), (2.0, 1), (2.4, 0), (4.5, 0)),
  # hips over to x, z; each of the three spine bones; neck and head; where he looks
  body=keys((0, 0, 0, 0, 0, 0, 0, 0), (.30, -4, 2, -5, 1, 6, 6, 0), (.44, -2, 0, 1, 0, 0, 8, 0), (.90, 0, 0, 0, 3, 0, 6, 10), (1.25, 0, 0, 0, 0, 0, 10, -18), (1.62, 0, 5, 0, 3, 0, 16, -30), (1.90, 5, 10, 4, 8, 4, 14, -20), (2.05, 10, 10, 8, 9, 6, 14, -14), (2.30, 22, 6, 11, 5, 8, 8, 0), (2.55, 24, 2, 9, 7, 6, 12, 10), (2.80, 19, 1, 8, 8, 0, 14, 0), (3.10, 12, -4, 6, 8, -10, 16, 14), (3.38, 1, -12, 1, 7, 0, 14, 34), (3.55, 4, -12, 3, 7, 0, 14, 30), (3.72, -5, -14, -2, 7, 4, 12, 26), (3.90, -5, -15, -2, 7, 6, 12, 20), (4.05, -1, -15, 0, 7, 0, 18, 0), (4.5, *SITB)),
  hat=keys((0, 0), (2.0, 0), (2.6, .5), (3.2, 1), (4.5, 1)),
  lean=keys((0, 0), (.30, 0), (.38, -.012), (.50, .006), (.7, 0), (1.95, 0), (2.10, -.012), (2.45, -.080), (2.58, -.050), (2.75, -.066), (3.05, -.060), (3.38, -.070), (3.50, -.060), (3.72, -.050), (3.90, -.060), (4.02, -.052), (4.12, -.078), (4.26, -.058), (4.40, -.069), (4.5, LEAN)),
  drop=keys((0, 0), (2.0, 0), (2.45, .030), (2.60, .016), (2.8, DROP), (4.02, .018), (4.12, .030), (4.28, .018), (4.5, DROP)),
  door=keys((0, 0), (.42, 0), (.56, .22), (.86, .86), (1.06, SWING), (1.14, SWING - .05), (1.24, SWING), (2.90, SWING), (3.10, .80), (3.38, .17), (3.42, .17), (3.54, .36), (3.80, .40), (3.88, .40), (4.02, 0), (4.5, 0)),
  # x, sole, z, turned, toes down, on the ground 1 / in the car 0, knee outwards, knee up
  footR=keys((0, 1.40, 0, -1.02, -70, 0, 1, .2, 0), (.44, 1.40, 0, -1.02, -70, 0, 1, .2, 0), (.54, 1.50, .07, -1.13, -66, 0, 1, .2, 0), (.64, 1.62, 0, -1.26, -58, 0, 1, .2, 0), (.95, 1.62, 0, -1.26, -58, 0, 1, .2, 0), (1.08, 1.50, .09, -.86, -44, 12, 1, .2, 0), (1.20, 1.40, 0, -.60, -24, 0, 1, .2, 0), (1.42, 1.40, 0, -.60, -24, 0, 1, .2, 0), (1.55, 1.20, .07, -.34, -8, 8, 1, .2, 0), (1.66, 1.09, 0, -.14, 0, 0, 1, .2, 0), (1.70, 1.09, 0, -.14, 0, 0, 1, .2, 0), (1.82, 1.08, .24, -.08, -4, 6, 1, .4, .4), (1.95, .90, .40, .04, -8, 6, .3, .5, .5), (2.08, .64, .38, .10, -10, 0, 0, .6, .6), (2.18, .60, .25, .10, -8, 0, 0, .6, .6), (2.55, .60, .25, .10, -6, 0, 0, .3, .8), (2.66, .44, .30, .09, -8, -6, 0, .2, .9), (2.80, .22, .25, .06, -12, -8, 0, .5, .9), (4.5, .20, .25, .02, -14, -8, 0, .75, .9)),
  footL=keys((0, 1.24, 0, -.60, -62, 0, 1, .2, 0), (.62, 1.24, 0, -.60, -62, 0, 1, .2, 0), (.74, 1.46, .07, -.74, -56, 0, 1, .2, 0), (.86, 1.70, 0, -.82, -46, 0, 1, .2, 0), (1.12, 1.70, 0, -.82, -46, 0, 1, .2, 0), (1.26, 1.62, .09, -.50, -28, 10, 1, .2, 0), (1.38, 1.52, 0, -.22, -10, 0, 1, .2, 0), (1.58, 1.52, 0, -.22, -10, 0, 1, .2, 0), (1.69, 1.42, .05, -.18, 4, 6, 1, .2, 0), (1.80, 1.32, 0, -.14, 12, 0, 1, .2, 0), (2.12, 1.32, 0, -.14, 12, 0, 1, .2, 0), (2.22, 1.18, .05, -.12, 24, 0, 1, .2, .2), (2.34, 1.03, 0, -.12, 36, 0, 1, .2, .3), (2.56, 1.03, 0, -.12, 38, 0, 1, .2, .3), (2.68, 1.02, .20, -.06, 32, 6, .8, .2, .6), (2.82, .94, .40, .06, 24, 6, .3, .2, .8), (2.96, .72, .38, .11, 14, 2, 0, .3, .9), (3.10, .50, .25, .06, 10, -8, 0, .3, .9), (4.5, .50, .25, .04, 10, -8, 0, .28, .9)),
  handL=[(0, 0, None, None, .2), (.28, .80, ('door', HANDLE - HINGE), (.5, -.2, -.6), .9), (1.12, 1.16, None, None, .2), (1.56, 2.05, ('door', GRAB), (.5, -.5, -.6), .75, (0, 0, 0)), (3.20, 4.06, ('door', GRAB), (.7, .7, -.4), .75, (.02, .06, 0)), (4.42, 9, ('car', LG), (1, .6, -.5), .95)],
  handR=[(0, .9, None, None, .2, (.28, .15, 0)), (1.62, 2.12, ('car', ROOF), (.2, -.5, -.9), .3, (.12, -.02, -.14)), (2.50, 9, ('car', RG), (-.8, -.45, -.3), .95)])
OUTB = dict(slow=[(.46, .90, 1.35), (1.60, 2.35, 1.35)], marks=dict(open=.24, foot=.80, heave=1.10, free=1.62, slam=2.75),
  hip=keys((0, SX, SY, SZ, 0), (.26, .345, SY, SZ, 2), (.55, .42, SY, SZ, 12), (.82, .58, .43, -.30, 42), (1.00, .60, .43, -.30, 44), (1.12, .68, .52, -.27, 40), (1.26, .61, .435, -.30, 44), (1.34, .60, .43, -.30, 44), (1.62, .98, .62, -.19, 20), (1.80, 1.12, .70, -.17, 8), (2.02, 1.25, .69, -.24, -8), (2.18, 1.38, .68, -.44, -22), (2.38, 1.58, .685, -.80, -40), (2.62, 1.60, .70, -.98, -56), (3.0, 1.55, .717, -1.0, -62)),
  ground=keys((0, 0), (1.34, 0), (1.70, 1), (3.0, 1)),
  body=keys((0, *SITB), (.28, -1, -15, 0, 7, 0, 14, 30), (.55, 12, -8, 6, 8, -8, 14, 14), (.82, 23, 2, 9, 7, 6, 12, 8), (1.00, 22, 0, 8, 6, 4, 10, 4), (1.12, 25, 7, 10, 7, 8, 10, 0), (1.26, 21, 0, 8, 5, 2, 4, 4), (1.34, 22, 0, 9, 6, 4, 10, 4), (1.62, 14, 10, 8, 8, 6, 8, 0), (1.80, 3, 6, 2, 3, 0, 4, 0), (2.00, 0, -4, 0, -2, 0, -4, 10), (2.30, 0, 0, 0, 0, 0, 4, 10), (2.62, -3, 2, -1, 1, 0, 6, 0), (3.0, 0, 0, 0, 0, 0, 0, 0)),
  hat=keys((0, 1), (.4, 1), (.9, .5), (1.5, 0), (3.0, 0)),
  lean=keys((0, LEAN), (.55, -.070), (.82, -.078), (1.0, -.074), (1.12, -.045), (1.26, -.082), (1.36, -.076), (1.60, -.020), (1.74, .030), (1.90, -.018), (2.06, .010), (2.22, -.005), (2.40, 0), (2.74, 0), (2.80, .010), (2.90, -.006), (3.0, 0)),
  drop=keys((0, DROP), (1.0, DROP), (1.12, .012), (1.26, .028), (1.60, .004), (1.74, -.014), (1.90, .008), (2.06, -.004), (2.25, 0), (3.0, 0)),
  door=keys((0, 0), (.24, 0), (.46, .45), (.68, 1.05), (.80, SWING), (.88, SWING - .05), (.98, SWING), (2.26, SWING), (2.46, .80), (2.75, 0), (3.0, 0)),
  footL=keys((0, .50, .25, .04, 10, -8, 0, .28, .9), (.40, .50, .25, .04, 10, -8, 0, .28, .9), (.53, .72, .38, .11, 16, 4, 0, .3, .9), (.66, .94, .40, .05, 26, 6, .3, .2, .8), (.76, 1.02, .20, -.06, 34, 6, .8, .2, .6), (.88, 1.03, 0, -.12, 38, 0, 1, .2, .3), (1.62, 1.03, 0, -.12, 36, 0, 1, .2, .3), (1.72, 1.16, .05, -.14, 24, 0, 1, .2, .2), (1.84, 1.32, 0, -.16, 10, 0, 1, .2, 0), (2.02, 1.32, 0, -.16, 10, 0, 1, .2, 0), (2.16, 1.46, .08, -.36, -14, 8, 1, .2, 0), (2.30, 1.60, 0, -.60, -36, 0, 1, .2, 0), (2.50, 1.60, 0, -.60, -36, 0, 1, .2, 0), (2.62, 1.58, .05, -.72, -50, 0, 1, .2, 0), (2.74, 1.52, 0, -.79, -56, 0, 1, .2, 0), (3.0, 1.52, 0, -.79, -56, 0, 1, .2, 0)),
  footR=keys((0, .20, .25, .02, -14, -8, 0, .75, .9), (.60, .20, .25, .02, -12, -8, 0, .5, .9), (.72, .42, .30, .10, -8, 0, 0, .2, .9), (.84, .60, .25, .10, -6, 0, 0, .3, .8), (1.56, .60, .25, .10, -8, 0, 0, .6, .6), (1.68, .68, .38, .08, -8, 0, 0, .6, .6), (1.80, .92, .40, .02, -6, 6, .3, .4, .5), (1.90, 1.03, .20, -.06, -4, 6, 1, .4, .3), (1.99, 1.06, 0, -.14, -4, 0, 1, .2, 0), (2.03, 1.06, 0, -.14, -4, 0, 1, .2, 0), (2.18, 1.28, .08, -.60, -28, 10, 1, .2, 0), (2.32, 1.50, 0, -1.06, -50, 0, 1, .2, 0), (2.40, 1.50, 0, -1.06, -54, 0, 1, .2, 0), (3.0, 1.50, 0, -1.06, -58, 0, 1, .2, 0)),
  handL=[(0, .02, ('car', LG), (1, .6, -.5), .95, (.02, .08, 0)), (.20, .46, ('door', GRAB), (.7, .7, -.4), .6, (.04, .06, .02)), (.66, .67, ('w', A(1.27, 1.08, .10)), (.9, .1, -.4), .3, (.06, 0, .06)), (.98, 1.74, ('car', A(.72, 1.50, -.14)), (.5, -.2, -.8), .55, (.16, .0, .12)), (2.34, 2.58, ('door', A(.09, .97, -1.20)), (.5, .3, -.7), .1), (2.84, 9, None, None, .2)],
  handR=[(0, 1.44, ('car', RG), (-.8, -.45, -.3), .95), (1.76, 2.05, ('w', A(1.12, 1.0, .10)), (-.3, -.6, -.8), .4), (2.40, 9, None, None, .2)])
res = {'in': play('in', 4.5, IN), 'out': play('out', 3.0, OUTB)}
if 'check' in sys.argv:
    P, J, W, F = g.skin(); dom = J[np.arange(len(J)), W.argmax(1)]; nm = np.array([x.replace('mixamorig_', '') for x in g.names]); names = nm[dom]
    def verts(R, T):
        w, x = fk(R, T); out = np.zeros((len(P), 3))
        for k in range(J.shape[1]):
            for n in np.unique(J[:, k]): m = J[:, k] == n; M = g.ibm[int(n)]; p = P[m] @ M[:3, :3].T + M[:3, 3]; out[m] += W[m, k:k + 1] * (qrot(np.repeat(w[int(n)][None], m.sum(), 0), p) + x[int(n)])
        return out
    box = lambda x0, x1, y0, y1, z0, z1: (A(x0, y0, z0), A(x1, y1, z1)); inf = 9
    BOX = dict(roof=box(-.66, .66, 1.403, 1.49, -1.12, .46), pillar=box(.64, .80, .93, 1.40, -.72, -.655), quarter=box(.78, .87, .2, .93, -1.5, -.66), sill=box(.70, .865, .19, .285, -.65, .69), dash=box(-.76, .76, .765, .92, .545, .87), wall=box(-.8, .8, .2, .9, .80, 1.4), right=box(-1, -.765, .2, 1.3, -1.4, .7), cushion=box(.075, .615, .2, .316 - .035, -.62, -.10), under=box(-.7, .7, 0, .235, -1.2, .75), wing=box(.70, .87, .2, .92, .70, 1.7))
    DOOR = dict(door=box(-.105, .03, .25, .93, -1.335, 0), frame=box(-.13, -.02, .93, 1.37, -1.335, -1.27), rail=box(-.18, -.11, 1.35, 1.40, -1.335, -.35))
    soft = {'cushion': 0}
    for name, (RR, TT, D) in res.items():
        worst = {}; lines = []
        for i in range(0, len(RR)):
            V = verts(RR[i], TT[i]); d = D['door'][i]; L = V - HINGE; c, s = np.cos(-d), np.sin(-d); L = np.stack([c * L[:, 0] - s * L[:, 2], L[:, 1], s * L[:, 0] + c * L[:, 2]], 1); hit = []
            for bx, X in ((BOX, V), (DOOR, L)):
                for n, (a, b) in bx.items():
                    dep = np.minimum(X - a, b - X).min(1); ok = ~np.char.startswith(names.astype(str), 'hat')
                    if n in ('under', 'sill'): pass
                    dep = np.where(ok, dep, -1); k = dep.argmax()
                    if dep[k] > .012: hit.append((n, names[k], round(float(dep[k]) * 100, 1))); key = (n, names[k]); w = worst.get(key, (0, 0)); worst[key] = max(w, (round(float(dep[k]) * 100, 1), round(i / FPS, 2)))
            if i == (len(RR) - 1 if name == 'in' else 0): print('  sitting:', sorted(((x[2], x[0], str(x[1])) for x in hit), reverse=True), 'deepest below the window edge, arm:', [round(float(.93 - L[(np.isin(names, [p_])) & (L[:, 0] > -.105) & (L[:, 0] < .03) & (L[:, 1] > .5), 1].min(initial=.93)), 3) for p_ in ('LeftArm', 'LeftForeArm')])
            # the seat's back, and the steering wheel
            back = (V - A(0, .29, -.60)) @ A(0, np.sin(.36), np.cos(.36)); m = (V[:, 0] > .08) & (V[:, 0] < .61) & (V[:, 1] > .32) & (V[:, 1] < .76) & (V[:, 2] > -.85); q = np.where(m, -back, -1); k = q.argmax()
            if q[k] > .05: worst[('seat back', names[k])] = max(worst.get(('seat back', names[k]), (0, 0)), (round(float(q[k]) * 100, 1), round(i / FPS, 2)))
            r = V - WC; ax = A(0, np.cos(WT), np.sin(WT)); u = r @ ax; rad = np.linalg.norm(r - u[:, None] * ax, axis=1); q = np.where(~np.char.startswith(names.astype(str), 'LeftHand') & ~np.char.startswith(names.astype(str), 'RightHand') & (rad < WR), .5 - np.abs(u - .0), -1); inside = (np.abs(u) < .012) & (rad < WR) & ~np.char.startswith(names.astype(str), 'LeftHand') & ~np.char.startswith(names.astype(str), 'RightHand')
            if inside.any(): k = np.where(inside, WR - rad, -1).argmax(); worst[('wheel', names[k])] = max(worst.get(('wheel', names[k]), (0, 0)), (round(float(WR - rad[k]) * 100, 1), round(i / FPS, 2)))
        print(name, 'skin in the car, cm, and when:'); [print('   ', k, v) for k, v in sorted(worst.items(), key=lambda x: -x[1][0])]
        V = verts(RR[-1 if name == 'in' else 0], TT[-1 if name == 'in' else 0]); 
        for part in ('Head', 'Spine2', 'Spine', 'LeftForeArm', 'LeftLeg', 'RightLeg', 'hat_01', 'hat_tip', 'Neck'): m = names == part; m.any() and print('  sitting', part, V[m].min(0).round(2), V[m].max(0).round(2))
