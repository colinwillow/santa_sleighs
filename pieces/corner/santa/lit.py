"""The self-illuminated texture of a character (Colin, Dec 24: "every new character, every prop, everything always has a self-illuminated texture"): python3 lit.py map.webp ... -> map_lit.webp
It says how his paint looks where no light falls: skin, beard, shirt and red keep most of their colour, dark leather is lifted so it never goes black. Not a glow. body.js shows it in his shadows."""
import sys, numpy as np
from PIL import Image
st = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1)
# somebody whose face has to read like the model at a glance, on the shadow side too: how much of skin and of red (Karen's curlers) stays. (Producer, Dec 26)
PALE = {'barkeep': ((.96, .87, .83), (.95, .84, .82)), 'barkeep_mouths': ((.96, .87, .83), (.95, .84, .82)), 'skip': ((.98, .91, .88), (.92, .85, .85)), 'karen': ((.99, .93, .90), (.97, .91, .91)), 'pat': ((.98, .91, .88), (.92, .85, .85))}
for f in sys.argv[1:]:
    SKIN, RED = PALE.get(f.rsplit('/', 1)[-1].rsplit('.', 1)[0], ((.83, .69, .66), (.80, .66, .70)))
    a = np.asarray(Image.open(f).convert('RGB').resize((896, 896), Image.BOX)).astype('f4') / 255; r, g, b = a[..., 0], a[..., 1], a[..., 2]; mx = a.max(2); sat = (mx - a.min(2)) / np.maximum(mx, 1e-3)
    red = st(.45, .34, g / np.maximum(r, 1e-3)) * st(.25, .4, r); pale = st(.42, .30, sat) * st(.5, .7, mx) * (1 - red); skin = st(.55, .72, r) * st(.26, .36, sat) * st(.72, .60, sat) * st(.45, .55, g / np.maximum(r, 1e-3)) * (1 - red); rest = np.clip(1 - red - pale - skin, 0, 1)
    k = sum(w[..., None] * np.array(c, 'f4') for w, c in ((red, RED), (pale, (.77, .80, .78)), (skin, SKIN), (rest, (.80, .79, .80)))); c = a * k; lum = (c @ np.array([.3, .59, .11], 'f4'))[..., None]
    c = c + np.array([.105, .10, .085]) * st(.26, .06, lum); Image.fromarray((c.clip(0, 1) * 255).round().astype('u1')).save(f.rsplit('.', 1)[0] + '_lit.webp', quality=88, method=6); print(f, 'mean light kept', float((c.sum() / a.sum()).round(2)))
