# python3 -B bake.py <glb with the clips, from clips.py> name=clip:from:to ... : whole-body moves for weapons -> name.json (30 a second, same form as sit/*.json), read by act.js
import sys, os, json
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(R, '../../../../tools/stocky'))
from glb import *
g = Glb(sys.argv[1]); OUT = os.environ.get('OUT', R)
for a in sys.argv[2:]:
    name, r = a.split('='); c, A, B = (r.split(':') + ['0', '99'])[:3]; ts, rot, tr = g.sample(c); t = np.arange(float(A), min(float(B), ts[-1]) + 1e-6, 1 / 30); k = [int(np.abs(ts - x).argmin()) for x in t]; q, p, h = rot[k].copy(), tr[k], g.id['Hips']
    for i in range(1, len(q)): q[i] *= np.where((q[i] * q[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    json.dump({'fps': 30, 'frames': len(k), 'hips': [round(float(v), 4) for v in p[:, h].ravel()], 'tr': {n: [round(float(v), 4) for v in q[:, i].ravel()] for i, n in enumerate(g.names) if n.startswith('mixamorig') and np.abs(q[:, i] - g.R[i]).max() > 1e-4}}, open(os.path.join(OUT, name + '.json'), 'w'), separators=(',', ':')); print(name, len(k), 'frames')
