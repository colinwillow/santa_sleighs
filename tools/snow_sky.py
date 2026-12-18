#!/usr/bin/env python3
"""SNOW NIGHT SKY (lane C): the image-API edit of his NEBULA MOON pano (tools/menu_prompts.json job sky_snownight, raw kept at
images/feedback/snow_raw_sky.webp) -> images/sky_snownight.webp, a seamless 2:1 equirect. The model doesn't keep the wrap seam, so the
outer SEAM bands are cross-faded with a copy of the picture rolled by a quarter turn (continuous across x = 0 / W). Prints the fog colours
sampled from its horizon band (00_core SKYFOG: DAY / EVENING / NIGHT).   python3 tools/snow_sky.py"""
import os
import numpy as np
from PIL import Image
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = np.asarray(Image.open(os.path.join(root, 'images/feedback/snow_raw_sky.webp')).convert('RGB').resize((2048, 1024), Image.LANCZOS)).astype(np.float32)
H, W, _ = A.shape; SEAM = 96
B = np.roll(A, W // 4, axis=1)                       # B[x] = A[x - W/4]: its own seam sits a quarter turn in, so B is continuous at x = 0 / W
x = np.arange(W); d = np.minimum(x, W - 1 - x)        # distance from the seam
m = np.clip(1 - d / SEAM, 0, 1); m = m * m * (3 - 2 * m)   # 1 at the seam, 0 past SEAM px
O = A * (1 - m[None, :, None]) + B * m[None, :, None]
# the zenith / nadir rows: a pole is one point, so the top + bottom few rows go to their mean (no pinch star)
for rows in (range(0, 6), range(H - 6, H)):
    for r in rows: k = (6 - min(r, H - 1 - r)) / 6; O[r] = O[r] * (1 - k) + O[r].mean(0) * k
Image.fromarray(np.clip(O, 0, 255).astype(np.uint8)).save(os.path.join(root, 'images/sky_snownight.webp'), quality=90, method=6)
band = O[int(H * .47):int(H * .53)].reshape(-1, 3).mean(0)
hx = lambda c: '0x%02x%02x%02x' % tuple(int(max(0, min(255, v))) for v in c)
print('images/sky_snownight.webp', (W, H), 'horizon', hx(band), 'fog DAY/EVENING/NIGHT:', hx(band * .92), hx(band * np.array([.95, .8, .9]) * .85), hx(band * .3))
