# THE DARK HOUSE: Naughty has moved in.  GT=.../gltf-transform python3 pieces/houses/_gen/dark.py
# The sheet is _rt/sheet_dark.webp. Tile names that mean something else here: GREEN riveted iron, FIR brambles, STONE coal, CANDY stolen red boards, CANDYG stolen green boards, LOLLI a stolen red door, CANDYP wrapping paper
from sweets import *
H = House('house_dark', 66); r = H.rng
W, D, fb, y2, yT = 2.4, 2.8, .7, 3.65, 6.3; th = math.radians(61); tn, cs, sn = math.tan(th), math.cos(th), math.sin(th); yR = yT + W * tn; LS = W / cs; oh, og = .6, .45; Z = D + og
FRONT, BACK = frame((0, 0, D), (1, 0, 0), (0, 1, 0), (0, 0, 1)), frame((0, 0, -D), (-1, 0, 0), (0, 1, 0), (0, 0, -1)); RIGHT, LEFT = frame((W, 0, 0), (0, 0, -1), (0, 1, 0), (1, 0, 0)), frame((-W, 0, 0), (0, 0, 1), (0, 1, 0), (-1, 0, 0))
RR, RL = frame((W, yT, 0), (0, 0, -1), (-cs, sn, 0), (sn, cs, 0)), frame((-W, yT, 0), (0, 0, 1), (cs, sn, 0), (-sn, cs, 0)); MINT = hexc('52f0a4'); SOOT = hexc('343246'); GREY = (.95, .95, 1.)
IR = (T['GREEN'], W1, None); HA = ('-x', '+x', '-y', '+y', '-z', '+z', 'edge')
def gab(o=0.): return [(V(s * sn, cs, 0), yR * cs - o) for s in (1, -1)]
def iron(x0, y0, z0, x1, y1, z1, fr=ID, **k): return board(H, x0, y0, z0, x1, y1, z1, fr=fr, tile='GREEN', c=W1, **{**dict(allb=True, hide=(), bev=.02, m=1.1), **k})
def spike(p, h, w=.05, d=(0, 1, 0), c=None):
    F, _ = along(V(*p), V(*p) + V(*d)); H.lathe([(w, -.06), (w * 1.5, .0), (w, .06), (0, h)], 4, F, 'trim', (T['PLAIN'], c or SOOT, None), weak=True, groups=1, cap=False, smooth=False)
def nailed(fr, x0, x1, y0, y1, n, tiles=('WOOD', 'WOOD', 'CREAM'), z=.1, over=.3):
    """boards hammered across a hole, none of them level"""
    for i in range(n):
        y = y0 + (y1 - y0) * (i + .5 + r.uniform(-.15, .15)) / n; w = r.uniform(.1, .15); a = r.choice((-1, 1)) * r.uniform(.05, .28); zz = z + .05 * (i % 2); board(H, x0 - over * r.uniform(.5, 1), y - w, zz, x1 + over * r.uniform(.5, 1), y + w, zz + .055, fr=fr, tile=r.choice(tiles), c=mul(W1, r.uniform(.8, 1)), rot=a, seg=None, hide=('-z',), nmax=5, taper=r.uniform(-.2, .2), axis=0)
def chain(a, b, n=None, s=.1, sag=0.):
    a, b = V(*a), V(*b); L = (b - a).length; n = n or max(1, round(L / (s * 1.5))); pi = H._part('trim', True, False); at_ = lambda t: a + (b - a) * t - V(0, sag * 4 * t * (1 - t), 0)
    for i in range(n):
        p, q = at_(i / n), at_((i + 1) / n); F, l = along(p, q); w = (.055, .02) if i % 2 else (.02, .055); H.piece(box(-w[0], -.02, -w[1], w[0], l + .02, w[1]), 'trim', {'*': (T['PLAIN'], mul(SOOT, 1.4 if i % 2 else .9), plane(1))}, fr=F, weak=True, nmax=1, part=pi, hide=('-y', '+y'))
def rag(p, w, h, u=(1, 0, 0), tile='CANDYP', c=W1, blow=.12):
    """a torn strip of wrapping paper or cloth"""
    u = V(*u).normalized(); n = u.cross(V(0, 1, 0)); F = frame(p, u, (0, 1, 0), n); k = 3; pi = H._part('trim', True, False); uv = lambda v, nn: (v[0] / .9 + .3, -v[1] / .9)
    for i in range(k):
        x0, x1 = w * i / k, w * (i + 1) / k; l0, l1 = h * r.uniform(.55, 1), h * r.uniform(.7, 1.05); zf = lambda x, y: blow * math.sin(x / w * 4) * min(1, -y / h)
        P = prism([V(x0, 0, 0), V(x0, -l0, 0), V((x0 + x1) / 2, -max(l0, l1) - .08, 0), V(x1, -l1, 0), V(x1, 0, 0)], V(0, 0, .02)); P = bump(P, lambda v: V(v[0], v[1], v[2] + zf(v[0], v[1]))); H.piece(P, 'trim', {'*': (T[tile], c, uv)}, (T[tile], c, plane(.9)), fr=F, weak=True, part=pi, nmax=2, sv=.001, stretch=1)
# ---------------- walls
door, w1, w2, wu, wt = (-.55, .6, fb, 2.95), (-1.95, -1.05, 1.55, 2.95), (1.15, 1.95, 1.6, 2.9), (-1.6, -.65, 4.3, 5.6), (-.5, .5, 6.75, 8.35); wv = (.65, 1.45, 4.35, 5.55)
b1, b2, l1, l2, rr, r1 = (-1.7, -.7, 1.6, 2.9), (-.5, .5, 4.6, 5.9), (-2.0, -1.1, 4.3, 5.6), (1.1, 2.0, 4.3, 5.6), (1.3, 2.1, 4.3, 5.5), (.4, 1.3, 1.5, 2.8)
pap = [('PAPER', W1), ('PAPER', (.8, .9, 1.))]; ST = (('WOOD', (.9, .85, .85)), ('CREAM', (.8, .8, .85)), ('WOOD', (.7, .6, .6)), ('CANDY', (.8, .75, .8)), ('CREAM', (.6, .6, .7)), ('CANDYG', (.8, .8, .8)))
for F, a0, a1, hs, y1, gb in ((FRONT, -W, W, [door, w1, w2, wu, wv, wt], yR, 1), (BACK, -W, W, [b1, b2], yR, 1), (RIGHT, -D, D, [rr, r1], yT, 0), (LEFT, -D, D, [l1, l2], yT, 0)):
    c = .17 if gb else 0; studwall(H, F, a0 + c, a1 - c, fb, y1, hs, gab(.03) if gb else (), plates=(fb + .06, y2 - .02, yT - .04), paper=pap, split=[y2]); cladding(H, F, a0, a1, fb - .02, y1, hs, gab(0) if gb else (), wonk=.022, patch=.09, patches=ST, row=.3, seg=(1., 2.3))
