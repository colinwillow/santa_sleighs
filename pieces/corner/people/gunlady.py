"""THE GUN SHOP LADY (assets/guns/lady.js) out of Colin's own model, models/characters/gunlady_rig.glb (never changed).
python3 -B gunlady.py gunlady_rig.glb plain.glb gunlady.png : her paint as a file, a second mesh `ink` for outline and shadow. No clips: she sits and knits, lady.js does that.
Then node karen.mjs plain.glb gunlady.glb <node_modules> gunlady, gunlady.png as gunlady.webp (1536), python3 ../santa/lit.py gunlady.webp, python3 tools/small.py gunlady.glb"""
import sys, os, io, copy; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../tools/stocky'))
from PIL import Image; from glb import Glb
# the shop's lamps are orange and so is her paint: her copy is a little cooler, so hair and skin come out nearer to 3_lady.jpg
src, out, tex = sys.argv[1:4]; g = Glb(src); g.skin(); j = g.j; nodes = j['nodes']
v = j['bufferViews'][j['images'][0]['bufferView']]; o = v.get('byteOffset', 0); Image.open(io.BytesIO(bytes(g.bin[o:o + v['byteLength']]))).convert('RGB').point([round(min(255, i * k)) for k in (.93, 1.07, 1.12) for i in range(256)]).save(tex)
body = next(x for x in nodes if x.get('mesh') is not None); i0 = nodes.index(body); j['meshes'][body['mesh']]['name'] = body['name'] = 'body'; p = copy.deepcopy(g.prim); acc_ = lambda i: (j['accessors'].append(copy.deepcopy(j['accessors'][i])), len(j['accessors']) - 1)[1]
p['attributes'] = {k: acc_(a) for k, a in p['attributes'].items() if 'TEX' not in k}; p['indices'] = acc_(p['indices']); j['meshes'].append({'name': 'ink', 'primitives': [p]}); nodes.append({'name': 'ink', 'mesh': len(j['meshes']) - 1, 'skin': body['skin']})
par = next((x for x in nodes if i0 in x.get('children', [])), None); (par['children'] if par else j['scenes'][0]['nodes']).append(len(nodes) - 1)
j['materials'] = [{'name': 'gunlady'}]; [j.pop(k, None) for k in ('images', 'textures', 'samplers')]; [q.update(material=0) for m in j['meshes'] for q in m['primitives']]; g.save(out)
