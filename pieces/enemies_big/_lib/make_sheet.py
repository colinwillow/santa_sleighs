# python3 make_sheet.py : images/reference/enemies_big/sheet_src.webp (painted 4 x 4 swatches) -> sheet.webp: each swatch without its dark border, with an 8 px mirrored rim so mips never bleed
from PIL import Image, ImageOps; import os
H = os.path.dirname(os.path.abspath(__file__)); s = Image.open(H + '/../../../images/reference/enemies_big/sheet_src.webp').convert('RGB'); o = Image.new('RGB', (1024, 1024)); I = {4: 14, 15: 12}
for i in range(16):
    x, y, b = i % 4 * 256, i // 4 * 256, I.get(i, 9); c = s.crop((x + b, y + b, x + 256 - b, y + 256 - b)).resize((240, 240), Image.LANCZOS)
    t = Image.new('RGB', (720, 720)); f, m = ImageOps.flip(c), ImageOps.mirror(c); fm = ImageOps.flip(m)
    for j, k in enumerate([fm, f, fm, m, c, m, fm, f, fm]): t.paste(k, (j % 3 * 240, j // 3 * 240))
    o.paste(t.crop((232, 232, 488, 488)), (x, y))
o.save(H + '/sheet.webp', quality=88)
