"""python3 -B sprint.py <glb from clips.py with fr=Fast_Run> <folder> <metres a cycle> -> sprint.json for act.js: his fastest run (../sprint.js).
The clip's body and arms; the legs reach further, and as long as a boot is down it goes back under him at exactly one speed, so that nothing slides when the cycle is played at speed / metres. Between the steps he is off the ground. `left` = when his left foot passes under him, 0 to 1."""
import sys, os, json
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(D, '..')); sys.path.insert(0, os.path.join(D, '../../../../tools/stocky'))
from pose import *; from solve import *
Q = Pose(sys.argv[1]); g, I = Q.g, Q.I; P, J, Wt, _ = g.skin(); B = Body(g); LEN = float(sys.argv[3]); h = I['Hips']; W0, X0 = [x[0] for x in g.fk(g.R[None], g.T[None])]; pq = W0[g.par[h]]
N = 36; ts, RR, TT = g.sample('fr'); T1 = float(ts[-1]); of = lambda *n: sum((Wt * (J == I[k])).sum(1) for k in n); sole = {s: np.where(of(s + 'Foot', s + 'ToeBase') > .5)[0] for s in ('Left', 'Right')}
low = lambda s, R, T: B.skinned(sole[s], *g.fk(R[None], T[None]))[0][:, 1].min()
def at(u):
    c = (u % 1) * T1; j = min(int(np.searchsorted(ts, c)), len(ts) - 1); q = max(0, j - 1); f = 0 if j == q else np.clip((c - ts[q]) / (ts[j] - ts[q]), 0, 1); T = TT[j].copy(); T[h] = g.T[h]; return mix(RR[q], RR[j], f), T
U = np.arange(N) / N; F = [at(u) for u in U]; X = np.array([Q.fk(*f)[1] for f in F]); size = float(X0[h][1]); mid = {}; ON = min(.24, .8 * np.ptp((X[:, I['LeftFoot']] - X[:, h])[:, 2]) / LEN)
for s in ('Left', 'Right'):
    f = X[:, I[s + 'Foot']] - X[:, h]; z = f[:, 2]; y = f[:, 1]; v = np.roll(z, -1) - np.roll(z, 1); w = np.maximum(0, -v) * np.maximum(0, 1 - (y - y.min()) / (.12 * size)); mid[s] = np.angle((w * np.exp(2j * np.pi * U)).sum()) / (2 * np.pi) % 1
BASE = np.mean([low(s, *at(mid[s])) for s in mid]) + .03 * size
sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); out, hips, say = [], [], []
for i, u in enumerate(U):
    R, T = [a.copy() for a in F[i]]; ph = {s: (u - mid[s] + .5) % 1 - .5 for s in mid}; near = min(ph, key=lambda s: abs(ph[s])); W, x = Q.fk(R, T); goal = {}
    over = max(0, abs(ph[near]) - ON / 2) / (.25 - ON / 2); air = (.09 * size) * np.sin(np.pi / 2 * min(1, over)); T[h] = T[h] + qrot(qinv(pq), np.array([0., -BASE + air, 0]))
    for s in mid:
        W, x = Q.fk(R, T); a = x[I[s + 'Foot']].copy(); p = ph[s]; k = 1 - sm((abs(p) - ON / 2) / .12); z0 = x[h][2] + .02 * size
        z = a[2] + (z0 - p * LEN - a[2]) * k; reach = 1 + .18 * (1 - k); a[2] = z if k > .99 else z + (x[h][2] + (a[2] - x[h][2]) * reach - a[2]) * (1 - k)
        q = W[I[s + 'Foot']].copy(); Q.limb(R, T, (s + 'UpLeg', s + 'Leg', s + 'Foot'), a, x[I[s + 'Leg']] - x[I[s + 'UpLeg']], q)
        # down means down: neither in the ground nor over it; off the ground a boot clears it
        want = .11 * size * sm((abs(p) - ON / 2 - .02) / .12)
        for _ in range(2):
            d = low(s, R, T); up = want - d if d < want else -d * k
            W, x = Q.fk(R, T); a = x[I[s + 'Foot']].copy(); a[1] += up; Q.limb(R, T, (s + 'UpLeg', s + 'Leg', s + 'Foot'), a, x[I[s + 'Leg']] - x[I[s + 'UpLeg']], q)
    W, x = Q.fk(R, T); say.append((round(u, 2), round(float(x[h][1]), 2), *[round(float(x[I[s + 'Foot']][2] - x[h][2]), 2) for s in mid], *[round(float(low(s, R, T)) * 100) for s in mid])); out.append(R); hips.append(T[h])
out.append(out[0].copy()); hips.append(hips[0].copy()); out, hips = np.array(out), np.array(hips)
for i in range(1, len(out)): out[i] *= np.where((out[i] * out[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
print('left', round(float(mid['Left']), 3), 'right', round(float(mid['Right']), 3), '(phase, hips, left and right foot before his hips, their soles over the ground cm)'); [print(*q) for q in say[::2]]
json.dump({'fps': 60, 'frames': N + 1, 'left': round(float(mid['Left']), 3), 'len': LEN, 'hips': [round(float(v), 4) for v in hips.ravel()], 'tr': {n: [round(float(v), 4) for v in out[:, i].ravel()] for i, n in enumerate(g.names) if n.startswith('mixamorig')}}, open(os.path.join(sys.argv[2], 'sprint.json'), 'w'), separators=(',', ':'))
