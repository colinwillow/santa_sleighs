"""The laid-off elves in the North Pole (assets/club/elves.js): Roger's own paint, his red and green worn out to brown and olive, stains on it.   python3 -B elf_work.py   elf.webp -> elf_work.webp, then ../santa/lit.py elf_work.webp"""
import numpy as np
from PIL import Image
a = np.asarray(Image.open('elf.webp').convert('RGB').resize((768, 768), Image.LANCZOS)).astype('f4') / 255; r, g, b = a[..., 0], a[..., 1], a[..., 2]; st = lambda x, y, v: np.clip((v - x) / (y - x), 0, 1); mx, mn = a.max(2), a.min(2); sat = (mx - mn) / np.maximum(mx, 1e-3)
red = st(.44, .36, g / np.maximum(r, 1e-3)) * st(.18, .3, r) * st(.5, .6, sat); green = st(.02, .08, g - np.maximum(r, b)); lum = mx; n = np.asarray(Image.fromarray((np.random.default_rng(3).random((26, 26)) * 255).astype('u1')).resize((768, 768), 3)).astype('f4') / 255; dirt = 1 - .22 * (n > .60)
o = a.copy()
for k, c in ((red, (.62, .43, .29)), (green, (.60, .60, .36))): o = o * (1 - k[..., None]) + (lum * dirt)[..., None] * np.array(c) * 1.05 * k[..., None]
Image.fromarray((o.clip(0, 1) * 255).round().astype('u1')).save('elf_work.webp', quality=84, method=6)
