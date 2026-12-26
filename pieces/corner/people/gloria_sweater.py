# python3 -B gloria_sweater.py plain.glb gloria_sweater.json gloria_knit.webp : the Christmas sweaters of Gloria's act (ours). One shape laid round her body: a tube for the trunk, hanging straight down from the widest place above it to below her hips, a rolled collar, two sleeves to the wrist; weights from the skin below it. Four of them knitted, stitch by stitch, in one picture.
import sys, json, struct, numpy as np
from PIL import Image, ImageFilter
src, out, pic = sys.argv[1:4]
d = open(src, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + n]); b = d[28 + n:]
T = {5126: 'f4', 5123: 'u2', 5121: 'u1', 5125: 'u4'}; C = {'SCALAR': 1, 'VEC3': 3, 'VEC2': 2, 'VEC4': 4, 'MAT4': 16}
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; return np.frombuffer(b, T[a['componentType']], a['count'] * C[a['type']], v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], -1)
q = J['meshes'][0]['primitives'][0]; at = q['attributes']; P = acc(at['POSITION']); I = acc(at['JOINTS_0']); W = acc(at['WEIGHTS_0']).astype(float); F = acc(q['indices']).reshape(-1, 3); N = [J['nodes'][j]['name'] for j in J['skins'][0]['joints']]
S = lambda k: N.index('mixamorig_' + k); D = np.zeros((len(P), len(N)))
for c in range(4): np.add.at(D, (np.arange(len(P)), I[:, c]), W[:, c])
D /= D.sum(1, keepdims=True)
# many points on every triangle, each with its weights
K = 9; bc = np.array([(i / K, j / K, 1 - i / K - j / K) for i in range(K + 1) for j in range(K + 1 - i)]); X = np.einsum('kc,fcd->fkd', bc, P[F]).reshape(-1, 3); Y = np.einsum('kc,fcd->fkd', bc, D[F]).reshape(-1, len(N))
hair = Y[:, [i for i, k in enumerate(N) if k in ('mixamorig_Head', 'hat_01', 'hat_02', 'ear_l', 'ear_r')]].sum(1) > .5; X, Y = X[~hair], Y[~hair]
HEM, COLLAR, A, AS = .515, 1.25, 32, 14
ys = np.array([.515, .54, .585, .635, .69, .745, .80, .855, .91, .965, 1.02, 1.07, 1.11, 1.145, 1.175, 1.20, 1.212, 1.22, 1.228])
def blur(r, k=1):
    for _ in range(k): r = np.maximum(r, (np.roll(r, 1, 1) + r * 2 + np.roll(r, -1, 1)) / 4)
    for _ in range(k): r = (np.roll(r, 1, 1) + r * 2 + np.roll(r, -1, 1)) / 4
    return r
def tube(par, ang, rad, want, m, na, reach, zero):
    R = np.zeros((len(par), na)); w = np.zeros((len(par), na, len(N))); a1 = (np.arange(na) / na) * 2 * np.pi
    for i, u in enumerate(par):
        for j, a in enumerate(a1):
            near = (np.abs(want - u) < reach) & (np.abs((ang - a + np.pi) % (2 * np.pi) - np.pi) < 2.2 * np.pi / na); 
            if near.any(): r = rad[near]; R[i, j] = r.max(); top = r > r.max() - .05; w[i, j] = Y[near][top].mean(0)
    for _ in range(12):
        z = R == 0
        if not z.any(): break
        R = np.where(z, np.maximum(np.roll(R, 1, 1), np.roll(R, -1, 1)), R); w = np.where(z[..., None], np.roll(w, 1, 1) + np.roll(w, -1, 1), w)
    for _ in range(3): w = w + .5 * (np.roll(w, 1, 1) + np.roll(w, -1, 1)); w[1:-1] = w[1:-1] + .3 * (w[2:] + w[:-2]); w /= np.maximum(w.sum(-1, keepdims=True), 1e-9)
    return R + m, w
