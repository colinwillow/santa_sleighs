# python3 pieces/layout/plans/world.py [out.svg]   THE NEIGHBOURHOOD: one ring road through suburb, hill and old town. Metres; x to the east, y to the south (= the game's z). Only straight lines and true arcs.
import sys, os, math, json
here = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(here, '../../../docs/plans')]
from plan import path, pts, length
# corners x, y, radius. The suburb stretch is the street that is built, unmoved: (-110,0) .. (125,46)
RING = [(-5, 0, 38), (46, 46, 38), (203, 46, 43), (203, -78, 20), (233, -108, 20), (233, -250, 43), (-226, -250, 36), (-226, -178, 36), (-12, -178, 24), (-12, -130, 24), (-233, -130, 43), (-233, 0, 43)]
LANE = [(203, -60), (40, -60)]
# height at a point of the ring: (x, y, metres)
HIGH = [(-60, -130, 0), (-60, -178, 5), (-130, -250, 10), (30, -250, 10), (150, -250, 0)]
C = {'hill': '#2f7f93', 'old': '#a02a40', 'sub': '#cf7230', 'nice': '#dba11f'}
PL = [('FROZEN|POND', -204, -66, 36, 34, 'hill'), ('TREE|FARM', -256, -66, 30, 30, 'hill'), ('ICICLE|CAVE', -246, -214, 24, 30, 'hill'), ('SLED|RUN', -100, -223, 24, 42, 'hill'), ('SKI|LIFT', -100, -275, 24, 36, 'hill'), ("SANTA'S|WORKSHOP", 10, -276, 60, 34, 'nice'),
      ('CLOCK|TOWER', 256, -190, 24, 24, 'old'), ('TOY|ALLEY', 227, -52, 30, 30, 'old'), ('MARKET', 180, -20, 30, 30, 'old'), ('TRAM|STOP', 227, 8, 30, 30, 'old'),
      ('SCHOOL', 120, -84, 30, 30, 'sub'), ('BACK|GARDENS', 100, -36, 30, 30, 'sub'), ('DEAD|END', 20, -60, 36, 36, 'sub'), ('GARAGE', -160, -23, 24, 24, 'sub')]
segs = path([(x, y, r) for x, y, r in RING], True); ring = pts(segs, 1.0); L = length(ring + ring[:1])
def dist(p, q=ring): return min(math.hypot(a - p[0], b - p[1]) for a, b in q)
lane = [(LANE[0][0] + (LANE[1][0] - LANE[0][0]) * i / 160, -60) for i in range(161)]
def boxgap(x, y, w, h, q): return min(math.hypot(max(abs(a - x) - w / 2, 0), max(abs(b - y) - h / 2, 0)) for a, b in q)
bad = []
for n, x, y, w, h, c in PL:
    g, s = boxgap(x, y, w, h, ring) - 5, boxgap(x, y, w, h, lane) - 3.5
    if g < 1 or (s < 1 and n != 'DEAD|END'): bad.append(f'{n}: road {g:.1f}, lane {s:.1f}')
    if min(g, s) > 9: bad.append(f'{n}: no door on a street ({min(g, s):.1f})')
for i, a in enumerate(PL):
    for b in PL[i + 1:]:
        if abs(a[1] - b[1]) < (a[3] + b[3]) / 2 and abs(a[2] - b[2]) < (a[4] + b[4]) / 2: bad.append(a[0] + ' on ' + b[0])
print('ring %.0f m, walk %.1f min at 6.5 m/s, skates %.1f min at 12, sleigh %.0f s at 22' % (L, L / 6.5 / 60, L / 12 / 60, L / 22), '| radii', sorted({r for *_, r in RING}), '|', bad or 'no faults')
# houses: both sides of the road, close in the old town, farther apart up the hill
def area(p):
    x, y = p
    if x > 185 and -205 < y < -5: return 'old'
    if y > -40 and -125 < x < 140: return 'sub'
    if y < -235: return 'high'
    if y < -100: return 'hill'
    return 'far'
STEP = {'old': (9, 9.5, 8, 8.5), 'sub': (22, 17, 10, 8), 'hill': (34, 15, 9, 7.5), 'far': (52, 17, 9, 7.5), 'high': (78, 16, 9, 7.5)}; homes = []
def row(q, half=0):
    for k in (-1, 1):
        run = 6 if k > 0 else 14
        for i in range(1, len(q) - 1):
            run += math.hypot(q[i][0] - q[i-1][0], q[i][1] - q[i-1][1]); a = 'sub' if half else area(q[i]); st, off, w, d = STEP[a]
            if run < st: continue
            dx, dy = q[i+1][0] - q[i-1][0], q[i+1][1] - q[i-1][1]; l = math.hypot(dx, dy); x, y = q[i][0] - dy / l * k * off, q[i][1] + dx / l * k * off
            if dist((x, y)) < off - 1.5 or min(math.hypot(x - a_, y - b_) for a_, b_ in lane) < off - 1.5 or any(boxgap(px, py, pw, ph, [(x, y)]) < 5.5 for _, px, py, pw, ph, _ in PL) or any(math.hypot(x - h[0], y - h[1]) < w * .93 for h in homes): continue
            homes.append((x, y, w, d, math.degrees(math.atan2(dy, dx)), a)); run = 0
