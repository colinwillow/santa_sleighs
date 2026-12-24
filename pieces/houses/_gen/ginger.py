# THE GINGERBREAD MANSION.  GT=.../gltf-transform python3 pieces/houses/_gen/ginger.py
from sweets import *
H = House('house_ginger', 23); r = H.rng
W, D, fb, y2, yT = 2.9, 3.2, .5, 3.15, 5.6; th = math.radians(56); tn, cs, sn = math.tan(th), math.cos(th), math.sin(th); yR = yT + W * tn; LS = W / cs; oh, og = .62, .5; Z = D + og
FRONT, BACK = frame((0, 0, D), (1, 0, 0), (0, 1, 0), (0, 0, 1)), frame((0, 0, -D), (-1, 0, 0), (0, 1, 0), (0, 0, -1)); RIGHT, LEFT = frame((W, 0, 0), (0, 0, -1), (0, 1, 0), (1, 0, 0)), frame((-W, 0, 0), (0, 0, 1), (0, 1, 0), (-1, 0, 0))
RR, RL = frame((W, yT, 0), (0, 0, -1), (-cs, sn, 0), (sn, cs, 0)), frame((-W, yT, 0), (0, 0, 1), (cs, sn, 0), (-sn, cs, 0)); ONE = V(1, 1, 1)
def gab(o=0.): return [(V(s * sn, cs, 0), yR * cs - o) for s in (1, -1)]
TX, TZ, TR, tT = -2.75, 2.95, 1.42, 7.1; TW = TR * math.tan(math.pi / 8)   # the tower: centre, apothem, height, half a facet
def intower(x, z, o=0.): return max(abs(x - TX), abs(z - TZ), (abs(x - TX) + abs(z - TZ)) * .7071) < TR + o
def tf(deg, o=0.): a = math.radians(deg); n = (math.sin(a), 0, math.cos(a)); return frame((TX + n[0] * (TR + o), 0, TZ + n[2] * (TR + o)), (math.cos(a), 0, -math.sin(a)), (0, 1, 0), n)
# ---------------- walls
door, big, up1, up2, attic = (-.72, .48, fb, 2.85), (1.28, 2.42, 1.3, 2.85), (-.75, .15, 3.95, 5.35), (1.25, 2.15, 3.95, 5.35), (-.42, .42, 6.75, 8.1)
bw1, bw2, bu, bat = (-2.1, -1.0, 1.4, 2.8), (.9, 2.0, 1.4, 2.8), (-.55, .55, 4.0, 5.3), (-.35, .35, 6.9, 7.9); r1, r2, r3 = (-2.1, -.9, 1.35, 2.85), (.6, 1.8, 1.35, 2.85), (-.5, .5, 3.95, 5.2); l1, l2 = (-1.9, -.7, 1.35, 2.85), (-1.7, -.8, 3.95, 5.2)
pap = (('PAPER', W1), ('PAPER', (.85, .95, 1.)), ('PAPER', (1, .9, .75)))
for F, a0, a1, hs, y1, gb in ((FRONT, -1.32, W, [door, big, up1, up2, attic], yR, 1), (BACK, -W, W, [bw1, bw2, bu, bat], yR, 1), (RIGHT, -D, D, [r1, r2, r3], yT, 0), (LEFT, -D, 1.5, [l1, l2], yT, 0)):
    c = .2 if gb else 0; bed(H, F, a0 + (c if a0 < -2 else 0), a1 - c, fb - .02, y1, hs, gab(.02) if gb else (), split=(y2, yT), paper=pap); biscuits(H, F, a0, a1, fb, y1, hs, gab(0) if gb else (), row=.72 if F is BACK else .55, seg=(1., 1.5) if F is BACK else (.75, 1.2)); ooze(H, F, a0, a1, fb, y1, 16 if gb else 9, hs, top=(lambda x: yT + (W - abs(x)) * tn) if gb else None)
for x, z in ((W, D), (W, -D), (-W, -D)): pillar(H, x, z, fb - .1, yT + .05, .2)
for x0, x1, z0, z1 in ((-W, W, -D, -D), (W, W, -D, D), (-W, -W, -D, 1.5), (-1.3, W, D, D)):   # a piped belt between the floors, gumdrops on it
    o = V((.09 if x0 == x1 and x0 > 0 else -.09 if x0 == x1 else 0), y2 + .22, (.09 if z0 == z1 and z0 > 0 else -.09 if z0 == z1 else 0)); a, b = V(x0, 0, z0) + o, V(x1, 0, z1) + o; piping(H, [a, b], .085, step=.75, seg=6); n = round((b - a).length / .62); e = o - V(0, o[1], 0)
    for i in range(n): p = a + (b - a) * ((i + .5) / n); F = turn((0, 0, 0), pitch=1.3, then=frame(p + e * .7, V(0, 1, 0).cross(e.normalized()), (0, 1, 0), e.normalized())); gumdrop(H, (0, 0, 0), .095, GUM[(i * 2 + (x0 == x1)) % 6], fr=F, seg=5)
