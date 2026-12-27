# THE MINIGUN FILM, its pieces: reads images/feedback/push/loading2/gun and gets them ready. Used by film.py
# Everything of his is measured from his belt buckle (0,0) in the pixels of man_mid; the three upper bodies are drawn at slightly different sizes (POSE.k evens that out)
import cv2, numpy as np, os
ROOT = os.path.abspath(os.path.dirname(__file__) + '/../../..') + '/'
G = ROOT + 'images/feedback/push/loading2/gun/'
def load(f):
    m = cv2.imread(G + f + '.webp', cv2.IMREAD_UNCHANGED).astype(np.float32) / 255; m[:, :, :3] *= m[:, :, 3:]; return m
class Spr:
    # a picture with its smaller versions, colour already multiplied by alpha. at = its own middle
    def __init__(s, m, at=None):
        s.at = at or (m.shape[1] / 2, m.shape[0] / 2); s.m = [m]
        while min(s.m[-1].shape[:2]) > 24 and len(s.m) < 6: s.m.append(cv2.resize(s.m[-1], None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA))
def cells(f, boxes=None):
    m = load(f); n, lab, st, _ = cv2.connectedComponentsWithStats((cv2.dilate(m[:, :, 3], np.ones((5, 5))) > .1).astype(np.uint8)); o = []
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if a < 500: continue
        c = m[y:y + h, x:x + w].copy(); c[lab[y:y + h, x:x + w] != i] = 0; o.append((x, y, np.pad(c, ((4, 4), (4, 4), (0, 0)))))
    return o
# the sheets
def grid(f, nx, ny):
    m = load(f); h, w = m.shape[0] // ny, m.shape[1] // nx; return [m[j * h:(j + 1) * h, i * w:(i + 1) * w] for j in range(ny) for i in range(nx)]
def rows(c, *cut):
    return sorted(c, key=lambda q: (sum(q[1] + q[2].shape[0] / 2 > k for k in cut), q[0]))
FL = [q[2] for q in rows(cells('flash'), 512)]
SIDE = [Spr(m, (m.shape[1] * .13, m.shape[0] * .5)) for m in FL[:3]]; STAR = [Spr(m) for m in FL[3:6]]
TOYS = [Spr(q[2]) for q in rows(cells('toys'), 512)]
BITS = [Spr(q[2]) for q in sorted(cells('bits'), key=lambda q: (q[1] // 60, q[0]))]
g = cv2.imread(ROOT + 'assets/smoke/1_globes.webp', cv2.IMREAD_UNCHANGED).astype(np.float32) / 255; g[:, :, :3] = g[:, :, :3] * g[:, :, 3:] * 1.05
PUFF = [Spr(g[j * 256:j * 256 + 256, i * 256:i * 256 + 256]) for j in range(4) for i in range(4)]
# him: at = the buckle, k = size; tip = the glowing end of the cigar; beard, belly = where he shakes [x, y, how wide]; ring = the front of the barrels [x, y, half wide, half high], tube = how far and where the barrels stick out
POSE = {
    'r': dict(f='man_right', at=(571, 872), k=1.08, tip=(664, 501), beard=(545, 650, 90), belly=(420, 700, 150), ring=(1002, 1126, 272, 343), tube=(74, -4)),
    'm': dict(f='man_mid', at=(557, 615), k=1.0, tip=(716, 253), beard=(600, 400, 95), belly=(480, 480, 160), ring=(615, 1150, 386, 383), tube=(0, 0)),
    'l': dict(f='man_left', at=(470, 717), k=1.0, tip=(326, 305), beard=(420, 480, 95), belly=(520, 580, 160), ring=(58, 1135, 288, 367), tube=(-70, 4))}
for p in POSE.values(): p['m'] = load(p['f'])
LEGS = Spr(load('legs2'), (505, 392))
# the barrels from the front: the ring without its barrels, and one barrel's mouth
mid = POSE['m']['m']; N = 400; face = mid[1150 - N:1150 + N, 615 - N:615 + N] if 1150 + N <= 1536 else np.pad(mid, ((0, 40), (0, 0), (0, 0)))[1150 - N:1150 + N, 615 - N:615 + N]
yy, xx = np.mgrid[-N:N, -N:N].astype(np.float32); rr = np.hypot(xx, yy); disc = lambda r, s=1.5: np.clip((r - rr) / s + .5, 0, 1)[:, :, None]
FACE = face * disc(384)
# its lower half is hidden by the lowest barrel: the upper half once more, upside down and darker
w = np.clip(yy / 60 + .5, 0, 1)[:, :, None]; low = FACE[::-1].copy(); low[:, :, :3] *= .78; FACE = FACE * (1 - w) + np.roll(low, 1, 0) * w
rng = np.random.default_rng(4); grain = cv2.GaussianBlur(rng.normal(0, 1, (2 * N, 2 * N)).astype(np.float32), (0, 0), 2.2); grain /= grain.std()
plate = np.stack([(.055 + .02 * grain * .3), (.20 + .02 * grain), (.40 + .035 * grain)], 2) * (1.12 - .5 * (rr / 330) ** 2)[:, :, None]; plate = np.dstack([plate, np.ones_like(rr)]).astype(np.float32)
RIM = Spr((FACE * (1 - disc(338, 5)) + plate * disc(338, 5)))
m = mid[1181 - 118:1181 + 118, 615 - 118:615 + 118]; y1, x1 = np.mgrid[-118:118, -118:118]; MOUTH = Spr((m * np.clip((113 - np.hypot(x1, y1)) / 1.5 + .5, 0, 1)[:, :, None]).astype(np.float32))
# the belt pulled straight: along its middle line, then cut into cartridges
c = load('chain'); a = c[:, :, 3] > .5; X = np.arange(c.shape[1]); top = np.array([np.argmax(a[:, x]) for x in X], np.float32); bot = np.array([c.shape[0] - np.argmax(a[::-1, x]) for x in X], np.float32)
fit = np.poly1d(np.polyfit(X / 768 - 1, (top + bot) / 2, 11)); my = fit(X / 768 - 1); sl = np.gradient(my); L = np.concatenate([[0], np.cumsum(np.hypot(1, sl))[:-1]]); H = 150; ln = int(L[-1])
sx = np.interp(np.arange(ln), L, X); cy = np.interp(sx, X, my); s1 = np.interp(sx, X, sl); q = np.hypot(1, s1); v = np.arange(H)[:, None] - H / 2
STRIP = cv2.remap(c, (sx - v * s1 / q).astype(np.float32), (cy + v / q).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT).clip(0, 1)
BACK = cv2.imread(G + 'back2.jpg').astype(np.float32) / 255
