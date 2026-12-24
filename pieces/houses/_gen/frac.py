# HOUSES THAT COME APART INTO HONEST PIECES. The library behind pieces/houses/<id>/ (see docs/areas/houses.md).
# Same output format as tools/fracture/houses.py (docs/FRACTURE.md: one glb with intact / big / small + a json), so src/12n_fracture.js can load it. What differs:
#   - a big chunk is a REAL thing (a plank, a stud, a lump of bricks, a slab of snow, a sofa), a small one its splinters / bricks / shards: Voronoi only inside a thing
#   - a house is drawn straight, then WARPED (crooked, sagging, flared): every vertex goes through H.warp at the end, contacts are found before it
#   - faces nobody can see while the house is whole are left out of `intact`; everything (rooms too) is in `big`
#   - colours carry baked light: rgb = tint x ambient occlusion, alpha = how much lamplight falls there (0..255); on GLOW faces alpha is the twinkle phase
#   - NORMAL is added (snow is smooth); surfaces are layers 27.. (pieces/houses/_rt/house.js), 0..26 stay the game's
import json, math, multiprocessing, os, random, struct, subprocess, sys, time
import numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..')); sys.path.insert(0, os.path.join(ROOT, 'tools', 'fracture'))
from houses import V, box, prism, clip, cells, seeds_in, volume, bounds, face_normal, poly_centroid, morton, orient
def hexc(h): return tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 3295 for i in (0, 2, 4))   # as seen on screen -> linear, like a vertex colour
L0 = 27
TN = 'RED CREAM WOOD GREEN BRICK SHING SNOW PLASTER WINTREE WINLAMP PAPER RUG DOOR FIR SPLIT STONE PLAIN GLOW ICE GLASS CANDY CANDYG LOLLI CANDYP'.split()   # the last four: only in sheet_ginger.webp (its fifth row)
T = {n: L0 + i for i, n in enumerate(TN)}
W1 = (1., 1., 1.)
def mul(c, k): return tuple(min(1., x * k) for x in c)
def ID(p): return p
def frame(o, u, up, n):
    """local (x along, y up, z out) -> house space"""
    o, u, up, n = V(*o), V(*u), V(*up), V(*n)
    return lambda p: V(o[0] + u[0] * p[0] + up[0] * p[1] + n[0] * p[2], o[1] + u[1] * p[0] + up[1] * p[1] + n[1] * p[2], o[2] + u[2] * p[0] + up[2] * p[1] + n[2] * p[2])
def turn(o, yaw=0, pitch=0, roll=0, then=ID):
    """rotate about o (roll about z, then pitch about x, then yaw about y), then another frame"""
    cy, sy, cp, sp, cr, sr = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch), math.cos(roll), math.sin(roll)
    def f(p):
        x, y, z = p[0] - o[0], p[1] - o[1], p[2] - o[2]
        x, y = x * cr - y * sr, x * sr + y * cr
        y, z = y * cp - z * sp, y * sp + z * cp
        x, z = x * cy + z * sy, -x * sy + z * cy
        return then(V(x + o[0], y + o[1], z + o[2]))
    return f
class Noise:
    def __init__(s, seed): r = random.Random(seed); s.w = [(r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(0, 6.3)) for _ in range(7)]
    def __call__(s, x, y=0.): return sum(math.sin((a * x + b * y) * (1.1 + .55 * i) * 2 + c) for i, (a, b, c) in enumerate(s.w)) / 4.

# ---- uv: v = 0 is the TOP of a painted tile
def strip(rng, a, c, lo, hi, m=1.7, row=None, flip=False):
    """one board of a boards tile along axis a, across axis c"""
    r, off = rng.randrange(4) if row is None else row, rng.random(); w = max(1e-6, hi - lo)
    return lambda p, n: (p[a] / m + off, (r + .03 + .94 * min(1, max(0, (hi - p[c]) / w))) / 4)
def fit(a, c, a0, a1, c0, c1, k=.985): return lambda p, n: (.5 + ((p[a] - a0) / (a1 - a0) - .5) * k, .5 + ((c1 - p[c]) / (c1 - c0) - .5) * k)
def plane(m, off=(0, 0)):
    def f(p, n):
        if abs(n[1]) > .7: return (p[0] / m + off[0], p[2] / m + off[1])
        if abs(n[0]) > abs(n[2]): return (p[2] / m + off[0], -p[1] / m + off[1])
        return (p[0] / m + off[0], -p[1] / m + off[1])
    return f
