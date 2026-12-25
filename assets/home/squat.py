# python3 -B squat.py <glb with the clip `gather`> <out.json>: Mixamo's Gathering_Objects whole: down into a squat (0 to 1.2 s), busy on the floor (1.2 to 3.3), up again (3.3 to 4.7). 15 a second, no fingers; hands.js leads the hands itself.
#   HANDS=1 python3 pieces/corner/santa/clips.py pieces/corner/santa/santa3.glb <retarget-anims/library/clips> clips.glb gather=Gathering_Objects
import sys, os, json, re, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(R, '../../tools/stocky'))
from glb import *
g = Glb(sys.argv[1]); ts, rot, tr = g.sample('gather'); t = np.arange(0, 4.81, 1 / 15); k = [int(np.abs(ts - x).argmin()) for x in t]; q, h = rot[k].copy(), g.id['Hips']
for i in range(1, len(q)): q[i] *= np.where((q[i] * q[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
json.dump({'fps': 15, 'frames': len(k), 'hips': [round(float(v), 4) for v in tr[k][:, h].ravel()], 'tr': {n: [round(float(v), 4) for v in q[:, i].ravel()] for i, n in enumerate(g.names) if n.startswith('mixamorig') and not re.search('Thumb|Index|Middle|Ring|Pinky|_End', n)}}, open(sys.argv[2], 'w'), separators=(',', ':')); print(len(k), 'frames', os.path.getsize(sys.argv[2]))
