"""python3 -B tired.py in.glb out.glb : adds the clip `rest`, how he stands in normal play (Colin, Dec 25: the drunk idle moves too much, "much much much more subtle", half speed).
Made of the drunk clip di2, where both feet are planted: hips and legs are one single moment of it and never move; from the waist up only SMALL of its movement is left, SLOW times slower; on top he breathes, and once a round his head sinks and comes up again."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../tools/stocky'))
from glb import *
SMALL, SLOW, SLUMP, BREATH, SINK, FPS = .28, 2.4, (3, 3, 2), 3.2, 11, 30
g = Glb(sys.argv[1]); ts, R, T = g.sample('di2'); n0 = len(ts) - 1; D = ts[-1] * SLOW; n = int(round(D * FPS)); t = np.arange(n + 1) / FPS; D = n / FPS; I = g.id
for i in range(1, len(R)): R[i] *= np.where((R[i] * R[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
mean = qnorm(R.mean(0)); hold = R[0].copy(); legs = {I[k] for k in I if any(s in k for s in ('UpLeg', 'Leg', 'Foot', 'Toe')) or k == 'Hips'}; out = np.zeros((n + 1, *R.shape[1:])); wave = lambda k, p=0.: np.sin(2 * np.pi * (k * t / D + p)); breaths = round(D / BREATH)
u = t / D * n0; a = np.minimum(u.astype(int), n0 - 1); f = (u - a)[:, None, None]; Q = qnorm(R[a] * (1 - f) + R[a + 1] * f)
# the clip's end melts into its beginning
k = np.clip((t - (D - 1.6)) / 1.6, 0, 1); k = (k * k * (3 - 2 * k))[:, None, None]; Q = qnorm(Q * (1 - k) + np.where((Q * Q[:1]).sum(-1, keepdims=True) < 0, -1, 1) * Q[:1] * k)
for i in range(R.shape[1]):
    if i in legs: out[:, i] = hold[i]; continue
    q = Q[:, i] * np.where((Q[:, i] * mean[i]).sum(-1, keepdims=True) < 0, -1, 1); out[:, i] = qnorm(mean[i] * (1 - SMALL) + q * SMALL)
def bend(name, deg, axis=0):
    WR, _ = g.fk(out, np.repeat(T[:1], n + 1, 0)); j = I[name]; pw = WR[:, g.par[j]]; v = np.zeros((n + 1, 3)); v[:, axis] = np.radians(deg); out[:, j] = qmul(qmul(qmul(qinv(pw), rotvec(v)), pw), out[:, j])
br = wave(breaths); s = t / D; sink = np.interp(s, [0, .30, .52, .60, .66, 1], [0, 0, 1, .95, 0, 0]); from scipy.ndimage import gaussian_filter1d; sink = gaussian_filter1d(sink, 5, mode='wrap')
for nme, d in zip(('Spine', 'Spine1', 'Spine2'), SLUMP): bend(nme, d + (0 if nme == 'Spine' else -1.3 * br))
bend('Neck', -3 + 1.2 * br + SINK * .4 * sink); bend('Head', SINK * .6 * sink)
for S, d in (('Left', 1), ('Right', -1)): bend(S + 'Arm', d * (1.2 * br + .6), 2)
TT = np.repeat(T[:1], n + 1, 0); W, X = g.fk(out, TT); out[-1] = out[0]
for c in ('Hips', 'Spine2', 'Head', 'LeftHand', 'RightHand'): print(c, 'moves by cm', (np.ptp(X[:, I[c]], 0) * 100).round(1))
for i in range(1, n + 1): out[i] *= np.where((out[i] * out[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
g.j['animations'] = [a for a in g.j['animations'] if a['name'] != 'rest'] + [{'name': 'rest', 'channels': [], 'samplers': []}]
import re
for i, nme in enumerate(g.names):
    if nme.startswith('mixamorig_') and not re.search('_End$|(Thumb|Index|Middle|Ring|Pinky)4', nme): g.write_rot('rest', i, t, out[:, i])
a = g.clips()['rest']; h = I['Hips']; ti = a['samplers'][0]['input']; g.j['accessors'].append({'componentType': 5126, 'type': 'VEC3', 'count': n + 1, 'bufferView': 0}); g.put(len(g.j['accessors']) - 1, TT[:, h]); a['samplers'].append({'input': ti, 'output': len(g.j['accessors']) - 1, 'interpolation': 'LINEAR'}); a['channels'].append({'sampler': len(a['samplers']) - 1, 'target': {'node': h, 'path': 'translation'}}); g.save(sys.argv[2]); print('rest', round(D, 2), 's')
