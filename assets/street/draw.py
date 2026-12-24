"""The street set's surfaces, drawn by code (plates.webp).  python3 assets/street/draw.py [preview.jpg]
plates.py holds words for a painted version of the same places in the atlas."""
import math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
HERE = os.path.dirname(os.path.abspath(__file__)); Q = 2; INK = (28, 29, 23); FD = '/usr/share/fonts/'
F = dict(cond=FD + 'opentype/inter/InterDisplay-Black.otf', bold=FD + 'opentype/inter/Inter-Bold.otf', serif=FD + 'truetype/liberation/LiberationSerif-Bold.ttf')
def fbm(w, h, beta, seed, ax=1, ay=1):
    n = 1024; r = np.random.default_rng(seed); fx = np.fft.fftfreq(n) * n * ax; fy = np.fft.fftfreq(n) * n * ay; k = np.hypot(fx[None], fy[:, None]); k[0, 0] = 1
    f = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n))) * k ** -beta).real; f = np.argsort(np.argsort(f.ravel())).reshape(n, n) / (n * n - 1); return np.tile(f, (2, 3))[:h, :w]
class D:
    """one picture: size as in the atlas, drawn twice as big"""
    def __init__(s, w, h, c, seed=1): s.w, s.h, s.seed = w * Q, h * Q, seed; s.i = Image.new('RGB', (s.w, s.h), c); s.d = ImageDraw.Draw(s.i); s.r = random.Random(seed); s.cut = None
    def mask(s, m, c): s.i.paste(Image.new('RGB', s.i.size, c), (0, 0), Image.fromarray((m * 255).astype('uint8'))); s.d = ImageDraw.Draw(s.i)
    def wash(s, c, t, beta=1.6, ax=1, ay=1, k=0): s.mask(fbm(s.w, s.h, beta, s.seed * 31 + k, ax, ay) > t, c)
    def line(s, p, w=3, c=INK, wob=1.2, gap=0):
        q = []
        for a, b in zip(p, p[1:]):
            n = max(1, int(math.dist(a, b) / 12)); q += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
        q = [((x + s.r.uniform(-wob, wob)) * Q, (y + s.r.uniform(-wob, wob)) * Q) for x, y in q + [p[-1]]]
        for a, b in zip(q, q[1:]):
            if s.r.random() >= gap: s.d.line([a, b], fill=c, width=max(1, round(w * Q * s.r.uniform(.7, 1.2))), joint='curve')
    def poly(s, p, c, ink=0): s.d.polygon([(x * Q, y * Q) for x, y in p], fill=c); ink and s.line([*p, p[0]], ink)
    def rect(s, x, y, w, h, c, ink=0): s.poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], c, ink)
    def disc(s, x, y, r, c, ink=0, ry=None): ry = ry or r; s.poly([(x + math.cos(i / 48 * math.tau) * r, y + math.sin(i / 48 * math.tau) * ry) for i in range(48)], c, ink)
    def blob(s, x, y, r, c, j=.4, ry=None): s.poly([(x + math.cos(i / 13 * math.tau) * r * s.r.uniform(1 - j, 1 + j), y + math.sin(i / 13 * math.tau) * (ry or r) * s.r.uniform(1 - j, 1 + j)) for i in range(13)], c)
    def ticks(s, n, l=14, c=INK, w=1.6, slope=None):
        for _ in range(n): x, y, a, q = s.r.random() * s.w / Q, s.r.random() * s.h / Q, s.r.uniform(0, 6.28) if slope is None else slope + s.r.uniform(-.25, .25), s.r.uniform(.3, 1) * l; s.line([(x, y), (x + math.cos(a) * q, y + math.sin(a) * q)], w, c)
    def rust(s, edge=.25, much=.5, tones=((116, 74, 42), (74, 48, 32)), base=1.35, k=5):
        """flaked paint: eats in from the edges, most from below"""
        x = np.linspace(0, 1, s.w)[None]; y = np.linspace(0, 1, s.h)[:, None]; a = s.w / s.h; near = np.minimum(np.minimum(x, 1 - x) * a, np.minimum(y * 1.4, (1 - y) * .75)); f = fbm(s.w, s.h, base, s.seed * 17 + k); g = f - np.clip(near / edge, 0, 1) * .62
        s.mask(g > 1 - much, tones[0]); m = g > 1 - much; e = np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5))) > 0; s.mask(e & ~m, tuple(int(v * .55) for v in tones[1])); s.mask(g > 1 - much * .72, tones[1])
        for _ in range(int(9 * much * 2)): x0 = s.r.random() * s.w / Q; y0 = s.r.uniform(.02, .75) * s.h / Q; s.blob(x0, y0, s.r.uniform(3, 7), tones[1]); s.line([(x0, y0), (x0 + s.r.uniform(-2, 2), y0 + s.r.uniform(14, 60))], 2.2, tones[0], .6)
    def text(s, t, x, y, w, h, c, f='cond', rot=0):
        o = ImageFont.truetype(F[f], 300); b = o.getbbox(t); m = Image.new('L', (b[2] - b[0] + 8, b[3] - b[1] + 8)); ImageDraw.Draw(m).text((4 - b[0], 4 - b[1]), t, 255, font=o); m = m.resize((round(w * Q), round(h * Q)), Image.LANCZOS)
        if rot: m = m.rotate(rot, Image.BICUBIC, expand=True)
        n = fbm(m.width, m.height, 1.2, s.seed + len(t)) < .975; m = Image.fromarray((np.asarray(m) * n).astype('uint8')); s.i.paste(Image.new('RGB', m.size, c), (round(x * Q), round(y * Q)), m); s.d = ImageDraw.Draw(s.i)
    def scrib(s, x, y, w, c=(60, 58, 50), t=1.4): s.line([(x + i, y + s.r.uniform(-1.4, 1.4)) for i in np.arange(0, w, 3.2)], t, c, .7, .13)
