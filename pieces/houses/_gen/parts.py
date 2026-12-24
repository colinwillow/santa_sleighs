# The building parts every timber house shares: walls on studs, windows, boards, posts, light strings, furniture. All drawn straight and upright; the house warps them later.
from frac import *
CR = (1, .97, .92); RAWC = (.95, .9, .85); IRON = hexc('3a3848'); BRASS = hexc('c08a3a'); INK = hexc('2a2032')
BULB = [hexc('ff4030'), hexc('4fdc5a'), hexc('ffb030'), hexc('ff4030'), hexc('58c8ff')]
def board(H, x0, y0, z0, x1, y1, z1, fr=ID, tile='CREAM', c=CR, axis=None, kind='trim', weak=True, bev=.022, seg=1.5, rot=0., sv=.004, nmax=4, back='-z', part=None, m=1.5, anchor=False, col=False, hide=None, taper=0., allb=False, jit=.05):
    """a fat bevelled timber, its paint running along its longest side"""
    d = (x1 - x0, y1 - y0, z1 - z0); a = axis if axis is not None else max(range(3), key=lambda i: d[i]); o = [i for i in range(3) if i != a]; r = H.rng
    P = bevel(box(x0, y0, z0, x1, y1, z1), min(bev, min(d) * .4), 'all' if allb else 'z'); lo, hi = (x0, y0, z0), (x1, y1, z1); k = r.uniform(1 - jit, 1 + jit); c = mul(c, k); row = r.randrange(4); off = r.random()
    def uv(p, n):  # across = whichever short side this face shows
        q = o[0] if abs(n[o[0]]) < abs(n[o[1]]) else o[1]; return (p[a] / m + off, (row + .04 + .92 * (hi[q] - p[q]) / (hi[q] - lo[q])) / 4)
    if taper: cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; P = bump(P, (lambda v: V(cx + (v[0] - cx) * (1 + taper * (v[1] - cy) / d[1]), v[1], v[2])) if a == 1 else (lambda v: V(v[0], cy + (v[1] - cy) * (1 + taper * (v[0] - cx) / d[0]), v[2])))
    if rot: fr = turn(((x0 + x1) / 2, (y0 + y1) / 2, 0), roll=rot, then=fr)
    return H.piece(P, kind, {'*': (T[tile], c, uv)}, fr=fr, weak=weak, seg=seg, axis=a, sv=sv, nmax=nmax, hide=(back,) if hide is None else hide, part=part, anchor=anchor, col=col)
def spans(a0, a1, y0, y1, holes):
    """the free runs of a row y0..y1 between holes (x0, x1, y0, y1)"""
    ys = sorted({y0, y1} | {y for h in holes for y in (h[2], h[3]) if y0 + .03 < y < y1 - .03 and h[1] > a0 and h[0] < a1}); out = []
    for b, t in zip(ys, ys[1:]):
        x = a0
        for h in sorted(h for h in holes if h[2] < (b + t) / 2 < h[3]):
            if h[0] > x + .05: out.append((x, min(h[0], a1), b, t))
            x = max(x, h[1])
        if a1 > x + .05: out.append((x, a1, b, t))
    return out
def cutby(P, planes):
    for n, d in planes:
        if P is None: return None
        P = clip(P, n, d, 'edge')
    return P if P and volume(P) > 2e-4 else None
