# THE RED FAMILY HOUSE.  GT=.../gltf-transform python3 pieces/houses/_gen/red.py
from parts import *
H = House('house_red', 5); r = H.rng
W, D, fb, y2, yT = 3.2, 3.5, .62, 3.4, 4.1; th = math.radians(50); tn, cs, sn = math.tan(th), math.cos(th), math.sin(th); yR = yT + W * tn; LS = W / cs; oh, og = .8, .5
FRONT, BACK = frame((0, 0, D), (1, 0, 0), (0, 1, 0), (0, 0, 1)), frame((0, 0, -D), (-1, 0, 0), (0, 1, 0), (0, 0, -1))
RIGHT, LEFT = frame((W, 0, 0), (0, 0, -1), (0, 1, 0), (1, 0, 0)), frame((-W, 0, 0), (0, 0, 1), (0, 1, 0), (-1, 0, 0))
RR, RL = frame((W, yT, 0), (0, 0, -1), (-cs, sn, 0), (sn, cs, 0)), frame((-W, yT, 0), (0, 0, 1), (cs, sn, 0), (-sn, cs, 0))
def gab(o=0.): return [(V(s * sn, cs, 0), yR * cs - o) for s in (1, -1)]
# ---------------- walls
door, big, up = (1.05, 2.15, fb, 2.85), (-2.62, -1.02, 1.42, 2.98), (-.62, .62, 4.35, 5.85)
bdoor, bwin, bup = (.7, 1.7, fb, 2.7), (-2.3, -1.0, 1.6, 2.8), (-.5, .5, 4.4, 5.6)
bay, lwin = (-1.75, .15, 1.2, 3.0), (1.3, 2.4, 1.5, 2.9)
paper = [('PAPER', W1), ('PAPER', (1., .72, .66))]
for F, hs in ((FRONT, [door, big, up]), (BACK, [bdoor, bwin, bup])):
    studwall(H, F, -W + .17, W - .17, fb, yR, hs, gab(.03), plates=(fb + .06, y2 - .02, yT), paper=paper, split=[y2]); cladding(H, F, -W, W, fb - .02, yR, hs, gab(.0))
for F, hs in ((RIGHT, [bay]), (LEFT, [lwin])): studwall(H, F, -D, D, fb, yT, hs, plates=(fb + .06, y2 - .02, yT - .06), paper=paper, split=[y2]); cladding(H, F, -D, D, fb - .02, yT, hs)
window(H, FRONT, *big, tile='WINTREE', muntins=(2, 1), head='flat', fat=.2); window(H, FRONT, *up, tile='WINLAMP', muntins=(1, 2), shutters='GREEN', head='peak', fat=.17)
window(H, BACK, *bwin, tile='WINLAMP', shutters='GREEN'); window(H, BACK, *bup, tile='WINTREE', head='peak'); window(H, LEFT, *lwin, tile='WINLAMP', shutters='GREEN')
for F, a in ((FRONT, W), (BACK, W)):
    for s in (-1, 1): board(H, min(s * a, s * (a - .22)) - (.07 if s < 0 else 0), fb - .1, .0, max(s * a, s * (a - .22)) + (.07 if s > 0 else 0), yT + .15, .085, fr=F, rot=s * .006, taper=.1, seg=1.3)
for F in (RIGHT, LEFT):
    for s in (-1, 1): board(H, min(s * D, s * (D - .2)), fb - .1, .0, max(s * D, s * (D - .2)), yT - .1, .085, fr=F, seg=1.3)
    board(H, -D, fb - .16, -.02, D, fb + .02, .11, fr=F, seg=1.4)
board(H, -W, fb - .16, -.02, W, fb + .02, .11, fr=BACK, seg=1.4); board(H, -W, fb - .16, -.02, W, fb + .02, .11, fr=FRONT, seg=1.4)
# ---------------- foundation, floors
for x0, z0, x1, z1 in ((-W - .1, D - .3, W + .1, D + .1), (-W - .1, -D - .1, W + .1, -D + .3), (-W - .1, -D + .3, -W + .3, D - .3), (W - .3, -D + .3, W + .1, D - .3)):
    a = 0 if x1 - x0 > 1 else 2; H.piece(bevel(box(x0, -.1, z0, x1, fb - .15, z1), .06, 'all'), 'found', {'*': (T['STONE'], W1, plane(1.5))}, (T['STONE'], (.8, .8, .85), plane(.8)), seg=1.3, axis=a, sv=.04, nmax=4, anchor=True, hide=('-y',), stretch=1, col=True)
