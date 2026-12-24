"""The toy repairer's book and drawing, drawn by code into a free corner of plates.webp.  python3 assets/houses/pages.py [preview.png]   (after plates.py)"""
import math, os, random, sys
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); FD = '/usr/share/fonts/'
HAND = next(f for f in (FD + 'opentype/urw-base35/Z003-MediumItalic.otf', FD + 'truetype/freefont/FreeSerifItalic.ttf', FD + 'truetype/liberation/LiberationSerif-Italic.ttf') if os.path.exists(f)); INK = (38, 34, 30); RED = (140, 44, 32); Q = 2
# place in the atlas (the same table is PLATE in parts.js)
AT = dict(page0=(1024, 1664), page1=(1280, 1664), page2=(1536, 1664), page3=(1792, 1664), plan=(1536, 1290))
def page(seed, lines, foot=None):
    r = random.Random(seed); w, h = 256 * Q, 384 * Q; i = Image.new('RGB', (w, h), (214, 200, 162)); d = ImageDraw.Draw(i)
    for _ in range(26): x, y, a = r.random() * w, r.random() * h, r.uniform(8, 46); d.ellipse([x, y, x + a, y + a * r.uniform(.4, 1)], fill=r.choice([(206, 190, 150), (209, 195, 156)]))
    for y in range(60, h - 20, 47): d.line([(14, y), (w - 14, y)], fill=(170, 164, 140), width=2)
    d.line([(118, 0), (118, h)], fill=(176, 96, 78), width=3); y = 60
    for t in lines:
        if t is None: y += 47; continue
        date, txt = t; red = txt.startswith('!'); f = ImageFont.truetype(HAND, 41)
        if date: d.text((14, y - 40 + r.uniform(-2, 2)), date, font=f, fill=RED)
        while f.getlength(txt.strip('!')) > w - 136: f = ImageFont.truetype(HAND, f.size - 1)
        d.text((128 + r.uniform(-3, 3), y - f.size + r.uniform(-1, 3)), txt.strip('!'), font=f, fill=RED if red else INK); y += 47
    if foot: foot(d, w, h, r)
    return i.resize((256, 384), Image.LANCZOS)
def ring(d, w, h, r):
    for k in range(3): d.arc([w - 210 + k, h - 200 + k, w - 40 - k, h - 34 - k], 20 + k * 30, 330 - k * 20, fill=(150, 112, 70), width=5)
def key(d, w, h, r):
    x, y = w * .52, h - 120; d.line([(x - 90, y), (x + 30, y)], fill=INK, width=7); d.ellipse([x + 26, y - 52, x + 96, y - 2], outline=INK, width=7); d.ellipse([x + 26, y + 2, x + 96, y + 52], outline=INK, width=7); [d.line([(x - 90 + k * 16, y), (x - 90 + k * 16, y + 22)], fill=INK, width=7) for k in range(3)]
P = dict(
 page0=page(1, [('3.11.', 'Soldier. Left arm missing.'), (None, 'Arm found. Not his.'), None, ('9.11.', 'Bear. Growl too quiet.'), (None, 'Now it is too honest.'), None, ('16.11.', 'Doll. Eyes changed.'), (None, 'Brought back. She had'), (None, 'seen enough.')], ring),
 page1=page(2, [('28.11.', 'Horse. No fault found.'), (None, 'The horse disagrees.'), None, ('4.12.', 'Jack. Spring too strong.'), (None, 'So is Jack.'), None, ('11.12.', 'Bear again. He says'), (None, 'it was not the growl.'), None, ('12.12.', 'Bear does not speak.'), ]),
 page2=page(3, [('18.12.', 'Glass case. Turned him'), (None, 'to the wall.'), None, ('19.12.', 'Turned him to the wall.'), None, ('20.12.', 'Turned him to the wall.'), None, ('21.12.', '!Left him.')], ring),
 page3=page(4, [('23.12.', 'Man, about sixty.'), (None, 'Runs down towards four'), (None, 'in the afternoon.'), (None, 'Key hole in the back.'), (None, 'I know the workshop.'), None, ('24.12.', 'It is my handwriting.')], key))
def plan():
    r = random.Random(7); w, h = 512 * Q, 368 * Q; i = Image.new('RGB', (w, h), (52, 82, 84)); d = ImageDraw.Draw(i); L = (196, 204, 178); l = lambda p, k=4: d.line([(x * Q + r.uniform(-1.5, 1.5), y * Q + r.uniform(-1.5, 1.5)) for x, y in p], fill=L, width=k, joint='curve'); o = lambda x, y, a, b=None, k=4: d.ellipse([(x - a) * Q, (y - (b or a)) * Q, (x + a) * Q, (y + (b or a)) * Q], outline=L, width=k)
    for x in range(0, 512, 32): d.line([(x * Q, 0), (x * Q, h)], fill=(58, 90, 91), width=2)
    for y in range(0, 368, 32): d.line([(0, y * Q), (w, y * Q)], fill=(58, 90, 91), width=2)
    # a stout man with a beard and a cap, seen from the front and from behind: works in the belly, a key hole in the back
    for cx, back in ((150, 0), (372, 1)):
        o(cx, 202, 66, 74); o(cx, 92, 34, 38); l([(cx - 34, 78), (cx - 20, 34), (cx + 30, 30), (cx + 52, 62)]); o(cx + 54, 68, 8); l([(cx - 38, 80), (cx + 38, 80)], 9)
        for s in (-1, 1): l([(cx + s * 60, 170), (cx + s * 92, 214), (cx + s * 86, 252)]); l([(cx + s * 26, 272), (cx + s * 28, 334), (cx + s * 56, 336)])
        if back: o(cx, 190, 11, k=6); l([(cx, 200), (cx - 7, 222), (cx + 7, 222), (cx, 200)], 6); l([(cx + 14, 186), (cx + 100, 150)], 3); o(cx + 112, 140, 9, 6); o(cx + 112, 153, 9, 6)
        else:
            for s in (-1, 1): o(cx + s * 13, 88, 5)
            l([(cx - 34, 100), (cx - 26, 140), (cx, 160), (cx + 26, 140), (cx + 34, 100)])
            for x, y, a, n in ((cx - 16, 204, 30, 12), (cx + 27, 220, 18, 8), (cx + 20, 176, 13, 7)):
                l([(x + math.cos(k / (n * 2) * math.tau) * a * (1.16 if k % 2 else .94), y + math.sin(k / (n * 2) * math.tau) * a * (1.16 if k % 2 else .94)) for k in range(n * 2 + 1)]); o(x, y, a * .3)
    for x, y, n in ((40, 40, 60), (238, 300, 70), (236, 312, 54), (430, 40, 50), (430, 52, 34)): l([(x + k * 4, y + r.uniform(-3, 3)) for k in range(n // 4)], 3)
    return i.resize((512, 368), Image.LANCZOS)
P['plan'] = plan(); A = Image.open(HERE + '/plates.webp').convert('RGBA')
for k, i in P.items(): A.paste(i.convert('RGBA'), AT[k])
if len(sys.argv) > 1: A.crop((1024, 1280, 2048, 2048)).convert('RGB').save(sys.argv[1])
A.save(HERE + '/plates.webp', quality=92, method=6, exact=True)