def bevel(P, b, axes='z', only=None):
    """45 degree cuts along the edges of a box's +z (or every) face"""
    lo, hi = bounds(P); s = math.sqrt(.5)
    E = [V(s, 0, s), V(-s, 0, s), V(0, s, s), V(0, -s, s)] if axes == 'z' else [V(a * s, b_ * s, c * s) for a in (-1, 0, 1) for b_ in (-1, 0, 1) for c in (-1, 0, 1) if abs(a) + abs(b_) + abs(c) == 2]
    for n in E:
        d = max(n.dot(v) for f in P for v in f[0]) - b * s; Q = clip(P, n, d, 'bev')
        if Q: P = Q
    return P
def bump(P, f): return [[[f(v) for v in vs], r] for vs, r in P]

class House:
    def __init__(s, name, seed): s.name, s.parts, s.bigs, s.rng, s.lamps, s.warp, s.seed, s.occ_skip = name, [], [], random.Random(seed), [], ID, seed, ()
    def _part(s, kind, weak, col): s.parts.append(dict(k=kind, w=1 if weak else 0, colon=col, lo=[1e9] * 3, hi=[-1e9] * 3)); return len(s.parts) - 1
    def _faces(s, P, spec, core, fr, hide):
        out = []; cc = poly_centroid([[[fr(v) for v in vs], r] for vs, r in P])
        for vs, role in P:
            i, r0 = role if isinstance(role, tuple) else (None, 'cut'); n = face_normal(vs)
            if n.length < 1e-9: continue
            n = n.normalized()
            if r0 == 'cut': t, c, uv = core; hid = True
            else:
                m = spec.get(r0) or spec.get('*'); t, c, uv = m
                if r0 == 'bev': c = mul(c, 1.0)
                hid = r0 in hide
            w = [fr(v) for v in vs]; u = [uv(v, n) for v in vs]
            if face_normal(w).dot(w[0] - cc) < 0: w, u = w[::-1], u[::-1]
            out.append(dict(v=w, t=t, c=c, uv=u, n=None, hid=hid, src=i))
        return out
    def piece(s, P, kind, spec, core=None, fr=ID, weak=False, seg=None, axis=0, sv=.01, nmax=5, nmin=2, hide=(), anchor=False, col=False, stretch=.35, slant=.25, part=None, fall=False):
        """one convex thing. seg: cut across `axis` into lengths of about that. sv: a splinter's volume. hide: roles nobody sees while it is whole"""
        if not isinstance(spec, dict): spec = {'*': spec}
        core = core or (T['SPLIT'], W1, plane(.8)); rng = s.rng
        P = [[vs, (i, r)] for i, (vs, r) in enumerate(P)]; lo, hi = bounds(P); L = hi[axis] - lo[axis]; pi = s._part(kind, weak, col) if part is None else part; Bs = [P]
        if seg and L > seg * 1.4:
            n = max(2, round(L / seg)); Bs = []
            rest = P
            for k in range(1, n):
                a = [rng.uniform(-slant, slant) for _ in range(3)]; a[axis] = 1.; nn = V(*a).normalized(); m = [(lo[j] + hi[j]) / 2 for j in range(3)]; m[axis] = lo[axis] + L * (k + rng.uniform(-.2, .2)) / n
                d = nn.dot(V(*m)); A = clip(rest, nn, d, 'cut'); B = clip(rest, -nn, -d, 'cut')
                if A and B: Bs.append(A); rest = B
            Bs.append(rest)
        M = [1., 1., 1.]; M[axis] = stretch; first = len(s.bigs)
        for B in Bs:
            vb = volume(B); ns = max(nmin, min(nmax, round(vb / sv))); sm = [B]
            if ns > 1:
                sd = seeds_in(B, ns, rng, .15)
                if len(sd) > 1: sm = [c for _, c in cells(B, sd, M, 'cut')] or [B]
            s.bigs.append(dict(p=pi, vol=vb, faces=s._faces(B, spec, core, fr, hide), smalls=[s._faces(c, spec, core, fr, hide) for c in sm], svol=[volume(c) for c in sm],
                               cvx=[[[fr(v) for v in vs] for vs, _ in B]], a=anchor, fall=fall))
        return list(range(first, len(s.bigs)))
    def lathe(s, prof, seg, fr, kind, mat, weak=False, anchor=False, groups=2, core=None, hid=False, smooth=True, phase=None, col=False, part=None, squash=(1, 1), cap=True, split=False):
        """a turned thing: prof = [(radius, y)...] upward; its smalls are runs of rings"""
        core = core or (T['SPLIT'], W1, plane(.6)); t, c, uv = mat; pi = s._part(kind, weak, col) if part is None else part
        P = [[V(r * math.cos(2 * math.pi * k / seg) * squash[0], y, r * math.sin(2 * math.pi * k / seg) * squash[1]) for k in range(seg)] for r, y in prof]; H = prof[-1][1] - prof[0][1]
        Rm = max(r for r, _ in prof)
        def nr(i, k):
            a, b = prof[max(0, i - 1)], prof[min(len(prof) - 1, i + 1)]; q = 2 * math.pi * k / seg; dr, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dr, dy) or 1
            return V(math.cos(q) * dy / l, -dr / l, math.sin(q) * dy / l)
        o = fr(V(0, 0, 0)); nf = lambda n: fr(n) - o
        def ring(i0, i1, caps):
            F = []
            for i in range(i0, i1):
                for k in range(seg):
                    k2 = (k + 1) % seg; q = [P[i][k], P[i + 1][k], P[i + 1][k2], P[i][k2]]; kk = [(i, k), (i + 1, k), (i + 1, k + 1), (i, k + 1)]
                    if prof[i][0] < 1e-4: q, kk = q[:3], kk[:3]
                    elif prof[i + 1][0] < 1e-4: q, kk = [q[0], q[1], q[3]], [kk[0], kk[1], kk[3]]
                    ns = [nr(a, b) for a, b in kk]; u = [(b / seg * max(1, round(Rm * 6.3 / 1.2)) * .5, (prof[a][1] - prof[0][1]) / 1.2) for a, b in kk] if uv is None else [uv(j, seg, prof[i_][1]) for i_, j in kk] if getattr(uv, 'ring', 0) else [uv(v, n) for v, n in zip(q, ns)]
                    F.append(dict(v=[fr(v) for v in q], t=t, c=c, uv=u, n=[nf(n) for n in ns] if smooth else None, hid=hid, src=(i, k), ph=phase))
            for j, up in ((i0, -1), (i1, 1)):
                if prof[j][0] > 1e-4:
                    inner = j not in (0, len(prof) - 1); q = P[j][::-1] if up > 0 else P[j]
                    if inner and not caps: continue
                    F.append(dict(v=[fr(v) for v in q], t=core[0] if inner else t, c=core[1] if inner else c, uv=[plane(.6)(v, V(0, 1, 0)) for v in q], n=None, hid=True if inner or not cap else hid, src=None, ph=phase))
            return F
        n = len(prof) - 1; g = min(groups, n); cuts = [round(i * n / g) for i in range(g + 1)]
        cv = [[[fr(v) for v in P[i]], [fr(v) for v in P[i + 1]]] + [[fr(P[i][k]), fr(P[i + 1][k]), fr(P[i + 1][(k + 1) % seg]), fr(P[i][(k + 1) % seg])] for k in range(seg)] for i in range(n)]
        vol = lambda a, b: sum(math.pi * ((prof[i][0] + prof[i + 1][0]) / 2) ** 2 * abs(prof[i + 1][1] - prof[i][1]) for i in range(a, b))
        rs = [(cuts[i], cuts[i + 1]) for i in range(g)]
        for a, b in (rs if split else [(0, n)]):
            sub = [(a, b)] if split else rs
            s.bigs.append(dict(p=pi, vol=vol(a, b), faces=ring(a, b, split), smalls=[ring(x, y, True) for x, y in sub], svol=[vol(x, y) for x, y in sub], cvx=cv[a:b], a=anchor))
        return len(s.bigs) - 1
    def sheet(s, top, bot, kind='snow', mat=None, area=1.2, sub=4, under=None, weak=True, anchor=False, hidden=None, m=2.6, sg=None, uvf=None):
        """a soft skin (snow, icing): two grids of points [i][j]; broken into slabs along its quads, their sides show the cut"""
        t, c = mat or (T['SNOW'], W1); rng = s.rng; ni, nj = len(top) - 1, len(top[0]) - 1; pi = s._part(kind, weak, False)
        W = [[np.array(s.warp(top[i][j])) for j in range(nj + 1)] for i in range(ni + 1)]; N = [[np.zeros(3) for _ in range(nj + 1)] for _ in range(ni + 1)]; Q = {}
        for i in range(ni):
            for j in range(nj):
                a, b, c_, d = W[i][j], W[i + 1][j], W[i + 1][j + 1], W[i][j + 1]; n = np.cross(c_ - a, d - b); Q[i, j] = ((a + b + c_ + d) / 4, np.linalg.norm(n) / 2)
                for x, y in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)): N[x][y] += n
        up = sum((N[i][j] for i in range(ni + 1) for j in range(nj + 1)), np.zeros(3)); sg = (1 if sum(a * b for a, b in zip(up, sg)) >= 0 else -1) if hasattr(sg, 'dot') else sg or (1 if up[1] >= 0 else -1)
        N = [[V(*(sg * n / (np.linalg.norm(n) or 1))) for n in r] for r in N]
        # lengths along the grid for the uv
        ui = np.cumsum([0] + [np.linalg.norm(W[i + 1][nj // 2] - W[i][nj // 2]) for i in range(ni)]); uj = np.cumsum([0] + [np.linalg.norm(W[ni // 2][j + 1] - W[ni // 2][j]) for j in range(nj)])
        UV = lambda i, j: uvf(top[i][j]) if uvf else (uj[j] / m, ui[i] / m)
        def group(keys, n):
            keys = sorted(keys); n = max(1, min(n, len(keys))); sd = [Q[k][0] + np.array([rng.uniform(-.2, .2) for _ in range(3)]) for k in rng.sample(keys, n)]; G = {}
            for k in keys: G.setdefault(int(np.argmin([np.linalg.norm(Q[k][0] - q) for q in sd])), []).append(k)
            return list(G.values())
        def solid(keys):
            K = set(keys); F = []
            for i, j in keys:
                q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; q = q if sg > 0 else q[::-1]
                F.append(dict(v=[top[a][b] for a, b in q], t=t, c=c, uv=[UV(a, b) for a, b in q], n=[N[a][b] for a, b in q], hid=False, src=(i, j)))
                F.append(dict(v=[bot[a][b] for a, b in q[::-1]], t=t, c=mul(c, .8), uv=[UV(a, b) for a, b in q[::-1]], n=None, hid=not (under and under(i, j)), src=None))
                for (di, dj), (a, b) in (((-1, 0), ((i, j), (i, j + 1))), ((1, 0), ((i + 1, j + 1), (i + 1, j))), ((0, -1), ((i + 1, j), (i, j))), ((0, 1), ((i, j + 1), (i + 1, j + 1)))):
                    if (i + di, j + dj) in K: continue
                    v = [top[a[0]][a[1]], bot[a[0]][a[1]], bot[b[0]][b[1]], top[b[0]][b[1]]]
                    if (v[0] - v[1]).length < .015 and (v[2] - v[3]).length < .015: continue
                    v = v if sg < 0 else v[::-1]; F.append(dict(v=v, t=t, c=mul(c, .92), uv=[(p[0] / m + p[2] / m, p[1] / m) for p in v], n=None, hid=True, src=None))
            return F
        keys = [k for k in Q if not (hidden and hidden(*k))]; tot = sum(Q[k][1] for k in keys)
        for g in group(keys, round(tot / area)):
            th = lambda k: (top[k[0]][k[1]] - bot[k[0]][k[1]]).length * .5 + (top[k[0] + 1][k[1] + 1] - bot[k[0] + 1][k[1] + 1]).length * .5
            vol = lambda ks: max(1e-4, sum(Q[k][1] * th(k) for k in ks)); sm = group(g, sub)
            s.bigs.append(dict(p=pi, vol=vol(g), faces=solid(g), smalls=[solid(x) for x in sm], svol=[vol(x) for x in sm], cvx=[], cp=[bot[a][b] for i, j in g for a, b in ((i, j), (i + 1, j + 1), (i + 1, j), (i, j + 1))], a=anchor))
    def cap(s, x0, x1, z0, z1, y, h, fr=ID, seed=0, over=.04, r=.12, step=.45, kind='snow', mat=None, area=.6, sub=2, anchor=False, yf=None, droop=.02):
        """a lump of snow on a flat top"""
        nz = Noise(seed * 7 + s.seed); yf = yf or (lambda x, z: y)
        jr = random.Random(seed)
        def ax(a, b):
            a, b = a - over, b + over; L = b - a; r_ = min(r, L * .4); k = max(1, round((L - 2 * r_) / step)); return [a, a + r_ * .18] + [a + r_ + (L - 2 * r_) * i / k for i in range(k + 1)] + [b - r_ * .18, b], r_
        X, rx = ax(x0, x1); Z, rz = ax(z0, z1); top, bot = [], []
        for x in X:
            a, b = [], []
            for z in Z:
                ex = min(1, min(x - X[0], X[-1] - x) / rx); ez = min(1, min(z - Z[0], Z[-1] - z) / rz); e = math.sqrt(max(0, 1 - (1 - ex) ** 2)) * math.sqrt(max(0, 1 - (1 - ez) ** 2))
                wx, wz = .03 * nz(z * 3, 5), .03 * nz(x * 3, 9); hh = h * e * (1 + .35 * nz(x * 2.2 + seed, z * 2.2)); q = yf(x, z)
                a.append(fr(V(x + wx * (1 - ex), q - droop * (1 - min(ex, ez)) + hh, z + wz * (1 - ez)))); b.append(fr(V(x + wx * (1 - ex), q - droop * (1 - min(ex, ez)), z + wz * (1 - ez))))
            top.append(a); bot.append(b)
        s.sheet(top, bot, kind=kind, mat=mat, area=area, sub=sub, anchor=anchor, under=lambda i, j: i in (0, len(X) - 2) or j in (0, len(Z) - 2))

# ---------------------------------------------------------------- finishing: contacts, light, chunks, files
def halfs(cv):
    A = []
    for vs in cv:
        n = face_normal(vs)
        if n.length > 1e-10: n = n.normalized(); A.append((n[0], n[1], n[2], n.dot(vs[0])))
    A = np.array(A); c = np.mean([p for vs in cv for p in vs], axis=0); s = np.sign(A[:, 3] - A[:, :3] @ c); s[s == 0] = 1; return A * s[:, None]
def samples(cv, d=.22):
    P = []
    for vs in cv:
        a = np.array(vs); P += list(a); c = a.mean(0); P.append(c); m = len(a)
        for i in range(m):
            e = a[(i + 1) % m] - a[i]; k = int(np.linalg.norm(e) / d)
            for j in range(1, k + 1): q = a[i] + e * j / (k + 1); P.append(q); P.append((q + c) / 2)
    return np.array(P)
def contacts(bigs, tol=.035):
    n = len(bigs); lo, hi = np.zeros((n, 3)), np.zeros((n, 3)); S, HS = [], []
    for i, b in enumerate(bigs):
        S.append(np.array(b['cp']) if b.get('cp') else np.concatenate([samples(c) for c in b['cvx']])); HS.append([halfs(c) for c in b['cvx']]); lo[i], hi[i] = S[i].min(0), S[i].max(0)
    nb = [set() for _ in bigs]
    def touch(a, b, t):
        for h in HS[b]:
            if ((S[a] @ h[:, :3].T - h[:, 3]).max(1) < t).any(): return True
        return False
    for i in range(n):
        for j in np.nonzero(((lo[i] <= hi + tol * 3) & (hi[i] >= lo - tol * 3)).all(1))[0]:
            if j <= i: continue
            t = tol * 2.5 if (not HS[i] or not HS[j]) else tol
            if not HS[i] and not HS[j]:
                if bigs[i]['p'] == bigs[j]['p'] and np.min(np.linalg.norm(S[i][:, None] - S[j][None], axis=2)) < .02: nb[i].add(int(j)); nb[j].add(i)
            elif touch(i, j, t) or touch(j, i, t): nb[i].add(int(j)); nb[j].add(i)
    return nb
def hold(H, big, nb):
    """whatever touches nothing that stands is tied to the nearest thing that does"""
    ok = reach_ok(big, nb, H.parts); _R.clear(); lo, hi = [np.array([np.min([np.min(np.array(c), axis=0) if len(c) else 0 for c in [f['v'] for f in b['faces']]], axis=0) for b in big]), np.array([np.max([np.max(np.array(f['v']), axis=0) for f in b['faces']], axis=0) for b in big])]; good = np.nonzero(ok)[0]; far = []
    for i in range(len(big)):
        if ok[i]: continue
        d = np.linalg.norm(np.maximum(0, np.maximum(lo[good] - hi[i], lo[i] - hi[good])), axis=1); j = int(good[np.argmin(d)]); far.append(float(d.min())); nb[i].add(j); nb[j].add(i)
    if far: print('  tied to the nearest thing: %d chunks, the farthest %.2f m away' % (len(far), max(far)))
def shade(H, faces, R=1.5, rays=22):
    """ambient occlusion + lamplight per vertex of the big faces (in the straight house, before the warp)"""
    P, N = [], []
    for f in faces:
        n = face_normal(f['v']); n = n.normalized() if n.length > 1e-9 else V(0, 1, 0); c = V(*np.mean(f['v'], axis=0))
        for k, v in enumerate(f['v']): m = f['n'][k] if f['n'] else n; P.append(v + (c - v) * .06 + m * .025); N.append(m)
    P, N = np.array(P), np.array(N); g = np.random.default_rng(3); occ = np.zeros(len(P)); acc = np.zeros(len(P))
    B = [(np.min([p for f in c for p in f], axis=0), np.max([p for f in c for p in f], axis=0), halfs(c)) for b in H.bigs if H.parts[b['p']]['k'] not in ('bulb', 'ice', 'glass') for c in b['cvx']]
    def hit(O, D, far):
        """share of each ray that is free: 1 = free"""
        free = np.ones(len(O)); E = O + D * far[:, None]; l, h = np.minimum(O, E), np.maximum(O, E); od = np.argsort(O[:, 0])
        for bl, bh, hs in B:
            idx = np.nonzero((l <= bh).all(1) & (h >= bl).all(1) & (free > 0))[0]
            if not len(idx): continue
            o, d = O[idx], D[idx]; num = hs[:, 3] - o @ hs[:, :3].T; den = d @ hs[:, :3].T
            with np.errstate(divide='ignore', invalid='ignore'): t = num / den
            t0 = np.where(den < -1e-9, t, -np.inf).max(1); t1 = np.where(den > 1e-9, t, np.inf).min(1); bad = ((np.abs(den) <= 1e-9) & (num < 0)).any(1)
            free[idx[(t0 < t1) & (t1 > 1e-3) & (t0 < far[idx]) & ~bad]] = 0
        return free
    rays = int(os.environ.get('RAYS', rays)); jobs = []
    for _ in range(rays):
        d = g.normal(size=(len(P), 3)); d /= np.linalg.norm(d, axis=1)[:, None]; d = d + N; d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; jobs.append((P, d, np.full(len(P), R)))
    lj = []
    warm = np.zeros(len(P))
    for pos, power, rad, nrm in H.lamps:
        d = np.array(pos) - P; L = np.linalg.norm(d, axis=1); near = np.nonzero(L < rad * 3.2)[0]
        if not len(near): continue
        D = d[near] / (L[near][:, None] + 1e-6); k = np.maximum(0, (D * N[near]).sum(1) * .8 + .2); go = np.nonzero(k > .02)[0]; lj.append((near, L[near], k, go, power, rad)); jobs.append((P[near[go]], D[go], np.maximum(.01, L[near[go]] - .22)))
    global _HIT; _HIT = (hit, jobs)
    with multiprocessing.get_context('fork').Pool() as po: res = po.map(_job, range(len(jobs)), chunksize=1)
    ao = .3 + .7 * (sum(res[:rays]) / rays) ** .9
    for (near, L, k, go, power, rad), fr_ in zip(lj, res[rays:]): f = np.ones(len(near)); f[go] = fr_; warm[near] += power * k * (.12 + .88 * f) / (1 + (L / rad) ** 2)
    i = 0
    for f in faces: m = len(f['v']); f['ao'] = ao[i:i + m]; f['warm'] = np.minimum(1, warm[i:i + m]); i += m
def _job(i): return _HIT[0](*_HIT[1][i])
class Mesh:
    def __init__(s): s.pos, s.nrm, s.uv, s.col, s.tile, s.chunk, s.idx = [], [], [], [], [], [], []
    def face(s, f, chunk, o, warp, jit):
        b = len(s.tile); vs = [warp(p) for p in f['v']]
        if f['n']: ns = f['n']
        else: n = face_normal(vs); n = n.normalized() if n.length > 1e-10 else V(0, 1, 0); ns = [n] * len(vs)
        for k, p in enumerate(vs):
            s.pos += [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; s.nrm += ns[k][:3]; s.uv += f['uv'][k]; g = f['t'] == T['GLOW']; a = 1. if g else f['ao'][k] * jit
            s.col += [max(0, min(255, int(c * a * 255 + .5))) for c in f['c']] + [int(255 * (f.get('ph') or 0)) if g else int(255 * f['warm'][k])]; s.tile.append(f['t']); s.chunk.append(chunk)
        for i in range(1, len(vs) - 1): s.idx += [b, b + i, b + i + 1]
def coat(H, I, W):
    """H.coat = [(corners, tile, uv, normals or None), ...]: the same house as a few big plain faces, for far away. Its colour and light come from the nearest real faces with the same paint"""
    M = Mesh(); P, N, C, Tl = np.array(I.pos).reshape(-1, 3), np.array(I.nrm).reshape(-1, 3), np.array(I.col).reshape(-1, 4), np.array(I.tile)
    for vs, tile, uv, ns in H.coat:
        w = [W(p) for p in vs]; n = face_normal(w).normalized(); base = len(M.tile); own = np.nonzero((Tl == tile) & (N @ np.array(n) > .6))[0]; own = own if len(own) else np.nonzero(Tl == tile)[0]
        for k, p in enumerate(w):
            d = ((P[own] - np.array(p)) ** 2).sum(1); q = own[np.argsort(d)[:24]]; m = 1 / (np.sort(d)[:24] + .05); c = (C[q] * m[:, None]).sum(0) / m.sum() if tile != T['GLOW'] else C[own[np.argmin(d)]]
            M.pos += list(p); M.nrm += list((ns[k] if ns else n))[:3]; M.uv += list(uv(vs[k])); M.col += [int(x + .5) for x in c]; M.tile.append(tile); M.chunk.append(0)
        for i in range(1, len(vs) - 1): M.idx += [base, base + i, base + i + 1]
    print('  far coat', len(M.idx) // 3, 'triangles'); return M
def build(H, out):
    t0 = time.time(); rng = random.Random(9); W = H.warp; big = H.bigs
    def ext(fs): a = np.array([W(p) for f in fs for p in f['v']]); return a.min(0), a.max(0)
    for b in big:
        lo, hi = ext(b['faces']); b['c'] = V(*[round(float(x), 4) for x in (lo + hi) / 2]); b['lo'], b['hi'] = lo, hi
    A = np.array([b['c'] for b in big]); lo, hi = V(*A.min(0)), V(*A.max(0)); big.sort(key=lambda b: morton(b['c'], lo, hi)); nb = contacts(big); hold(H, big, nb); t1 = time.time()
    shade(H, [f for b in big for f in b['faces']]); t2 = time.time()
    I, B, S = Mesh(), Mesh(), Mesh(); mb, ms, si = [], [], 0; r3 = lambda a: [round(float(x), 3) for x in a]
    for i, b in enumerate(big):
        src = {}; j = rng.uniform(.93, 1.03)
        for f in b['faces']:
            src.setdefault(f['src'], []).append(f); B.face(f, i, b['c'], W, j)
            if not f['hid']: I.face(f, 0, (0, 0, 0), W, j)
        mao = float(np.mean([x for f in b['faces'] for x in f['ao']])); mw = float(np.mean([x for f in b['faces'] for x in f['warm']])); s0, i0 = si, len(S.idx)
        for fs, v in zip(b['smalls'], b['svol']):
            l, h = ext(fs); c = V(*r3((l + h) / 2))
            for f in fs:
                q = src.get(f['src']) if f['src'] is not None else None
                if q and len(q) == 1 and 'ao' in q[0]:
                    if len(f['v']) == len(q[0]['v']) and f is not q[0] and all((a - b_).length < 1e-6 for a, b_ in zip(f['v'], q[0]['v'])): f['ao'], f['warm'] = q[0]['ao'], q[0]['warm']
                    else:
                        A = np.array(q[0]['v']); D = 1 / (np.linalg.norm(np.array(f['v'])[:, None] - A[None], axis=2) ** 2 + 1e-4); D /= D.sum(1)[:, None]; f['ao'], f['warm'] = D @ q[0]['ao'], D @ q[0]['warm']
                else: k = len(f['v']); f['ao'], f['warm'] = np.full(k, min(1, mao * 1.05)), np.full(k, mw * .7)
                S.face(f, si, c, W, j)
            ms.append(dict(c=r3(c), h=r3((h - l) / 2), b=i)); si += 1
        q = H.parts[b['p']]; q['lo'] = [min(a, x) for a, x in zip(q['lo'], b['lo'])]; q['hi'] = [max(a, x) for a, x in zip(q['hi'], b['hi'])]
        mb.append(dict(c=[round(x, 4) for x in b['c']], lo=r3(b['lo'] - np.array(b['c'])), hi=r3(b['hi'] - np.array(b['c'])), v=round(b['vol'], 5), p=b['p'], n=sorted(nb[i]), a=1 if b['a'] else 0, bb=0, s0=s0, sn=si - s0, i0=i0, i1=len(S.idx)))
    ps = [dict(k=q['k'], w=q['w'], col=[[r3(q['lo']), r3(q['hi'])]] if q['colon'] else [], lo=r3(q['lo']), hi=r3(q['hi'])) for q in H.parts]
    a = np.array(I.pos).reshape(-1, 3); meta = dict(name=H.name, lo=r3(a.min(0)), hi=r3(a.max(0)), parts=ps, eaves=[], wins=[], porch=[], chim=getattr(H, 'chim', None), blocks=[], big=mb, small=ms,
        tris=dict(intact=len(I.idx) // 3, big=len(B.idx) // 3, small=len(S.idx) // 3), verts=dict(intact=len(I.tile), big=len(B.tile), small=len(S.tile)))
    os.makedirs(out, exist_ok=True); raw = os.path.join(out, 'raw.glb'); write(raw, [('intact', I), ('big', B), ('small', S)] + ([('coat', coat(H, I, W))] if getattr(H, 'coat', None) else []))
    gt = os.environ.get('GT', 'npx -y @gltf-transform/cli@4').split(); subprocess.run(gt + ['draco', raw, os.path.join(out, 'house.glb'), '--quantize-position', '14', '--quantize-normal', '8', '--quantize-texcoord', '13', '--quantize-color', '8', '--quantize-generic', '16'], check=True, stdout=subprocess.DEVNULL); os.remove(raw)
    json.dump(meta, open(os.path.join(out, 'house.json'), 'w'), separators=(',', ':'))
    from collections import Counter
    K = Counter()
    for b in big: K[H.parts[b['p']]['k']] += sum((len(f['v']) - 2) for f in b['faces'] if not f['hid'])
    lone = [H.parts[b['p']]['k'] for i, b in enumerate(big) if not reach_ok(big, nb, H.parts)[i]] if len(big) < 5000 else []
    print(H.name, 'parts', len(ps), 'big', len(mb), 'small', len(ms), meta['tris'], meta['verts'], '| glb', os.path.getsize(os.path.join(out, 'house.glb')) // 1024, 'KB json', os.path.getsize(os.path.join(out, 'house.json')) // 1024, 'KB | contacts %.0fs light %.0fs all %.0fs' % (t1 - t0, t2 - t1, time.time() - t0))
    print('  whole, triangles by kind', dict(K.most_common())); print('  NOT HELD:', dict(Counter(lone)))
_R = {}
def reach_ok(big, nb, parts):
    if id(big) in _R: return _R[id(big)]
    ok = [b['a'] for b in big]; q = [i for i, a in enumerate(ok) if a]
    while q:
        i = q.pop()
        if parts[big[i]['p']]['w'] and not big[i]['a']: continue
        for j in nb[i]:
            if not ok[j]: ok[j] = True; q.append(j)
    for _ in range(4):   # weak things lean on weak things, a few deep
        for i in range(len(big)):
            if not ok[i] and any(ok[j] for j in nb[i]): ok[i] = True
    _R[id(big)] = ok; return ok
def write(path, meshes):
    bins = bytearray(); views, accs, gm, nodes = [], [], [], []
    def add(d, ty, comp, typ, tgt, norm=False, mm=False):
        a = np.array(d, dtype=ty); w = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4)[typ]
        while len(bins) % 4: bins.append(0)
        views.append(dict(buffer=0, byteOffset=len(bins), byteLength=a.nbytes, target=tgt)); bins.extend(a.tobytes()); q = dict(bufferView=len(views) - 1, componentType=comp, count=len(a) // w, type=typ)
        if norm: q['normalized'] = True
        if mm: b = a.reshape(-1, w); q['min'], q['max'] = b.min(0).tolist(), b.max(0).tolist()
        accs.append(q); return len(accs) - 1
    for name, M in meshes:
        at = dict(POSITION=add(M.pos, np.float32, 5126, 'VEC3', 34962, mm=True), NORMAL=add(M.nrm, np.float32, 5126, 'VEC3', 34962), TEXCOORD_0=add(M.uv, np.float32, 5126, 'VEC2', 34962), COLOR_0=add(M.col, np.uint8, 5121, 'VEC4', 34962, norm=True),
                  _TILE=add(M.tile, np.float32, 5126, 'SCALAR', 34962), _CHUNK=add(M.chunk, np.float32, 5126, 'SCALAR', 34962))
        gm.append(dict(name=name, primitives=[dict(attributes=at, indices=add(M.idx, np.uint32, 5125, 'SCALAR', 34963), mode=4)])); nodes.append(dict(name=name, mesh=len(gm) - 1))
    while len(bins) % 4: bins.append(0)
    js = json.dumps(dict(asset=dict(version='2.0', generator='santa pieces/houses/_gen'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=gm, accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(bins))]), separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    with open(path, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(bins)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bins), 0x004E4942)); f.write(bins)
