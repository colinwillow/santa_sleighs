"""python3 -B gestures.py in.glb out.glb who : gestures the clip library does not have, made on top of a clip the figure already has in the file. The right hand goes through KEYS (metres, from the floor under him; z = where he looks, his right = -x), arm solved once here, nothing of it runs in the game.
left: the same for the left hand. loop: a clip that goes round; both hands stay where the keys say and `rub` moves them (times a clip, phase, wrist, fingers, palm).
wrist, fing: where the fingers point, palm: where the palm looks, hand: 0 as in the clip, 1 fist, 2 first finger out, 3 relaxed, 4 two fingers out (a cigarette), 5 flat. body: lean of the back, + forward; head: nod, + down."""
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
# the waitress: all places are assets/diner/waitress.js seen from where she stands (waitress_serve for pour and push, 1.55 m behind the middle of the room at waitress_counter's x for wipe and smoke)
TOP = 1.021; HIP = ([.205, 1.0, -.045], [-.42, -.42, .80], [-.92, 0, -.4], 3)
def grip(at, yaw=0, pitch=0, k=1):
    """right fist round the jug's upright handle: at = the middle of the handle, the jug turned to her left by yaw and tipped by pitch"""
    c, s_, C, S_ = np.cos(pitch), np.sin(pitch), np.cos(yaw), np.sin(yaw); T = lambda v: np.array([C * v[0] + S_ * (c * v[2] + s_ * v[1]), c * v[1] - s_ * v[2], -S_ * v[0] + C * (c * v[2] + s_ * v[1])]); f, p = T([0, 0, 1]), T([1, 0, 0]); return (list(R3(at) - .07 * f - .035 * p), list(f), list(p), k)
def lip(at, yaw, pitch):
    """where the handle is when the lip is at `at`"""
    c, s_ = np.cos(pitch), np.sin(pitch); y, z = c * .095 - s_ * .19, s_ * .095 + c * .19; return R3(at) - [np.sin(yaw) * z, y, np.cos(yaw) * z]
JUG, GLASS = [-.085, TOP + .14, .285], [.085, TOP + .09, .43]; SPOUT = lip([.075, TOP + .275, .43], 1.0, 1.15); ASH = [-.02, TOP + .075, .40]; CIG = ([-.29, 1.20, .13], [-.30, .88, .30], [.55, .25, .8], 4); LIPS = ([-.120, 1.232, .205], [.55, .72, -.28], [.35, .15, -.92], 4)
MOVES['waitress'] = {
  'stand': {'base': 'breath', 'len': 5.8, 'loop': 1, 'keys': [], 'left': [(0, *HIP)], 'sway': (1, .10), 'body': [(0, .03), (5.8, .03)], 'head': [(0, -.10), (5.8, -.10)]},
  # over her glasses: the head goes down, the eyes stay on him
  'glance': {'base': 'breath', 'len': 3.6, 'keys': [], 'left': [(0, *HIP), (3.6, *HIP)], 'head': [(0, 0), (.7, .30), (2.7, .34), (3.6, 0)], 'body': [(0, .03), (.7, .12), (2.7, .12), (3.6, .03)]},
  'wipe': {'base': 'breath', 'len': 3.2, 'loop': 1, 'keys': [(0, [-.27, TOP + .055, .27], [-.05, -.18, 1], [0, -1, -.1], 5)], 'rub': (2, 0, [.075, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, .045]), 'left': [(0, *HIP)], 'body': [(0, .24), (3.2, .24)], 'head': [(0, .10), (3.2, .10)]},
  'pour': {'base': 'breath', 'len': 4.5, 'left': [(0, *HIP), (4.5, *HIP)], 'keys': [(0,), (.6, *grip(JUG)), (.8, *grip(JUG)), (1.25, *grip(R3(JUG) + [-.02, .17, 0], .6, .2)), (1.6, *grip(SPOUT, 1.0, 1.15)), (2.95, *grip(SPOUT + R3([0, .02, 0]), 1.0, 1.35)), (3.3, *grip(R3(JUG) + [-.02, .15, 0], .4, .1)), (3.7, *grip(JUG)), (3.85, *grip(JUG)), (4.5,)], 'body': [(0, .03), (.6, .14), (3.8, .14), (4.5, .03)], 'head': [(0, 0), (.6, .18), (3.5, .18), (4.5, 0)]},
  'push': {'base': 'breath', 'len': 2.4, 'keys': [], 'left': [(0, *HIP), (.6, [.165, TOP + .09, .345], [-.18, 0, 1], [-1, 0, -.2], 3), (.75, [.165, TOP + .09, .345], [-.18, 0, 1], [-1, 0, -.2], 3), (1.05, [.15, TOP + .10, .50], [-.12, .05, 1], [-.9, -.3, -.1], 3), (1.45, [.16, TOP + .13, .47], [-.1, .1, 1], [-.5, -.85, 0], 3), (2.3, *HIP), (2.4, *HIP)], 'body': [(0, .03), (.6, .16), (1.05, .30), (1.5, .24), (2.4, .03)], 'head': [(0, 0), (.6, .12), (1.05, -.02), (2.4, 0)]},
  # takes it out of the ashtray, two pulls, puts it back
  'smoke': {'base': 'breath', 'len': 9, 'left': [(0, *HIP), (9, *HIP)], 'keys': [(0,), (.8, ASH, [.05, -.55, .8], [.1, -.8, -.6], 4), (1.0, ASH, [.05, -.55, .8], [.1, -.8, -.6], 4), (1.9, *LIPS), (2.8, *LIPS), (3.6, *CIG), (5.3, *CIG), (6.0, *LIPS), (6.7, *LIPS), (7.3, *CIG), (7.6, *CIG), (8.2, ASH, [.05, -.55, .8], [.1, -.8, -.6], 4), (8.35, ASH, [.05, -.55, .8], [.1, -.8, -.6], 4), (9,)], 'body': [(0, .03), (.8, .24), (1.0, .24), (1.8, .0), (3.2, -.03), (7.6, -.03), (8.2, .24), (8.4, .24), (9, .03)], 'head': [(0, 0), (.8, .1), (1.8, .06), (2.9, .04), (3.5, -.18), (5.3, -.18), (5.8, .0), (6.7, .05), (7.2, -.18), (7.6, -.18), (8.0, .1), (9, 0)], 'look': [(0, 0), (2.9, 0), (3.5, .30), (5.3, .30), (5.9, 0), (6.7, 0), (7.2, .30), (7.6, .30), (8.1, 0), (9, 0)]}}
