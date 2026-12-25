"""python3 -B gestures.py in.glb out.glb who : gestures the clip library does not have, made on top of a clip the figure already has in the file. The right hand goes through KEYS (metres, from the floor under him; z = where he looks, his right = -x), arm solved once here, nothing of it runs in the game.
left: the same for the left hand. loop: a clip that goes round; both hands stay where the keys say and `rub` moves them (times a clip, phase, wrist, fingers, palm).
wrist, fing: where the fingers point, palm: where the palm looks, hand: 0 as in the clip, 1 fist, 2 first finger out. body: lean of the back, + forward; head: nod, + down."""
import sys, os; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../tools/stocky'))
from glb import *
R3 = lambda x: np.asarray(x, float); un = lambda v: v / np.linalg.norm(v); sm = lambda x: x * x * (3 - 2 * x); FPS = 30
def basis(f, p):
    y = un(R3(f)); z = -R3(p); z = un(z - y * (z @ y)); x = np.cross(y, z); m = np.stack([x, y, z], 1); w = np.sqrt(max(0, 1 + np.trace(m))) / 2
    if w > .05: return np.array([(m[2, 1] - m[1, 2]) / (4 * w), (m[0, 2] - m[2, 0]) / (4 * w), (m[1, 0] - m[0, 1]) / (4 * w), w])
    from scipy.spatial.transform import Rotation; return Rotation.from_matrix(m).as_quat()
def shake(t, a, b, hz): return np.where((t > a) & (t < b), .5 - .5 * np.cos(2 * np.pi * hz * (t - a)), 0) * np.clip((t - a) / .15, 0, 1) * np.clip((b - t) / .15, 0, 1)
MOVES = {'oldman': {
  # the other hand stays on his hip
  'fist': {'base': 'hips', 'len': 2.9, 'keys': [(0,), (.42, [-.33, 1.38, .16], [.05, 1, -.10], [.9, .1, -.45], 1), (2.35, [-.33, 1.38, .16], [.05, 1, -.10], [.9, .1, -.45], 1), (2.9,)], 'shake': (.40, 2.35, 3.1, [.0, -.05, .13], [0, -.1, .75]), 'body': [(0, 0), (.5, .16), (2.3, .16), (2.9, 0)], 'head': [(0, 0), (.5, -.14), (2.3, -.14), (2.9, 0)]},
  'point': {'base': 'hips', 'len': 3.4, 'keys': [(0,), (.45, [-.20, 1.27, .40], [.10, .02, 1], [.25, -1, 0], 2), (1.35, [-.20, 1.27, .40], [.10, .02, 1], [.25, -1, 0], 2), (1.75, [-.60, 1.26, .12], [-1, .10, .22], [0, -1, .1], 2), (2.7, [-.60, 1.26, .12], [-1, .10, .22], [0, -1, .1], 2), (3.4,)], 'shake': (.5, 1.3, 2.6, [0, .05, -.10], [0, .25, 0]), 'body': [(0, 0), (.5, .15), (1.35, .15), (1.8, .04), (2.7, .04), (3.4, 0)], 'head': [(0, 0), (.5, -.12), (1.35, -.12), (2.7, -.04), (3.4, 0)]},
  'no': {'base': 'cross', 'len': 2.4, 'keys': [], 'turn': (.25, 2.15, 1.35, .36), 'head': [(0, 0), (.4, .07), (2, .07), (2.4, 0)]}},
 'neighbour': {
  # one hand kneads the other in front of his belly; a look to either side while he does it
  'wring': {'base': 'idle', 'len': 3.2, 'loop': 1, 'keys': [(0, [-.075, 1.13, .27], [.80, .10, .38], [.25, -.55, -.8], 3)], 'left': [(0, [.085, 1.08, .25], [-.80, .25, .30], [.15, .75, -.45], 3)], 'rub': (4, .0, [.022, .012, .008], [0, .28, 0], [0, .35, .2]), 'rubl': (4, 2.2, [-.012, -.012, 0], [0, -.22, 0], [.2, -.3, 0]), 'body': [(0, .10), (3.2, .10)], 'sway': (1, .22)},
  # bends out sideways to see past something, one hand at his chest, and is back in a hurry
  'peek': {'base': 'idle', 'len': 3.4, 'keys': [(0,), (.7, [-.02, 1.24, .22], [.75, .55, .1], [.1, .1, -1], 3), (2.6, [-.02, 1.24, .22], [.75, .55, .1], [.1, .1, -1], 3), (3.2,), (3.4,)], 'side': [(0, 0), (.8, .42), (1.5, .36), (1.9, .46), (2.55, .44), (2.9, 0), (3.4, 0)], 'body': [(0, 0), (.8, .12), (2.55, .12), (2.9, 0), (3.4, 0)], 'look': [(0, 0), (.9, .15), (1.5, -.35), (1.9, .25), (2.6, .2), (2.9, 0), (3.4, 0)]}}}
