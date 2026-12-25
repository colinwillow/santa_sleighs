#!/usr/bin/env python3
# Santa out of bed: a second paint for the triangles of trousers + belt + braces, one boot, and his eyelids. His own model and paint are only read.
# Writes assets/garage/bare.webp, bare_lit.webp and bare.json { n: triangles of the body it fits, pants, boot, lids: [first, count, ...] }. undress.js draws them over his own skin.
#   python3 -B assets/garage/undress.py
import json, os, struct, numpy as np
from PIL import Image, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); D = os.path.join(R, 'assets/garage'); CT = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32, 5120: np.int8, 5122: np.int16}
def load(f):
    b = open(os.path.join(R, f), 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); off = 28 + n
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC4': 4, 'VEC3': 3}[a['type']]; t = CT[a['componentType']]; o = off + v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or c * np.dtype(t).itemsize
        r = np.stack([np.frombuffer(b, t, c, o + k * st) for k in range(a['count'])]).astype(float); return r / np.iinfo(t).max if a.get('normalized') else r
    J = [j['nodes'][k]['name'] for k in j['skins'][0]['joints']]; p = [m for m in j['meshes'] if m['name'] == 'body'][0]['primitives'][0]; A = p['attributes']
    return acc(A['POSITION']), acc(A['TEXCOORD_0']), acc(A['JOINTS_0']).astype(int), acc(A['WEIGHTS_0']), J, acc(p['indices']).astype(int).reshape(-1, 3)
P, U, JJ, W, J, I = load('pieces/corner/santa/santa3.glb'); im = np.asarray(Image.open(os.path.join(R, 'pieces/corner/santa/santa3.webp')).convert('RGB')).astype(float); h, w = im.shape[:2]
wt = lambda f: np.where(np.isin(JJ, [k for k, x in enumerate(J) if f(x)]), W, 0).sum(1)
loose = wt(lambda x: x.startswith(('bottle', 'cigar', 'hat'))); arm = wt(lambda x: 'Arm' in x or 'Hand' in x or 'Shoulder' in x); head = wt(lambda x: 'Head' in x); foot = wt(lambda x: x.startswith('mixamorig_Left') and ('Foot' in x or 'Toe' in x or x.endswith('LeftLeg')))
# where every dot of the paint sits on him
pos = np.full((h, w, 3), np.nan); own = np.full((h, w), -1)
for k, t in enumerate(I):
    a = (U[t] % 1) * [w, h]; x0, y0 = np.floor(a.min(0)).astype(int) - 1; x1, y1 = np.ceil(a.max(0)).astype(int) + 1; X, Y = np.meshgrid(np.arange(max(0, x0), min(w, x1 + 1)), np.arange(max(0, y0), min(h, y1 + 1))); d = (a[1, 1] - a[2, 1]) * (a[0, 0] - a[2, 0]) + (a[2, 0] - a[1, 0]) * (a[0, 1] - a[2, 1])
    if abs(d) < 1e-9 or X.size > 4e5: continue
    l0 = ((a[1, 1] - a[2, 1]) * (X + .5 - a[2, 0]) + (a[2, 0] - a[1, 0]) * (Y + .5 - a[2, 1])) / d; l1 = ((a[2, 1] - a[0, 1]) * (X + .5 - a[2, 0]) + (a[0, 0] - a[2, 0]) * (Y + .5 - a[2, 1])) / d; l2 = 1 - l0 - l1; e = 1.2 / np.sqrt(abs(d)); m = (l0 > -e) & (l1 > -e) & (l2 > -e); inner = (l0 >= 0) & (l1 >= 0) & (l2 >= 0); m &= inner | (own[Y, X] < 0)
    pos[Y[m], X[m]] = l0[m][:, None] * P[t[0]] + l1[m][:, None] * P[t[1]] + l2[m][:, None] * P[t[2]]; own[Y[m], X[m]] = k