parts = []
def grid(kind, R, w, pos, uv, par, na):
    p, u, W4, I4 = [], [], [], []
    for i in range(len(par)):
        for j in range(na + 1):
            jj = j % na; p.append(pos(i, j / na * 2 * np.pi, R[i, jj])); u.append(uv(i, j / na)); o = np.argsort(-w[i, jj])[:4]; v = w[i, jj][o]; v = v / v.sum(); W4.append([round(float(x), 3) for x in v]); I4.append([int(x) for x in o])
    parts.append(dict(kind=kind, rows=len(par), cols=na + 1, p=[round(float(x), 4) for q in p for x in q], uv=[round(float(x), 4) for q in u for x in q], w=[x for q in W4 for x in q], i=[x for q in I4 for x in q], t=[round(float(x), 4) for x in par]))
# ---- the trunk. angle 0 = her back, so that the seam lies there; the arms count only as far as the shoulder
z0 = .035; t = np.abs(X[:, 0]) < .235 + .02; Yall, Xall = Y, X; Y, Xt = Y[t], X[t]; hand = Y[:, [S('LeftHand'), S('RightHand')]].sum(1) > .2; Y, Xt = Y[~hand], Xt[~hand]
R, w = tube(ys, np.arctan2(Xt[:, 0], -(Xt[:, 2] - z0)), np.hypot(Xt[:, 0], Xt[:, 2] - z0), Xt[:, 1], .020, A, .026, z0)
R = blur(R, 2)
for i in range(len(ys) - 1, 0, -1):
    if ys[i] < 1.16: R[i - 1] = np.maximum(R[i - 1], R[i] - (ys[i] - ys[i - 1]) * .16)
for _ in range(2): R[1:-1] = np.maximum(R[1:-1], (R[2:] + R[:-2] + 2 * R[1:-1]) / 4)
R[0] -= .012; R[1] -= .010
# the shoulders run in to the neck; there the collar stands, rolled over
nk = [Xt[(np.abs(Xt[:, 1] - 1.215) < .03) & (np.abs(Xt[:, 0]) < .19) & (np.abs((np.arctan2(Xt[:, 0], -Xt[:, 2]) - j / A * 2 * np.pi + np.pi) % (2 * np.pi) - np.pi) < .3)] for j in range(A)]; nr = np.array([np.hypot(q[:, 0], q[:, 2]).max() if len(q) else 0 for q in nk]); print('neck', nr.round(3)); nr = np.where((nr == 0) | (nr > .15), .145, nr); neck = blur(nr[None], 3)[0] + .010; k = np.clip((ys - 1.165) / (1.225 - 1.165), 0, 1)[:, None]; R = np.where(ys[:, None] > 1.165, np.minimum(R, R[13][None] * (1 - k ** 1.3) + neck * k ** 1.3), R)
R = np.vstack([R, neck + .006, neck + .024, neck + .030, neck + .016]); w = np.concatenate([w, np.repeat(w[-1:], 4, 0)]); ys2 = np.r_[ys, 1.243, 1.246, 1.226, 1.208]
for i in range(len(R)):
    m = .55 if ys2[i] < .80 else 0
    if m:
        for L in ('LeftUpLeg', 'RightUpLeg'): w[i][:, S('Hips')] += w[i][:, S(L)] * m; w[i][:, S(L)] *= 1 - m
    for L in ('LeftLeg', 'RightLeg'): w[i][:, S('Hips')] += w[i][:, S(L)]; w[i][:, S(L)] = 0
    if ys2[i] > 1.215: w[i][:] = 0; w[i][:, S('Neck')] = .45; w[i][:, S('Spine2')] = .55