pane(H, FRONT, *big, arch=.35, tile='WINTREE', bars=1, lamp=1.); pane(H, FRONT, *up1, arch=.42, tile='WINLAMP'); pane(H, FRONT, *up2, arch=.42, tile='WINLAMP'); pane(H, FRONT, *attic, arch=.42, tile='WINTREE', bars=1, n=6)
pane(H, BACK, *bw1, drip=False, arch=.3, tile='WINLAMP'); pane(H, BACK, *bw2, drip=False, arch=.3, tile='WINTREE'); pane(H, BACK, *bu, drip=False, arch=.45, tile='WINLAMP'); pane(H, BACK, *bat, drip=False, arch=.35, tile='WINLAMP', gum=False); pane(H, RIGHT, *r1, arch=.35, tile='WINLAMP'); pane(H, RIGHT, *r2, arch=.35, tile='WINTREE'); pane(H, RIGHT, *r3, arch=.4, tile='WINLAMP'); pane(H, LEFT, *l1, arch=.35, tile='WINTREE'); pane(H, LEFT, *l2, arch=.4, tile='WINLAMP')
# ---------------- foundation of fudge, chocolate floors
for x0, z0, x1, z1 in ((-W - .14, D - .3, W + .14, D + .14), (-W - .14, -D - .14, W + .14, -D + .3), (-W - .14, -D + .3, -W + .3, D - .3), (W - .3, -D + .3, W + .14, D - .3)):
    a = 0 if x1 - x0 > 1 else 2; H.piece(bevel(box(x0, -.1, z0, x1, fb - .02, z1), .07, 'all'), 'found', {'*': (T['STONE'], W1, plane(1.5))}, (T['STONE'], (.8, .8, .85), plane(.8)), seg=1.2, axis=a, sv=.04, nmax=4, anchor=True, hide=('-y',), stretch=1, col=True)
floorboards(H, -W + .2, W - .2, -D + .2, D - .2, fb, anchor=True); stair = (-2.65, -1.75, -2.7, .3); floorboards(H, -W + .2, W - .2, -D + .2, D - .2, y2, holes=[stair]); floorboards(H, -W + .2, W - .2, -D + .2, D - .2, yT, row=.6, seg=2.4)
for y in (y2, yT):
    for i in range(7): z = -D + .5 + i * .95; board(H, (-W + .06 if y == yT or not -2.8 < z < .4 else -1.7), y - .27, z - .06, W - .06, y - .07, z + .06, tile='GREEN', c=(.85, .8, .8), kind='floor', weak=False, axis=0, seg=1.9, sv=.012, hide=('-x', '+x', '-y', '+y', '-z', '+z', 'bev'), col=True)
for i in range(10): y = fb + (y2 - fb) * (i + 1) / 10; z = .25 - i * .28; block(H, -2.62, y - .14, z - .32, -1.78, y, z, 'WOOD', W1, kind='floor', weak=False, nmax=2, bev=0)
# ---------------- the tower
tw = {0: [(-.36, .36, 1.35, 2.85), (-.34, .34, 4.3, 5.8)], 45: [(-.34, .34, 4.3, 5.8)], -45: [(-.36, .36, 1.35, 2.85), (-.34, .34, 4.3, 5.8)], -90: [(-.34, .34, 4.3, 5.8)], -135: []}
for a in (0, 45, -45, -90, -135, 90, 180, 135):
    F = tf(a); hs = tw.get(a, []); x0, x1 = (-TW, TW); y0 = fb
    if a == 90: x1 = -.3
    if a == 180: x0 = .2
    if a == 135: y0 = yT + .4
    if a != 135: bed(H, F, x0, x1, y0, tT, hs, split=(y2, yT), paper=pap, size=(1.3, 1.25), c=PINK)
    if a in (90, 180): biscuits(H, F, x0, x1, y0, yT, hs, row=.5, tile='BRICK', c=(.96, .8, .74), one=True); y0, x0, x1 = yT, -TW, TW; bed(H, F, x0, x1, y0, tT, size=(1.3, 1.6), c=PINK)
    if a == 135: bed(H, F, x0, x1, yT, tT, size=(1.3, 1.6), c=PINK)
    biscuits(H, F, x0, x1, y0, tT, hs, row=.5, one=True, c=(.96, .8, .74), odd=.04, wonk=.03)
    for w in hs: pane(H, F, *w, arch=.34, tile='WINLAMP' if w[2] > 3 else 'WINTREE', bars=0, r_=.065, gum=w[2] > 3, lamp=.8, trim=ICING)
for a in (22.5, -22.5, -67.5, -112.5, 67.5, -157.5):
    q = math.radians(a); R_ = TR / math.cos(math.pi / 8) + .02; x, z = TX + math.sin(q) * R_, TZ + math.cos(q) * R_; pillar(H, x, z, fb - .1, tT, .1, 'CANDYP', seg=6, foot=False)