T = lambda v: v[I].mean(1); c = P[I].mean(1); on = own >= 0; per = lambda v: np.where(on, v[own], 0)
body = (T(loose) < .3) & (T(head) < .85); torso = body & (np.abs(c[:, 0]) < .34); r, g, b = im[..., 0], im[..., 1], im[..., 2]; X, Y, Z = pos[..., 0], pos[..., 1], pos[..., 2]
lum = im @ [.35, .5, .15]; out = im.copy(); tor = per(torso).astype(bool); L = lambda *x: np.array(x, float)
# braces: leather and brass on the shirt, with the ink beside them, become shirt
leather = (r > 1.38 * b + 14) & (lum < 200) & ~((r > 2.5 * g) & (r > 90)) & (r - b > 34); shirtY = Y > .055 + .02 * (Z < -.05)
near = lambda m, n: np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MaxFilter(n))) > 0
br = (np.abs(np.abs(X) - .2) < .075) & (Z > 0) | (Z < 0) & (np.abs(np.abs(X) - np.clip((Y - .27) * 1.05, -9, 9)) < .075) | (Z < 0) & (np.abs(np.abs(X) - np.abs(Y - .27) * 1.0) < .085); br |= (Y < .13) & (lum < 125) | (Z > 0) & (np.abs(X) > .12) & (Y > .28) & (lum < 125) | (Z < 0) & (Y > .2) & (lum < 125) & (np.abs(X) < .25); strap = near(tor & shirtY & leather & br & on, 9) & tor & shirtY & (Y < .5); fold = np.sin(Y * 60 + np.sin(X * 23) * 1.4) > .82
out[strap] = np.where(fold[strap][:, None], L(186, 170, 138), L(221, 206, 172))
# trousers, their fur and the belt: long johns, washed too often
leg = tor & ~shirtY & (Y > -.47) & on; fur = leg & (Y < -.345) & (lum > 95) & (r < 1.6 * g); boots = tor & (Y < -.40) & ~fur; boots &= ~(r > 2.5 * g); leg &= ~boots; red = leg & (r > 2.2 * g); tone = np.clip(np.where(red, (r - 60) / 125, (lum - 40) / 90), 0, 1); tone = np.where(leg & (Y > -.07), .92, tone)
lite, dark = L(168, 190, 180), L(98, 122, 120); q = (tone > .42)[..., None]; col = np.where(q, lite, dark); u = np.arctan2(X, Z + .02) * np.where(Y > -.2, .29, .0) + np.where(Y > -.2, 0, np.arctan2(np.abs(X) - .19, Z + .02) * .13)
# small trees printed on it, in rows
cell = .052; row = np.floor(Y / cell); uu = (u / cell + .5 * (row % 2)) % 1 - .5; vv = (Y / cell) % 1; tree = (vv > .2) & (vv < .78) & (np.abs(uu) < (.78 - vv) * .46) | (vv > .1) & (vv <= .2) & (np.abs(uu) < .05); cuff = Y < -.355; band = Y > .005
col = np.where((tree & ~cuff & ~band)[..., None], np.where(q, L(172, 58, 44), L(112, 38, 34)), col); rib = np.sin(np.arctan2(np.abs(X) - .19, Z) * 34) > .35; col = np.where((cuff & rib)[..., None], col * .78, col); col = np.where((band & (np.sin(np.arctan2(X, Z) * 90) > .4))[..., None], L(196, 182, 150), np.where(band[..., None], L(222, 208, 172), col)); col = np.where((np.abs(Y - .005) < .004)[..., None], L(40, 44, 36), col)
# a darn on his right knee, and the flap at the back with its two buttons
knee = (np.abs(X + .20 + (Y + .27) * .1) < .055) & (np.abs(Y + .27) < .05) & (Z > .03); edge = knee & ~((np.abs(X + .20 + (Y + .27) * .1) < .049) & (np.abs(Y + .27) < .044)); col = np.where(knee[..., None], L(196, 146, 60), col); col = np.where((edge & (np.sin((X + Y) * 420) > -.2))[..., None], L(48, 40, 30), col)
back = Z < -.02; fl = back & (np.abs(X) < .15) & (Y > -.17) & (Y < -.03); fi = back & (np.abs(X) < .145) & (Y > -.165) & (Y < -.035); col = np.where((fl & ~fi)[..., None], L(44, 52, 48), col)
for s in (-1, 1):
    rr = np.hypot(X - s * .125, Y + .055); col = np.where((back & (rr < .013))[..., None], L(44, 40, 30), col); col = np.where((back & (rr < .010))[..., None], L(226, 212, 176), col)