YEL, YELD, RED, REDD, CREAM, CRD = (190, 134, 42), (168, 115, 36), (158, 58, 44), (134, 47, 38), (222, 208, 168), (196, 178, 136)
def sheet(w, h, c, d, seed, **k): s = D(w, h, c, seed); s.wash(d, .66, 1.7); s.ticks(int(w * h / 9000), 12); s.rust(**k); return s
def yellow(): return sheet(1024, 512, YEL, YELD, 3, edge=.26, much=.5)
def red(): return sheet(512, 512, RED, REDD, 4, edge=.24, much=.42, tones=((112, 92, 76), (72, 50, 40)))
def zinc():
    s = D(768, 384, (142, 148, 138), 6); s.wash((122, 130, 122), .55, 1.8, 2.5, .5); s.wash((158, 162, 148), .86, 1.6, 2, .6, 3); s.rust(.34, .52, ((132, 92, 60), (92, 62, 42)));
    for x in (120, 330, 560): s.line([(x, 60), (x + s.r.uniform(-6, 6), 250)], 5, (124, 90, 62), 1.5)
    s.ticks(26, 26, w=2); return s
def news():
    s = D(512, 512, (206, 194, 158), 8); s.wash((192, 178, 140), .7); s.text('The Daily Slush', 30, 22, 452, 62, INK, 'serif'); s.line([(24, 98), (488, 98)], 3); s.scrib(30, 108, 130); s.scrib(360, 108, 120); s.line([(24, 118), (488, 118)], 2); s.text('REINDEER', 28, 130, 456, 74, INK); s.text('STILL AT LARGE', 28, 212, 456, 56, INK)
    s.rect(150, 286, 214, 150, (112, 116, 104), 2); s.poly([(150, 436), (150, 380), (236, 330), (330, 392), (364, 376), (364, 436)], (58, 60, 52)); s.rect(268, 300, 30, 66, (46, 47, 40)); s.poly([(268, 300), (277, 312), (284, 298), (298, 308), (298, 290), (268, 290)], (112, 116, 104)); s.disc(330, 312, 11, (190, 184, 156))
    # the reindeer is in the picture, nobody has noticed
    s.disc(196, 352, 11, INK, 0, 8); s.disc(178, 344, 7, INK, 0, 5); s.line([(176, 340), (170, 322), (162, 316)], 2.4); s.line([(171, 326), (177, 316)], 2); s.line([(181, 338), (186, 322)], 2.4); [s.line([(x, 356), (x, 372)], 2.4) for x in (189, 203)]
    for x in (30, 378):
        for y in range(288, 494, 9): s.scrib(x, y, 104)
    for y in range(448, 494, 9): s.scrib(152, y, 98); s.scrib(262, y, 98)
    s.line([(4, 256), (508, 257)], 1.6, (150, 136, 100)); return s
