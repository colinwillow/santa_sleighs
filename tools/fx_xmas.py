#!/usr/bin/env python3
"""The Cyanide effect sheets in Christmas colours: images/fx/<name>.webp -> images/fx/x_<name>.webp (the originals stay; src/00f_xmasfx.js picks one).
cyan / blue -> gold and red fire (or snow white), purple smoke -> snow, magenta / pink -> candy red (or gold). White stays white. The little sci-fi hexagons are taken out."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
FIRE = dict(cyan=(1, .74, .22), blue=(.86, .2, .06), pink=(.93, .07, .1))
CANDY = dict(cyan=(.42, .55, .8), blue=(.25, .36, .7), pink=(.95, .05, .08))
ICE = dict(cyan=(.9, .96, 1), blue=(.5, .66, .95), pink=(1, .7, .2))
SETS = {'smash_swipe': FIRE, 'smash_swipe2': FIRE, 'smash_swipe3': FIRE, 'smash_hit': FIRE, 'smash_hit3': FIRE, 'smash_ring2': FIRE, 'dodge_swirl': CANDY, 'dodge2_dash': CANDY, 'dodge2_kick': CANDY, 'dodge2_flip': CANDY,
        'skate_jet': FIRE, 'skate_sparks': ICE, 'skate_streaks': ICE, 'rocket_flash_g': FIRE, 'rocket_ring_g': FIRE, 'rocket_rise_g': FIRE, 'thruster_loop': FIRE, 'thruster_boost': FIRE, 'thruster_nozzle': FIRE,
        'jet_boot': FIRE, 'jet_boot2': FIRE, 'jet_burst': FIRE, 'jet_pack': FIRE, 'jet_pack2': FIRE}
SNOW = np.array((.86, .91, 1))
def ramp(x, a, b): return np.clip((x - a) / (b - a), 0, 1)
for name, P in SETS.items():
    D = 'textures/fx' if name.startswith('jet_') else 'images/fx'; im = Image.open(f'{D}/{name}.webp'); mode = 'RGBA' if im.mode == 'RGBA' else 'RGB'; a = np.asarray(im.convert(mode)).astype(float) / 255; c = a[..., :3]
    mx, mn = c.max(-1), c.min(-1); d = np.maximum(mx - mn, 1e-6); r, g, b = c[..., 0], c[..., 1], c[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60; s = np.where(mx > 1e-3, (mx - mn) / np.maximum(mx, 1e-3), 0)
    if name == 'dodge_swirl': s = np.clip(s * 1.7, 0, 1)
    w = 1 - s; k = lambda n: np.array(P[n])
    cool = k('cyan') + (k('blue') - k('cyan')) * ramp(h, 190, 222)[..., None]; pink = k('pink'); out = np.where((h > 268)[..., None], pink, cool)
    smoke = (ramp(h, 238, 246) * (1 - ramp(h, 276, 290)) * (1 - ramp(s, .62, .74)))[..., None]
    v = mx[..., None]; col = (out * s[..., None] + w[..., None]) * v; col = col * (1 - smoke) + SNOW * np.clip(v * 1.25, 0, 1) * smoke
    res = np.dstack([col, a[..., 3:]]) if mode == 'RGBA' else col
    if name in ('smash_swipe3', 'smash_ring2', 'smash_swipe2', 'smash_hit3'):   # hollow little rings standing alone
        lab, n = nd.label(a[..., 3] > .12); 
        for i, sl in enumerate(nd.find_objects(lab), 1):
            m = lab[sl] == i; H, W = m.shape
            if 6 < H < 70 and 5 < W < 70 and nd.binary_fill_holes(m).sum() > m.sum() * 1.7: res[..., 3][sl][nd.binary_dilation(m, iterations=1)] = 0
    if P is CANDY and mode == 'RGB': res = res * .72   # added to the picture: keep it under white
    Image.fromarray((np.clip(res, 0, 1) * 255 + .5).astype('uint8'), mode).save(f'{D}/x_{name}.webp', quality=86, method=6)
