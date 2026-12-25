"""python3 -B slam.py <glb from clips.py with mja=Mutant_Jump_Attack> <folder> -> slam.json and slamC.json for act.js: Mixamo's mutant slam without its jump (fight.js, down in the air).
Kept: FROM (highest point, arms up behind him) to TO (upright again). The game does the falling, so sideways and forwards nothing is left of his hips, and upwards they are only as low as the crouch: from the blow on his boots stand on the ground. Both fists are closed and reach the ground at HIT, not a finger deeper, and never inside his belly.
slamC: the same with something in his right hand (cane, bell). It lies back over his head, comes over and strikes the ground with its end, LONG metres from his fist, a frame before the left fist does: that hand is turned so that the line weapon_root_right -> weapon_tip_2 goes the way of the blow, half of the turn is made by the forearm."""
import sys, os, json
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(D, '..')); sys.path.insert(0, os.path.join(D, '../../../../tools/stocky'))
from pose import *; from solve import *
Q = Pose(sys.argv[1]); g, I = Q.g, Q.I; P, J, Wt, _ = g.skin(); B = Body(g); FROM, HIT, TO, FPS = 1.05, 1.72, 3.1, 30; ts, RR, TT = g.sample('mja'); h = I['Hips']; W0, X0 = [x[0] for x in g.fk(g.R[None], g.T[None])]; pq = W0[g.par[h]]; Z = X0[h][1]
of = lambda *n: sum((Wt * (J == I[k])).sum(1) for k in n); sole = np.where(of('LeftFoot', 'LeftToeBase', 'RightFoot', 'RightToeBase') > .5)[0]; hand = {s: np.where(sum(of(k) for k in I if k.startswith(s + 'Hand')) > .6)[0] for s in ('Left', 'Right')}
low = lambda k, R, T: B.skinned(k, *g.fk(R[None], T[None]))[0]
up = lambda T, y: T.__setitem__(h, T[h] + qrot(qinv(pq), np.array([0., y, 0])))
CURL = {'Index': (1.15, 1.45, .9), 'Middle': (1.2, 1.5, .9), 'Ring': (1.25, 1.5, .9), 'Pinky': (1.3, 1.5, .9), 'Thumb': (.05, .40, .55)}
LONG = float(os.environ.get('LONG', .62)) * Z / .7; GRIP = g.fk(g.R[None], g.T[None])
def frame(a, b): a = un(a); b = un(b - a * (b @ a)); return np.stack([a, b, np.cross(a, b)], 1)
def quat(M): from scipy.spatial.transform import Rotation; return Rotation.from_matrix(M).as_quat()
_h = I['RightHand']; _q = qinv(GRIP[0][0, _h]); HOLD = frame(qrot(_q, GRIP[1][0, I['weapon_tip_2']] - GRIP[1][0, I['weapon_root_right']]), qrot(_q, GRIP[1][0, I['RightHandMiddle1']] - GRIP[1][0, _h]))
def swing(R, T, t):
    """his right hand turned to the way of the weapon: back over his head, over it, down in front of him"""
    a = np.radians(158 + (-14 - 158) * sm(t, 1.44, HIT - .02)); d = np.array([.12, np.sin(a), np.cos(a)]); k = sm(t, FROM - .1, FROM + .1) * (1 - sm(t, 2.3, 2.7)); n = ('RightArm', 'RightForeArm', 'RightHand'); W, X = Q.fk(R, T); f = X[I[n[2]]] - X[I[n[1]]]; q = quat(frame(d, f) @ HOLD.T); q = mix(W[I[n[2]]], q, k)
    # the turn about the forearm itself: half of it further up
    tw = qmul(q, qinv(W[I[n[2]]])); u = un(f); c = 2 * np.arctan2(tw[:3] @ u, tw[3]); c = (c + np.pi) % (2 * np.pi) - np.pi; i = I[n[1]]; R[i] = qmul(qinv(W[g.par[i]]), qmul(rotvec((u * c * .5)[None])[0], W[i])); W, _ = Q.fk(R, T); R[I[n[2]]] = qmul(qinv(W[I[n[1]]]), q); return d, q
for NAME in ('slam', 'slamC'):
  out, hips, say = [], [], []
  for t in np.arange(FROM, TO + 1e-6, 1 / FPS):
      k = int(abs(ts - t).argmin()); R, T = RR[k].copy(), TT[k].copy(); c = qrot(pq, T[h] - g.T[h]); T[h] = g.T[h] + qrot(qinv(pq), np.array([0., c[1], 0]))
      for s in ('Left', 'Right'):
          for f, e in CURL.items():
              for q in range(3):
                  i = I.get(f'{s}Hand{f}{q + 1}')
                  if i is not None: R[i] = qmul(g.R[i], rotvec(np.array([[-e[q], 0, 0]]))[0])
      C = NAME == 'slamC'
      up(T, -low(sole, R, T)[:, 1].min() * sm(t, 1.42, 1.62))
      w = sm(t, HIT - .1, HIT) * (1 - sm(t, 2.25, 2.6)); gap = []
      for s, x in (('Left', 1), ('Right', -1)):
          n = (s + 'Arm', s + 'ForeArm', s + 'Hand'); el0 = None
          for _ in range(3):
              if w < .001: break
              W, X = Q.fk(R, T); v = low(hand[s], R, T); el0 = X[I[n[1]]] - X[I[n[0]]] if el0 is None else el0; goal = X[I[n[2]]].copy(); goal[1] -= v[:, 1].min() * w if not (C and s == 'Right') else 0; gx = goal[0] * x; goal[0] += x * max(0, .30 * Z - gx) * w; Q.limb(R, T, n, goal, el0, None)
          if C and s == 'Right' and w >= .001:
              for _ in range(3): d, q = swing(R, T, t); W, X = Q.fk(R, T); e = (X[I['weapon_root_right']] + d * LONG)[1]; goal = X[I[n[2]]].copy(); goal[1] -= (e - .03) * w; goal[2] = goal[2] * (1 - w) + max(goal[2], .52 * Z / .7) * w; Q.limb(R, T, n, goal, el0, q)
          gap.append(round(float(low(hand[s], R, T)[:, 1].min()) * 100, 1))
      if C and w < .001: swing(R, T, t)
      W, X = Q.fk(R, T); d = B.depth(low(np.r_[hand['Left'], hand['Right']], R, T)[None], W[None], X[None])[0]
      say.append((round(float(t), 2), 'hips', X[h][1].round(2), 'fists over the ground cm', gap, 'in his belly cm', round(float(-min(0, -d.max())) * 100, 1), 'LH', X[I['LeftHand']].round(2).tolist(), 'RH', X[I['RightHand']].round(2).tolist())); out.append(R); hips.append(T[h])
  out, hips = np.array(out), np.array(hips)
  for i in range(1, len(out)): out[i] *= np.where((out[i] * out[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
  for s in say[::3] if len(sys.argv) < 4 else say: print(*s)
  print(NAME, 'hit at', round(HIT - FROM, 2), 's')
  json.dump({'fps': FPS, 'frames': len(out), 'hips': [round(float(v), 4) for v in hips.ravel()], 'tr': {n: [round(float(v), 4) for v in out[:, i].ravel()] for i, n in enumerate(g.names) if n.startswith('mixamorig')}}, open(os.path.join(sys.argv[2], NAME + '.json'), 'w'), separators=(',', ':'))
