"""IVY and JOY (docs/CLUB.md): Gloria's own model with other paint, and what the three throw over their costume between two dances: one closed shape round the body, three times painted (pink bathrobe, moth-eaten fur, grey cardigan over a faded skirt). Colin's file is only read.
python3 -B gloria_girls.py plain.glb gloria.webp     (plain.glb = what gloria.py writes)     ->  gloria_ivy.webp, gloria_joy.webp, gloria_robe.json, gloria_robe.webp;  then ../santa/lit.py for the three pictures"""
import sys, json, struct, numpy as np
from PIL import Image, ImageDraw, ImageFilter
src, web = sys.argv[1:3]; d = open(src, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + n]); b = d[28 + n:]
T = {5126: 'f4', 5123: 'u2', 5121: 'u1', 5125: 'u4'}; C = {'SCALAR': 1, 'VEC3': 3, 'VEC2': 2, 'VEC4': 4, 'MAT4': 16}
def acc(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; return np.frombuffer(b, T[a['componentType']], a['count'] * C[a['type']], v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], -1)
q = J['meshes'][0]['primitives'][0]; at = q['attributes']; P = acc(at['POSITION']); UV = acc(at['TEXCOORD_0']); I = acc(at['JOINTS_0']); W = acc(at['WEIGHTS_0']).astype(float); F = acc(q['indices']).reshape(-1, 3); N = [J['nodes'][j]['name'] for j in J['skins'][0]['joints']]; S = lambda k: N.index('mixamorig_' + k)
D = np.zeros((len(P), len(N)));
for c in range(4): np.add.at(D, (np.arange(len(P)), I[:, c]), W[:, c])
D /= D.sum(1, keepdims=True); head = D[:, [i for i, k in enumerate(N) if k in ('mixamorig_Head', 'hat_01', 'hat_02', 'ear_l', 'ear_r')]].sum(1)
st = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1)
# ---- the paint
im = Image.open(web).convert('RGB'); SZ = im.size[0]; A = np.asarray(im).astype('f4') / 255
def mask(sel, grow=5):
    m = Image.new('L', (SZ, SZ)); dr = ImageDraw.Draw(m)
    for t in F[sel]: dr.polygon([(UV[i][0] % 1 * SZ, UV[i][1] % 1 * SZ) for i in t], 255, 255)
    return np.asarray(m.filter(ImageFilter.MaxFilter(grow))).astype('f4') / 255
ph = P[head > .6]; print('head', ph.min(0).round(3), ph.max(0).round(3)); mid = P[F].mean(1); hh = head[F].mean(1); face = (hh > .6) & (mid[:, 1] > 1.27) & (mid[:, 1] < 1.475) & (np.abs(mid[:, 0]) < .098) & (mid[:, 2] > .055)
hatty = D[:, [i for i, k in enumerate(N) if k.startswith('hat_')]].sum(1)[F].mean(1) > .3; tri = A[(UV[F].mean(1)[:, 1] % 1 * SZ).astype(int) % SZ, (UV[F].mean(1)[:, 0] % 1 * SZ).astype(int) % SZ]; tsat = (tri.max(1) - tri.min(1)) / np.maximum(tri.max(1), 1e-3); print('hair, colour by triangle', np.percentile(tsat[(hh > .6) & ~hatty & ~face], [10, 30, 50, 70, 90]).round(2), 'face', np.percentile(tsat[face], [10, 50, 90]).round(2)); 
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
# hair or skin is decided for a whole island of the picture at once
isl = connected_components(coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), (len(P), len(P))), False)[1][F[:, 0]]; hairy = np.zeros(len(F), bool)
for c in np.unique(isl[hh > .5]):
    m = isl == c; print('island', m.sum(), 'sat', np.median(tsat[m]).round(2), 'face', face[m].mean().round(2), 'at', mid[m].mean(0).round(2)); hairy[m] = face[m].mean() < .25 and np.median(tsat[m]) < .52
