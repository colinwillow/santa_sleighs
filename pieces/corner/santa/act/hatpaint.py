# The paint of Santa's own hat (hatmesh.js): python3 pieces/corner/santa/act/hatpaint.py  ->  hat.webp, hat_lit.webp (the self-illuminated one: what shows in the shade)
# Down the picture: the body from its tip to the trim, the trim, the lining, the bobble; across: once round. Flat tones and tapering strokes, like the rest of him.
import math, os, random
from PIL import Image, ImageDraw
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); W = 1024; SS = 2; w = W * SS; R = random.Random(7)
im = Image.new('RGB', (w, w), (184, 40, 32)); d = ImageDraw.Draw(im)
def stroke(x, y, l, a, t, c, bend=0.0):
    'a tapering stroke; it goes on at the other side of the picture'
    n = 10; L = []; Q = []
    for i in range(n + 1):
        u = i / n; b = a + bend * (u - .5); px = x + math.cos(b) * l * u; py = y + math.sin(b) * l * u; k = t * math.sin(math.pi * min(1, .12 + u * .88)) * .5
        L.append((px - math.sin(b) * k, py + math.cos(b) * k)); Q.append((px + math.sin(b) * k, py - math.cos(b) * k))
    for o in (-w, 0, w): d.polygon([(p + o, q) for p, q in L + Q[::-1]], fill=c)
def band(a, b, c): d.rectangle([0, int(a * w), w, int(b * w)], fill=c)
Y = lambda v: v * w
# --- body. v 0 = tip, .60 = down at the trim
def spot(x, y, r, c, n=9):
    P = [(math.cos(k / n * 6.283) * r * R.uniform(.55, 1.15) * 1.5, math.sin(k / n * 6.283) * r * R.uniform(.55, 1.15)) for k in range(n)]
    for o in (-w, 0, w): d.polygon([(x + a + o, y + b) for a, b in P], fill=c)
UP = -math.pi / 2
for i in range(60): stroke(R.random() * w, Y(R.uniform(.02, .56)), R.uniform(.06, .20) * w, R.choice([0, math.pi, UP]) + R.uniform(-.5, .5), R.uniform(.012, .040) * w, R.choice([(168, 34, 29), (174, 37, 31), (196, 47, 36), (194, 45, 34)]), R.uniform(-.7, .7))
# worn: rubbed pale along the bends and above the trim, soot, small stains
for i in range(34): stroke(R.random() * w, Y(R.choice([R.uniform(.08, .30), R.uniform(.50, .58)])), R.uniform(.02, .08) * w, R.uniform(-.5, .5), R.uniform(.004, .010) * w, R.choice([(212, 82, 58), (204, 66, 48)]), R.uniform(-.6, .6))
for i in range(16): spot(R.random() * w, Y(R.uniform(.05, .56)), R.uniform(.005, .014) * w, R.choice([(150, 30, 27), (138, 27, 25)]))
# folds: they run round it where it bends over, and up from the trim; each has a dark belly and one drawn line
FOLD, LINE = (134, 26, 25), (62, 16, 15)
for v, x, l, t in ((.30, .60, .30, .030), (.235, .64, .27, .026), (.37, .56, .24, .022), (.165, .60, .24, .018), (.10, .55, .20, .014), (.27, .10, .20, .016), (.40, .16, .17, .014), (.19, .20, .16, .012)):
    stroke(x * w - l * w / 2, Y(v), l * w, .05, t * w, FOLD, .5); stroke(x * w - l * w / 2, Y(v + t * .42), l * w * .96, .05, .007 * w, LINE, .5)
for i in range(17):
    x = (i + R.uniform(-.3, .3)) / 17 * w; l = R.uniform(.05, .18) * w; b = R.uniform(-.6, .6); a = UP + R.uniform(-.3, .3); stroke(x, Y(.605), l, a, R.uniform(.016, .034) * w, FOLD, b); stroke(x + .009 * w, Y(.605), l * .85, a, .006 * w, LINE, b)
# two mends: a patch of other felt, sewn on by somebody who does not sew
for x, v in ((.30, .43), (.84, .37)):
    s = .034 * w; X, Q = x * w, Y(v); d.polygon([(X - s, Q - s * .8), (X + s * .9, Q - s), (X + s, Q + s * .8), (X - s * .8, Q + s)], fill=(122, 30, 30), outline=LINE, width=int(.004 * w))
    for k in range(4):
        u = (k + .5 + R.uniform(-.15, .15)) / 4 * 2 - 1; j2 = R.uniform(-.2, .2) * s
        for a, b in (((X + u * s, Q - s * 1.3), (X + u * s + j2, Q - s * .6)), ((X + u * s, Q + s * .55), (X + u * s + j2, Q + s * 1.25)), ((X - s * 1.3, Q + u * s), (X - s * .6, Q + u * s + j2)), ((X + s * .6, Q + u * s), (X + s * 1.3, Q + u * s + j2))): d.line([a, b], fill=(206, 176, 128), width=int(.005 * w))
# --- trim and bobble: off-white wool like his cuffs, locks in rows
WOOL, SH, DK, HI = (228, 211, 174), (199, 179, 142), (166, 145, 110), (242, 229, 196)
def wool(a, b, blobs, strokes, l, t):
    'two flat tones: wide calm shapes and a few short strokes, no rows'
    band(a, b, WOOL)
    for i in range(blobs): stroke(R.random() * w, Y(a + (b - a) * R.uniform(.12, .9)), R.uniform(.05, .13) * w, R.uniform(-.22, .22), (b - a) * R.uniform(.10, .20) * w, SH, R.uniform(-.5, .5))
    for i in range(strokes): stroke(R.random() * w, Y(a + (b - a) * R.uniform(.1, .85)), l * R.uniform(.6, 1.2) * w, R.uniform(.35, 1.0), t * w, R.choice([SH, SH, DK]), R.uniform(-.6, .6))
wool(.605, .805, 11, 34, .024, .007)
band(.806, .906, (92, 22, 22))
for i in range(30): stroke(R.random() * w, Y(R.uniform(.815, .895)), R.uniform(.04, .12) * w, R.uniform(-.2, .2), .008 * w, R.choice([(76, 17, 18), (108, 28, 26)]), 0)
wool(.908, 1.0, 5, 12, .020, .010)
im = im.resize((W // 2, W // 2), Image.LANCZOS)
# the shade: darker and cooler, dark paint less so
def shade(p):
    r, g, b = p; l = (r * .3 + g * .6 + b * .1) / 255; k = .60 + .22 * max(0, 1 - l * 3.2); return tuple(int(min(255, c * k * m + 6)) for c, m in ((r, .97), (g, 1.03), (b, 1.08)))
lit = im.copy(); lit.putdata([shade(p) for p in im.getdata()])
im.save(os.path.join(HERE, 'hat.webp'), quality=92, method=6); lit.save(os.path.join(HERE, 'hat_lit.webp'), quality=90, method=6)