def cladding(H, fr, a0, a1, y0, y1, holes=(), planes=(), tile='RED', c=W1, row=.27, seg=(1.3, 2.7), wonk=.006, patch=.02, patches=(('WOOD', RAWC),)):
    r = H.rng; n = max(1, round((y1 - y0) / row)); h = (y1 - y0) / n
    for i in range(n):
        for x0, x1, b, t in spans(a0, a1, y0 + i * h, y0 + (i + 1) * h, holes):
            x = x0
            while x < x1 - .02:
                L = r.uniform(*seg); L = x1 - x if x1 - x - L < .7 else L; e = r.uniform(0, .012); w = r.uniform(-wonk, wonk) / max(L, 1); g = .006 if x + L < x1 - .02 else 0
                cx = x + L / 2; k = (t - b) / h
                X = [V(x, b, -.045), V(x, b - .012, .05 + e), V(x, b + (t - b) * .12, .052 + e), V(x, t + .03, .006 + e), V(x, t + .03, -.045)]
                P = prism(X, V(L - g, 0, 0)); P = bump(P, lambda v: V(v[0], v[1] + (v[0] - cx) * w, v[2])); P = [[vs, '-z' if all(v[2] < -.04 for v in vs) else rl] for vs, rl in P]; P = cutby(P, planes)
                tl, cc = (patches[r.randrange(len(patches))] if r.random() < patch else (tile, c)); f = r.uniform(.84, 1.06); cc = mul(cc, f)
                if P: H.piece(P, 'trim', {'*': (T[tl], cc, strip(r, 0, 1, b - .012, t, 1.9))}, fr=fr, weak=True, axis=0, sv=.006, nmax=5, hide=('-z', 'a', 'b'), stretch=.22)
                x += L
def studwall(H, fr, a0, a1, y0, y1, holes=(), planes=(), step=.66, plates=(), paper=('PAPER', W1), split=None, inner=None, thick=.17):
    """studs + plates + the papered inner wall behind them"""
    r = H.rng; t = thick; n = max(1, round((a1 - a0 - .1) / step)); xs = [a0 + .05 + (a1 - a0 - .1) * i / n for i in range(n + 1)]
    for h in holes: xs = [x for x in xs if not (h[0] - .12 < x < h[1] + .12)] + [h[0] - .06, h[1] + .06]
    wd = lambda: {'*': (T['WOOD'], RAWC, strip(r, 1, 0, -.06, .06, 1.6))}; A = ('*',)
    for x in sorted(set(round(x, 3) for x in xs)):
        if x < a0 or x > a1: continue
        ys = [y0] + sorted(y for h in holes if h[0] < x < h[1] for y in h[2:4]) + [y1]; lv = [y for y in (split or []) if y0 < y < y1]
        for b, e in zip(ys[::2], ys[1::2]):
            cu = [b] + [y for y in lv if b < y < e] + [e]
            for p, q in zip(cu, cu[1:]):
                P = cutby(box(x - .05, p, -t, x + .05, q, -.045), planes)
                if P: H.piece(P, 'post', {'*': (T['WOOD'], mul(RAWC, r.uniform(.75, .95)), strip(r, 1, 0, x - .05, x + .05, 1.6))}, fr=fr, seg=1.6, axis=1, sv=.005, nmax=3, hide=('-x', '+x', '-y', '+y', '-z', '+z', 'edge'), col=True)
    for h in holes:   # a header and a sill between the two studs of every opening
        for y, e in ((h[2] - .09, h[2]), (h[3], h[3] + .12)):
            if e > y0 + .02 and y < y1: H.piece(box(h[0] - .1, max(y, y0), -t, h[1] + .1, e, -.045), 'post', {'*': (T['WOOD'], mul(RAWC, .85), strip(r, 0, 1, y, e, 1.6))}, fr=fr, seg=1.4, axis=0, sv=.005, nmax=3, hide=('-x', '+x', '-y', '+y', '-z', '+z'))
    for y in plates:
        P = cutby(box(a0, y - .06, -t - .01, a1, y + .06, -.045), planes)
        if P: H.piece(P, 'post', {'*': (T['WOOD'], mul(RAWC, .85), strip(r, 0, 1, y - .06, y + .06, 1.6))}, fr=fr, seg=1.5, axis=0, sv=.006, nmax=3, hide=('-x', '+x', '-y', '+y', '-z', '+z', 'edge'))
    lv = [y0] + [y for y in (split or []) if y0 < y < y1] + [y1]; pp = paper if isinstance(paper, list) else [paper] * 9
    for li, (b, e) in enumerate(zip(lv, lv[1:])):
        for x0, x1, p, q in spans(a0, a1, b, e, holes):
            nx = max(1, round((x1 - x0) / 1.15)); ny = max(1, round((q - p) / 1.3))
            for i in range(nx):
                for j in range(ny):
                    X0, X1, Y0, Y1 = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx, p + (q - p) * j / ny, p + (q - p) * (j + 1) / ny; P = cutby(box(X0, Y0, -t - .05, X1, Y1, -t), planes); tl, cc = pp[li]
                    if P: H.piece(P, 'wall', {'-z': (T[tl], cc, plane(1.1)), '*': (T['PLASTER'], CR, plane(1.3))}, (T['PLASTER'], CR, plane(1.1)), fr=fr, axis=0, sv=.011, nmax=6, hide=('-x', '+x', '-y', '+y', '-z', '+z', 'edge'), stretch=1, col=True)
