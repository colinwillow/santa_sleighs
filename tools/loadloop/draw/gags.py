# The gag poses on one sheet (parts/gags.webp + .json), Santa's sideways look laid onto his face in the drawing (parts/santa_look.webp), and a taller far view.
#   python3 tools/loadloop/draw/gags.py   (after cut.py and world.py)
import cv2, numpy as np, json
from cut import L, OUT, K, FENCE, W, HH
rd = lambda n: cv2.imread(L + n + '.webp')
def key(im): c = im.astype(np.float32); d = c[:, :, 1] - np.maximum(c[:, :, 0], c[:, :, 2]); a = 1 - np.clip((d - 24) / 60, 0, 1); c[:, :, 1] = np.where(d > 12, np.maximum(c[:, :, 0], c[:, :, 2]) * 1.06, c[:, :, 1]); return np.clip(c, 0, 255), a
def parts(im, n): c, a = key(im); q, l, st, _ = cv2.connectedComponentsWithStats((a > .5).astype(np.uint8)); big = sorted(sorted(range(1, q), key=lambda i: -st[i, 4])[:n], key=lambda i: st[i, 0]); return [(np.where(cv2.dilate((l == i).astype(np.uint8), K(2)) > 0, a, 0), c, st[i]) for i in big]
SH = np.zeros((1024, 2048, 4), np.uint8); pos = {}; cx = cy = row = 0
def put(n, c, a, st, h):
    global cx, cy, row; x, y, w, hh = st[:4]; s = np.s_[max(0, y - 3):y + hh + 3, max(0, x - 3):x + w + 3]; k = h / (hh + 6); q = cv2.resize(np.dstack([c[s] * a[s][:, :, None], a[s] * 255]), None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC); q[:, :, :3] /= np.maximum(q[:, :, 3:] / 255, .02); q = np.clip(q, 0, 255).astype(np.uint8); H2, W2 = q.shape[:2]
    if cx + W2 + 6 > 2048: cx, cy, row = 0, cy + row + 6, 0
    SH[cy:cy + H2, cx:cx + W2] = q; pos[n] = [cx, cy, W2, H2, int(x), int(y), int(w), int(hh)]; cx += W2 + 6; row = max(row, H2)
for i, (a, c, st) in enumerate(parts(rd('gnome_hood'), 3)): put('gnome%d' % i, c, a, st, 340)
r = rd('roger_air'); 
for i, (a, c, st) in enumerate(parts(r, 3)[:2]):
    if i == 0:
        # the bit of roof rail he holds comes off beside his fists
        hsv = cv2.cvtColor(r, cv2.COLOR_BGR2HSV); y = np.indices(a.shape)[0]; skin = ((c[:, :, 2] > 150) & (c[:, :, 1] > 95)).astype(np.uint8); skin = cv2.morphologyEx(skin, cv2.MORPH_OPEN, K(3)); keep = cv2.dilate(cv2.morphologyEx(skin, cv2.MORPH_CLOSE, K(8)), K(5)); top = st[1] + 95; a = np.where((y < top) & (keep == 0), 0, a)
        l2 = cv2.connectedComponentsWithStats((a > .5).astype(np.uint8)); b = 1 + np.argmax(l2[2][1:, 4]); a = np.where(cv2.dilate((l2[1] == b).astype(np.uint8), K(2)) > 0, a, 0); st = l2[2][b]
    put('rog%d' % i, c, a, st, 380 if i == 0 else 270)
k = cv2.imread(OUT + 'fence.webp', -1).astype(np.float32); rng = np.random.default_rng(3)
for i, p in enumerate([FENCE[j] for j in (3, 5, 6, 7, 8)]):
    m = np.zeros((HH, W), np.uint8); cv2.fillPoly(m, [np.int32(p)], 255); m = cv2.dilate(m, K(2)); y, x = np.indices((HH, W)); lo = max(q[1] for q in p); jag = np.interp(np.arange(W), np.arange(0, W + 9, 9), rng.random(len(np.arange(0, W + 9, 9))) * 34); a = m / 255. * k[:, :, 3] / 255 * np.clip((lo - 12 - jag[None] - y) / 2, 0, 1); st = cv2.boundingRect((a > .3).astype(np.uint8)); put('board%d' % i, k[:, :, :3], a, st, st[3] * 1.0)
m = k[:, :, 3] / 255; put('fence', k[:, :, :3], m, (0, 966, 516, 570), 570); cv2.imwrite(OUT + 'gags.webp', SH, [cv2.IMWRITE_WEBP_QUALITY, 90]); json.dump(pos, open(OUT + 'gags.json', 'w')); print(pos)
# the look: his own eyes from the drawing without their pupils; draw.js draws the pupils and lets them slide
sa = cv2.imread(OUT + 'santa.webp', -1); j, i2 = np.indices((HH, W))
for (px, py, r), col in [((492.6, 525.6, 3.4), None), ((535.2, 515.6, 2.6), None)]:
    d = np.hypot(i2 - px, j - py); ring = (d > r) & (d < r + 7) & (sa[:, :, :3].min(2) > 125); c = np.median(sa[ring][:, :3], 0); q = np.clip(r + 1 - d, 0, 1)[:, :, None]; sa[:, :, :3] = (sa[:, :, :3] * (1 - q) + c * q).astype(np.uint8)
cv2.imwrite(OUT + 'santa_run.webp', sa, [cv2.IMWRITE_WEBP_QUALITY, 95])
# taller far view: 420 pixels more sky on top
f = cv2.imread(OUT + 'far.webp').astype(np.float32)
if f.shape[0] == HH: up = f[:420][::-1]; bl = cv2.GaussianBlur(up, (0, 0), 30); t = np.linspace(1, 0, 420)[:, None, None]; up = (bl * t + up * (1 - t)) * (1 - .22 * t); st = np.zeros((420, W), np.float32); [cv2.circle(st, (int(rng.integers(0, W)), int(rng.integers(0, 420))), 1, float(rng.random() ** 2 * 190), -1) for _ in range(90)]; up += cv2.GaussianBlur(st, (0, 0), .7)[:, :, None]; cv2.imwrite(OUT + 'far_tall.webp', np.clip(np.concatenate([up, f]), 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