def PHONE(): s = D(512, 128, (232, 210, 140), 9); s.wash((214, 188, 116), .74); s.text('PHONE', 74, 27, 364, 74, INK); s.rect(0, 0, 512, 7, (70, 56, 36)); s.rect(0, 121, 512, 7, (70, 56, 36)); s.ticks(12, 12); return s
def NEWSPAPER(): s = D(512, 128, YEL, 10); s.wash(YELD, .7); s.text('NEWSPAPER', 34, 30, 444, 68, INK); s.rust(.2, .36); return s
def phone():
    s = D(384, 512, (48, 52, 48), 11); s.cut = 1; s.wash((38, 41, 38), .6); s.rect(3, 3, 378, 506, (48, 52, 48), 5); s.wash((38, 42, 38), .62); s.rect(18, 18, 348, 476, (60, 65, 59), 3)
    s.rect(40, 34, 304, 82, (150, 150, 134), 3); [s.rect(62 + i * 62, 50, 36, 9, INK) for i in range(3)]; [s.text(t, 66 + i * 62, 72, 28, 26, INK, 'bold') for i, t in enumerate(['5', '10', '25'])]; s.disc(296, 74, 17, (96, 98, 88), 3); s.line([(284, 74), (308, 74)], 4)
    s.disc(206, 250, 112, (150, 150, 134), 4); s.disc(206, 250, 100, (30, 33, 30), 3)
    for i in range(10): a = -1.0 - i * .5; x, y = 206 + math.cos(a) * 74, 250 + math.sin(a) * 74; s.disc(x, y, 17, (206, 194, 160), 2.4); s.text(str((i + 1) % 10), x - 6, y - 9, 12, 18, INK, 'bold')
    s.disc(206, 250, 38, (214, 172, 78), 3); s.scrib(184, 244, 44); s.scrib(190, 256, 34); s.poly([(272, 330), (284, 318), (296, 338), (282, 346)], (150, 150, 134), 2)
    s.rect(24, 180, 40, 64, (120, 122, 110), 3); s.poly([(20, 176), (74, 176), (74, 190), (36, 190), (36, 206), (20, 206)], (160, 160, 144), 3)
    s.rect(48, 388, 170, 84, (214, 186, 104), 2); [s.scrib(58, 402 + i * 14, 148 - 30 * (i % 2)) for i in range(5)]; s.rect(250, 396, 88, 68, (112, 114, 102), 3); s.rect(262, 408, 64, 44, (24, 26, 23), 2); s.line([(330, 130), (352, 210)], 1.6, (150, 150, 134)); s.ticks(26, 12, (110, 112, 100)); return s
def manhole():
    s = D(512, 512, (92, 80, 66), 12); s.cut = 1; s.wash((112, 84, 60), .7); s.wash((76, 70, 60), .72, k=2); C = 256; dark = (48, 43, 36)
    s.d.ellipse([4 * Q, 4 * Q, 508 * Q, 508 * Q], outline=INK, width=12)
    for r0, r1, n, o in ((206, 232, 40, 0), (164, 196, 28, .5), (124, 154, 20, 0)):
        for i in range(n): a0, a1 = [(i + o + k) / n * math.tau for k in (.12, .88)]; s.poly([(C + math.cos(a) * r, C + math.sin(a) * r) for r, a in [(r0, a0), (r0, a1), (r1, a1), (r1, a0)]], dark, 2)
    for r in (240, 201, 159, 118, 112): s.line([(C + math.cos(i / 60 * 6.2832) * r, C + math.sin(i / 60 * 6.2832) * r) for i in range(61)], 3)
    for i in range(6):
        a = i / 6 * math.tau; X = lambda r, b: (C + math.cos(a + b) * r, C + math.sin(a + b) * r); s.line([X(6, 0), X(94, 0)], 17, INK, .4); s.line([X(6, 0), X(92, 0)], 11, (146, 124, 96), .3)
        for r in (48, 70): [s.line([X(r, 0), X(r + 22, b)], 14, INK, .4) or s.line([X(r, 0), X(r + 20, b)], 8, (146, 124, 96), .3) for b in (.32, -.32)]
    for x in (-1, 1): s.disc(C + x * 104, C, 9, (14, 15, 12), 3, 13)
    s.ticks(50, 12); return s
