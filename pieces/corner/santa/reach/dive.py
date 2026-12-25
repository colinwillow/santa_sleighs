"""python3 -B dive.py <glb of the elf with the clips calm, swig> <folder> -> reach_high.json, reach_low.json : the elf's way of reaching in. He jumps at the edge, tips over it head first and hangs in there with his boots in the air, kicking (the loop); then he shoots out again, lands on his feet with the thing over his head and stumbles back.
tuck: he is wider than a bin; while he is in it everything above his waist is smaller, where nobody sees it.
Same form and same marks as reach.py's, played by the same reach.js."""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from pose import *
Q = Pose(sys.argv[1]); g, I, first, fk, turn, limb = Q.g, Q.I, Q.first, Q.fk, Q.turn, Q.limb; OUT = sys.argv[2]; FPS = 30; h = I['Hips']; R0, T0 = first('calm'); FIST = first('swig', 9)[0]; W0, P0 = fk(R0, T0); pq = W0[g.par[h]]
A = lambda *x: np.array(x, float); FR = [I[k] for k in I if k.startswith('RightHand') and k != 'RightHand']; FL = [I[k] for k in I if k.startswith('LeftHand') and k != 'LeftHand']; ARM = lambda s: (s + 'Arm', s + 'ForeArm', s + 'Hand'); LEG = lambda s: (s + 'UpLeg', s + 'Leg', s + 'Foot')
IN, LOOP, TUG, RIP, FALL = .80, 2.4, .36, .20, .24; BACK = .34; print('hips high', P0[h].round(2), 'head', P0[I['Head']].round(2))
def path(t, keys):
    # smooth through all keys (time, value ...)
    T = np.array([k[0] for k in keys]); V = np.array([k[1:] for k in keys], float); t = np.clip(t, T[0], T[-1]); i = int(min(len(T) - 2, max(0, np.searchsorted(T, t, 'right') - 1))); m = lambda j: np.zeros(V.shape[1]) if j in (0, len(T) - 1) else (V[j + 1] - V[j - 1]) / (T[j + 1] - T[j - 1]); H = T[i + 1] - T[i]; u = (t - T[i]) / H
    return (2 * u ** 3 - 3 * u ** 2 + 1) * V[i] + (u ** 3 - 2 * u ** 2 + u) * H * m(i) + (3 * u ** 2 - 2 * u ** 3) * V[i + 1] + (u ** 3 - u ** 2) * H * m(i + 1)
