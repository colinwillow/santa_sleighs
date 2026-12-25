"""python3 -B robe.py in.glb texture.png out.glb : the old man's bathrobe hangs softly. Below the belt it follows hips and both thighs, gliding from one leg to the other across the middle, so a step pulls a wide curve and no point; the pyjama legs hidden under it get thinner, so they never come through."""
import sys, os; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../tools/stocky'))
from glb import *
from PIL import Image
from scipy.spatial import cKDTree
g = Glb(sys.argv[1]); P, J, W, F = g.skin(); A = g.prim['attributes']; im = np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(float) / 255; n = im.shape[0]; uv = g.acc(A['TEXCOORD_0'])
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); HEM, TOP, KNEE = .345, .84, .40
# yellow cloth, asked for each triangle at its middle: vertices on the border of two paints lie
c = uv[F].mean(1); c = im[(c[:, 1] * n).astype(int) % n, (c[:, 0] * n).astype(int) % n]; sat = 1 - c.min(1) / np.maximum(c.max(1), 1e-3); yel = (c[:, 0] > c[:, 2] * 1.75) & (c[:, 1] > c[:, 0] * .55) & (sat > .45)
mid = P[F].mean(1); arm = np.zeros(len(P), bool)
for k in ('Arm', 'ForeArm', 'Hand'):
    for s in ('Left', 'Right'): arm |= ((J == g.id[s + k]) * W).sum(1) > .3
t = yel & (mid[:, 1] < TOP) & (mid[:, 1] > HEM - .02) & ~arm[F].any(1); vote = np.zeros(len(P)); np.add.at(vote, F.ravel(), np.repeat(np.where(t, 1., -1.), 3)); robe = (vote > 0) & (P[:, 1] < TOP)
# the same place on the body votes once (vertices are split along the seams of the paint)
_, key = np.unique(P.round(4), axis=0, return_inverse=True); key = key.ravel(); v = np.zeros(key.max() + 1); np.add.at(v, key, vote); robe = (v[key] > 0) & (P[:, 1] < TOP) & (P[:, 1] > HEM - .02)
tr = cKDTree(P[robe]); d, _ = tr.query(P); hang = ~robe & (d < .02) & (P[:, 1] > .68) & (P[:, 1] < TOP) & (P[:, 2] > .09); robe |= hang
# the turned-in edge of the hem is painted dark: it belongs to the cloth beside it, not to a leg
wl = g.fk(g.R[None], g.T[None])[1][0]; far = np.min([np.hypot(P[:, 0] - wl[g.id[s + 'Leg'], 0], P[:, 2] - wl[g.id[s + 'Leg'], 2]) for s in ('Left', 'Right')], 0); edge = ~robe & ~arm & (P[:, 1] > .30) & (P[:, 1] < TOP - .1) & (far > .095); robe |= edge; print('edge', edge.sum())
h, l, r = g.id['Hips'], g.id['LeftUpLeg'], g.id['RightUpLeg']; y, x = P[:, 1], P[:, 0]; leg = .93 * sm(TOP - .02, .52, y); left = sm(-.12, .12, x); new = np.stack([1 - leg, leg * left, leg * (1 - left), 0 * leg], 1); jn = list(g.jn); JJ = np.array([jn.index(h), jn.index(l), jn.index(r), 0])
raw, ww = g.acc(A['JOINTS_0']).astype(int), g.acc(A['WEIGHTS_0']).astype(float); ww[robe] = new[robe]; raw[robe] = JJ
# legs under the robe: thinner round their own bone, back to full width where they come out
_, wt = g.fk(g.R[None], g.T[None]); wt = wt[0]; Q = P.copy(); under = 0
for s in ('Left', 'Right'):
    a, b = wt[g.id[s + 'UpLeg']], wt[g.id[s + 'Leg']]; m = ~robe & ~arm & (y < .80) & (y > KNEE - .06) & (np.sign(x) == np.sign(a[0])) & (np.hypot(x - a[0], P[:, 2] - a[2]) < .16); u = np.clip((P - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1.2)[:, None]; ax = a + u * (b - a); k = (.42 * sm(KNEE - .04, KNEE + .10, y))[:, None]; Q[m] = (P + (ax - P) * k * [1, 0, 1])[m]; under += m.sum()
g.put(A['POSITION'], Q); g.put(A['WEIGHTS_0'], ww); g.put(A['JOINTS_0'], raw.astype(np.uint8)); g.save(sys.argv[3]); print('robe', robe.sum(), 'from', y[robe].min().round(2), 'to', y[robe].max().round(2), 'legs under it', under, 'of', len(P))