def drum():
    s = D(512, 512, (166, 116, 66), 13); s.cut = 1; s.wash((146, 98, 54), .6, 1.5, .5, 4); s.wash((184, 136, 82), .85, 1.5, .5, 4, 2)
    for i in range(1, 9): x = i * 512 / 9; s.line([(x, 0), (x + s.r.uniform(-3, 3), 512)], 4); [s.line([(x + s.r.uniform(8, 46), y), (x + s.r.uniform(8, 46), y + s.r.uniform(40, 150))], 1.7, (88, 58, 34), 1.5, .1) for y in (s.r.uniform(0, 380) for _ in range(4))]
    s.d.ellipse([3 * Q, 3 * Q, 509 * Q, 509 * Q], outline=INK, width=12)
    for i in range(12): a = (i + .5) / 12 * math.tau; x, y = 256 + math.cos(a) * 196, 256 + math.sin(a) * 196; s.blob(x + 2, y + 7, 11, (104, 66, 38)); s.disc(x, y, 8, (78, 72, 62), 2.6)
    s.disc(256, 256, 66, (88, 82, 70), 4); [s.disc(256 + math.cos(a) * 50, 256 + math.sin(a) * 50, 6, (60, 55, 48), 2) for a in (.5, 1.55, 2.6, 3.64, 4.7, 5.7)]; s.disc(256, 256, 28, (20, 21, 18), 4); s.text('400 M', 178, 112, 156, 40, (84, 54, 34)); s.text('THIS SIDE ROUND', 132, 356, 250, 24, (84, 54, 34)); return s
def poster():
    s = D(384, 512, (206, 156, 56), 14); s.wash((190, 138, 46), .7); s.text('MILK', 38, 28, 308, 92, (112, 38, 30)); w = [(150, 146), (234, 146), (234, 176), (240, 206), (272, 244), (276, 410), (264, 424), (120, 424), (108, 410), (112, 244), (144, 206), (150, 176)]; s.poly(w, (226, 220, 192), 5); s.rect(143, 134, 98, 22, (150, 96, 44), 4); s.line([(114, 252), (150, 262), (200, 256), (270, 262)], 3); s.poly([(256, 262), (266, 262), (266, 400), (256, 404)], (200, 196, 170))
    B = (74, 42, 32); s.disc(192, 322, 38, B, 0, 34); s.disc(192, 352, 32, B, 0, 22); s.poly([(158, 306), (126, 296), (132, 318), (160, 322)], B); s.poly([(226, 306), (258, 296), (252, 318), (224, 322)], B); s.line([(166, 294), (150, 280), (152, 264)], 9, B); s.line([(218, 294), (234, 280), (232, 264)], 9, B); s.disc(192, 356, 22, (214, 170, 132), 0, 14); [s.disc(192 + k * 9, 354, 3.4, B) for k in (-1, 1)]
    for k in (-1, 1): s.disc(192 + k * 17, 318, 8, CREAM); s.disc(192 + k * 16, 321, 3.6, INK); s.rect(182 + k * 17, 308, 20, 9, B)
    s.text("YOU'VE EARNED IT.", 34, 448, 316, 34, (112, 38, 30)); s.poly([(384, 0), (384, 46), (346, 0)], (120, 104, 74), 2); s.poly([(0, 512), (0, 480), (22, 512)], (120, 104, 74), 2); s.blob(60, 410, 20, (178, 126, 42)); s.ticks(18, 16); return s
def times():
    s = D(256, 512, (212, 204, 178), 15); s.wash((196, 186, 156), .7); s.text('BUS', 40, 24, 176, 70, (134, 47, 38)); s.line([(20, 110), (236, 110)], 4)
    for i in range(12): y = 130 + i * 25; s.scrib(26, y, 60, t=2); s.scrib(106, y, 50, t=2); s.scrib(176, y, 52, t=2); i % 4 != 2 and s.line([(20, y + s.r.uniform(-5, 5)), (236, y + s.r.uniform(-5, 5))], 4, (160, 50, 36), 2)
    s.text('maybe', 52, 432, 150, 44, INK, 'serif', 6); s.rust(.14, .5); return s
def knit():
    s = D(512, 256, RED, 16); a = 16; b = 12.8; pat = ["................", "#.#.#.#.#.#.#.#.", ".#.#.#.#.#.#.#.#", "................", ".......#........", "....#..#..#.....", ".....#.#.#......", "...#..###..#....", "....#######.....", "...#..###..#....", ".....#.#.#......", "....#..#..#.....", ".......#........", "................", ".#.#.#.#.#.#.#.#", "#.#.#.#.#.#.#.#.", "................", "................", "#...#...#...#...", ".#.#.#.#.#.#.#.#"]
    for r in range(20):
        for c in range(32):
            on = pat[r][c % 16] == '#'; x, y = c * a, r * b
            for m, f in ((0, 1), (1, .82)): k = tuple(int(v * f) for v in ((226, 212, 176) if on else RED)); s.poly([(x + a / 2, y + b * 1.25), (x + a / 2, y + b * .6), (x + (a if m else 0), y - b * .15), (x + (a if m else 0), y + b * .5)], k)
            s.d.line([(x + a / 2) * Q, (y + b * .6) * Q, (x + a / 2) * Q, (y + b * 1.25) * Q], fill=(86, 40, 32), width=2)
    return s