def window(H, fr, x0, x1, y0, y1, tile='WINLAMP', trim='CREAM', c=CR, fat=.17, muntins=(1, 1), shutters=None, head='flat', snow=True, sill=True, lamp=.9, deep=-.05, tilt=None, glass=(1, 1, 1), depth=.075):
    r = H.rng; j = lambda a=.02: r.uniform(-a, a); f = fat; B = dict(fr=fr, tile=trim, c=c)
    H.piece(box(x0, y0, deep - .03, x1, y1, deep), 'glass', {'+z': (T[tile], glass, fit(0, 1, x0, x1, y0, y1)), '-z': (T['GLASS'], W1, fit(0, 1, x0, x1, y0, y1)), '*': (T['GLASS'], W1, plane(1))}, (T['GLASS'], W1, plane(1)), fr=fr, weak=True, sv=.0016 * 2, nmin=6, nmax=12, stretch=1, hide=('-z', '-x', '+x', '-y', '+y'))
    nx, ny = muntins; mz = (deep, deep + .05)
    for i in range(1, nx + 1): x = x0 + (x1 - x0) * i / (nx + 1); board(H, x - .028, y0, mz[0], x + .028, y1, mz[1], bev=.012, seg=None, nmax=3, **B)
    for i in range(1, ny + 1): y = y0 + (y1 - y0) * i / (ny + 1); board(H, x0, y - .026, mz[0], x1, y + .026, mz[1] - .004, bev=.012, seg=None, nmax=3, **B)
    # the reveal: the thickness of the wall round the pane
    for a in ((x0 - .03, y0, x0 + .015, y1), (x1 - .015, y0, x1 + .03, y1), (x0, y1 - .015, x1, y1 + .03)): board(H, a[0], a[1], -.2, a[2], a[3], .04, bev=.005, seg=None, nmax=2, hide=('-z', '+z'), **B)
    board(H, x0 - f, y0 - .02, .0, x0 + .01, y1 + .03, depth, rot=j(.015), taper=j(.12), **B); board(H, x1 - .01, y0 - .02, .0, x1 + f, y1 + .03, depth, rot=j(.015), taper=j(.12), **B)
    if head == 'peak':
        m = (x0 + x1) / 2; w = (x1 - x0) / 2 + f + .1
        for s in (-1, 1):
            q = [V(m, y1 + .0, 0), V(m + s * w, y1 - .04, 0), V(m + s * (w + .03), y1 + .15, 0), V(m, y1 + .42, 0)]; P = prism(q if s > 0 else q[::-1], V(0, 0, depth + .035)); lo, hi = bounds(P)
            H.piece(P, 'trim', {'*': (T[trim], c, strip(r, 0, 1, lo[1], hi[1], 1.5))}, fr=fr, weak=True, sv=.006, nmax=4, hide=('a',))
    else: board(H, x0 - f - .06, y1 - .01, .0, x1 + f + .06, y1 + f + .02, depth + .03, rot=j(.018), **B)
    if sill:
        board(H, x0 - f - .1, y0 - .13, -.02, x1 + f + .1, y0 + .015, depth + .1, rot=j(.012), **B)
        if snow: H.cap(x0 - f - .02, x1 + f + .02, .03, depth + .08, y0 + .01, .1, fr=fr, seed=r.randrange(99), over=.03, r=.07, step=.4, sub=2)
    if shutters:
        w = min(.62, (x1 - x0) * .52)
        for s in (-1, 1):
            a = x0 - f - .02 if s < 0 else x1 + f + .02; o = (a, (y0 + y1) / 2, .03); F = turn(o, yaw=-s * r.uniform(.12, .3), roll=j(.05), then=fr); sx = (lambda u: a + s * u); n = 3
            for i in range(n):
                p, q = sorted((sx(w * i / n), sx(w * (i + 1) / n))); up = r.uniform(-.03, .03); board(H, p + .004, y0 - .05 + up, .02, q - .004, y1 + .05 + up, .065, fr=F, tile=shutters, c=W1, seg=None, axis=1, nmax=4, hide=())
            for y in (y0 + (y1 - y0) * .16, y0 + (y1 - y0) * .84): p, q = sorted((sx(.02), sx(w - .02))); board(H, p, y - .05, .065, q, y + .05, .095, fr=F, tile=shutters, c=(.8, .85, .8), seg=None, nmax=2)
            hx, hy = sx(w / 2), (y0 + y1) / 2 + .1   # a heart-shaped hole: two dark dabs and a point
            for P in (prism([V(hx, hy - .09, .066), V(hx + .085, hy + .02, .066), V(hx + .05, hy + .075, .066), V(hx, hy + .045, .066), V(hx - .05, hy + .075, .066), V(hx - .085, hy + .02, .066)], V(0, 0, .003)),): H.piece(P, 'trim', (T['PLAIN'], INK, plane(1)), fr=F, weak=True, nmax=1)
    if lamp: m = fr(V((x0 + x1) / 2, (y0 + y1) / 2, .55)); o = fr(V((x0 + x1) / 2, (y0 + y1) / 2, 0)); H.lamps.append((tuple(m), lamp * min(1.4, (x1 - x0) * (y1 - y0)), .95, None))
