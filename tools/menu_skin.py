#!/usr/bin/env python3
"""SANTA SKIN 1 (lane C): FROST SANTA -- his own texture (pulled from models/characters/santa_nocoat.glb, untouched) with only the saturated
REDS (coat-red trousers, hat, gloves) turned icy blue; skin tones, beard, brown leather and gold stay. Same UVs, same size -> images/skins/santa/1.webp
+ images/skins/santa/skins.json (the game's skin drop-in, 07 skinFind).   python3 tools/menu_skin.py"""
import io, json, os, struct
import numpy as np
from PIL import Image
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = lambda *a: os.path.join(root, *a)
b = open(P('models/characters/santa_nocoat.glb'), 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n])
bin0 = 20 + n + 8; bv = j['bufferViews'][j['images'][0]['bufferView']]; data = b[bin0 + bv.get('byteOffset', 0): bin0 + bv.get('byteOffset', 0) + bv['byteLength']]
im = Image.open(io.BytesIO(data)).convert('RGB'); print('his texture', im.size)
H, S, V = (np.asarray(x).astype(float) for x in im.convert('HSV').split())   # PIL HSV: 0..255
hd = H * 360 / 255; s = S / 255
red = ((hd < 14) | (hd > 338)) & (s > .45) & (V > 40)
k = np.clip((s - .45) / .15, 0, 1) * red   # soft edge on the selection
# ...but NOT the reds painted on his SKIN (blush, scars, wrinkle lines): any red texel near skin-coloured texels stays red
from PIL import ImageFilter
skin = ((hd > 8) & (hd < 42) & (s > .18) & (s < .7) & (V > 110)).astype(np.uint8) * 255
near = np.asarray(Image.fromarray(skin).filter(ImageFilter.GaussianBlur(7))).astype(float) / 255
k *= 1 - np.clip((near - .12) / .2, 0, 1)
H2 = np.where(k > 0, 205 * 255 / 360, H); S2 = S * (1 - .25 * k); V2 = V * (1 + .12 * k)
out = Image.merge('HSV', [Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)) for a in (H2, S2, V2)]).convert('RGB')
A = np.asarray(im).astype(float); B = np.asarray(out).astype(float); O = A * (1 - k[..., None]) + B * k[..., None]
os.makedirs(P('images/skins/santa'), exist_ok=True)
Image.fromarray(O.astype(np.uint8)).save(P('images/skins/santa/1.webp'), quality=90, method=6)
json.dump([{ 'file': '1.webp', 'name': 'FROST' }], open(P('images/skins/santa/skins.json'), 'w'))
print('images/skins/santa/1.webp', im.size, 'reds turned:', round(float((k > .5).mean()) * 100, 1), '% of texels')
