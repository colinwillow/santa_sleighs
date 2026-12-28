"""(last steps after everything below: neck.py, her neck; sleeves.py, her forearms) KAREN (pieces/town/karen.js) out of Colin's own model, models/characters/karen_rig.glb (never changed).
python3 -B karen.py karen_rig.glb plain.glb karen.png : her mouth cut open along the painted lips, a bone `jaw` that carries lower lip and chin, teeth and tongue behind it; the frames of her glasses become part of her (paint, ink, shadow) on a bone `specs`, the lenses stay a mesh of their own (`lenses`, body.js); teal specks on sleeves and curlers painted over.
Then the clips from the Mixamo library: HANDS=1 SOFT=1.2 python3 -B ../santa/clips.py plain.glb <retarget-anims/library/clips> clips.glb (list: CLIPS below), node karen.mjs clips.glb karen.glb <node_modules>, karen.png as karen.webp (1792), python3 ../santa/lit.py karen.webp, python3 tools/small.py karen.glb, node far_all.mjs"""
import sys, os, json, struct, io; import numpy as np; sys.dont_write_bytecode = True
from PIL import Image, ImageDraw
CLIPS = 'k_shift=Weight_Shift:loop k_t0=Talking k_t1=Talking_1 k_t2=Talking_2 k_t3=Talking_3 k_ang=Angry_Gesture k_arg=Standing_Arguing:part/0/9 k_secret=Telling_A_Secret k_dis=Dismissing_Gesture_1 k_what=Whatever_Gesture k_shake=Annoyed_Head_Shake k_point=Pointing_2'
# the painted line between her lips: middle x, y there, how far it goes to each side, how much it hangs at the ends. HINGE = where the jaw turns [x, y, z], below her ears. BRIDGE = the bone `specs` that carries her glasses, on her nose
CX, LIP, WIDE, HANG, HINGE, BRIDGE = .0165, 1.5622, .0215, .0055, [.0165, 1.590, .020], [.0165, 1.6515, .1445]
sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
line = lambda x: LIP - HANG * np.minimum(np.abs(x - CX) / WIDE, 1.6) ** 2
src, out, tex = sys.argv[1:4]; d = open(src, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); B = d[28 + n:]; CT = {5126: 'f4', 5123: 'u2', 5125: 'u4', 5121: 'u1'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(i): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = NC[a['type']]; return np.frombuffer(B, CT[a['componentType']], a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c).copy()
def part(name): x = next(x for x in j['nodes'] if x.get('name') == name); p = j['meshes'][x['mesh']]['primitives'][0]; A = p['attributes']; W = acc(A['WEIGHTS_0']).astype(float); W /= W.max(1).max() if W.max() > 1.5 else 1; return dict(P=acc(A['POSITION']).astype(float), N=acc(A['NORMAL']).astype(float), U=acc(A['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in A else None, J=acc(A['JOINTS_0']).astype(int), W=W / W.sum(1, keepdims=True), F=acc(p['indices']).reshape(-1, 3).astype(int))
b, fr, le = part('body'), part('glasses'), part('lenses'); sk = j['skins'][0]; names = [j['nodes'][i]['name'] for i in sk['joints']]; HEAD = names.index('mixamorig_Head'); JAW = len(names); SPECS = JAW + 1; size = None
im = j['images'][0]; v = j['bufferViews'][im['bufferView']]; T = np.asarray(Image.open(io.BytesIO(B[v['byteOffset']:v['byteOffset'] + v['byteLength']])).convert('RGB')).astype(float); size = T.shape[0]

# ---- the paint. Which triangle each spot belongs to
who = Image.new('I', (size, size), -1); dr = ImageDraw.Draw(who)
for i, f in enumerate(b['F']): dr.polygon([tuple(b['U'][k] * size) for k in f], fill=i)
who = np.asarray(who).copy()
from scipy.ndimage import distance_transform_edt, binary_dilation, gaussian_filter
i0 = distance_transform_edt(who < 0, return_distances=False, return_indices=True); near = who[i0[0], i0[1]]; mid = b['P'][b['F']].mean(1); lum = lambda c: c @ np.array([.3, .59, .11])
med = np.zeros((len(b['F']), 3))
for i, f in enumerate(b['F']):
    q = np.array([[.34, .33, .33], [.6, .2, .2], [.2, .6, .2], [.2, .2, .6], [.45, .45, .1], [.1, .45, .45], [.45, .1, .45]]) @ b['U'][f] * size; q = q.astype(int) % size; med[i] = np.median(T[q[:, 1], q[:, 0]], 0)
teal = (T[..., 1] > T[..., 0] - 6) & (T[..., 2] > T[..., 0] * .72); arms = (np.abs(mid[:, 0]) > .22) & (mid[:, 1] > 1.0); mustard = (med[:, 0] > med[:, 2] * 1.9) & (med[:, 0] > 70)
hair = (mid[:, 1] > 1.62) & ((mid[:, 2] < .075) | (mid[:, 1] > 1.74)) & ((np.abs(mid[:, 0] - CX) > .085) | (mid[:, 1] > 1.74))
for mask, base, wide in ((teal & (arms & mustard)[near], np.array([205, 138, 20.]), 4), ((T[..., 2] > T[..., 0] * .80) & (T[..., 1] > T[..., 0] * .84) & hair[near], np.array([186, 142, 104.]), 3)):
    m = gaussian_filter(binary_dilation(mask, iterations=wide).astype(float), 1.5)[..., None]; l = lum(T)[..., None] / lum(base); T = T * (1 - m) + (base * np.clip(l, .35, 1.12)) * m; print('painted over', int(mask.sum()))
# her colours for what had none: a corner of the sheet nothing uses
SPOT = {'frame': (104, 52, 30), 'dark': (44, 14, 16), 'teeth': (226, 212, 176), 'tongue': (168, 72, 70), 'glint': (255, 244, 214), 'robe': (52, 92, 82)}; assert (who[0:60, size - 96:] < 0).all(); at = {}
for i, (k, c) in enumerate(SPOT.items()): x = size - 96 + i * 16; T[0:60, x:x + 16] = c; at[k] = [(x + 8) / size, 24 / size]
Image.fromarray(T.clip(0, 255).round().astype('u1')).save(tex)

# ---- the mouth. Edges are cut, never triangles, so nothing gapes
keys = ('P', 'N', 'U', 'J', 'W')
def blend(a, c, t):
    w = {}
    for q, s in ((a, 1 - t), (c, t)):
        for k in range(4): w[int(b['J'][q][k])] = w.get(int(b['J'][q][k]), 0) + s * b['W'][q][k]
    w = sorted(w.items(), key=lambda x: -x[1])[:4]; w += [(0, 0.)] * (4 - len(w)); s = sum(x for _, x in w); m = lambda k: b[k][a] * (1 - t) + b[k][c] * t; N = m('N'); return dict(P=m('P'), N=N / np.linalg.norm(N), U=m('U'), J=np.array([k for k, _ in w]), W=np.array([x / s for _, x in w]))
def cut(where):
    """where(p, q) -> how far along the edge p..q it is cut, or None"""
    new, rows, F = {}, [], []; base = len(b['P'])
    def mid_(p, q):
        k = (min(p, q), max(p, q))
        if k not in new:
            a, c = k; t = where(b['P'][a], b['P'][c])
            if t is None: new[k] = None
            else: new[k] = base + len(rows); rows.append(blend(a, c, t))
        return new[k]
    for f in b['F']:
        m = [mid_(f[i], f[(i + 1) % 3]) for i in range(3)]; n = sum(x is not None for x in m); a, c, e = f
        if n == 0: F.append(f)
        elif n == 3: F += [[a, m[0], m[2]], [m[0], c, m[1]], [m[2], m[1], e], m]
        else:
            while not (m[0] is not None and (n == 1 or m[1] is not None)): a, c, e = c, e, a; m = m[1:] + m[:1]
            F += [[a, m[0], e], [m[0], c, e]] if n == 1 else [[m[0], c, m[1]], [a, m[0], m[1]], [a, m[1], e]]
    if rows:
        for k in keys: b[k] = np.concatenate([b[k], np.stack([r[k] for r in rows])])
    b['F'] = np.array(F)
box = lambda p: abs(p[0] - CX) < .050 and 1.518 < p[1] < 1.586 and p[2] > .070
for lim in (.016, .0085): cut(lambda p, q: .5 if box(p) and box(q) and np.linalg.norm(p - q) > lim else None)
inside = lambda p: abs(p[0] - CX) < WIDE * 1.15 and abs(p[1] - LIP) < .03 and p[2] > .09; h = lambda p: p[1] - line(p[0])
# corners that lie almost on the line are put on it
for i, p in enumerate(b['P']):
    if inside(p) and abs(h(p)) < .0016: b['P'][i][1] = line(p[0])
cut(lambda p, q: (lambda t: t if h(p) * h(q) < 0 and min(abs(h(p)), abs(h(q))) > 1e-6 else None)(h(p) / (h(p) - h(q) + 1e-12)) if inside(p) and inside(q) else None)
P = b['P']; on = np.array([inside(p) and abs(h(p)) < 4e-4 for p in P]); lip = on & (np.abs(P[:, 0] - CX) < WIDE); print('corners on the lip line', int(lip.sum()))
low = np.array([P[f][~on[f]][:, 1].mean() < line(P[f][:, 0].mean()) if (~on[f]).any() else False for f in b['F']]); twin = {}
for i in np.where(lip)[0]: twin[int(i)] = len(b['P']) + len(twin)
idx = list(twin)
for k in keys: b[k] = np.concatenate([b[k], b[k][idx]])
for fi in np.where(low)[0]: b['F'][fi] = [twin.get(int(x), int(x)) for x in b['F'][fi]]
P = b['P']; isT = np.zeros(len(P), bool); isT[len(P) - len(idx):] = True; isU = np.zeros(len(P), bool); isU[idx] = True
# how much of each corner the jaw carries: lower lip and chin all of it, fading towards the ears and under the chin; at the ends of the mouth nothing
dx = np.abs(P[:, 0] - CX); under = line(P[:, 0]) - P[:, 1]; w = sm(under, -.0005, .0005 + np.maximum(0, dx - WIDE * .5) * .9 + 1e-6); w[isT] = 1; w *= np.where(under < .012, 1 - .85 * sm(dx, WIDE * .45, WIDE * 1.05) * (1 - sm(under, .002, .012)), 1); w[isU] = 0
w *= sm(P[:, 2], .050, .100) * (1 - sm(dx, .055, .085)) * (P[:, 1] > 1.47); hw = (b['W'] * (b['J'] == HEAD)).sum(1); w *= hw
def add(q, i, wj):
    k = {int(q['J'][i][c]): q['W'][i][c] for c in range(4) if q['W'][i][c] > 0}; k[HEAD] = k.get(HEAD, 0) - wj; k[JAW] = wj; l = [(a, x) for a, x in sorted(k.items(), key=lambda x: -x[1]) if x > 1e-4][:4]; l += [(0, 0.)] * (4 - len(l)); s = sum(x for _, x in l); q['J'][i] = [a for a, _ in l]; q['W'][i] = [x / s for _, x in l]
for i in np.where(w > .002)[0]: add(b, i, w[i])
seen = {}; U = [i for i in idx if not (seen.setdefault(round(P[i][0], 5), i) != i)]; U.sort(key=lambda i: P[i][0]); print('mouth', [P[i].round(4).tolist() for i in U])
# what is behind: dark, a row of teeth, a tongue. Both sides of every triangle, they are few
rows, FF = [], []; wide_at = lambda x: 1 - .85 * float(sm(abs(x - CX), WIDE * .45, WIDE * 1.05))
def pt(p, col, wj): rows.append((p, at[col], wj)); return len(P) + len(rows) - 1
def quad(a, c, e, f): FF.extend([[a, c, e], [a, e, f], [a, e, c], [a, f, e]])
up, lo, ub, lb = [], [], [], []
for i in U: p = P[i]; k = wide_at(p[0]); up.append(pt(p + [0, .0006, -.0012], 'dark', 0)); lo.append(pt(p + [0, -.0006, -.0012], 'dark', k)); q = np.array([CX + (p[0] - CX) * .9, p[1], p[2] - .030]); ub.append(pt(q + [0, .006, 0], 'dark', 0)); lb.append(pt(q + [0, -.004, 0], 'dark', k))
for a in range(len(U) - 1): quad(up[a], up[a + 1], ub[a + 1], ub[a]); quad(lo[a], lo[a + 1], lb[a + 1], lb[a]); quad(ub[a], ub[a + 1], lb[a + 1], lb[a])
for a in (0, -1): quad(up[a], ub[a], lb[a], lo[a])
xs = np.array([P[i][0] for i in U]); zs = np.array([P[i][2] for i in U]); ys = np.array([P[i][1] for i in U])
tt = []
for x in np.linspace(CX - WIDE * .66, CX + WIDE * .66, 7): z = np.interp(x, xs, zs) - .0045; y = np.interp(x, xs, ys); tt.append((pt(np.array([x, y + .003, z]), 'teeth', 0), pt(np.array([x, y - .0052, z - .0005]), 'teeth', 0)))
for a in range(6): quad(tt[a][0], tt[a + 1][0], tt[a + 1][1], tt[a][1])
to = []
for x in np.linspace(-1, 1, 7): z = np.interp(CX + x * .010, xs, zs); to.append([pt(np.array([CX + x * .012, LIP - .0035 + .004 * (1 - x * x) * g, z - .007 - .010 * k]), 'tongue', 1) for k, g in ((0, 0), (.25, 1), (1.6, .8))])
for a in range(6):
    for c in range(2): quad(to[a][c], to[a + 1][c], to[a + 1][c + 1], to[a][c + 1])
# a glint on each lens, a short curved stroke and a dot, just in front of the glass: opaque, so the tint can be a pure multiplication
GL = len(rows)
for c in (-.0472, .0795):
    q = le['P'][np.sign(le['P'][:, 0] - CX) == np.sign(c - CX)]; k = np.linalg.lstsq(np.c_[q[:, :2], np.ones(len(q))], q[:, 2], rcond=None)[0]; g = lambda a, r: np.array([c + np.cos(a) * r, BRIDGE[1] + np.sin(a) * r, np.dot(k, [c + np.cos(a) * r, BRIDGE[1] + np.sin(a) * r, 1]) + .0022]); arc = []
    for i in range(6): a = 1.72 + i * .11; w = .0028 * np.sin((i + .35) / 5.7 * np.pi); arc.append((pt(g(a, .0375 - w), 'glint', 0), pt(g(a, .0375 + w), 'glint', 0)))
    for i in range(5): quad(arc[i][0], arc[i + 1][0], arc[i + 1][1], arc[i][1])
    d_ = [pt(g(2.46 + x, .0375 + y), 'glint', 0) for x, y in ((-.05, 0), (0, .0019), (.05, 0), (0, -.0019))]; quad(*d_)
m = len(rows); b['P'] = np.concatenate([P, [r[0] for r in rows]]); b['U'] = np.concatenate([b['U'], [r[1] for r in rows]]); b['N'] = np.concatenate([b['N'], np.tile([0, 0, 1.], (m, 1))]); b['J'] = np.concatenate([b['J'], [[HEAD, JAW, 0, 0]] * GL + [[SPECS, 0, 0, 0]] * (m - GL)]); b['W'] = np.concatenate([b['W'], [[1 - r[2], r[2], 0, 0] for r in rows]]); nosk = len(b['F']); b['F'] = np.concatenate([b['F'], FF])
# ---- cloth across the inside of her skirt, a little above the hem: when she sits in the snow nobody looks into an empty coat
HEM = .455; q = b['P']; ring = np.where((q[:, 1] > .40) & (q[:, 1] < .54))[0]; an = np.arctan2(q[ring, 2], q[ring, 0]); rad = np.hypot(q[ring, 0], q[ring, 2]); o = len(q); new = []
def like(i): return b['J'][i], b['W'][i]
for k in range(18):
    a = k / 18 * 2 * np.pi; near_ = np.abs(np.angle(np.exp(1j * (an - a)))) < .22; r = rad[near_].max() * .90; i = ring[near_][rad[near_].argmax()]
    for f in (1, .55): new.append((np.array([np.cos(a) * r * f, HEM + .02 * (1 - f) + (.012 if k % 2 else 0) * f, np.sin(a) * r * f]), *like(i)))
L_, R_ = names.index('mixamorig_LeftUpLeg'), names.index('mixamorig_RightUpLeg'); new.append((np.array([0, HEM + .02, 0]), np.array([L_, R_, 0, 0]), np.array([.5, .5, 0, 0]))); C_ = o + 36; cap = []
for k in range(18): a, c = o + k * 2, o + (k + 1) % 18 * 2; cap += [[a, c, a + 1], [c, c + 1, a + 1], [a + 1, c + 1, C_]]
cap = np.array(cap); n0 = np.cross(new[2][0] - new[0][0], new[1][0] - new[0][0]); cap = cap if n0[1] < 0 else cap[:, ::-1]
b['P'] = np.concatenate([q, [x[0] for x in new]]); b['J'] = np.concatenate([b['J'], [x[1] for x in new]]); b['W'] = np.concatenate([b['W'], [x[2] for x in new]]); b['N'] = np.concatenate([b['N'], np.tile([0, -1., 0], (37, 1))]); b['U'] = np.concatenate([b['U'], np.tile(at['robe'], (37, 1))]); b['F'] = np.concatenate([b['F'][:nosk], cap, b['F'][nosk:]]); nosk += len(cap)
# ---- the frames: part of her now
o = len(b['P']); fr['J'][:] = le['J'][:] = [SPECS, 0, 0, 0]; fr['W'][:] = le['W'][:] = [1, 0, 0, 0]; fr['U'] = np.tile(at['frame'], (len(fr['P']), 1))
for k in keys: b[k] = np.concatenate([b[k], fr[k]])
b['F'] = np.concatenate([b['F'][:nosk], fr['F'] + o, b['F'][nosk:]]); INKED = nosk + len(fr['F'])
# ---- written anew: skeleton with the jaw, body, lenses, no picture
def qrot(q, v): u = np.array(q[:3]); t = 2 * np.cross(u, v); return np.array(v) + q[3] * t + np.cross(u, t)
def qmul(a, c): ax, ay, az, aw = a; bx, by, bz, bw = c; return [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz]
N = j['nodes']; par = {c: i for i, x in enumerate(N) for c in x.get('children', [])}; hn = sk['joints'][HEAD]
def world(i): x = N[i]; t, q = np.array(x.get('translation', [0, 0, 0.])), x.get('rotation', [0, 0, 0, 1.]); return (t, q) if i not in par else (lambda T, Q: (T + qrot(Q, t), qmul(Q, q)))(*world(par[i]))
HT, HQ = world(hn); HI = [-HQ[0], -HQ[1], -HQ[2], HQ[3]]; ib = acc(sk['inverseBindMatrices']).astype('f4')
for name, at_ in (('jaw', HINGE), ('specs', BRIDGE)):
    N.append({'name': name, 'translation': [float(x) for x in qrot(HI, np.array(at_) - HT)], 'rotation': [float(x) for x in HI]}); N[hn].setdefault('children', []).append(len(N) - 1); sk['joints'].append(len(N) - 1); M = np.eye(4); M[:3, 3] = -np.array(at_); ib = np.concatenate([ib, M.T.reshape(1, 16)])
buf = bytearray(); views, accs = [], []
def put(a, t, ty, mm=False):
    while len(buf) % 4: buf.append(0)
    a = np.asarray(a).astype(CT[t]); views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': a.nbytes}); buf.extend(a.tobytes()); x = {'bufferView': len(views) - 1, 'componentType': t, 'count': len(a), 'type': ty}
    if mm: x['min'] = a.min(0).tolist(); x['max'] = a.max(0).tolist()
    accs.append(x); return len(accs) - 1
def prim(q, F, mat, uv=True): A = {'POSITION': put(q['P'], 5126, 'VEC3', True), 'NORMAL': put(q['N'] / np.linalg.norm(q['N'], axis=1, keepdims=True), 5126, 'VEC3'), 'JOINTS_0': put(q['J'], 5121, 'VEC4'), 'WEIGHTS_0': put(q['W'], 5126, 'VEC4')}; A.update({'TEXCOORD_0': put(q['U'], 5126, 'VEC2')} if uv else {}); return {'attributes': A, 'indices': put(F.reshape(-1, 1), 5123, 'SCALAR'), 'material': mat}
for x in N:
    if 'mesh' in x: x.update({'mesh': {'body': 0, 'glasses': 2, 'lenses': 1}[x['name']]})
    if x.get('name') == 'glasses': x['name'] = 'ink'
sk['inverseBindMatrices'] = put(ib, 5126, 'MAT4'); j.update(meshes=[{'name': 'body', 'primitives': [prim(b, b['F'], 0)]}, {'name': 'lenses', 'primitives': [prim(le, le['F'], 1, False)]}, {'name': 'ink', 'primitives': [prim(b, b['F'][:INKED], 0, False)]}], materials=[{'name': 'karen'}, {'name': 'lenses'}], accessors=accs, bufferViews=views, buffers=[{'byteLength': len(buf)}], animations=[]); [j.pop(k, None) for k in ('images', 'textures', 'samplers', 'animations')]
J = json.dumps(j).encode(); J += b' ' * (-len(J) % 4); buf += b'\0' * (-len(buf) % 4); j2 = struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(buf)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf); open(out, 'wb').write(j2); print('triangles', len(b['F']), 'ink', INKED)