def bulbs(H, pts, every=.42, size=1., sag=.12, hang=None, kind='neon', cols=BULB, seg=5, tile='GLOW'):
    """a string of fat glass bulbs along points (house space)"""
    r = H.rng; pts = [V(*p) for p in pts]; k = r.randrange(5)
    for a, b in zip(pts, pts[1:]):
        L = (b - a).length; n = max(1, round(L / every)); at = lambda t: V(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t)
        for i in range(n):
            p, q = at(i / n), at((i + 1) / n); m = (p + q) * .5; d = (q - p); w = .016; k += 1; s = size * r.uniform(.9, 1.12); tilt = r.uniform(-.25, .25)
            side = V(-d[2], 0, d[0]); side = side.normalized() * w if side.length > 1e-4 else V(w, 0, 0); pi = H._part(kind, True, False)
            H.piece(prism([p - side, p + side, p + V(0, w * 1.8, 0)], q - p), kind, (T['PLAIN'], INK, plane(1)), weak=True, nmax=1, hide=('a', 'b'), part=pi)
            F = turn((0, 0, 0), roll=tilt, pitch=r.uniform(-.2, .2), then=lambda v, m=m: V(m[0] + v[0], m[1] + v[1], m[2] + v[2]))
            H.lathe([(.036 * s, -.075 * s), (.04 * s, .012)], 5, F, kind, (T['PLAIN'], IRON, None), weak=True, groups=1, part=pi)
            H.lathe([(0, -.29 * s), (.05 * s, -.215 * s), (.074 * s, -.14 * s), (.04 * s, -.07 * s)], seg, F, kind, (T[tile], cols[k % len(cols)], None), weak=True, groups=1, part=pi, phase=r.random(), cap=False)
