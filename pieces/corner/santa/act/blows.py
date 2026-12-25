"""python3 -B blows.py <glb with the clip rest (the elf: calm) and swig> <folder> -> belly.json, wound.json, crouch.json, rise.json for act.js (same form as bake.py's). His own blows, no clip in the library fits his belly.
belly: arms back, belly in, then the whole belly into them with a hop. hit = the belly is furthest out. wound: the big one, fist drawn back (a loop). crouch: wound up low, fists back (a loop, held while the thumb is down). rise: straight up out of that, right fist first, one knee up. Sizes in heights of the hips, so the elf's come out as his own."""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from pose import *
Q = Pose(sys.argv[1]); g, I, fk, turn, limb = Q.g, Q.I, Q.fk, Q.turn, Q.limb; OUT = sys.argv[2]; FPS = 30; h = I['Hips']; R0, T0 = Q.first('rest' if 'rest' in g.clips() else 'calm'); FIST = Q.first('swig', 9)[0]; W0, P0 = fk(R0, T0); pq = W0[g.par[h]]; Z = P0[h][1] / .78
A = lambda *x: np.array(x, float) * Z; U = lambda *x: np.array(x, float); ARM = lambda s: (s + 'Arm', s + 'ForeArm', s + 'Hand'); LEG = lambda s: (s + 'UpLeg', s + 'Leg', s + 'Foot'); FING = [I[k] for k in I if 'HandThumb' in k or 'HandIndex' in k or 'HandMiddle' in k or 'HandRing' in k or 'HandPinky' in k]
SPINE = ('Spine', 'Spine1', 'Spine2')
def save(name, RR, TT):
    RR, TT = np.array(RR), np.array(TT)
    for i in range(1, len(RR)): RR[i] *= np.where((RR[i] * RR[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    ang = np.degrees(2 * np.arccos(np.clip(np.abs((RR[1:] * RR[:-1]).sum(-1)), 0, 1))); w = np.unravel_index(ang.argmax(), ang.shape); print(name, len(RR), 'frames, biggest turn', round(float(ang.max())), g.names[w[1]], 'at', round(w[0] / FPS, 2))
    json.dump({'fps': FPS, 'frames': len(RR), 'hips': [round(float(v), 4) for v in TT.ravel()], 'tr': {n: [round(float(v), 4) for v in RR[:, i].ravel()] for i, n in enumerate(g.names) if n.startswith('mixamorig')}}, open(os.path.join(OUT, name + '.json'), 'w'), separators=(',', ':'))
def put(hips, tilt, spine, neck, hand, foot, fist, yaw=0, toe=(0, 0)):
    """hips: moved by; tilt, spine (each of three), neck: degrees forward; hand[s] = from that shoulder (x outwards), foot[s] = from where it stands (x outwards)"""
    R, T = R0.copy(), T0.copy(); T[h] = T0[h] + qrot(qinv(pq), A(*hips)); turn(R, T, 'Hips', tilt, yaw)
    for n in SPINE: turn(R, T, n, spine)
    turn(R, T, 'Neck', neck); turn(R, T, 'Head', neck)
    for k, (s, x) in enumerate((('Left', 1), ('Right', -1))):
        f = foot[k]; end = qmul(rotvec(np.radians(U(toe[k], 0, 0))[None])[0], W0[I[s + 'Foot']]); limb(R, T, LEG(s), P0[I[s + 'Foot']] + A(f[0] * x, f[1], f[2]), A(.25 * x, 0, 1), end)
        W, X = fk(R, T); e = hand[k]; limb(R, T, ARM(s), X[I[s + 'Arm']] + A(e[0] * x, e[1], e[2]), A(.8 * x, -.15, -.6), None)
    for j in FING: R[j] = mix(R0[j], FIST[j], fist) if 'Right' in g.names[j] else R[j]
    return R, T[h]
def keys(t, K):
    """poses at times, eased between them"""
    for (a, p), (b, q) in zip(K, K[1:]):
        if t <= b: k = sm(t, a, b); return [np.asarray(u, float) * (1 - k) + np.asarray(v, float) * k for u, v in zip(p, q)]
    return [np.asarray(u, float) for u in K[-1][1]]
def play(name, K, ends=True):
    RR, TT = [], []; END = K[-1][0]; ARMS = [I[a + b] for a in ('Left', 'Right') for b in ('Arm', 'ForeArm', 'Hand')]; key = [(t, put(*p)[0]) for t, p in K]
    for i in range(int(round(END * FPS)) + 1):
        t = i / FPS; R, T = put(*keys(t, K)); n = next((k for k in range(1, len(key)) if t <= key[k][0]), len(key) - 1); (a, p), (b, q) = key[n - 1], key[n]
        # the arms turn straight from one pose into the next (solved frame by frame the elbow would spin round)
        for j in ARMS: R[j] = mix(p[j], q[j], sm(t, a, b))
        e = min(1, i / 2, (END * FPS - i) / 6) if ends else 1; e = e * e * (3 - 2 * e); RR.append(mix(R0, R, e)); TT.append(T0[h] + (T - T0[h]) * e)
    save(name, RR, TT)
#          hips                tilt spine neck  hands L, R (out, up, forward)              feet L, R                              fist yaw toes
IN   = [(0, -.10, -.10),       14, 9, -9,  [(.34, -.22, .16), (.34, -.22, .16)],       [(.04, 0, .10), (.04, 0, -.14)],       1, 0, (0, 12)]
BUMP = [(0, .09, .36),        -20, -8, 11,  [(.40, -.06, -.30), (.40, -.06, -.30)],     [(.06, .02, .38), (.06, .02, -.06)],   1, 0, (-10, 42)]
SET  = [(0, -.07, .16),       -4, 0, 2,    [(.38, -.26, .02), (.38, -.26, .02)],       [(.06, 0, .30), (.06, 0, -.06)],       1, 0, (0, 12)]
REST = [(0, -.01, .02),        1, 0, 0,    [(.24, -.40, .04), (.24, -.40, .04)],       [(.0, 0, .04), (.0, 0, 0)],            .4, 0, (0, 0)]
play('belly', [(0, IN), (.13, IN), (.23, BUMP), (.33, BUMP), (.52, SET), (.95, REST)])
LOWER = [(0, -.29, -.05),      26, 9, -17, [(.30, -.20, -.30), (.34, -.12, -.34)],     [(.13, 0, .10), (.13, 0, -.10)],       1, 0, (0, 18)]
LOWEST = [(0, -.305, -.05),    28, 9.6, -18, [(.31, -.19, -.31), (.35, -.10, -.35)],   [(.13, 0, .10), (.13, 0, -.10)],       1, 0, (0, 18)]
play('crouch', [(0, LOWER), (.15, LOWEST), (.3, LOWER)], False)
WOUND = [(0, -.13, -.07),      8, 3, -6,  [(.12, -.14, .40), (.42, .26, -.20)],       [(.06, 0, .16), (.10, 0, -.16)],       1, -34, (0, 14)]
WOUND2 = [(0, -.145, -.08),    9, 3.6, -7, [(.13, -.15, .39), (.43, .30, -.21)],      [(.06, 0, .16), (.10, 0, -.16)],       1, -37, (0, 14)]
play('wound', [(0, WOUND), (.10, WOUND2), (.2, WOUND)], False)
UPW  = [(0, .02, .04),        -7, -5, -14, [(.34, -.30, -.12), (.05, .52, .12)],       [(.02, .06, -.10), (.05, .34, .22)],   1, 0, (45, 20)]
UPL  = [(0, .02, .02),        -4, -3, -12, [(.38, -.24, -.06), (.07, .50, .10)],       [(.03, .06, -.10), (.05, .26, .14)],   1, 0, (45, 25)]
play('rise', [(0, LOWER), (.10, UPW), (.40, UPL), (.70, UPL)], False)