top = 1.228
grid('trunk', R, w, lambda i, a, r: (np.sin(a) * r, ys2[i], z0 * (1 - max(0, (ys2[i] - 1.165) / .09) * (ys2[i] < 1.228) - (ys2[i] >= 1.228)) - np.cos(a) * r), lambda i, u: (u, (min(ys2[i], 1.228) - HEM) / (1.228 - HEM) if i < len(ys) else (.02 + .012 * (i - len(ys)))), [(y - HEM) / (top - HEM) for y in ys2], A)
# ---- the sleeves, along her arms as they lie in the rest pose
for side, s in (('Left', 1), ('Right', -1)):
    Y, Xs = Yall, Xall; xs = np.array([.165, .20, .245, .30, .36, .42, .47, .52, .57, .61, .64, .652]); ax = 1.142, -.02; ok = (Xs[:, 0] * s > .14) & (Xs[:, 1] > 1.0); Y, Xs = Y[ok], Xs[ok]
    r, w = tube(xs, np.arctan2(Xs[:, 2] - ax[1], -(Xs[:, 1] - ax[0])), np.hypot(Xs[:, 1] - ax[0], Xs[:, 2] - ax[1]), Xs[:, 0] * s, .016, AS, .026, 0); r = np.minimum(blur(r, 2), .115)
    for i in range(3, len(xs) - 2): r[i] = np.maximum(r[i], r[i - 1] * .92)
    r[-3] = r[-3] * .5 + .5 * r[-3].mean(); r[-2] = r[-2].mean() * .5 + r[-2] * .5 - .006; r[-1] = r[-2] - .016; hands = [i for i, k1 in enumerate(N) if side + 'Hand' in k1]; w[..., S(side + 'ForeArm')] += w[..., hands].sum(-1) * .8; w[..., S(side + 'Hand')] = w[..., hands].sum(-1) * .2
    for h in hands:
        if h != S(side + 'Hand'): w[..., h] = 0
    grid(side, r, w, lambda i, a, q1: (s * xs[i], ax[0] - np.cos(a) * q1, ax[1] + np.sin(a) * q1), lambda i, u: (u, (xs[i] - xs[0]) / (xs[-1] - xs[0])), [(x - xs[0]) / (xs[-1] - xs[0]) for x in xs], AS)
