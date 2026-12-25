"""python3 -B land.py <glb from clips.py with ld=Landing hl1=Hard_Landing_1 ar=Fall_A_Land_To_Run_Forward> <folder> -> land.json, heavy.json, stride.json for act.js: how he comes down (landing.js).
land: from standing, deep into his knees. heavy: from high up, his hands catch him on the ground. stride: running, into the next steps. TOUCH = in each the second in which his boots touch; before it he reaches for the ground. The clips are hurried or slowed by the table PLAN (second here, second in the clip); his lowest boot always lies on the ground, his hands never go through it."""
import sys, os, json
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(D, '..')); sys.path.insert(0, os.path.join(D, '../../../../tools/stocky'))
from pose import *; from solve import *
Q = Pose(sys.argv[1]); g, I = Q.g, Q.I; P, J, Wt, _ = g.skin(); B = Body(g); FPS = 30; h = I['Hips']; W0, X0 = [x[0] for x in g.fk(g.R[None], g.T[None])]; pq = W0[g.par[h]]
TOUCH = .12; PLAN = {'land': ('ld', [(0, .17), (.12, .32), (.25, .62), (.34, .76), (.60, 1.10), (.80, 1.45)]), 'heavy': ('hl1', [(0, .07), (.12, .20), (.21, .33), (.60, .93), (1.0, 1.5), (1.2, 1.8)]), 'stride': ('ar', [(0, .03), (.12, .12), (.21, .25), (.40, .47), (.60, .70)])}
of = lambda *n: sum((Wt * (J == I[k])).sum(1) for k in n); sole = np.where(of('LeftFoot', 'LeftToeBase', 'RightFoot', 'RightToeBase') > .5)[0]; hand = {s: np.where(sum(of(k) for k in I if k.startswith(s + 'Hand')) > .6)[0] for s in ('Left', 'Right')}
low = lambda k, R, T: B.skinned(k, *g.fk(R[None], T[None]))[0]
up = lambda T, y: T.__setitem__(h, T[h] + qrot(qinv(pq), np.array([0., y, 0])))
for name, (clip, plan) in PLAN.items():
    ts, RR, TT = g.sample(clip); out, hips, say = [], [], []; a, b = zip(*plan)
    for i in range(int(round(a[-1] * FPS)) + 1):
        c = np.interp(i / FPS, a, b); j = min(int(np.searchsorted(ts, c)), len(ts) - 1); q = max(0, j - 1); f = 0 if j == q else np.clip((c - ts[q]) / (ts[j] - ts[q]), 0, 1); R = mix(RR[q], RR[j], f); T = TT[j].copy(); T[h] = g.T[h]
        if name == 'stride':
            # the clip folds him in two; running on he keeps his back up, his legs stay as they are
            legs = [I['LeftUpLeg'], I['RightUpLeg']]; W, _ = Q.fk(R, T); R[h] = mix(R[h], g.R[h], .55)
            for n in ('Spine', 'Spine1', 'Spine2'): R[I[n]] = mix(R[I[n]], g.R[I[n]], .5)
            V, _ = Q.fk(R, T)
            for k in legs: R[k] = qmul(qinv(V[h]), W[k])
        up(T, -low(sole, R, T)[:, 1].min()); gap = []
        for s in ('Left', 'Right'):
            n = (s + 'Arm', s + 'ForeArm', s + 'Hand')
            for _ in range(3):
                y = low(hand[s], R, T)[:, 1].min()
                if y >= 0: break
                W, X = Q.fk(R, T); goal = X[I[n[2]]].copy(); goal[1] -= y; Q.limb(R, T, n, goal, X[I[n[1]]] - X[I[n[0]]], None)
            gap.append(round(float(low(hand[s], R, T)[:, 1].min()) * 100))
        W, X = Q.fk(R, T); say.append((round(i / FPS, 2), round(float(X[h][1]), 2), *gap)); out.append(R); hips.append(T[h])
    out, hips = np.array(out), np.array(hips)
    for i in range(1, len(out)): out[i] *= np.where((out[i] * out[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    print(name, '(s, hips, hands over the ground cm)', say[::2])
    json.dump({'fps': FPS, 'frames': len(out), 'hips': [round(float(v), 4) for v in hips.ravel()], 'tr': {n: [round(float(v), 4) for v in out[:, i].ravel()] for i, n in enumerate(g.names) if n.startswith('mixamorig')}}, open(os.path.join(sys.argv[2], name + '.json'), 'w'), separators=(',', ':'))