def icicles(H, pts, every=.3, lo=.12, hi=.5):
    r = H.rng
    for a, b in zip(pts, pts[1:]):
        a, b = V(*a), V(*b); n = int((b - a).length / every)
        for i in range(n):
            if r.random() < .3: continue
            p = a + (b - a) * ((i + r.random()) / n); w = r.uniform(.03, .05); h = r.uniform(lo, hi) * r.uniform(.5, 1)
            H.lathe([(0, -h), (w * .55, -h * .45), (w, 0.03)], 4, lambda v, p=p: p + v, 'ice', (T['ICE'], W1, None), weak=True, groups=1, cap=False)
def turnpost(H, x, z, y0, y1, r=.1, tile='CREAM', c=CR, base=.55, top=.35, seg=8, weak=False):
    """square foot, turned belly, square head"""
    q = r * 1.25; pi = H._part('post', weak, True)
    board(H, x - q, y0, z - q, x + q, y0 + base, z + q, tile=tile, c=c, axis=1, kind='post', weak=weak, hide=('-y',), allb=True, seg=None, sv=.006, part=pi); board(H, x - q, y1 - top, z - q, x + q, y1, z + q, tile=tile, c=c, axis=1, kind='post', weak=weak, hide=('+y',), allb=True, seg=None, sv=.006, part=pi)
    a, b = y0 + base, y1 - top; h = b - a; uv = lambda p, n: (p[1] / 1.5, .02 + .2 * (.5 + .5 * math.sin(math.atan2(p[2], p[0]))))
    H.lathe([(r * 1.15, a), (r * .7, a + .06), (r * 1.2, a + .13), (r * 1.25, a + h * .28), (r * .85, a + h * .6), (r * .75, b - .14), (r * 1.15, b - .08), (r * 1.1, b)], seg, lambda v: V(v[0] + x, v[1], v[2] + z), 'post', (T[tile], c, uv), weak=weak, groups=4, part=pi, cap=False)
def rail(H, a, b, y0, h=.72, tile='CREAM', c=CR, step=.24, snow=True, drop=0.):
    """a balustrade from a to b (x, z), foot at y0; drop: how much lower the b end is (stairs)"""
    a, b = V(a[0], 0, a[1]), V(b[0], 0, b[1]); d = b - a; L = d.length; u = d / L; F = lambda v: V(a[0] + u[0] * v[0] - u[2] * v[2], v[1] + y0 - drop * v[0] / L, a[2] + u[2] * v[0] + u[0] * v[2])
    board(H, 0, h - .09, -.065, L, h, .065, fr=F, tile=tile, c=c, seg=1.2, allb=True, hide=()); board(H, 0, .08, -.04, L, .15, .04, fr=F, tile=tile, c=c, seg=1.2, hide=('-z',))
    n = max(1, round(L / step))
    for i in range(n): x = L * (i + .5) / n; board(H, x - .032, .14, -.032, x + .032, h - .08, .032, fr=F, tile=tile, c=c, seg=None, bev=.004, nmax=2, hide=('-y', '+y', 'bev'))
    if snow: H.cap(.02, L - .02, -.05, .05, h, .1, fr=F, seed=H.rng.randrange(99), over=.035, r=.07, step=.5)
