# The painted sheet: raw picture -> pieces/weapons_nice/_lib/sheet.webp. 16 cells, 4 x 4. Two candy cells are re-made plain (the painter gave stripes; our stripes are geometry).
import sys
import numpy as np
from PIL import Image, ImageFilter
im = Image.open(sys.argv[1]).convert('RGB').resize((1024, 1024)); out = Image.new('RGB', (1024, 1024))
def cell(i, m=5): x, y = i % 4 * 256, i // 4 * 256; return im.crop((x + m, y + m, x + 256 - m, y + 256 - m)).resize((256, 256), Image.LANCZOS)
C = [cell(i) for i in range(16)]
def plain(src, col, amt):
    g = np.asarray(src.convert('L'), float); lo = np.asarray(src.convert('L').filter(ImageFilter.GaussianBlur(40)), float); g = (g - lo) / 128
    return Image.fromarray(np.clip(np.array(col)[None, None] * (1 + amt * g[..., None]), 0, 255).astype('uint8'))
x, y = 0, 0; C[0] = im.crop((62, 50, 178, 200)).resize((256, 256), Image.LANCZOS)
C[2] = plain(C[1].rotate(90), (236, 214, 184), .75); C[3] = plain(C[6].rotate(90), (182, 26, 40), .8)
for i, c in enumerate(C): out.paste(c, (i % 4 * 256, i // 4 * 256))
out.save(sys.argv[2], quality=84, method=6)
