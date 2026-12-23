# python3 -I pieces/suburbs/_lib/pack.py : the two painted sheets -> _lib/sheet.webp (4 x 8 tiles of 384 px; layer = row * 4 + column)
import os
from PIL import Image, ImageEnhance, ImageStat
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '../../../images/reference/suburbs'); T = 384
out = Image.new('RGB', (T * 4, T * 8))
LIFT = {0: (.35, 188), 1: (.6, 172), 2: (.55, 188), 3: (.35, 178), 5: (.8, 165), 6: (.75, 228), 7: (.8, 172), 8: (.7, 222), 9: (.7, 175), 12: (1, 112), 13: (.8, 120)}
for s, name in enumerate(['surfaces.webp', 'cards.webp']):
    im = Image.open(os.path.join(R, name)).convert('RGB')
    for i in range(16):
        x, y = i % 4 * T, i // 4 * T; m = 5 if s == 0 else 0
        t = im.crop((x + m, y + m, x + T - m, y + T - m)).resize((T, T), Image.LANCZOS)
        if s == 0 and i in LIFT:
            sat, want = LIFT[i]; t = ImageEnhance.Color(t).enhance(sat); lum = ImageStat.Stat(t.convert('L')).mean[0]; t = ImageEnhance.Brightness(t).enhance(want / lum)
        out.paste(t, (x, y + s * T * 4))
out.save(os.path.join(H, 'sheet.webp'), quality=84, method=6); print(os.path.getsize(os.path.join(H, 'sheet.webp')))