def mail(): s = D(256, 256, RED, 17); s.wash(REDD, .7); s.rect(44, 66, 168, 118, CREAM, 6); s.line([(46, 68), (128, 134), (210, 68)], 6); s.line([(46, 182), (104, 116)], 4); s.line([(210, 182), (152, 116)], 4); s.rust(.2, .36, ((112, 92, 76), (72, 50, 40))); return s
def dial():
    s = D(256, 256, (84, 88, 80), 18); s.wash((70, 74, 67), .6); P = lambda r, a: (128 + math.cos(a) * r, 176 - math.sin(a) * r); s.poly([P(116, i / 30 * math.pi) for i in range(31)], (220, 206, 162), 5); s.poly([P(114, i / 12 * .8) for i in range(13)] + [P(66, (12 - i) / 12 * .8) for i in range(13)], (170, 56, 42), 2)
    [s.line([P(112, i / 16 * math.pi), P(98 if i % 4 else 84, i / 16 * math.pi)], 3) for i in range(17)]; s.line([P(0, 0), P(96, .36)], 6); s.disc(128, 176, 13, INK); s.rect(0, 180, 256, 76, (62, 66, 60)); s.text('EXPIRED', 50, 200, 156, 34, (214, 178, 96)); return s
def street(n, i):
    s = D(512, 128, [(48, 82, 62), (62, 98, 92)][i % 2], 20 + i); s.wash([(40, 70, 54), (52, 86, 80)][i % 2], .7); c = (216, 208, 176); s.line([(9, 9), (503, 9), (503, 119), (9, 119), (9, 9)], 4, c, .4); s.text(n, 34, 32, 444, 64, c); s.rust(.18, .4); return s
def nosleigh():
    s = D(256, 256, (216, 208, 182), 31); s.cut = 1; s.d.rectangle([0, 0, s.w, s.h], fill=RED); s.disc(128, 128, 94, (216, 208, 182), 3); K = INK; s.poly([(62, 110), (84, 128), (150, 124), (166, 92), (182, 92), (178, 146), (166, 154), (84, 154), (66, 140)], K); s.line([(48, 168), (60, 176), (180, 176), (200, 164), (200, 154)], 7, K); [s.line([(x, 152), (x, 176)], 6, K) for x in (92, 156)]; s.disc(128, 104, 16, K); s.disc(130, 82, 9, K)
    s.line([(60, 60), (196, 196)], 24, RED, .5); s.rust(.2, .4); return s
def slow():
    s = D(256, 256, YEL, 32); s.cut = 2; s.wash(YELD, .7); s.line([(128, 16), (240, 128), (128, 240), (16, 128), (128, 16)], 6, INK, .5); K = INK
    # tips over backwards, legs in the air
    s.disc(118, 150, 30, K, 0, 25); s.disc(84, 132, 17, K); s.poly([(72, 144), (70, 114), (46, 120)], K); s.disc(42, 121, 7, K); s.line([(138, 146), (166, 122), (178, 128)], 15, K); s.line([(140, 158), (176, 154), (182, 142)], 15, K); s.line([(108, 138), (98, 106), (88, 98)], 10, K); s.disc(166, 88, 18, K, 0, 22); s.line([(160, 68), (172, 56)], 8, K); [s.line([(70 + i * 24, 188 + (i % 2) * 6), (88 + i * 24, 188 + (i % 2) * 6)], 5, K) for i in range(5)]; s.rust(.2, .34); return s
def tow(): s = D(256, 256, (214, 206, 180), 33); s.line([(12, 12), (244, 12), (244, 244), (12, 244), (12, 12)], 8, RED, .5); s.text('NO PARKING', 28, 36, 200, 42, RED); s.text('DEC 24', 28, 94, 200, 74, RED); s.text('SERIOUSLY', 28, 186, 200, 36, RED); s.rust(.2, .42); return s
def bus():
    s = D(256, 256, YEL, 34); s.wash(YELD, .7); K = INK; s.poly([(68, 40), (80, 28), (176, 28), (188, 40), (188, 148), (68, 148)], K); s.rect(80, 50, 96, 46, YEL); s.line([(128, 50), (128, 96)], 5, K); [s.disc(x, 122, 10, YEL) for x in (90, 166)]; [s.rect(x, 146, 22, 18, K) for x in (76, 158)]; s.rust(.16, .36); s.text('BUS', 62, 180, 132, 46, K); return s