B = dict(tile='WINLAMP', trim='CREAM', c=(.8, .8, .88), snow=False)
window(H, FRONT, *w1, muntins=(1, 1), lamp=1., **B); nailed(FRONT, *w1, 2); window(H, FRONT, *w2, muntins=(1, 0), lamp=.8, **B); nailed(FRONT, *w2, 3); window(H, FRONT, *wu, muntins=(1, 2), shutters='RED', head='peak', lamp=1., **{**B, 'tile': 'WINTREE'}); window(H, FRONT, *wv, muntins=(1, 1), lamp=.8, **B); nailed(FRONT, wv[0], wv[1], wv[2], wv[3], 2)
window(H, BACK, *b1, lamp=.9, **B); nailed(BACK, *b1, 3); window(H, BACK, *b2, head='peak', lamp=.9, **{**B, 'tile': 'WINTREE'}); window(H, LEFT, *l1, lamp=.9, **B); nailed(LEFT, *l1, 2); window(H, LEFT, *l2, shutters='RED', lamp=.9, **{**B, 'tile': 'WINTREE'})
window(H, RIGHT, *rr, lamp=.9, **B); nailed(RIGHT, *rr, 2); window(H, RIGHT, *r1, lamp=1., **{**B, 'tile': 'WINTREE'})
for i in range(3): x = r1[0] + (r1[1] - r1[0]) * (i + .5) / 3; iron(x - .025, r1[2] - .1, .09, x + .025, r1[3] + .1, .14, fr=RIGHT, seg=None, bev=.004)
# the eye of the house: a tall pointed window in the gable
x0, x1, q0, q1 = wt; m = (x0 + x1) / 2; ym = q0 + .75; P = prism([V(x0, q0, -.08), V(x1, q0, -.08), V(x1, ym, -.08), V(m, q1, -.08), V(x0, ym, -.08)], V(0, 0, .03)); H.piece(P, 'glass', {'*': (T['WINTREE'], W1, fit(0, 1, x0, x1, q0, q1))}, (T['GLASS'], W1, plane(1)), fr=FRONT, weak=True, sv=.003, nmin=7, nmax=12, stretch=1, hide=('a', 's')); H.lamps.append(((0, 7.3, D + .55), 1.5, 1.2, None))
for s in (-1, 1): t = [V(s * .5, ym, -.16), V(s * .5, q1 + .02, -.16), V(0, q1 + .02, -.16)]; H.piece(prism(t if s < 0 else t[::-1], V(0, 0, .2)), 'trim', {'*': (T['RED'], (.8, .8, .8), plane(1.4))}, fr=FRONT, weak=True, nmax=3, hide=('a',)); L_ = math.hypot(.5, q1 - ym); board(H, -.09, -.05, .0, .07, L_ + .12, .1, fr=turn((0, 0, 0), roll=math.atan2(.5, q1 - ym) * s, then=lambda v, s=s: FRONT(v + V(s * .56, ym, 0))), tile='CREAM', c=(.85, .85, .92), axis=1, seg=None); board(H, s * .58 - .09, q0 - .05, 0, s * .58 + .09, ym + .05, .1, fr=FRONT, c=(.85, .85, .92), axis=1, seg=None)
board(H, -.8, q0 - .16, -.02, .8, q0, .2, fr=FRONT, c=(.85, .85, .92), rot=.03, seg=None); iron(-.03, q0, -.05, .03, q1 - .05, .02, fr=FRONT, seg=None); iron(-.48, ym - .06, -.05, .48, ym, .02, fr=FRONT, seg=None)
for F, a in ((FRONT, W), (BACK, W), (RIGHT, D), (LEFT, D)):
    for s in (-1, 1): board(H, min(s * a, s * (a - .2)) - (.05 if s < 0 else 0), fb - .1, .0, max(s * a, s * (a - .2)) + (.05 if s > 0 else 0), yT + .1, .08, fr=F, c=(.62, .6, .7), rot=s * .01, taper=.12, seg=1.3)
    board(H, -a, fb - .16, -.02, a, fb + .02, .11, fr=F, c=(.6, .58, .68), seg=1.4)
for F, x, y in ((FRONT, 1.7, 3.6), (LEFT, -.4, 2.4), (FRONT, -1.95, 6.0)): iron(x - .55, y - .3, .07, x + .45, y + .25, .11, fr=turn((x, y, 0), roll=r.uniform(-.25, .25), then=F), seg=None, axis=0)
# a stolen front door, nailed up where the left wall gave way
iron(-.3, 1.0, .06, 1.35, 1.12, .12, fr=LEFT, seg=None); H.piece(box(-.05, 1.05, .07, 1.1, 3.3, .14), 'door', {'+z': (T['LOLLI'], (.9, .85, .85), fit(0, 1, -.05, 1.1, 1.05, 3.3, 1)), '*': (T['CANDY'], W1, plane(1.5))}, fr=turn((.5, 2.2, 0), roll=.13, then=LEFT), weak=True, axis=1, sv=.02, nmin=5, nmax=7, stretch=.3)
nailed(LEFT, -.1, 1.15, 1.3, 3.1, 2, z=.16)
# ---------------- foundation, floors, stairs
for x0, z0, x1, z1 in ((-W - .1, D - .3, W + .1, D + .1), (-W - .1, -D - .1, W + .1, -D + .3), (-W - .1, -D + .3, -W + .3, D - .3), (W - .3, -D + .3, W + .1, D - .3)):
    a = 0 if x1 - x0 > 1 else 2; H.piece(bevel(box(x0, -.1, z0, x1, fb - .15, z1), .06, 'all'), 'found', {'*': (T['BRICK'], W1, plane(1.25))}, (T['BRICK'], (.75, .75, .8), plane(.8)), seg=1.2, axis=a, sv=.04, nmax=4, anchor=True, hide=('-y',), stretch=1, col=True)
