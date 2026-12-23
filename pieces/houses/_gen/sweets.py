# What a house of sweets is made of: biscuits on an icing bed, piped icing, drips, candy canes, gumdrops, lollipops, peppermints, sugar windows.
# The sheet is pieces/houses/_rt/sheet_ginger.webp, so the tile names of frac.py mean: RED wafer, CREAM piped icing, WOOD chocolate, GREEN cinnamon, BRICK gingerbread, SHING waffle, PLASTER smooth icing, RUG peppermint, FIR sugar crust, SPLIT biscuit crumb, STONE fudge bricks
from parts import *
CRUMB = (T['SPLIT'], W1, plane(.9)); ICING = (1, .98, .95); PINK = hexc('ff9fb8'); GUM = [hexc(c) for c in ('e8283a', '3fae4a', 'ffb52e', 'f0702a', 'a04ac0', 'ff7aa0')]
def ringuv(k, m, off=0.):
    f = lambda j, seg, y: (j / seg * k + off, y / m + off); f.ring = 1; return f
def ropeuv(row, m, off):
    f = lambda j, seg, y: (y / m + off, (row + .1 + .8 * abs(2 * (j % seg) / seg - 1)) / 4); f.ring = 1; return f
def along(a, b):
    a, b = V(*a), V(*b); d = (b - a).normalized(); u = d.cross(V(0, 0, 1) if abs(d[2]) < .8 else V(1, 0, 0)).normalized(); return frame(a, u, d, u.cross(d)), (b - a).length
def tube(H, a, b, r0, r1=None, tile='CREAM', c=ICING, seg=6, kind='trim', weak=True, m=None, part=None, groups=1, over=.02, col=False, anchor=False, hid=False, split=False, rings=1, cap=False):
    """a sausage from a to b: piped icing, a cinnamon stick, or striped candy"""
    F, L = along(a, b); r1 = r1 or r0; R = max(r0, r1); r = H.rng
    uv = ringuv(max(1, round(R * 6.3 / 1.0)), 1.0, r.random()) if tile.startswith('CANDY') else ropeuv(r.randrange(4), m or R * 9, r.random()); n = max(rings, groups); P = [(r0 + (r1 - r0) * i / n, -over + (L + 2 * over) * i / n) for i in range(n + 1)]
    return H.lathe(P, seg, F, kind, (T[tile], c, uv), weak=weak, groups=groups, part=part, core=(T['PLASTER'], ICING, plane(.8)) if tile != 'GREEN' else None, col=col, anchor=anchor, hid=hid, split=split, cap=cap)
def piping(H, pts, r=.08, step=.5, tile='CREAM', c=ICING, seg=5, closed=False, jit=.12, **k):
    """a piped line: one lump after the other, each its own piece"""
    pts = [V(*p) for p in pts]; pts = pts + pts[:1] if closed else pts
    for a, b in zip(pts, pts[1:]):
        n = max(1, round((b - a).length / step))
        for i in range(n): q = H.rng.uniform(1 - jit, 1 + jit); tube(H, a + (b - a) * (i / n), a + (b - a) * ((i + 1) / n), r * q, r * H.rng.uniform(1 - jit, 1 + jit), tile, c, seg, **k)
