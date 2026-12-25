#!/usr/bin/env python3
# Which triangles of a body are its hat: writes act/<three|elf>/hat.json { body: [n, [first, count, ...]], ink: likewise, skin: [u, v] a spot of clean skin for the bald head, dome: middle, radii and how far it tips back, in the model's own axes }.
# The model files are only read. python3 -B pieces/corner/santa/act/hatcut.py
import json, struct, numpy as np, os
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../..')
CT = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32, 5120: np.int8, 5122: np.int16}
def load(f, name):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); off = 28 + n
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; t = CT[a['componentType']]; o = off + v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or c * np.dtype(t).itemsize
        r = np.stack([np.frombuffer(b, t, c, o + k * st) for k in range(a['count'])]).astype(float); return r / np.iinfo(t).max if a.get('normalized') else r
    J = [j['nodes'][k]['name'] for k in j['skins'][0]['joints']]; p = [m for m in j['meshes'] if m['name'] == name][0]['primitives'][0]; A = p['attributes']
    P, JJ, W = acc(A['POSITION']), acc(A['JOINTS_0']).astype(int), acc(A['WEIGHTS_0']); w = lambda f: np.where(np.isin(JJ, [k for k, x in enumerate(J) if f(x)]), W, 0).sum(1)
    return P, w(lambda x: x.startswith('hat')), w(lambda x: x == 'mixamorig_Head'), acc(A['TEXCOORD_0']) if 'TEXCOORD_0' in A else None, acc(p['indices']).astype(int).reshape(-1, 3)
WHO = {
    # above the strap of his goggles, and red: the goggles stay on
    'three': dict(glb='pieces/corner/santa/santa3.glb', map='pieces/corner/santa/santa3.webp', over=lambda p: p[:, 1] - (.592 + .47 * p[:, 2]), hat=lambda c: (c[:, 0] > 2.1 * c[:, 1]) & (c[:, 0] > 60), slack=.022, skin=(0, .535, .13), dome=[[0, .558, -.058], [.108, .078, .112], .42]),
    'elf': dict(glb='pieces/corner/people/elf_moves.glb', map='pieces/corner/people/elf.webp', over=lambda p: p[:, 1] - (.385 + .2 * p[:, 0] + .15 * p[:, 2]), hat=lambda c: c[:, 1] > .84 * c[:, 0], slack=.05, skin=(.03, .39, .12), dome=[[-.01, .37, -.025], [.172, .125, .165], 0]) }
runs = lambda t: [int(x) for r in np.split(t, np.where(np.diff(t) != 1)[0] + 1) for x in (r[0], len(r))]
for who, K in WHO.items():
    out = {'dome': K['dome']}; T = np.asarray(Image.open(os.path.join(R, K['map'])).convert('RGB')).astype(float); h, w = T.shape[:2]
    for name in ('body', 'ink'):
        P, hw, hd, U, I = load(os.path.join(R, K['glb']), name); c = P[I].mean(1); o = K['over'](c); near = (hw + hd)[I].min(1) > .4; tail = hw[I].mean(1) > .45
        if U is not None:
            u = U[I].mean(1); col = T[(u[:, 1] % 1 * h).astype(int) % h, (u[:, 0] % 1 * w).astype(int) % w]; cut = tail | near & (o > .004) & (P[I][:, :, 2].max(1) < .075 if who == 'three' else True) | near & (o > -K['slack']) & K['hat'](col)
            k = np.argmin(np.linalg.norm(c - np.array(K['skin']), axis=1) + 9 * (hd[I].min(1) < .5) + 9 * ((col[:, 0] < 190) | (col[:, 0] < 1.25 * col[:, 1]) | (col[:, 0] > 2 * col[:, 1]))); out['skin'] = [round(float(x), 4) for x in u[k]]; print(who, 'skin', col[k])
        else: cut = tail | near & (o > .004) & (P[I][:, :, 2].max(1) < .075 if who == 'three' else True)
        out[name] = [len(I), runs(np.where(cut)[0])]; print(who, name, cut.sum(), 'of', len(I))
    json.dump(out, open(os.path.join(R, 'pieces/corner/santa/act', who, 'hat.json'), 'w'), separators=(',', ':'))
