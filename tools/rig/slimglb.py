#!/usr/bin/env python3
"""Makes a character file smaller to load, nothing to see of it:  python3 tools/rig/slimglb.py file.glb ...
Turns of bones (the clips) are kept as 16 bit numbers instead of 32 (error under .003 degrees), clips that share their times share them in the file, names nobody reads go. The model itself is not touched, every key stays. A file done once is left alone. tools/ship.sh runs it over the people of the corner."""
import json, os, struct, sys
import numpy as np
DT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def slim(f):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin_ = b[28 + n:]
    if j['asset'].get('extras', {}).get('slim'): return
    A, V = j['accessors'], j['bufferViews']; turn, time = set(), set()
    for a in j.get('animations', []):
        for c in a['channels']: s = a['samplers'][c['sampler']]; time.add(s['input']); (turn.add(s['output']) if c['target']['path'] == 'rotation' else None)
    out, views, acc, to, seen = bytearray(), [], [], {}, {}
    for i, a in enumerate(A):
        v = V[a['bufferView']]; t, k = DT[a['componentType']], NC[a['type']]; at = v.get('byteOffset', 0) + a.get('byteOffset', 0); size = np.dtype(t).itemsize * k; step = v.get('byteStride', size)
        raw = np.frombuffer(b''.join(bin_[at + q * step:at + q * step + size] for q in range(a['count'])) if step != size else bin_[at:at + size * a['count']], t).reshape(-1, k); d = {q: a[q] for q in a if q not in ('name', 'bufferView', 'byteOffset')}
        if i in turn and t is np.float32: raw = np.round(np.clip(raw, -1, 1) * 32767).astype(np.int16); d.update(componentType=5122, normalized=True); d.pop('min', 0); d.pop('max', 0)
        mesh = i not in turn and i not in time and 'target' in v; key = None if mesh else (raw.tobytes(), json.dumps(d, sort_keys=True))
        if key in seen and key: to[i] = seen[key]; continue
        # points of the model keep steps of 4 bytes, as the format asks
        w = -(-raw.itemsize * k // 4) * 4 if v.get('target') == 34962 else 0; body = raw.tobytes() if not w or w == raw.itemsize * k else b''.join(r.tobytes().ljust(w, b'\0') for r in raw)
        while len(out) % 4: out.append(0)
        views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(body), **({'byteStride': w} if w else {}), **({'target': v['target']} if 'target' in v else {})}); out += body; d['bufferView'] = len(views) - 1; to[i] = len(acc); acc.append(d)
        if key: seen[key] = to[i]
    def fix(o):
        for m in j['meshes']:
            for p in m['primitives']:
                p['attributes'] = {k: to[i] for k, i in p['attributes'].items()}
                if 'indices' in p: p['indices'] = to[p['indices']]
        for s in j.get('skins', []):
            if 'inverseBindMatrices' in s: s['inverseBindMatrices'] = to[s['inverseBindMatrices']]
        for a in j.get('animations', []):
            for s in a['samplers']: s['input'] = to[s['input']]; s['output'] = to[s['output']]
    if any('targets' in p for m in j.get('meshes', []) for p in m['primitives']) or any('sparse' in a for a in A) or j.get('images'): print('left alone', f); return
    fix(j); j['accessors'], j['bufferViews'] = acc, views; 
    while len(out) % 4: out.append(0)
    j['buffers'] = [{'byteLength': len(out)}]; j['asset'].setdefault('extras', {})['slim'] = 1; J = json.dumps(j, separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4)
    open(f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(out)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(out), 0x004E4942) + bytes(out)); print(f'{f}: {len(b) // 1000} -> {os.path.getsize(f) // 1000} KB')
for f in sys.argv[1:]: slim(f)