floorboards(H, -W + .2, W - .2, -D + .2, D - .2, fb, anchor=True); stair = (2.05, 3.0, -2.7, .3)
floorboards(H, -W + .2, W - .2, -D + .2, D - .2, y2, holes=[stair])
for i in range(9): z = -D + .5 + i * .75; board(H, -W + .06, y2 - .27, z - .05, (W - .06 if not -2.8 < z < .4 else 2.0), y2 - .07, z + .05, tile='WOOD', c=(.8, .7, .62), kind='floor', weak=False, axis=0, seg=1.9, sv=.012, hide=('-x', '+x', '-y', '+y', '-z', '+z', 'bev'), col=True)
for i in range(11): y = fb + (y2 - fb) * (i + 1) / 11; z = .25 - i * .255; block(H, 2.05, y - .06, z - .3, 2.95, y, z, 'WOOD', (.9, .8, .7), kind='floor', weak=False, nmax=2, bev=0); block(H, 2.05, y - .25, z - .03, 2.95, y - .06, z, 'CREAM', CR, kind='floor', weak=False, nmax=1, bev=0)
# the wall between the rooms
for a, b, c, d in spans(-1.2, W - .2, fb, y2 - .1, [(.4, 1.4, fb, 2.75)]):
    n = max(1, round((b - a) / 1.)); m = max(1, round((d - c) / 1.3))
    for i in range(n):
        for j in range(m): H.piece(box(a + (b - a) * i / n, c + (d - c) * j / m, .38, a + (b - a) * (i + 1) / n, c + (d - c) * (j + 1) / m, .5), 'wall', {'+z': (T['PAPER'], W1, plane(1.1)), '-z': (T['PAPER'], (1, .85, .6), plane(1.1)), '*': (T['PLASTER'], CR, plane(1))}, (T['PLASTER'], CR, plane(1)), sv=.02, nmax=6, stretch=1, hide=('-x', '+x', '-y', '+y', '-z', '+z'), col=True)
# ---------------- roof: rafters, shingled panels, ridge, barge boards
Z = D + og; HA = ('-x', '+x', '-y', '+y', '-z', '+z', 'edge')
for F in (RR, RL):
    n = 11
    for i in range(n + 1): x = -Z + .1 + (2 * Z - .2) * i / n; H.piece(box(x - .045, -oh + .05, .0, x + .045, LS - .02, .13), 'post', {'*': (T['WOOD'], (.8, .7, .62), strip(r, 1, 0, x - .05, x + .05, 1.6))}, fr=F, seg=1.7, axis=1, sv=.008, nmax=3, hide=HA)
    m = 6; h = (LS + oh) / m
    for j in range(m):
        k = 7 if j % 2 else 8; w = 2 * Z / k
        for i in range(k):
            x0, x1, a, b = -Z + w * i, -Z + w * (i + 1), -oh + h * j, -oh + h * (j + 1)
            H.piece(box(x0, a, .13, x1, b, .2), 'roof', {'+z': (T['SHING'], W1, lambda p, n: (p[0] / 1.5, -p[1] / 1.5)), '*': (T['WOOD'], (.75, .65, .6), strip(r, 0, 1, a, b, 1.6))}, fr=F, axis=1, sv=.014, nmin=4, nmax=6, stretch=.55, hide=('-x', '+x', '-y', '+y') + (('-z',) if j and x0 > -D + .1 and x1 < D - .1 else ()), col=True)
    board(H, -Z, -oh - .07, .0, Z, -oh + .02, .24, fr=F, seg=1.3, hide=())   # the eave board
    for s in (-1, 1): x = s * (Z + .02); board(H, x - .05, -oh - .1, -.1, x + .05, LS + .03, .24, fr=F, seg=1.25, axis=1, hide=('+z',), allb=True)
H.piece(box(-.07, yR - .22, -Z + .06, .07, yR + .02, Z - .06), 'post', {'*': (T['WOOD'], (.75, .65, .6), strip(r, 2, 1, yR - .2, yR, 1.6))}, seg=1.6, axis=2, sv=.01, nmax=3, hide=HA)
for s in (1, -1):   # collar tie and king post in the front and back gable
    z = s * (Z + .02); board(H, -.95, yR - 1.22, z - .05, .95, yR - 1.05, z + .05, c=CR, seg=None, allb=True, hide=(), axis=0); board(H, -.075, yR - 1.3, z - .06, .075, yR + .02, z + .06, seg=None, allb=True, hide=(), axis=1)
# ---------------- chimney with its hearth
cx0, cx1, cz0, cz1 = -2.25, -1.25, .05, .85; bricks(H, cx0, cx1, cz0, cz1, fb - .1, 8.35, proud=14); bricks(H, cx0 - .08, cx1 + .08, cz0 - .08, cz1 + .08, 8.35, 8.75, step=2, anchor0=False)
H.lathe([(.2, 8.75), (.22, 8.8), (.16, 9.12), (.2, 9.16), (.2, 9.22)], 8, lambda v: V(v[0] - 1.95, v[1], v[2] + .45), 'chimney', (T['PLAIN'], hexc('b06040'), None), weak=True, groups=2)
H.cap(cx0 - .06, cx1 + .06, cz0 - .06, cz1 + .06, 8.74, .22, seed=4, over=.05, r=.16, step=.4, area=.4); H.smoke = (-1.95, 9.25, .45)
block(H, -2.15, fb, .84, -1.35, fb + .78, .87, 'PLAIN', hexc('2a1a20'), nmax=4)
for i, (x, h_, c) in enumerate(((-1.95, .42, 'ff7a20'), (-1.75, .56, 'ffa030'), (-1.55, .38, 'ff6018'))): H.lathe([(.07, fb + .1), (.11, fb + .1 + h_ * .35), (0, fb + .1 + h_)], 5, lambda v, x=x: V(v[0] + x, v[1], v[2] + .95), 'trim', (T['GLOW'], hexc(c), None), weak=True, groups=1, hid=True, phase=r.random(), squash=(1, .6))
for z in (.93, 1.02): block(H, -2.1, fb, z, -1.4, fb + .12, z + .09, 'WOOD', (.5, .4, .4), nmax=2, bev=.02)
block(H, -2.5, fb + 1.0, .8, -1.0, fb + 1.12, 1.15, 'WOOD', W1); block(H, -2.42, fb, .82, -2.18, fb + 1.0, 1.05, 'STONE'); block(H, -1.32, fb, .82, -1.08, fb + 1.0, 1.05, 'STONE')
for i, c in enumerate(('b3202e', '2f7a4a', 'e0d0b0')): x = -2.2 + i * .42; block(H, x, fb + .62, 1.12, x + .16, fb + 1.0, 1.2, 'PLAIN', hexc(c)); block(H, x, fb + .56, 1.12, x + .26, fb + .68, 1.2, 'PLAIN', hexc(c))
H.lamps += [((-1.75, fb + .5, 1.4), 1., 1.5, None)]
# ---------------- the snow on the big roof: one skin over both slopes, thick, rounded, hanging over the edges
nz = Noise(11); sE = LS + oh + .1
def roofline(s, z):
    a = abs(s); k = math.copysign(1, s) if s else 1; o = .2; q = min(1, a / .45); nx, ny = k * sn * q, 1 - (1 - cs) * q; l = math.hypot(nx, ny); nx, ny = nx / l, ny / l
    x, y = k * a * cs, yR - a * sn - (.0 if a > .45 else .06 * (1 - q) ** 2); return V(x + k * sn * o * q, y + cs * o + .02 * (1 - q), z), V(nx, ny, 0)
