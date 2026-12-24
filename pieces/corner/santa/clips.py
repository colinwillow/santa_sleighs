"""Mixamo clips put onto Santa's body: python3 clips.py <santa plain.glb> <folder with clips> <out.glb> name=File[:loop] ...
Plain = after `gltf-transform copy`. Every bone turns in the world as it does on the Mixamo figure, hips scaled to his short legs, every frame kept. ARMS=1 also solves the arms out of the belly with tools/stocky (slow, half the frames; Dec 24: made his arms twitch, only for ?fix=arms). Wandering taken out (moving is moves.js's job)."""
import sys, os, json, re, numpy as np
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1'); R0 = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'); sys.path.insert(0, os.path.join(R0, 'tools/stocky'))
from solve import *; from multiprocessing import Pool
SRC, DIR, OUT = sys.argv[1:4]; ARMS = os.environ.get('ARMS') == '1'; JOBS = [(a.split('=')[0], *(a.split('=')[1].split(':') + [''])[:2]) for a in sys.argv[4:]]
LIMB = {'Arm': 'ForeArm', 'ForeArm': 'Hand', 'UpLeg': 'Leg', 'Leg': 'Foot'}
def start():
    global g, A; g = Glb(SRC); g.skin(); A = Arms(g, Body(g)) if ARMS else None
def one(job):
    name, f, loop = job; s = Glb(os.path.join(DIR, f + '.glb')); s.S[:] = np.where(s.S < .5, s.S, 1.); cn = next(iter(s.clips())); ts, R, T = s.sample(cn); fps = (len(ts) - 1) / ts[-1]
    if ARMS and len(ts) > 40: k = np.unique(np.r_[np.arange(0, len(ts), 2), len(ts) - 1]); ts, R, T = ts[k], R[k], T[k]
    WR, WT = s.fk(R, T); w0, p0 = s.fk(s.R[None], s.T[None]); t0, q0 = g.fk(g.R[None], g.T[None]); F = len(ts); L = np.repeat(g.R[None], F, 0); TT = np.repeat(g.T[None], F, 0); W = {}; rep = {}
    for i in g.order:
        n = g.names[i].replace('mixamorig_', ''); par = g.par[i]; pw = W[par] if par >= 0 else np.tile([0, 0, 0, 1.], (F, 1))
        if n in s.id and g.names[i].startswith('mixamorig_'):
            j = s.id[n]; al = np.array([0, 0, 0, 1.]); base = re.sub('^(Left|Right)', '', n)
            if base in LIMB:
                c = n.replace(base, LIMB[base]); a = q0[0, g.id[c]] - q0[0, i]; b = p0[0, s.id[c]] - p0[0, j]; al = qbetween(a[None], b[None])[0]; rep[n] = round(float(np.degrees(2 * np.arccos(np.clip(abs(al[3]), 0, 1)))))
            W[i] = qnorm(qmul(qmul(WR[:, j], qinv(w0[0, j])[None]), qmul(al, t0[0, i])[None])); L[:, i] = qmul(qinv(pw), W[i])
        else: W[i] = qmul(pw, L[:, i])
    h, hs = g.id['Hips'], s.id['Hips']; leg = lambda P, I: np.linalg.norm(P[0, I['LeftUpLeg']] - P[0, I['LeftLeg']]) + np.linalg.norm(P[0, I['LeftLeg']] - P[0, I['LeftFoot']]); sc = leg(q0, g.id) / leg(p0, s.id); d = WT[:, hs] - p0[0, hs]; trav = d[-1] - d[0]
    for a in (0, 2): d[:, a] -= np.linspace(0, trav[a], F); d[:, a] -= d[:, a].mean()
    pos = q0[0, h] + d * sc; TT[:, h] = pos if g.par[h] < 0 else qrot(qinv(t0[0, g.par[h]]), pos - q0[0, g.par[h]])
    # his boots on the ground: the lower ankle never sinks, on average it touches
    def low(): _, wt = g.fk(L, TT); return np.minimum(wt[:, g.id['LeftToeBase'], 1], wt[:, g.id['RightToeBase'], 1]), wt
    lo, _ = low(); toe = min(q0[0, g.id['LeftToeBase'], 1], q0[0, g.id['RightToeBase'], 1]); up = np.array([0, 1., 0]) * (toe - np.percentile(lo, 15)); TT[:, h] += up if g.par[h] < 0 else qrot(qinv(t0[0, g.par[h]]), up)
    if not ARMS: return name, ts, L, TT, round(float(np.linalg.norm(trav * sc)), 2), {k: v for k, v in rep.items() if v > 12}, f'(arms as Mixamo made them, {fps:.0f} frames a second)'
    Rn, r = solve_clip(g, A, ts, L, TT, {'spine': 22, 'loop': bool(loop)}); return name, ts, Rn, TT, round(float(np.linalg.norm(trav * sc)), 2), {k: v for k, v in rep.items() if v > 12}, r.get('left_cm')
if __name__ == '__main__':
    start()
    with Pool(4, start) as p:
        for name, ts, R, T, tr, rep, left in p.imap_unordered(one, JOBS):
            g.j['animations'] = [a for a in g.j['animations'] if a['name'] != name]; g.j['animations'].append({'name': name, 'channels': [], 'samplers': []})
            for i, n in enumerate(g.names):
                if n.startswith('mixamorig_') and not re.search('_End$|(Thumb|Index|Middle|Ring|Pinky)4', n): g.write_rot(name, i, ts, R[:, i])
            a = g.clips()[name]; h = g.id['Hips']; ti = a['samplers'][0]['input']; g.j['accessors'].append({'componentType': 5126, 'type': 'VEC3', 'count': len(ts), 'bufferView': 0}); g.put(len(g.j['accessors']) - 1, T[:, h]); a['samplers'].append({'input': ti, 'output': len(g.j['accessors']) - 1, 'interpolation': 'LINEAR'}); a['channels'].append({'sampler': len(a['samplers']) - 1, 'target': {'node': h, 'path': 'translation'}})
            print(f'{name:12s} {ts[-1]:.2f} s, travelled {tr} m, rest pose differs {rep}, deepest point of the arms left inside {left} cm', flush=True)
    g.save(OUT)