hd = mask((hh > .5) & ~hatty & hairy); fc = mask(face, 3); foot = mask(mid[:, 1] < .15)
r, g, bl = A[..., 0], A[..., 1], A[..., 2]; mx = A.max(2); mn = A.min(2); sat = (mx - mn) / np.maximum(mx, 1e-3); soft = lambda a, k: np.asarray(Image.fromarray((a.clip(0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(k))).astype('f4') / 255
red = st(.42, .34, g / np.maximum(r, 1e-3)) * st(.16, .3, r) * (1 - fc * .9); s1 = soft(np.where(mx > .35, sat, .36), SZ / 170); skin = st(.33, .40, s1) * (1 - red) * st(.52, .60, g / np.maximum(r, 1e-3) + .02) ; skin = np.where(hd * (1 - fc) > .5, st(.60, .66, s1) * (1 - red), skin); skin = np.maximum(skin, fc * (sat > .24)); gold = st(.60, .72, sat) * st(.55, .65, g / np.maximum(r, 1e-3)) * (1 - red); skin = skin * (1 - gold); hair = hd * (1 - np.maximum(skin, fc)) * (1 - red) * (1 - gold) * (1 - st(.0, .10, g - np.maximum(r, bl))); lum = (A @ np.array([.3, .59, .11], 'f4'))
def girl(name, tone, dark, hue, cloth, sk):
    o = A.copy(); h = np.clip(lum[..., None] * np.array(hue) * 1.25 + dark, 0, 1); o = o * (1 - hair[..., None]) + h * hair[..., None]; t = o * np.array(sk); o = o * (1 - skin[..., None]) + t * skin[..., None]; k = np.clip(r[..., None] * np.array(cloth) + .25 * mn[..., None], 0, 1); o = o * (1 - red[..., None]) + k * red[..., None]
    Image.fromarray((o.clip(0, 1) * 255).round().astype('u1')).resize((1024, 1024), Image.LANCZOS).save(name, quality=84, method=6)
girl('gloria_ivy.webp', 0, .015, (.25, .215, .22), (.20, .56, .30), (.56, .42, .37))
girl('gloria_joy.webp', 0, .02, (.93, .43, .19), (.88, .68, .32), (1.02, .97, .97))
# ---- the cloth: trunk from the knees to the neck, sleeves to the wrist, wide
K = 7; bc = np.array([(i / K, j / K, 1 - i / K - j / K) for i in range(K + 1) for j in range(K + 1 - i)]); X = np.einsum('kc,fcd->fkd', bc, P[F]).reshape(-1, 3); Y = np.einsum('kc,fcd->fkd', bc, D[F]).reshape(-1, len(N)); no = Y[:, [i for i, k in enumerate(N) if k in ('mixamorig_Head', 'hat_01', 'hat_02', 'ear_l', 'ear_r')]].sum(1) > .5; X, Y = X[~no], Y[~no]
def blur(r, k=1):
    for _ in range(k): r = np.maximum(r, (np.roll(r, 1, 1) + r * 2 + np.roll(r, -1, 1)) / 4)
    for _ in range(k): r = (np.roll(r, 1, 1) + r * 2 + np.roll(r, -1, 1)) / 4
    return r
def tube(par, ang, rad, want, m, na, reach, Y):
    R = np.zeros((len(par), na)); w = np.zeros((len(par), na, len(N)))
    for i, u in enumerate(par):
        for j in range(na):
            a = j / na * 2 * np.pi; near = (np.abs(want - u) < reach) & (np.abs((ang - a + np.pi) % (2 * np.pi) - np.pi) < 2.2 * np.pi / na)
            if near.any(): r = rad[near]; R[i, j] = r.max(); w[i, j] = Y[near][r > r.max() - .05].mean(0)
    for _ in range(14):
        z = R == 0
        if not z.any(): break
        R = np.where(z, np.maximum(np.roll(R, 1, 1), np.roll(R, -1, 1)), R); w = np.where(z[..., None], np.roll(w, 1, 1) + np.roll(w, -1, 1), w)
    for _ in range(4): w = w + .5 * (np.roll(w, 1, 1) + np.roll(w, -1, 1)); w[1:-1] = w[1:-1] + .3 * (w[2:] + w[:-2]); w /= np.maximum(w.sum(-1, keepdims=True), 1e-9)
    return R + m, w
parts = []
def grid(kind, R, w, pos, uv, na):
    p, u, W4, I4 = [], [], [], []
    for i in range(len(R)):
        for j in range(na + 1):
            jj = j % na; p.append(pos(i, j / na * 2 * np.pi, R[i, jj])); u.append(uv(i, j / na)); o = np.argsort(-w[i, jj])[:4]; v = w[i, jj][o]; v = v / v.sum(); W4 += [round(float(x), 3) for x in v]; I4 += [int(x) for x in o]
    parts.append(dict(kind=kind, rows=len(R), cols=na + 1, p=[round(float(x), 4) for q in p for x in q], uv=[round(float(x), 4) for q in u for x in q], w=W4, i=I4))
HEM, TOPY, NA = .33, 1.232, 28; ys = np.array([.33, .40, .47, .545, .62, .69, .76, .84, .92, 1.0, 1.07, 1.12, 1.16, 1.19, 1.212, 1.226]); z0 = .035
t = np.abs(X[:, 0]) < .255; Yt, Xt = Y[t], X[t]; h = Yt[:, [S('LeftHand'), S('RightHand')]].sum(1) > .2; Yt, Xt = Yt[~h], Xt[~h]; R, w = tube(ys, np.arctan2(Xt[:, 0], -(Xt[:, 2] - z0)), np.hypot(Xt[:, 0], Xt[:, 2] - z0), Xt[:, 1], .024, NA, .032, Yt); R = blur(R, 2)
for i in range(len(ys) - 1, 0, -1):
    if ys[i] < 1.12: R[i - 1] = np.maximum(R[i - 1], R[i] - (ys[i] - ys[i - 1]) * .13)
for _ in range(2): R[1:-1] = np.maximum(R[1:-1], (R[2:] + R[:-2] + 2 * R[1:-1]) / 4)
# closed below, a little way up inside, so that nobody ever looks under it (first two rows of the net)
# folds that hang from the belt, and the belt itself
a = np.arange(NA) / NA * 2 * np.pi; R += (np.clip((.80 - ys) / .4, 0, 1)[:, None]) * .010 * np.sin(a * 7)[None]
nk = [Xt[(np.abs(Xt[:, 1] - 1.215) < .03) & (np.abs(Xt[:, 0]) < .19) & (np.abs((np.arctan2(Xt[:, 0], -Xt[:, 2]) - x + np.pi) % (2 * np.pi) - np.pi) < .3)] for x in a]; nr = np.array([np.hypot(v[:, 0], v[:, 2]).max() if len(v) else 0 for v in nk]); nr = np.where((nr == 0) | (nr > .15), .145, nr); neck = blur(nr[None], 3)[0] + .014; k = np.clip((ys - 1.15) / (1.228 - 1.15), 0, 1)[:, None]; j0 = int(np.argmin(np.abs(ys - 1.12))); R = np.where(ys[:, None] > 1.15, np.minimum(R, R[j0][None] * (1 - k ** 1.4) + neck * k ** 1.4), R)
R = np.vstack([R[:1] * .12, R[:1] * .80, R, neck + .020, neck + .028, neck + .010]); w = np.concatenate([w[:1], w[:1], w, np.repeat(w[-1:], 3, 0)]); ys2 = np.r_[.46, .42, ys, 1.240, 1.222, 1.205]
side = np.sin(a)
for i in range(len(R)):
    y = ys2[i]
    # below the belt: with her hips and with both thighs, left and right run into each other in the middle, so that it lies over her lap when she sits
    if y < .84:
        f = np.clip((.80 - y) / .22, 0, 1) * .92; l = np.clip(side * 1.6 + .5, 0, 1); w[i][:] = 0; w[i][:, S('Hips')] = 1 - f; w[i][:, S('LeftUpLeg')] = f * l; w[i][:, S('RightUpLeg')] = f * (1 - l)
    if y > 1.205: w[i][:] = 0; w[i][:, S('Neck')] = .4; w[i][:, S('Spine2')] = .6
grid('trunk', R, w, lambda i, a, r: (np.sin(a) * r, ys2[i], z0 * (1 - np.clip((ys2[i] - 1.15) / .08, 0, 1)) - np.cos(a) * r), lambda i, u: (u, .006 if i < 2 else (min(ys2[i], 1.226) - HEM) / (TOPY - HEM) if i < len(ys) + 2 else .965 + .01 * (i - len(ys) - 2)), NA)
for sd, s in (('Left', 1), ('Right', -1)):
    xs = np.array([.16, .20, .25, .32, .39, .45, .51, .57, .615, .628]); ax = 1.142, -.02; ok = (X[:, 0] * s > .14) & (X[:, 1] > 1.0); r, w = tube(xs, np.arctan2(X[ok][:, 2] - ax[1], -(X[ok][:, 1] - ax[0])), np.hypot(X[ok][:, 1] - ax[0], X[ok][:, 2] - ax[1]), X[ok][:, 0] * s, .021, 12, .03, Y[ok]); r = np.minimum(blur(r, 2), .118)
    for i in range(3, len(xs) - 1): r[i] = np.maximum(r[i], r[i - 1] * .95)
    r[-1] = r[-2] - .018; hs = [i for i, k1 in enumerate(N) if sd + 'Hand' in k1]; w[..., S(sd + 'ForeArm')] += w[..., hs].sum(-1); w[..., hs] = 0; grid(sd, r, w, lambda i, a, q1: (s * xs[i], ax[0] - np.cos(a) * q1, ax[1] + np.sin(a) * q1), lambda i, u: (u, (xs[i] - xs[0]) / (xs[-1] - xs[0])), 12)
M = acc(J['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4); spot = lambda k: [round(float(x), 5) for x in np.linalg.inv(M[S(k)].T)[:3, 3]]; soles = [round(float(x), 4) for s in (1, -1) for v in [P[(P[:, 1] < .11) & (P[:, 0] * s > 0)]] for x in (*v.min(0), *v.max(0))]
json.dump(dict(bones=N, hips=spot('Hips'), head=spot('Head'), cover=dict(y=[.44, 1.20], x=.60), soles=soles, parts=parts), open('gloria_robe.json', 'w'), separators=(',', ':')); print('triangles', sum((p['rows'] - 1) * (p['cols'] - 1) * 2 for p in parts), 'soles', soles)
# ---- its paint, three tiles of 512: above (352) the trunk, seen from outside: middle = her front, up = her neck; below the sleeve. The fourth tile: slipper pink, crossword, menu red
G = np.random.default_rng(7); O = Image.new('RGB', (1024, 1024)); noise = lambda w, h, c: np.asarray(Image.fromarray((G.random((max(2, h // c), max(2, w // c))) * 255).astype('u1')).resize((w, h), 3)).astype('f4') / 255
def tile(i, base, spots, fuzz, deep=.20):
    a = np.ones((512, 512, 3)) * np.array(base); n1 = noise(512, 512, 36); n2 = noise(512, 512, 5); v = 1 - deep + deep * (n1 > .47) + fuzz * (n2 - .5); a = a * v[..., None]
    if spots is not None: m = noise(512, 512, 24) > .66; a = np.where(m[..., None], np.array(spots) * v[..., None], a)
    return Image.fromarray(a.clip(0, 255).astype('u1'))
def seams(dr, c, w=3): dr.line([(256, 0), (256, 352)], c, w)
def lapels(dr, inner, trim, lap, line, deep=112, wide=46):
    # closed high: a small V with the costume in it, two broad lapels
    dr.polygon([(256 - wide, 0), (256 + wide, 0), (256, deep)], inner); dr.line([(256 - wide * .62, deep * .34), (256, deep * .62), (256 + wide * .62, deep * .34)], trim, 9)
    for s in (-1, 1): dr.polygon([(256 + s * wide, 0), (256 + s * (wide + 34), 0), (256 + s * (wide + 26), 40), (256 + s * 10, deep + 46), (256, deep + 22), (256, deep)], lap, line); dr.line([(256 + s * wide, 0), (256, deep)], line, 3)
INK = (52, 30, 30)
a = tile(0, (205, 128, 134), None, .26, .07); dr = ImageDraw.Draw(a); lapels(dr, (150, 28, 26), (232, 220, 196), (222, 152, 152), INK); dr.line([(256, 134), (262, 352)], INK, 3); dr.rectangle([0, 166, 512, 186], (186, 104, 114), None); dr.line([(0, 166), (512, 166)], INK, 2); dr.line([(0, 187), (512, 187)], INK, 2)
for s in (-1, 1): dr.line([(256, 178), (256 + s * 14, 236)], (186, 104, 114), 9); dr.line([(256 + s * 6, 190), (256 + s * 18, 238)], INK, 2)
dr.ellipse([246, 166, 268, 190], (200, 122, 128), INK, 2); dr.rectangle([322, 212, 372, 262], (212, 138, 142), INK, 3); dr.line([(322, 222), (372, 222)], INK, 2); dr.rectangle([116, 262, 142, 286], (226, 190, 160), INK, 2); dr.rectangle([0, 488, 512, 512], (222, 152, 152)); dr.line([(0, 488), (512, 488)], INK, 2); dr.line([(0, 344), (512, 344)], (160, 88, 98), 3); O.paste(a, (0, 0))
a = tile(1, (196, 180, 148), (120, 98, 74), .5); dr = ImageDraw.Draw(a); lapels(dr, (40, 92, 52), (150, 176, 96), (206, 192, 162), INK, 100, 50); dr.line([(256, 122), (258, 270)], INK, 4)
dr.rectangle([0, 272, 512, 352], (44, 98, 56)); 
for y in range(276, 352, 9): [dr.arc([x + (y // 9 % 2) * 6, y - 6, x + 12 + (y // 9 % 2) * 6, y + 6], 0, 180, (82, 142, 74) if (x * 7 + y) % 5 else (150, 190, 110), 2) for x in range(-6, 512, 12)]
px = np.asarray(a).copy(); e = 262 + 14 * noise(512, 1, 9)[0]; 
for x in range(512): px[int(e[x]):int(e[x]) + 4, x] = INK
a = Image.fromarray(px); dr = ImageDraw.Draw(a)
for x, y in ((70, 120), (150, 210), (330, 190), (420, 90), (445, 230), (30, 235), (365, 440), (120, 420)): dr.ellipse([x, y, x + 16, y + 12], (96, 72, 56), INK, 2)
dr.rectangle([0, 494, 512, 512], (206, 192, 162)); O.paste(a, (512, 0))
a = tile(2, (118, 116, 114), None, .10, .09); px = np.asarray(a).astype('f4'); px *= (.88 + .12 * (np.arange(512) % 9 > 2))[None, :, None]; a = Image.fromarray(px.astype('u1')); dr = ImageDraw.Draw(a); lapels(dr, (206, 146, 44), (232, 190, 96), (104, 102, 100), INK, 122, 44); dr.line([(256, 140), (257, 262)], INK, 4)
for y in (158, 188, 218, 246): dr.ellipse([262, y, 274, y + 12], (92, 62, 40), INK, 2)
dr.rectangle([0, 246, 512, 262], (92, 90, 90)); dr.line([(0, 263), (512, 263)], INK, 3); dr.rectangle([0, 266, 512, 352], (206, 146, 44))
for y in range(270, 352, 9): [dr.arc([x + (y // 9 % 2) * 6, y - 6, x + 12 + (y // 9 % 2) * 6, y + 6], 0, 180, (232, 178, 76) if (x * 7 + y) % 5 else (226, 196, 128), 2) for x in range(-6, 512, 12)]
for x in (316, 150): dr.rectangle([x, 196, x + 46, 236], (110, 108, 106), INK, 2)
dr.ellipse([200, 416, 312, 462], (112, 72, 46), INK, 3); dr.rectangle([0, 494, 512, 512], (92, 90, 90)); O.paste(a, (0, 512))
a = tile(3, (214, 130, 142), None, .3); dr = ImageDraw.Draw(a); dr.rectangle([256, 0, 512, 256], (222, 212, 184)); q = 256 // 9
for i in range(8):
    for j in range(8): dr.rectangle([256 + 14 + j * q, 14 + i * q, 256 + 14 + (j + 1) * q, 14 + (i + 1) * q], (38, 34, 32) if (i * 5 + j * 3 + i * j) % 4 == 0 else (232, 224, 200), (38, 34, 32), 2)
for i, j, c in ((1, 1, 'N'), (1, 2, 'O'), (3, 5, 'H'), (4, 5, 'O')): dr.line([(256 + 20 + j * q, 22 + i * q), (256 + 34 + j * q, 34 + i * q)], (60, 70, 120), 3)
dr.rectangle([0, 256, 256, 512], (112, 30, 26)); dr.rectangle([14, 270, 242, 498], None, (196, 154, 70), 4); dr.rectangle([256, 256, 512, 512], (60, 56, 44)); O.paste(a, (512, 512)); O.save('gloria_robe.webp', quality=86, method=6)
