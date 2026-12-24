"""A GLB as numpy (after `gltf-transform copy`, which undoes Draco): skeleton, skin, clips. Clips and weights are changed in place and written back; nothing goes through Blender,
so a finished character can be corrected without re-running its whole build."""
import json, struct, numpy as np
CT = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def qmul(a, b):
    ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0)
    return np.stack([aw*bx+ax*bw+ay*bz-az*by, aw*by-ax*bz+ay*bw+az*bx, aw*bz+ax*by-ay*bx+az*bw, aw*bw-ax*bx-ay*by-az*bz], -1)
def qinv(q): return q * np.array([-1, -1, -1, 1.])
def qrot(q, v):
    u = q[..., :3]; t = 2 * np.cross(u, v); return v + q[..., 3:4] * t + np.cross(u, t)
def qnorm(q): return q / np.maximum(np.linalg.norm(q, axis=-1, keepdims=True), 1e-12)
def rotvec(r):
    a = np.linalg.norm(r, axis=-1, keepdims=True); s = np.where(a > 1e-8, np.sin(a / 2) / np.maximum(a, 1e-8), .5); return np.concatenate([r * s, np.cos(a / 2)], -1)
def qbetween(a, b):
    a = a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9); b = b / np.maximum(np.linalg.norm(b, axis=-1, keepdims=True), 1e-9); w = 1 + (a * b).sum(-1, keepdims=True); return qnorm(np.concatenate([np.cross(a, b), np.maximum(w, 1e-6)], -1))
def slerp(a, b, t):
    d = (a * b).sum(-1, keepdims=True); b = np.where(d < 0, -b, b); d = np.clip(np.abs(d), 0, 1); th = np.arccos(d); s = np.sin(th); t = np.asarray(t); small = s < 1e-5
    return qnorm(np.where(small, a * (1 - t) + b * t, (np.sin((1 - t) * th) * a + np.sin(t * th) * b) / np.where(small, 1, s)))