g = Glb(sys.argv[1]); ID = g.id; TH = 'Thumb'
def track(ks, t): return np.interp(t, [k[0] for k in ks], [k[1] for k in ks]) if ks else 0
for name, M in MOVES[sys.argv[3]].items():
    ts0, R0, T0 = g.sample(M['base']); t = np.arange(int(M['len'] * FPS) + 1) / FPS; i = np.minimum((t / ts0[-1] * (len(ts0) - 1)).round().astype(int), len(ts0) - 1); L, TT = R0[i].copy(), T0[i].copy(); L[-1] = L[0]; TT[-1] = TT[0]
    n = max(4, int((.8 if M.get('loop') else .4) * FPS)); k = sm(np.linspace(0, 1, n))[:, None, None]; L[-n:] = slerp(L[-n:], np.repeat(R0[:1], n, 0), k); TT[-n:] = TT[-n:] * (1 - k) + T0[:1] * k
    def turn(n_, ax, ang):
        W, _ = g.fk(L, TT); j = ID[n_]; pw = W[:, g.par[j]]; v = np.zeros((len(t), 3)); v[:, ax] = ang; L[:, j] = qmul(qmul(qmul(qinv(pw), rotvec(v)), pw), L[:, j])
    b, hd = track(M.get('body'), t), track(M.get('head'), t); b, hd = (np.broadcast_to(np.asarray(v, float), t.shape) for v in (b, hd))
    for n_ in ('Spine', 'Spine1', 'Spine2'): turn(n_, 0, b / 3)
    turn('Neck', 0, hd * .4); turn('Head', 0, hd * .6)
    if 'turn' in M: a, e, hz, big = M['turn']; w = np.sin(2 * np.pi * hz * (t - a)) * ((t > a) & (t < e)) * np.clip((t - a) / .2, 0, 1) * np.clip((e - t) / .3, 0, 1) * big; turn('Neck', 1, w * .35); turn('Head', 1, w * .65)
    if 'sway' in M: c, big = M['sway']; w = np.sin(2 * np.pi * c * t / t[-1]) * big; turn('Neck', 1, w * .4); turn('Head', 1, w * .6)
    if 'look' in M: w = track(M['look'], t); turn('Neck', 1, w * .4); turn('Head', 1, w * .6)
    if 'side' in M:
        w = track(M['side'], t)
        for n_, k_ in (('Spine', .4), ('Spine1', .35), ('Spine2', .25), ('Neck', -.25), ('Head', -.15)): turn(n_, 2, w * k_)
    for SD, KY, rub in (('Right', M['keys'], M.get('rub')), ('Left', M.get('left'), M.get('rubl'))):
        if not KY: continue
        U, E, H = ID[SD + 'Arm'], ID[SD + 'ForeArm'], ID[SD + 'Hand']; W, X = g.fk(L, TT); w0, q0 = X[:, H].copy(), W[:, H].copy(); sh = shake(t, *M['shake'][:3]) if 'shake' in M else 0 * t; SK = M.get('shake', (0, 0, 0, [0] * 3, [0] * 3)); out = 0; sg = -1 if SD == 'Left' else 1; KY = [*KY, (t[-1] + 1, *KY[0][1:])] if M.get('loop') else KY; rel = qmul(qinv(W[:, E]), W[:, H])
        fingers = [(ID[f'{SD}Hand{f}{j}'], f, j) for f in ('Index', 'Middle', 'Ring', 'Pinky', TH) for j in (1, 2, 3) if f'{SD}Hand{f}{j}' in ID]
        for f in range(len(t)):
            if rub: a_ = 2 * np.pi * rub[0] * t[f] / t[-1] + rub[1]; r1, r2, r3 = R3(rub[2]) * np.sin(a_), R3(rub[3]) * np.cos(a_), R3(rub[4]) * np.sin(a_ + .8)
            else: r1 = r2 = r3 = 0
            j = max(0, min(len(KY) - 2, sum(t[f] >= x[0] for x in KY) - 1)); A, B = KY[j], KY[j + 1]; u = sm(np.clip((t[f] - A[0]) / (B[0] - A[0]), 0, 1)); place = lambda K: (w0[f], q0[f], 0., 0) if len(K) < 2 else (R3(K[1]) + sh[f] * R3(SK[3]) + r1, basis(R3(K[2]) + sh[f] * R3(SK[4]) + r2, R3(K[3]) + r3), 1., K[4]); a, z = place(A), place(B); w = a[0] * (1 - u) + z[0] * u; q = slerp(a[1][None], z[1][None], u)[0]; on = a[2] * (1 - u) + z[2] * u; kind = max(a[3], z[3])
            if (a[2] < 1 or z[2] < 1): w = w + np.array([-.06 * sg, 0, .05]) * np.sin(np.pi * u)
            s, e0 = X[f, U], X[f, E]; la, lb = np.linalg.norm(e0 - s), np.linalg.norm(X[f, H] - e0); d = w - s; D = min(np.linalg.norm(d), (la + lb) * .985); out = max(out, np.linalg.norm(d) - D); d = un(d); pole = un(np.array([-.8 * sg, -.75, -.2])) * on + un(e0 - s) * (1 - on); pole = un(pole - d * (pole @ d)); x = (D * D + la * la - lb * lb) / (2 * D); el = s + d * x + pole * np.sqrt(max(0, la * la - x * x)); en = s + d * D
            wu = qmul(qbetween((e0 - s)[None], (el - s)[None])[0], W[f, U]); wf = qmul(qmul(wu, qinv(W[f, U])), W[f, E]); v = qrot(wf, qrot(qinv(W[f, E]), X[f, H] - e0)); wf = qmul(qbetween(v[None], (en - el)[None])[0], wf)
            # half of the hand's turn about its own length belongs to the forearm
            r = qmul(qinv(rel[f]), qmul(qinv(wf), q)); an = 2 * np.arctan2(r[1], r[3]); an = np.arctan2(np.sin(an), np.cos(an)); wf = qmul(rotvec((un(en - el) * an * .5 * on)[None])[0], wf)
            L[f, U] = qmul(qinv(W[f, g.par[U]]), wu); L[f, E] = qmul(qinv(wu), wf); L[f, H] = qmul(qinv(wf), q)
            for n_, fi, k_ in fingers:
                bend = [.35, .55, .5][k_ - 1] if fi == TH else 0.03 if (kind == 2 and fi == 'Index') else [.55, .6, .4][k_ - 1] if kind == 3 else [1.35, 1.55, 1.0][k_ - 1]; goal = qmul(g.R[n_], rotvec(np.array([[-bend, 0, 0]]))[0]); L[f, n_] = slerp(L[f, n_][None], goal[None], min(1, on * 1.3))[0]
        print(name, SD, 'short of its goal by', round(out * 100, 1), 'cm')
    g.j['animations'].append({'name': name, 'channels': [], 'samplers': []})
    for i, n_ in enumerate(g.names):
        if n_.startswith('mixamorig_') and not n_.endswith(('_End', '4')): g.write_rot(name, i, t, L[:, i])
    a = g.clips()[name]; h = ID['Hips']; g.j['accessors'].append({'componentType': 5126, 'type': 'VEC3', 'count': len(t), 'bufferView': 0}); g.put(len(g.j['accessors']) - 1, TT[:, h]); a['samplers'].append({'input': a['samplers'][0]['input'], 'output': len(g.j['accessors']) - 1, 'interpolation': 'LINEAR'}); a['channels'].append({'sampler': len(a['samplers']) - 1, 'target': {'node': h, 'path': 'translation'}})
g.save(sys.argv[2]); print(*g.clips())