def bricks(H, x0, x1, z0, z1, y0, y1, step=3, course=.2, kind='chimney', c=W1, tile='BRICK', hide=(), anchor0=True, proud=0, m=1.27):
    """a stack that breaks into lumps of courses, and those into bricks"""
    r = H.rng; n = max(1, round((y1 - y0) / course)); h = (y1 - y0) / n; pi = H._part(kind, False, True); uv = plane(m)
    sp = {'*': (T[tile], c, uv)}; core = (T[tile], mul(c, .72), uv); lum = []; i = 0
    while i < n: k = min(n - i, r.choice((step - 1, step, step + 1))); lum.append((i, i + k)); i += k
    for a, b in lum:
        first = len(H.bigs); wide = (x1 - x0) > 1.1; cx = [x0, x0 + (x1 - x0) * r.uniform(.4, .6), x1] if wide else [x0, x1]
        for q0, q1 in zip(cx, cx[1:]):
            P = [[vs, (j, rl)] for j, (vs, rl) in enumerate(box(q0, y0 + a * h, z0, q1, y0 + b * h, z1))]; sm = []
            for k in range(a, b):
                f = .5 + (.16 if k % 2 else -.16); s0, s1 = y0 + k * h, y0 + (k + 1) * h; C = clip(clip(P, V(0, 1, 0), s1, 'cut') if k < b - 1 else P, V(0, -1, 0), -s0, 'cut') if k > a else (clip(P, V(0, 1, 0), s1, 'cut') if k < b - 1 else P)
                if not C: continue
                xm, zm = q0 + (q1 - q0) * f, z0 + (z1 - z0) * (1 - f)
                for sx in (1, -1):
                    A = clip(C, V(sx, 0, 0), sx * xm, 'cut')
                    if A:
                        for sz in (1, -1):
                            B = clip(A, V(0, 0, sz), sz * zm, 'cut')
                            if B: sm.append(B)
            H.bigs.append(dict(p=pi, vol=volume(P), faces=H._faces(P, sp, core, ID, tuple(hide) + ('-y', '+y') if b < n else tuple(hide) + ('-y',)), smalls=[H._faces(s, sp, core, ID, tuple(hide)) for s in sm], svol=[volume(s) for s in sm], cvx=[[list(vs) for vs, _ in P]], a=anchor0 and a == 0))
    for _ in range(proud):
        y = y0 + h * r.randrange(1, n - 1); s = r.choice((0, 1, 2, 3)); L = .4; e = .028; t0 = r.uniform(.05, .5)
        if s < 2: a = x0 + (x1 - x0 - L) * t0; zz = (z1, z1 + e) if s else (z0 - e, z0); P = box(a, y + .02, zz[0], a + L, y + h - .02, zz[1])
        else: a = z0 + max(0, (z1 - z0 - L)) * t0; xx = (x1, x1 + e) if s == 3 else (x0 - e, x0); P = box(xx[0], y + .02, a, xx[1], y + h - .02, min(z1, a + L))
        lo, hi = bounds(P); H.piece(P, 'trim', {'*': (T[tile], mul(c, r.uniform(.8, 1.25)), lambda p, nn, lo=lo, hi=hi: ((.18 + .42 * max((p[0] - lo[0]) / max(.05, hi[0] - lo[0]) if hi[0] - lo[0] > .1 else 0, (p[2] - lo[2]) / max(.05, hi[2] - lo[2]) if hi[2] - lo[2] > .1 else 0)), .40 + .13 * (1 - (p[1] - lo[1]) / (hi[1] - lo[1]))))}, weak=True, nmax=1, core=core)
def block(H, x0, y0, z0, x1, y1, z1, tile='PLAIN', c=W1, fr=ID, kind='trim', bev=.03, m=1., nmax=3, weak=True, sv=.02, part=None, uv=None, core=None, hid=True, anchor=False):
    """furniture, toys, small solid things: bevelled, whole till hit"""
    hide = ('-x', '+x', '-y', '+y', '-z', '+z', 'bev') if hid else ()
    P = bevel(box(x0, y0, z0, x1, y1, z1), min(bev, min(x1 - x0, y1 - y0, z1 - z0) * .3), 'all' if bev else 'z') if bev else box(x0, y0, z0, x1, y1, z1)
    return H.piece(P, kind, {'*': (T[tile], c, uv or plane(m, (H.rng.random(), H.rng.random())))}, core, fr=fr, weak=weak, sv=sv, nmax=nmax, hide=hide, part=part, anchor=anchor, axis=max(range(3), key=lambda i: (x1 - x0, y1 - y0, z1 - z0)[i]))
