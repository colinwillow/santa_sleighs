"""SKIP MERRIWEATHER, the rival (docs/STORY.md), out of Colin's own model, models/characters/skip_rig.glb (never changed).
python3 -B skip.py skip_rig.glb plain.glb skip.png keys.npz skip_face.json: his paint as a file, a second mesh `ink` for outline and shadow, and Colin's own four blend shapes (mouth closed, mouth wide, brows up, brows down; from his ARP file, whose points are the same) as a list for face.js. At rest his mouth is a finger open.
Then as for Pat (pat.py): clips.py, node karen.mjs clips.glb skip.glb <node_modules> skip, skip.png as skip.webp, lit.py, small.py, far_all.mjs"""
import sys, os, io, copy, json; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../tools/stocky'))
import numpy as np; from PIL import Image; from scipy.spatial import cKDTree; from glb import Glb
CLIPS = 'idle=Happy_Idle:loop greet=Standing_Greeting laugh=Laughing talk=Talking_1 strut=Strut_Walking:loop bow=Quick_Formal_Bow'
src, out, tex, keys, face = sys.argv[1:6]; g = Glb(src); P, J, W, F = g.skin(); j = g.j; A = g.prim['attributes']; sk = j['skins'][0]; nodes = j['nodes']
v = j['bufferViews'][j['images'][0]['bufferView']]; o = v.get('byteOffset', 0); Image.open(io.BytesIO(bytes(g.bin[o:o + v['byteLength']]))).convert('RGB').save(tex)
# ---- the shapes, in the axes of his head bone: [x, y, z, then dx, dy, dz of closed, wide, up, down], in tenths of a millimetre, one line for each place on his skin that moves
K = np.load(keys); S = P[:, 1].max() / K['b'][:, 1].max(); D = np.concatenate([K[n] for n in ('mouth_closed', 'mouth_wide', 'brows_up', 'brows_down')], 1) * S; B_ = K['b'] * S; k = np.abs(D).max(1) > 2e-5
far = cKDTree(P).query(B_[k])[0].max(); assert far < 1e-3, far; HI = g.acc(sk['inverseBindMatrices']).reshape(-1, 4, 4)[sk['joints'].index(g.id['Head'])].T; R = HI[:3, :3]
rows = np.concatenate([B_[k] @ R.T + HI[:3, 3]] + [D[k][:, i:i + 3] @ R.T for i in (0, 3, 6, 9)], 1); rows = np.unique(np.round(rows * 1e4).astype(int), axis=0); side = (rows[:, :3] / 1e4 - HI[:3, 3]) @ np.linalg.inv(R).T
json.dump({'left': [int(a) for a in side[:, 0] > 0], 'rows': rows.tolist()}, open(face, 'w'), separators=(',', ':')); print('places', len(rows), 'farthest from a point of the game model %.5f m' % far)
body = next(x for x in nodes if x.get('mesh') is not None); j['meshes'][body['mesh']]['name'] = body['name'] = 'body'; p = copy.deepcopy(g.prim); acc_ = lambda i: (j['accessors'].append(copy.deepcopy(j['accessors'][i])), len(j['accessors']) - 1)[1]; p['attributes'] = {k: acc_(a) for k, a in p['attributes'].items() if 'TEX' not in k}; p['indices'] = acc_(p['indices']); j['meshes'].append({'name': 'ink', 'primitives': [p]}); nodes.append({'name': 'ink', 'mesh': len(j['meshes']) - 1, 'skin': body['skin']})
par = next((x for x in nodes if nodes.index(body) in x.get('children', [])), None); (par['children'] if par else j['scenes'][0]['nodes']).append(len(nodes) - 1)
j['materials'] = [{'name': 'skip'}]; [j.pop(k, None) for k in ('images', 'textures', 'samplers')]; [q.update(material=0) for m in j['meshes'] for q in m['primitives']]; g.save(out); print('triangles', len(F))