def ring(R, y, a0=0, a1=360, n=24): return [V(TX + math.sin(math.radians(a0 + (a1 - a0) * i / n)) * R, y, TZ + math.cos(math.radians(a0 + (a1 - a0) * i / n)) * R) for i in range(n + 1)]
rad = lambda p: V(p[0] - TX, 0, p[2] - TZ).normalized(); oct_ = lambda R, y, k0=0, k1=8: [V(TX + math.sin(math.radians(22.5 + 45 * k)) * R, y, TZ + math.cos(math.radians(22.5 + 45 * k)) * R) for k in range(k0, k1 + 1)]
piping(H, oct_(TR + .22, y2 + .25, -5, 1), .1, step=.65, seg=6); H.piece(prism(oct_(TR + .3, -.1)[:8], V(0, fb + .05, 0)), 'found', {'*': (T['STONE'], W1, plane(1.5))}, (T['STONE'], (.8, .8, .85), plane(.8)), seg=1.1, axis=0, sv=.05, nmax=5, anchor=True, stretch=1, col=True)
for y in (fb + .02, y2, yT): H.piece(prism(oct_(TR + .05, y - .16)[:8], V(0, .15, 0)), 'floor', {'*': (T['WOOD'], W1, plane(1.4))}, (T['WOOD'], W1, plane(1.4)), seg=.9, axis=0, sv=.03, nmax=4, anchor=y < 1, stretch=1, hide=('a', 'b', 's'), col=True)
# the ice cream that fell on its nose: a fat pink rim, drips, a waffle cone, a cherry
nz = Noise(5); top, bot = [], []; na = 40; dr = []; i = 0
while i < na: w = min(na - i, r.choice((4, 5, 6))); w = na - i if na - i - w < 3 else w; h = r.uniform(.25, .95); dr += [h * max(0, 1 - ((k + .5) / w * 2 - 1) ** 4) ** .7 for k in range(w)]; i += w
dr.append(dr[0])
for k in range(na + 1):
    a = 2 * math.pi * (k % na) / na; d = V(math.sin(a), 0, math.cos(a)); o = V(TX, 0, TZ); f = 1 + .05 * nz(math.cos(a) * 2, math.sin(a) * 2); l = dr[k]; g = .6 + .4 * min(1, l * 2); pr = [(1.55, tT + .62), (2.02 * f, tT + .5), (2.2 * f, tT + .2), (2.08 * f, tT - .08), (1.5 + .2 * g + .1, tT - .22 - l * .5), (1.5 + .1 * g, tT - .26 - l)]
    top.append([o + d * R + V(0, y, 0) for R, y in pr]); bot.append([o + d * R + V(0, y, 0) for R, y in ((1.45, tT + .5), (1.5, tT + .3), (1.5, tT + .1), (1.48, tT - .1), (1.5, tT - .22 - l * .5), (1.5, tT - .25 - l * .97))])
H.sheet(top, bot, kind='roof', mat=(T['PLASTER'], PINK), weak=False, area=1.4, sub=4, sg=None, m=1.8)
CH, C0, CR_ = 4.7, tT + .42, 1.95; ns, nr_ = 10, 6
for j in range(nr_):
    t0, t1 = j / nr_, (j + 1) / nr_; n = ns; ph = 0
    for i in range(n):
        a0, a1 = 2 * math.pi * (i + ph) / n, 2 * math.pi * (i + 1 + ph) / n; R0, R1 = CR_ * (1 - t0) + .06, CR_ * (1 - t1) + .06; y0, y1 = C0 + CH * t0, C0 + CH * t1; p = lambda a, R, y: V(TX + math.sin(a) * R, y, TZ + math.cos(a) * R); th_ = min(.12, R1 * .5); lip = .035
        ou, inn = [p(a0, R0 + lip, y0), p(a1, R0 + lip, y0), p(a1, R1, y1), p(a0, R1, y1)], [p(a0, R0 - th_, y0), p(a1, R0 - th_, y0), p(a1, max(.02, R1 - th_), y1), p(a0, max(.02, R1 - th_), y1)]
        P = [[ou, 'o'], [inn[::-1], 'i']] + [[[ou[k], inn[k], inn[(k + 1) % 4], ou[(k + 1) % 4]], 'l' if k == 0 else 'sd'] for k in range(4)]; am = (a0 + a1) / 2
        uv = lambda v, nn, am=am: ((v - V(TX, 0, TZ)).dot(V(math.cos(am), 0, -math.sin(am))) / 1.25 + .5, -v[1] / 1.25); wf = (T['SHING'], mul((1, .95, .9), r.uniform(.88, 1.08)), uv)
        H.piece(P, 'roof', {'*': wf, 'l': (T['SPLIT'], (.8, .7, .6), plane(.9))}, CRUMB, sv=.012, nmax=5, nmin=2, hide=('i', 'sd'), stretch=1, col=True)
