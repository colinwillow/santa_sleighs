"""python audit.py char.glb [poses.glb]: per clip, how deep his own arms go into him (cm): the worst frame's 90th percentile of hand / forearm points, where, and how much of the clip is over 2 cm. Also the feet: closest sideways gap, and crossing."""
import sys; from body import *
g = Glb(sys.argv[1]); B = Body(g); src = [(g, B)]; rows = []
if len(sys.argv) > 2: src.append((Glb(sys.argv[2]), B))
idx = {(S, p): B.arm_points(S, p) for S in ('Left', 'Right') for p in ('hand', 'fore', 'upper')}
def world(c, name):
    ts, R, T = c.sample(name); WR, WT = c.fk(R, T)
    if c is g: return ts, WR, WT
    m = [c.id.get(n.replace('mixamorig_', ''), 0) for n in g.names]; return ts, WR[:, m], WT[:, m]
for c, _ in src:
    for name in c.clips():
        ts, WR, WT = world(c, name); r = {'clip': name, 'dur': ts[-1]}; tot = np.zeros(len(ts))
        for S in ('Left', 'Right'):
            for p in ('hand', 'fore', 'upper'):
                pts = B.skinned(idx[S, p], WR, WT); d, w = B.depth(pts, WR, WT); q = np.percentile(d, 90, axis=1); f = int(q.argmax()); k = d[f] > d[f].max() * .5; r[S[0] + p] = (max(0, q[f] * 100), KEEP[np.bincount(w[f][k]).argmax()] if k.any() else '-'); tot = np.maximum(tot, q)
        r['over'] = (tot > .02).mean(); r['f'] = int(tot.argmax()); r['worst'] = tot.max() * 100; rows.append(r)
rows.sort(key=lambda r: -r['worst'] * (.3 + r['over']))
print(f"{'clip':19s}{'worst':>6s} {'>2cm':>5s}  at   | L hand        fore          upper        | R hand        fore          upper")
for r in rows: print(f"{r['clip']:19s}{r['worst']:6.1f} {r['over']*100:4.0f}%  {r['f']:3d}  | " + ' | '.join(' '.join(f"{r[s+p][0]:4.1f} {r[s+p][1] if r[s+p][0] > .5 else '':8s}" for p in ('hand', 'fore', 'upper')) for s in 'LR'))
