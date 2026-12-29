# python3 pieces/corner/title/tap_art.py : the words under the title (tap.js), drawn, no font. Every letter is a few brush strokes, two of the same never alike; then ink worn off as on a stamped time card, and the game's dark edge.
import numpy as np, math, os
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); H, K = 200, 2
R = np.random.default_rng(24)
def arc(cx, cy, rx, ry, a, b, n=26): return [(cx + math.cos(math.radians(a + (b - a) * i / n)) * rx, cy + math.sin(math.radians(a + (b - a) * i / n)) * ry) for i in range(n + 1)]
# width, strokes; one unit high, y upwards
G = {
 'T': (.66, [[(.0, .97), (.66, 1.0)], [(.34, .98), (.31, 0)]]), 'A': (.74, [[(.0, 0), (.36, 1.0)], [(.36, 1.0), (.74, .0)], [(.14, .33), (.62, .35)]]),
 'P': (.58, [[(.03, 0), (.0, 1.0)], [(.0, .98)] + arc(.26, .72, .31, .26, 80, -90) + [(.02, .44)]]), 'O': (.76, [arc(.38, .5, .37, .5, 100, 468, 44)]),
 'C': (.66, [arc(.38, .5, .38, .5, 48, 314, 34)]), 'L': (.5, [[(.03, 1.0), (.0, .02), (.5, .0)]]), 'K': (.62, [[(.02, 1.0), (.0, 0)], [(.58, 1.0), (.04, .42)], [(.2, .56), (.62, .0)]]),
 'I': (.13, [[(.03, 1.0), (.06, 0)]]), 'N': (.66, [[(.0, 0), (.02, 1.0)], [(.02, 1.0), (.64, .02)], [(.64, .0), (.66, 1.0)]]),
 'R': (.6, [[(.02, 0), (.0, 1.0)], [(.0, .98)] + arc(.26, .74, .3, .245, 80, -90) + [(.02, .48)], [(.24, .48), (.6, 0)]]), 'E': (.52, [[(.52, 1.0), (.0, .98), (.02, .02), (.54, .0)], [(.02, .51), (.44, .53)]]),
 'S': (.56, [arc(.29, .745, .26, .25, 38, 262) + arc(.28, .25, .28, .25, 84, -146)]),
}
def noise(w, h, s): return np.asarray(Image.fromarray((R.random((max(2, h // s), max(2, w // s))) * 255).astype('uint8')).resize((w, h), Image.BICUBIC), float) / 255
def brush(d, pts, r):
    # evenly along the line, a little unsteady, fuller where it begins
    P = [np.array(p, float) for p in pts]; seg = [np.linalg.norm(b - a) for a, b in zip(P, P[1:])]; L = sum(seg); n = int(L / (r * .12)) + 2; ph = R.random(3) * 6.3; full = 1.06 + R.random() * .05
    for i in range(n):
        s = L * i / (n - 1); k = 0
        while k < len(seg) - 1 and s > seg[k]: s -= seg[k]; k += 1
        q = P[k] + (P[k + 1] - P[k]) * min(1, s / (seg[k] or 1)); t = i / (n - 1); u = r * (full - .16 * t + .05 * math.sin(t * 7 + ph[0])); q = q + r * .10 * np.array([math.sin(t * 5 + ph[1]), math.sin(t * 6 + ph[2])]); a = u * .93; d.ellipse([q[0] - u, q[1] - a, q[0] + u, q[1] + a], fill=255)
def words(text, name):
    h = H * K; r = h * .102; pad = int(h * .34); W = int(h * (sum(.3 if c == ' ' else G[c][0] + .27 for c in text))) + pad * 2; Q = Image.new('L', (W, h + pad * 2), 0); d = ImageDraw.Draw(Q); x = pad + r
    for c in text:
        if c == ' ': x += h * .3; continue
        w, st = G[c]; sc = h * (1 + (R.random() - .5) * .07); dy = (R.random() - .5) * h * .05; a = (R.random() - .5) * .07 + .03
        for s in st: brush(d, [(x + (u * math.cos(a) + (v - .5) * math.sin(a + .06)) * sc, pad + h - (v * sc * .98) + dy - u * math.sin(a) * sc * .4) for u, v in s], r * (.96 + R.random() * .1))
        x += w * sc + h * .30
    box = Q.getbbox(); m = int(h * .2); Q = Q.crop((box[0] - m, box[1] - m, box[2] + m, box[3] + m)); w, h2 = Q.size
    # rough rim, as ink runs into card
    q = np.asarray(Q.filter(ImageFilter.GaussianBlur(3.2 * K)), float) / 255 + (noise(w, h2, 5 * K) - .5) * .30; ink = np.clip((q - .47) * 9, 0, 1)
    edge = np.clip((np.asarray(Image.fromarray((ink * 255).astype('uint8')).filter(ImageFilter.MaxFilter(2 * int(11 * K) + 1)).filter(ImageFilter.GaussianBlur(1.6 * K)), float) / 255 - .4) * 6, 0, 1)
    # a soft dark breath round it, so that it stands on bright snow as well
    halo = np.asarray(Image.fromarray((edge * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(13 * K)), float) / 255; edge = np.maximum(edge * .96, np.clip(halo * 1.25, 0, 1) * .5)
    # worn: where the stamp did not press, the dark shows through; more to the right
    g = noise(w, h2, 5 * K) * .55 + noise(w, h2, 26 * K) * .45; lean = np.linspace(-.035, .05, w)[None, :]; worn = np.clip((g + lean - .69) * 14, 0, 1) * .85
    pale = np.array([241, 230, 200.]); shade = np.array([214, 196, 158.]); dark = np.array([18, 30, 28.]); t = np.clip((noise(w, h2, 40 * K) - .35) * 1.6, 0, 1)[..., None]; col = pale * (1 - t * .5) + shade * t * .5; f = (ink * (1 - worn))[..., None]
    rgb = dark * (1 - f) + col * f; out = np.dstack([rgb, edge * 255]).clip(0, 255).astype('uint8'); I = Image.fromarray(out, 'RGBA'); I = I.resize((w * 100 // (h2 * 100 // 124), 124), Image.LANCZOS); I.save(f'{HERE}/art/{name}.webp', quality=82, method=6, alpha_quality=90); print(name, I.size, os.path.getsize(f'{HERE}/art/{name}.webp'))
words('TAP TO CLOCK IN', 'tap'); words('PRESS TO CLOCK IN', 'press')