tip = V(TX, C0 + CH, TZ); H.lathe([(.05, -.35), (.3, -.3), (.36, -.08), (.24, .14), (0, .26)], 8, lambda v: v + tip, 'trim', (T['PLASTER'], ICING, None), weak=True, groups=2); H.lathe([(0, -.2), (.2, -.1), (.24, .04), (.14, .2), (0, .22)], 8, lambda v: v + tip + V(0, .4, 0), 'trim', (T['PLAIN'], hexc('d0182c'), None), weak=True, groups=2); tube(H, tip + V(0, .56, 0), tip + V(.16, 1.0, .05), .03, .02, tile='GREEN', c=W1, seg=4)
# ---------------- the roof: chocolate rafters, wafer tiles
HA = ('-x', '+x', '-y', '+y', '-z', '+z', 'edge')
for side, F in ((1, RR), (-1, RL)):
    n = 9
    for i in range(n + 1):
        x = -Z + .14 + (2 * Z - .28) * i / n; z = -x if side > 0 else x; P = box(x - .07, -oh + .08, -.02, x + .07, LS - .02, .13)
        if side < 0 and z > 1.45: P = clip(P, V(0, -1, 0), -1.9, 'edge')
        if P: H.piece(P, 'post', {'*': (T['GREEN'], W1, strip(r, 1, 0, x - .07, x + .07, 1.6))}, (T['GREEN'], (.8, .7, .7), plane(1)), fr=F, seg=1.7, axis=1, sv=.012, nmax=3, hide=('-x', '+x', '+y', '+z', 'edge') if i not in (0, n) else ('+y', '+z', 'edge'))
    m = 8; h = (LS + oh) / m
    for j in range(m):
        k = 8 if j % 2 else 9; w = 2 * Z / k
        for i in range(k):
            x0, x1, a, b = -Z + w * i, -Z + w * (i + 1), -oh + h * j, -oh + h * (j + 1); zc = (-(x0 + x1) / 2) * side; pc_ = F(V((x0 + x1) / 2, (a + b) / 2, .1))
            if side < 0 and intower(pc_[0], pc_[2], -.25) and pc_[1] < tT + .3: continue
            g = .015; sg_ = .16; ln = b - a + .02; e = r.uniform(-.02, .02); mx = (x0 + x1) / 2
            q = [V(x0 + g, a + sg_ + e, .135), V(x0 + g + w * .2, a + e, .135), V(x1 - g - w * .2, a + e, .135), V(x1 - g, a + sg_ + e, .135), V(x1 - g, b + .03, .135), V(x0 + g, b + .03, .135)]; P = prism(q, V(0, 0, .1)); lift = r.uniform(.05, .085); P = bump(P, lambda v: V(v[0], v[1], v[2] + lift * (b - v[1]) / h))
            rw = r.randrange(4); of = r.random(); fz = lambda p, nn, rw=rw, of=of, a=a, b=b: ((p[0]) / 2.6 + of, (rw + .08 + .84 * min(1, max(0, (b - p[1]) / (b - a + .03)))) / 4); v_ = mul((1, .96, .9), r.uniform(.78, 1.06)); role = {'*': (T['RED'], v_, fz)}
            cov = j >= 6; H.piece(P, 'roof', role, CRUMB, fr=F, axis=1, sv=.014, nmin=3, nmax=6, stretch=1, hide=(('a', 'b', 's') if cov else (('a',) if j and x0 > -D + .1 and x1 < D - .1 else ())), col=True)
H.piece(box(-.08, yR - .24, -Z + .06, .08, yR + .02, Z - .06), 'post', {'*': (T['WOOD'], W1, strip(r, 2, 1, yR - .2, yR, 1.6))}, seg=1.6, axis=2, sv=.012, nmax=3, hide=('-x', '+x', '-y', '+y'))
# striped candy along the gables, piped lace under it, gumdrops riding on top
def roofp(side, up, z, o=0.): return (RR if side > 0 else RL)(V(-z * side, up, o))
for f in (1, -1):
    for side in (1, -1):
        s0 = -oh; s1 = LS + .05
        if f > 0 and side < 0: s0 = 1.95
        a, b = roofp(side, s0, f * (Z + .02), .08), roofp(side, s1, f * (Z + .02), .08); piping(H, [a, b], .125, step=1.0, tile='CANDY', c=W1, seg=8, jit=.03, col=True); fringe(H, [a - V(0, .1, 0), b - V(0, .1, 0)], lambda p: V(0, 0, f), .08, .34, th=.07, step=.16, wid=(.45, .55), area=.3, back=.06, sg=None)
        n = round((s1 - s0) / .72)
        for i in range(n): p = roofp(side, s0 + (s1 - s0) * (i + .5) / n, f * (Z - .02), .25); gumdrop(H, (0, 0, 0), .13, GUM[(i + (side > 0) * 3) % 6], fr=turn((0, 0, 0), roll=-side * .75, then=lambda v, p=p: v + p), seg=6)
    mint(H, (0, yR - .32, f * (Z + .12)), (0, 0, f), .42, seg=12, th=.16)
for i in range(9):
    z = -Z + .5 + (2 * Z - 1) * i / 8; gumdrop(H, (0, yR + .36, z), .17 if i % 2 else .22, GUM[i % 6], seg=7)
