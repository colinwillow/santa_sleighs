# From Cyanide (colinwillow/jax tools/fxsty/pen.py), unchanged: the pen, not the drawings.
# tools/fxsty/pen.py -- the pen the effect sheets are drawn with (docs/FX_STYLES.md). A drawing = three masks: V (0 ink .. .3 shadow .. .6 colour .. 1 white-hot), M (0 = colour A, 1 = colour B), A (alpha).
# Everything is drawn SS times too big and averaged down. One seed per drawing: a piece stays where it is from frame to frame and breaks up in place.
import numpy as np, cv2
SS = 3
def smooth(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def n1(x, seed, f=1.0):  # smooth 1-D noise, 0..1
    r = np.random.RandomState(seed).rand(512); x = np.asarray(x, float) * f; i = np.floor(x).astype(int); u = x - i; u = u * u * (3 - 2 * u); return r[i % 512] * (1 - u) + r[(i + 1) % 512] * u
class Cel:
    def __init__(s, w, h, seed=1):
        s.w, s.h, s.seed = w, h, seed; s.W, s.H = w * SS, h * SS; s.V = np.zeros((s.H, s.W), np.float32); s.M = s.V.copy(); s.A = s.V.copy()
        y, x = np.mgrid[0:s.H, 0:s.W].astype(np.float32); s.x, s.y = (x + .5) / SS, (y + .5) / SS
    def noise(s, cell, k=0, cy=None):  # smooth 2-D noise, blobs about `cell` px (cy: other size in y)
        cy = cy or cell; r = np.random.RandomState(s.seed * 97 + k).rand(int(s.h / cy) + 4, int(s.w / cell) + 4).astype(np.float32)
        sx, sy = cell * SS, cy * SS; b = cv2.resize(r, (int(r.shape[1] * sx), int(r.shape[0] * sy)), interpolation=cv2.INTER_CUBIC)[int(sy):int(sy) + s.H, int(sx):int(sx) + s.W]
        return np.clip((b - .5) * 1.25 + .5, .01, 1)   # (never 0: `noise > 0` keeps all of it)
    def paint(s, mask, v, m=None, a=1.0):
        k = np.asarray(mask, np.float32) * a; s.V += (v - s.V) * k
        if m is not None: s.M += (m - s.M) * k
        s.A = np.maximum(s.A, (np.asarray(mask) > 0) * a) if np.isscalar(a) else np.maximum(s.A, k)
    def poly(s, pts):
        im = np.zeros((s.H, s.W), np.uint8); cv2.fillPoly(im, [np.round(np.array(pts) * SS * 16).astype(np.int32)], 1, shift=4); return im > 0
    def disc(s, cx, cy, r, ry=None): return ((s.x - cx) / r) ** 2 + ((s.y - cy) / (ry or r)) ** 2 < 1
    def grow(s, mask, px):  # bigger (px > 0) or smaller by px, round corners
        m = mask.astype(np.uint8)
        if px >= 0: return cv2.distanceTransform(1 - m, cv2.DIST_L2, 5) <= px * SS if m.any() else mask
        return cv2.distanceTransform(m, cv2.DIST_L2, 5) > -px * SS
    def depth(s, mask): return cv2.distanceTransform(mask.astype(np.uint8), cv2.DIST_L2, 5) / SS
    def stroke(s, pts, n=160):  # a path -> S (0..1 along it) and D (signed px across it), for every pixel
        p = np.array(pts, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; u = np.linspace(0, d[-1], n); q = np.c_[np.interp(u, d, p[:, 0]), np.interp(u, d, p[:, 1])]
        im = np.full((s.H, s.W), 255, np.uint8); ids = np.full(1 << 20, 0, np.float32); Q = np.round(q * SS).astype(int)
        for i in range(n - 1): cv2.line(im, tuple(map(int, Q[i])), tuple(map(int, Q[i + 1])), 0, 1)
        dist, lab = cv2.distanceTransformWithLabels(im, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        ys, xs = np.nonzero(im == 0)
        near = np.zeros(lab.max() + 1, np.float32); P = np.c_[xs, ys] / SS; j = np.argmin(((P[:, None] - q[None]) ** 2).sum(2), 1) if len(P) else []
        near[lab[ys, xs]] = np.array(j) / (n - 1); S = near[lab]; i = np.clip((S * (n - 1)).astype(int), 0, n - 2); tx, ty = q[i + 1, 0] - q[i, 0], q[i + 1, 1] - q[i, 1]
        return S, dist / SS * np.sign((s.x - q[i, 0]) * -ty + (s.y - q[i, 1]) * tx + 1e-6)
    def shade(s, mask, R, lx=-.45, ly=-.85, soft=1.2):  # the lit side of a round-looking shape: about -1 (away from the light) .. 1
        h = np.sqrt(np.clip(1 - (1 - np.minimum(s.depth(mask) / R, 1)) ** 2, 0, 1)).astype(np.float32); h = cv2.GaussianBlur(h, (0, 0), soft * SS)
        gx, gy = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=3) / 8 * SS * R, cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=3) / 8 * SS * R; n = np.sqrt(gx * gx + gy * gy + 1); s.nx, s.ny, s.nz = -gx / n, -gy / n, 1 / n
        return s.nx * lx + s.ny * ly
    def ink(s, mask, w=3, rim=0, rv=1.0, rm=0.0):  # the outline: black, and (rim) one more line of colour outside it
        if not mask.any(): return
        if rim: s.paint(s.grow(mask, w + rim), rv, rm)
        s.paint(s.grow(mask, w), 0.0, 0.0)
    def over(s, o):  # another drawing on top of this one
        s.V += (o.V - s.V) * o.A; s.M += (o.M - s.M) * o.A; s.A = np.maximum(s.A, o.A)
    def out(s, pad=2):  # -> h x w x 3 (V, M, A), the outer `pad` px empty so a frame never bleeds into the next
        f = lambda a: cv2.resize(a, (s.w, s.h), interpolation=cv2.INTER_AREA); al = f(s.A); d = np.maximum(al, 1e-4); r = np.dstack([f(s.V * s.A) / d, f(s.M * s.A) / d, al])
        r[:pad] = r[-pad:] = 0; r[:, :pad] = r[:, -pad:] = 0; return np.clip(r, 0, 1)
def arc(cx, cy, rx, ry, a0, a1, n=48): a = np.linspace(a0, a1, n); return np.c_[cx + rx * np.cos(a), cy + ry * np.sin(a)]
def jag(cx, cy, r0, r1, n, seed, squash=1.0, a0=0, a1=2 * np.pi, wob=.35):  # a comic burst: long and short points in turn
    R = np.random.RandomState(seed); P = []
    for i in range(n * 2): a = a0 + (a1 - a0) * (i + R.uniform(-.25, .25)) / (n * 2 - (0 if a1 - a0 > 6 else 1)); r = (r1 * R.uniform(1 - wob, 1) if i % 2 == 0 else r0 * R.uniform(.85, 1.15)); P.append((cx + np.cos(a) * r, cy + np.sin(a) * r * squash))
    return P
