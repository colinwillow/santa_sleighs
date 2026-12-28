"""KAREN'S NECK GROWS OUT OF HER CHEST. python3 -B neck.py in.glb out.glb karen_rig.glb : the last step after karen.mjs, before tools/small.py.
In her model the whole neck hung on the head's bone: with every nod it slid about in the collar like a loose pipe. Now its foot stays with the chest, the middle bends with the neck, only the top goes with the head; the collar stays with the chest; the outline of the neck is as fine as the neck (the coarse one was a black gap beside it)."""
import sys, json, struct; import numpy as np
# heights in metres, standing straight. foot: all chest below, chest gone above; top: all neck below, all head above; axis: middle of the neck [x, z]; round: from here outward it is jaw and hair, not neck; collar: how much of the neck's pull its clothes keep
FOOT, TOP, AXIS, ROUND, COLLAR = [1.452, 1.512], [1.490, 1.566], [.017, .008], [.040, .068], .2
sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
CT = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
class File:
    def __init__(s, f):
        d = open(f, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; s.j = json.loads(d[20:20 + n]); s.b = bytearray(d[28 + n:]); k = s.j['skins'][0]; s.names = [s.j['nodes'][i]['name'].split('mixamorig_')[-1] for i in k['joints']]; s.rest = np.linalg.inv(s.get(k['inverseBindMatrices']).astype(float).reshape(-1, 4, 4).transpose(0, 2, 1))[:, :3, 3]
    def get(s, i):
        a = s.j['accessors'][i]; v = s.j['bufferViews'][a['bufferView']]; t = CT[a['componentType']]; n = NC[a['type']]; z = n * int(t[-1]); o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or z
        return np.stack([np.frombuffer(bytes(s.b[o + k * st:o + k * st + z]), t) for k in range(a['count'])])
    def new(s, old, A, target):
        """a list in the same kind of numbers as the old one, at the end of the file"""
        a = dict(s.j['accessors'][old]); t = CT[a['componentType']]; A = A.astype(t); z = A.shape[1] * int(t[-1]); st = (z + 3) // 4 * 4 if target == 34962 else z; s.b += b'\0' * (-len(s.b) % 4); v = dict(buffer=0, byteOffset=len(s.b), byteLength=st * len(A), target=target)
        if target == 34962: v['byteStride'] = st
        for r in A: s.b += r.tobytes().ljust(st, b'\0')
        s.j['bufferViews'].append(v); a.update(bufferView=len(s.j['bufferViews']) - 1, count=len(A)); a.pop('byteOffset', 0)
        if 'min' in a: a.update(min=A.min(0).tolist(), max=A.max(0).tolist())
        s.j['accessors'].append(a); return len(s.j['accessors']) - 1
    def save(s, f):
        s.b += b'\0' * (-len(s.b) % 4); s.j['buffers'][0]['byteLength'] = len(s.b); h = json.dumps(s.j, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(h) + len(s.b)) + struct.pack('<II', len(h), 0x4E4F534A) + h + struct.pack('<II', len(s.b), 0x004E4942) + bytes(s.b))
g, o = File(sys.argv[1]), File(sys.argv[3]); both = [n for n in o.names if n in g.names]; a = np.array([g.rest[g.names.index(n)] for n in both]); m = np.array([o.rest[o.names.index(n)] for n in both]); k = np.linalg.norm(m - m.mean(0)) / np.linalg.norm(a - a.mean(0)); off = m.mean(0) - a.mean(0) * k; print('scale', round(k, 4), 'worst', np.abs(a * k + off - m).max().round(5))
CHEST, NECK, HEAD = [g.names.index(n) for n in ('Spine2', 'Neck', 'Head')]
def part(name):
    p = next(x for x in g.j['meshes'] if x['name'] == name)['primitives'][0]; A = p['attributes']; P = g.get(A['POSITION']); q = 32767 if P.dtype.kind == 'i' and P.dtype.itemsize == 2 else 127 if P.dtype.kind == 'i' else 1; return p, A, P / q * k + off, g.get(A['JOINTS_0']).copy(), g.get(A['WEIGHTS_0']).astype(float)
