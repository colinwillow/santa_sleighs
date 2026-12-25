"""python3 -B there.py in.glb clip out.json : one clip out of a figure's raw file as a small list of its own, so the figure's file stays as it is (30 a second, the same form as santa/reach/elf/*.json)"""
import sys, os, json; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../tools/stocky'))
from glb import *
g = Glb(sys.argv[1]); ts, R, TT = g.sample(sys.argv[2]); n = int(round(ts[-1] * 30)) + 1; i = np.clip((np.arange(n) / 30 / ts[-1] * (len(ts) - 1)).round().astype(int), 0, len(ts) - 1); R, TT = R[i].copy(), TT[i]
for k in range(1, n): R[k] *= np.where((R[k] * R[k - 1]).sum(-1, keepdims=True) < 0, -1, 1)
json.dump({'name': sys.argv[2], 'fps': 30, 'frames': n, 'hips': [round(float(v), 4) for v in TT[:, g.id['Hips']].ravel()], 'tr': {x: [round(float(v), 4) for v in R[:, j].ravel()] for j, x in enumerate(g.names) if x.startswith('mixamorig_') and not x.endswith(('_End', '4'))}}, open(sys.argv[3], 'w'), separators=(',', ':')); print(n, os.path.getsize(sys.argv[3]))