stair = (1.4, 2.2, -2.5, .4); floorboards(H, -W + .2, W - .2, -D + .2, D - .2, fb, anchor=True, c=(.7, .62, .66)); floorboards(H, -W + .2, W - .2, -D + .2, D - .2, y2, holes=[stair], c=(.7, .62, .66)); floorboards(H, -W + .2, W - .2, -D + .2, D - .2, yT, holes=[(.2, 1.3, -.6, .8)], c=(.65, .6, .66), row=.5, seg=2.2)
for y in (y2, yT):
    for i in range(7): z = -D + .45 + i * .82; board(H, -W + .06, y - .26, z - .05, (W - .06 if y == yT or not -2.6 < z < .5 else 1.35), y - .07, z + .05, tile='WOOD', c=(.6, .52, .56), kind='floor', weak=False, axis=0, seg=1.8, sv=.012, hide=HA + ('bev',), col=True)
for i in range(11): y = fb + (y2 - fb) * (i + 1) / 11; z = .35 - i * .255; block(H, 1.42, y - .06, z - .3, 2.18, y, z, 'WOOD', (.7, .6, .6), kind='floor', weak=False, nmax=2, bev=0)
# ---------------- roof
for side, F in ((1, RR), (-1, RL)):
    n = 9
    for i in range(n + 1): x = -Z + .1 + (2 * Z - .2) * i / n; H.piece(box(x - .05, -oh + .02 - (.1 * (i % 3 == 1)), .0, x + .05, LS - .02, .13), 'post', {'*': (T['WOOD'], (.62, .55, .6), strip(r, 1, 0, x - .05, x + .05, 1.6))}, fr=F, seg=1.7, axis=1, sv=.008, nmax=3, hide=('-x', '+x', '+y', '+z') if i in (0, n) else HA[:2] + HA[3:])
    m = 7; h = (LS + oh) / m
    for j in range(m):
        k = 7 if j % 2 else 6; w = 2 * Z / k
        for i in range(k):
            x0, x1, a, b = -Z + w * i, -Z + w * (i + 1), -oh + h * j, -oh + h * (j + 1); e = r.random(); tl, cc, u = 'SHING', (1., .97, 1.), lambda p, nn: (p[0] / 1.6, -p[1] / 1.6); lift = r.uniform(0, .05)
            if j in (1, 2, 3) and e < .16: tl, cc = r.choice((('GREEN', W1), ('CANDY', (.8, .8, .8)), ('CREAM', (.8, .8, .9)))); u = lambda p, nn, a=a, b=b: (p[0] / 1.6, ((b - p[1]) / (b - a)) * .98); lift = .06
            H.piece(bump(box(x0 + .005, a - .03, .13, x1 - .005, b, .2), lambda v: V(v[0], v[1], v[2] + lift * (b - v[1]) / h)), 'roof', {'+z': (T[tl], cc, u), '*': (T['WOOD'], (.5, .45, .5), strip(r, 0, 1, a, b, 1.6))}, fr=F, axis=1, sv=.014, nmin=4, nmax=6, stretch=.5, hide=('-x', '+x', '+y') + (('-z', '-y') if j and x0 > -D + .1 and x1 < D - .1 else ()), col=True)
    for s in (-1, 1): x = s * (Z + .02); board(H, x - .05, -oh - .15, -.12, x + .05, LS + .1, .26, fr=F, seg=1.25, axis=1, hide=('+z',), allb=True, c=(.75, .73, .84))
    board(H, -Z, -oh - .08, .0, Z, -oh + .01, .22, fr=F, seg=1.3, hide=(), c=(.6, .58, .68))
H.piece(box(-.07, yR - .22, -Z + .06, .07, yR + .02, Z - .06), 'post', {'*': (T['WOOD'], (.5, .45, .5), strip(r, 2, 1, yR - .2, yR, 1.6))}, seg=1.6, axis=2, sv=.01, nmax=3, hide=HA)
iron(-.07, yR + .1, -Z + .1, .07, yR + .24, Z - .1, seg=1.1, axis=2)
for i in range(11): spike((0, yR + .22, -Z + .3 + (2 * Z - .6) * i / 10), r.uniform(.3, .55), .045, (r.uniform(-.25, .25), 1, r.uniform(-.2, .2)))
for s in (1, -1):   # horns on the gable
    z = s * (Z + .02); board(H, -.72, yR - 1.42, z - .05, .72, yR - 1.25, z + .05, c=(.75, .73, .84), seg=None, allb=True, hide=(), axis=0, rot=0)
    for q in (-1, 1): board(H, -.06, -.3, z - .055, .06, 1.0, z + .055, fr=turn((0, 0, 0), roll=-q * .5, then=lambda v: v + V(0, yR - .1, 0)), c=(.75, .73, .84), axis=1, seg=None, allb=True, hide=(), taper=-.9)
# the snow that stuck: old, thin, slid off in places
nz = Noise(12); Zr = Z + .08; zs = [-Zr, -Zr + .06, -Zr + .25] + [-Zr + .25 + (2 * Zr - .5) * i / 18 for i in range(1, 18)] + [Zr - .25, Zr - .06, Zr]; QS = [-1, -.97, -.88, -.7, -.5, -.3, -.12, 0, .12, .3, .5, .7, .88, .97, 1]; top, bot = [], []
def slid(side, z): return min(LS + oh + .08, max(1.2, (3.6 if side > 0 else 4.4) + 1.3 * nz(z * .6, side * 3) + .3 * nz(z * 1.7, side)))
for q in QS:
    a, b = [], []
    for z in zs:
        side = 1 if q >= 0 else -1; L = slid(side, z); s = abs(q) * L; o = .24; k = min(1, s / .4); nx, ny = side * sn * k, 1 - (1 - cs) * k; l = math.hypot(nx, ny); nx, ny = nx / l, ny / l; es = min(1, (L - s) / .4); ez = min(1, (Zr - abs(z)) / .35); e = math.sqrt(1 - (1 - es) ** 2) * math.sqrt(1 - (1 - ez) ** 2)
        p = V(side * (s * cs + sn * o * k), yR - s * sn + cs * o + .03 * (1 - k), z); mt = max(0, 1 - math.hypot(p[0] + 1.1, z + 1.3) / .9) if side < 0 else 0; hh = (.25 + .07 * nz(s * 1.1, z)) * e * max(.1, 1 - mt * 1.3); d = .07 * (1 - ez) ** 2; a.append(V(p[0] + nx * hh, p[1] + ny * hh - d, z)); b.append(V(p[0] - nx * .05, p[1] - ny * .05 - d, z))
    top.append(a); bot.append(b)
