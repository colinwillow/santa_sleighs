"""Tired eyes for the milk-drunk Santa, painted over the angry ones: brows falling to the outside, lids half shut, bags. bake.py lays this on the front of his face.
Drawn in the front view of the head, 1000 x 667, x -.3 to .3 and y .8 to .4 in model units; MID is the middle of the nose. Only for this model."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
K = 4; MID = 525; INK = (30, 24, 18); SKIN = (217, 138, 104); LID = (190, 108, 82); BAG = (134, 76, 68); BAG2 = (98, 56, 54); WHITE = (212, 200, 168); BROW = (214, 200, 164); BROWD = (168, 150, 120); IRIS = (46, 92, 88)
def curve(p, n=14):
    p = [np.array(q, float) for q in p]; o = []; p = [p[0]] + p + [p[-1]]
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for t in np.linspace(0, 1, n, endpoint=False): o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return o + [p[-1]]
def paint():
    im = Image.new('RGBA', (1000 * K, 667 * K)); d = ImageDraw.Draw(im)
    base = Image.new('L', im.size); db = ImageDraw.Draw(base)
    for s in (-1, 1):
        P = lambda pts: [((MID + s * x) * K, y * K) for x, y in curve(pts)]
        db.polygon(P([(0, 196), (90, 186), (180, 188), (232, 214), (244, 262), (240, 318), (190, 334), (120, 333), (70, 318), (44, 298), (30, 268), (0, 262)]), fill=255)
    im.paste(SKIN + (255,), (0, 0), base.filter(ImageFilter.GaussianBlur(3 * K)))
    a = np.asarray(im).copy(); a[..., :3][a[..., 3] > 0] = SKIN; im = Image.fromarray(a); d = ImageDraw.Draw(im)
    for s in (-1, 1):
        P = lambda pts: [((MID + s * x) * K, y * K) for x, y in curve(pts)]
        line = lambda pts, w, c=INK: d.line(P(pts), fill=c + (255,), width=int(w * K), joint='curve')
        fill = lambda pts, c: d.polygon(P(pts), fill=c + (255,))
        # the bag: two steps darker, a drawn crease under it
        fill([(66, 300), (92, 312), (130, 316), (176, 306), (196, 296), (190, 320), (152, 334), (112, 331), (80, 318)], BAG)
        fill([(76, 307), (98, 315), (132, 319), (182, 306), (164, 319), (130, 325), (98, 320)], BAG2)
        line([(82, 319), (112, 331), (150, 334), (186, 321)], 3)
        # eye: only the lower half is open
        fill([(56, 290), (84, 284), (130, 284), (172, 290), (188, 299), (166, 311), (128, 316), (90, 312)], WHITE)
        ex, ey = MID + s * 118, 291; r = 21; d.ellipse([(ex - r) * K, (ey - r) * K, (ex + r) * K, (ey + r) * K], fill=IRIS + (255,), outline=INK + (255,), width=3 * K); r = 10; d.ellipse([(ex - r) * K, (ey - r) * K, (ex + r) * K, (ey + r) * K], fill=INK + (255,))
        # heavy lid, hanging lower at the outside
        fill([(50, 290), (62, 266), (112, 260), (160, 262), (194, 284), (194, 303), (168, 296), (124, 289), (84, 287)], LID)
        line([(50, 291), (84, 288), (124, 290), (168, 297), (198, 306)], 7); line([(60, 274), (106, 266), (158, 270), (196, 290)], 3); line([(62, 300), (92, 313), (128, 317), (166, 312), (190, 302)], 3)
        # brow: high at the nose, falling to the outside
        b = [(34, 232), (46, 214), (70, 220), (80, 206), (116, 214), (130, 204), (166, 220), (184, 214), (212, 238), (232, 240), (252, 284), (236, 282), (206, 274), (160, 262), (104, 260), (58, 266), (36, 256)]
        fill(b, BROW); fill([(40, 254), (104, 248), (166, 250), (212, 264), (244, 284), (206, 274), (160, 262), (104, 260), (58, 266)], BROWD); line(b + [b[0]], 4.5)
        line([(98, 224), (124, 236)], 2.5); line([(156, 230), (182, 246)], 2.5)
        line([(16, 232), (20, 254)], 3)
    return im.resize((1000, 667), Image.LANCZOS)
if __name__ == '__main__':
    import sys; f = Image.open(sys.argv[1]).convert('RGBA'); f.alpha_composite(paint()); f.save(sys.argv[2])