Srow = [-sE, -sE + .05, -sE + .2, -sE + .5] + [-sE + .5 + (sE - .85) * i / 6 for i in range(1, 7)] + [0]; Srow = Srow + [-s for s in Srow[-2::-1]]; Zr = Z + .12; Zrow = [-Zr, -Zr + .04, -Zr + .18, -Zr + .5]; Zrow += [-Zr + .5 + (2 * Zr - 1) * i / 10 for i in range(1, 11)] + [Zr - .18, Zr - .04, Zr]
def melt(x, y, z): return max(0, 1 - math.hypot((x + 1.75) / 1.0, (z - 1.05) / .75)) + max(0, 1 - math.hypot((x - 2.2) / .95, (z + 1.3) / 1.05))   # the chimney and the dormer
top, bot = [], []; S0, Z0 = Srow, Zrow
for s_ in S0:
    a, b = [], []
    for z_ in Z0:
        s, z = s_, z_
        if abs(s_) < sE - .3 and s_ and abs(z_) < Zr - .3: s, z = s_ + r.uniform(-.24, .24), z_ + r.uniform(-.24, .24)
        es, ez = min(1, (sE - abs(s)) / .5), min(1, (Zr - abs(z)) / .42); k = math.copysign(1, s); w = (1 - es) * (.17 * nz(z * 1.5, k * 7) + .06); wz = (1 - ez) * .05 * nz(s * 1.6, 3)
        cr = ((1 - es) * (1 - ez)) ** .8; p, n = roofline(s + k * (w - .3 * cr), z + math.copysign(wz - .3 * cr, z)); e = math.sqrt(1 - (1 - es) ** 2) * math.sqrt(1 - (1 - ez) ** 2); h = (.34 + .09 * nz(s * .8, z * .7) + .07 * nz(s * 1.7, z * 1.5) + .1 * (1 - es) ) * e
        d = .2 * (1 - es) ** 2 + .07 * (1 - ez) ** 2; h *= max(.12, 1 - .95 * melt(*p)); a.append(V(p[0] + n[0] * h, p[1] + n[1] * h - d, p[2])); b.append(V(p[0], p[1] - d, p[2]))
    top.append(a); bot.append(b)
ni, nj = len(Srow) - 1, len(Zrow) - 1; H.sheet(top, bot, area=1.5, sub=5, under=lambda i, j: i < 2 or i >= ni - 2 or j < 2 or j >= nj - 2)
# ---------------- the dormer on the right slope
dz, dw, dx = 1.3, .72, 2.62; DF = frame((dx, 0, -dz), (0, 0, -1), (0, 1, 0), (1, 0, 0)); dy0, dy1, dyr = 5.0, 6.05, 6.75; sl = (dyr - dy1) / dw; dth = math.atan(sl)
dg = [(V(s * math.sin(dth), math.cos(dth), 0), dyr * math.cos(dth)) for s in (1, -1)]
H.piece(box(-dw, dy0 - .25, -.17, dw, dy1, -.05), 'post', {'*': (T['WOOD'], RAWC, plane(1.5))}, fr=DF, sv=.02, seg=.75, hide=HA); cladding(H, DF, -dw, dw, dy0 - .3, dyr, [(-.36, .36, 5.1, 6.0)], dg); window(H, DF, -.36, .36, 5.1, 6.0, muntins=(1, 1), fat=.13, lamp=.6)
for s in (-1, 1):   # cheeks and little roofs
    zz = -dz - s * dw; xb = lambda y: (yR - y) / tn; q = [V(dx, dy0 - .4, 0), V(dx, dy1, 0), V(xb(dy1) - .1, dy1, 0)]; P = prism([V(p[0], p[1], zz + (.05 if s < 0 else -.05)) for p in q], V(0, 0, -.1 if s < 0 else .1)); H.piece(P, 'wall', {'*': (T['RED'], mul(W1, .9), lambda p, n: (p[0] / 1.9, -p[1] / 1.08))}, sv=.02, hide=('a',), fr=ID)
    cc, ss = math.cos(dth), math.sin(dth); G = frame((dx, dy1, zz), (1, 0, 0), (0, ss, s * cc), (0, cc, -s * ss)); L = dw / cc
    x1 = .32; P = [V(x1, -.28, 0), V(x1, L, 0), V(xb(dyr) - dx - .15, L, 0), V(xb(dy1) - dx - .15, -.0, 0), V(xb(dy1) - dx + .2, -.28, 0)]
    H.piece(prism(P, V(0, 0, .09)), 'roof', {'*': (T['WOOD'], (.8, .7, .65), plane(1.5))}, fr=G, sv=.02, nmax=5, seg=1.0, axis=0); board(H, x1 - .02, -.34, -.08, x1 + .06, L + .04, .13, fr=G, axis=1, seg=None, allb=True, hide=())