H.sheet(top, bot, area=1.3, sub=4, under=lambda i, j: j < 2 or j >= len(zs) - 3, uvf=lambda p: (p[2] / 2.6, -p[1] / 2.2 + (.4 if p[0] > 0 else 0)))
# ---------------- a crooked brick chimney with an iron pot and two pipes
cx0, cx1, cz0, cz1 = -1.5, -.7, -1.7, -.9; bricks(H, cx0, cx1, cz0, cz1, fb - .1, 11.3, proud=10, m=1.2, c=(.9, .88, .95)); iron(cx0 - .1, 11.3, cz0 - .1, cx1 + .1, 11.48, cz1 + .1, kind='chimney', weak=False, axis=0, seg=None, sv=.03)
H.lathe([(.17, 11.45), (.17, 12.0), (.26, 12.05), (.24, 12.2)], 7, lambda v: v + V(-1.1, 0, -1.3), 'chimney', IR, weak=True, groups=2)
# ---------------- the boiler: a stove as big as a shed, its flue forked like antlers
bx, bz, bR = -3.75, 1.05, 1.02; BO = at(bx, 0, bz); IU = lambda p, n: (math.atan2(p[2], p[0]) / 6.283 * 5, p[1] / 3.2)
def irn(prof, seg, F, groups=2, weak=False, split=False, **k): H.lathe(prof, seg, F, 'chimney', (T['GREEN'], W1, IU), weak=weak, groups=groups, split=split, smooth=False, core=(T['GREEN'], (.7, .7, .7), plane(1)), **k)
H.lathe([(bR * 1.12, -.1), (bR * 1.12, .3)], 10, BO, 'found', (T['BRICK'], W1, lambda p, n: (math.atan2(p[2], p[0]) * .9, -p[1] / 1.25)), anchor=True, groups=1, smooth=False)
irn([(bR, .28), (bR * 1.04, .5), (bR * 1.02, 1.2), (bR, 1.9), (bR * .97, 2.6)], 10, BO, 4, split=True); irn([(bR * 1.1, 2.55), (bR * 1.12, 2.72), (bR * .85, 3.1), (bR * .4, 3.35), (.26, 3.4)], 10, BO, 2, split=True)
for y in (.55, 1.55, 2.45): irn([(bR * 1.07, y - .07), (bR * 1.12, y), (bR * 1.07, y + .07)], 10, BO, 1, weak=True, cap=False)
G_ = frame((bx, 0, bz + bR * .97), (1, 0, 0), (0, 1, 0), (0, 0, 1)); iron(-.62, .62, -.12, .62, 1.55, .08, fr=G_, seg=None, hide=('-z',)); H.piece(box(-.5, .74, .08, .5, 1.42, .1), 'trim', {'*': (T['GLOW'], MINT, plane(1))}, (T['PLAIN'], SOOT, plane(1)), fr=G_, weak=True, nmax=4, stretch=1); H.lamps.append(((bx, 1.05, bz + bR + .65), 2.4, 1.7, None))
for i in range(6): x = -.45 + i * .18; t = [V(x - .07, .7, .1), V(x + .07, .7, .1), V(x + r.uniform(-.03, .03), 1.08 + r.uniform(-.06, .1), .13)]; H.piece(prism(t, V(0, 0, .04)), 'trim', (T['PLAIN'], SOOT, plane(1)), fr=G_, weak=True, nmax=1); t = [V(x - .07 + .09, 1.46, .1), V(x + .09, 1.16 + r.uniform(-.06, .06), .13), V(x + .07 + .09, 1.46, .1)]; H.piece(prism(t, V(0, 0, .04)), 'trim', (T['PLAIN'], SOOT, plane(1)), fr=G_, weak=True, nmax=1)
def pipe(pts, R, seg=7):
    for a, b in zip(pts, pts[1:]): F, L = along(a, b); H.lathe([(R, -.04), (R, L - .1), (R * 1.25, L - .08), (R * 1.25, L + .04)], seg, F, 'pipe', (T['GREEN'], W1, lambda p, n: (math.atan2(p[2], p[0]) / 6.283 * 2, p[1] / 1.6)), weak=True, groups=2, smooth=False)