def at(x, y, z, yaw=0): return turn((0, 0, 0), yaw=yaw, then=lambda v: V(v[0] + x, v[1] + y, v[2] + z))
# ---- furniture (hidden while the house is whole; every item is one body until it is hit hard)
def armchair(H, x, y, z, yaw=0, c=hexc('2f6a4a'), c2=None):
    F = at(x, y, z, yaw); p = H._part('trim', True, False); k = dict(fr=F, part=p, c=c, bev=.06, core=(T['PLAIN'], hexc('e8d8b0'), plane(1)))
    block(H, -.45, .12, -.4, .45, .48, .42, **k); block(H, -.45, .48, -.45, .45, 1.15, -.2, **k); block(H, -.55, .1, -.42, -.36, .72, .42, **k); block(H, .36, .1, -.42, .55, .72, .42, **k); block(H, -.34, .48, -.2, .34, .6, .4, **{**k, 'c': c2 or mul(c, 1.35)})
def table(H, x, y, z, w=1.1, d=.75, h=.76, yaw=0, tile='WOOD', c=W1):
    F = at(x, y, z, yaw); p = H._part('trim', True, False); block(H, -w / 2, h - .08, -d / 2, w / 2, h, d / 2, tile, c, F, part=p, m=1.4, nmax=4)
    for a in (-1, 1):
        for b in (-1, 1): block(H, a * (w / 2 - .1) - .04, 0, b * (d / 2 - .1) - .04, a * (w / 2 - .1) + .04, h - .08, b * (d / 2 - .1) + .04, tile, mul(c, .8), F, part=p, bev=0, nmax=2)
def chair(H, x, y, z, yaw=0, tile='RED', c=W1):
    F = at(x, y, z, yaw); p = H._part('trim', True, False); block(H, -.22, .4, -.22, .22, .47, .22, tile, c, F, part=p, nmax=2); block(H, -.22, .47, -.22, .22, 1.0, -.16, tile, c, F, part=p, nmax=3)
    for a in (-1, 1):
        for b in (-1, 1): block(H, a * .19 - .025, 0, b * .19 - .025, a * .19 + .025, .4, b * .19 + .025, tile, mul(c, .8), F, part=p, bev=0, nmax=1)
def lamp(H, x, y, z, h=.5, power=.9, rad=1.6):
    F = at(x, y, z); p = H._part('trim', True, False); H.lathe([(.12, 0), (.1, .04), (.035, .07), (.07, h * .3), (.03, h * .5), (.025, h * .62)], 7, F, 'trim', (T['PLAIN'], BRASS, None), weak=True, groups=2, part=p, hid=True)
    H.lathe([(.24, h * .55), (.13, h)], 8, F, 'trim', (T['GLOW'], hexc('ffc060'), None), weak=True, groups=1, part=p, hid=True, phase=0); H.lamps.append(((x, y + h + .25, z), power, rad, None))
def xmastree(H, x, y, z, h=1.9, r=.75, bulbsn=12):
    F = at(x, y, z); g = (T['FIR'], (1, 1, 1), lambda p, n: (math.atan2(p[2], p[0]) / 2.1, p[1] / .9)); H.lathe([(.2, 0), (.24, .28)], 8, F, 'trim', (T['PLAIN'], hexc('9a2a30'), None), weak=True, groups=1, hid=True); H.lathe([(.05, .2), (.05, .5)], 5, F, 'trim', (T['WOOD'], W1, None), weak=True, groups=1, hid=True)
    for i in range(3): a = .4 + (h - .5) * i / 3; H.lathe([(r * (1 - i * .27) * .55, a - .02), (r * (1 - i * .27), a), (r * (.35 - i * .1), a + (h - .4) * .42), (0, a + (h - .4) * .5)], 9, F, 'trim', g, weak=True, groups=3, hid=True)
    r_ = H.rng
    for i in range(bulbsn): t = (i + .5) / bulbsn; q = i * 2.4; R = r * (1 - t * .85) * .82; H.lathe([(0, -.06), (.055, 0), (0, .06)], 5, at(x + math.cos(q) * R, y + .45 + (h - .6) * t, z + math.sin(q) * R), 'neon', (T['GLOW'], BULB[i % 5], None), weak=True, groups=1, hid=True, phase=r_.random())
    H.lathe([(0, -.13), (.12, 0), (0, .16)], 4, at(x, y + h + .1, z), 'neon', (T['GLOW'], hexc('ffd060'), None), weak=True, groups=1, hid=True, phase=0)