def drm(i, n, L): return [-L, -L + .04, -L + .15] + [-L + .15 + (L - .15) * k / 2 for k in (1,)] + [0] + [(L - .15) * k / 2 for k in (1,)] + [L - .15, L - .04, L]
DS, DX = drm(0, 0, dw / math.cos(dth) + .34), [dx + .45, dx + .41, dx + .26, dx - .2, dx - .8, dx - 1.4, dx - 1.75]; top, bot = [], []
for i, s in enumerate(DS):
    a, b = [], []; L = DS[-1]
    for j, x in enumerate(DX):
        e = math.sqrt(max(0, 1 - (1 - min(1, (L - abs(s)) / .3)) ** 2)) * math.sqrt(max(0, 1 - (1 - min(1, (DX[0] - x) / .3)) ** 2)); q = abs(s); y = dyr - q * math.sin(dth) + .11 + (.05 if s == 0 else 0); w = .05 * nz(x * 3, s * 2) * (1 - e); xx = x + w
        p = V(xx, y - .05 * (1 - e), -dz + s * math.cos(dth)); h = (.2 + .05 * nz(x * 2, s)) * e; a.append(V(p[0], p[1] + h * .95, p[2] + (1 if s > 0 else -1 if s < 0 else 0) * h * .3)); b.append(p)
    top.append(a); bot.append(b)
H.sheet(top, bot, area=.9, sub=3, under=lambda i, j: i < 2 or i >= len(DS) - 3 or j < 2)
# ---------------- the bay window on the right side
bx, bz0, bz1, by0, by1 = .72, -.15, 1.75, 1.2, 3.0; ang = .5; Zc = (bz0 + bz1) / 2
BF = frame((W + bx, 0, Zc), (0, 0, -1), (0, 1, 0), (1, 0, 0)); window(H, BF, -.52, .52, by0 + .12, by1 - .12, tile='WINLAMP', muntins=(2, 1), fat=.12, sill=False, lamp=1.1)
for s in (-1, 1):
    A, B = V(W + bx, 0, Zc - s * .66), V(W, 0, Zc - s * 1.15); u = (A - B).normalized() if s < 0 else (B - A).normalized(); n = u.cross(V(0, 1, 0)); L = (A - B).length; m = (A + B) * .5; window(H, frame(m, u, (0, 1, 0), n), -L / 2 + .14, L / 2 - .14, by0 + .12, by1 - .12, tile='WINLAMP', muntins=(0, 1), fat=.1, sill=False, lamp=.7)
def bayprism(y0, y1, o): return prism([V(W - .1, y0, Zc - 1.15 - o), V(W + bx + o, y0, Zc - .66 - o), V(W + bx + o, y0, Zc + .66 + o), V(W - .1, y0, Zc + 1.15 + o)][::-1], V(0, y1 - y0, 0))
H.piece(bayprism(by0 - .55, by0 - .1, .02), 'wall', {'*': (T['RED'], W1, lambda p, n: ((p[2] + p[0]) / 1.9, -p[1] / 1.08))}, seg=.8, axis=2, sv=.03); H.piece(bayprism(by0 - .1, by0 + .1, .1), 'floor', {'*': (T['CREAM'], CR, lambda p, n: ((p[2] + p[0]) / 1.5, .02 - p[1] * 1.2))}, seg=.9, axis=2, sv=.02); H.piece(bayprism(by1 - .1, by1 + .12, .1), 'roof', {'*': (T['CREAM'], CR, lambda p, n: ((p[2] + p[0]) / 1.5, .02 - p[1] * 1.1))}, seg=.9, axis=2, sv=.02)
H.piece(bayprism(.0, by0 - .55, -.12), 'found', {'*': (T['STONE'], W1, plane(1.3))}, (T['STONE'], (.8, .8, .85), plane(.8)), seg=.8, axis=2, sv=.04, anchor=True, stretch=1)
top, bot = [], []; Q = [1, .985, .9, .55, .0]
for i in range(11):
    a = -math.pi / 2 + math.pi * i / 10; a_, b_ = [], []
    for q in Q: x = W - .05 + (bx + .32) * max(0, math.cos(a)) ** .7 * q; z = Zc + 1.42 * math.sin(a) * (.25 + .75 * q) * (1 if q > .1 else .8); y = by1 + .1 + .62 * (1 - q); e = math.sqrt(1 - q ** 4); p = V(x, y, z); a_.append(V(p[0] + .05 * e, p[1] + (.24 + .05 * nz(z * 2, q * 3)) * e - .05 * (1 - e), p[2])); b_.append(V(p[0], p[1] - .05 * (1 - e) - .02, p[2]))
    top.append(a_); bot.append(b_)