row(ring); row(lane, 1); print(len(homes), 'houses', {a: sum(h[5] == a for h in homes) for a in STEP})
K = 3.0; X0, Y0, X1, Y1 = -330, -345, 330, 118; X = lambda x: (x - X0) * K; Y = lambda y: (y - Y0) * K; o = []; A = o.append
W, H = (X1 - X0) * K, (Y1 - Y0) * K
A(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W:.0f}" height="{H:.0f}" font-family="DejaVu Sans" font-weight="700"><defs><radialGradient id="g" cx=".45" cy=".25" r=".8"><stop offset="0" stop-color="#f6f8ff"/><stop offset="1" stop-color="#ccd6f0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/>')
for i, (r1, r2) in enumerate(((250, 74), (215, 56), (178, 38))): A(f'<ellipse cx="{X(-60)}" cy="{Y(-262)}" rx="{r1*K}" ry="{r2*K}" fill="#b9c8ea" fill-opacity="{.35+.1*i}" stroke="#92a5d3" stroke-width="2"/>')
import random; R = random.Random(5)
for _ in range(1500):
    x, y = R.uniform(X0, X1), R.uniform(Y0, Y1); e = max(abs(x) / 300, abs(y + 110) / 210)
    if R.random() > e ** 2.2 + .06 or dist((x, y)) < 14 or min(math.hypot(x - a, y - b) for a, b in lane) < 13 or any(boxgap(q[1], q[2], q[3], q[4], [(x, y)]) < 5 for q in PL) or any(math.hypot(x - h[0], y - h[1]) < 11 for h in homes): continue
    s = R.uniform(2.4, 4.2) * K; A(f'<path d="M{X(x):.0f} {Y(y)-s*1.3:.0f}L{X(x)+s*.75:.0f} {Y(y)+s*.6:.0f}H{X(x)-s*.75:.0f}Z" fill="#4c8375" fill-opacity=".8"/>')
def d(S): return 'M%.1f %.1f' % (X(S[0][1][0]), Y(S[0][1][1])) + ''.join((' L%.1f %.1f' % (X(g[2][0]), Y(g[2][1]))) if g[0] == 'L' else ' A%.1f %.1f 0 0 %d %.1f %.1f' % (g[3]*K, g[3]*K, g[4] > 0, X(g[2][0]), Y(g[2][1])) for g in S) + 'Z'
for w, c in ((10.4, '#1d1b3c'), (8.8, '#fff'), (7, '#6b76a6')): A(f'<path d="M{X(203)} {Y(-60)}H{X(38)}" stroke="{c}" stroke-width="{w*K}" fill="none"/>')
for w, c in ((14, '#1d1b3c'), (12.4, '#fff'), (10, '#3b4570')): A(f'<path d="{d(segs)}" fill="none" stroke="{c}" stroke-width="{w*K}"/>')
A(f'<path d="{d(segs)}" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="14 11"/>')
HC = {'old': '#b8475a', 'sub': '#e08a45', 'hill': '#5b9fb0', 'far': '#7f8bb8', 'high': '#5b9fb0'}
for x, y, w, h, a, c in homes: A(f'<g transform="translate({X(x):.1f},{Y(y):.1f}) rotate({a:.1f})"><rect x="{-w*K/2:.1f}" y="{-h*K/2:.1f}" width="{w*K:.1f}" height="{h*K:.1f}" rx="3" fill="{HC[c]}" stroke="#1d1b3c" stroke-width="2"/><path d="M{-w*K/2:.1f} 0H{w*K/2:.1f}" stroke="#fff" stroke-opacity=".7" stroke-width="2"/></g>')
for n, x, y, w, h, c in PL:
    A(f'<rect x="{X(x-w/2)}" y="{Y(y-h/2)}" width="{w*K}" height="{h*K}" rx="10" fill="{C[c]}" stroke="#1d1b3c" stroke-width="3"/>'); T = n.split('|')
    for i, t in enumerate(T): A(f'<text x="{X(x)}" y="{Y(y)+6+(i-(len(T)-1)/2)*19}" font-size="{14 if len(t) < 9 else 13}" fill="#fff" text-anchor="middle">{t}</text>')
A(f'<circle cx="{X(-100)}" cy="{Y(0)}" r="17" fill="#ffd24a" stroke="#1d1b3c" stroke-width="3"/><path d="M{X(-100)-6} {Y(0)-8}l14 8l-14 8z" fill="#1d1b3c"/>')
def lab(x, y, t, c, s=26): A(f'<text x="{X(x)}" y="{Y(y)}" font-size="{s}" fill="{c}" text-anchor="middle" stroke="#f4f7ff" stroke-width="7" paint-order="stroke">{t}</text>')
lab(-40, 40, 'SUBURB (built)', '#a4501a'); lab(-100, 26, 'START', '#1d1b3c', 17); lab(284, -108, 'OLD', '#8a1f34'); lab(284, -98, 'TOWN', '#8a1f34'); lab(-6, -100, 'HAIRPIN', '#1f6172'); lab(110, -276, 'HIGH ROAD', '#1f6172', 22); lab(-60, -325, 'MOUNTAIN', '#4a5c93', 22)
for x, y, h in HIGH: A(f'<text x="{X(x)}" y="{Y(y)+5}" font-size="14" fill="#fff" stroke="#3b4570" stroke-width="6" paint-order="stroke" text-anchor="middle">+{h} m</text>')
A(f'<path d="M{X(230)} {Y(104)}h{100*K}" stroke="#1d1b3c" stroke-width="5"/><text x="{X(280)}" y="{Y(100)}" font-size="17" fill="#1d1b3c" text-anchor="middle">100 m</text>')
A(f'<text x="24" y="{H-20}" font-size="17" fill="#1d1b3c">one ring road, {L:.0f} m: about {L/6.5/60:.0f} min on foot, {L/22:.0f} s by sleigh</text></svg>')
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, 'world.svg'); open(out, 'w').write('\n'.join(o)); json.dump({'RING': RING, 'LANE': LANE, 'HIGH': HIGH, 'PLACES': PL}, open(os.path.join(here, 'world.json'), 'w'), indent=0)