o = V(bx, 3.35, bz); pipe([o, o + V(-.12, 1.0, 0), o + V(.1, 2.0, .05)], .24); f = o + V(.1, 2.0, .05); pipe([f, f + V(-.62, .5, .1), f + V(-.72, 1.15, .15), f + V(-.4, 1.6, .15)], .13, 6); pipe([f, f + V(.4, .6, 0), f + V(.42, 1.35, -.05), f + V(.62, 1.75, -.05)], .14, 6); pipe([f + V(-.72, 1.0, .15), f + V(-1.1, 1.35, .15)], .09, 5); pipe([f + V(.42, 1.1, -.05), f + V(.1, 1.55, -.05)], .09, 5); H.smoke = tuple(f + V(.62, 1.9, 0))
pipe([V(bx + .8, 2.2, bz - .3), V(-W - .02, 2.45, bz - .4)], .2, 7); H.cap(bx - .75, bx + .6, bz - .8, bz - .1, 3.0, .24, seed=5, over=.05, r=.2, step=.4, area=.5, yf=lambda x, z: 3.42 - .42 * math.hypot(x - bx, z - bz))
# ---------------- a room stolen from a nice house, bolted on upstairs and propped with poles
sx0, sx1, sy0, sy1, sz0, sz1 = W - .05, W + 1.55, 3.9, 5.75, -.35, 1.55; zm = (sz0 + sz1) / 2; RED = dict(tile='CANDY', c=(.95, .95, .95)); board(H, sx0 - .3, sy0 - .22, sz0 - .08, sx1 + .15, sy0 - .02, sz0 + .1, kind='floor', weak=False, c=(.7, .7, .8), seg=None, allb=True, hide=(), axis=0); board(H, sx0 - .3, sy0 - .22, sz1 - .1, sx1 + .15, sy0 - .02, sz1 + .08, kind='floor', weak=False, c=(.7, .7, .8), seg=None, allb=True, hide=(), axis=0)
floorboards(H, sx0, sx1, sz0, sz1, sy0 + .05, row=.38, top_hidden=False, seg=.8); gs = (sy1 + .75, .8)
SR, SF, SB = frame((sx1, 0, zm), (0, 0, -1), (0, 1, 0), (1, 0, 0)), frame((sx0, 0, sz1), (1, 0, 0), (0, 1, 0), (0, 0, 1)), frame((sx0, 0, sz0), (-1, 0, 0), (0, 1, 0), (0, 0, -1)); hw = (sz1 - sz0) / 2; ar = math.atan2(.85, hw); SG = [(V(s * math.sin(ar), math.cos(ar), 0), (sy1 + .85) * math.cos(ar)) for s in (1, -1)]; sw = (-.42, .42, sy0 + .55, sy0 + 1.6); fw = (.45, 1.1, sy0 + .55, sy0 + 1.5)
for F, a0, a1, hs, y1, pl in ((SR, -hw, hw, [sw], sy1 + .85, SG), (SF, 0, sx1 - sx0, [fw], sy1, ()), (SB, sx0 - sx1, 0, [], sy1, ())): studwall(H, F, a0 + .02, a1 - .02, sy0, y1, hs, pl, thick=.12, step=.8, paper=('PLASTER', W1)); cladding(H, F, a0, a1, sy0 - .02, y1, hs, pl, row=.26, seg=(.8, 1.5), patch=.06, patches=(('WOOD', W1),), **RED)
window(H, SR, *sw, tile='GLASS', c=W1, fat=.13, shutters='CANDYG', lamp=0); window(H, SF, *fw, tile='GLASS', c=W1, fat=.12, muntins=(0, 1), lamp=0, snow=False)
for F, a in ((SR, hw),):
    for s in (-1, 1): board(H, min(s * a, s * (a - .14)) - (.05 if s < 0 else 0), sy0 - .05, 0, max(s * a, s * (a - .14)) + (.05 if s > 0 else 0), sy1 + .05, .07, fr=F, c=W1, seg=None)
for s in (1, -1):
    G = frame((sx1 + .2, sy1, zm - s * hw), (0, 0, 0), (0, math.sin(ar), s * math.cos(ar)), (0, math.cos(ar), -s * math.sin(ar))); u = V(-1, 0, 0) if s > 0 else V(1, 0, 0); G = frame((sx1 + .2 if s > 0 else sx0 - .1, sy1, zm - s * hw), u, (0, math.sin(ar), s * math.cos(ar)), (0, math.cos(ar), -s * math.sin(ar))); L = hw / math.cos(ar); wd = sx1 + .2 - sx0 + .1
    for i in range(2): H.piece(box(wd * i / 2, -.25, .0, wd * (i + 1) / 2, L + .02, .1), 'roof', {'+z': (T['SHING'], (1, .75, .8), lambda p, n: (p[0] / 1.5, -p[1] / 1.5)), '*': (T['WOOD'], W1, plane(1.4))}, fr=G, sv=.014, nmax=5, axis=1, col=True)
H.cap(sx0 + .2, sx1 + .2, zm - .75, zm + .75, sy1 + .85, .22, seed=9, over=.05, r=.22, step=.4, area=.6, sub=3, yf=lambda x, z: sy1 + .98 - abs(z - zm) * .85 / hw)
for z in (sz0 + .05, sz1 - .05): F, L = along((sx1 - .1, sy0 - .15, z), (W + .1, 2.3, z)); board(H, -.08, 0, -.08, .08, L, .08, fr=F, kind='post', weak=False, c=(.6, .58, .68), seg=None, axis=1, allb=True, hide=())
F, L = along((sx1 + .35, -.1, zm + .3), (sx1 - .15, sy0 - .15, zm + .1)); board(H, -.1, 0, -.1, .1, L, .1, fr=F, kind='post', weak=False, tile='WOOD', c=(.8, .75, .8), seg=1.4, axis=1, allb=True, hide=(), anchor=True); chain((sx1 + .02, sy0 - .2, sz1), (W, 6.2, sz1 + .5), s=.13, sag=.1); chain((sx1 + .02, sy1 + .2, sz0 - .05), (W, 7.2, sz0 - .4), s=.13, sag=.05)
# ---------------- a beam out of the gable with a cage of stolen presents
gx, gz = 1.55, D + 1.35; iron(gx - .09, 5.92, D - .5, gx + .09, 6.12, gz + .3, seg=None, axis=2, kind='floor', weak=False, sv=.02); F, L = along((gx, 5.95, gz - .15), (gx, 5.15, D + .02)); iron(-.05, 0, -.05, .05, L, .05, fr=F, seg=None, axis=1); cy = 3.95; chain((gx, 5.95, gz), (gx, cy + 1.1, gz), s=.14); R0 = .52
for y in (cy, cy + .95): iron(gx - R0 - .04, y - .05, gz - R0 - .04, gx + R0 + .04, y + .04, gz + R0 + .04, seg=None, axis=0, nmax=4)
for i in range(16):
    s, t = i // 4, (i % 4) / 4 * 2 - 1; x, z = ((t * R0, R0), (R0, -t * R0), (-t * R0, -R0), (-R0, t * R0))[s]; tube(H, (gx + x, cy, gz + z), (gx + x, cy + .95, gz + z), .025, tile='PLAIN', c=SOOT, seg=4, m=1)