def can(): s = D(256, 128, RED, 35); s.rect(0, 34, 256, 62, CREAM, 3); s.text('SOUP', 20, 42, 120, 38, REDD); s.disc(196, 65, 25, RED, 3, 22); s.poly([(182, 48), (196, 52), (210, 47), (199, 43)], (62, 92, 58), 2); s.scrib(24, 88, 110); return s
def cup():
    s = D(256, 128, (224, 214, 184), 36); [s.rect(0, y, 256, 13, RED) for y in (14, 100)]
    for x in (0, 85, 170): [s.poly([(x + 42, 34 + k * 14), (x + 28 - k * 3, 54 + k * 14), (x + 56 + k * 3, 54 + k * 14)], (52, 84, 62)) for k in range(3)]
    s.blob(200, 80, 10, (190, 160, 112)); return s
def carton():
    s = D(256, 256, (164, 124, 80), 37); s.wash((148, 108, 68), .66); s.rect(104, 0, 48, 256, (190, 156, 104), 2); K = (66, 42, 28); s.text('FRAGILE', 24, 178, 208, 44, K); s.poly([(40, 44), (88, 44), (82, 86), (68, 98), (68, 124), (86, 130), (42, 130), (60, 124), (60, 98), (46, 86)], K); s.line([(62, 44), (70, 64), (60, 76)], 4, (164, 124, 80))
    s.disc(188, 96, 24, (40, 32, 26), 0, 38); s.disc(192, 152, 18, (40, 32, 26), 0, 14); [s.line([(166, y), (212, y + 4)], 4, (164, 124, 80)) for y in (72, 86, 100, 114)]; return s
def letter(): s = D(256, 256, (222, 206, 164), 38); s.wash((208, 190, 146), .74); s.line([(3, 3), (253, 3), (253, 253), (3, 253), (3, 3)], 4); s.rect(188, 20, 46, 54, RED, 3); s.poly([(211, 28), (196, 64), (226, 64)], CREAM); s.text('To Santa', 30, 112, 190, 66, RED, 'serif', 4); s.scrib(120, 200, 96, (110, 80, 60), 2.4); return s
def pile():
    s = D(512, 256, (150, 132, 98), 40); T = [(222, 206, 164), (206, 188, 146), (232, 220, 188), (192, 172, 130)]
    for i in range(230):
        x, y, a, w, h = s.r.uniform(-20, 532), s.r.uniform(-10, 266), s.r.uniform(-1.2, 1.2), 50, 32; P = lambda u, v: (x + math.cos(a) * u * w - math.sin(a) * v * h, y + math.sin(a) * u * w + math.cos(a) * v * h); s.poly([P(-.5, -.5), P(.5, -.5), P(.5, .5), P(-.5, .5)], s.r.choice(T), 2.2)
        if i % 3: s.line([P(-.5, -.5), P(0, .1), P(.5, -.5)], 1.8)
        else: s.line([P(-.3, 0), P(-.1, .1), P(.1, -.05), P(.3, .08)], 2.2, RED); s.poly([P(.28, -.4), P(.42, -.4), P(.42, -.12), P(.28, -.12)], RED)
    return s
def trash():
    s = D(512, 256, (58, 54, 44), 41); T = [(140, 106, 70), (118, 86, 56), (48, 54, 50), (160, 130, 92), (40, 44, 42), (100, 96, 80), (188, 172, 134)]
    for i in range(300): x, y, r, c = s.r.uniform(0, 512), s.r.uniform(0, 256), s.r.uniform(18, 40), s.r.choice(T); p = [(x + math.cos(k / 8 * 6.28) * r * s.r.uniform(.6, 1.2), y + math.sin(k / 8 * 6.28) * r * s.r.uniform(.6, 1)) for k in range(8)]; s.poly(p, c, 2.2); s.poly([p[0], p[1], p[2], (x, y)], tuple(int(v * .78) for v in c)); s.line([p[2], (x, y), p[6]], 1.8)
    return s
