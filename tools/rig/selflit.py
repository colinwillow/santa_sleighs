# selflit.py in.glb [out.glb] [strength=.35]: every character and prop carries a self-illuminated texture (Colin's rule).
# Points emissiveTexture at the colour texture, so nothing grows and nothing goes black in the dark. Edits only the JSON part of the file; bones, clips and weights stay as they are.
import json, struct, sys
src = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else src; k = float(sys.argv[3]) if len(sys.argv) > 3 else .35
b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); rest = b[20 + n:]; done = 0
for m in j.get('materials', []):
    t = m.get('pbrMetallicRoughness', {}).get('baseColorTexture')
    if t and 'emissiveTexture' not in m: m['emissiveTexture'] = dict(t); m['emissiveFactor'] = [k] * 3; done += 1
s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
open(out, 'wb').write(struct.pack('<4sII', b'glTF', 2, 20 + len(s) + len(rest)) + struct.pack('<I4s', len(s), b'JSON') + s + rest)
print(src, 'materials lit:', done, 'of', len(j.get('materials', [])))
