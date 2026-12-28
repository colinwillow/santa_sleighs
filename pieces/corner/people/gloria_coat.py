"""GLORIA'S STAGE COAT (Colin, Dec 28: "Somehow she got a pink long nighty"): the first quarter of gloria_robe.webp painted anew. Red velvet, white fur at the edges, hem and cuffs, a black belt with a brass buckle; worn at the back and the elbows, sequins only in groups that still hold.
python3 -B gloria_coat.py   (in this folder)   ->  gloria_robe.webp and its _lit"""
import random, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter
random.seed(5); Z = 2; W = 512 * Z; O = Image.open('gloria_robe.webp').convert('RGB'); K = (31, 17, 14)
im = Image.new('RGB', (W, W), (142, 30, 27)); d = ImageDraw.Draw(im); R = random.uniform; s = lambda *p: [(x * Z, y * Z) for x, y in p]
def stroke(x, y, l, w, c, lean=0):
    d.polygon(s((x - w / 2, y), (x + lean * .5 + w * .1, y - l), (x + w / 2, y + R(-4, 4))), fill=c)
# large: three calm tones, darker to the hem and at the sides
for x in range(36, 480, 7): 
    t = abs(x - 258) / 222; c = (112, 22, 24) if t > .72 else (154, 34, 29) if .18 < t < .5 else (142, 30, 27)
    d.polygon(s((x, 0), (x + 8, 0), (x + 8 + R(-3, 3), 352), (x + R(-3, 3), 352)), fill=c)
# folds: long, from the belt down and from the shoulders to the belt, each with a dark side, a light side and one ink stroke
for x in (62, 96, 141, 178, 214, 262, 301, 338, 384, 421, 455):
    l = R(120, 185); stroke(x, 342, l, R(15, 24), (92, 17, 22), R(-10, 10)); stroke(x + 13, 342, l * .8, 9, (178, 47, 36), R(-6, 6))
    if x % 3: d.line(s((x - 3, 340), (x - 1, 340 - l * .55), (x + 2, 340 - l * .8)), fill=K, width=3)
for x in (110, 160, 230, 290, 352, 402): stroke(x, 150, R(50, 90), R(10, 16), (104, 20, 23), R(-20, 20)); d.line(s((x + 1, 148), (x + R(-6, 6), 148 - R(24, 44))), fill=K, width=3)
# worn velvet: dry brush, in three places with rest between them
for cx, cy, n in ((205, 60, 60), (330, 250, 55), (120, 285, 40)):
    for _ in range(n): x, y = random.gauss(cx, 26), random.gauss(cy, 17); l = R(6, 20); d.line(s((x, y), (x + l, y + R(-2, 2))), fill=random.choice([(176, 62, 48), (163, 47, 40), (120, 26, 26)]), width=random.choice([2, 3, 4]))
# sequins that still hold, in groups; the stain of a coffee; a patch
for cx, cy, n in ((90, 60, 34), (420, 90, 38), (250, 215, 30), (400, 300, 26)):
    for _ in range(n): x, y, r = random.gauss(cx, 20), random.gauss(cy, 15), R(1.6, 3); d.ellipse(s((x - r, y - r), (x + r, y + r)), fill=random.choice([(232, 176, 92), (222, 92, 60), (246, 214, 150)]), outline=(84, 14, 18))
d.ellipse(s((168, 262), (206, 288)), outline=(84, 30, 20), width=6); d.ellipse(s((173, 266), (201, 284)), fill=(116, 34, 26))
d.polygon(s((352, 180), (392, 176), (396, 214), (355, 217)), fill=(170, 116, 58)); d.line(s((352, 180), (392, 176), (396, 214), (355, 217), (352, 180)), fill=K, width=4)
for t in range(6): x = 354 + t * 7.5; d.line(s((x, 174), (x + 1, 183)), fill=(240, 220, 180), width=3); d.line(s((x + 2, 211), (x + 3, 220)), fill=(240, 220, 180), width=3)
# the belt
d.rectangle(s((34, 128), (480, 152)), fill=(38, 27, 27)); d.line(s((34, 128), (480, 128)), fill=K, width=4); d.line(s((34, 152), (480, 152)), fill=K, width=4)
for _ in range(26): x = R(40, 470); d.line(s((x, R(131, 137)), (x + R(8, 30), R(131, 137))), fill=(92, 72, 66), width=3)
# sleeves: folds across, elbows worn
d.rectangle(s((0, 353), (512, 475)), fill=(142, 30, 27))
for i in range(15): y = R(362, 470); x = R(0, 380); l = R(80, 190); d.polygon(s((x, y), (x + l / 2, y - R(5, 9)), (x + l, y + R(-3, 3)), (x + l / 2, y + R(3, 7))), fill=random.choice([(96, 18, 22), (112, 22, 24), (176, 46, 36)])); d.line(s((x + 12, y), (x + l * .6, y - 3)), fill=K, width=2)
for _ in range(60): x, y = random.gauss(250, 34), random.gauss(412, 15); d.line(s((x, y), (x + R(5, 15), y)), fill=(180, 72, 54), width=3)
# fur: edges, hem, cuffs. Tufts, light above, blue-grey below, ink only here and there
def fur(x0, y0, x1, y1, wide):
    d.rectangle(s((x0, y0), (x1, y1)), fill=(214, 202, 180))
    for _ in range(int((x1 - x0) * (y1 - y0) / 34)):
        x, y = R(x0, x1), R(y0, y1); c = random.choice([(240, 231, 208), (240, 231, 208), (184, 178, 166), (150, 150, 146)]); d.line(s((x, y), (min(x1, x + R(1, 5)), min(y1, y + R(5, 11)))), fill=c, width=4)
    for _ in range(int((x1 - x0) * (y1 - y0) / 420)): x, y = R(x0, x1), R(y0, y1); d.line(s((x, y), (min(x1, x + 3), min(y1, y + 8))), fill=K, width=2)
for x0, x1 in ((0, 36), (478, 512)): d.rectangle(s((x0, 0), (x1, 322)), fill=(118, 24, 25))
fur(0, 0, 13, 352, 1); fur(499, 0, 512, 352, 1); d.line(s((13, 0), (13, 322)), fill=K, width=3); d.line(s((499, 0), (499, 322)), fill=K, width=3); fur(0, 322, 512, 352, 0); fur(0, 476, 512, 512, 0)
for x in range(0, 512, 9): y = 320 + R(-3, 4); d.polygon(s((x, y + 9), (x + 5, y - 3), (x + 10, y + 9)), fill=(222, 211, 189)); y = 476 + R(-3, 3); d.polygon(s((x, y + 8), (x + 5, y - 4), (x + 10, y + 8)), fill=(222, 211, 189))
# the buckle, on her left edge, over the fur
d.rectangle(s((0, 126), (34, 154)), fill=(38, 27, 27)); d.rectangle(s((480, 126), (512, 154)), fill=(38, 27, 27)); d.rectangle(s((3, 123), (29, 157)), outline=(222, 164, 66), width=11); d.rectangle(s((1, 121), (31, 159)), outline=K, width=3)
O.paste(im.resize((512, 512), Image.LANCZOS), (0, 0)); O.save('gloria_robe.webp', quality=90, method=6); subprocess.run([sys.executable, '-B', '../santa/lit.py', 'gloria_robe.webp'], check=True)