class Glb:
    def __init__(s, path):
        d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; s.j = json.loads(d[20:20 + n]); s.bin = bytearray(d[28 + n:]); s.extra = {}
        N = s.j['nodes']; s.names = [x.get('name', '') for x in N]; s.id = {}
        for i, x in enumerate(s.names): s.id.setdefault(x.replace('mixamorig_', '').replace('mixamorig:', ''), i)
        s.par = [-1] * len(N)
        for i, x in enumerate(N):
            for c in x.get('children', []): s.par[c] = i
        s.order = []; st = [i for i in range(len(N)) if s.par[i] < 0]
        while st: i = st.pop(0); s.order.append(i); st += N[i].get('children', [])
        s.T = np.array([x.get('translation', [0, 0, 0]) for x in N], float); s.R = np.array([x.get('rotation', [0, 0, 0, 1]) for x in N], float); s.S = np.array([x.get('scale', [1, 1, 1]) for x in N], float)
    def acc(s, i):
        a = s.j['accessors'][i]; v = s.j['bufferViews'][a['bufferView']]; t = np.dtype(CT[a['componentType']]).newbyteorder('<'); c = NC[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or t.itemsize * c
        r = np.lib.stride_tricks.as_strided(np.frombuffer(s.bin, t, offset=o, count=((a['count'] - 1) * st) // t.itemsize + c), (a['count'], c), (st, t.itemsize)).copy()
        return r.astype(float) / np.iinfo(t).max if a.get('normalized') else r
    def put(s, i, arr):
        """a new value for accessor i (its own buffer view, 32-bit floats unless it holds whole numbers)"""
        a = s.j['accessors'][i]; arr = np.asarray(arr); f = arr.dtype.kind == 'f'; arr = arr.astype('<f4' if f else np.dtype(CT[a['componentType']])); b = arr.tobytes()
        while len(s.bin) % 4: s.bin += b'\0'
        s.j['bufferViews'].append({'buffer': 0, 'byteOffset': len(s.bin), 'byteLength': len(b)}); s.bin += b; a.update(bufferView=len(s.j['bufferViews']) - 1, byteOffset=0, count=len(arr))
        if f: a['componentType'] = 5126; a.pop('normalized', None)
        if 'min' in a: arr = arr.reshape(len(arr), -1); a['min'] = [float(x) for x in arr.min(0)]; a['max'] = [float(x) for x in arr.max(0)]
    def skin(s):
        """the biggest skinned mesh: P (bind positions), J (node index), W, F, inverse bind matrices per node"""
        best = None
        for ni, x in enumerate(s.j['nodes']):
            if 'mesh' in x and 'skin' in x:
                for pi, p in enumerate(s.j['meshes'][x['mesh']]['primitives']):
                    c = s.j['accessors'][p['attributes']['POSITION']]['count']
                    if not best or c > best[0]: best = (c, x['skin'], p)
        _, sk, p = best; s.prim = p; K = s.j['skins'][sk]; jn = np.array(K['joints']); ib = s.acc(K['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); s.jn = jn; s.ibm = {int(n): ib[i] for i, n in enumerate(jn)}
        J = s.acc(p['attributes']['JOINTS_0']).astype(int); W = s.acc(p['attributes']['WEIGHTS_0']).astype(float); W /= W.sum(1, keepdims=True); return s.acc(p['attributes']['POSITION']).astype(float), jn[J], W, s.acc(p['indices']).reshape(-1, 3).astype(int)
    def clips(s): return {a['name']: a for a in s.j.get('animations', [])}
    def sample(s, name, fps=None):
        """-> times, R[frame, node, 4], T[frame, node, 3]: the clip on its own densest clock"""
        a = s.clips()[name]; ts = max((s.acc(c['input'])[:, 0] for c in a['samplers']), key=len); R = np.repeat(s.R[None], len(ts), 0); T = np.repeat(s.T[None], len(ts), 0)
        for ch in a['channels']:
            sm = a['samplers'][ch['sampler']]; n = ch['target']['node']; p = ch['target']['path']; t = s.acc(sm['input'])[:, 0]; v = s.acc(sm['output']).astype(float)
            if p == 'scale': continue
            i = np.clip(np.searchsorted(t, ts, 'right') - 1, 0, max(0, len(t) - 2)); k = np.minimum(i + 1, len(t) - 1); u = np.clip((ts - t[i]) / np.maximum(t[k] - t[i], 1e-9), 0, 1)[:, None]
            if p == 'rotation': R[:, n] = slerp(v[i], v[k], u)
            else: T[:, n] = v[i] * (1 - u) + v[k] * u
        return ts, R, T
    def fk(s, R, T):
        """local -> world: WR[f, n, 4], WT[f, n, 3] (scales are 1 on these rigs)"""
        WR, WT = R.copy(), T.copy()
        for i in s.order:
            p = s.par[i]
            if p >= 0: WR[:, i] = qmul(WR[:, p], R[:, i]); WT[:, i] = WT[:, p] + qrot(WR[:, p], T[:, i] * s.S[p])
        return WR, WT
    def write_rot(s, name, node, ts, q):
        """the clip's rotation track of `node` := q on the clock ts (made if the clip has none)"""
        a = s.clips()[name]; q = qnorm(q).copy()
        for i in range(1, len(q)):
            if (q[i] * q[i - 1]).sum() < 0: q[i] = -q[i]
        ch = next((c for c in a['channels'] if c['target']['node'] == node and c['target']['path'] == 'rotation'), None); A = s.j['accessors']
        def new(arr, ty): A.append({'componentType': 5126, 'type': ty, 'count': len(arr), 'bufferView': 0, **({'min': [0], 'max': [0]} if ty == 'SCALAR' else {})}); s.put(len(A) - 1, np.asarray(arr, float)); return len(A) - 1
        key = (len(ts), float(ts[-1]), name); ti = s.extra.get(key)
        if ti is None: ti = s.extra[key] = new(np.asarray(ts)[:, None], 'SCALAR')
        a['samplers'].append({'input': ti, 'output': new(q, 'VEC4'), 'interpolation': 'LINEAR'}); si = len(a['samplers']) - 1
        if ch: ch['sampler'] = si
        else: a['channels'].append({'sampler': si, 'target': {'node': node, 'path': 'rotation'}})
    def save(s, path):
        s.j['buffers'] = [{'byteLength': len(s.bin)}]; j = json.dumps(s.j, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); b = bytes(s.bin) + b'\0' * (-len(s.bin) % 4)
        open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(b)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(b), b'BIN\0') + b)