def pump():
    """the face of a gas pump: money, gallons, what is left"""
    s = D(256, 256, (206, 196, 162), 42); s.wash((190, 178, 142), .7); s.rect(6, 6, 244, 244, (206, 196, 162), 5)
    for y, t, u in ((22, '99.99', 'TOO MUCH'), (98, '0.03', 'GALLONS')):
        s.rect(26, y, 204, 46, (32, 34, 30), 4); n = len(t); [(s.rect(34 + i * 188 / n, y + 6, 188 / n - 6, 34, (218, 208, 174), 2), s.text(ch, 34 + i * 188 / n + (188 / n - 6) * (.36 if ch == '.' else .2), y + (28 if ch == '.' else 12), (188 / n - 6) * (.24 if ch == '.' else .6), 6 if ch == '.' else 22, INK)) for i, ch in enumerate(t)]; s.text(u, 82, y + 51, 92, 13, REDD, 'bold')
    s.disc(66, 206, 27, (222, 208, 168), 4); [s.line([(66 + math.cos(a) * 20, 206 - math.sin(a) * 20), (66 + math.cos(a) * 25, 206 - math.sin(a) * 25)], 2.4) for a in (0, .8, 1.57, 2.35, 3.1)]; s.line([(66, 206), (84, 214)], 4, REDD); s.text('CASH', 112, 184, 112, 26, REDD); s.text('IS NICE', 112, 214, 112, 18, INK, 'bold'); s.rust(.08, .4); return s
def horse():
    """the coin box of the horse"""
    s = D(256, 256, (62, 98, 92), 43); s.wash((50, 84, 78), .66); s.rect(8, 8, 240, 240, (62, 98, 92), 5); s.poly([(128 + math.cos(i / 10 * math.tau - 1.57) * (104 if i % 2 == 0 else 72), 92 + math.sin(i / 10 * math.tau - 1.57) * (80 if i % 2 == 0 else 55)) for i in range(10)], (206, 156, 56), 5); s.text('25', 88, 64, 80, 58, REDD); s.text('ONE KID.', 40, 176, 176, 28, CREAM); s.text('ONE.', 84, 210, 88, 26, CREAM); s.rust(.14, .42); return s
def tickets():
    """a ticket machine that has had enough"""
    s = D(256, 384, (74, 110, 100), 44); s.wash((60, 94, 86), .66); s.rect(6, 6, 244, 372, (74, 110, 100), 5); s.rect(24, 20, 208, 54, (212, 200, 164), 4); s.text('TICKETS', 40, 32, 176, 30, REDD)
    s.rect(24, 184, 96, 112, (206, 194, 158), 3); [(s.rect(32, 194 + i * 24, 16, 14, (160, 60, 44), 2), s.scrib(56, 201 + i * 24, 54)) for i in range(4)]
    s.rect(140, 184, 92, 52, (120, 122, 110), 4); s.rect(160, 204, 52, 8, INK); s.text('COINS', 156, 218, 60, 11, INK, 'bold'); s.rect(140, 246, 92, 50, (120, 122, 110), 4); s.disc(186, 271, 14, (170, 56, 42), 4); s.rust(.1, .4); return s
def strip(t, c, d, k, seed): s = D(512, 128, c, seed); s.wash(d, .68); s.line([(8, 8), (504, 8), (504, 120), (8, 120), (8, 8)], 4, k, .6); s.text(t, 36, 28, 440, 72, k); s.rust(.16, .42); return s
def TREES():
    s = D(512, 128, (166, 124, 78), 45); s.wash((146, 106, 64), .62, 1.5, .3, 3); s.line([(0, 62), (512, 66)], 4); s.text('TREES', 26, 18, 230, 82, CREAM, 'cond', 2); s.text('ALMOST FRESH', 290, 26, 196, 30, CREAM, 'cond', -1); s.line([(290, 74), (484, 70)], 4, RED); s.text('$40 $30', 292, 80, 116, 28, CREAM); s.line([(290, 96), (346, 90)], 4, RED); s.text('$9', 432, 78, 50, 38, RED); s.ticks(20, 16); return s
def GAS(): return strip('LAST GAS', RED, REDD, CREAM, 46)
def RIDE(): return strip('LUCKY', (206, 156, 56), (184, 132, 44), REDD, 47)
def head(a, b, seed):
    s = D(256, 84, (206, 192, 152), seed); s.wash((190, 174, 132), .74); s.text(a, 10, 6, 236, 40 if b else 70, INK); b and s.text(b, 10, 50, 236, 28, INK); return s