def fringe(H, pts, N, lo=.12, hi=.5, th=.1, step=.16, wid=(.3, .55), c=ICING, area=.35, lift=.06, closed=False, gap=None, back=.1, sg=None, kind='snow'):
    """icing hanging over an edge: a fat lip with drips. pts: the edge, N(p): outward"""
    r = H.rng; pts = [V(*p) for p in pts]; S = []
    for a, b in zip(pts, pts[1:]):
        n = max(1, round((b - a).length / step)); S += [a + (b - a) * (i / n) for i in range(n)]
    S.append(pts[-1]); ln = []; i = 0
    while i < len(S):
        w = max(3, round(r.uniform(*wid) / step)); h = r.uniform(lo, hi) if r.random() < .75 else hi * r.uniform(1, 1.35)
        for k in range(w): q = (k + .5) / w * 2 - 1; ln.append((lo * .35 + h * max(0, 1 - q ** 4) ** .8, max(0, 1 - q ** 4) ** .5))
        i += w
    ln = ln[:len(S)]; ln[-1] = ln[0] if closed else ln[-1]; top, bot = [], []
    for p, (l, f) in zip(S, ln):
        n = V(*N(p)); y = V(0, 1, 0); t = th * (.55 + .5 * f); top.append([p - n * back + y * lift * .7, p + n * t * .5 + y * lift, p + n * t - y * .03, p + n * t * .95 - y * l * .6, p + n * t * .35 - y * l]); bot.append([p - n * back, p - y * .02, p - y * .05, p - y * l * .6, p + n * t * .1 - y * l * .97])
    H.sheet(top, bot, kind=kind, mat=(T['PLASTER'], c), area=area, sub=3, sg=sg if closed else V(*N(S[len(S) // 2])) + V(0, .3, 0), m=1.6)
def gumdrop(H, p, r=.12, c=None, fr=ID, seg=6, kind='trim', anchor=False, hid=False):
    c = c or H.rng.choice(GUM); y = H.rng.random() * 6; a = at(0, 0, 0, y); F = lambda v: fr(a(v) + V(*p)); u = ringuv(max(1, round(r * 5)), .9, H.rng.random())
    H.lathe([(r * .96, -.01), (r, r * .35), (r * .74, r * .95), (0, r * 1.18)], seg, F, kind, (T['FIR'], c, u), weak=True, groups=2 if r > .2 else 1, core=(T['FIR'], mul(c, .8), plane(.7)), anchor=anchor, hid=hid, cap=False)
def mint(H, p, N, R=.3, tile='RUG', c=W1, th=.12, seg=11, up=(0, 1, 0), both=False, kind='trim', core=None, spin=None):
    """a flat round sweet, its face towards N"""
    n = V(*N).normalized(); u = V(*up).cross(n).normalized() if abs(n[1]) < .9 else V(1, 0, 0); o = V(*p); q = H.rng.random() * 6 if spin is None else spin; cq, sq = math.cos(q), math.sin(q); F = frame(o, u, n, u.cross(n)); k = .47 / R
    uv = lambda v, nn: (.5 + (v[0] * cq - v[2] * sq) * k, .5 + (v[0] * sq + v[2] * cq) * k); pr = [(0, -th * .6), (R * .8, -th * .5), (R, 0), (R * .8, th * .5), (0, th * .6)] if both else [(R * .9, 0), (R, th * .45), (R * .82, th * .9), (0, th * 1.1)]
    H.lathe(pr, seg, F, kind, (T[tile], c, uv), weak=True, groups=2, core=core or (T['PLAIN'], hexc('f4e4e4'), plane(1)), cap=False, split=False)
def lolly(H, x, z, h, R, lean=0., yaw=0., tile='LOLLI', c=W1):
    top = V(x + lean, h, z); tube(H, (x, -.1, z), top, .045, tile='PLASTER', seg=5, weak=True, anchor=True, m=2); n = (math.sin(yaw), 0, math.cos(yaw)); mint(H, top + V(0, R * .85, 0), n, R, tile, c, th=.2, seg=12, both=True)
    H.piece(prism([V(0, 0, 0), V(-.16, .09, 0), V(-.18, -.07, 0)], V(0, 0, .04)), 'trim', (T['PLAIN'], hexc('d0202c'), plane(1)), fr=at(top[0], top[1] - .06, top[2] + .05, yaw), weak=True, nmax=1); H.piece(prism([V(0, 0, 0), V(.18, -.07, 0), V(.16, .09, 0)], V(0, 0, .04)), 'trim', (T['PLAIN'], hexc('d0202c'), plane(1)), fr=at(top[0], top[1] - .06, top[2] + .05, yaw), weak=True, nmax=1)
def cane(H, x, z, h, r=.13, hook=.42, yaw=0., tile='CANDY', lean=0., seg=7, anchor=True, y0=-.1):
    """a candy cane stuck in the snow; the stripes run through all its lengths"""
    c, s = math.cos(yaw), math.sin(yaw); P = [V(x, y0, z)] + [V(x + lean * k / 3, y0 + (h - hook) * k / 3, z) for k in (1, 2, 3)]; o = P[-1]; P += [o + V((hook - hook * math.cos(a)) * c, hook * math.sin(a), -(hook - hook * math.cos(a)) * s) for a in [math.pi * i / 5 * 1.08 for i in range(1, 6)]]; w = 0; pi = H._part('trim', True, False)
    for a, b in zip(P, P[1:]):
        F, L = along(a, b); w_ = w; uv = lambda j, sg, y, w_=w_: (j / sg, (w_ + y) / .9); uv.ring = 1; H.lathe([(r, -.015), (r, L + .015)], seg, F, 'trim', (T[tile], W1, uv), weak=True, groups=1, core=(T['PLAIN'], hexc('fff0ee'), plane(1)), anchor=anchor and w == 0, part=pi, cap=b is P[-1]); w += L
def cookieman(H, x, z, s=1., yaw=0., bitten=False, wave=1, lean=0.):
    """a gingerbread guard, flat, stuck in the snow"""
    F = turn((0, 0, 0), roll=lean, then=at(x, 0, z, yaw)); p = H._part('trim', True, False); G = (T['BRICK'], (1., .9, .86), plane(1.5)); th = .15 * s
    def caps(a, b, r0, r1, k, role=None):
        a, b = V(a[0] * s, a[1] * s, 0), V(b[0] * s, b[1] * s, 0); d = b - a; q = math.atan2(d[1], d[0]); n = 4
        P = [V(a[0] + math.cos(q + math.pi / 2 + math.pi * i / n) * r0 * s, a[1] + math.sin(q + math.pi / 2 + math.pi * i / n) * r0 * s, -th / 2 - k * .008) for i in range(n + 1)] + [V(b[0] + math.cos(q - math.pi / 2 + math.pi * i / n) * r1 * s, b[1] + math.sin(q - math.pi / 2 + math.pi * i / n) * r1 * s, -th / 2 - k * .008) for i in range(n + 1)]
        return bevel(prism(P, V(0, 0, th + k * .016)), .03)
    def put(P, n=4): H.piece(P, 'trim', {'*': G, 'bite': CRUMB}, CRUMB, fr=F, weak=True, nmax=n, nmin=2, sv=.012 * s ** 3, stretch=1, anchor=True, part=p)
    put(caps((0, .78), (0, 1.12), .3, .27, 2)); put(caps((-.16, .62), (-.24, .1), .17, .18, 0)); put(caps((.16, .62), (.24, .1), .17, .18, 0)); put(caps((.18, 1.12), (.62, 1.38 if wave else .92), .14, .15, 1)); put(caps((-.18, 1.12), (-.6, .86), .14, .15, 1))
    hd = caps((0, 1.66), (0, 1.7), .35, .35, 3)
    if bitten:
        for x0, x1, (nx, ny), h in ((-.4, -.12, (.5, 1), 1.52), (-.12, .13, (-.25, 1), 1.47), (.13, .4, (-.9, 1), 1.5)):
            n = V(nx, ny, 0).normalized(); m = V((x0 + x1) / 2 * s, h * s, 0); Q = cutby(hd, [(V(1, 0, 0), x1 * s), (V(-1, 0, 0), -x0 * s)]); Q = Q and clip(Q, n, n.dot(m), 'bite')
            if Q: put(Q, 2)
    else:
        put(hd, 5); f = th / 2 + .03
        for e in (-1, 1): gumdrop(H, (0, 0, 0), .055 * s, hexc('2a1a20'), fr=turn((0, 0, 0), pitch=1.57, then=lambda v, e=e: F(v + V(e * .13 * s, 1.76 * s, f))), seg=5)
        piping(H, [F(V(math.sin(a) * .2 * s, (1.72 - math.cos(a) * .2) * s, f)) for a in (-1., -.35, .35, 1.)], .025 * s, step=9, seg=4)
    for i, y in enumerate((.72, .92, 1.14)): gumdrop(H, (0, 0, 0), .06 * s, GUM[i], fr=turn((0, 0, 0), pitch=1.57, then=lambda v, y=y: F(v + V(0, y * s, th / 2 + .015))), seg=5)
    for a, b in (((-.4, .2), (-.08, .24)), ((.08, .24), (.4, .2)), ((-.56, 1.0), (-.48, .74)), ((.5, 1.46 if wave else 1.06), (.6, 1.22 if wave else .8))): piping(H, [F(V(a[0] * s, a[1] * s, th / 2 + .02)), F(V((a[0] + b[0]) / 2 * s, (a[1] + b[1]) / 2 * s + .04, th / 2 + .02)), F(V(b[0] * s, b[1] * s, th / 2 + .02))], .028 * s, step=9, seg=4)
def pillar(H, x, z, y0, y1, r=.17, tile='CANDY', seg=9, kind='post', foot=True):
    n = max(2, round((y1 - y0) / .8)); pi = H._part(kind, False, True); u = ringuv(1, .95)
    H.lathe([(r * (1.06 if i in (0, n) else 1 - .05 * math.sin(i * 2.1)), y0 + (y1 - y0) * i / n) for i in range(n + 1)], seg, lambda v: V(v[0] + x, v[1], v[2] + z), kind, (T[tile], W1, u), groups=n, split=True, core=(T['PLAIN'], hexc('fff0ee'), plane(1)), part=pi, cap=False)
    if foot:
        for y in (y0 + .07, y1 - .07): H.lathe([(r * 1.25, y - .09), (r * 1.6, y), (r * 1.25, y + .09)], 8, lambda v: V(v[0] + x, v[1], v[2] + z), 'trim', (T['PLASTER'], ICING, None), weak=True, groups=1)
def biscuits(H, fr, a0, a1, y0, y1, holes=(), planes=(), row=.55, seg=(.75, 1.2), tile='BRICK', c=(.86, .77, .76), gap=.085, wonk=.018, z=(-.05, .06), one=False, odd=.07):
    """the outer wall: fat bevelled biscuits, none quite straight; the icing bed shows between them"""
    r = H.rng; n = max(1, round((y1 - y0) / row)); h = (y1 - y0) / n; HD = ('-x', '+x', '-y', '+y', '-z', 'edge')
    up = lambda y: y0 + h * math.ceil((y - y0) / h - 1e-6) if (-(y - y0)) % h < .2 else y
    dn = lambda y: y0 + h * math.floor((y - y0) / h + 1e-6) if (y - y0) % h < .2 else y
    holes = [(q[0], q[1], dn(q[2]), up(q[3])) for q in holes]   # no slivers over and under a window: the icing fills them
    for i in range(n):
        for x0, x1, b, t in spans(a0, a1, y0 + i * h, y0 + (i + 1) * h, holes):
            m = 1 if one else max(1, round((x1 - x0) / r.uniform(*seg))); w = [r.uniform(.8, 1.2) for _ in range(m)]; s = sum(w); x = x0
            for q in w:
                L = (x1 - x0) * q / s; g = gap / 2; e = r.uniform(-.008, .02); P = bevel(box(x + g, b + g, z[0], x + L - g, t - g, z[1] + e), .035); cx, cy = x + L / 2, (b + t) / 2; k = r.uniform(-wonk, wonk) / max(.6, L); tp = r.uniform(-.05, .05)
                P = bump(P, lambda v: V(cx + (v[0] - cx) * (1 + tp * (v[1] - cy)), v[1] + (v[0] - cx) * k, v[2])); P = cutby(P, planes); x += L
                if not P: continue
                f = r.uniform(.8, 1.1); cc = mul(c, f); cc = (cc[0], cc[1] * r.uniform(.94, 1.05), cc[2]); tl = tile; ou, ov = r.random(), r.random()
                if r.random() < odd: tl, cc = r.choice((('WOOD', (1.0, .95, .95)), ('SHING', (.95, .9, .9)), ('BRICK', (.62, .5, .5))))
                uv = (lambda p, nn, ou=ou, ov=ov: (p[0] / 1.5 + ou, -p[1] / 1.5 + ov)) if tl != 'WOOD' else fit(0, 1, cx - L / 2, cx + L / 2, b, t, .9)
                if tl == 'WOOD': u0 = r.randrange(4); uv = lambda p, nn, u0=u0, b=b, t=t: (p[0] / 1.5, (u0 + .06 + .88 * (t - p[1]) / (t - b)) / 4)
                H.piece(P, 'trim', {'*': (T[tl], cc, uv)}, CRUMB if tl != 'WOOD' else (T['WOOD'], (.7, .6, .6), plane(1)), fr=fr, weak=True, axis=0, sv=.007, nmax=5, hide=HD, stretch=1)
def bed(H, fr, a0, a1, y0, y1, holes=(), planes=(), split=(), paper=(('PAPER', W1),), size=(1.15, 1.25), z=(-.2, .012), c=ICING):
    """the slab behind the biscuits: icing outside, paper inside. It carries the house"""
    lv = [y0] + [y for y in split if y0 < y < y1] + [y1]
    for li, (b, e) in enumerate(zip(lv, lv[1:])):
        for x0, x1, p, q in spans(a0, a1, b, e, holes):
            nx, ny = max(1, round((x1 - x0) / size[0])), max(1, round((q - p) / size[1])); tl, cc = paper[min(li, len(paper) - 1)]
            for i in range(nx):
                for j in range(ny):
                    P = cutby(box(x0 + (x1 - x0) * i / nx, p + (q - p) * j / ny, z[0], x0 + (x1 - x0) * (i + 1) / nx, p + (q - p) * (j + 1) / ny, z[1]), planes)
                    if P: H.piece(P, 'wall', {'-z': (T[tl], cc, plane(1.5)), '+z': (T['PLASTER'], mul(c, 1.), plane(1.3)), '*': CRUMB}, CRUMB, fr=fr, axis=0, sv=.012, nmin=3, nmax=6, hide=('-x', '+x', '-y', '+y', '-z', 'edge'), stretch=1, col=True)
def ooze(H, fr, a0, a1, y0, y1, n, holes=(), row=.52, top=None):
    """icing squeezed out of the joints"""
    r = H.rng; m = max(1, round((y1 - y0) / row)); h = (y1 - y0) / m
    for _ in range(n):
        x, y = r.uniform(a0 + .1, a1 - .1), y0 + h * r.randrange(1, m)
        if any(q[0] - .25 < x < q[1] + .25 and q[2] - .25 < y < q[3] + .3 for q in holes) or (top and y > top(x) - .3): continue
        l = r.uniform(.14, .4); w = r.uniform(.05, .085); H.lathe([(0, -l), (w, -l * .72), (w * .7, -l * .3), (w * 1.3, .02), (0, .06)], 5, lambda v, x=x, y=y: fr(V(v[0] + x, v[1] + y, v[2] * .8 + .055)), 'trim', (T['PLASTER'], ICING, None), weak=True, groups=1, cap=False)
def pane(H, fr, x0, x1, y0, y1, arch=.0, tile='WINTREE', r_=.075, sill=True, gum=True, lamp=.9, bars=1, trim=ICING, deep=-.06, hood=False, n=4, drip=True, bartile='WOOD'):
    """a window of boiled sugar: arched pane, chocolate bars, a piped frame, a sill with icing on it"""
    r = H.rng; m, w = (x0 + x1) / 2, (x1 - x0) / 2; yb = y1 - arch; A = [V(m + w * math.cos(math.pi * i / n), yb + arch * math.sin(math.pi * i / n), 0) for i in range(n + 1)] if arch else [V(x1, y1, 0), V(x0, y1, 0)]
    out = [V(x0, y0, 0), V(x1, y0, 0)] + A; P = prism([V(v[0], v[1], deep - .03) for v in out], V(0, 0, .03)); mid = (y0 + y1) / 2; gl = (T['GLASS'], W1, plane(1)); u = fit(0, 1, x0, x1, y0, y1)
    P = [[vs, 'f' if all(v[2] > deep - .001 for v in vs) else 'h'] for vs, _ in P]; H.piece(P, 'glass', {'f': (T[tile], W1, u), 'h': (T[tile], (.6, .5, .4), u)}, (T['PLAIN'], hexc('ff9a28'), plane(1)), fr=fr, weak=True, sv=.004, nmin=6, nmax=11, stretch=1, hide=('h',))
    for i in range(len(A) - 1 if arch else 0):   # the biscuit over the arch
        a, b = A[i], A[i + 1]
        if y1 + .02 - max(a[1], b[1]) > .015 or abs(a[1] - b[1]) > .02: q = [b, a, V(a[0], y1 + .02, 0), V(b[0], y1 + .02, 0)]; H.piece(prism([V(v[0], v[1], -.16) for v in q], V(0, 0, .2)), 'trim', {'*': (T['BRICK'], (.9, .85, .85), plane(1.5))}, CRUMB, fr=fr, weak=True, nmax=2, hide=('a',))
    c = CR; bt = dict(fr=fr, tile=bartile, c=W1, bev=.01, seg=None, nmax=2)
    for i in range(1, bars + 1): x = x0 + (x1 - x0) * i / (bars + 1); board(H, x - .03, y0, deep, x + .03, y1 - arch * (0 if abs(x - m) < .1 else .3), deep + .05, **bt)
    y = y0 + (yb - y0) * .55 if arch else mid; board(H, x0, y - .03, deep, x1, y + .03, deep + .045, **bt)
    for a, b in (((x0, y0), (x0, yb)), ((x1, y0), (x1, yb))): board(H, a[0] - .03, a[1], -.2, a[0] + .02, b[1], .03, fr=fr, tile='WOOD', bev=.004, seg=None, nmax=2, hide=('-z', '+z', '-y', '+y'))
    L = [V(x0 - .05, y0 - .02, .06), V(x0 - .05, yb, .06)] + [V(m + (w + .05) * math.cos(math.pi * (1 - i / n)), yb + (arch + .05) * math.sin(math.pi * i / n), .06) for i in range(1, n)] * (1 if arch else 0) + ([] if arch else [V(x0 - .05, y1 + .05, .06), V(x1 + .05, y1 + .05, .06)]) + [V(x1 + .05, yb, .06), V(x1 + .05, y0 - .02, .06)]
    piping(H, [fr(v) for v in L], r_, step=.7, c=trim, seg=5)
    if sill:
        board(H, x0 - .22, y0 - .16, -.02, x1 + .22, y0 - .0, .2, fr=fr, tile='WOOD', c=W1, rot=r.uniform(-.015, .015), bev=.03, hide=('-z',)); f0 = fr(V(0, 0, 0)); nn = fr(V(0, 0, 1)) - f0
        if drip: fringe(H, [fr(V(x0 - .2, y0 + .01, .2)), fr(V(x1 + .2, y0 + .01, .2))], lambda p: nn, .06, .24, th=.07, step=.11, wid=(.22, .36), area=.2, back=.18)
    if gum:
        for i in ((0, 1, 2) if not arch else (1,)): x = m + (i - 1) * (w * .95); gumdrop(H, (0, 0, 0), .1, fr=turn((0, 0, 0), pitch=.9, then=lambda v, x=x: fr(V(v[0] + x, v[1] + y1 + .1, v[2] + .07))))
    if lamp: H.lamps.append((tuple(fr(V(m, mid, .55))), lamp * min(1.4, (x1 - x0) * (y1 - y0)), .95, None))
