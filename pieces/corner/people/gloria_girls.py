"""IVY and JOY (docs/CLUB.md): Gloria's own model with other paint, and what the three throw over their costume between two dances: a coat that hangs open (pink bathrobe, moth-eaten fur, grey cardigan). The costume is the one of Colin's model, a Christmas two-piece, painted over into a sturdy one: high granny bottoms down to the thighs, a top that closes higher, sequins, white fur. Their faces: one brow up, mouth corners down. Colin's file is only read.
python3 -B gloria_girls.py plain.glb gloria.webp     (plain.glb = what gloria.py writes)     (a third word, net: only the cloth, gloria_robe.json)     ->  gloria_granny.webp (Gloria), gloria_ivy.webp, gloria_joy.webp, gloria_robe.json, gloria_robe.webp and their _lit pictures"""
import sys, json, struct, subprocess, numpy as np
from scipy.ndimage import map_coordinates
from PIL import Image, ImageDraw, ImageFilter
src, web = sys.argv[1:3]; NET = 'net' in sys.argv[3:]; d = open(src, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + n]); b = d[28 + n:]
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
# ---- the face, seen from the front: what is painted there is pulled about, then laid back onto the net
fx0, fx1, fy0, fy1, FS = -.13, .13, 1.24, 1.49, 4000; FW, FH = int((fx1 - fx0) * FS), int((fy1 - fy0) * FS); fz = np.full((FH, FW), -9.); fuv = np.zeros((FH, FW, 2))
def raster(X, Y, w, h):
    ax, bx, ay, by = int(max(0, np.floor(X.min()))), int(min(w, np.ceil(X.max()) + 1)), int(max(0, np.floor(Y.min()))), int(min(h, np.ceil(Y.max()) + 1)); D5 = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2])
    if ax >= bx or ay >= by or abs(D5) < 1e-9: return None
    gx, gy = np.meshgrid(np.arange(ax, bx) + .5, np.arange(ay, by) + .5); l0 = ((Y[1] - Y[2]) * (gx - X[2]) + (X[2] - X[1]) * (gy - Y[2])) / D5; l1 = ((Y[2] - Y[0]) * (gx - X[2]) + (X[0] - X[2]) * (gy - Y[2])) / D5; return ay, by, ax, bx, l0, l1, 1 - l0 - l1
front5 = [t for t in F[(hh > .4)] if P[t][:, 2].min() > 0 and P[t][:, 1].max() > fy0 and P[t][:, 1].min() < fy1 and np.abs(P[t][:, 0]).min() < .13]
for t in front5:
    p = P[t]; q = raster((p[:, 0] - fx0) * FS, (fy1 - p[:, 1]) * FS, FW, FH)
    if q is None: continue
    ay, by, ax, bx, l0, l1, l2 = q; zz = l0 * p[0, 2] + l1 * p[1, 2] + l2 * p[2, 2]; m = (l0 >= -1e-6) & (l1 >= -1e-6) & (l2 >= -1e-6) & (zz > fz[ay:by, ax:bx]); fz[ay:by, ax:bx][m] = zz[m]
    for c in (0, 1): fuv[ay:by, ax:bx, c][m] = (l0 * UV[t[0], c] + l1 * UV[t[1], c] + l2 * UV[t[2], c])[m]
