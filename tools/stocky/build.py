"""python build.py <who> in_plain.glb out_plain.glb: weights + every clip solved on 4 cores (tools/stocky/build.sh wraps the Draco steps)"""
import sys, json, os, time
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from solve import *; from weights import reweight, store; from fingers import close_gaps, FN; from multiprocessing import Pool
who, SRC, OUT = sys.argv[1:4]; ROW = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bodies.json')))[who]; only = sys.argv[4].split(',') if len(sys.argv) > 4 else None
def start():
    global g, A; g = Glb(SRC); ROW.get('weights') and store(g, *reweight(g, ROW['weights'])); g.skin(); A = Arms(g, Body(g)); return g
def one(n):
    ts, R, T = g.sample(n); o = {**ROW['solve'], 'loop': n in ROW['loop'], **ROW['clips'].get(n, {})}; ds = max(1, round((len(ts) - 1) / max(ts[-1], .01) / 24)) if len(ts) > 90 else 1
    k = np.unique(np.r_[np.arange(0, len(ts), ds * (2 if len(ts) > 150 else 1)), len(ts) - 1]); Rn, r = solve_clip(g, A, ts[k], R[k], T[k], o); r['fing'] = close_gaps(g, Rn, bool(re.match('katana|melee|chop|slam|sweep', n))); return n, ts[k], Rn, r
if __name__ == '__main__':
    t = time.time(); start(); L = sorted([n for n in g.clips() if n not in ROW['keep'] and (not only or n in only)], key=lambda n: -g.sample(n)[0].size); nodes = [g.id[k] for k in ('Spine', 'Spine1', 'Spine2')] + [g.id[S + k] for S in ('Left', 'Right') for k in ('Arm', 'ForeArm', 'Hand')]
    with Pool(4, start) as p:
        for n, ts, Rn, r in p.imap_unordered(one, L):
            for i in nodes + r['fing']: g.write_rot(n, i, ts, Rn[:, i])
            print(f"{n:20s} deepest point left {r['left_cm']:.1f} cm, largest turn {r['turn']:.0f} deg", flush=True)
    g.save(OUT); print('done', round(time.time() - t), 's')