out[leg] = col[leg]
# his left boot: a wool sock, his big toe looks out
sock = per(body & (T(foot) > .5) & (c[:, 1] < -.38)).astype(bool) & (Y < -.385) & ~leg & on; side = np.sign(np.nanmean(np.where(sock, X, np.nan))); sock |= on & (Y < -.50) & (X * side > 0) & ~leg; tn = np.clip((lum - 30) / 60, 0, 1) > .38; wool = np.where(tn[..., None], L(150, 148, 132), L(100, 100, 92)); zmax = np.nanmax(np.where(sock, Z, np.nan)); stripe = (np.abs((Y + .47) % .044 - .022) < .011) & (Y > -.585) & (Z < .10); tip = Z > zmax - .065; wool = np.where((stripe | tip)[..., None], np.where(tn[..., None], L(178, 60, 46), L(118, 38, 34)), wool); knit = np.sin(Y * 900) > .55; wool = np.where((knit & ~tip)[..., None], wool * .88, wool)
xm = np.nanmean(np.where(sock & tip, X, np.nan)); toe = np.hypot(X - xm + .025, (Y + .60) * 1.1) ; hole = sock & (Z > zmax - .05) & (toe < .036); wool = np.where(hole[..., None], np.where((toe < .031)[..., None], L(230, 146, 112), L(52, 36, 28)), wool); # seen from below it is a sock too: stripes across, the red toe, dirt
sole = sock & (Y < -.572) & ~hole & ((Y < -.610) | ~tip); band = np.abs((Z + 1.0) % .052 - .026) < .013; dirt = np.sin(X * 210 + 3 * np.sin(Z * 90)) * np.sin(Z * 170) > .55; under = np.where(band[..., None], L(168, 58, 46), L(158, 154, 136)); under = np.where((Z > zmax - .075)[..., None], L(178, 60, 46), under); under = np.where(dirt[..., None], under * .74, under)
wool = np.where(sole[..., None], under, wool); out[sock] = wool[sock]
# eyelids
hd = per(T(head) > .6).astype(bool) & (Z > .02); lid = np.zeros((h, w), bool)
for s in (-1, 1):
    ex, ey = X - s * .058, Y - .5035; m = hd & ((ex / .037) ** 2 + (ey / .0165) ** 2 < 1); lid |= m; out[m] = L(226, 142, 110); up = m & (ey > .006); out[up] = L(196, 112, 86); ln = m & (np.abs(ey + .0065 - 5.2 * ex ** 2) < .0021); out[ln] = L(46, 26, 20)
new = strap | leg | sock | lid; print('dots: straps', strap.sum(), 'legs', leg.sum(), 'sock', sock.sum(), 'lids', lid.sum())
def tris(m): k = np.unique(own[m & on]); return [int(x) for q in np.split(k, np.where(np.diff(k) != 1)[0] + 1) for x in (q[0], len(q))]
# no dark seams: the paint runs a little over the edge of every piece
def bleed(a, m, n=6):
    a, m = a.copy(), m.copy()
    for _ in range(n):
        s = np.zeros_like(a); k = np.zeros(m.shape)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): q = np.roll(m, (dy, dx), (0, 1)); s += np.roll(a, (dy, dx), (0, 1)) * q[..., None]; k += q
        f = ~m & (k > 0); a[f] = s[f] / k[f][:, None]; m |= f
    return a
out = bleed(out, on); json.dump({'n': int(len(I) * 3), 'pants': tris(strap | leg), 'boot': tris(sock), 'lids': tris(lid)}, open(os.path.join(D, 'bare.json'), 'w'), separators=(',', ':'))
# only what is his nightwear is kept, the rest is one flat tone: a small file
keep = np.isin(own, np.unique(own[new])) & on; keep = near(keep, 13); out[~keep] = L(120, 110, 90); Image.fromarray(out.clip(0, 255).astype('uint8')).save(os.path.join(D, 'bare.webp'), quality=88, method=6)
