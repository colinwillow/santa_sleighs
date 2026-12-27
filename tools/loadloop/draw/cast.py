# The two of the game in the film: Colin's own drawing of the elf (layers/murray_colin.webp; his name is Murray, the code says roger) on the roof, the concrete garden gnome. Only placed, scaled and lit for the night, never repainted.
#   python3 tools/loadloop/draw/cast.py   (after cut.py; gags.py takes its poses from here). Writes parts/roger.webp, parts/scream.webp (the same grip, mouth torn open) and parts/gnome.webp, tidies the roof in parts/car.webp
import cv2, numpy as np
from cut import L, OUT, K, FIT, W, HH
def load(n): q = cv2.imread(L + n + '.webp', -1).astype(np.float32); c, a = q[:, :, :3], q[:, :, 3] / 255; return despill(c, a), a
def despill(c, a):
    # green left in the half-transparent rim and in the hair
    e = (cv2.erode((a > .97).astype(np.uint8), K(5)) == 0); g = np.maximum(c[:, :, 0], c[:, :, 2]) * 1.02; c[:, :, 1] = np.where(e & (c[:, :, 1] > g + 18), g, c[:, :, 1]); return c
def night(c, a, to, dark=.80, warm=.55, teal=.5, r=.05):
    """to = where the jets are, seen in this picture (x right, y down)"""
    h, w = a.shape; ys, xs = np.where(a > .5); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); S = max(x1 - x0, y1 - y0); n = np.hypot(*to); tx, ty = to[0] / n, to[1] / n; y, x = np.indices((h, w)).astype(np.float32)
    side = np.clip(.5 + ((x - (x0 + x1) / 2) * tx + (y - (y0 + y1) / 2) * ty) / S, 0, 1)[:, :, None]
    soft = lambda dx, dy, k: 1 - cv2.GaussianBlur(cv2.warpAffine(a, np.float32([[1, 0, -dx * S * k], [0, 1, -dy * S * k]]), (w, h)), (0, 0), S * k * .7)
    lum = c @ np.float32([.15, .55, .30]); g = c * 1.06 - lum[:, :, None] * .06; lo = g * np.float32([.76, .69, .60]) + np.float32([9, 6, 1]); hi = g * np.float32([.80, .94, 1.08]); o = (lo * (1 - side) + hi * side) * (dark / .8)
    o += (np.float32([30, 96, 190]) * (g / 255 * .8 + .2)) * (soft(tx, ty, r) * warm)[:, :, None]; o += (np.float32([110, 100, 48]) * (g / 255 * .6 + .3)) * (soft(-tx * .5, -.86 if ty == 0 else -ty, r * .6) * teal * (1 - side[:, :, 0]))[:, :, None]; return np.clip(o, 0, 255)
KR, X0, ROOF = .207, 457, 449
def lay(c, a, M):
    # area-true shrinking: blur first, then warp
    k = np.hypot(M[0][0], M[1][0]); sg = max(0, .42 / k - .3); p = cv2.GaussianBlur(np.dstack([c * a[:, :, None], a]), (0, 0), sg) if sg > .2 else np.dstack([c * a[:, :, None], a]); q = cv2.warpAffine(p, np.float32(M), (W, HH), flags=cv2.INTER_LINEAR); al = np.clip(q[:, :, 3], 0, 1); return np.clip(np.dstack([q[:, :, :3] / np.maximum(q[:, :, 3:], .02), al * 255]), 0, 255).astype(np.uint8)
if __name__ == '__main__':
    # edge = the line his hands hold in the drawing; SC, SX: the scream laid so that its hands lie on those of his drawing (measured along the edge)
    EDGE, SC, SX = 822, .94, 184
    c, a = load('murray_colin'); c = night(c, a, (-1, .15)); cv2.imwrite(OUT + 'roger.webp', lay(c, a, [[KR, 0, X0], [0, KR, ROOF - EDGE * KR]]), [cv2.IMWRITE_WEBP_QUALITY, 96])
    c, a = load('murray_scream'); c = night(c, a, (-1, .15)); cv2.imwrite(OUT + 'scream.webp', lay(c, a, [[KR * SC, 0, X0 + SX * KR], [0, KR * SC, ROOF - 949 * KR * SC]]), [cv2.IMWRITE_WEBP_QUALITY, 96])
    c, a = load('gnome2'); c = night(c, a, (-1, .1), .96, .2, .2); cv2.imwrite(OUT + 'gnome.webp', lay(c, a, FIT['gnome']), [cv2.IMWRITE_WEBP_QUALITY, 94])
    # the roof where the old one lay: no knob, one clean edge
    q = cv2.imread(OUT + 'car.webp', -1); x = np.arange(560, 734); top = np.interp(x, [560, 600, 650, 734], [452, 450.5, 447.5, 446.5])
    for i, t in zip(x, top): q[430:int(t), i, 3] = 0; q[int(t), i, 3] = int(q[int(t), i, 3] * (1 - (t % 1)))
    cv2.imwrite(OUT + 'car.webp', q, [cv2.IMWRITE_WEBP_QUALITY, 95])
