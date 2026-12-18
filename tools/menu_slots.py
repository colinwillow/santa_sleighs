#!/usr/bin/env python3
"""MENU SLOTS (lane C): the menu plates, the PLAY panel and the centre BANNERS the game asks for (they 404'd at boot) from the image-API raws.
gpt-image-2 has no transparent background, so each is painted on flat chroma-key GREEN (tools/menu_prompts.json: plate_* / panel_* / banner_*,
raw kept as images/feedback/menu_raw_<job>.webp) and keyed here: alpha from how green a pixel is (G over max(R, B)), the green spill pulled out of
the soft edge, cropped to the art. Plates -> centred in their 640 x 212 slot; banners -> 200 px tall, their own width (the game sizes them by height).
   python3 tools/menu_slots.py [raw_dir]     (raw_dir: fresh API results named <job>.png; they are saved as the raws first)"""
import json, os, sys
import numpy as np
from PIL import Image
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = lambda *a: os.path.join(root, *a)
J = json.load(open(P('tools/menu_prompts.json'))); src = sys.argv[1] if len(sys.argv) > 1 else None
def key(im):
    a = np.asarray(im.convert('RGB')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gs = g - np.maximum(r, b)                                   # how green: the key is ~255, holly / neon ~0-90
    al = 1 - np.clip((gs - 55) / 110, 0, 1)
    sp = g > np.maximum(r, b); a[..., 1] = np.where(sp, np.maximum(r, b) + (g - np.maximum(r, b)) * (1 - np.clip((gs - 20) / 80, 0, 1)), g)   # despill
    out = np.dstack([a, al * 255]).clip(0, 255).astype(np.uint8); return Image.fromarray(out, 'RGBA')
for k, v in J.items():
    if not k.startswith(('plate_', 'panel_', 'banner_')) or 'out' not in v: continue
    rawp = P('images/feedback', 'menu_raw_' + k + '.webp')
    if src and os.path.exists(os.path.join(src, k + '.png')): Image.open(os.path.join(src, k + '.png')).convert('RGB').save(rawp, quality=94, method=6)
    if not os.path.exists(rawp): print('no raw:', k); continue
    im = key(Image.open(rawp)); bb = im.getchannel('A').point(lambda x: 255 if x > 24 else 0).getbbox()
    if not bb: print('empty:', k); continue
    im = im.crop((max(0, bb[0] - 4), max(0, bb[1] - 4), min(im.width, bb[2] + 4), min(im.height, bb[3] + 4)))
    if 'fit' in v:
        W, H = v['fit']; s = min((W - 8) / im.width, (H - 8) / im.height); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        c = Image.new('RGBA', (W, H), (0, 0, 0, 0)); c.alpha_composite(im, ((W - im.width) // 2, (H - im.height) // 2)); im = c
    else: im = im.resize((round(im.width * 200 / im.height), 200), Image.LANCZOS)
    os.makedirs(os.path.dirname(P(v['out'])), exist_ok=True); im.save(P(v['out']), quality=90, method=6); print(v['out'], im.size)