spike((gx, cy + .98, gz), .2, .08)
for x, y, z, s, a, c, c2 in ((-.18, 0, -.12, .42, .2, 'b3202e', 'e0d0b0'), (.22, 0, .15, .36, .6, '2f7a4a', 'b3202e'), (-.12, .32, .1, .34, .9, 'd8a040', 'b3202e'), (.18, .28, -.14, .3, .1, 'e0d0b0', '2f7a4a')): present(H, gx + x, cy + .04 + y, gz + z, s, a, hexc(c), hexc(c2), hid=False)
# ---------------- the porch: one post gone, its roof on its knees
px0, px1, pz, ph = -1.5, 1.75, 4.35, 3.12; floorboards(H, px0, px1, D + .1, pz, fb - .04, row=.33, top_hidden=False, c=(.8, .74, .8), seg=1.3, holes=[(.9, 1.4, 3.6, 3.95)], tile='CREAM')
for x0, x1 in ((px0, .1), (.1, px1)): board(H, x0, .02, pz - .1, x1 - .01, fb - .1, pz - .02, tile='CREAM', c=(.5, .48, .58), kind='found', weak=False, anchor=True, seg=1.2, axis=0, sv=.012)
for x in (px0 + .04, px1 - .04): board(H, x - .04, .02, D + .1, x + .04, fb - .1, pz - .1, tile='CREAM', c=(.5, .48, .58), kind='found', weak=False, anchor=True, seg=1.2, axis=2, sv=.012, hide=())
turnpost(H, px0 + .2, pz - .2, fb - .04, ph, r=.12, c=(.75, .73, .84)); F, L = along((px1 - .35, fb - .05, pz - .1), (px1 - .15, ph - .55, pz - .22)); board(H, -.1, 0, -.1, .1, L, .1, fr=F, tile='WOOD', c=(.85, .8, .8), kind='post', weak=False, seg=None, axis=1, allb=True, hide=(), sv=.012)
drop = lambda x: -.55 * max(0, (x - px0) / (px1 - px0)) ** 1.6
for x in (px0 + .16, px1 - .16): board(H, x - .09, fb, D + .03, x + .09, ph + drop(x), D + .14, kind='post', weak=False, seg=None, c=(.6, .58, .68), axis=1)
n = 5; px, pX = px0 - .3, px1 + .3
for i in range(n):
    a, b = px + (pX - px) * i / n, px + (pX - px) * (i + 1) / n; ya, yb = ph + drop(a), ph + drop(b); g = .02
    P = [V(a + g, ya + .1, pz + .2), V(b - g, yb + .1, pz + .2), V(b - g, yb + .8, D - .02), V(a + g, ya + .8, D - .02)]; n_ = V(0, .09, .05); H.piece([[[p + n_ for p in P], 't'], [P[::-1], 'u']] + [[[P[k], P[(k + 1) % 4], P[(k + 1) % 4] + n_, P[k] + n_], 's'] for k in range(4)], 'roof', {'t': (T['SHING'], W1, lambda p, nn: (p[0] / 1.6, (p[2] - D) / 1.4)), '*': (T['WOOD'], (.65, .58, .62), plane(1.5))}, sv=.012, nmin=3, nmax=5, axis=0, stretch=.6, col=True)
    board(H, a, ya - .02, pz + .14, b, ya + .13, pz + .24, fr=turn((a, ya, 0), roll=math.atan2(yb - ya, b - a)), c=(.75, .73, .84), seg=None, allb=True, hide=(), axis=0); board(H, a, ya - .12, pz - .3, b, ya + .1, pz - .12, fr=turn((a, ya, 0), roll=math.atan2(yb - ya, b - a)), c=(.6, .58, .68), kind='post', weak=False, seg=None, axis=0, hide=('+y',), allb=True)
xs = [px + .1, px + .15, px + .35, px + .8, px + 1.3, px + 1.75, px + 2.0, px + 2.1]; zz = [D, D + .4, D + .9, pz - .1, pz + .16, pz + .3, pz + .32]; top, bot = [], []
for i, x in enumerate(xs):
    a, b = [], []
    for z in zz: ex, ez = min(1, min(x - xs[0], xs[-1] - x) / .3), min(1, (zz[-1] - z) / .35); e = math.sqrt(1 - (1 - ex) ** 2) * math.sqrt(1 - (1 - ez) ** 2); y = ph + drop(x) + .2 + .7 * (pz + .2 - z) / (pz + .2 - D); a.append(V(x + .1 * nz(z * 2, 4) * (1 - ex), y + (.24 + .05 * nz(x * 2, z)) * e, z)); b.append(V(x + .1 * nz(z * 2, 4) * (1 - ex), y - .03, z))
    top.append(a); bot.append(b)