H.sheet(top, bot, area=.7, sub=3, under=lambda i, j: j < 2); H.piece(prism([V(W - .1, by1 + .1, Zc - 1.2), V(W + .75, by1 + .1, Zc), V(W - .1, by1 + .1, Zc + 1.2)], V(0, .35, 0)), 'roof', {'*': (T['WOOD'], W1, plane(1.4))}, sv=.04, hide=HA + ('a', 'b', 's'))
# ---------------- the porch
px0, px1, pz = -.05, 3.35, 5.15; pc = 1.6; ph = 3.12
floorboards(H, px0, px1, D + .1, pz, fb - .04, row=.33, top_hidden=False, c=(.95, .9, .88), anchor=False, seg=1.7)
for x0, x1 in ((px0, .8), (.8, 2.4), (2.4, px1)): board(H, x0, .02, pz - .1, x1 - .01, fb - .1, pz - .02, tile='WOOD', c=(.8, .74, .72), kind='found', weak=False, anchor=True, seg=1.2, axis=0, sv=.012)
for x in (px0 + .04, px1 - .04): board(H, x - .04, .02, D + .1, x + .04, fb - .1, pz - .1, tile='WOOD', c=(.8, .74, .72), kind='found', weak=False, anchor=True, seg=1.2, axis=2, sv=.012, hide=())
posts = [(px0 + .18, pz - .2), (px1 - .18, pz - .2)]
for x, z in posts: turnpost(H, x, z, fb - .04, ph, r=.12)
for x in (px0 + .16, px1 - .16): board(H, x - .11, fb, D + .03, x + .11, ph, D + .14, kind='post', weak=False, seg=1.3)
board(H, px0 - .06, ph, pz - .32, px1 + .06, ph + .2, pz - .08, kind='post', weak=False, seg=1.3, allb=True, hide=('+y',), sv=.01, axis=0)
for x in (px0 + .16, px1 - .16): board(H, x - .1, ph, D + .05, x + .1, ph + .2, pz - .32, kind='post', weak=False, seg=1.3, allb=True, hide=('+y',), sv=.01, axis=2)
for (x, s) in ((px0 + .3, 1), (px1 - .3, -1)):   # curved brackets in the corners
    for i in range(4):
        a, b = math.pi / 2 * i / 4, math.pi / 2 * (i + 1) / 4; R0, R1 = .62, .8; o = V(x + s * .74, ph - .74, pz - .24); f = lambda q, R: V(o[0] - s * math.cos(q) * R, o[1] + math.sin(q) * R, o[2]); q = [f(a, R0), f(a, R1), f(b, R1), f(b, R0)]
        H.piece(prism(q if s > 0 else q[::-1], V(0, 0, .09)), 'trim', {'*': (T['CREAM'], CR, plane(1.5))}, weak=True, nmax=2, sv=.004)
p0, p1 = V(0, ph + .2, pz + .22), V(0, ph + .78, D - .02); pd = (p1 - p0); pL = pd.length; pu = pd / pL; PF = frame((0, p0[1], p0[2]), (1, 0, 0), pu, V(1, 0, 0).cross(pu)); px, pX = px0 - .3, px1 + .3
for i in range(4):
    for j in range(2): a, b = px + (pX - px) * i / 4, px + (pX - px) * (i + 1) / 4; H.piece(box(a, pL * j / 2, 0, b, pL * (j + 1) / 2, .07), 'roof', {'*': (T['WOOD'], (.85, .78, .74), strip(r, 0, 1, pL * j / 2, pL * (j + 1) / 2, 1.6))}, fr=PF, sv=.012, nmax=5, hide=('-x', '+x', '-y', '+y', '+z'), col=True)
board(H, px, -.06, -.1, pX, .05, .09, fr=PF, seg=1.2, hide=(), allb=True)
for s, x in ((-1, px), (1, pX)): board(H, x - .05, -.06, -.12, x + .05, pL, .09, fr=PF, seg=None, axis=1, hide=(), allb=True); P = prism([V(x - .03, ph + .18, D), V(x - .03, ph + .18, pz + .1), V(x - .03, ph + .74, D)], V(.06, 0, 0)); H.piece(P, 'wall', {'*': (T['RED'], W1, plane(1.6))}, sv=.02)
xs = [px - .1, px - .06, px + .1] + [px + .1 + (pX - px - .2) * i / 7 for i in range(1, 7)] + [pX - .1, pX + .06, pX + .1]; ys = [-.2, -.15, 0, .3, .75, 1.2, pL + .04]; top, bot = [], []
for x in xs:
    a, b = [], []
    for y in ys: ex, ey = min(1, min(x - xs[0], xs[-1] - x) / .35), min(1, (y - ys[0]) / .42); e = math.sqrt(1 - (1 - ex) ** 2) * math.sqrt(1 - (1 - ey) ** 2); w = (1 - ey) * .09 * nz(x * 1.7, 31); cr = ((1 - ex) * (1 - ey)) ** .8; q = V(x + (.26 * cr if x < pc else -.26 * cr), y - w + .2 * cr, .08); d = .09 * (1 - ey) ** 2 + .05 * (1 - ex) ** 2; arch = .12 * (1 - ((x - pc) / 2.1) ** 2) * (1 - y / pL); h = (.27 + arch + .06 * nz(x * 1.3, y * 1.5)) * e; g = PF(q); t_ = PF(V(q[0], q[1], .08 + h)); a.append(V(t_[0], t_[1] - d, t_[2])); b.append(V(g[0], g[1] - d, g[2]))
    top.append(a); bot.append(b)