for name, (E, Z), deep, high in (('high', (1.10, .37), .42, .36), ('low', (.80, .27), .30, .13)):
    loop = IN + .1; tug = loop + LOOP; free = tug + TUG + RIP; land = free + FALL; end = land + .85; n = int(round(end * FPS)) + 1; RR, TT, GO, TUCK = [], [], [], []; y0 = P0[h][1]; z0 = P0[h][2]
    # hips: height, forward, how far he is tipped over
    KEY = [(0, y0, z0, 0), (.13, y0 - .07, z0, 16), (.36, E - .10, Z - .24, 14), (.56, E + .24, Z - .02, 82), (IN, E + high, Z + deep, 172), (tug, E + high, Z + deep, 172), (tug + TUG * .55, E + high - .09, Z + deep, 176), (free - .04, E + .26, Z - .08, 88), (land, y0 - .045, z0 - .02, 4), (land + .22, y0 - .01, z0, -7), (end, y0, z0, 0)]
    for i in range(n):
        t = i / FPS; w = (t - loop) / LOOP * 2 * np.pi if loop <= t < tug else 0.; busy = sm(t, loop, loop + .12) * (1 - sm(t, tug - .12, tug)); s = np.sin; R, T = R0.copy(), T0.copy(); y, z, tip = path(t, KEY); after = t - land; air = sm(t, .16, .30) * (1 - sm(t, land - .10, land)); inn = sm(t, .50, IN) * (1 - sm(t, tug + TUG, free)); strain = sm(t, tug, tug + .1) * (1 - sm(t, tug + TUG, free))
        y += busy * (.025 * s(2 * w) + .015 * s(5 * w)); z += busy * .012 * s(3 * w); T[h] = T0[h] + qrot(qinv(pq), A(0, y, z) - A(0, y0, z0)); turn(R, T, 'Hips', 0, 0, busy * 9 * s(2 * w) + 5 * strain * s(t * 40)); turn(R, T, 'Hips', tip)
        for q in ('Spine', 'Spine1', 'Spine2'): turn(R, T, q, 6 * air * (1 - inn) - 4 * inn, 0, busy * 5 * s(2 * w + 1))
        stand = 1 - air; go = -BACK * sm(after, -.02, .46)
        for sd, x, ph in (('Left', 1, 0), ('Right', -1, np.pi)):
            # in the air the legs trail, in there they pedal; on the ground the feet are planted, and then stumble back, right one first
            beat = 5 * w + ph if busy > 0 else t * 26 + ph; k = max(busy, strain); amp = 34 * k + 14 * air * (1 - k); turn(R, T, sd + 'UpLeg', air * (-22 * (1 - inn) + 8 * inn) + amp * s(beat), 0, x * 12 * inn); turn(R, T, sd + 'Leg', air * (38 * (1 - inn) + 30 * inn) + amp * .8 * (1 + s(beat - 1.2))); turn(R, T, sd + 'Foot', 18 * k * s(beat - 2))
            if stand > 0:
                W, X = fk(R, T); a, b = (.02, .24) if sd == 'Right' else (.20, .44); u = sm(after, a, b); f = P0[I[sd + 'Foot']] + A(0, .05 * np.sin(np.pi * np.clip((after - a) / (b - a), 0, 1)), -BACK * u - go); r = X[I[sd + 'Foot']]; q = R.copy(); limb(q, T, LEG(sd), f, A(.25 * x, 0, 1), W0[I[sd + 'Foot']]); R = mix(R, q, stand)
        W, X = fk(R, T); up = sm(t, free - .17, land) * (1 - sm(after, .30, .80)); rim = sm(t, .06, .30) * (1 - sm(t, .52, .72)) + 0 * t; dig = inn
        for sd, x, ph in (('Left', 1, 0), ('Right', -1, 2.)):
            sh = X[I[sd + 'Arm']]; r = X[I[sd + 'Hand']].copy(); goal = r + (A(.20 * x, E + .03, Z + .02) - r) * rim; goal = goal + (sh + A(-.10 * x + .03 * busy * s(3 * w + ph), -.13 - .04 * strain, -.10 + .03 * busy * s(4 * w + ph)) - goal) * dig; goal = goal + (sh + (A(-.02, .34, .10) if x < 0 else A(.30, .16, .06)) - goal) * up; k = min(1, rim + dig + up)
            if k > .001: el = X[I[sd + 'ForeArm']] - sh; limb(R, T, ARM(sd), goal, un(un(el) * (1 - k) + (A(.8 * x, 0, -.4) * (1 - dig) + A(.35 * x, -.9, .2) * dig) * k), None)
        turn(R, T, 'Head', -18 * rim - 14 * up + 10 * busy * s(3 * w), 20 * busy * s(2 * w)); fist = sm(t, tug - .1, tug) * (1 - sm(after, .5, .8))
        for j in FR: R[j] = mix(R0[j], FIST[j], fist)
        e = min(1, i / 3, (n - 1 - i) / 6); RR.append(mix(R0, R, e * e * (3 - 2 * e))); TT.append(T0[h] + (T[h] - T0[h]) * e); GO.append(go); TUCK.append(sm(t, .58, .72) * (1 - sm(t, tug + TUG * .75, free)))
    RR, TT = np.array(RR), np.array(TT)
    for i in range(1, n): RR[i] *= np.where((RR[i] * RR[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    ang = np.degrees(2 * np.arccos(np.clip(np.abs((RR[1:] * RR[:-1]).sum(-1)), 0, 1))); wst = np.unravel_index(ang.argmax(), ang.shape); print(name, n, 'frames, biggest turn', round(float(ang.max())), g.names[wst[1]], round(wst[0] / FPS, 2))
    m = dict(loop=loop, round=tug, tug=tug, free=free, end=(n - 1) / FPS); m['in'] = IN
    json.dump({'name': 'reach_' + name, 'fps': FPS, 'frames': n, 'marks': {k: round(float(v), 3) for k, v in m.items()}, 'edge': (E, Z), 'tuck': [round(float(v), 3) for v in TUCK], 'go': [round(float(v), 4) for v in GO], 'hips': [round(float(v), 4) for v in TT.ravel()], 'tr': {x: [round(float(v), 4) for v in RR[:, i].ravel()] for i, x in enumerate(g.names) if x.startswith('mixamorig')}}, open(os.path.join(OUT, f'reach_{name}.json'), 'w'), separators=(',', ':'))
