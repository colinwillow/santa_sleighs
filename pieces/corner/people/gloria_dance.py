"""THE DANCES of Gloria's number (gloria_dance.js), clips only, no body.   python3 -B gloria_dance.py <plain.glb from gloria.py> <retarget-anims/library/clips> <out.glb>   then gloria_dance.mjs
DANCES: name=File of the Mixamo library. SOFT: how much of a leg's way is left; she is over fifty and a kick goes as high as it goes."""
import sys, os, subprocess, tempfile; sys.dont_write_bytecode = True; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '../../../tools/stocky'))
from glb import *
DANCES = 'd_side=Salsa_Dancing_4:loop d_square=Jazz_Dancing_2:loop d_rumba=Rumba_Dancing:loop d_arms=Belly_Dance:part/0/9.2 d_spin=Dancing_Maraschino_Step:loop d_salsa=Salsa_Dancing_6:loop d_kick=Jazz_Dancing:loop'.split()
def smooth(v): k = np.array([1, 2, 3, 2, 1.]) / 9; return np.convolve(np.pad(v, 2, mode='edge'), k, 'valid')
SOFT = {'d_kick': .68}
def ground(g, X, ts, S):
    """when a foot carries her: from .. to in frames; low, and slow"""
    q = X[:, g.id[S + 'ToeBase']]; v = np.linalg.norm(np.gradient(q[:, [0, 2]], ts, axis=0), axis=1); on = (q[:, 1] < np.percentile(q[:, 1], 10) + .03) & (v < .75); runs = []; a = 0
    while a < len(on):
        if not on[a]: a += 1; continue
        b = a
        while b + 1 < len(on) and on[b + 1]: b += 1
        if b - a >= 3: runs.append((a, b))
        a = b + 1
    return runs
def slide(g, R, T, ts, runs):
    X = g.fk(R, T)[1]; return [round(float(100 * np.linalg.norm(np.ptp(X[a:b + 1, g.id[S + 'ToeBase']][:, [0, 2]], axis=0)))) for S in runs for a, b in runs[S]]
def plant(g, R, T, ts):
    """while a foot carries her its toes stay on one spot; between two spots it is led over. The leg is solved for that, the knee keeps its side, the foot its angle"""
    W, X = g.fk(R, T); n = len(ts); runs = {S: ground(g, X, ts, S) for S in ('Left', 'Right')}; was = slide(g, R, T, ts, runs)
    for S in runs:
        if not runs[S]: continue
        toe = X[:, g.id[S + 'ToeBase']]; K, O = [], []
        for a, b in runs[S]:
            m = toe[a:b + 1][:, [0, 2]].mean(0)
            for i in range(a, b + 1): K.append(i); O.append(m - toe[i, [0, 2]])
        O = np.array(O); o = np.stack([np.interp(np.arange(n), K, O[:, c]) for c in (0, 1)], 1); u, f, a = (g.id[S + x] for x in ('UpLeg', 'Leg', 'Foot')); goal = X[:, a].copy(); goal[:, [0, 2]] += o; hip = X[:, u]; la = np.linalg.norm(X[0, f] - X[0, u]); lb = np.linalg.norm(X[0, a] - X[0, f])
        d = goal - hip; l = np.minimum(np.linalg.norm(d, axis=1), (la + lb) * .995); d /= np.linalg.norm(d, axis=1)[:, None]; e = X[:, f] - hip; sd = e - d * (e * d).sum(1)[:, None]; sd /= np.maximum(np.linalg.norm(sd, axis=1), 1e-6)[:, None]; c = np.clip((la * la + l * l - lb * lb) / (2 * la * l), -1, 1); knee = hip + d * (la * c)[:, None] + sd * (la * np.sqrt(1 - c * c))[:, None]; foot = hip + d * l[:, None]
        w1 = qmul(qbetween(e, knee - hip), W[:, u]); w2 = qmul(qbetween(X[:, a] - X[:, f], foot - knee), W[:, f])
        for i, v in ((u, qmul(qinv(W[:, g.par[u]]), w1)), (f, qmul(qinv(w1), w2)), (a, qmul(qinv(w2), W[:, a]))): R[:, i] = qnorm(v)
    return was, slide(g, R, T, ts, runs)
if __name__ == '__main__':
    src, lib, out = sys.argv[1:4]; subprocess.run([sys.executable, '-B', os.path.join(H, '../santa/clips.py'), src, lib, out, *DANCES], check=True, env={**os.environ, 'HANDS': '1'}); g = Glb(out)
    for n, k in SOFT.items():
        ts, R, T = g.sample(n)
        for b in ('LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg'):
            i = g.id[b]; q = R[:, i].copy(); q[(q * q[0]).sum(1) < 0] *= -1; m = qnorm(np.median(q, 0)[None]); R[:, i] = slerp(np.repeat(m, len(q), 0), q, np.full((len(q), 1), k)); g.write_rot(n, i, ts, R[:, i])
    # her hips go the way they go in the library (clips.py loses it with these files: their legs are in centimetres, their way in metres), as far as her short legs carry; the lower foot is on the boards
    for d in DANCES:
        n, f = d.split('=')[0], d.split('=')[1].split(':'); ts, R, T = g.sample(n); s = Glb(os.path.join(lib, f[0] + '.glb')); s.S[:] = np.where(s.S < .5, s.S, 1.); t2, R2, T2 = s.sample(next(iter(s.clips()))); X = s.fk(R2, T2)[1]; leg = lambda Y, i: np.linalg.norm(Y[0, i['LeftUpLeg']] - Y[0, i['LeftLeg']]) + np.linalg.norm(Y[0, i['LeftLeg']] - Y[0, i['LeftFoot']])
        h = g.id['Hips']; Q = g.fk(g.R[None], g.T[None])[1]; w = X[:, s.id['Hips']] * leg(Q, g.id) / (leg(X, s.id) * .01); w = np.stack([np.interp(ts, t2 - t2[0], w[:, a]) for a in range(3)], 1); w -= w[0]
        for a in (0, 2): w[:, a] -= np.linspace(0, w[-1, a], len(ts)); w[:, a] -= (w[:, a].max() + w[:, a].min()) / 2
        T[:, h] = Q[0, h] + w; Y = g.fk(R, T)[1]; low = np.minimum(Y[:, g.id['LeftToeBase'], 1], Y[:, g.id['RightToeBase'], 1]); rest = min(Q[0, g.id['LeftToeBase'], 1], Q[0, g.id['RightToeBase'], 1]); up = rest - low; T[:, h, 1] += smooth(up)
        a = g.clips()[n]; c = next(c for c in a['channels'] if c['target']['path'] == 'translation'); g.put(a['samplers'][c['sampler']]['output'], T[:, h]); was, now = plant(g, R, T, ts)
        for S in ('Left', 'Right'):
            for b in ('UpLeg', 'Leg', 'Foot'): g.write_rot(n, g.id[S + b], ts, R[:, g.id[S + b]])
        print(n, 'a foot that carries slides, cm a step: was', was, 'now', now, 'goes', np.ptp(w, axis=0).round(2), 'feet put right by', np.abs(up).max().round(3))
    g.save(out)
