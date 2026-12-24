# THE SUBURB BUNGALOW: the street's own low house (pieces/layout/roads/homes.js, bungalow), made to break. Light on purpose: big plain things, few of them. RED = the walls and CREAM = the trim: the game swaps those two tiles per lot (src/12nb, wall).
# GT=.../gltf-transform python3 pieces/houses/_gen/bungalow.py
from parts import *
H = House('house_bungalow', 9); r = H.rng
W, D, fb, yT, rise = 5.25, 3.7, .35, 3.45, 2.8; yR = yT + rise; th = math.atan2(rise, D); cs, sn = math.cos(th), math.sin(th); LS = D / cs; oh, og = .75, .5
GX, GW, G0, G1, gT, gr = 7.35, 2.45, -2.3, 4.5, 3.05, 1.7; gR = gT + gr; gth = math.atan2(gr, GW); gc, gs = math.cos(gth), math.sin(gth); GL = GW / gc; GR = GX + GW; GLx = GX - GW   # the garage: middle, half width, back, front, eave, rise
FRONT, BACK = frame((0, 0, D), (1, 0, 0), (0, 1, 0), (0, 0, 1)), frame((0, 0, -D), (-1, 0, 0), (0, 1, 0), (0, 0, -1)); RIGHT, LEFT = frame((W, 0, 0), (0, 0, -1), (0, 1, 0), (1, 0, 0)), frame((-W, 0, 0), (0, 0, 1), (0, 1, 0), (-1, 0, 0))
GF, GB = frame((GX, 0, G1), (1, 0, 0), (0, 1, 0), (0, 0, 1)), frame((GX, 0, G0), (-1, 0, 0), (0, 1, 0), (0, 0, -1)); GS = frame((GR, 0, 0), (0, 0, -1), (0, 1, 0), (1, 0, 0))
gab = [(V(s * sn, cs, 0), yR * cs) for s in (1, -1)]; ggab = [(V(s * gs, gc, 0), gR * gc) for s in (1, -1)]; HA = ('-x', '+x', '-y', '+y', '-z', '+z', 'edge'); K = dict(row=.43, seg=(2.2, 3.6), patch=0)
door, pic, bed = (.75, 1.77, fb, 2.6), (-4.05, -.95, 1.15, 2.75), (3.05, 3.9, 1.45, 2.55); bw = [(-3.6, -2.2, 1.4, 2.6), (.6, 2.0, 1.4, 2.6)]; paper = ('PAPER', W1)
# ---- walls
def wall(F, a, b, y0, y1, hs=(), pl=(), skip=(), inner=True):
    if inner: studwall(H, F, a + .06, b - .06, y0, y1, hs, pl, step=1.5, plates=(y0 + .06, yT - .06 if y1 > 3.2 else gT - .06), paper=paper)
    else:
        n = round((b - a) / 1.5)
        for i in range(n + 1):
            x = a + .1 + (b - a - .2) * i / n
            if any(h[0] < x < h[1] for h in hs): continue
            P = cutby(box(x - .06, y0, -.15, x + .06, y1, -.045), pl)
            if P: H.piece(P, 'post', {'*': (T['WOOD'], RAWC, strip(r, 1, 0, x - .06, x + .06, 1.6))}, fr=F, seg=1.7, axis=1, sv=.008, nmax=3, hide=HA, col=True)
        for y in (gT - .06,): H.piece(box(a, y - .06, -.16, b, y + .06, -.045), 'post', {'*': (T['WOOD'], RAWC, strip(r, 0, 1, y - .06, y + .06, 1.6))}, fr=F, seg=2, axis=0, sv=.008, nmax=3, hide=HA)
    cladding(H, F, a, b, y0 - .02, y1, list(hs) + list(skip), pl, **K)
