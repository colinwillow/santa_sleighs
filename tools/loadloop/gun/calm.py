# HOW CALM IS A FILM: how often the whole picture, or any part of it, gets clearly lighter and darker within any second (the film goes round).
#   python3 tools/loadloop/gun/calm.py images/load/gun_t.mp4 ...
# A flash = up and down again (or down and up) by at least 10 % of full light, the darker side below 80 % (the usual rule for screens: at most 3 a second). Light is linear, not the pixel value. strict: the same with 5 %
import cv2, numpy as np, sys
def flashes(y, step, fps=30):
    # turning points that are at least `step` apart, then the most pairs in any second
    y = np.concatenate([y, y, y[:1]]); T = []; lo = hi = y[0]; il = ih = 0; d = 0
    for i, v in enumerate(y):
        if v > hi: hi, ih = v, i
        if v < lo: lo, il = v, i
        if d >= 0 and hi - v >= step and v < .8: T.append(ih); d = -1; lo, il = v, i
        elif d <= 0 and v - lo >= step and lo < .8: T.append(il); d = 1; hi, ih = v, i
    T = np.array(T); return 0 if not len(T) else max(((T >= a) & (T < a + fps)).sum() for a in range(len(y) - fps)) / 2
for f in sys.argv[1:]:
    v = cv2.VideoCapture(f); L = []
    while 1:
        ok, i = v.read()
        if not ok: break
        i = (cv2.resize(i, (64, 64), interpolation=cv2.INTER_AREA) / 255.) ** 2.2; L.append(i @ [.0722, .7152, .2126])
    L = np.array(L); P = {'whole': L.mean((1, 2))[:, None], 'quarters': np.stack([L[:, a:a + 32, b:b + 32].mean((1, 2)) for a in (0, 32) for b in (0, 32)], 1), 'any quarter-sized window': np.stack([L[:, a:a + 32, b:b + 32].mean((1, 2)) for a in range(0, 33, 8) for b in range(0, 33, 8)], 1), 'sixteenths': np.stack([L[:, a:a + 16, b:b + 16].mean((1, 2)) for a in range(0, 64, 16) for b in range(0, 64, 16)], 1)}
    print(f, len(L), 'pictures')
    for k, y in P.items(): print('  %-26s most in a second: %.1f   strict: %.1f   largest step between two pictures: %.3f' % (k, max(flashes(c, .10) for c in y.T), max(flashes(c, .05) for c in y.T), np.abs(np.diff(y, axis=0)).max()))