e0 = roofp(1, -oh, 0, .1); fringe(H, [(e0[0], e0[1], -Z), (e0[0], e0[1], Z)], lambda p: V(1, 0, 0), .1, .5, th=.13, area=.4, back=.16); e1 = roofp(-1, -oh, 0, .1); fringe(H, [(e1[0], e1[1], -Z), (e1[0], e1[1], 1.55)], lambda p: V(-1, 0, 0), .1, .5, th=.13, area=.4, back=.16)
# ---------------- the thick icing over the ridge: runs down both slopes in fingers, the wafers show under it
Zr = Z + .1; cols = [(-Zr, 0), (-Zr + .06, 0), (-Zr + .2, 0)]; z = -Zr + .22; fing = []
while z < Zr - .5: w = r.uniform(.24, .36); w = min(w, (Zr - .2 - z) / 2); fing.append((z + w, w)); z += 2 * w + r.uniform(.03, .16)
lens = {s: [r.choice((r.uniform(.35, .8), r.uniform(.8, 1.5), r.uniform(1.3, 2.1))) for _ in fing] for s in (1, -1)}; zs = [-Zr, -Zr + .05, -Zr + .18]
for c, w in fing: zs += [c - w, c - w * .8, c, c + w * .8, c + w]
zs += [Zr - .18, Zr - .05, Zr]; zs = sorted(set(round(v, 3) for v in zs)); nz = Noise(31)
def runlen(side, z):
    L = 2.35 + .22 * nz(z * 1.3, side * 4)
    for (c, w), l in zip(fing, lens[side]):
        if abs(z - c) < w * .999: L += l * (1 - (abs(z - c) / w) ** 4) ** .5
    return min(L, LS + oh - .15)
def melt(x, y, z): return max(0, 1 - math.hypot((x - 1.55) / 1.0, (z + 1.35) / .9))
QS = [-1, -.985, -.93, -.82, -.66, -.5, -.34, -.17, -.05, 0]; QS += [-q for q in QS[-2::-1]]; top, bot = [], []
for q in QS:
    a, b = [], []
    for z in zs:
        side = 1 if q >= 0 else -1; L = runlen(side, z); s = abs(q) * L; o = .27; k = min(1, s / .4); nx, ny = side * sn * k, 1 - (1 - cs) * k; l = math.hypot(nx, ny); nx, ny = nx / l, ny / l; es = min(1, (L - s) / .28); ez = min(1, (Zr - abs(z)) / .3)
        e = math.sqrt(1 - (1 - es) ** 2) * math.sqrt(1 - (1 - ez) ** 2); p = V(side * (s * cs + sn * o * k), yR - s * sn + cs * o + .03 * (1 - k), z); hh = (.2 + .06 * nz(s * 1.2, z * 1.1) + .07 * (1 - min(1, abs(L - s - .3) / .5))) * e * max(.1, 1 - 1.1 * melt(p[0], 0, z)); d = .05 * (1 - ez) ** 2
        a.append(V(p[0] + nx * hh, p[1] + ny * hh - d, z)); b.append(V(p[0] - nx * .06, p[1] - ny * .06 - d, z))
    top.append(a); bot.append(b)
H.sheet(top, bot, mat=(T['PLASTER'], ICING), area=1.3, sub=5, under=lambda i, j: j < 2 or j >= len(zs) - 3, uvf=lambda p: (p[2] / 2.4, -p[1] / 2.0 + (.4 if p[0] > 0 else 0)))
# ---------------- the chimney of fudge, a cinnamon pot, a ring of peppermint
cx0, cx1, cz0, cz1 = 1.1, 2.0, -1.8, -.95; bricks(H, cx0, cx1, cz0, cz1, fb - .1, 10.2, tile='STONE', m=1.2, proud=0); H.piece(bevel(box(cx0 - .12, 10.2, cz0 - .12, cx1 + .12, 10.42, cz1 + .12), .05, 'all'), 'chimney', {'*': (T['WOOD'], W1, lambda p, n: ((p[0] + p[2]) / 1.4, (.05 + .15 * (p[1] - 10.2) / .22)))}, sv=.02, nmax=5, stretch=1)
fringe(H, [(cx0 - .1, 10.4, cz1 + .1), (cx1 + .1, 10.4, cz1 + .1), (cx1 + .1, 10.4, cz0 - .1), (cx0 - .1, 10.4, cz0 - .1), (cx0 - .1, 10.4, cz1 + .1)], lambda p: V(p[0] - 1.55, 0, p[2] + 1.375).normalized(), .1, .5, th=.12, area=.3, back=.3, step=.12, lift=.12, closed=True, sg=None)
for dx, dz, h in ((-.18, .1, .55), (.17, .16, .42), (.06, -.18, .66)): tube(H, (1.55 + dx, 10.38, -1.375 + dz), (1.55 + dx * 1.3, 10.4 + h, -1.375 + dz * 1.4), .12, .12, tile='GREEN', c=W1, seg=7, groups=1, m=.9, cap=True)
mint(H, (1.55, 9.75, cz1 + .02), (0, 0, 1), .3, seg=10)
# ---------------- the porch: candy pillars, a slab of gingerbread bent under its icing
px0, px1, pz, ph = -1.02, .86, 4.75, 3.02; pc = (px0 + px1) / 2
floorboards(H, px0, px1, D + .1, pz, fb - .03, row=.4, top_hidden=False, c=(1.05, 1, 1), seg=1.2)
H.piece(bevel(box(px0 - .08, -.1, D + .12, px1 + .08, fb - .1, pz + .05), .05, 'all'), 'found', {'*': (T['STONE'], W1, plane(1.5))}, (T['STONE'], (.8, .8, .85), plane(.8)), seg=.9, axis=0, sv=.05, nmax=5, anchor=True, stretch=1, hide=('-y', '-z'), col=True)
for x in (px0 + .2, px1 - .2): pillar(H, x, pz - .2, fb - .03, ph + .06, .17); gumdrop(H, (x, fb - .03, pz + .06), .1, seg=6)
arc = lambda t: V(pc + (px1 - px0 + .5) / 2 * math.sin(t) / math.sin(.8), ph + .05 + 1.15 * (math.cos(t) - math.cos(.8)) / (1 - math.cos(.8)) * .62, 0); na = 6; A = [arc(-.8 + 1.6 * i / na) for i in range(na + 1)]
for a, b in zip(A, A[1:]):
    n = V(-(b[1] - a[1]), b[0] - a[0], 0).normalized() * .13
    for z0, z1 in ((D - .02, 4.05), (4.06, pz + .18)): H.piece(prism([V(v[0], v[1], z0) for v in (a, b, b + n, a + n)], V(0, 0, z1 - z0)), 'roof', {'*': (T['BRICK'], (1, .95, .9), plane(1.5))}, CRUMB, sv=.012, nmin=3, nmax=5, stretch=1, axis=2, col=True)