wall(FRONT, -W, W, fb, yT, [door, pic, bed]); wall(BACK, -W, W, fb, yT, bw); wall(LEFT, -D, D, fb, yR, (), gab); wall(RIGHT, -D, D, fb, yR, (), gab, [(-D, -G0, fb - .1, gT + .1)])
gd = (-1.65, 1.65, .3, 2.65); wall(GF, -GW, GW, fb, gR, [gd], ggab, inner=False); wall(GB, -GW, GW, fb, gR, (), ggab, inner=False); wall(GS, -G1, -G0, fb, gT, (), inner=False); cladding(H, frame((GLx, 0, 0), (0, 0, 1), (0, 1, 0), (-1, 0, 0)), D + .05, G1, fb - .02, gT, **K)
for i in range(4): y = .3 + i * .585; board(H, -1.65, y, -.06, 1.65, y + .575, .03, fr=GF, kind='wall', weak=False, seg=1.7, axis=0, nmax=3, bev=.03, col=True, jit=.03)   # the garage door: four fat leaves
for i in range(4): x = -1.17 + i * .78; H.piece(box(x - .26, 2.2, .03, x + .26, 2.5, .04), 'glass', {'*': (T['GLOW'], hexc('ffb050'), plane(1))}, fr=GF, weak=True, nmax=3, hide=('-z', '-x', '+x', '-y', '+y'))
for a, b, c, d in ((-1.9, .25, -1.63, 2.85), (1.63, .25, 1.9, 2.85), (-2.0, 2.65, 2.0, 2.92)): board(H, a, b, 0, c, d, .09, fr=GF, seg=2)
window(H, FRONT, *pic, tile='WINTREE', muntins=(2, 0), fat=.2); window(H, FRONT, *bed, tile='WINLAMP', muntins=(0, 1), fat=.17); [window(H, BACK, *w, tile='WINLAMP', muntins=(1, 0), fat=.15) for w in bw]
for F, a in ((FRONT, W), (BACK, W)):
    for s in (-1, 1): board(H, min(s * a, s * (a - .22)), fb - .1, 0, max(s * a, s * (a - .22)), yT + .05, .085, fr=F, seg=1.8)
for s in (-1, 1): board(H, min(s * GW, s * (GW - .2)), fb - .1, 0, max(s * GW, s * (GW - .2)), gT + .05, .08, fr=GF, seg=1.8)
# ---- footing, floor
for x0, z0, x1, z1 in ((-W - .1, D - .3, W + .1, D + .12), (-W - .1, -D - .12, W + .1, -D + .3), (-W - .12, -D + .3, -W + .3, D - .3), (GLx, G1 - .3, GX - 1.7, G1 + .1), (GX + 1.7, G1 - .3, GR + .12, G1 + .1), (GR - .3, G0 + .3, GR + .12, G1 - .3), (W + .1, G0 - .12, GR + .12, G0 + .3)):
    a = 0 if x1 - x0 > z1 - z0 else 2; H.piece(bevel(box(x0, -.1, z0, x1, fb - .06, z1), .05, 'all'), 'found', {'*': (T['STONE'], W1, plane(1.5))}, (T['STONE'], (.8, .8, .85), plane(.8)), seg=2, axis=a, sv=.05, nmax=3, anchor=True, hide=('-y',), stretch=1, col=True)
