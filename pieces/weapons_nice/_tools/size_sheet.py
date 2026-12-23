# the size pass, one sheet: python3 size_sheet.py <out.jpg> <before dir> <after dir> <strip.jpg> ...
import sys
from PIL import Image, ImageDraw, ImageFont
out, a, b, *strips = sys.argv[1:]
names = ['shotgun', 'ornament', 'lightstring', 'hookhammer', 'flail']
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
L = [Image.open(p).convert('RGB') for p in strips]
H = 40 + 264 * len(names) + sum(i.height + 4 for i in L)
s = Image.new('RGB', (1808, H), 'white'); d = ImageDraw.Draw(s)
d.text((12, 7), 'BEFORE', fill='black', font=f); d.text((920, 7), 'AFTER  (Santa at phone size: from behind, outer side, front)', fill='black', font=f)
y = 40
for n in names:
    for x, p in ((0, a), (908, b)): s.paste(Image.open(f'{p}/{n}.png').convert('RGB'), (x, y))
    d.text((10, y + 6), n, fill='white', font=f); y += 264
for i in L: s.paste(i, (0, y)); y += i.height + 4
s.save(out, quality=88)