B = [a + V(0, .13, pz + .2) for a in A]; piping(H, [b + V(0, -.09, .06) for b in B], .105, step=.5, tile='CANDYG', c=W1, seg=7, jit=.03)
H.piece(prism([V(v[0], v[1], pz - .28) for v in [A[0] + V(.12, 0, 0), A[-1] - V(.12, 0, 0)] + A[-2:0:-1]], V(0, 0, .1)), 'roof', {'*': (T['BRICK'], W1, plane(1.5))}, CRUMB, sv=.02, seg=.8, axis=0, stretch=1); mint(H, (pc, ph + .4, pz - .16), (0, 0, 1), .25, tile='LOLLI', seg=10)
top, bot = [], []; ts = [-.86, -.84, -.74, -.5, -.25, 0, .25, .5, .74, .84, .86]; zz = [D - .02, D + .3, D + .8, D + 1.3, pz - .05, pz + .14, pz + .2, pz + .21]; nz = Noise(77)
for i, t in enumerate(ts):
    p = arc(t); t2 = max(-.8, min(.8, t)); n = V(math.sin(t2) * .8, 1, 0).normalized(); a, b = [], []
    for j, z in enumerate(zz): ex, ez = min(1, (.86 - abs(t)) / .2), min(1, (zz[-1] - z) / .3); e = math.sqrt(1 - (1 - ex) ** 2) * math.sqrt(1 - (1 - ez) ** 2); q = p + n * .13; hh = (.2 + .05 * nz(t * 5, z)) * e; a.append(V(q[0] + n[0] * hh, q[1] + n[1] * hh - .03 * (1 - e), z)); b.append(V(q[0], q[1] - .03 * (1 - e) - .01, z))
    top.append(a); bot.append(b)
H.sheet(top, bot, mat=(T['PLASTER'], ICING), area=.7, sub=4, under=lambda i, j: i < 1 or i > 8 or j > 5, m=2.2)
for s, x in ((-1, A[0][0]), (1, A[-1][0])): fringe(H, [(x + s * .05, A[0][1] + .12, D + .1), (x + s * .05, A[0][1] + .12, pz + .2)], lambda p, s=s: V(s, 0, 0), .08, .34, th=.09, area=.3, back=.05, sg=None)
d0, d1, e0, e1 = door; H.piece(box(d0, e0, -.09, d1, e1, -.02), 'door', {'+z': (T['DOOR'], (1.25, 1.15, 1.15), fit(0, 1, d0, d1, e0, e1, 1)), '-z': (T['DOOR'], W1, fit(0, 1, d0, d1, e0, e1, 1)), '*': (T['WOOD'], W1, plane(1.5))}, (T['WOOD'], W1, plane(1)), fr=FRONT, weak=True, axis=1, sv=.02, nmin=6, nmax=8, hide=('-z', '-x', '+x', '-y', '+y'), stretch=1)
piping(H, [FRONT(V(*v, .08)) for v in ((d0 - .09, e0), (d0 - .09, e1 + .08), (d1 + .09, e1 + .08), (d1 + .09, e0))], .11, step=.6, tile='CANDY', c=W1, seg=7, jit=.03)
gumdrop(H, (0, 0, 0), .1, GUM[0], fr=turn((0, 0, 0), pitch=1.4, then=lambda v: FRONT(v + V(d1 - .13, 1.72, -.02))), seg=7)
for x in (d0 - .24, d1 + .24): H.lathe([(0, -.16), (.1, -.08), (.12, .04), (.06, .18), (0, .2)], 6, lambda v, x=x: FRONT(v + V(x, 2.2, .2)), 'trim', (T['GLOW'], hexc('ffb838'), None), weak=True, groups=1, phase=0); H.lamps.append(((x, 2.2, D + .6), .9, 1.2, None))
for i in range(3):   # steps: chocolate bars
    y = (fb - .03) * (3 - i) / 4; z = pz + .34 * i; board(H, pc - .85, -.05, z + .02, pc + .85, y, z + .4, tile='WOOD', c=(1.1, 1.05, 1.05), kind='floor', weak=False, axis=0, seg=.6, rot=r.uniform(-.015, .015), hide=('-y',), allb=True, sv=.02, anchor=True, bev=.05); H.cap(pc - .83, pc - r.uniform(.25, .5), z + .06, z + .38, y, .07, seed=i, over=.0, r=.09, step=.4, sub=2)
