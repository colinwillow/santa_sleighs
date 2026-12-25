# python3 -B clip.py <glb with the clips, from pieces/corner/santa/clips.py>: the second swing in Mixamo's Heavy_Weapon_Swing (hands from low in front of him round his right side up onto his shoulder) -> swing.json, 30 a second. Fingers are left out, hold.js closes them.
#   HANDS=1 python3 pieces/corner/santa/clips.py <plain santa3_rig.glb> <retarget-anims/library/clips> clips.glb heave=Heavy_Weapon_Swing
import sys, os, json, re, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(R, '../../tools/stocky'))
from glb import *
g = Glb(sys.argv[1]); ts, rot, tr = g.sample('heave'); t = np.arange(3.2, 5.01, 1 / 30); k = [int(np.abs(ts - x).argmin()) for x in t]; q, h = rot[k].copy(), g.id['Hips']
for i in range(1, len(q)): q[i] *= np.where((q[i] * q[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
json.dump({'fps': 30, 'from': 3.2, 'frames': len(k), 'hips': [round(float(v), 4) for v in tr[k][:, h].ravel()], 'tr': {n: [round(float(v), 4) for v in q[:, i].ravel()] for i, n in enumerate(g.names) if n.startswith('mixamorig') and not re.search('Thumb|Index|Middle|Ring|Pinky|_End', n) and np.abs(q[:, i] - g.R[i]).max() > 1e-4}}, open(os.path.join(R, 'swing.json'), 'w'), separators=(',', ':')); print(len(k), 'frames', os.path.getsize(os.path.join(R, 'swing.json')))