def loose(P, F):
    """which corners hang together"""
    ids = np.unique(np.round(P, 4), axis=0, return_inverse=True)[1].reshape(-1); r = np.arange(ids.max() + 1)
    while True:
        q = r.copy(); t = r[ids[F]].min(1)
        for c in range(3): np.minimum.at(q, ids[F[:, c]], t)
        if (q == r).all(): return r[ids]
        r = q
def weights(P, J, W):
    full = W.sum(1).max(); W = W / W.sum(1)[:, None]; near = np.hypot(P[:, 0] - AXIS[0], P[:, 2] - AXIS[1]); on = np.where(J == HEAD, W, 0).sum(1); skin = (on > .98) & (P[:, 1] < 1.60); cloth = (np.where(J == NECK, W, 0).sum(1) > 0) & ~skin & (on < .5)
    h = np.maximum(sm(P[:, 1], *TOP), sm(near, *ROUND) * (P[:, 1] > 1.47)); c = (1 - sm(P[:, 1], *FOOT)) * (1 - h); J, W = J.copy(), W.copy()
    for i in np.where(skin)[0]: J[i] = [HEAD, NECK, CHEST, 0]; W[i] = [h[i], 1 - h[i] - c[i], c[i], 0]
    for i in np.where(cloth)[0]:
        w = {}
        for b, x in zip(J[i], W[i]): keep = COLLAR if b == NECK else 1; w[b] = w.get(b, 0) + x * keep; w[CHEST] = w.get(CHEST, 0) + x * (1 - keep)
        w = sorted(w.items(), key=lambda x: -x[1])[:4]; w += [(0, 0)] * (4 - len(w)); s = sum(x for _, x in w); J[i] = [b for b, _ in w]; W[i] = [x / s for _, x in w]
    R = np.round(W * full); R[np.arange(len(R)), R.argmax(1)] += full - R.sum(1); J[R == 0] = 0; print('neck', int(skin.sum()), 'collar', int(cloth.sum())); return J, R
p, A, P, J, W = part('body'); F = g.get(p['indices']).reshape(-1, 3); J2, W2 = weights(P, J, W)
# the outline there: the coarse triangles out, the skin's own in
ip, IA, iP, iJ, iW = part('ink'); iF = g.get(ip['indices']).reshape(-1, 3); iJ2, iW2 = weights(iP, iJ, iW)
def tube(P, J, W): on = np.where(J == HEAD, W, 0).sum(1) / W.sum(1); return (on > .98) & (P[:, 1] < 1.56) & (np.hypot(P[:, 0] - AXIS[0], P[:, 2] - AXIS[1]) < .062)
out = tube(iP, iJ, iW)[iF].all(1); into = tube(P, J, W)[F].all(1); use = np.unique(F[into]); at = np.full(len(P), -1); at[use] = len(iP) + np.arange(len(use)); print('outline', int(out.sum()), 'coarse triangles out,', int(into.sum()), 'fine ones in')
iF = np.concatenate([iF[~out], at[F[into]]]); extra = {'JOINTS_0': J2, 'WEIGHTS_0': W2}
for n in list(IA): old = {'JOINTS_0': iJ2, 'WEIGHTS_0': iW2}.get(n); old = g.get(IA[n]) if old is None else old; add = extra[n] if n in extra else g.get(A[n]); IA[n] = g.new(IA[n], np.concatenate([old, add[use]]), 34962)
ip['indices'] = g.new(ip['indices'], iF.reshape(-1, 1), 34963); A['JOINTS_0'] = g.new(A['JOINTS_0'], J2, 34962); A['WEIGHTS_0'] = g.new(A['WEIGHTS_0'], W2, 34962); g.save(sys.argv[2])