floorboards(H, -W + .2, W - .1, -D + .2, D - .2, fb, row=.9, seg=2.6, anchor=True); floorboards(H, W + .1, GR - .2, G0 + .2, G1 - .2, fb - .15, row=1.7, seg=2.6, anchor=True, tile='STONE', c=(.8, .8, .9))
# ---- roofs: rafters, panels, edge boards, one skin of snow each. A roof runs along t; s goes over the ridge
nz = Noise(5)
def roof(RS, half, L, y0, yr, c, s_, t0, t1, pos, n, m, k, flip, melt=lambda x, z: 0, skip=lambda t: False):
    for F in RS:
        for i in range(n + 1): x = t0 + .12 + (t1 - t0 - .24) * i / n; H.piece(box(x - .05, -oh + .05, 0, x + .05, L - .02, .13), 'post', {'*': (T['WOOD'], RAWC, strip(r, 1, 0, x - .05, x + .05, 1.6))}, fr=F, seg=2, axis=1, sv=.012, nmax=3, hide=HA)
        h = (L + oh) / m; w = (t1 - t0) / k
        for j in range(m):
            for i in range(k): a, b, x0, x1 = -oh + h * j, -oh + h * (j + 1), t0 + w * i, t0 + w * (i + 1); H.piece(box(x0, a, .13, x1, b, .2), 'roof', {'+z': (T['SHING'], W1, lambda p, n: (p[0] / 1.5, -p[1] / 1.5)), '*': (T['WOOD'], (.75, .65, .6), strip(r, 0, 1, a, b, 1.6))}, fr=F, axis=1, sv=.02, nmin=3, nmax=5, stretch=.55, hide=('-x', '+x', '-y', '+y', '+z') + (('-z',) if j else ()), col=True)
        board(H, t0, -oh - .07, 0, t1, -oh + .02, .24, fr=F, seg=2, hide=())
        for x in (t0 - .02, t1 + .02):
            if not skip(x): board(H, x - .05, -oh - .1, -.1, x + .05, L + .03, .24, fr=F, seg=2, axis=1, hide=('+z',), allb=True)
    sE = L + oh + .1; S = [-sE, -sE + .06, -sE + .3] + [-sE + .3 + (sE - .3) * i / 3 for i in (1, 2)] + [0]; S += [-s for s in S[-2::-1]]; a, b = t0 - .12, t1 + .12; q = max(3, round((b - a) / 1.6)); Z = [a, a + .05, a + .3] + [a + .3 + (b - a - .6) * i / q for i in range(1, q)] + [b - .3, b - .05, b]; top, bot = [], []
    for s0 in S:
        A, B = [], []
        for z0 in Z:
            s, z = s0, z0; e1, e2 = min(1, (sE - abs(s)) / .5), min(1, min(z - a, b - z) / .42)
            if e1 == 1 and e2 == 1 and s: s += r.uniform(-.25, .25); z += r.uniform(-.3, .3)
            u = math.copysign(1, s) if s else 1; v = min(1, abs(s) / .45); nx, ny = u * s_ * v, 1 - (1 - c) * v; l = math.hypot(nx, ny); x = u * abs(s) * c + u * s_ * .2 * v; y = yr - abs(s) * s_ + c * .2 - .06 * (1 - v) ** 2
            w = (1 - e1) * (.16 * nz(z * 1.5, u * 7) + .05); x += u * w; h = (.36 + .1 * nz(s * .8, z * .6)) * math.sqrt(1 - (1 - e1) ** 2) * math.sqrt(1 - (1 - e2) ** 2); d = .2 * (1 - e1) ** 2 + .07 * (1 - e2) ** 2; h *= max(.12, 1 - melt(x, z)); A.append(V(*pos(x + nx / l * h, y + ny / l * h - d, z))); B.append(V(*pos(x, y - d, z)))
        top.append(A); bot.append(B)
    if flip: top, bot = [x[::-1] for x in top], [x[::-1] for x in bot]
    ni, nj = len(S) - 1, len(Z) - 1; H.sheet(top, bot, area=3.2, sub=4, under=lambda i, j: i < 2 or i >= ni - 2 or j < 2 or j >= nj - 2)
    H.piece(bump(box(-.07, yr - .2, t0 + .06, .07, yr + .02, t1 - .06), lambda v: V(*pos(v[0], v[1], v[2]))) if not flip else box(t0 + .06, yr - .2, -.07, t1 - .06, yr + .02, .07), 'post', {'*': (T['WOOD'], RAWC, strip(r, 0 if flip else 2, 1, yr - .2, yr, 1.6))}, seg=2, axis=0 if flip else 2, sv=.012, nmax=3, hide=HA)