H.sheet(top, bot, area=.7, sub=3, under=lambda i, j: j > 3)
d0, d1, e0, e1 = door; H.piece(box(d0, e0, -.09, d1, e1, -.03), 'door', {'+z': (T['DOOR'], (1.2, 1.2, 1.2), fit(0, 1, d0, d1, e0, e1, 1)), '-z': (T['DOOR'], W1, fit(0, 1, d0, d1, e0, e1, 1)), '*': (T['RED'], W1, plane(1.5))}, fr=FRONT, weak=True, axis=1, sv=.02, nmin=5, nmax=7, hide=('-z', '-x', '+x', '-y', '+y'), stretch=.3)
board(H, d0 - .2, e0 - .02, 0, d0 + .02, e1 + .02, .1, fr=FRONT, rot=.02, c=(.75, .73, .84)); board(H, d1 - .02, e0 - .02, 0, d1 + .2, e1 + .02, .1, fr=FRONT, rot=-.02, c=(.75, .73, .84)); board(H, d0 - .28, e1, 0, d1 + .28, e1 + .2, .14, fr=FRONT, rot=-.05, c=(.75, .73, .84))
lx = px1 - .5; chain((lx, ph + drop(lx) - .1, pz - .2), (lx, 1.98, pz - .2), s=.1); LF = at(lx, 1.62, pz - .2); H.lathe([(.06, -.05), (.13, 0)], 6, LF, 'trim', (T['PLAIN'], SOOT, None), weak=True, groups=1); H.lathe([(.1, 0), (.14, .26)], 6, LF, 'trim', (T['GLOW'], MINT, None), weak=True, groups=1, phase=0, smooth=False); H.lathe([(.2, .26), (.05, .4)], 6, LF, 'trim', (T['PLAIN'], SOOT, None), weak=True, groups=1); H.lamps.append(((lx, 1.72, pz - .2), 1.2, 1.3, None))
for i in range(3): y = (fb - .04) * (3 - i) / 4; z = pz + .33 * i; board(H, -.75 + .07 * i, y - .08, z - .02, .85 - (.5 if i == 1 else 0), y, z + .33, tile='CREAM', c=(.8, .78, .88), kind='floor', weak=False, axis=0, seg=.9, rot=r.uniform(-.05, .05), hide=('-y',), allb=True, sv=.008, anchor=True); board(H, -.6, -.05, z + .1, -.45, y - .06, z + .3, tile='WOOD', c=(.5, .45, .5), weak=True, seg=None, anchor=True, axis=1); board(H, .5, -.05, z + .1, .65, y - .06, z + .3, tile='WOOD', c=(.5, .45, .5), weak=True, seg=None, anchor=True, axis=1)
rail(H, (px0 + .35, pz - .2), (-.95, pz - .2), fb, c=(.7, .68, .8), step=.2)
# ---------------- the yard: a fence of stakes, coal, brambles, a sack, rags, dead bulbs
def stakes(a, b, n):
    a, b = V(a[0], 0, a[1]), V(b[0], 0, b[1]); u = (b - a).normalized(); ry = math.atan2(-u[2], u[0])
    for i in range(n):
        p = a + (b - a) * ((i + .5) / n); h = r.uniform(.95, 1.45); w = r.uniform(.09, .13); tl, c = r.choice((('CREAM', (.6, .58, .7)), ('RED', W1), ('WOOD', (.7, .62, .65)), ('RED', (.8, .8, .8)))); F = turn((0, 0, 0), yaw=ry, roll=r.uniform(-.16, .16), then=lambda v, p=p: v + p)
        H.piece(prism([V(-w, -.15, -.035), V(w, -.15, -.035), V(w * .9, h - .28, -.035), V(0, h, -.035), V(-w * .9, h - .28, -.035)], V(0, 0, .07)), 'trim', {'*': (T[tl], c, strip(r, 1, 0, -w, w, 1.5))}, fr=F, weak=True, axis=1, sv=.005, nmax=4, anchor=True)
    F = turn((0, 0, 0), yaw=ry, roll=r.uniform(-.05, .05), then=lambda v: v + a); board(H, 0, .52, .04, (b - a).length, .66, .1, fr=F, tile='WOOD', c=(.6, .52, .56), seg=1.4, axis=0, hide=())
stakes((1.6, 5.6), (4.3, 4.6), 9); stakes((-4.9, 4.3), (-1.6, 5.7), 11); stakes((4.7, 3.9), (5.0, 1.0), 9)
def coal(x, y, z, s): H.lathe([(s * .5, -s * .5), (s, -s * .1), (s * .7, s * .45), (0, s * .65)], 5, at(x, y, z, r.random() * 6), 'trim', (T['STONE'], mul(W1, r.uniform(.8, 1)), lambda p, n: (p[0] / .9 + p[2] / .9, p[1] / .9)), weak=True, anchor=y < .35, groups=1, smooth=False, squash=(r.uniform(.8, 1.2), 1), core=(T['STONE'], W1, plane(1)))
for i in range(26): a, d = r.uniform(0, 6.28), r.random() ** .7; coal(-3.3 + math.cos(a) * d * .95, .12 + .5 * (1 - d), 2.95 + math.sin(a) * d * .65, r.uniform(.15, .27))
def bramble(x, z, s):
    H.lathe([(s * .7, -.05), (s * .8, s * .45), (s * .5, s * .85), (0, s)], 7, at(x, 0, z, r.random() * 6), 'trim', (T['FIR'], W1, lambda p, n: (math.atan2(p[2], p[0]) / 2.6, p[1] / .8)), weak=True, anchor=True, groups=3, smooth=False, core=(T['FIR'], (.8, .8, .8), plane(.9))); wood = hexc('6a4050')
    for i in range(5):   # thorny canes arching out of the clump
        a = i * 1.257 + r.uniform(-.4, .4); L = s * r.uniform(1.3, 1.9); h = s * r.uniform(1.3, 2.); q = [V(x + math.cos(a) * L * t, .1 + h * math.sin(t * 2.6), z + math.sin(a) * L * t) for t in (.1, .35, .65, 1.)]
        for k, (u, v) in enumerate(zip(q, q[1:])): tube(H, u, v, .05 - .012 * k, .038 - .012 * k, tile='PLAIN', c=wood, seg=4, anchor=k == 0); m = (u + v) * .5; spike(m, .16, .02, (math.cos(a * 3 + k), 1, math.sin(a * 3 + k)), hexc('a07070'))
