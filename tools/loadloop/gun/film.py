# THE MINIGUN FILM (Colin, Dec 27: "him just like, cigar, him just shooting across the screen back and forth"): 8 seconds that go round, 30 pictures a second.
#   python3 tools/loadloop/gun/film.py OUT tall|side [from to step]   -> OUT/tall000.png ...
# x, y of everything of his in units from his buckle (parts.py), y down. Nothing is random from picture to picture: every picture can be made alone, and time is a ring (rel)
import sys, math, os
from parts import *
T, FPS = 8.0, 30
FORM = {'tall': dict(w=720, h=1560, s=.585, x=360, y=752, loop=(1.06, 1.06)), 'side': dict(w=1560, h=720, s=.45, x=780, y=300, loop=(1.5, .86))}
rel = lambda t, a: (t - a) % T
ramp = lambda x, a, b: min(1., max(0., (x - a) / (b - a))); ease = lambda x: x * x * (3 - 2 * x)
ease1 = lambda x: (lambda c: c * c * (3 - 2 * c))(np.clip(x, 0, 1)); h01 = lambda *k: (math.sin(sum(v * w for v, w in zip(k, (127.1, 311.7, 74.7, 19.3))) + 1.3) * 43758.5453) % 1
# WHERE HE AIMS: 1 = right, 0 = at us, -1 = left. [when he sets off, where to]; a heavy spring behind it: late, a little too far, back
AIM = [(1.4, 0), (2.75, -1), (4.5, 0), (4.95, 1)]
# WHEN HE SHOOTS: the rest from..to; a shot every BEAT pictures; BIG = the one into the lens
REST, BEAT, BIG = (5.8, 7.1), 4, 2.53
n = int(T * 240); th = np.zeros(n); gl = np.zeros(n); a = v = b = bv = 0.; a = 1.; b = 1.
for k in range(3 * n):
    t = (k % n) / 240; g = 1.
    for w, to in AIM:
        if t >= w: g = to
    v += ((g - a) * 150 - v * 15.5) / 240; a += v / 240; bv += ((a - b) * 70 - bv * 8) / 240; b += bv / 240; th[k % n] = a; gl[k % n] = b
at = lambda c, t: float(c[int(round((t % T) * 240)) % n])
def fire(t):
    t %= T; return 0. if REST[0] <= t < REST[1] else 1.