bump = lambda x, y, cx, cy, rx, ry: np.exp(-((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2)
def remake(o, how):
    look = lambda img, u, v: np.stack([map_coordinates(img[..., c], [v % 1 * SZ - .5, u % 1 * SZ - .5], order=1, mode='wrap') for c in range(3)], -1)
    pic = look(o, fuv[..., 0], fuv[..., 1]); xs5, ys5 = np.meshgrid(fx0 + (np.arange(FW) + .5) / FS, fy1 - (np.arange(FH) + .5) / FS); dx, dy = how(xs5, ys5); src = np.stack([map_coordinates(pic[..., c], [(fy1 - (ys5 - dy)) * FS - .5, (xs5 - dx - fx0) * FS - .5], order=1, mode='nearest') for c in range(3)], -1); im5 = Image.fromarray((src.clip(0, 1) * 255).astype('u1')); how(xs5, ys5, ImageDraw.Draw(im5)); src = np.asarray(im5).astype('f4') / 255; chg = np.abs(src - pic).max(-1) > .012; out = o.copy()
    for t in front5:
        if not (hh > .4).any(): break
        p = P[t]; q = raster((UV[t][:, 0] % 1) * SZ, (UV[t][:, 1] % 1) * SZ, SZ, SZ)
        if q is None: continue
        ay, by, ax, bx, l0, l1, l2 = q; m = (l0 >= -.02) & (l1 >= -.02) & (l2 >= -.02); x = l0 * p[0, 0] + l1 * p[1, 0] + l2 * p[2, 0]; y = l0 * p[0, 1] + l1 * p[1, 1] + l2 * p[2, 1]; z = l0 * p[0, 2] + l1 * p[1, 2] + l2 * p[2, 2]; ix = ((x - fx0) * FS).astype(int); iy = ((fy1 - y) * FS).astype(int); m &= (ix > 1) & (ix < FW - 2) & (iy > 1) & (iy < FH - 2); ix = ix.clip(0, FW - 1); iy = iy.clip(0, FH - 1); m &= (z > fz[iy, ix] - .006) & chg[iy, ix]; out[ay:by, ax:bx][m] = src[iy, ix][m]
    return out
px5 = lambda x, y: ((x - fx0) * FS, (fy1 - y) * FS)
def ivy(x, y, dr=None):
    if dr: return
    return 0 * x, .017 * bump(x, y, .054, 1.449, .046, .017) - .004 * bump(x, y, -.045, 1.447, .035, .012) + .004 * bump(x, y, .036, 1.301, .012, .010)
def joy(x, y, dr=None):
    if dr:
        for s in (-1, 1): dr.line([px5(s * .041, 1.291), px5(s * .047, 1.281), px5(s * .049, 1.270)], (120, 62, 46), 9, joint='curve')
        for cx in (-.044, .047):
            dr.ellipse([*px5(cx - .013, 1.3965), *px5(cx + .013, 1.3835)], (222, 208, 184)); dr.pieslice([*px5(cx + .007, 1.4015), *px5(cx + .027, 1.3825)], 0, 180, (40, 28, 26))
        return
    return 0 * x, -.013 * (bump(x, y, .036, 1.300, .013, .012) + bump(x, y, -.036, 1.300, .013, .012)) + .010 * (bump(x, y, .024, 1.434, .016, .014) + bump(x, y, -.014, 1.434, .016, .014)) - .008 * (bump(x, y, .075, 1.444, .022, .014) + bump(x, y, -.056, 1.449, .02, .012))
# ---- the two-piece, painted by where a spot lies on her body (rest pose): red, green or faded gold sequins, half of them blind, white fur at every edge
where = np.full((SZ, SZ, 3), 9., 'f4')
for t in F:
    p = P[t]; q5 = raster((UV[t][:, 0] % 1) * SZ, (UV[t][:, 1] % 1) * SZ, SZ, SZ)
    if q5 is None: continue
    ay, by, ax, bx, l0, l1, l2 = q5; m = (l0 >= -.06) & (l1 >= -.06) & (l2 >= -.06); where[ay:by, ax:bx][m] = (l0[..., None] * p[0] + l1[..., None] * p[1] + l2[..., None] * p[2])[m]
def granny(o, deep, base, shine, seed):
    deep, base, shine = [np.array(c) / 255 for c in (deep, base, shine)]; g5 = np.random.default_rng(seed); x, y, z = where[..., 0], where[..., 1], where[..., 2]; on = np.abs(x) < .36; th = np.arctan2(x, z - .03); fr = np.exp(-(th / 1.0) ** 2); wob = .004 * np.sin(th * 23) + .003 * np.sin(th * 41 + 1)
    # sequins in rows, one over the other
    c = .0125; row = np.floor(y / c); u = (np.where(y < .56, x * 1.0 + np.sign(z) * 3, th * .27)) / c + row % 2 * .5; col = np.floor(u); fx = u - col - .5; fy = y / c - row; k5 = ((col.astype(int) * 7919 + row.astype(int) * 104729) % 4096); rnd = g5.random(4096)[k5]; rim = (fx * 2) ** 2 + ((fy - .55) * 1.6) ** 2
    cl = base * (.72 + .45 * rnd[..., None]); cl = np.where((rnd > .90)[..., None], shine, cl); cl = np.where((rnd < .03)[..., None], deep, cl); cl = np.where((rim > .92)[..., None], deep, cl)
    # soft folds where it sags: under the belly and beside the legs
    sag = np.clip(1 - np.abs(np.sin(th * 5 + y * 26)) * 6, 0, 1) * np.clip((.70 - y) / .05, 0, 1); cl = cl * (1 - .45 * sag[..., None]); fur = np.array([.93, .90, .82]) * (1 - .28 * (np.sin(th * 90 + y * 300) * np.sin(y * 420 - th * 60) > .25)[..., None])
    def lay(o, d, w5):
        """d = metres inside the edge: cloth inside, fur w5 wide on the edge, a drawn line on both sides of it"""
        o = np.where((on & (d > 0))[..., None], cl, o); f = on & (np.abs(d) < w5 / 2 + wob * .8); o = np.where(f[..., None], fur, o); return np.where((on & (np.abs(np.abs(d) - w5 / 2 - wob * .8) < .0022))[..., None], np.array(INK5), o)
    INK5 = (.24, .11, .11); waist = .845 - .150 * fr; o = lay(o, np.where(y < .87, np.minimum(waist - y, y - .50), -1.), .030)
    # the top: a wide band right round, in front closed up to the collar bones, no lace, no bow
    up = 1.055 + .100 * np.clip(1 - (np.abs(th) / 1.25) ** 4, 0, 1); return lay(o, np.where((y > .89) & (y < 1.2) & (np.abs(x) < np.where(y < 1.075, .34, .24)), np.minimum(up - y, y - (.985 - .058 * fr)), -1.), .024)
LOOK = {'gloria': ((104, 14, 18), (196, 34, 34), (255, 190, 160), 1), 'ivy': ((16, 66, 36), (40, 142, 72), (206, 255, 180), 2), 'joy': ((128, 84, 20), (214, 160, 62), (255, 244, 190), 3)}
def save5(o, name): NET or Image.fromarray((o.clip(0, 1) * 255).round().astype('u1')).resize((1024, 1024), Image.LANCZOS).save(name, quality=88, method=6)
save5(granny(A.copy(), *LOOK['gloria']), 'gloria_granny.webp')
def girl(name, tone, dark, hue, cloth, sk, mimic=None):
    o = A.copy(); h = np.clip(lum[..., None] * np.array(hue) * 1.25 + dark, 0, 1); o = o * (1 - hair[..., None]) + h * hair[..., None]; t = o * np.array(sk); o = o * (1 - skin[..., None]) + t * skin[..., None]; k = np.clip(r[..., None] * np.array(cloth) + .25 * mn[..., None], 0, 1); o = o * (1 - red[..., None]) + k * red[..., None]
    if mimic: o = remake(o, mimic)
    save5(granny(o, *LOOK[name[7:10]]), name)
girl('gloria_ivy.webp', 0, .015, (.25, .215, .22), (.20, .56, .30), (.60, .45, .39), ivy)
girl('gloria_joy.webp', 0, .02, (.93, .43, .19), (.88, .68, .32), (1.02, .97, .97), joy)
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
# where her eyes lie in the picture, for blinking: u, v = c + M (x, y)
eyes = [];
for cx, cy in ((-.044, 1.386), (.047, 1.386)):
    g5 = [(cx + i * .004, cy + j * .003) for i in range(-3, 4) for j in range(-2, 2)]; q5 = np.array([[a5, b5, 1, *fuv[int((fy1 - b5) * FS), int((a5 - fx0) * FS)]] for a5, b5 in g5]); m5, r5 = np.linalg.lstsq(q5[:, [3, 4]] @ np.eye(2) if 0 else np.c_[q5[:, 3:5], np.ones(len(q5))], q5[:, :2], rcond=None)[:2]; print('eye', cx, 'error', r5); eyes.append([round(float(v), 4) for v in (*m5[0], *m5[1], *(m5[2] - np.array([cx, cy])))])
parts = []
def net(kind, Q, U5, w):
    """a grid of points: rows x columns; the first and the last column are only then the same line if they are given so"""
    W4, I4 = [], []
    for v in w.reshape(-1, len(N)): o = np.argsort(-v)[:4]; x = v[o] / v[o].sum(); W4 += [round(float(k), 3) for k in x]; I4 += [int(k) for k in o]
    parts.append(dict(kind=kind, rows=Q.shape[0], cols=Q.shape[1], p=Q.reshape(-1).round(4).tolist(), uv=U5.reshape(-1).round(4).tolist(), w=W4, i=I4))
TOPY, NA, z0 = 1.232, 28, .035; ys = np.array([.33, .40, .47, .52, .56, .62, .69, .76, .84, .89, .94, .98, 1.02, 1.06, 1.10, 1.135, 1.165, 1.19, 1.212, 1.226]); a = np.arange(NA) / NA * 2 * np.pi
t = np.abs(X[:, 0]) < .255; Yt, Xt = Y[t], X[t]; h = Yt[:, [S('LeftHand'), S('RightHand')]].sum(1) > .2; Yt, Xt = Yt[~h], Xt[~h]; R, w = tube(ys, np.arctan2(Xt[:, 0], -(Xt[:, 2] - z0)), np.hypot(Xt[:, 0], Xt[:, 2] - z0), Xt[:, 1], .0, NA, .032, Yt); R = blur(R, 1); print('trunk', dict(zip(ys, zip(R[:, 0].round(3), R[:, 7].round(3), R[:, 14].round(3)))))
nk = [Xt[(np.abs(Xt[:, 1] - 1.215) < .03) & (np.abs(Xt[:, 0]) < .19) & (np.abs((np.arctan2(Xt[:, 0], -Xt[:, 2]) - x + np.pi) % (2 * np.pi) - np.pi) < .3)] for x in a]; nr = np.array([np.hypot(v[:, 0], v[:, 2]).max() if len(v) else 0 for v in nk]); nr = np.where((nr == 0) | (nr > .15), .145, nr); neck = blur(nr[None], 3)[0]
def lap(w, Y5):
    """below the belt: with her hips and both thighs, left and right run into each other in the middle, so that it lies over her lap when she sits"""
    side = np.sin(a)
    for i, y in enumerate(Y5):
        if y < .84: f = np.clip((.80 - y) / .22, 0, 1) * .94; l = np.clip(side * 1.6 + .5, 0, 1); w[i][:] = 0; w[i][:, S('Hips')] = 1 - f; w[i][:, S('LeftUpLeg')] = f * l; w[i][:, S('RightUpLeg')] = f * (1 - l)
        if y > 1.205: w[i][:] = 0; w[i][:, S('Neck')] = .35; w[i][:, S('Spine2')] = .65
    return w
def shoulders(R, rim, at0=1.10, pw=1.25):
    """from the chest up it slopes in to the neck, in a round line"""
    k = np.clip((ys - at0) / (1.226 - at0), 0, 1)[:, None]; j0 = int(np.argmin(np.abs(ys - at0))); return np.where(ys[:, None] > at0, np.minimum(R, R[j0][None] * np.sqrt(np.clip(1 - k ** (pw * 1.7), 0, 1)) * (1 - k) + (neck + rim) * k + R[j0][None] * .34 * k * (1 - k)), R)
def lift(lw, Y5, most):
    # the cloth on her shoulders goes up and down with them: that is all one sees of the dance
    for i, y in enumerate(Y5):
        for j in range(NA):
            q = np.sin(a[j]); k = most * np.clip((y - .98) / .12, 0, 1) * np.clip((abs(q) - .25) / .5, 0, 1) * np.clip((1.30 - y) / .08, 0, 1); lw[i][j] *= 1 - k; lw[i][j, S('LeftShoulder' if q > 0 else 'RightShoulder')] += k
mid5 = lambda y: z0 * (1 - np.clip((y - 1.15) / .08, 0, 1))
bell = lambda y, m, s: np.exp(-((y - m) / s) ** 2); fro = np.exp(-((a - np.pi) / .95) ** 2)
def bellied(lw, Y5, most):
    # the belly hangs on its own bone, which is a spring (gloria.js HANG)
    for i, y in enumerate(Y5):
        k = most * bell(y, .775, .13 if y > .775 else .08) * fro; lw[i] *= 1 - k[:, None]; lw[i][:, N.index('belly')] += k
# ---- the coat: open down the whole front. gap = half the opening, as an angle from her front; at the shoulders it has slipped a little; each edge is a roll, so that it is thick
GAP = [.33, .56, .84, .90, .96, 1.06, 1.10, 1.135, 1.165, 1.19, 1.226], [.98, .86, .80, .74, .69, .69, .74, .83, .95, 1.06, 1.18]; cy = np.r_[ys[:-1], 1.222]; gap = np.interp(cy, *GAP); C0 = R + .040; C0 = shoulders(C0, .050, 1.09, 1.0)
for i in range(len(cy) - 1, 0, -1):
    if cy[i] < .80: C0[i - 1] = np.maximum(C0[i - 1], C0[i] + (cy[i] - cy[i - 1]) * .16)
cl = np.linspace(-1, 1, 23); QQ, UU, WW = [], [], []; lw = lap(w.copy(), cy)
lift(lw, cy, .85); bellied(lw, cy, .8)
# ---- THE LAPELS LIE ON HER (Colin, Dec 27: "sticks out and yet still intersects with the geometry of their chest"): from the bust up the front of the coat is her own surface, LIE metres further out, and every point of it moves with exactly the bones her skin has there, so the two can never cross. Towards her side it goes over into the loose coat. What of her lies under it is cut off at its edge (gloria_robe.js)
LIE = .013; tb = D[:, [S('Hips'), S('Spine'), S('Spine1'), S('Spine2'), S('Neck'), S('LeftShoulder'), S('RightShoulder'), N.index('belly')]].sum(1); tf = F[(tb[F].min(1) > .35) & (P[F][:, :, 1].max(1) > .80) & (P[F][:, :, 1].min(1) < 1.30)]; tp = P[tf].astype(float)
def skin5(y, a5, z):
    """the outermost point of her trunk at this height, a5 = the angle from her back, and what moves it"""
    o5 = np.array([0, y, z]); d5 = np.array([np.sin(a5), 0, -np.cos(a5)]); e1 = tp[:, 1] - tp[:, 0]; e2 = tp[:, 2] - tp[:, 0]; h5 = np.cross(d5, e2); q5 = (e1 * h5).sum(1); q5 = np.where(np.abs(q5) < 1e-12, 1e-12, q5); s5 = o5 - tp[:, 0]; u5 = (s5 * h5).sum(1) / q5; k5 = np.cross(s5, e1); v5 = (k5 @ d5) / q5; t5 = (e2 * k5).sum(1) / q5; ok = (u5 > -1e-4) & (v5 > -1e-4) & (u5 + v5 < 1.0002) & (t5 > .02) & (t5 < .32)
    if not ok.any(): return None
    i5 = np.where(ok)[0][np.argmax(t5[ok])]; b5 = np.array([1 - u5[i5] - v5[i5], u5[i5], v5[i5]]); return t5[i5], b5 @ D[tf[i5]]
def near5(y, a5, z):
    """the same, but the highest place round about: between two points the cloth is straight, she is round"""
    H5 = skin5(y, a5, z)
    if H5 is None: return None
    m5 = [q[0] for q in (skin5(y + dy, a5 + da, z) for dy in (-.022, -.011, 0, .011, .022) for da in (-.05, 0, .05)) if q]; return min(max(m5), H5[0] + .035), H5[1]
hold = lambda y: np.clip((y - .90) / .07, 0, 1)
def lie(q, wt, y, z):
    """one row of the coat, pulled onto her"""
    for j in range(len(q)):
        c5 = min(j, len(q) - 1 - j); k = np.clip((9 - c5) / 5, 0, 1); k = k * k * (3 - 2 * k) * hold(y)
        if k <= 0: continue
        a5 = np.arctan2(q[j, 0], -(q[j, 2] - z)); r5 = np.hypot(q[j, 0], q[j, 2] - z); H5 = near5(y, a5, z)
        if H5 is None: print('no skin', round(y, 3), round(float(a5), 2)); continue
        t5 = H5[0] + (-.004 if c5 == 0 else .008 if c5 == 1 else LIE + .002 * min(c5 - 2, 4)) + .014 * np.clip((y - 1.15) / .03, 0, 1); r6 = r5 + (t5 - r5) * k; q[j, 0] = np.sin(a5) * r6; q[j, 2] = z - np.cos(a5) * r6; wt[j] = wt[j] * (1 - k) + H5[1] / H5[1].sum() * k
for i, y in enumerate(cy):
    span = np.pi - gap[i]; low = np.clip((.86 - y) / .5, 0, 1); an = cl * span; at5 = lambda F5, x: np.interp((x % (2 * np.pi)) / (2 * np.pi) * NA, np.arange(NA + 1), np.r_[F5, F5[:1]]); r = at5(C0[i], an) + low * (.020 * np.sin(an * 4.0 + .6) + .010 * np.sin(an * 9)) + .006 * np.sin(y * 34 + np.abs(an) * 3) * np.clip((y - .84) / .1, 0, 1); e = span + np.array([-.02, .05, .03]) / 1; k = .020 * (1 - hold(y))
    A5 = np.r_[-e[2], -e[1], -e[0], an[1:-1], e[0], e[1], e[2]]; R5 = np.r_[r[0] - .004, r[0] + k * .5, r[0] + k, r[1:-1], r[-1] + k, r[-1] + k * .5, r[-1] - .004]; yy5 = y - .012 * np.clip((y - 1.15) / .07, 0, 1) * np.abs(A5) / 2 * 1.2; QQ.append(np.stack([np.sin(A5) * R5, yy5 + 0 * A5, mid5(y) - np.cos(A5) * R5], -1)); UU.append(np.stack([np.r_[.0, .03, .062, .5 + cl[1:-1] * .42, .938, .97, 1.], 0 * A5 + np.clip((y - .33) / (TOPY - .33), .004, .97)], -1)); WW.append(np.stack([np.interp((A5 % (2 * np.pi)) / (2 * np.pi) * NA, np.arange(NA + 1), np.r_[lw[i][:, c], lw[i][:1, c]]) for c in range(len(N))], -1)); lie(QQ[-1], WW[-1], y, mid5(y))
def drape():
    """cloth lies on what stands out and spans what is hollow, sideways; and from the bust it hangs down"""
    at6 = lambda i, j: (np.arctan2(QQ[i][j, 0], -(QQ[i][j, 2] - mid5(cy[i]))), np.hypot(QQ[i][j, 0], QQ[i][j, 2] - mid5(cy[i])))
    def put6(i, j, r6): a5 = at6(i, j)[0]; QQ[i][j, 0] = np.sin(a5) * r6; QQ[i][j, 2] = mid5(cy[i]) - np.cos(a5) * r6
    n5 = QQ[0].shape[0]
    for i in range(len(cy) - 1, -1, -1):
        if cy[i] < .80: continue
        for sd5 in (1, -1):
            js = [j if sd5 > 0 else n5 - 1 - j for j in range(2, 12)]; pts = np.array([QQ[i][j][[0, 2]] - [0, mid5(cy[i])] for j in js]); rr = np.hypot(*pts.T); new = rr.copy()
            for m5 in range(1, len(js) - 1):
                for a5 in range(m5):
                    for b5 in range(m5 + 1, len(js)):
                        A6, B6, d6 = pts[a5], pts[b5], pts[m5] / rr[m5]; den = d6[0] * (B6[1] - A6[1]) - d6[1] * (B6[0] - A6[0])
                        if abs(den) > 1e-9: new[m5] = max(new[m5], (A6[0] * (B6[1] - A6[1]) - A6[1] * (B6[0] - A6[0])) / den)
            for m5, j in enumerate(js):
                r6 = new[m5]
                if i + 1 < len(cy) and cy[i] < 1.04: r6 = max(r6, at6(i + 1, j)[1] - .30 * (cy[i + 1] - cy[i]) - .004)
                put6(i, j, r6)
            e6 = [0, 1, 2] if sd5 > 0 else [n5 - 1, n5 - 2, n5 - 3]; r2 = at6(i, e6[2])[1]; put6(i, e6[1], max(at6(i, e6[1])[1], r2 - .007) if cy[i] > .95 else r2 - .008); put6(i, e6[0], at6(i, e6[1])[1] - .012)
drape()
# the collar turns over: one more row outside
q = QQ[-1].copy(); m = np.array([0, 0, mid5(1.2)]); q = m + (q - m) * np.array([1.13, 1, 1.13]); q[:, 1] = QQ[-1][:, 1] - .034; QQ.append(QQ[-1] * 1.0 + np.array([0, .010, 0])); UU.append(UU[-1] * [1, 0] + [0, .985]); WW.append(WW[-1]); QQ.append(q); UU.append(UU[-1] * [1, 0] + [0, .999]); WW.append(WW[-1]); net('coat', np.array(QQ), np.array(UU), np.array(WW))
# the same coat held shut, for sitting on his knee
shut, SW5 = [], []
for i, y in enumerate(cy):
    n5 = QQ[i].shape[0]; A5 = np.linspace(-1, 1, n5) * (np.pi + .06); r = np.interp((A5 % (2 * np.pi)) / (2 * np.pi) * NA, np.arange(NA + 1), np.r_[C0[i], C0[i][:1]]) + .045 + .035 * np.interp(y, [.45, .62, 1.10, 1.20], [0, 1, 1, 0]) + np.r_[np.zeros(n5 - 4), .012 * np.ones(4)]; shut.append(np.stack([np.sin(A5) * r, y + 0 * A5, mid5(y) - np.cos(A5) * r], -1)); SW5.append(np.stack([np.interp((A5 % (2 * np.pi)) / (2 * np.pi) * NA, np.arange(NA + 1), np.r_[lw[i][:, c], lw[i][:1, c]]) for c in range(len(N))], -1))
SW5 += [SW5[-1], SW5[-1]]; shutw, shuti = [], []   # held shut it lies elsewhere on her, so it goes with other bones
for v in np.array(SW5).reshape(-1, len(N)): o = np.argsort(-v)[:4]; shutw += [round(float(k), 3) for k in v[o] / v[o].sum()]; shuti += [int(k) for k in o]
shut += [shut[-1] + np.array([0, .010, 0]), m + (shut[-1] - m) * np.array([1.13, 1, 1.13]) - np.array([0, .034, 0])]
# closes the coat from below while it is shut, a dark lid; else it is nowhere (inside her)
lr = C0[1] - .012; lc = np.r_[np.arange(NA), 0]; lid5 = lambda k, y: np.stack([np.stack([np.sin(a)[lc] * lr[lc] * q * k, 0 * a[lc] + y, z0 - np.cos(a)[lc] * lr[lc] * q * k], -1) for q in (.08, 1.)]); lw5 = lap(np.stack([w[1], w[1]]), [.40, .40]); net('lid', lid5(.03, .80), np.zeros((2, NA + 1, 2)), lw5[:, lc]); lidshut = lid5(1., .40)
# ---- the sleeves: close at the shoulder, slack at the elbow, pushed together above a cuff that sits on the wrist
for sd, s in (('Left', 1), ('Right', -1)):
    xs = np.array([.150, .185, .225, .275, .33, .385, .425, .465, .505, .545, .582, .598, .632, .640]); ax = 1.136, -.02; ok = (X[:, 0] * s > .14) & (X[:, 1] > 1.0); r, w1 = tube(np.minimum(xs, .625), np.arctan2(X[ok][:, 2] - ax[1], -(X[ok][:, 1] - ax[0])), np.hypot(X[ok][:, 1] - ax[0], X[ok][:, 2] - ax[1]), X[ok][:, 0] * s, .0, 12, .03, Y[ok]); r = blur(r, 2); print(sd, r.max(1).round(3)); r = np.minimum(r, .088)
    b12 = np.arange(12) / 12 * 2 * np.pi; slack = np.interp(xs, [.15, .22, .33, .42, .50, .582, .598, .64], [.008, .016, .024, .036, .040, .036, .016, .014]); crease = np.array([0, 0, .006, -.004, .008, -.010, .010, -.008, .012, -.008, .010, -.004, .002, -.008]); r = r + slack[:, None] + crease[:, None] * (1 + .5 * np.sin(b12 * 2 + np.arange(len(xs))[:, None] * 1.7)); hs = [i for i, k1 in enumerate(N) if sd + 'Hand' in k1]; w1[..., S(sd + 'ForeArm')] += w1[..., hs].sum(-1); w1[..., hs] = 0
    # the seam at the shoulder goes with the coat
    k9 = np.clip((.21 - xs) / .06, 0, 1)[:, None, None]; w0 = np.zeros(len(N)); w0[S('Spine2')] = .12; w0[S(sd + 'Shoulder')] = .88; w1 = w1 * (1 - k9 * .7) + w0 * k9 * .7; c9 = np.r_[np.arange(12), 0]; Q = np.stack([np.repeat((s * xs)[:, None], 13, 1), ax[0] - np.cos(b12)[c9] * r[:, c9], ax[1] + np.sin(b12)[c9] * r[:, c9]], -1); net(sd, Q, np.stack([np.repeat((np.arange(13) / 12)[None], len(xs), 0), np.repeat(((xs - xs[0]) / (xs[-1] - xs[0]))[:, None], 13, 1)], -1), w1[:, c9])
M = acc(J['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4); spot = lambda k: [round(float(x), 5) for x in np.linalg.inv(M[S(k)].T)[:3, 3]]; soles = [round(float(x), 4) for s in (1, -1) for v in [P[(P[:, 1] < .11) & (P[:, 0] * s > 0)]] for x in (*v.min(0), *v.max(0))]
json.dump(dict(bones=N, hips=spot('Hips'), head=spot('Head'), cover=dict(y=[.60, 1.195], x=.60, arm=[.25, 1.02], z=-.06), soles=soles, eyes=eyes, shut=np.array(shut).reshape(-1).round(4).tolist(), shutw=shutw, shuti=shuti, lid=lidshut.reshape(-1).round(4).tolist(), parts=parts), open('gloria_robe.json', 'w'), separators=(',', ':')); print('triangles', sum((p['rows'] - 1) * (p['cols'] - 1) * 2 for p in parts), 'soles', soles)
# ---- the paint, 1024 x 1024. Three coats of 512 (above, 352 high, the cloth laid flat: left and right edge = her front, the middle = her back; below it the sleeve), slippers and crossword
if NET: sys.exit()
G = np.random.default_rng(7); O = Image.new('RGB', (1024, 1024)); INK = (52, 30, 30)
def tuft(dr, x, y, l, c, wd=3, lean=0.): dr.line([(x, y), (x + lean * l + G.normal(0, 1.5), y + l * .55), (x + lean * l * 1.7, y + l)], c, wd, joint='curve')
def patch(dr, x, y, w5, h5, c):
    p = [(x + G.normal(0, 2), y + G.normal(0, 2)), (x + w5, y + G.normal(0, 3)), (x + w5 + G.normal(0, 3), y + h5), (x + G.normal(0, 3), y + h5)]; dr.polygon(p, c, INK); dr.line(p + p[:1], INK, 3)
    for i in range(4):
        (x0, y0), (x1, y1) = p[i], p[(i + 1) % 4]; n5 = max(3, int(np.hypot(x1 - x0, y1 - y0) / 11)); nx, ny = -(y1 - y0), x1 - x0; l5 = np.hypot(nx, ny) or 1
        for k in range(n5): u5 = (k + .5) / n5; cx, cy5 = x0 + (x1 - x0) * u5, y0 + (y1 - y0) * u5; dr.line([(cx - nx / l5 * 5, cy5 - ny / l5 * 5), (cx + nx / l5 * 5, cy5 + ny / l5 * 5)], (232, 214, 180), 2)
def coat(at, base, dark, light, edge, kind):
    im5 = Image.new('RGB', (512, 512), base); dr = ImageDraw.Draw(im5)
    # long folds, drawn, above and in the sleeve
    for x in (76, 150, 214, 262, 318, 392, 446): h0 = 352 - 0; dr.polygon([(x, 352), (x + 7, 210 + G.integers(-30, 30)), (x + 17, 352)], dark)
    for y in (396, 420, 444, 466): x = G.integers(20, 200); dr.polygon([(x, y), (x + 150, y - 7), (x + 270, y + 2), (x + 140, y + 5)], dark)
    if kind == 0:
        for _ in range(620): x, y = G.integers(0, 512), G.integers(0, 512); dr.arc([x - 4, y - 3, x + 4, y + 4], 20, 160, light if G.random() < .55 else dark, 2)
        for x, y, r in ((190, 300, 15), (340, 120, 11), (90, 232, 9), (250, 470, 10)): dr.ellipse([x - r, y - r * .7, x + r, y + r * .7], (176, 112, 92), None)
        patch(dr, 382, 196, 62, 58, light); dr.line([(382, 208), (444, 206)], INK, 3); patch(dr, 128, 150, 34, 30, (188, 178, 120)); patch(dr, 226, 408, 44, 32, (150, 160, 178)); dr.rectangle([0, 338, 512, 352], light); dr.line([(0, 338), (512, 338)], INK, 3)
    if kind == 1:
        for _ in range(900): x, y = G.integers(0, 512), G.integers(-10, 512); tuft(dr, x, y, 13, [dark, light, light, (150, 122, 92)][G.integers(4)], 3, G.normal(0, .18))
        for x, y in [(int(G.integers(20, 490)), int(G.integers(20, 330))) for _ in range(24)]: [tuft(dr, x + k * 7, y + abs(k) * 2, 12, (74, 54, 44), 3, k * .12) for k in (-1, 0, 1)]
        for x, y, r in ((130, 250, 19), (330, 170, 16), (420, 300, 17), (230, 90, 12), (180, 440, 14)):
            dr.polygon([(x + np.cos(q) * r * G.uniform(.8, 1.25), y + np.sin(q) * r * .8 * G.uniform(.8, 1.25)) for q in np.linspace(0, 6.1, 9)], (168, 116, 96), INK); [dr.line([(x - r + 4 + k * 8, y - 3), (x - r + 8 + k * 8, y + 4)], INK, 2) for k in range(int(r * 2 / 9))]
        for y0 in (350, 510): [dr.polygon([(x, y0 - 14 + G.integers(-3, 3)), (x + 6, y0 + 4), (x + 12, y0 - 14)], light, None) for x in range(0, 512, 11)]
    if kind == 2:
        for x in range(4, 512, 12): dr.line([(x, 0), (x, 512)], dark, 2)
        for _ in range(200): x, y = G.integers(0, 42) * 12 + 4, G.integers(0, 512); dr.line([(x + 6, y), (x + 6, y + 12)], light, 2)
        dr.rectangle([0, 326, 512, 352], (92, 92, 96)); dr.line([(0, 326), (512, 326)], INK, 3); [dr.line([(x, 328), (x, 352)], INK, 1) for x in range(0, 512, 9)]; patch(dr, 74, 222, 56, 46, (122, 120, 122)); patch(dr, 384, 222, 56, 46, (122, 120, 122)); dr.ellipse([196, 408, 316, 456], (112, 72, 46), INK, 3); [dr.line([(256 + np.cos(q) * 58, 432 + np.sin(q) * 23), (256 + np.cos(q) * 68, 432 + np.sin(q) * 28)], (226, 196, 150), 2) for q in np.linspace(0, 6.28, 19)]
        for x, y, r in ((280, 130, 8), (160, 290, 7), (350, 60, 6)): dr.ellipse([x - r, y - r, x + r, y + r], (60, 52, 52), INK, 2); dr.line([(x, y + r), (x + 5, y + r + 16)], light, 2)
    # both edges down the front and the cuff, in its other colour
    for x0, x1, l in ((0, 33, 33), (479, 512, 479)):
        dr.rectangle([x0, 0, x1, 352], edge)
        if kind == 1: [tuft(dr, x, y, 12, dark if G.random() < .3 else light, 3) for y in range(-6, 352, 8) for x in range(x0 + 4, x1, 9)]
        if kind != 1: [dr.arc([x - 4, y - 4, x + 4, y + 4], 20, 160, light if kind == 0 else dark, 2) for y in range(6, 352, 13) for x in range(x0 + 6, x1, 11)]
        dr.line([(l, 0), (l, 352)], INK, 4)
    if kind == 2: [dr.ellipse([496 - 7, y - 7, 496 + 7, y + 7], (112, 72, 46), INK, 2) for y in (130, 176, 222, 268)]
    dr.rectangle([0, 0, 512, 10], edge); dr.rectangle([0, 476, 512, 512], edge); dr.line([(0, 474), (512, 474)], INK, 4); O.paste(im5, at)
coat((0, 0), (214, 138, 146), (182, 104, 118), (236, 172, 176), (226, 156, 162), 0); coat((512, 0), (178, 156, 124), (108, 84, 64), (212, 194, 160), (198, 180, 148), 1); coat((0, 512), (128, 126, 128), (102, 100, 104), (156, 154, 152), (108, 107, 112), 2)
im5 = Image.new('RGB', (512, 512), (222, 140, 152)); dr = ImageDraw.Draw(im5); [tuft(dr, G.integers(0, 256), G.integers(-8, 256), 14, [(184, 100, 118), (242, 180, 188)][G.integers(2)], 3, G.normal(0, .3)) for _ in range(420)]; dr.rectangle([256, 0, 512, 256], (222, 212, 184)); q = 256 // 9
for i in range(8):
    for j in range(8): dr.rectangle([256 + 14 + j * q, 14 + i * q, 256 + 14 + (j + 1) * q, 14 + (i + 1) * q], (38, 34, 32) if (i * 5 + j * 3 + i * j) % 4 == 0 else (232, 224, 200), (38, 34, 32), 2)
for i, j in ((1, 1), (1, 2), (3, 5), (4, 5)): dr.line([(256 + 20 + j * q, 22 + i * q), (256 + 34 + j * q, 34 + i * q)], (60, 70, 120), 3)
O.paste(im5, (512, 512))
ImageDraw.Draw(O).rectangle([530, 790, 620, 880], (34, 20, 22))
O.save('gloria_robe.webp', quality=88, method=6); subprocess.run([sys.executable, '-B', '../santa/lit.py', 'gloria_granny.webp', 'gloria_ivy.webp', 'gloria_joy.webp', 'gloria_robe.webp'], check=True)