H.sheet(top, bot, area=1., sub=4, under=lambda i, j: j < 2 or i < 2 or i >= len(xs) - 3)
# the door, its frame, a lantern, a wreath, steps, rails
d0, d1, e0, e1 = door
H.piece(box(d0, e0, -.09, d1, e1, -.03), 'door', {'+z': (T['DOOR'], (1.1, 1, 1), fit(0, 1, d0, d1, e0, e1, 1)), '-z': (T['DOOR'], W1, fit(0, 1, d0, d1, e0, e1, 1)), '*': (T['RED'], W1, plane(1.5))}, fr=FRONT, weak=True, axis=1, sv=.02, nmin=5, nmax=7, hide=('-z', '-x', '+x', '-y', '+y'), stretch=.3)
board(H, d0 - .2, e0 - .02, 0, d0 + .02, e1 + .02, .1, fr=FRONT, rot=.01, taper=-.1); board(H, d1 - .02, e0 - .02, 0, d1 + .2, e1 + .02, .1, fr=FRONT, rot=-.008, taper=.1); board(H, d0 - .28, e1, 0, d1 + .28, e1 + .24, .14, fr=FRONT, rot=.012)
wreath(H, FRONT, (d0 + d1) / 2, 2.12, .06); lx = 2.62; F = at(lx, 2.18, D + .24); pi = H._part('trim', True, False)
board(H, lx - .05, 2.05, D + .02, lx + .05, 2.75, D + .1, tile='PLAIN', c=IRON); board(H, lx - .025, 2.62, D + .08, lx + .025, 2.68, D + .28, tile='PLAIN', c=IRON, hide=(), axis=2)
H.lathe([(.05, -.06), (.12, 0)], 6, F, 'trim', (T['PLAIN'], IRON, None), weak=True, groups=1, part=pi); H.lathe([(.1, 0), (.14, .3)], 6, F, 'trim', (T['GLOW'], hexc('ffc35a'), None), weak=True, groups=1, part=pi, phase=0, smooth=False); H.lathe([(.2, .3), (.06, .43), (.02, .46)], 6, F, 'trim', (T['PLAIN'], IRON, None), weak=True, groups=1, part=pi)
for k in range(6): q = k * math.pi / 3; H.piece(bump(box(-.012, 0, -.012, .012, .3, .012), lambda v: V(v[0] + math.cos(q) * (.105 + .13 * v[1]), v[1], v[2] + math.sin(q) * (.105 + .13 * v[1]))), 'trim', (T['PLAIN'], IRON, plane(1)), fr=F, weak=True, part=pi, nmax=1, hide=('-y', '+y'))
H.lamps += [((lx - .1, 2.35, D + .55), 1.5, 1.35, None)]
n = 4; run = .34; sx0, sx1 = pc - .78, pc + .78
for i in range(n):
    y = (fb - .04) * (n - i) / (n + 1) ; z = pz + run * i; rr = r.uniform(-.012, .012); board(H, sx0, y - .07, z - .03, sx1, y, z + run + .03, tile='WOOD', c=(.95, .88, .85), kind='floor', weak=False, axis=0, seg=.9, rot=rr, hide=('-y',), allb=True, sv=.008, anchor=True); board(H, sx0 + .06, y - .2, z + run - .1, sx1 - .06, y - .06, z + run - .04, tile='WOOD', c=(.7, .62, .6), weak=True, axis=0, seg=None, anchor=True)
    H.cap(sx0 + .02, sx0 + r.uniform(.45, .8), z + .02, z + run - .04, y, .08, seed=i, over=.02, r=.09, step=.5, sub=2); H.cap(sx1 - r.uniform(.3, .55), sx1 - .02, z + .02, z + run - .04, y, .08, seed=i + 9, over=.02, r=.09, step=.5, sub=2)
ze = pz + run * n - .1
for x in (sx0 - .06, sx1 + .06):
    board(H, x - .1, 0, ze - .1, x + .1, .98, ze + .1, kind='post', weak=False, seg=None, axis=1, allb=True, hide=('-y',), anchor=True); H.cap(x - .1, x + .1, ze - .1, ze + .1, .97, .16, seed=int(x * 9), over=.035, r=.1, step=.5); rail(H, (x, pz - .1), (x, ze - .1), fb - .0, h=.66, drop=.42, step=.3)
    board(H, x - .09, fb - .04, pz - .28, x + .09, fb + .84, pz - .1, kind='post', weak=False, seg=None, axis=1, allb=True, hide=('-y',)); H.cap(x - .09, x + .09, pz - .28, pz - .1, fb + .84, .13, seed=int(x * 7), over=.03, r=.1, step=.5)