# ---------------- the garden
gum = lambda x, z, s, c: (H.lathe([(s * .98, -.05), (s, s * .3), (s * .82, s * .85), (s * .4, s * 1.12), (0, s * 1.18)], 9, at(x, 0, z, r.random() * 6), 'trim', (T['FIR'], hexc(c), ringuv(max(2, round(s * 5)), 1.1)), weak=True, anchor=True, groups=3, core=(T['FIR'], mul(hexc(c), .8), plane(.8)), squash=(1.08, .95)))
for x, z, s, c in ((1.55, 4.05, .48, '3fae4a'), (2.35, 4.2, .56, 'e8283a'), (3.2, 3.95, .44, 'ffb52e'), (-4.75, 3.5, .5, 'a04ac0'), (-4.3, 4.6, .46, 'ffb52e'), (-3.35, 5.0, .58, '3fae4a'), (-2.35, 5.05, .44, 'f0702a'), (3.75, -1.0, .5, 'e8283a'), (3.7, .2, .42, 'a04ac0'), (-3.75, -1.6, .55, 'f0702a'), (-1.9, -4.1, .5, 'e8283a'), (-.4, -4.15, .42, 'ffb52e')): gum(x, z, s, c)
cane(H, pc - 1.35, 5.75, 2.3, yaw=math.pi, lean=-.12); cane(H, pc + 1.35, 5.75, 2.15, lean=.14); cane(H, 4.1, 2.0, 1.7, yaw=.6, r=.1, hook=.32, tile='CANDYG'); cane(H, -4.6, -.6, 1.6, yaw=2.4, r=.1, hook=.32, tile='CANDYG', lean=-.1)
lolly(H, 1.75, 4.95, 1.5, .46, .1, .1); lolly(H, 3.45, 4.75, 1.05, .36, -.08, -.1, 'RUG'); lolly(H, -4.05, 5.35, 1.35, .42, -.12, -.3, 'RUG'); cookieman(H, 2.6, 5.55, 1.0, .25, lean=.06); cookieman(H, -2.55, 5.95, .92, -.2, bitten=True, wave=0, lean=.12); lolly(H, 4.0, 3.3, 1.7, .48, .1, .7); lolly(H, 3.9, -2.4, 1.3, .42, .1, 1.4, 'RUG')
for i, (x, z) in enumerate(((-1.62, 6.55), (.9, 6.75), (-2.0, 7.2))): mint(H, (x, .02, z), (0, 1, 0), .24, seg=9, th=.14)
top, bot = [], []; nq = 44
def foot(q):
    c, s = math.cos(q), math.sin(q); k = min((W + .1) / max(1e-6, abs(c)), (D + .1) / max(1e-6, abs(s))); x, z = c * k, s * k
    if x < 0 and z > 0:
        t = 0
        while intower(c * (k + t), s * (k + t), .28): t += .05
        x, z = c * (k + t), s * (k + t)
    return x, z
for i in range(nq + 1):
    q = 2 * math.pi * (i % nq) / nq; a, b = [], []; x, z = foot(q); l = math.hypot(x, z); porch = max(0, 1 - abs(x - pc) / 2.0) if z > 3 else 0; far = (1.6 + .35 * nz(math.cos(q) * 3, math.sin(q) * 3)) + 1.7 * min(1, porch * 2.5); gap = min(1, max(0, abs(x - pc) - .75) / .8) if z > 3 else 1
    for t in (0, .3, .62, .88, 1): X, Z_ = x + x / l * far * t, z + z / l * far * t; h = (.4 + .13 * nz(X * 1.2, Z_ * 1.2)) * (1 - t * t) ** 1.3 * (.1 + .9 * gap) + (0 if t < 1 else -.02); a.append(V(X, h, Z_)); b.append(V(X, -.05, Z_))
    top.append(a); bot.append(b)