for x, z, s in ((2.6, 3.9, .55), (3.4, 3.5, .45), (-2.0, 4.0, .5), (3.3, -1.9, .6), (-3.0, -2.2, .55), (-3.6, -1.2, .45)): bramble(x, z, s)
H.lathe([(.3, -.05), (.42, .2), (.38, .6), (.14, .82), (.2, .95)], 8, at(-1.15, fb - .04, 3.55), 'trim', (T['WOOD'], (.75, .65, .6), lambda p, n: (p[0] / 1.2 + p[2] / 1.2, p[1] / 1.2)), weak=True, groups=3, core=(T['CANDYP'], W1, plane(.8))); present(H, -1.15, fb + .72, 3.55, .3, .5, hexc('2f7a4a'), hexc('d8a040'), hid=False); present(H, 2.35, .0, 5.1, .42, .4, hexc('b3202e'), hexc('e0d0b0'), hid=False)
rag((-1.6, 6.15, D + .12), .8, 1.0); rag((.55, fb + 2.35 + 1.05, pz + .27), .7, .5, tile='CANDYP', c=(.9, 1, .9)); rag((-W - .1, 4.0, -1.2), .9, .9, (0, 0, 1)); rag((2.9, 1.0, 5.2), .55, .5, (2.7, 0, -1.0)); rag((sx1 - 1.2, sy0 - .2, sz1 + .1), .7, .7)
DEAD = [hexc('8a8ca6'), hexc('5a5c78'), hexc('9a86a0')]; zf = Z + .14; e = lambda s, a, o=-.02: (s * (W + (oh - a) * cs), yT - (oh - a) * sn + o, zf); bulbs(H, [e(-1, 0), e(-1, 2.3), e(-1, 4.4)], every=.55, sag=.1, cols=DEAD, tile='PLAIN'); bulbs(H, [(px, ph + .02, pz + .3), (.2, ph - .12, pz + .3)], every=.42, sag=.1, cols=DEAD, tile='PLAIN')
icicles(H, [(W + oh * cs, yT - oh * sn - .05, -Z), (W + oh * cs, yT - oh * sn - .05, Z)], every=.45); icicles(H, [(-W - oh * cs, yT - oh * sn - .05, -Z), (-W - oh * cs, yT - oh * sn - .05, Z)], every=.45); icicles(H, [(px, ph, pz + .2), (px1, ph - .5, pz + .2)], every=.4, hi=.4)
top, bot = [], []; nq = 44
for i in range(nq + 1):
    q = 2 * math.pi * (i % nq) / nq; a, b = [], []; c, s = math.cos(q), math.sin(q); k = min((W + .06) / max(1e-6, abs(c)), (D + .06) / max(1e-6, abs(s))); x, z = c * k, s * k; l = math.hypot(x, z); porch = max(0, 1 - abs(x) / 2.4) if z > 2.7 else 0; far = 2.1 + .5 * nz(c * 3, s * 3) + 1.6 * min(1, porch * 2.5); gap = min(1, max(0, abs(x) - .7) / .9) if z > 2.7 else 1
    for t in (0, .3, .62, .88, 1): X, Z_ = x + x / l * far * t, z + z / l * far * t; h = (.42 + .15 * nz(X * 1.2, Z_ * 1.2)) * (1 - t * t) ** 1.3 * (.1 + .9 * gap) + (0 if t < 1 else -.02); a.append(V(X, h, Z_)); b.append(V(X, -.05, Z_))
    top.append(a); bot.append(b)
H.sheet(top, bot, area=2.4, sub=4, anchor=True, uvf=lambda p: (p[0] / 2.6, p[2] / 2.6))
# ---------------- inside: everything they took
cols = ['b3202e', '2f7a4a', 'd8a040', 'e0d0b0', '5a7ac0']; pres = lambda x, y, z, s: present(H, x, y, z, s, r.random() * 3, hexc(r.choice(cols)), hexc(r.choice(cols)))
for i in range(12): a, d = r.uniform(0, 6.28), r.random(); pres(-1.2 + math.cos(a) * d * .8, fb + .32 * (i % 3) * (1 - d * .6), 1.5 + math.sin(a) * d * .8, r.uniform(.3, .5))
xmastree(H, 1.5, fb, 1.8, 2.0, .65, 8); rug(H, .2, fb, .3, 1.9, 1.5, .3); armchair(H, .7, fb, -1.3, .4, hexc('5a3048'), hexc('8a2a3a')); table(H, -1.3, fb, -1.6, 1.2, .8, tile='CREAM', c=(.7, .7, .8)); lamp(H, -1.3, fb + .76, -1.6, .5); chair(H, -.4, fb, -1.7, -1.4, 'CREAM', (.7, .7, .8))
for i in range(8): a, d = r.uniform(0, 6.28), r.random(); pres(-.9 + math.cos(a) * d, y2 + .3 * (i % 2) * (1 - d), 1.2 + math.sin(a) * d, r.uniform(.3, .48))
block(H, -1.9, y2, -2.4, -.5, y2 + .45, -.8, 'RED', W1, nmax=5); block(H, -1.85, y2 + .45, -2.3, -.55, y2 + .62, -.85, 'CANDYP', W1, nmax=4); H.lathe([(.4, y2), (.5, y2 + .3), (.4, y2 + .8), (.1, y2 + 1.05), (.18, y2 + 1.2)], 8, lambda v: v + V(.7, 0, -.6), 'trim', (T['WOOD'], (.7, .6, .55), plane(1.2)), weak=True, groups=3, hid=True); xmastree(H, -.8, yT, -.4, 1.7, .6, 6); pres(.3, yT, 1.4, .5); pres(-.5, yT, 1.2, .4)
H.lamps += [((-.2, 2.9, .6), 1.3, 2.2, None), ((-.4, 5.6, .2), 1.2, 2.2, None), ((0, 7.6, 1.2), 1.1, 1.8, None)]
# ---------------- crooked: leans to the right, twists as it goes up, the tip bends back like a hook
def warp(p):
    x, y, z = p; k = min(1, max(0, y / 4)); a = .026 * max(0, y - 1); c, s = math.cos(a), math.sin(a); hd = 1 if x > -3 or y > 3.3 else 1; f = .94 + .09 * k + .012 * max(0, y - 4) * (1 if y < 6.5 else 6.5 / y)
    x1, z1 = (x * f, z * (.97 + .05 * k)) if x > -2.75 else (x, z)
    if x > -2.75: x1, z1 = x1 * c + z1 * s, -x1 * s + z1 * c; x1 += .125 * max(0, y - 1) - .06 * max(0, y - 7.2) ** 2 + .06 * math.sin(y * .9)
    else: x1 -= .05 * max(0, y - 1.5); x1 += .05 * math.sin(y * 1.3)
    t = min(1, max(0, abs(x) - .6) / 2.6); sg = min(1, max(0, (y - 5.6) / 1.2)) if x > -2.75 else 0; rid = .3 * math.sin((z / Z + 1) * math.pi / 2) * min(1, max(0, (y - 7.5) / 3)) if abs(z) < Z and x > -2.75 else 0
    return V(x1, y - .17 * math.sin(math.pi * t) * sg - rid + .035 * math.sin(x * 1.6 + z * .8) * k, z1)
H.warp = warp; print('  smoke at', [round(v, 2) for v in warp(H.smoke)])
if __name__ == '__main__': build(H, os.path.join(ROOT, 'pieces', 'houses', 'dark'))