M = acc(J['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4); spot = lambda k: [round(float(x), 5) for x in np.linalg.inv(M[S(k)].T)[:3, 3]]
json.dump(dict(bones=N, hips=spot('Hips'), head=spot('Head'), cover=dict(y=[HEM + .03, 1.215], x=.625), parts=parts), open(out, 'w'), separators=(',', ':')); print('points', sum(len(p['p']) // 3 for p in parts), 'triangles', sum((p['rows'] - 1) * (p['cols'] - 1) * 2 for p in parts))
# ---- the wool. Every sweater a tile of 512: above the trunk (64 stitches round, 42 rows), below the sleeve (32 round, 20 rows)
R0, CR, GR, MU, DK = (158, 34, 30), (232, 214, 176), (36, 84, 62), (205, 142, 44), (74, 24, 24)
art = dict(
 deer=['...x...x....', 'x..x...x..x.', '.x.xx.xx.x..', '..xxx.xxx...', '....xxx.....', '....xxxx....', '....xxxxxx..', '....xxx.....', '...xxxx.....', 'x.xxxxxxxxx.', 'xxxxxxxxxxxx', '.xxxxxxxxxxx', '.xxxxxxxxxx.', '.xx.x...x.xx', '.x..x...x..x', '.x..x...x..x', 'x...x....x..', 'x...x....x..'],
 tree=['.....x.....', '....xxx....', '....xxx....', '...xxxxx...', '..xxxxxxx..', '...xxxxx...', '..xxxxxxx..', '.xxxxxxxxx.', '..xxxxxxx..', '.xxxxxxxxx.', 'xxxxxxxxxxx', '....xxx....', '....xxx....'],
 flake=['......x......', '....x.x.x....', '.x...xxx...x.', '.xx...x...xx.', '...x..x..x...', '..x.x.x.x.x..', 'x...xxxxx...x', 'xxxxxx.xxxxxx', 'x...xxxxx...x', '..x.x.x.x.x..', '...x..x..x...', '.xx...x...xx.', '.x...xxx...x.', '....x.x.x....', '......x......'])
def put(G, a, cx, y, c, flip=0):
    for r, l in enumerate(art[a]):
        for k, ch in enumerate(l[::-1] if flip else l):
            if ch == 'x': G[y + r, (cx - len(l) // 2 + k) % G.shape[1]] = c
def zig(G, y, c, p=8, h=4):
    for x in range(G.shape[1]): v = abs(x % p - p // 2) * h // (p // 2); G[y + v, x] = c; G[y + v + 1, x] = c
def dots(G, y, c, p=4, o=0): G[y, o::p] = c
def trunk(i):
    G = np.zeros((42, 64, 3)); 
    if i == 0: G[:] = R0; [put(G, 'deer', x, 15, CR, f) for x, f in ((25, 1), (39, 0), (57, 1), (7, 0))]; zig(G, 7, CR); dots(G, 5, MU); dots(G, 13, CR, 4, 2); dots(G, 35, MU); G[37] = CR; put(G, 'tree', 0, 18, CR)
    if i == 1: G[:] = GR; put(G, 'flake', 32, 14, CR); [put(G, 'flake', x, 14, CR) for x in (0, 16, 48)]; zig(G, 6, MU, 8, 3); zig(G, 31, R0, 8, 3); dots(G, 11, CR); dots(G, 37, CR)
    if i == 2: G[:] = MU; [put(G, 'tree', x, 15, GR) for x in (0, 13, 26, 39, 52)]; zig(G, 6, R0); zig(G, 30, R0); dots(G, 12, CR, 4, 1); dots(G, 13, DK, 4, 3); dots(G, 36, GR)
    if i == 3:
        G[:] = CR
        for y in range(2, 42, 8): G[y:y + 4] = R0
    G[-3:] = R0 if i != 0 else DK; G[:1] = R0 if i != 0 else DK
    return G
def sleeve(i):
    G = np.zeros((20, 32, 3)); base = [R0, GR, MU, CR][i]; G[:] = base
    if i == 3:
        for y in range(1, 20, 6): G[y:y + 3] = R0
    else: zig(G, 5, [CR, MU, R0][i], 8, 3); dots(G, 11, CR, 4, 1); zig(G, 13, [MU, CR, GR][i], 8, 2)
    G[-3:] = R0 if i else DK; return G
def knit(G, w, h, rib=0, seed=0):
    # every stitch a V of two fat threads, lit from above left; ribs at hem and cuff
    r, c, _ = G.shape; yy, xx = np.mgrid[0:h, 0:w]; u = xx / w * c; f = u % 1; s = np.abs(f - .5) * 2; v = yy / h * r + (1 - s) * .55; row = np.clip(v.astype(int), 0, r - 1); fv = v % 1; o = G[row, u.astype(int) % c].astype(float)
    k = .60 + .40 * np.clip(np.sin(fv * np.pi) * 1.5, 0, 1); k *= np.where(s < .16, .74, 1); k *= np.where(f < .5, 1.04, .94); ribs = (yy / h * r > r - 3); k = np.where(ribs, np.where((u * 1) % 2 < .75, .62, 1.05), k)
    g = np.random.default_rng(seed); no = np.array(Image.fromarray((g.random((h // 6, w // 6)) * 255).astype('u1')).resize((w, h), 3), float) / 255; return np.clip(o * k[..., None] * (.90 + .2 * no[..., None]), 0, 255)
O = np.zeros((1024, 1024, 3))
for i in range(4):
    x, y = i % 2 * 512, i // 2 * 512; O[y:y + 352, x:x + 512] = knit(trunk(i), 512, 352, seed=i); O[y + 352:y + 512, x:x + 512] = knit(sleeve(i), 512, 160, seed=9 + i)
Image.fromarray(O.astype('u1')).save(pic, quality=74, method=6)
