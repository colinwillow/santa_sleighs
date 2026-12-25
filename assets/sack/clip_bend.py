# python3 -B clip_bend.py <glb with the clip>: the deep bend in Mixamo's Gathering_Objects, 1.0 to 2.8 s -> bend.json, 10 a second, no fingers. reach.js lays it over him and moves the right arm itself.
#   HANDS=1 python3 pieces/corner/santa/clips.py <plain santa3_rig.glb> <retarget-anims/library/clips> clips.glb gather=Gathering_Objects
import sys, os, json, re, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(R, '../../tools/stocky'))
from glb import *
g = Glb(sys.argv[1]); ts, rot, tr = g.sample('gather'); t = np.arange(1.0, 2.81, .1); k = [int(np.abs(ts - x).argmin()) for x in t]; q, h = rot[k].copy(), g.id['Hips']
for i in range(1, len(q)): q[i] *= np.where((q[i] * q[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
json.dump({'fps': 10, 'frames': len(k), 'hips': [round(float(v), 4) for v in tr[k][:, h].ravel()], 'tr': {n: [round(float(v), 4) for v in q[:, i].ravel()] for i, n in enumerate(g.names) if n.startswith('mixamorig') and not re.search('Thumb|Index|Middle|Ring|Pinky|_End', n)}}, open(os.path.join(R, 'bend.json'), 'w'), separators=(',', ':')); print(len(k), 'frames', os.path.getsize(os.path.join(R, 'bend.json')))