# the pictures in which one drawing takes over from the other: a full flash lies over it, and over the one before and after
pose = lambda i: (lambda a: 1 if a > .5 else -1 if a < -.5 else 0)(at(th, i / FPS)); SWAP = [i for i in range(int(T * FPS)) if pose(i) != pose(i - 1)]
def shot(i):
    # picture i: which shot, how many pictures ago
    i %= int(T * FPS); near = [k for k in SWAP if -1 <= i - k <= 1]
    return (i // BEAT, i % BEAT) if not near else (near[0] * 7 + i, 0)
# the pause: how far the gun has sunk with its weight (0..1, with a small bounce), and the belt with it
def sink(t):
    if t < REST[0]: return 0.
    if t < REST[1] - .12: v = t - REST[0] - .1; return 0. if v < 0 else 1 - math.exp(-v * 6) * math.cos(v * 13)
    return max(0., 1 - (t - REST[1] + .12) / .16)
sag_ = np.zeros(n); q = 0.
for k in range(2 * n): q += ((0. if fire(k % n / 240) else 1.) - q) * 3.2 / 240; sag_[k % n] = q
def heat(t):
    i = int(round((t % T) * FPS)); k, j = shot(i); return fire(t) * (1., .5, .12, 0.)[j]
# how far the barrels have turned (degrees), running down in the rest and ending on a whole sixth, so that the ring closes
sp = np.array([1. if fire(k / 240) else max(0, 1 - ramp(k / 240, REST[0], REST[0] + 1.05)) ** 1.6 if k / 240 < REST[1] - .22 else ramp(k / 240, REST[1] - .22, REST[1]) for k in range(n)]); turn = np.cumsum(sp); turn *= 60 * round(turn[-1] / 240 * 11) / turn[-1]
fed = np.cumsum(np.array([1. if fire(k / 240) else 0. for k in range(n)])); fed *= round(fed[-1] / 240 * 7) / fed[-1]
# THE BELT behind him: from the gun (first) up and over his head and down beside his boot into the snow (last); to the left it is pulled across to that side and stands there in a high bow. The first and the last point are never stretched
LOOP = {1: [(-530, 175), (-600, 20), (-560, -300), (-400, -600), (-40, -770), (330, -690), (520, -330), (545, 250), (520, 900)],
        0: [(-330, 180), (-520, 110), (-565, -210), (-440, -560), (-80, -770), (300, -700), (510, -340), (550, 250), (520, 900)],
        -1: [(330, 170), (350, -60), (300, -330), (290, -590), (400, -740), (520, -620), (570, -260), (560, 280), (520, 900)]}
def spline(P, m=16):
    P = np.array(P, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(P) - 2):
        for u in np.arange(m) / m: o.append(.5 * (2 * P[i] + (P[i + 1] - P[i - 1]) * u + (2 * P[i - 1] - 5 * P[i] + 4 * P[i + 1] - P[i + 2]) * u * u + (3 * P[i] - P[i - 1] - 3 * P[i + 1] + P[i + 2]) * u ** 3))
    return np.array(o + [P[-2]])
# TOYS that come at him: which, when hit, from where, hit where (shares of the picture: tall, side), how big (tall, side), what flies off
HITS = [
    (4, .42, (1.25, .52), (.80, .33), (1.15, .30), (.84, .30), .62, .62, (7, 1, 3, 12, 0)),
    (2, 1.12, (1.3, .95), (.80, .80), (1.1, 1.0), (.90, .72), .95, .85, (6, 8, 4, 13, 10)),
    (3, 1.95, (.5, 1.3), (.27, .86), (.40, 1.35), (.33, .74), 1.05, .82, (14, 3, 1, 13, 0)),
    (5, 2.36, (1.2, .9), (.76, .88), (.72, 1.4), (.68, .78), .95, .78, (9, 10, 13, 12, 8)),
    (1, 4.40, (-.3, .90), (.20, .80), (-.10, .95), (.11, .70), 1.0, .88, (5, 3, 1, 11)),
    (0, 3.60, (-.25, .50), (.20, .32), (-.12, .25), (.17, .30), .66, .64, (10, 3, 11, 12, 1)),
    (5, 5.60, (1.3, .98), (.84, .84), (1.12, .9), (.90, .70), .80, .72, (9, 10, 13, 12)),
    (2, 7.62, (1.25, .50), (.82, .34), (1.12, .42), (.80, .34), .60, .60, (6, 0, 13, 1)),
]
# the rabbit's head: off it flies, onto his boot, and there it stays until he shoots again. He does not look
BOOT = dict(hit=4.40, land=5.12, off=7.16, at=(-305, 716), k=.62)
# THE CROWD further back: which, x, size, when hit (side, tall), hops
r = np.random.default_rng(11); CROWD = []
for i in range(26):
    x = (i * .618 + .07) % 1; when = {0: r.uniform(3.1, 4.6), 1: r.uniform(1.6, 2.7), 2: r.uniform(-.7, 1.4)}[int(x * 3)]; CROWD.append((int(r.integers(6)), x, r.uniform(.15, .40), when % T, r.uniform(0, 1), int(r.integers(5, 9))))
CROWD.sort(key=lambda c: c[2])
# how much a place on man_right sinks: the gun and the hand on it, never the head
def low(x, y): return ease1((np.asarray(x, np.float32) - 330) / 520) * ease1((np.asarray(y, np.float32) - 600) / 160)
# CALM (a loading screen, everybody sees it): the light does not follow the single shots. It swells up when he starts, stays with a slow soft waver, sinks in the pause. The fire at the muzzle changes its shape, never its size. Nothing large gets lighter and darker more than 3 times in a second: measure with calm.py
lum_ = np.zeros(n); fla_ = np.zeros(n); q = z = 0.
for k in range(2 * n):
    on_ = fire(k % n / 240); q += (on_ - q) * (9 if on_ else 7) / 240; z += (on_ - z) * (16 if on_ else 13) / 240; lum_[k % n] = q; fla_[k % n] = z
glow = lambda t: at(lum_, t) * (1 + .05 * math.sin(2 * math.pi * t * .75) + .03 * math.sin(2 * math.pi * t * 1.25 + 1)); flame = lambda t: at(fla_, t)
# over the change of drawings the fire swells a little; the one burst into the lens comes over four pictures and goes over six
swell = lambda i: max([0.] + [1 - abs(min((i - k + 120) % 240 - 120, 9) + .5) / 5 for k in SWAP if abs((i - k + 120) % 240 - 120 + .5) < 5])
burst = lambda t: ease(max(0., 1 - max((BIG - t) / .15, (t - BIG) / .24)))
# THE GLOW out of the white core of the fire (Colin: "a little bit of bloom"): 0 = none, 1 = a little, 2 = more. [narrow, nearly white; wide, orange]
BLOOM = float(os.environ.get('BLOOM', 1)); GLOW = [1.15 * BLOOM, 1.7 * BLOOM]
# upright he is as wide as the picture and the fire would be outside: the picture goes along with where he aims, by so much In the pause it comes back, so that what sits on his boot is in the picture
PAN = {'tall': 122, 'side': 0}
class Film:
    def __init__(s, kind):
        s.F = F = FORM[kind]; s.kind = kind; s.tall = kind == 'tall'; w, h = F['w'], F['h']; s.w, s.h = w, h; s.k = F['s']; M = s.M = 40; W, H = w + 2 * M, h + 2 * M
        b = BACK.copy(); g8 = (b[:560] * 255).astype(np.uint8); d = cv2.cvtColor(g8, 6).astype(int) - cv2.cvtColor(cv2.medianBlur(g8, 21), 6); m = ((d > 26) & (cv2.cvtColor(cv2.medianBlur(g8, 21), 6) < 75)).astype(np.uint8); m = cv2.dilate(m, np.ones((5, 5), np.uint8)); nb, lab, st, _ = cv2.connectedComponentsWithStats(m)
        for i in range(1, nb):
            if st[i][4] > 260: m[lab == i] = 0
        b[:560] = cv2.inpaint(g8, m, 4, cv2.INPAINT_TELEA) / 255.
        def view(X, sy, y0, low=0): Y = np.arange(H) - y0; Y = (np.where(Y > low, low + (Y - low) * (1 - .5 * (1 - (1018 * sy - low) / (H - y0 - low)) * 2 * (Y - low) / (H - y0 - low)), Y) if low else Y) / sy; Y = np.clip(Y, 0, 1022); return cv2.remap(b, np.float32(np.tile(X, (H, 1))), np.float32(np.tile(Y[:, None], (1, W))), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).clip(0, 1)
        X = np.arange(W) - M
        if s.tall:
            # upright: the left end of the street with the lamp and the right end with the tall house, moved together; the seam is behind him. Below, the street is drawn out towards us
            sy, y0 = 1.6, -140; z = ease1((X - 330) / 110)[None, :, None]; s.back = view(212 + .74 * X, sy, y0, 1380) * (1 - z) + view(1508 - .74 * (w - X), sy, y0, 1380) * z
        else: sy, y0 = W / 1536, -205; s.back = view((X + M) / W * 1535, sy, y0)
        s.back[:, :, 0] *= .92; s.back *= .92; yy, xx = np.mgrid[:h, :w].astype(np.float32); s.yy, s.xx = yy, xx; s.vig = (1 - .30 * np.clip(np.hypot((xx / w - .5) * 1.0, (yy / h - .5) * 1.0) * 1.6 - .35, 0, 1) ** 1.5)[:, :, None]
        s.ground = (BACK.shape[0] * .835 * sy + y0 - M)
        r = np.random.default_rng(3); s.snow = [(r.uniform(), r.uniform(), int(r.integers(1, 4)), r.uniform(-.06, .06), r.uniform(1.2, 3.4)) for _ in range(110)]
    # one picture onto the frame. M = 2x3 from the picture's own pixels to the frame; lit: takes the light of the shots
    def put(s, spr, M, lit=1., al=1., add=None, tint=None, blur=0):
        M = np.asarray(M, np.float64); k = math.sqrt(abs(np.linalg.det(M[:, :2]))); l = 0
        while k < .56 and l + 1 < len(spr.m): k *= 2; l += 1
        m = spr.m[l]; f = 2 ** l; A = M.copy(); A[:, :2] *= f; A[:, 2] = M[:, :2] @ [(f - 1) / 2] * 2 @ [1, 1] if False else M[:, 2] + M[:, :2] @ np.array([(f - 1) / 2] * 2)
        hh, ww = m.shape[:2]; c = A @ np.array([[0, ww, 0, ww], [0, 0, hh, hh], [1, 1, 1, 1]]); e = 2 + int(blur * 2); x0, y0 = np.floor(c.min(1)).astype(int) - e; x1, y1 = np.ceil(c.max(1)).astype(int) + e; x0, y0, x1, y1 = max(0, x0), max(0, y0), min(s.w, x1), min(s.h, y1)
        if x1 <= x0 or y1 <= y0: return
        A[:, 2] -= [x0, y0]; o = cv2.warpAffine(m, A, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
        if blur > .6: o = cv2.GaussianBlur(o, (0, 0), blur)
        s.lay(o, x0, y0, lit, al, tint)
    def lay(s, o, x0, y0, lit=1., al=1., tint=None):
        y1, x1 = y0 + o.shape[0], x0 + o.shape[1]; c = o[:, :, :3]
        if lit: c = c * (1 + (s.L[y0:y1, x0:x1] - 1) * lit)
        if tint is not None: c = c * np.float32(tint)
        if s.o.shape[2] == 4: c = o
        d = s.o[y0:y1, x0:x1]; d *= 1 - o[:, :, 3:] * al; d += c * al
    def spin(s, spr, x, y, k, deg=0, sx=1., sy=1., flip=False, **q):
        c, n = math.cos(math.radians(deg)), math.sin(math.radians(deg)); f = -1 if flip else 1; A = np.array([[c, -n], [n, c]]) @ np.diag([k * sx * f, k * sy]); s.put(spr, np.column_stack([A, np.array([x, y]) - A @ np.array(spr.at)]), **q)
    def pic(s, i):
        t = i / FPS; F, K = s.F, s.k; w, h = s.w, s.h; th_, vel = at(th, t), (at(th, t + 1 / 60) - at(th, t - 1 / 60)) * 30; lag = at(gl, t); p = 'r' if th_ > .5 else 'l' if th_ < -.5 else 'm'; P = POSE[p]; side = {'r': 1, 'm': 0, 'l': -1}[p]; res = th_ - side
        no, ago = shot(i); swap = any(-1 <= i % 240 - k <= 0 for k in SWAP); f = heat(t); on = fire(t); big = burst(t); lum = glow(t); kick = f * (1 if not big else 2.2)
        # the shaking of the camera
        shx = (h01(no, 1) - .5) * 9 * f * K / .5 + (h01(i, 3) - .5) * 16 * big; shy = (h01(no, 2) - .5) * 8 * f * K / .5 + (h01(i, 4) - .5) * 16 * big
        # HIM: the turn is a slide, a lean and a squeeze about the belt, the more the lower: hardest where the two drawings change
        breath = math.sin((t - 5.7) * 2.4) * (1 - on); pan = lag * PAN[s.kind] * (1 - .72 * at(sag_, t)); cx = s.cx = F['x'] - pan; gx = -lag * 16 - pan * .16; bx = cx + shx * .6; by = F['y'] + shy * .6; k = K * P['k']
        A = np.array([[1 - .16 * abs(res), res * .30], [res * .05, 1 + .012 * breath * (1 - on)]]) * k; off = np.array([(res * 62 - side * (4 + 7 * kick) + side * 6) * K, (3.0 * kick + abs(res) * 14 - 3 * breath) * K]); org = np.array([bx, by]) + off
        dn = sink(t) * 62 if p == 'r' else 0.; U = lambda x, y: org + A @ (np.array([x, y + (dn * low(x, y) if dn else 0)], float) - P['at'])
        rx, ry, ra, rb = P['ring']; mz = U(rx + P['tube'][0], ry + P['tube'][1]); s.mz = mz
        # LIGHT of the shots, at every pixel: warm, from the muzzle
        R = (560 if s.tall else 620) * (1 + big); d2 = ((s.xx - mz[0]) ** 2 + (s.yy - mz[1]) ** 2) / R ** 2; fl = np.exp(-d2 * .9) + .22; amb = .88; s.L = amb * np.float32([1.02, .98, .90]) + (lum * .42 + big * .45) * fl[:, :, None] * np.float32([.30, .66, 1.0])
        # street
        ox, oy = gx + shx * .5 + s.M, shy * .5 + s.M; Z = np.float32([[1, 0, -ox], [0, 1, -oy]]); s.o = cv2.warpAffine(s.back, Z, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); s.o *= amb + (s.L - amb) * .40
        s.flakes(t, 0)
        s.crowd(t, gx + shx * .5)
        s.belt(t, lag, bx + off[0] * .5, by + off[1] * .5, K, f)
        s.mound(fx0 := bx, by, K)
        # shadow, legs, what lies on the ground
        fx, fy = cx + shx * .5, F['y'] + shy * .5; sh = np.exp(-(((s.xx - fx) / (560 * K)) ** 2 * 1.6 + ((s.yy - fy - 965 * K) / (70 * K)) ** 2))[:, :, None]; s.o *= 1 - .72 * sh
        for q in range(12):
            x = (h01(q, 5) * 2 - 1) * (.62 if s.tall else 1.5) * 760; y = 900 + h01(q, 6) * 190; hop = f * 7 * h01(q, no); s.spin(BITS[(4, 15)[q % 2]], fx + x * K, fy + (y - hop) * K, .40 * K * (1 + (y - 900) / 300), h01(q, 7) * 360 + hop * 2, lit=1)
        s.put(LEGS, [[K, 0, fx - LEGS.at[0] * K], [0, K, fy - LEGS.at[1] * K + kick * 1.0]])
        s.boot(t, fx, fy, K, f, no)
        # upper body: beard and belly shake, the face never
        m = P['m']; H0, W0 = m.shape[:2]; jx, jy = (h01(no, 8) - .5), 1 if no % 2 else -1; wob = kick * 1.0 + min(1.2, abs(vel) * .12)
        if wob > .02 or dn:
            g = 4; Y, X = np.mgrid[0:H0:g, 0:W0:g].astype(np.float32); D = 0; E = 0
            for (cx, cy, rr), am in ((P['beard'], (15 * jx - vel * 3.0, 9 * jy)), (P['belly'], (3 * jx, 8 * -jy))):
                e = np.exp(-((X - cx) ** 2 + (Y - cy) ** 2) / rr ** 2); D = D + e * am[0] * min(1, wob); E = E + e * am[1] * min(1, wob)
            if dn: E = E + dn * low(X, Y)
            m = cv2.remap(m, cv2.resize(X - D, (W0, H0)), cv2.resize(Y - E, (W0, H0)), cv2.INTER_LINEAR)
        m = cv2.resize(m, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA) if k < .75 else m; q = 2 if k < .75 else 1
        B = A * q; e = org - A @ np.array(P['at'], float) + A @ np.array([(q - 1) / 2] * 2); s.up = lay = cv2.warpAffine(m, np.column_stack([B, e]), (w, h), flags=cv2.INTER_LINEAR); s.o, keep = np.zeros((h, w, 4), np.float32), s.o
        full = s.o; full += lay; s.o = full; L0, s.L = s.L, np.dstack([s.L, np.ones((h, w), np.float32)]); s.L[:, :, :3] = 1; s.rotor(t, P, U, A); s.L = L0; full, s.o = s.o, keep
        n_ = int(abs(vel) * 340 * K / FPS * .55) | 1
        if n_ > 4: full = cv2.blur(full, (n_, 1))
        s.lay(full, 0, 0)
        s.lids(t, U, A, P) if p == 'r' else None
        s.cigar(t, U, P, i, side)
        s.smoke(t, mz)
        s.toys(t, K)
        s.halo = None; s.muzzle(t, i, p, P, mz, K, f, big, no, ago, swap)
        s.brass(t, K, i)
        if s.halo is not None: s.o += s.halo * (1 - .5 * np.clip(s.o, 0, 1))
        s.flakes(t, 1)
        o = s.o * s.vig
        # GLOW: what is bright bleeds, wide and narrow
        sm = cv2.resize(o, (w // 4, h // 4), interpolation=cv2.INTER_AREA); br = np.clip(sm - .72, 0, 2) * np.float32([.55, .85, 1.1]); gl_ = cv2.GaussianBlur(br, (0, 0), 5) * .5 + cv2.GaussianBlur(br, (0, 0), 22) * (.6 + big * .4); o = o + cv2.resize(gl_, (w, h), interpolation=cv2.INTER_LINEAR)
        o = np.where(o > .8, .8 + (1 - np.exp(-(o - .8) / .22)) * .2, o); return (o.clip(0, 1) * 255 + .5).astype(np.uint8)
    # THE BARRELS from the front, round and round: the ring stands, seven barrels on it stick out
    def rotor(s, t, P, U, A):
        rx, ry, ra, rb = P['ring']; tx, ty = P['tube']; S = np.diag([ra / 384, rb / 384]); C = A @ S; c = U(rx, ry); s.put(RIM, np.column_stack([C, c - C @ np.array(RIM.at)]), lit=0)
        deg = at(turn, t); v = (at(turn, t + 1 / 240) - at(turn, t - 1 / 240)) % 3600 * 4 if .01 < t < 7.99 else 11 * 60 / FPS; n = 3 if v > 8 else 1; flat = tx == 0; low = 28 * rb / 384
        for j in range(n):
            al = 1 / (j + 1); keep = s.o.copy() if j else None; g = math.radians(deg - v * .55 * j / max(1, n)); B = sorted([(math.sin(g + q * math.pi / 3 + math.pi / 6) * 240, math.cos(g + q * math.pi / 3 + math.pi / 6) * 240) for q in range(6)] + [(0, 0)], key=lambda z: -z[0] * np.sign(tx or 1))
            for x, y in B:
                o = np.array([rx, ry + low]) + S @ [x, y]
                if not flat:
                    for z in np.linspace(0, .97, 26): q = U(*(o + np.array([tx, ty]) * z)); D = C * (1.0 - .04 * z); s.put(TUBE, np.column_stack([D, q - D @ np.array(TUBE.at)]), lit=0)
                q = U(*(o + np.array([tx, ty]))); s.put(MOUTH, np.column_stack([C, q - C @ np.array(MOUTH.at)]), lit=0)
            if j: s.o[...] = keep * (1 - al) + s.o * al
            elif n > 1 and False: pass
    def belt(s, t, lag, x, y, K, f):
        # in the turn its near end goes along behind him to the other hand
        a = max(-1.1, min(1.1, lag)); lx, ly = s.F['loop']; vel = (at(gl, t + .02) - at(gl, t - .02)) * 25; e = ease(max(0, min(1, a))); g = ease(max(0, min(1, -a))); P = [np.array(LOOP[0][q]) * (1 - e - g) + np.array(LOOP[1][q]) * e + np.array(LOOP[-1][q]) * g for q in range(9)]; sg = at(sag_, t)
        # the whip: a wave runs along it from the gun, stronger while he shoots and turns
        am = 13 * fire(t) + 7 + min(40, abs(vel) * 10)
        for q in range(1, 8): z = 2 * math.pi * (2 * t / 1.0 if fire(t) else t) - q * 1.15; P[q] = P[q] + np.array([math.sin(z) * am - vel * 26 * math.sin(math.pi * q / 8), math.cos(z * 1 + .7) * am * .8])
        P = [p + np.array([0, sg * max(0, -p[1]) * .27]) for p in P]; P[0][1] += 20 * sink(t); C = spline([(p[0] * (1 + (lx - 1) * min(1, q / 2)), p[1] * (ly if p[1] < 0 else 1)) for q, p in enumerate(P)]); seg = np.hypot(*np.diff(C, axis=0).T); Lc = np.concatenate([[0], np.cumsum(seg)]); tot = Lc[-1]; pos = 0; lst = []; ph = at(fed, t) % 1; N0 = len(LINK); size = lambda u: 1.22 - .40 * ease(min(1, u / .45)) + .22 * ease(max(0, u - .5) / .5)
        u = -ph * PITCH; idx = int(at(fed, t))
        while u < tot: lst.append((u, idx)); u += PITCH * size(max(0, u) / tot) * .98; idx += 1
        for u, j in reversed(lst):
            if u < 0: continue
            z = size(u / tot) * .98; px, py = np.interp(u, Lc, C[:, 0]), np.interp(u, Lc, C[:, 1]); qx, qy = np.interp(min(tot, u + 14), Lc, C[:, 0]) - np.interp(max(0, u - 14), Lc, C[:, 0]), np.interp(min(tot, u + 14), Lc, C[:, 1]) - np.interp(max(0, u - 14), Lc, C[:, 1]); deg = math.degrees(math.atan2(qy, qx)); fl = False
            s.spin(LINK[j % N0], x + px * K, y + py * K, z * K, deg, sy=-1 if fl else 1, tint=(1 - .22 * u / tot,) * 3)
    def mound(s, x, y, K):
        # the snow the belt comes out of
        lx = s.F['loop'][0]; s.spin(SNOW, x + 535 * lx * K, y + 925 * K, .95 * K, 0, tint=(1.0, .95, .9))
    def crowd(s, t, px):
        for q, (kind, x, z, when, ph, hops) in enumerate(CROWD):
            z *= 1.0 if s.tall else .72; r = rel(t, when); d = (z / (1 if s.tall else .72) - .15) / .25; gx = (x * 1.1 - .05) * s.w + px; gy = s.ground + (20 + 130 * d) * (1 if s.tall else .62); life = T - r
            if r < 1.0: s.burst(r, gx, gy - 60 * z, z * .95, q, (q, q + 3, q + 7, q + 11), small=True)
            if r > 1.5:
                far = ramp(r, 1.5, 3.5); hop = abs(math.sin((t * hops / T * 4 + ph) * math.pi)); zz = z * (.35 + .65 * ease(far)); sq = 1 + .10 * (hop - .5)
                s.spin(TOYS[kind], gx + (1 - far) * (s.w * .5 - gx) * .3, gy - (150 * hop + 160) * zz, zz, (hop - .5) * 14 * (1 if q % 2 else -1), sx=1 / sq, sy=sq, flip=x > .5 and q % 2 == 0, tint=(.80, .74, .70), lit=1.1)
    def burst(s, r, x, y, z, seed, bits, small=False, up=1.):
        S = 1 if small else 1.0
        if r < 3 / FPS: s.spin(STAR[seed % 3], x, y, z * (1.25, 1.0, .6)[min(2, int(r * FPS + .01))], h01(seed, 1) * 360, lit=0)
        for q in range(3):
            a = h01(seed, q, 2) * 6.28; rr = 150 * z * (1 - math.exp(-r * 6)); age = r / (.75 + .2 * h01(seed, q)); 
            if 0 < age < 1: s.spin(PUFF[min(15, int(2 + age * 14))], x + math.cos(a) * rr, y + math.sin(a) * rr * .7 - 90 * z * r, z * 1.15, h01(seed, q, 5) * 40 - 20, flip=q % 2, lit=.55, tint=SMOKE)
        for q, b in enumerate(bits):
            a = -1.57 + (h01(seed, q, 3) - .5) * (3.6 if small else 2.2) + (0 if small else (.75 if x > s.w / 2 else -.75)); v = (700 + 700 * h01(seed, q, 4)) * z; px = x + math.cos(a) * v * r; py = y + math.sin(a) * v * r * up + 1500 * z * r * r; s.spin(BITS[b % 18], px, py, z * (.8 + (0 if small else r * .6)), (h01(seed, q, 6) - .5) * 1500 * r + 360 * h01(seed, q, 7))
    def toys(s, t, K):
        for q, (kind, hit, a, b, a2, b2, k1, k2, bits) in enumerate(HITS):
            if not s.tall: a, b, k = a2, b2, k2 * .78
            else: k = k1 * .80
            r = rel(t, hit); lead = .62
            if r > T - lead:
                u = 1 - (T - r) / lead; x = a[0] + (b[0] - a[0]) * u; y = a[1] + (b[1] - a[1]) * u - .10 * math.sin(math.pi * u); st = 1 + .16 * math.cos(u * math.pi); dr = 1 if b[0] > .5 else -1; s.spin(TOYS[kind], x * s.w, y * s.h, k * (.72 + .28 * u), dr * (22 - 34 * u), sx=1 / st, sy=st, flip=dr < 0 and kind in (4, 2))
            elif r < 1.3: s.burst(r, b[0] * s.w, b[1] * s.h, k * .95, q + 50, bits)
    def boot(s, t, x, y, K, f, no):
        B = BOOT; r = rel(t, B['hit']); land, off = B['land'] - B['hit'], B['off'] - B['hit']; q = HITS[4]; b = (q[3] if s.tall else q[5]); sx, sy = b[0] * s.w, b[1] * s.h; ex, ey = x + B['at'][0] * K, y + B['at'][1] * K; k = B['k'] * K / .62
        if r > off + .8: return
        if r < land: u = r / land; px, py, dg = sx + (ex - sx) * u, sy + (ey - sy) * u - (330 * K / .66) * 4 * u * (1 - u) * .8, -380 * (1 - u) - 14; k *= 1.25 - .25 * u
        elif r < off: v = r - land; bo = math.exp(-v * 5); px, py, dg = ex, ey - abs(math.sin(v * 11)) * 46 * K * bo - f * 5 * K * h01(no, 9), -14 + 16 * math.sin(v * 9) * bo + f * 5 * (h01(no, 10) - .5)
        else: v = r - off; px, py, dg = ex - 620 * K * v, ey - 900 * K * v + 2300 * K * v * v, -14 - 700 * v
        s.spin(BITS[2], px, py, k, dg)
    def lids(s, t, U, A, P):
        # eyes half shut while he pulls: two lids of his own skin over the upper part of the eyes, with their dark edge. The drawing below is not touched
        c = .62 * ease(ramp(t, 5.95, 6.15)) * (1 - ease(ramp(t, 6.92, 7.04)))
        if c < .02: return
        for poly, line in LIDS:
            up = np.array(poly[0], float); lo = np.array(poly[1], float); mv = up + (lo - up) * c; pts = np.vstack([up, mv[::-1]]); q = np.array([U(*z) for z in pts]); e = np.array([U(*z) for z in mv]); z = 16
            m = np.zeros((s.h, s.w), np.uint8); cv2.fillPoly(m, [np.int32(q * z)], 255, cv2.LINE_AA, 4); m = m.astype(np.float32)[:, :, None] / 255; s.o = s.o * (1 - m) + np.float32(line) * s.L * m
            m = np.zeros((s.h, s.w), np.uint8); cv2.polylines(m, [np.int32(e * z)], False, 255, max(1, round(3.2 * s.k)), cv2.LINE_AA, 4); m = m.astype(np.float32)[:, :, None] / 255; s.o = s.o * (1 - m) + np.float32([.05, .06, .12]) * m
    def cigar(s, t, U, P, i, side):
        K = s.k; tip = U(*P['tip']); pull = ease(ramp(t, 6.12, 6.32)) * (1 - ease(ramp(t, 6.6, 6.78))); d = side or 1; g = .35 + .12 * math.sin(t * 2 * math.pi * 3) + 3.2 * pull; rr = np.hypot(s.xx - tip[0], s.yy - tip[1]); s.o += (np.exp(-(rr / (13 * K)) ** 2) * .55 * g + np.exp(-(rr / (60 * K)) ** 2) * .20 * g)[:, :, None] * np.float32([.10, .45, 1.])
        # its smoke stays where it was let go: each puff remembers where the tip was then
        for q in range(20):
            b = q * T / 20; age = rel(t, b) / 1.5
            if age < 1:
                z = at(th, b); tx = F_tip(s, z); x = tx[0] + (10 + 70 * age) * K * (1 if z >= -.5 else -1); y = tx[1] - 210 * K * age; s.spin(PUFF[min(15, int(age * 15.9))], x + math.sin(age * 5 + q) * 12 * K, y, .52 * K, h01(q, 21) * 50 - 25, flip=q % 2, lit=.6, tint=SMOKE)
        for q in range(9):
            # and then he blows out
            b = 6.72 + q * .04; age = rel(t, b) / (1.0 + .3 * h01(q, 31))
            if age < 1: x, y = U(606, 506); a = -.18 + .5 * (h01(q, 32) - .5); v = 330 * (1 - math.exp(-age * 2.2)); s.spin(PUFF[min(15, int(2 + age * 13.9))], x + math.cos(a) * v * K, y + math.sin(a) * v * K - 90 * age * K, (.75 + .4 * h01(q, 33)) * K, h01(q, 34) * 60 - 30, flip=q % 2, tint=SMOKE)
    def smoke(s, t, mz):
        # from the hot barrels: while he shoots thin, in the rest thick
        K = s.k
        for q in range(80):
            b = q * T / 80; rest = REST[0] - .05 < b < REST[1] - .25; age = rel(t, b) / (1.35 if rest else .8)
            if age >= 1 or (not rest and q % 3): continue
            z = at(th, b); m = F_muz(s, z); x = m[0] + (h01(q, 41) - .5) * (560 if rest else 330) * K + (h01(q, 44) - .3) * 160 * age * K + math.sin(age * 4 + q) * 24 * K; y = m[1] - (150 if rest else 230) * K * h01(q, 42) - (430 if rest else 330) * K * age; s.spin(PUFF[min(15, int(age * 15.9))], x, y, (.70 + .45 * h01(q, 45)) * K, h01(q, 43) * 60 - 30, flip=q % 2, lit=.55, tint=SMOKE)
    def muzzle(s, t, i, p, P, mz, K, f, big, no, ago, swap):
        z = flame(t)
        if z < .05: return
        # a new shape every second picture, all of the same size
        lum = glow(t); no = i // 2; ago = 0; z *= .82 + .30 * swell(i); j = h01(no, 51) - .5; v = no % 3
        if big: v = 0; no = 7
        halo = np.exp(-(((s.xx - mz[0]) ** 2 + (s.yy - mz[1]) ** 2) / ((430 + 500 * big) * K) ** 2))[:, :, None] * np.float32([.10, .42, .85]) * lum * (.24 + big * .3); s.o += halo
        # one fire of two drawings: the big round star behind, the long tongue out of its middle. Where they lie on each other the hotter colour wins, so the white cores are one and no outline runs across them
        keep, s.o = s.o, np.zeros((s.h, s.w, 4), np.float32)
        if p != 'm':
            d = 1 if p == 'r' else -1; s.spin(STAR[(v + 1) % 3], mz[0], mz[1], (2.02 if s.tall else 2.30) * K * z, h01(no, 52) * 360, lit=0); a, s.o = s.o, np.zeros((s.h, s.w, 4), np.float32)
            # upright the tongue comes slanting towards us, so it is shorter and points further down
            lo, wi, dg = (2.75, 1.12, 56) if s.tall else (3.1, .92, 6); s.spin(SIDE[v], mz[0], mz[1], lo * K * z, d * dg + j * 9, sy=wi * 2.9 / lo if not s.tall else wi, flip=d < 0, lit=0); s.o = np.maximum(a, s.o)
        else: s.spin(STAR[v], mz[0], mz[1] + 20 * K, (1.75 * z + 3.7 * big) * K * (1 if s.tall else 1 + .5 * big), h01(no, 53) * 360, lit=0)
        fl, s.o = s.o, keep; s.lay(fl, 0, 0, 0)
        if BLOOM:
            # its white core, small; as strong in every shape, so that the glow stays steady
            c = cv2.resize(np.clip((fl[:, :, 0] - .30) / .35, 0, 1), (s.w // 4, s.h // 4), interpolation=cv2.INTER_AREA); ar = float(c.sum()) / (s.w * s.h / 16); q = min(1.6, .012 / max(ar, 1e-4)) ** .6 * lum; u = s.w / 4 if s.tall else s.h / 4
            na, wd = cv2.GaussianBlur(c, (0, 0), u * .045), cv2.GaussianBlur(c, (0, 0), u * .20) * 4.2; g = np.dstack([na * .62 * GLOW[0] + wd * .06 * GLOW[1], na * .86 * GLOW[0] + wd * .36 * GLOW[1], na * GLOW[0] + wd * .95 * GLOW[1]]) * q
            # on the flame itself only a breath, so that its drawn edges stay
            s.halo = cv2.resize(g, (s.w, s.h), interpolation=cv2.INTER_LINEAR) * (1 - .72 * fl[:, :, 3:])
    def brass(s, t, K, i):
        # cartridges: out of the gun beside him, up in a bow and down; some of them right before the lens
        N = 84
        for q in range(N):
            b = q * T / N
            if not fire(b): continue
            near = q % 9 == 4; r = rel(t, b); life = 1.25
            if r > life: continue
            z = at(gl, b); sd = -1 if z > -.4 else 1; x0 = s.cx + sd * 120 * K; y0 = s.F['y'] + 150 * K; vx = sd * (120 + 620 * h01(q, 61)) - 260 * (h01(q, 62) - .35) * sd; vy = -(1250 + 700 * h01(q, 63)); k = (.50 + .25 * h01(q, 64)) * K * (1 + r * .5)
            if near: k *= 3.4; vx *= 1.5; x0 += sd * 60 * K
            s.spin(BITS[(4, 15)[q % 2]], x0 + vx * r * K * (1 if s.tall else 1.4), y0 + (vy * r + 2300 * r * r) * K, k, h01(q, 65) * 360 + (h01(q, 66) - .5) * 1700 * r, blur=3.2 if near else 0)
    def flakes(s, t, layer):
        for q, (x, y, n, dr, r) in enumerate(s.snow):
            if (q % 4 == 0) != bool(layer): continue
            Y = (y + t / T * n * (2 if layer else 1)) % 1.0; X = (x + math.sin(2 * math.pi * (t / T * n + y)) * dr) % 1.0; rr = r * (1.5 if layer else .8); cv2.circle(s.o, (int(X * s.w * 16), int((Y * 1.04 - .02) * s.h * 16)), int(rr * 16), (.80, .84, .82) if layer else (.55, .60, .58), -1, cv2.LINE_AA, 4)
def where(s, z, what):
    # where the cigar's tip / the muzzle was at an earlier moment, without the shaking
    p = 'r' if z > .5 else 'l' if z < -.5 else 'm'; P = POSE[p]; side = {'r': 1, 'm': 0, 'l': -1}[p]; res = z - side; q = P['tip'] if what == 'tip' else (P['ring'][0] + P['tube'][0], P['ring'][1]); A = np.array([[1 - .16 * abs(res), res * .30], [res * .05, 1]]) * s.k * P['k']
    return np.array([s.cx + res * 62 * s.k, s.F['y']]) + A @ (np.array(q, float) - P['at'])
F_tip = lambda s, z: where(s, z, 'tip'); F_muz = lambda s, z: where(s, z, 'muz')
m = MOUTH.m[0]; u = m.copy(); hh = m.shape[0] // 2; yy, xx = np.mgrid[-hh:hh, -hh:hh]; lit = 1 - .75 * np.clip((yy / hh + .55) / 1.3, 0, 1); band = np.float32([.10, .42, .80])[None, None] * (lit + .45 * np.exp(-((yy / hh + .55) / .12) ** 2))[:, :, None]; u[:, :, :3] = band * m[:, :, 3:]; TUBE = Spr(u.astype(np.float32))
sn = BACK[846:1016, 1290:1530].copy(); y1, x1 = np.mgrid[-1:1:170j, -1:1:240j]; al = np.clip((1 - np.hypot(x1, np.where(y1 < 0, y1 * 1.05, y1 * .9)) + .10 * np.sin(x1 * 9 + 1) + .05 * np.sin(x1 * 21)) * 14, 0, 1)[:, :, None]; SNOW = Spr(np.dstack([sn * al, al]).astype(np.float32)); SMOKE = (.80, .92, .98); PITCH = 44; k0 = 9; LINK = []
for q in range(k0, k0 + 12): z = STRIP[:, int(q * 43.6) - 34:int(q * 43.6) + 34].copy(); z *= np.clip(np.minimum(np.arange(68), 67 - np.arange(68)) / 5, 0, 1)[None, :, None]; LINK.append(Spr(z.astype(np.float32)))
# his lids in man_right: upper edge, how far down they come; skin
LIDS = [(([(483, 433), (497, 428), (512, 431), (522, 437)], [(483, 437), (497, 446), (512, 448), (522, 446)]), (.42, .52, .82)), (([(564, 444), (576, 441), (589, 442), (597, 445)], [(564, 449), (576, 454), (589, 454), (597, 450)]), (.42, .52, .82))]
if __name__ == '__main__':
    out, kind = sys.argv[1:3]; a, b, st = (int(v) for v in (sys.argv[3:] + ['0', '240', '1'][len(sys.argv) - 3:])) ; cv2.setNumThreads(1); F = Film(kind); os.makedirs(out, exist_ok=True)
    for i in range(a, b, st): cv2.imwrite(f'{out}/{kind}{i:03d}.png', F.pic(i), [cv2.IMWRITE_PNG_COMPRESSION, 2])