roof((frame((0, yT, D), (1, 0, 0), (0, sn, -cs), (0, cs, sn)), frame((0, yT, -D), (-1, 0, 0), (0, sn, cs), (0, cs, -sn))), D, LS, yT, yR, cs, sn, -W - og, W + og, lambda x, y, z: (z, y, x), 6, 3, 5, True, melt=lambda x, z: max(0, 1 - math.hypot((x + .4) / .9, (z + 5.4) / 1.)))
roof((frame((GR, gT, (G0 + G1) / 2), (0, 0, -1), (-gc, gs, 0), (gs, gc, 0)), frame((GLx, gT, (G0 + G1) / 2), (0, 0, 1), (gc, gs, 0), (-gs, gc, 0))), GW, GL, gT, gR, gc, gs, -(G1 - G0) / 2 - .4, (G1 - G0) / 2 + .4, lambda x, y, z: (x + GX, y, z + (G0 + G1) / 2), 4, 2, 4, False)
# ---- chimney on the free side
bricks(H, -W - .98, -W - .02, -.95, 0., -.05, yR + 1.2, step=4, course=.3); bricks(H, -W - 1.06, -W + .06, -1.03, .08, yR + 1.2, yR + 1.5, step=2, course=.15, anchor0=False); H.cap(-W - 1.04, -W + .04, -1.01, .06, yR + 1.49, .22, seed=4, over=.05, r=.16, step=.5, area=.7); H.smoke = (-W - .5, yR + 1.7, -.5)
# ---- the porch and the door
pc = 1.26; px0, px1, pz = pc - 1.6, pc + 1.6, D + 2.15; floorboards(H, px0, px1, D + .13, pz, fb - .02, row=.5, top_hidden=False, seg=3.4, c=(.95, .9, .88)); board(H, px0, -.05, pz - .1, px1, fb - .09, pz - .01, tile='WOOD', kind='found', weak=False, anchor=True, seg=1.7, axis=0)
for x in (px0 + .05, px1 - .05): board(H, x - .05, -.05, D + .13, x + .05, fb - .09, pz - .1, tile='WOOD', kind='found', weak=False, anchor=True, seg=None, axis=2, hide=())
for x in (px0 + .14, px1 - .14): board(H, x - .1, fb - .02, pz - .32, x + .1, 2.95, pz - .12, kind='post', weak=False, seg=1.4, axis=1, allb=True, hide=('-y',), col=True); board(H, x - .1, 2.95, D + .02, x + .1, 3.1, pz - .1, kind='post', weak=False, seg=None, axis=2, hide=(), allb=True)
board(H, px0 - .05, 2.95, pz - .33, px1 + .05, 3.13, pz - .1, kind='post', weak=False, seg=1.7, axis=0, allb=True, hide=('+y',))
PF = frame((0, 3.06, pz + .22), (-1, 0, 0), (0, .15, -.989), (0, .989, .15)); A, B = -px1 - .12, -px0 + .12
for i in range(3): H.piece(box(A + (B - A) * i / 3, 0, 0, A + (B - A) * (i + 1) / 3, 2.36, .08), 'roof', {'*': (T['WOOD'], RAWC, strip(r, 1, 0, A + (B - A) * i / 3, A + (B - A) * (i + 1) / 3, 1.6))}, fr=PF, sv=.03, nmax=4, axis=1, seg=1.3, hide=('-x', '+x', '+z'), col=True)
top, bot = [], []; X = [px0 - .24, px0 - .18, px0 + .1, pc - .6, pc + .6, px1 - .1, px1 + .18, px1 + .24]; Z = [D + .02, D + .8, D + 1.6, pz - .1, pz + .24, pz + .32]
for x in X:
    a, b = [], []
    for z in Z: e = math.sqrt(1 - (1 - min(1, min(x - X[0], X[-1] - x) / .35)) ** 2) * math.sqrt(1 - (1 - min(1, (Z[-1] - z) / .42)) ** 2); y = 3.14 + .15 * (pz + .22 - z); b.append(V(x, y - .1 * (1 - e), z)); a.append(V(x, y - .1 * (1 - e) + (.32 + .06 * nz(x, z)) * e, z))
    top.append(a); bot.append(b)