# the elf and the present that is far too big for him (elf.js, BOX): both hands at its sides near the bottom, his back leaning away from the weight. heave: from the ground up to there. keep = the clip underneath already goes round
BOX = lambda y=.55, z=.17, d=0.: ([-.345, y, z], [.10, -.12 - d, 1], [1, .12, 0], 5); BOL = lambda *k: (lambda w, f, p, n: ([-w[0], *w[1:]], [-f[0], *f[1:]], [-p[0], *p[1:]], n))(*BOX(*k)); BOB = (2, 0, [0, .012, 0], [0, 0, 0], [0, 0, 0])
MOVES['elf'] = {
  'carry': {'base': 'walk', 'len': 0, 'loop': 1, 'keep': 1, 'keys': [(0, *BOX())], 'left': [(0, *BOL())], 'rub': BOB, 'rubl': BOB, 'body': [(0, -.10), (9, -.10)], 'sway': (1, .12)},
  'hold': {'base': 'dis', 'len': 3, 'loop': 1, 'keys': [(0, *BOX())], 'left': [(0, *BOL())], 'body': [(0, -.10), (3, -.10)], 'head': [(0, 0), (3, 0)]},
  'heave': {'base': 'sigh', 'len': 2.0, 'keys': [(0,), (.55, *BOX(.16, .25, .3)), (.95, *BOX(.16, .25, .3)), (1.5, *BOX(.60, .18)), (1.75, *BOX()), (2.0, *BOX())], 'left': [(0,), (.55, *BOL(.16, .25, .3)), (.95, *BOL(.16, .25, .3)), (1.5, *BOL(.60, .18)), (1.75, *BOL()), (2.0, *BOL())], 'body': [(0, 0), (.55, .75), (.95, .80), (1.5, -.22), (1.75, -.10), (2.0, -.10)], 'head': [(0, 0), (.55, -.3), (.95, -.35), (1.5, 0), (2, 0)]}}
