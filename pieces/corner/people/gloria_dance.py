"""THE DANCES of Gloria's number (gloria_dance.js), clips only, no body.   python3 -B gloria_dance.py <plain.glb from gloria.py> <retarget-anims/library/clips> <out.glb>   then gloria_dance.mjs
DANCES: name=File of the Mixamo library. SOFT: how much of a leg's way is left; she is over fifty and a kick goes as high as it goes."""
import sys, os, subprocess, tempfile; sys.dont_write_bytecode = True; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '../../../tools/stocky'))
from glb import *
DANCES = 'd_side=Salsa_Dancing_4:loop d_square=Jazz_Dancing_2:loop d_rumba=Rumba_Dancing:loop d_arms=Belly_Dance:part/0/9.2 d_spin=Dancing_Maraschino_Step:loop d_salsa=Salsa_Dancing_6:loop d_kick=Jazz_Dancing:loop'.split()
def smooth(v): k = np.array([1, 2, 3, 2, 1.]) / 9; return np.convolve(np.pad(v, 2, mode='edge'), k, 'valid')
SOFT = {'d_kick': .68}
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
        a = g.clips()[n]; c = next(c for c in a['channels'] if c['target']['path'] == 'translation'); g.put(a['samplers'][c['sampler']]['output'], T[:, h]); print(n, 'goes', np.ptp(w, axis=0).round(2), 'feet put right by', np.abs(up).max().round(3))
    g.save(out)
