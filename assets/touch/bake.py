"""python3 -B bake.py <glb with t_floor t_waist t_chest t_over, from pieces/corner/santa/clips.py with HANDS=1> <folder> -> floor.json waist.json chest.json over.json : reaching for a thing at four heights, for reach.js.
Bodies from Mixamo (Unarmed_Grab_Torch_From_Floor, Taking_Item, Picking_Up_Object, Unarmed_Grab_Torch_From_Wall), put onto Santa by clips.py. Here only: the window, both boots stay where they stand (the library's figure slides), his hips as low or forward as the reach needs, and everything mirrored so that the RIGHT hand reaches.
marks, seconds: grab = the hand is there, end = it is back before his chest."""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../pieces/corner/santa'))
from pose import *
Q = Pose(sys.argv[1]); g, I, fk, turn, limb = Q.g, Q.I, Q.fk, Q.turn, Q.limb; OUT = sys.argv[2]; FPS = 30; h = I['Hips']; R0, T0 = Q.first('calm'); W0, P0 = fk(R0, T0); pq = W0[g.par[h]]
# window from, grab, to (seconds of the clip), the hand it was recorded with; how much of the clip's turn of hips and spine is kept; hips at the grab: down, back (metres)
SETS = {'floor': dict(clip='t_floor', cut=(.45, 1.62, 2.75), left=1, keep=.62, hips=(.27, .14)), 'waist': dict(clip='t_waist', cut=(.8, 1.38, 2.1), left=0, keep=.55, hips=(.05, .06)), 'chest': dict(clip='t_chest', cut=(.25, 1.45, 2.15), left=0, keep=1, hips=(.0, .0)), 'over': dict(clip='t_over', cut=(.8, 2.45, 3.5), left=1, keep=1, hips=(-.02, -.03))}
swap = [I[n.replace('mixamorig_', '').replace('Left', '#').replace('Right', 'Left').replace('#', 'Right')] if n.startswith('mixamorig_') else i for i, n in enumerate(g.names)]
for name, C in SETS.items():
    ts, R, T = g.sample(C['clip']); a, b, c = C['cut']; t = np.arange(a, c + 1e-6, 1 / FPS); k = [int(np.abs(ts - x).argmin()) for x in t]; RR, TT, short = [], [], 0
    for i, j in enumerate(k):
        r = R[j].copy()
        if C['left']: r = r[swap] * np.array([1, -1, -1, 1.])
        q = R0.copy()
        for n in I:
            if n.startswith(('Left', 'Right')) and not any(x in n for x in ('Leg', 'Foot', 'Toe')) or n in ('Neck', 'Head'): q[I[n]] = r[I[n]]
        for n in ('Hips', 'Spine', 'Spine1', 'Spine2'): q[I[n]] = mix(R0[I[n]], r[I[n]], C['keep'])
        u = sm(t[i], a, b) * (1 - sm(t[i], b, c)); down, back = C['hips']; P = T0.copy(); P[h] = T0[h] + qrot(qinv(pq), np.array([0, -down * u, -back * u]))
        for s, x in (('Left', 1), ('Right', -1)):
            kn = np.array([.35 * x, 0, 1.]); W, X = fk(q, P); short = max(short, limb(q, P, (s + 'UpLeg', s + 'Leg', s + 'Foot'), P0[I[s + 'Foot']], un(kn), W0[I[s + 'Foot']])); q[I[s + 'ToeBase']] = R0[I[s + 'ToeBase']]
        RR.append(q); TT.append(P[h])
    RR, TT = np.array(RR), np.array(TT)
    for i in range(1, len(RR)): RR[i] *= np.where((RR[i] * RR[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    W, X = g.fk(RR, np.array([np.r_[T0[:h], [x], T0[h + 1:]] for x in TT])); n = int(round((b - a) * FPS)); print(name, len(RR), 'frames, legs short', round(short * 100, 1), 'cm, hand at the grab', X[n, I['RightHand']].round(2), 'shoulder', X[n, I['RightArm']].round(2), 'head', X[n, I['Head']].round(2), 'hips', X[n, h].round(2))
    json.dump({'fps': FPS, 'frames': len(RR), 'marks': {'grab': round(b - a, 3), 'end': round((len(RR) - 1) / FPS, 3)}, 'hips': [round(float(v), 4) for v in TT.ravel()], 'tr': {x: [round(float(v), 4) for v in RR[:, i].ravel()] for i, x in enumerate(g.names) if x.startswith('mixamorig_') and not any(z in x for z in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')) and 'End' not in x}}, open(os.path.join(OUT, name + '.json'), 'w'), separators=(',', ':'))
