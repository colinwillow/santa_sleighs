# python3 pieces/layout/plans/draw.py [out folder]   draws every plan in plans.py like docs/plans/draw.py, checks it, and writes <file>.json for the 3D builder
import sys, os, json, math, heapq
here = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [here, os.path.join(here, '../../../docs/plans')]
from plan import path, pts, length, P
from plans import PLANS
S = 150; k = S / P; out = sys.argv[1] if len(sys.argv) > 1 else here
COL = {'hill': '#2f6a78', 'old': '#9a2438', 'sub': '#c06a2c', 'nice': '#e0a020', 'bad': '#1f9a72'}
def draw(Q):
    streets = [(path(v, c), c) for v, c in Q['STREETS']]; run = path(Q['RUN']); ps = [pts(s) for s, _ in streets]; pr = pts(run); every = [p for q in ps for p in q]
    xs = [p[0] for p in every + pr]; ys = [p[1] for p in every + pr]; x0, x1 = math.floor(min(xs + [q[1] for q in Q['PLACES']])) - 1, math.ceil(max(xs + [q[1] + q[4] for q in Q['PLACES']])) + 1; y0, y1 = math.floor(min(ys + [q[2] for q in Q['PLACES']])) - 1, math.ceil(max(ys + [q[2] + q[5] for q in Q['PLACES']])) + 1
    W = (x1 - x0) * S + 80; H = (y1 - y0) * S + 170 + 160; X = lambda x: 40 + (x - x0) * S; Y = lambda y: 170 + (y - y0) * S; o = []; A = o.append
    def d(seg, closed):
        s = 'M%.1f %.1f' % (X(seg[0][1][0]), Y(seg[0][1][1]))
        for g in seg: q = g[2]; s += (' L%.1f %.1f' % (X(q[0]), Y(q[1]))) if g[0] == 'L' else ' A%.1f %.1f 0 0 %d %.1f %.1f' % (g[3] * S, g[3] * S, 1 if g[4] > 0 else 0, X(q[0]), Y(q[1]))
        return s + ('Z' if closed else '')
    A(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" font-family="DejaVu Sans"><rect width="{W}" height="{H}" fill="#eef1fb"/>')
    for i in range(x0, x1):
        for j in range(y0, y1):
            A(f'<rect x="{X(i)+k*7:.0f}" y="{Y(j)+k*7:.0f}" width="{S-k*14:.0f}" height="{S-k*14:.0f}" rx="10" fill="#d9e0f2"/>')
            for a in (0, 1):
                for b in (0, 1): s = (S - k * 14) / 2 - 10; A(f'<rect x="{X(i)+k*7+6+a*(s+8):.0f}" y="{Y(j)+k*7+6+b*(s+8):.0f}" width="{s:.0f}" height="{s:.0f}" rx="5" fill="#fff"/>')
    if Q['SQUARE']:
        x, y, w, h = Q['SQUARE']; A(f'<rect x="{X(x)}" y="{Y(y)}" width="{w*S}" height="{h*S}" rx="{.42*S}" fill="#f6dfb4"/>')
        for f in (.36, .24): A(f'<circle cx="{X(x+w/2)}" cy="{Y(y+h/2)}" r="{w*S*f}" fill="none" stroke="#e3b566" stroke-width="5"/>')
        A(f'<text x="{X(x+w-.72)}" y="{Y(y+h-.3)}" font-size="21" font-weight="700" fill="#8a5a14" text-anchor="middle">THE SQUARE</text>')
    for n, x, y, c, w, h in Q['PLACES']:
        A(f'<rect x="{X(x)+k*6.5:.0f}" y="{Y(y)+k*6.5:.0f}" width="{w*S-k*13:.0f}" height="{h*S-k*13:.0f}" rx="12" fill="{COL[c]}"/>'); L = n.split('|')
        for q, t in enumerate(L): A(f'<text x="{X(x+w/2):.0f}" y="{Y(y+h/2)+7+(q-(len(L)-1)/2)*23:.0f}" font-size="18" font-weight="700" fill="#fff" text-anchor="middle">{t}</text>')
    for a, b in Q['SIDE']:
        for e, c in ((3, '#1a1838'), (1.8, '#fff'), (0, '#7a86b4')): A(f'<path d="M{X(a[0])} {Y(a[1])}L{X(b[0])} {Y(b[1])}" stroke="{c}" stroke-width="{(7+e)*k:.1f}"/>')
    for e, c in zip((3.2, 2, 0), ('#1a1838', '#fff', '#3b4570')):
        for s, cl in streets: A(f'<path d="{d(s, cl)}" fill="none" stroke="{c}" stroke-width="{(10+e)*k:.1f}"/>')
    for s, cl in streets: A(f'<path d="{d(s, cl)}" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="12 9"/>')
    A(f'<path d="{d(run, 0)}" fill="none" stroke="#1a1838" stroke-opacity=".25" stroke-width="{14*k:.1f}" transform="translate(7,13)"/>')
    for e, c in ((3.4, '#1a1838'), (2.4, '#ffc24a'), (0, '#b8283c')): A(f'<path d="{d(run, 0)}" fill="none" stroke="{c}" stroke-width="{(12+e)*k:.1f}"/>')
    A(f'<path d="{d(run, 0)}" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="12 9"/>')
    n = max(3, round(length(pr) / 2))
    for q in range(n): i = int((q + .5) / n * (len(pr) - 4)); a, b = pr[i], pr[i + 3]; A(f'<path transform="translate({X(a[0]):.0f},{Y(a[1]):.0f}) rotate({math.degrees(math.atan2(b[1]-a[1], b[0]-a[0])):.0f})" d="M-13 -11L15 0L-13 11L-6 0z" fill="#fff"/>')
    # checks
    bad = []; cr = []
    for q in ps:
        for a, b in zip(q, q[1:]):
            for c, e in zip(pr, pr[1:]):
                if abs(a[0] - c[0]) > .05 or abs(a[1] - c[1]) > .05: continue
                D = (b[0]-a[0])*(e[1]-c[1]) - (b[1]-a[1])*(e[0]-c[0])
                if abs(D) < 1e-12: continue
                t = ((c[0]-a[0])*(e[1]-c[1]) - (c[1]-a[1])*(e[0]-c[0])) / D; u = ((c[0]-a[0])*(b[1]-a[1]) - (c[1]-a[1])*(b[0]-a[0])) / D
                if 0 <= t < 1 and 0 <= u < 1: cr.append((round(a[0], 2), round(a[1], 2)))
    side = [[(a[0] + (b[0]-a[0]) * i / 200, a[1] + (b[1]-a[1]) * i / 200) for i in range(201)] for a, b in Q['SIDE']]
    gap = lambda q, p, half: min(math.hypot(max(q[1] + .125 - a, 0, a - (q[1] + q[4] - .125)), max(q[2] + .125 - b, 0, b - (q[2] + q[5] - .125))) for a, b in p) * P - half
    rows = []
    for q in Q['PLACES']:
        g = gap(q, every, 5); s = min([99] + [gap(q, z, 3.5) for z in side]); r = gap(q, pr, 6); base = q[3] in ('nice', 'bad'); rows.append((q[0].replace('|', ' '), round(g, 1), round(s, 1), round(r, 1)))
        if g < .5 or s < .5: bad.append(rows[-1][0] + ' is cut by a street')
        if min(g, s) > 3: bad.append(rows[-1][0] + ' has no door on a street')
        if r < 0 and not base: bad.append(rows[-1][0] + ' lies under the run')
    # side streets meet other streets only on straight parts
    straight = [(g[1], g[2]) for s, _ in streets for g in s if g[0] == 'L']; on = lambda p: any(abs((b[0]-a[0])*(p[1]-a[1]) - (b[1]-a[1])*(p[0]-a[0])) < 1e-6 and min(a[0], b[0]) - 1e-6 + (.07 if a[0] != b[0] else 0) <= p[0] <= max(a[0], b[0]) + 1e-6 - (.07 if a[0] != b[0] else 0) and min(a[1], b[1]) - 1e-6 + (.07 if a[1] != b[1] else 0) <= p[1] <= max(a[1], b[1]) + 1e-6 - (.07 if a[1] != b[1] else 0) for a, b in straight)
    near = lambda p: min(math.dist(p, q) for q in every) * P
    for a, b in Q['SIDE']:
        n = int(abs(b[0]-a[0]) + abs(b[1]-a[1]))
        for i in range(n + 1):
            p = (a[0] + (b[0]-a[0]) * i / n, a[1] + (b[1]-a[1]) * i / n)
            if (i in (0, n) or near(p) < 9) and not on(p): bad.append(f'side street meets a bend at {p}')
    for i, q in enumerate(ps):
        for a in range(0, len(q), 5):
            for b in range(a + 60, len(q), 5):
                if math.dist(q[a], q[b]) < .45 and not (Q['STREETS'][i][1] and a + len(q) - b < 60): bad.append('street too close to itself'); break
            else: continue
            break
    # walking
    G = {}
    def link(p, q): w = math.dist(p, q) * P; G.setdefault(p, []).append((q, w)); G.setdefault(q, []).append((p, w))
    def grid(V):
        for a, b in zip(V, V[1:]):
            n = int(abs(b[0]-a[0]) + abs(b[1]-a[1]))
            for i in range(n): link(tuple(round(a[j] + (b[j]-a[j]) * i / n, 3) for j in (0, 1)), tuple(round(a[j] + (b[j]-a[j]) * (i + 1) / n, 3) for j in (0, 1)))
    for v, c in Q['STREETS']: grid([p[:2] for p in v] + ([v[0][:2]] if c else []))
    for s in Q['SIDE'] + Q['FOOT']: grid(s)
    a, b = Q['DOORS']; D = {a: 0}; h = [(0, a)]
    while h:
        l, p = heapq.heappop(h)
        for q, w in G[p]:
            if l + w < D.get(q, 1e9): D[q] = l + w; heapq.heappush(h, (l + w, q))
    walk = D[b] / 6
    if not 80 <= walk <= 100: bad.append(f'base to base {walk:.0f} s')
    sl = sum(length(q) for q in ps) * P; rl = length(pr) * P; hair = sum(1 for v, _ in Q['STREETS'] for p, q in zip(v, v[1:]) if p[2] == .5 and q[2] == .5 and math.dist(p[:2], q[:2]) == 1)
    A(f'<text x="60" y="92" font-size="60" font-weight="700" fill="#1a1838">SANTA SLAYS</text><text x="62" y="138" font-size="28" font-weight="700" fill="#b8283c">THE TOWN / {Q["name"]}</text><rect y="{H-130}" width="{W}" height="130" fill="#1a1838"/>')
    bar = [('STREET', '10 m, %.2f km' % (sl / 1000)), ('SLED RUN', '12 m / +8 m, %d m' % rl), ('HAIRPINS', str(hair)), ('CROSSINGS', str(len(cr))), ('BASE TO BASE', '%d s on foot' % walk)]
    for i, (t, v) in enumerate(bar): x = 60 + i * (W - 100) / 5; A(f'<text x="{x:.0f}" y="{H-82}" font-size="20" font-weight="700" fill="{"#ffc24a" if i == 1 else "#aebbe6"}">{t}</text><text x="{x:.0f}" y="{H-42}" font-size="25" font-weight="700" fill="#fff">{v}</text>')
    A('</svg>'); open(f'{out}/{Q["file"]}.svg', 'w').write('\n'.join(o)); json.dump({a: Q[a] for a in ('name', 'STREETS', 'SIDE', 'SQUARE', 'RUN', 'PLACES', 'HILL') if a in Q}, open(f'{here}/{Q["file"]}.json', 'w'))
    print(Q['name'], f'street {sl:.0f} m, run {rl:.0f} m, {hair} hairpins, over the street at {cr}, base to base {walk:.0f} s'); print('  ', rows); print('   PROBLEMS:' if bad else '   ok', *bad, sep='\n      ' if bad else ' ')
if __name__ == '__main__':
    import plan as A; json.dump({'name': 'PLAN A', 'STREETS': [[A.STREET, False]], 'SIDE': A.SIDE, 'SQUARE': None, 'RUN': A.RUN, 'PLACES': A.PLACES}, open(f'{here}/plan_a.json', 'w'))
    for Q in PLANS: draw(Q)
