# What lies in the snow, painted: art/marks.webp, 512 x 512, one grey picture. look.js puts it into the free fourth channel of the noise, so it costs no memory.
# Eight strips side by side, each 64 points = 0.8 m wide and 512 points = 6.4 m long (runs on at its end). Middle grey = nothing, darker = pressed in (or a twig, dirt), lighter = thrown up.
# 0 boots  1 sled runners  2 one tyre  3 the ridge the plough leaves  4 twigs and grass tips  5 a dog  6 wind lines  7 clods and dirt
import os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
H = os.path.dirname(os.path.abspath(__file__)) + '/art/'; K = 4; W, L = 64 * K, 512 * K; R = np.random.default_rng(11); M = 80 * K
class Strip:
    def __init__(s): s.i = Image.new('L', (W, L), 128); s.d = ImageDraw.Draw(s.i)
    def poly(s, p, v):
        for o in (-L, 0, L): s.d.polygon([(x, y + o) for x, y in p], fill=v)
    def oval(s, x, y, a, b, w, v, rough=.08):
        n = 22; c, q = np.cos(w), np.sin(w); p = []
        for i in range(n):
            t = i / n * 2 * np.pi; r = 1 + R.normal(0, rough); u, z = np.cos(t) * a * r, np.sin(t) * b * r; p.append((x + u * c - z * q, y + u * q + z * c))
        s.poly(p, v)
    def line(s, p, w, v):
        for o in (-L, 0, L): s.d.line([(x, y + o) for x, y in p], fill=v, width=int(w), joint='curve')
def boots():
    s = Strip(); n = 9; step = L / n
    for i in range(n):
        x = W / 2 + (1 if i % 2 else -1) * (.135 * M + R.normal(0, 4)); y = i * step + step / 2 + R.normal(0, 12); w = (1 if i % 2 else -1) * -.14 + R.normal(0, .05)
        s.oval(x + 5, y + 6, 0.105 * M, .215 * M, w, 205); s.oval(x, y - .05 * M, .078 * M, .115 * M, w, 30); s.oval(x, y + .115 * M, .064 * M, .070 * M, w, 30); s.oval(x + 3 * (1 if i % 2 else -1), y + .20 * M, .04 * M, .02 * M, w, 200)
    return s.i
def runners():
    s = Strip()
    for x in (-.25, .25):
        X = W / 2 + x * M; y = 0
        s.line([(X + 13, y) for y in (0, L)], 11, 200)
        while y < L: l = R.uniform(.5, 1.7) * M; s.line([(X, y), (X, min(L, y + l))], R.uniform(13, 19), 30); y += l + R.uniform(.02, .16) * M
    return s.i
def tyre():
    s = Strip(); s.line([(W / 2 - 46, 0), (W / 2 - 46, L)], 10, 200); s.line([(W / 2 + 46, 0), (W / 2 + 46, L)], 14, 205); n = 64
    for i in range(n):
        y = i * L / n
        if R.random() < .06: continue
        for q in (-1, 1): s.poly([(W / 2 + q * 3, y), (W / 2 + q * 36, y + 14), (W / 2 + q * 36, y + 31), (W / 2 + q * 3, y + 17)], 34)
    return s.i
def ridge():
    s = Strip(); y = 0
    while y < L:
        l = R.uniform(.25, .8) * M; w = R.uniform(.05, .10) * M; x = W / 2 + R.normal(0, 9); p = [(x - w, y + 6), (x + w * .3, y - 4), (x + w * .8, y + l * .45), (x + w * .4, y + l), (x - w * .8, y + l * .9)]
        s.poly([(a + w * 1.15, b + 9) for a, b in p], 40); s.poly(p, 215); y += l * R.uniform(.9, 1.25)
    for i in range(26): r = R.uniform(4, 15); x = W / 2 + R.normal(0, .15) * M; y = R.uniform(0, L); s.oval(x + r * .8, y + r * .7, r, r * .8, 0, 45); s.oval(x, y, r, r * .85, 0, 212)
    return s.i
def twigs():
    s = Strip()
    for g in range(5):
        x0, y0 = R.uniform(.3, .7) * W, (g + R.uniform(.2, .8)) * L / 5
        if g % 2:
            for i in range(11): w = R.normal(0, .5); l = R.uniform(.07, .2) * M; x = x0 + R.normal(0, 26); y = y0 + R.normal(0, 20); s.line([(x, y), (x + np.sin(w) * l * .6, y - l * .6), (x + np.sin(w * 1.7) * l, y - l)], R.uniform(5, 8), 12)
            s.oval(x0 + 6, y0 + 22, 52, 14, 0, 200)
        else:
            w = R.uniform(-1.2, 1.2); l = R.uniform(.17, .32) * M; a = np.array([x0 - np.cos(w) * l / 2, y0 - np.sin(w) * l / 2]); e = np.array([x0 + np.cos(w) * l / 2, y0 + np.sin(w) * l / 2]); s.line([tuple(a), tuple((a + e) / 2 + R.normal(0, 7, 2)), tuple(e)], 6, 12)
            for k in (.3, .55, .75): b = a + (e - a) * k; v = w + R.choice([-1, 1]) * R.uniform(.5, .9); s.line([tuple(b), (b[0] + np.cos(v) * l * .28, b[1] + np.sin(v) * l * .28)], 5, 14)
    return s.i
def dog():
    s = Strip(); n = 16
    for i in range(n):
        x = W / 2 + (1 if i % 2 else -1) * .07 * M + R.normal(0, 4); y = (i + .5) * L / n + R.normal(0, 9); s.oval(x + 3, y + 5, 17, 21, 0, 190); s.oval(x, y + 5, 11, 10, 0, 28)
        for k in (-1, 0, 1): s.oval(x + k * 9, y - 9 - (k == 0) * 4, 4.5, 6.5, k * .3, 28)
    return s.i
def wind():
    s = Strip()
    for i in range(15):
        x = R.uniform(.12, .88) * W; y = R.uniform(0, L); l = R.uniform(.5, 1.8) * M; w = R.uniform(5, 13); b = R.normal(0, 12); s.poly([(x, y), (x + b + w, y + l * .4), (x + b * 1.4, y + l), (x + b - w * .3, y + l * .5)], 40 if i % 3 else 208)
    return s.i
def clods():
    s = Strip()
    for g in range(4):
        x0, y0 = R.uniform(.35, .65) * W, (g + R.uniform(.2, .8)) * L / 4
        for i in range(12): r = abs(R.normal(0, 9)) + 3; s.oval(x0 + R.normal(0, 38), y0 + R.normal(0, 60), r * 1.2, r * .8, R.uniform(0, 3), 14 if i % 4 else 205)
    return s.i
O = Image.new('L', (512, 512))
for i, f in enumerate((boots, runners, tyre, ridge, twigs, dog, wind, clods)):
    # soft by one point or so: the shader cuts a hard edge back out of it, at any distance
    im = f(); t = Image.new('L', (W, L * 3)); [t.paste(im, (0, k * L)) for k in range(3)]; t = t.filter(ImageFilter.GaussianBlur(4.5)).crop((0, L, W, 2 * L)).resize((64, 512), Image.LANCZOS); a = np.array(t).astype(float); e = np.clip(np.minimum(np.arange(64), 63 - np.arange(64)) / 4, 0, 1); O.paste(Image.fromarray((128 + (a - 128) * e).round().astype('uint8')), (i * 64, 0))
O.convert('RGB').save(H + 'marks.webp', quality=88, method=6)
