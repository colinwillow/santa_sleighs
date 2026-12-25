"""python3 -B doze.py <old man's glb with clips from clips.py> <folder> -> doze.json, stir.json, glare.json, sit.json; played with santa/sit/sit.js: M.sit = '../../people/doze/', sitting(M, 'doze')
The old man in the armchair of assets/home: seat .43 m, his place .1 in front of its middle, armrests .60 high at .385 left and right. doze (loop): he sleeps, sunk down, head on his shoulder, one hand on his belly, the other limp on the armrest; one breath is BREATH seconds. stir (once): something bothers him, he jerks, wipes it away with his hand and sinks back. glare (loop): his head is up a little, for the one open eye. sit (loop): awake, hands on the armrests.
His lids, the bubble at his nose and the open eye are in assets/houses/nap.js."""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../santa'))
from pose import *
Q = Pose(sys.argv[1]); g, I, first, fk, turn, limb = Q.g, Q.I, Q.first, Q.fk, Q.turn, Q.limb; OUT = sys.argv[2]; FPS = 30; h = I['Hips']; R0, T0 = first('cross'); A = lambda *x: np.array(x, float); s = np.sin; rest = g.R.copy(); W0, P0 = fk(rest, g.T); pq = W0[g.par[h]]
ARM = lambda x: (x + 'Arm', x + 'ForeArm', x + 'Hand'); LEG = lambda x: (x + 'UpLeg', x + 'Leg', x + 'Foot'); BREATH = 4.4; SEAT = A(0, .515, -.03)
def hand(R, T, sd, to, palm=None):
    # fingers point along `to`, the palm faces `palm`
    W, _ = fk(R, T); j = I[sd + 'Hand']; q = qmul(arc(qrot(W[j], A(0, 1, 0)), to), W[j])
    if palm is not None: a = qrot(q, A(0, 0, -1)); a = a - to * (a @ to); b = palm - to * (palm @ to); q = qmul(arc(a, b), q)
    R[j] = qmul(qinv(W[g.par[j]]), q)
def pose(sleep, br=0., jerk=0., wipe=0., head=(0, 0, 0), side=1.):
    R, T = rest.copy(), g.T.copy(); T[h] = g.T[h] + qrot(qinv(pq), SEAT + A(0, .012 * jerk, .035 * sleep) - P0[h])
    for n in [k for k in I if k.startswith(('LeftHand', 'RightHand')) and k not in ('LeftHand', 'RightHand')]: R[I[n]] = R0[I[n]] if 'Thumb' in n else mix(rest[I[n]], R0[I[n]], .6)
    turn(R, T, 'Hips', -17 - 13 * sleep)
    for n, k in zip(('Spine', 'Spine1', 'Spine2'), (.8, 1, 1.2)): turn(R, T, n, 3 + 5 * sleep - 2.2 * br * k - 5 * jerk, 0, -2.5 * sleep * side)
    for sd, x in (('Left', 1), ('Right', -1)):
        turn(R, T, sd + 'Shoulder', 0, 0, x * (2.5 * br - 5 * sleep + 7 * jerk)); f = A(x * (.17 + .05 * sleep), .10, .47 + (.12 if sd == 'Left' else .02) * sleep); limb(R, T, LEG(sd), f, A(.25 * x, 1, .5), qmul(rotvec(np.radians(A(0, x * (8 + 14 * sleep), 0))[None])[0], W0[I[sd + 'Foot']]))
    turn(R, T, 'Neck', 9 + 4 * sleep - 1.5 * br + head[0] * .4, head[1] * .4, -9 * sleep * side + head[2] * .4); turn(R, T, 'Head', 9 - 9 * sleep - 3 * br + head[0] * .6, head[1] * .6 + 7 * sleep * side, -14 * sleep * side + head[2] * .6)
    W, X = fk(R, T); belly = (X[I['Spine']] * .5 + X[I['Spine1']] * .5) + A(-.02, .02 + .010 * br, .185 + .014 * br); on = lambda x: A(x * .385, .645, .27)
    goal = belly * sleep + on(-1) * (1 - sleep); face = X[I['Head']] + A(-.10, .06, .22); goal = goal + (face + A(.10 * s(wipe * 9), 0, 0) - goal) * wipe; limb(R, T, ARM('Right'), goal, A(-.8, -.45, -.1), None); hand(R, T, 'Right', un(A(.9, .12, .25) * sleep * (1 - wipe) + A(.05, -.25, 1) * (1 - sleep) * (1 - wipe) + A(.45, .8, .1) * wipe), A(0, .1, -1) * sleep + A(0, -1, 0) * (1 - sleep))
    hang = A(.40, .665, .31) + A(.003 * br, .003 * br, 0) + A(0, .07, .02) * jerk; limb(R, T, ARM('Left'), hang * sleep + on(1) * (1 - sleep), A(.8, -.4, -.3), None); hand(R, T, 'Left', un(A(.05, -.75, .75) * sleep + A(-.05, -.25, 1) * (1 - sleep)), A(0, -1, 0))
    return R, T[h]
def save(name, D, f, once=0, **more):
    n = int(round(D * FPS)); L = [f(i / FPS) for i in range(n + 1)]; RR, TT = np.array([a for a, _ in L]), np.array([b for _, b in L])
    for i in range(1, n + 1): RR[i] *= np.where((RR[i] * RR[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    W, X = g.fk(RR[:1], np.where(np.arange(len(g.T))[None, :, None] == h, TT[:1, None], g.T[None])); print(name, n + 1, {k: X[0, I[k]].round(2).tolist() for k in ('Hips', 'Head', 'LeftFoot', 'LeftLeg', 'LeftHand', 'RightHand')})
    json.dump({'name': name, 'fps': FPS, 'frames': n + 1, **({'once': 1} if once else {}), **more, 'hips': [round(float(v), 4) for v in TT.ravel()], 'tr': {x: [round(float(v), 4) for v in RR[:, i].ravel()] for i, x in enumerate(g.names) if x.startswith('mixamorig')}}, open(os.path.join(OUT, name + '.json'), 'w'), separators=(',', ':'))
# in: a long pull, out: slower, with a little shake where he rattles
def breath(t): u = (t / BREATH) % 1; return sm(u, 0, .38) * (1 - sm(u, .46, .95)) + .05 * s(t * 2 * np.pi * 44 / BREATH) * sm(u, .10, .2) * (1 - sm(u, .30, .38))
save('doze', BREATH, lambda t: pose(1, breath(t)), breath=[round(float(breath(i / FPS)), 3) for i in range(int(BREATH * FPS) + 1)])
def stir(t): j = np.exp(-t * 5) * s(min(1, t * 9) * np.pi / 2) ; w = sm(t, .45, .8) * (1 - sm(t, 1.5, 1.95)); r = sm(t, .05, .3) * (1 - sm(t, 1.8, 2.7)); return pose(1, breath(0) * 0 + .6 * r, j, w, (-7 * r, -10 * r + 7 * s(t * 9) * w, 12 * r))
save('stir', 3.0, stir, 1)
save('glare', BREATH, lambda t: pose(1, .25 + .5 * breath(t), 0, 0, (3, -4, 17)))
save('sit', BREATH, lambda t: pose(0, .5 * breath(t)))