def present(H, x, y, z, s=.35, yaw=0, c=hexc('b3202e'), c2=BRASS, hid=True):
    F = at(x, y, z, yaw); p = H._part('trim', True, False); h = s * .75; block(H, -s / 2, 0, -s / 2, s / 2, h, s / 2, 'PLAIN', c, F, part=p, bev=.01, hid=hid, nmax=2); block(H, -s * .1, 0, -s * .52, s * .1, h + .015, s * .52, 'PLAIN', c2, F, part=p, bev=0, nmax=1, hid=hid); block(H, -s * .52, 0, -s * .1, s * .52, h + .015, s * .1, 'PLAIN', c2, F, part=p, bev=0, nmax=1, hid=hid)
def rug(H, x, y, z, w, d, yaw=0): F = at(x, y, z, yaw); H.piece(box(-w / 2, 0, -d / 2, w / 2, .025, d / 2), 'trim', {'*': (T['RUG'], W1, lambda p, n: (.5 + p[0] / w * .97, .5 + p[2] / d * .97))}, (T['PLAIN'], hexc('7a1a24'), plane(1)), fr=F, weak=True, hide=('-x', '+x', '-y', '+y', '-z', '+z'), nmin=5, nmax=7, stretch=1)
def floorboards(H, x0, x1, z0, z1, y, holes=(), row=.42, th=.07, anchor=False, planes=(), c=(1, .92, .85), top_hidden=True, seg=1.9, tile='WOOD'):
    r = H.rng; n = round((z1 - z0) / row); h = (z1 - z0) / n
    for i in range(n):
        for a, b, p, q in spans(x0, x1, z0 + i * h, z0 + (i + 1) * h, holes):
            P = cutby(box(a, y - th, p, b, y, q - .008), planes)
            if P: H.piece(P, 'floor', {'*': (T[tile], mul(c, r.uniform(.85, 1.08)), strip(r, 0, 2, p, q, 1.8))}, seg=seg, axis=0, sv=.012, nmax=4, hide=('-x', '+x', '-y', '+y', '-z', '+z', 'edge') if top_hidden else ('-y',), anchor=anchor, col=True, stretch=.22)
def wreath(H, fr, x, y, z, R=.27, w=.1, seg=10):
    r = H.rng; p = H._part('trim', True, False)
    for i in range(seg):
        a = 2 * math.pi * i / seg; F = turn((0, 0, 0), roll=a, pitch=r.uniform(-.2, .2), then=lambda v: fr(V(v[0] + x, v[1] + y, v[2] + z)))
        H.lathe([(0, -.13), (w * .95, -.05), (w, .05), (0, .14)], 5, lambda v, F=F: F(V(v[0] + R, v[1], v[2])), 'trim', (T['FIR'], mul(W1, r.uniform(.8, 1)), lambda q, n: (q[1] * 1.6 + .3, math.atan2(q[2], q[0]) / 6.3 + .5)), weak=True, groups=1, part=p, smooth=False)
        if i % 2: H.lathe([(0, -.03), (.035, 0), (0, .035)], 4, lambda v, F=F: F(V(v[0] + R + .02, v[1], v[2] + w * .95)), 'trim', (T['GLOW'], hexc('d02020'), None), weak=True, groups=1, part=p, phase=0)
    for s in (-1, 1):
        G = turn((0, 0, 0), roll=s * .5, then=lambda v: fr(V(v[0] + x, v[1] + y - R, v[2] + z + w * .8))); red = (T['PLAIN'], hexc('d0202c'), plane(1))
        H.piece(prism([V(0, 0, 0), V(s * .17, .09, 0), V(s * .19, -.05, 0)][::s], V(0, 0, .05)), 'trim', red, fr=G, weak=True, part=p, nmax=1); H.piece(prism([V(0, 0, 0), V(s * .03, -.26, 0), V(s * .11, -.23, 0)][::-s], V(0, 0, .035)), 'trim', red, fr=G, weak=True, part=p, nmax=1)