H.sheet(top, bot, area=2.4, sub=4, anchor=True)
# ---------------- the rooms: a table laid with cake, a frosted tree, gumdrop seats, a peppermint rug, a bed of marshmallow
def cake(x, y, z, s=1., c=PINK):
    for R, y0, h, cc in ((.34, 0, .2, c), (.24, .2, .17, ICING), (.14, .37, .14, c)): H.lathe([(R * s, y0 * s), (R * s, (y0 + h) * s)], 9, at(x, y, z), 'trim', (T['PLASTER'], cc, None), weak=True, groups=1, hid=True, core=CRUMB)
    gumdrop(H, (x, y + .5 * s, z), .06 * s, GUM[0], hid=True, seg=5)
rug(H, .9, fb, 1.4, 1.9, 1.9); xmastree(H, 2.1, fb, 2.3, 2.1, .72); present(H, 1.3, fb, 2.5, .4, .4); present(H, 2.3, fb, 1.5, .34, .2, hexc('2f7a4a'), hexc('e0d0b0')); armchair(H, .2, fb, 1.9, 1.2, hexc('c03a5a')); table(H, -.2, fb, -1.3, 1.7, .95); cake(-.2, fb + .76, -1.3, 1.2)
for x, z in ((-.8, -.45), (.4, -.5), (-.75, -2.2), (.35, -2.2)): gumdrop(H, (x, fb, z), .27, hid=True, seg=8)
block(H, -1.2, fb, -3.0, .6, fb + .95, -2.6, 'WOOD', W1, nmax=5, m=1.2); cake(-.8, fb + .95, -2.8, .7, ICING); block(H, -2.5, fb, 2.3, -1.9, fb + 1.6, 3.2, 'WOOD', W1, nmax=5, m=1.2); armchair(H, -3.2, fb, 2.9, 2.4, hexc('3a8a5a'))
for x in (-.9, .9): block(H, x - .06, fb, .3, x + .06, y2 - .27, .42, 'CANDY', W1, bev=0, kind='post', weak=False, nmax=3)
F = at(1.6, y2, 1.6); p = H._part('trim', True, False); block(H, -.75, .05, -1.05, .75, .4, 1.05, 'WOOD', W1, F, part=p, m=1.4); block(H, -.7, .4, -1.0, .7, .66, 1.0, 'PLAIN', hexc('ffd8e0'), F, part=p, core=(T['PLAIN'], hexc('fff4f4'), plane(1))); block(H, -.5, .66, -.95, .5, .84, -.55, 'PLAIN', hexc('fff4f4'), F, part=p, nmax=2); block(H, -.8, 0, -1.17, .8, 1.2, -1.05, 'BRICK', W1, F, part=p, m=1.4)
rug(H, -.4, y2, .4, 1.5, 1.5); block(H, 1.4, y2, -3.0, 2.5, y2 + 1.8, -2.5, 'WOOD', W1, nmax=6, m=1.2, sv=.1); armchair(H, -2.8, y2, 2.9, 2.6, hexc('a04a9a')); gumdrop(H, (-.9, y2, 1.8), .3, hid=True, seg=8); lamp(H, .55, y2, 2.4, .8); cake(-.5, y2, -2.4, 1.3, PINK); block(H, -1.4, yT, -.6, -.6, yT + .6, .2, 'BRICK', W1, nmax=4); present(H, .3, yT, .6, .5, .3); present(H, .1, yT, -1., .4, .8, hexc('d8a040'), hexc('b3202e'))
H.lamps += [((-.2, 2.6, -1.2), 1., 1.9, None), ((1., 2.4, 1.8), 1., 1.8, None), ((.3, 5.2, .5), .9, 2.0, None), ((-2.8, 2.4, 2.9), .9, 1.5, None), ((-2.8, 5.2, 2.9), .9, 1.5, None)]
# ---------------- soft and tired: bulges at the belt, sags in the ridge, the cone hangs over like a night cap
def warp(p):
    x, y, z = p; k = min(1, max(0, y / 5)); f = .95 + .07 * k + .025 * math.sin(min(1, y / 5.6) * math.pi * 2); x2, z2 = x * f, z * (.97 + .04 * k); s = min(1, max(0, (y - 4.8) / 1.2)); t = min(1, max(0, abs(x) - .6) / 3); w = 1 - min(1, max(0, (TR + .75 - math.hypot(x - TX, z - TZ)) / .4)) if y > tT - .9 else 1
    sag = .16 * math.sin(math.pi * t) * s * w; rid = .2 * (1 - (z / 4) ** 2) * min(1, max(0, (y - 6) / 3)) * w if abs(z) < 4 else 0; x2 += .03 * max(0, y - 1.5) * w + .04 * math.sin(y * 1.0 + .6)
    if y > .5 and math.hypot(x - TX, z - TZ) < 2.6 and x < -1.2 and z > 1.: x2 -= .035 * max(0, y - 1.5) * (1 - w if y > tT - .9 else 0)
    u = max(0, y - tT - .5)
    if w < 1 and u > 0: c = (1 - w) * u * u; x2 -= .055 * c; z2 += .016 * c; y -= .017 * c * 1.6
    return V(x2, y - sag - rid + .02 * math.sin(x * 1.7 + z * .9) * k, z2)
H.warp = warp
if __name__ == '__main__': build(H, os.path.join(ROOT, 'pieces', 'houses', 'ginger'))
