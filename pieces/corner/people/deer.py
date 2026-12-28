"""THE REINDEER (assets/deer/) out of Colin's own model, rigged by tools/deer (models/raw/reindeer_rig.glb, never changed).
python3 -B deer.py ../../../models/raw/reindeer_rig.glb plain.glb deer.png : a second mesh `ink` for outline and shadow, no picture in the file; the paint runs on over the edges of its pieces, so no black shows from afar.
Then: node karen.mjs plain.glb deer.glb <node_modules> deer; deer.png as deer.webp; python3 ../santa/lit.py deer.webp; python3 tools/small.py deer.glb; node far_all.mjs <node_modules's folder>"""
import sys, os, io, copy; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../tools/stocky'))
import numpy as np; from PIL import Image, ImageDraw; from scipy.ndimage import distance_transform_edt; from glb import Glb
src, out, tex = sys.argv[1:4]; g = Glb(src); P, J, W, F = g.skin(); j = g.j; A = g.prim['attributes']; U = g.acc(A['TEXCOORD_0'])
v = j['bufferViews'][j['images'][0]['bufferView']]; o = v.get('byteOffset', 0); T = np.asarray(Image.open(io.BytesIO(bytes(g.bin[o:o + v['byteLength']]))).convert('RGB')); N = len(T)
m = Image.new('1', (N, N)); d = ImageDraw.Draw(m)
for f in F: d.polygon([tuple(U[k] * N) for k in f], fill=1)
i = distance_transform_edt(~np.asarray(m), return_distances=False, return_indices=True); Image.fromarray(T[i[0], i[1]]).resize((1536, 1536), Image.LANCZOS).save(tex)
nodes = j['nodes']; body = next(x for x in nodes if x.get('mesh') is not None); j['meshes'][body['mesh']]['name'] = body['name'] = 'body'; p = copy.deepcopy(g.prim); acc = lambda i: (j['accessors'].append(copy.deepcopy(j['accessors'][i])), len(j['accessors']) - 1)[1]
p['attributes'] = {k: acc(a) for k, a in p['attributes'].items() if 'TEX' not in k}; p['indices'] = acc(p['indices']); j['meshes'].append({'name': 'ink', 'primitives': [p]}); nodes.append({'name': 'ink', 'mesh': len(j['meshes']) - 1, 'skin': body['skin']}); k = nodes.index(body)
(next((x for x in nodes if k in x.get('children', [])), None) or {'children': j['scenes'][0]['nodes']})['children'].append(len(nodes) - 1)
j['materials'] = [{'name': 'deer'}]; [j.pop(k, None) for k in ('images', 'textures', 'samplers')]; [q.update(material=0) for m in j['meshes'] for q in m['primitives']]; g.save(out); print('triangles', len(F))