g = Glb(sys.argv[1]); ID = g.id; TH = 'Thumb'
def track(ks, t): return np.interp(t, [k[0] for k in ks], [k[1] for k in ks]) if ks else 0
for name, M in MOVES[sys.argv[3]].items():
    ts0, R0, T0 = g.sample(M['base']); M['len'] = M['len'] or ts0[-1]; t = np.linspace(0, M['len'], int(round(M['len'] * FPS)) + 1); i = np.minimum((t / ts0[-1] * (len(ts0) - 1)).round().astype(int), len(ts0) - 1); L, TT = R0[i].copy(), T0[i].copy(); L[-1] = L[0]; TT[-1] = TT[0]
    if not M.get('keep'): n = max(4, int((.8 if M.get('loop') else .4) * FPS)); k = sm(np.linspace(0, 1, n))[:, None, None]; L[-n:] = slerp(L[-n:], np.repeat(R0[:1], n, 0), k); TT[-n:] = TT[-n:] * (1 - k) + T0[:1] * k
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
            if rub: a_ = 2 * np.pi * rub[0] * t[f] / t[-1] + rub[1]; r1, r2, r3 = R3(rub[2]) * np.sin(a_) + (R3(rub[5]) * np.cos(a_) if len(rub) > 5 else 0), R3(rub[3]) * np.cos(a_), R3(rub[4]) * np.sin(a_ + .8)
            else: r1 = r2 = r3 = 0
            j = max(0, min(len(KY) - 2, sum(t[f] >= x[0] for x in KY) - 1)); A, B = KY[j], KY[j + 1]; u = sm(np.clip((t[f] - A[0]) / (B[0] - A[0]), 0, 1)); place = lambda K: (w0[f], q0[f], 0., 0) if len(K) < 2 else (R3(K[1]) + sh[f] * R3(SK[3]) + r1, basis(R3(K[2]) + sh[f] * R3(SK[4]) + r2, R3(K[3]) + r3), 1., K[4]); a, z = place(A), place(B); w = a[0] * (1 - u) + z[0] * u; q = slerp(a[1][None], z[1][None], u)[0]; on = a[2] * (1 - u) + z[2] * u; kind = max(a[3], z[3])
            if (a[2] < 1 or z[2] < 1): w = w + np.array([-.06 * sg, 0, .05]) * np.sin(np.pi * u)
            s, e0 = X[f, U], X[f, E]; la, lb = np.linalg.norm(e0 - s), np.linalg.norm(X[f, H] - e0); d = w - s; D = min(np.linalg.norm(d), (la + lb) * .985); out = max(out, np.linalg.norm(d) - D); d = un(d); pole = un(np.array([-.8 * sg, -.75, -.2])) * on + un(e0 - s) * (1 - on); pole = un(pole - d * (pole @ d)); x = (D * D + la * la - lb * lb) / (2 * D); el = s + d * x + pole * np.sqrt(max(0, la * la - x * x)); en = s + d * D
            wu = qmul(qbetween((e0 - s)[None], (el - s)[None])[0], W[f, U]); wf = qmul(qmul(wu, qinv(W[f, U])), W[f, E]); v = qrot(wf, qrot(qinv(W[f, E]), X[f, H] - e0)); wf = qmul(qbetween(v[None], (en - el)[None])[0], wf)
            # half of the hand's turn about its own length belongs to the forearm
            r = qmul(qinv(rel[f]), qmul(qinv(wf), q)); an = 2 * np.arctan2(r[1], r[3]); an = np.arctan2(np.sin(an), np.cos(an)); wf = qmul(rotvec((un(en - el) * an * .5 * on)[None])[0], wf)
            L[f, U] = qmul(qinv(W[f, g.par[U]]), wu); L[f, E] = qmul(qinv(wu), wf); L[f, H] = qmul(qinv(wf), q)
            for n_, fi, k_ in fingers:
                bend = [.35, .55, .5][k_ - 1] if fi == TH else 0.03 if (kind == 2 and fi == 'Index') else [.12, .18, .12][k_ - 1] if kind == 5 or (kind == 4 and fi in ('Index', 'Middle')) else [.55, .6, .4][k_ - 1] if kind == 3 else [1.35, 1.55, 1.0][k_ - 1]; goal = qmul(g.R[n_], rotvec(np.array([[-bend, 0, 0]]))[0]); L[f, n_] = slerp(L[f, n_][None], goal[None], min(1, on * 1.3))[0]
        print(name, SD, 'short of its goal by', round(out * 100, 1), 'cm')
    g.j['animations'].append({'name': name, 'channels': [], 'samplers': []})
    for i, n_ in enumerate(g.names):
        if n_.startswith('mixamorig_') and not n_.endswith(('_End', '4')): g.write_rot(name, i, t, L[:, i])
    a = g.clips()[name]; h = ID['Hips']; g.j['accessors'].append({'componentType': 5126, 'type': 'VEC3', 'count': len(t), 'bufferView': 0}); g.put(len(g.j['accessors']) - 1, TT[:, h]); a['samplers'].append({'input': a['samplers'][0]['input'], 'output': len(g.j['accessors']) - 1, 'interpolation': 'LINEAR'}); a['channels'].append({'sampler': len(a['samplers']) - 1, 'target': {'node': h, 'path': 'translation'}})
g.save(sys.argv[2]); print(*g.clips())