rail(H, (px0 + .3, pz - .2), (sx0 - .15, pz - .2), fb); rail(H, (sx1 + .15, pz - .2), (px1 - .3, pz - .2), fb); rail(H, (px0 + .16, D + .16), (px0 + .16, pz - .33), fb, step=.27); rail(H, (px1 - .16, D + .16), (px1 - .16, pz - .33), fb, step=.27)
# ---------------- back door, its hood and steps; the wood pile on the left; a tin downpipe
d0, d1, e0, e1 = bdoor; H.piece(box(d0, e0, -.09, d1, e1, -.03), 'door', {'+z': (T['GREEN'], W1, lambda p, n: (p[1] / 1.7, (p[0] - d0) / (d1 - d0))), '*': (T['GREEN'], W1, plane(1.5))}, fr=BACK, weak=True, axis=1, sv=.02, nmin=5, nmax=7, hide=('-z', '-x', '+x', '-y', '+y'), stretch=.3)
board(H, d0 - .18, e0 - .02, 0, d0 + .02, e1 + .02, .09, fr=BACK); board(H, d1 - .02, e0 - .02, 0, d1 + .18, e1 + .02, .09, fr=BACK); board(H, d0 - .24, e1, 0, d1 + .24, e1 + .2, .12, fr=BACK)
HF = turn((0, 3.1, 0), pitch=.35, then=BACK); board(H, d0 - .45, 3.06, -.05, d1 + .45, 3.13, .95, fr=HF, tile='WOOD', c=(.85, .78, .74), kind='roof', axis=0, seg=1., sv=.015, allb=True, hide=(), weak=False); H.cap(d0 - .42, d1 + .42, .0, .92, 3.13, .2, fr=HF, seed=8, over=.08, r=.2, step=.5, area=.7, sub=3)
for x in (d0 - .3, d1 + .3): board(H, x - .05, 2.35, -.02, x + .05, 3.05, .1, fr=BACK, kind='post', weak=False, hide=()); board(H, x - .045, 2.6, .1, x + .045, 2.7, .75, fr=turn((x, 2.6, .1), pitch=-.45, then=BACK), kind='post', weak=False, axis=2, hide=(), seg=None)
for i in range(3): y = (fb - .05) * (3 - i) / 3; board(H, d0 - .25, 0 if i == 2 else y - .22, .1 + i * .34, d1 + .25, y, .48 + i * .34, fr=BACK, tile='STONE', c=W1, kind='found', weak=False, anchor=True, seg=None, axis=0, allb=True, hide=('-y',), sv=.05)
for j in range(4):
    for i in range(7 - j): zc, y = -2.55 + i * .3 + j * .15, .17 + j * .26; H.lathe([(.145, 0), (.14, r.uniform(.68, .82))], 6, turn((0, 0, 0), roll=math.pi / 2, then=lambda v, y=y, zc=zc: V(v[0] - W - .12, v[1] + y, v[2] + zc)), 'trim', (T['WOOD'], mul(RAWC, r.uniform(.7, 1)), lambda p, n: (p[1] / 1.4, math.atan2(p[2], p[0]) / 9)), weak=True, groups=1, smooth=False, anchor=j == 0)
H.cap(-W - .92, -W - .12, -2.35, -.95, 1.12, .24, seed=3, over=.08, r=.22, step=.45, area=.7, sub=3)
tin = (T['PLAIN'], hexc('7d86a8'), None)
for a, b in ((.35, 1.5), (1.5, 2.7), (2.7, 3.75)): H.lathe([(.075, a), (.075, b - .06), (.095, b - .05), (.095, b)], 7, lambda v: V(v[0] - W - .14, v[1], v[2] + D - .3), 'pipe', tin, weak=True, groups=2)
# ---------------- the snow round the foot of the house, bushes
def foot(q):   # a rounded box round everything: q = angle, gives the inner edge
    c, s = math.cos(q), math.sin(q); hx, hz = W + .02, D + .02; k = min(hx / max(1e-6, abs(c)), hz / max(1e-6, abs(s))); return c * k, s * k
top, bot = [], []; nq = 44
for i in range(nq + 1):
    q = 2 * math.pi * (i % nq) / nq; a, b = [], []; x, z = foot(q); l = math.hypot(x, z)
    porch = max(0, 1 - abs(x - 1.65) / 2.1) if z > 3 else 0; far = (1.5 + .35 * nz(math.cos(q) * 3, math.sin(q) * 3)) + 2.0 * min(1, porch * 2.5); gap = min(1, max(0, abs(x - pc) - .7) / .8) if z > 3 else 1; gb = min(1, max(0, abs(-x - 1.2) - .55) / .5) if z < -3 else 1
    for t in (0, .3, .62, .88, 1): X, Z_ = x + x / l * far * t, z + z / l * far * t; h = (.42 + .13 * nz(X * 1.2, Z_ * 1.2)) * (1 - t * t) ** 1.3 * (.12 + .88 * gap * gb) * (.55 if porch > .1 and t < .5 else 1) + (0 if t < 1 else -.02); a.append(V(X, h + .0, Z_)); b.append(V(X, -.05, Z_))
    top.append(a); bot.append(b)