def h0(): return head('ELF DENIES', 'EVERYTHING', 61)
def h1(): return head('SNOW.', 'MORE SNOW EXPECTED', 62)
def h2(): return head('MAN STARES', 'AT NEWSPAPER', 63)
def h3(): return head('MILK PRICES', '"FRIGHTENING"', 64)
def kettle(): s = D(256, 72, CREAM, 65); s.wash((196, 182, 144), .72); s.line([(5, 5), (251, 5), (251, 67), (5, 67), (5, 5)], 4, RED, .6); s.text('WE HEARD THAT', 22, 20, 212, 32, REDD); s.rust(.12, .3); return s
def organ():
    s = D(256, 104, (150, 52, 40), 66); s.wash((126, 42, 34), .68); s.line([(7, 7), (249, 7), (249, 97), (7, 97), (7, 7)], 5, (206, 156, 56), .6); s.text('NOBODY', 34, 18, 188, 42, (222, 196, 120)); s.text('IS PLAYING THIS', 40, 68, 176, 18, (222, 196, 120)); s.rust(.12, .34); return s
def tag(t, u, c, k, seed, h=64): s = D(256, h, c, seed); s.wash(tuple(int(v * .88) for v in c), .72); s.line([(5, 5), (251, 5), (251, h - 5), (5, h - 5), (5, 5)], 4, k, .6); s.text(t, 18, 14, 220, h - 28 if not u else h * .44, k); u and s.text(u, 40, h * .68, 176, h * .16, k); s.rust(.1, .3); return s
def clothes(): return tag('CLOTHES', 'IT IS HUNGRY', CREAM, REDD, 71, 96)
def scope(): return tag('ONE WINDOW', '', (206, 156, 56), INK, 72)
def notyou(): return tag('NOT YOU', '', CREAM, INK, 73)
def wake(): return tag('DO NOT WAKE', '', CREAM, REDD, 74)
def yours(): return tag('YOURS?', '', CREAM, INK, 75)
AT = dict(clothes=(512, 1664), scope=(512, 1760), notyou=(512, 1824), wake=(512, 1888), yours=(512, 1952), h0=(768, 0), h1=(768, 84), h2=(768, 168), h3=(768, 252), kettle=(768, 336), organ=(768, 408), yellow=(0, 0), red=(1024, 0), news=(1536, 0), phone=(0, 512), manhole=(384, 512), drum=(896, 512), poster=(1408, 512), times=(1792, 512), knit=(0, 1024), PHONE=(1024, 1024), NEWSPAPER=(1024, 1152), mail=(1536, 1024), dial=(1792, 1024), nosleigh=(0, 1408), slow=(256, 1408), tow=(512, 1408), bus=(768, 1408), can=(1024, 1408), cup=(1280, 1408), carton=(1536, 1408), letter=(1792, 1408), zinc=(0, 1664), pile=(768, 1664), trash=(1536, 1664), pump=(512, 1024), horse=(768, 1024), tickets=(1280, 1664), TREES=(1024, 1536), GAS=(768, 1920), RIDE=(1536, 1920))
NAMES = ['NAUGHTY LN', 'COAL ST', 'LAST CHANCE RD', 'SOBER AVE']
if __name__ == '__main__':
    out = Image.new('RGBA', (2048, 2048), (60, 56, 46, 255))
    def put(s, x, y):
        w, h = s.w // Q, s.h // Q; w = {1024: 768, 768: 512}.get(w, w); i = s.i.resize((w, h), Image.LANCZOS).convert('RGBA')
        if s.cut and s.w == s.h: m = Image.new('L', (s.w, s.h)); d = ImageDraw.Draw(m); (d.ellipse([4, 4, s.w - 5, s.h - 5], fill=255) if s.cut == 1 else d.polygon([(s.w / 2, 2), (s.w - 3, s.h / 2), (s.w / 2, s.h - 3), (2, s.h / 2)], fill=255)); i.putalpha(m.resize((w, h), Image.LANCZOS))
        out.paste(i, (x, y))
    for k, p in AT.items(): put(globals()[k](), *p)
    for i, n in enumerate(NAMES): put(street(n, i), 512 * i, 1280)
    out.save(HERE + '/plates.webp', quality=88, method=6, exact=True); print(os.path.getsize(HERE + '/plates.webp') // 1024, 'KB')
    if len(sys.argv) > 1: out.convert('RGB').resize((1600, 1600)).save(sys.argv[1])