H.sheet(top, bot, area=2.2, sub=4, under=lambda i, j: i < 2 or i >= len(X) - 3 or j >= len(Z) - 3)
d0, d1, e0, e1 = door; H.piece(box(d0, e0, -.09, d1, e1, -.03), 'door', {'+z': (T['DOOR'], (1.1, 1, 1), fit(0, 1, d0, d1, e0, e1, 1)), '-z': (T['DOOR'], W1, fit(0, 1, d0, d1, e0, e1, 1)), '*': (T['WOOD'], W1, plane(1.5))}, fr=FRONT, weak=True, axis=1, sv=.03, nmin=4, nmax=6, hide=('-z', '-x', '+x', '-y', '+y'), stretch=1, seg=None, core=(T['WOOD'], W1, plane(1.5)))
for a, b, c, d in ((d0 - .18, e0, d0 + .02, e1 + .02), (d1 - .02, e0, d1 + .18, e1 + .02), (d0 - .24, e1, d1 + .24, e1 + .2)): board(H, a, b, 0, c, d, .09, fr=FRONT, seg=None)
wreath(H, FRONT, pc, 1.95, .04, seg=8); H.lathe([(.06, -.08), (.13, .05), (.1, .2), (0, .24)], 6, at(d1 + .45, 2.1, D + .2), 'trim', (T['GLOW'], hexc('ffc35a'), None), weak=True, groups=1); H.lamps += [((d1 + .3, 2.1, D + .5), 1.3, 1.3, None)]
for i in range(2): board(H, pc - .85, 0 if i else -.0, pz + .34 * i, pc + .85, .24 - .12 * i, pz + .34 * i + .36, tile='WOOD', kind='floor', weak=False, axis=0, seg=None, hide=('-y',), allb=True, anchor=True)
# ---- fat coloured bulbs along every eave
zf = D + oh * cs + .1; yf = yT - oh * sn + .02; bulbs(H, [(-W - .4, yf, zf), (-1.7, yf, zf), (1.7, yf, zf), (W + .4 - 1, yf, zf)], every=.66, size=1.35, sag=.05, seg=4); gz = G1 + .5; e = lambda s, a: (GX + s * (GW + (oh - a) * gc), gT - (oh - a) * gs, gz); bulbs(H, [e(-1, 0), e(-1, GL + oh), e(1, 0)], every=.62, size=1.35, sag=.04, seg=4); bulbs(H, [(px0 - .1, 2.98, pz + .26), (px1 + .1, 2.98, pz + .26)], every=.5, size=1.2, sag=.05, seg=4)
# ---- inside: the tree, two chairs, a table, presents; a bed; the garage's bench and a stack of boxes
xmastree(H, -3.6, fb, 2.3, bulbsn=8); present(H, -2.7, fb, 2.6, .45, .4); present(H, -4.3, fb, 1.3, .4, .2, hexc('2f7a4a'), hexc('e0d0b0')); rug(H, -1.6, fb, .6, 2.4, 1.6); armchair(H, -2.6, fb, -.4, .6, hexc('2f6a4a')); armchair(H, -.7, fb, -.6, -.5, hexc('a03a34')); table(H, -1.7, fb, -2.4, 1.6, .8); chair(H, -1.7, fb, -1.7, math.pi); lamp(H, -1.7, fb + .76, -2.4)
block(H, 3.0, fb, -3.0, 4.6, fb + .5, -.7, 'WOOD', W1, nmax=4); block(H, 3.05, fb + .5, -2.9, 4.55, fb + .72, -.8, 'RUG', W1, nmax=4)
block(H, 8.9, fb - .15, -1.8, 9.6, fb + .8, 1.4, 'WOOD', W1, nmax=5, m=1.6); [present(H, 6 + i * .75, fb - .15, -1.4 + (i % 2) * .5, .6, i * .5, hexc(c), hexc('e0d0b0')) for i, c in enumerate(('b3202e', '2f7a4a', 'd8a040'))]; H.lamps += [((-1.5, 2.6, 0), 1., 2, None), ((3.7, 2.4, -1), .8, 1.6, None), ((7.3, 2.4, 1), .8, 1.8, None)]
def warp(p): x, y, z = p; k = max(0, y - 1); return V(x + .012 * k + .02 * math.sin(y * 1.1 + 1) * min(1, y), y - .09 * max(0, 1 - (x / 5.5) ** 2) * min(1, max(0, y - 3.4) / 2) + .012 * math.sin(x * 1.3 + z) * min(1, max(0, y)), z)
H.warp = warp
if __name__ == '__main__': build(H, os.path.join(ROOT, 'pieces', 'houses', 'bungalow'))