H.sheet(top, bot, area=2.4, sub=4, anchor=True)
def bush(x, z, s): F = at(x, 0, z, r.random() * 6); H.lathe([(s * .75, 0), (s, s * .35), (s * .8, s * .8), (s * .3, s * 1.05), (0, s * 1.08)], 8, F, 'trim', (T['FIR'], (.95, 1, .95), lambda p, n: (math.atan2(p[2], p[0]) / 2.6, p[1] / .9)), weak=True, anchor=True, groups=3, smooth=False, squash=(1.15, .85), core=(T['FIR'], (.7, .7, .7), plane(.9))); H.lathe([(s * .86, s * .72), (s * .9, s * .84), (s * .6, s * 1.14), (0, s * 1.26)], 8, F, 'snow', (T['SNOW'], W1, None), weak=True, groups=2, squash=(1.12, .84))
for x, z, s in ((-2.85, 4.15, .55), (-1.95, 4.3, .62), (-1.0, 4.15, .5), (3.95, 3.9, .5), (4.3, -1.2, .6), (-3.9, 1.0, .5)): bush(x, z, s)
# ---------------- lights: the front gable, the porch, the left and right eaves
zf = Z + .14; e = lambda s, a, o=-.02: (s * (W + (oh - a) * cs), yT - (oh - a) * sn + o, zf)
bulbs(H, [e(-1, 0), e(-1, 1.95), e(-1, 3.85), (0, yR - .08, zf), e(1, 3.85), e(1, 1.95), e(1, 0)], every=.5, sag=.05); bulbs(H, [(px, ph + .13, pz + .3), (pc, ph + .13, pz + .32), (pX, ph + .13, pz + .3)], every=.42, sag=.07)
for s in (-1, 1): x = s * (W + oh * cs + .1); bulbs(H, [(x, yT - oh * sn, Z), (x, yT - oh * sn, 0), (x, yT - oh * sn, -Z)], every=.62, sag=.08)
for s in (-1, 1): x = s * (W + (oh + .08) * cs); icicles(H, [(x, yT - oh * sn - .02, -Z), (x, yT - oh * sn - .02, Z)], every=.42)
icicles(H, [(px, ph + .1, pz + .24), (pX, ph + .1, pz + .24)], every=.5, hi=.3)
# ---------------- the rooms
xmastree(H, -2.35, fb, 2.55); present(H, -1.7, fb, 2.9, .4, .4); present(H, -2.75, fb, 1.9, .34, .2, hexc('2f7a4a'), hexc('e0d0b0')); present(H, -1.55, fb, 2.45, .26, .9, hexc('d8a040'), hexc('b3202e'))
rug(H, -.5, fb, 2.0, 2.1, 1.4, .1); armchair(H, -.1, fb, 1.4, -2.6, hexc('2f6a4a')); armchair(H, -.55, fb, 2.95, 2.4, hexc('a03a34')); table(H, .62, fb, 2.6, .5, .5, .6); lamp(H, .62, fb + .6, 2.6)
table(H, -.6, fb, -1.7, 1.5, .85); chair(H, -1.0, fb, -1.0, math.pi); chair(H, -.2, fb, -1.0, math.pi, 'GREEN'); chair(H, -.6, fb, -2.45, 0, 'GREEN'); block(H, -2.9, fb, -3.2, -2.1, fb + .95, -2.5, 'PLAIN', IRON, nmax=4); block(H, -2.75, fb + .2, -2.52, -2.25, fb + .55, -2.48, 'GLOW', hexc('ff7a20'), nmax=1)
H.lathe([(.09, fb + .95), (.09, y2)], 6, lambda v: V(v[0] - 2.6, v[1], v[2] - 3.0), 'pipe', (T['PLAIN'], IRON, None), weak=True, groups=3, hid=True); block(H, -1.95, fb, -3.25, -.4, fb + .9, -2.75, 'GREEN', W1, nmax=5, m=1.6); block(H, -.95, fb + .76, -1.85, -.65, fb + .95, -1.55, 'PLAIN', hexc('e0c080'), nmax=2)
H.lamps += [((-.6, 2.7, -1.6), 1.0, 1.8, None)]
F = at(-1.6, y2, -2.0); p = H._part('trim', True, False); block(H, -.7, .1, -1.05, .7, .5, 1.05, 'WOOD', W1, F, part=p, m=1.6); block(H, -.75, 0, -1.15, .75, 1.15, -1.03, 'WOOD', W1, F, part=p, m=1.6); block(H, -.66, .5, -1.0, .66, .68, 1.02, 'RUG', W1, F, part=p, m=1.1, core=(T['PLAIN'], hexc('f0e8d8'), plane(1))); block(H, -.5, .66, -.98, .5, .84, -.6, 'PLAIN', hexc('f0e8d8'), F, part=p, nmax=2)
block(H, 1.0, y2, -3.2, 1.95, y2 + 1.9, -2.7, 'GREEN', W1, nmax=6, m=1.6, sv=.1); table(H, -.6, y2, -2.8, .45, .45, .55); lamp(H, -.6, y2 + .55, -2.8); block(H, -.55, y2, 2.4, .35, y2 + .5, 2.95, 'RED', W1, nmax=4, m=1.6); rug(H, .2, y2, .6, 1.7, 1.2, .3); H.lamps += [((.2, 5.4, 1.4), .9, 1.9, None)]
present(H, .9, y2, 1.2, .4, .3, hexc('d8a040'), hexc('b3202e')); H.lathe([(0, 0), (.17, .1), (.2, .2), (.12, .36), (0, .4)], 8, at(1.3, y2, .7), 'trim', (T['PLAIN'], hexc('d04030'), None), weak=True, groups=2, hid=True)
# ---------------- crooked: leans out as it goes up, sags in the roof, the whole thing tired to one side
def warp(p):
    x, y, z = p; k = min(1, max(0, y / 4.2)); up = max(0, y - 3.6); f = .93 + .1 * k; zf = .965 + .05 * k; x2, z2 = x * f, z * zf if abs(z) < 4.2 else z + math.copysign(4.2 * (zf - 1), z)
    t = min(1, max(0, abs(x) - .8) / 3.1); s = min(1, max(0, (y - 3.3) / 1.2)); sag = .2 * math.sin(math.pi * t) * s; rid = .16 * (1 - (z / 4) ** 2) * min(1, max(0, (y - 5) / 2)) if abs(z) < 4 else 0
    x2 += .035 * max(0, y - 1) + .012 * up * up * (.6 + .2 * z / 4); x2 += .04 * math.sin(y * 1.1 + 1); z2 += .02 * math.sin(y * .9 + x * .5)
    return V(x2, y - sag - rid + .018 * math.sin(x * 1.7 + z * .9) * k - .02 * x * k, z2)
H.warp = warp
if __name__ == '__main__': build(H, os.path.join(ROOT, 'pieces', 'houses', 'red'))
