"""python3 -B moves.py <old man's glb> <his glb with run, from santa/clips.py run=Standard_Run:loop> -> moves.json: everything Walter does that the people's clips do not have. Played by sleeper.js.
Lying clips are made in the axes of the couch (tidy.js: seat .47 high, front edge z .49, his head at +x on the cushion, back rest at z -.14): the clip carries him, his root stays in the middle of the couch on the floor. `rise` ends standing at STAND in front of it, in the first picture of his clip `hips`.
lie (loop): on his back, ankles crossed on the armrest, one arm hanging down, the other hand on his newspaper. smack (once): the snoring stops, he scratches his nose. roll (once) lie -> side. side (loop). peek (loop): one eye, head up. settle (once) side -> lie. rise (once) side -> standing: feet to the floor, push off with the arms, weight over the feet, up.
run (loop), slap, throw: on his feet, on top of his own clips. In his right fist the newspaper: along the thumb. Nothing turns a Shoulder joint."""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../pieces/corner/santa'))
from pose import *
Q = Pose(sys.argv[1]); g, I, fk, turn, limb = Q.g, Q.I, Q.fk, Q.turn, Q.limb; FPS = 30; H = I['Hips']; A = lambda *x: np.array(x, float); rest, T0 = g.R.copy(), g.T.copy(); W0, P0 = fk(rest, T0); pq = W0[g.par[H]]
ARM = lambda s: [s + 'Arm', s + 'ForeArm', s + 'Hand']; LEG = lambda s: [s + 'UpLeg', s + 'Leg', s + 'Foot']; FIST = Q.first('fist', 1.2)[0]; EASY = Q.first('hips')[0]; HIPS, HT = Q.first('hips'); OUT = {}
rv = lambda x, y, z: rotvec(np.radians(A(x, y, z))[None])[0]
def frame(x, y, z):
    from scipy.spatial.transform import Rotation; return Rotation.from_matrix(np.stack([x, y, z], 1)).as_quat()
def hand_q(f, palm): f = un(f); p = un(palm - f * (palm @ f)); return frame(np.cross(f, -p), f, -p)
def fingers(R, s, src, k=1.):
    for n in I:
        if n.startswith(s + 'Hand') and n != s + 'Hand': R[I[n]] = mix(rest[I[n]], src[I[n]], k)
# one pose in numbers. q = turn of the hips in the world, p = their place, spine = bend forward, side, twist (degrees, over three joints), head = nod, turn, tilt; feet = place of the ankle, turn of the foot from standing (degrees), where the knee points; hands = place of the wrist, fingers, palm, where the elbow points, fist 0..1
def solve(D):
    R, T = rest.copy(), T0.copy(); R[H] = qmul(qinv(pq), qmul(D['q'], W0[H])); T[H] = T0[H] + qrot(qinv(pq), D['p'] - P0[H])
    up = D['q']; ax = [qrot(up, v) for v in np.eye(3)]
    def bend(n, x, y, z):
        W, _ = fk(R, T); j = I[n]; r = qmul(rotvec(np.radians(x) * ax[0][None])[0], qmul(rotvec(np.radians(y) * ax[1][None])[0], rotvec(np.radians(z) * ax[2][None])[0])); R[j] = qmul(qinv(W[g.par[j]]), qmul(r, W[j]))
    for n, k in (('Spine', .3), ('Spine1', .35), ('Spine2', .35)): bend(n, *(D['spine'] * k))
    bend('Neck', *(D['head'] * .45)); bend('Head', *(D['head'] * .55))
    for s in ('Left', 'Right'):
        at, tw, pole = D[s + 'F']; limb(R, T, LEG(s), at, pole, qmul(tw, W0[I[s + 'Foot']])); at, f, palm, pole, fist = D[s + 'H']; W, X = fk(R, T); limb(R, T, ARM(s), at, pole, hand_q(f, palm)); fingers(R, s, FIST if fist > .5 else EASY, 1. if fist > .5 else .7)
    return R, T
def blend(a, b, k):
    o = {}
    for n in a:
        if n == 'q': o[n] = mix(a[n], b[n], k)
        elif isinstance(a[n], tuple): o[n] = tuple(mix(x, y, k) if isinstance(x, np.ndarray) and len(x) == 4 else x * (1 - k) + y * k for x, y in zip(a[n], b[n]))
        else: o[n] = a[n] * (1 - k) + b[n] * k
    return o
def save(name, D, f, once=0, **more):
    n = int(round(D * FPS)); L = [f(i / FPS) for i in range(n + 1)]; RR, TT = np.array([a for a, _ in L]), np.array([b[H] for _, b in L])
    for i in range(1, n + 1): RR[i] *= np.where((RR[i] * RR[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    # only joints that move away from the rest pose
    tr = {x: [round(float(v), 4) for v in RR[:, i].ravel()] for i, x in enumerate(g.names) if x.startswith('mixamorig')}
    for k in tr:
        q = np.array(tr[k]).reshape(-1, 4)
        if np.abs(q - q[0]).max() < 2e-4: tr[k] = tr[k][:4]
    OUT[name] = {'fps': FPS, 'frames': n + 1, **({'once': 1} if once else {}), **more, 'hips': [round(float(v), 4) for v in TT.ravel()], 'tr': tr}; W, X = fk(RR[-1], np.where(np.arange(len(T0))[:, None] == H, TT[-1], T0)); print(name, n + 1, {k: X[I[k]].round(2).tolist() for k in ('Hips', 'Head', 'LeftFoot', 'RightFoot', 'LeftHand', 'RightHand')})
# ---- on the couch. LIE: his up = +x (head on the cushion), his front = up, his left side = towards the room
BACK = frame(A(0, 0, 1), A(1, 0, 0), A(0, 1, 0)); ROLL = lambda d: qmul(rv(d, 0, 0), BACK); q = lambda *x: rv(*x)
flat = lambda twist=0: qmul(rv(twist, 0, 0), BACK)
def lie(br=0., nose=0., stir=0.):
    wr = A(.46, .815 + .018 * br, .12); face = A(.72, .97, .18)
    return {'q': qmul(rv(0, 0, 4), BACK), 'p': A(.12, .60, .15), 'spine': A(-4 + 2 * br + 5 * stir, 0, 2.), 'head': A(26 + 3 * stir - 2 * br, 22 - 14 * stir, 0),
      'LeftF': (A(-.55, .55, .20), qmul(rv(0, 12, 0), BACK), A(.1, 1, .25)), 'RightF': (A(-.53, .645, .12), qmul(rv(0, -14, 0), BACK), A(.1, 1, .1)),
      'LeftH': (A(.58, .30 + .01 * br + .08 * stir, .66), A(-.10, -1, .06), A(0, 0, -1), A(.4, .1, 1), 0.), 'RightH': (wr * (1 - nose) + face * nose, un(A(-.35, -.10, .9) * (1 - nose) + A(.35, .3, .3) * nose), un(A(.1, -1, -.1) * (1 - nose) + A(.2, -1, -.2) * nose), A(-.3, .6, -.9), 0.)}
def side(br=0., look=0.):
    return {'q': qmul(rv(74, 0, 0), qmul(rv(0, 0, 3), BACK)), 'p': A(.10, .60, .11), 'spine': A(20 - 2 * br - 6 * look, 0, 3 + 13 * look), 'head': A(12 - 8 * look, 6 * look, 8 + 26 * look),
      'LeftF': (A(-.40, .56, .26), flat(70), A(.35, .1, 1)), 'RightF': (A(-.44, .66, .20), flat(70), A(.35, .35, 1)),
      'LeftH': (A(.78, .54, .42), A(.75, .05, -.45), A(-.2, 1, .1), A(-.5, -.4, 1), 0.), 'RightH': (A(.46, .60 + .012 * br, .43), A(.9, -.25, .25), A(-.1, -1, -.2), A(-.6, .7, .7), 0.)}
air = lambda t, D: (lambda u: sm(u, 0, .38) * (1 - sm(u, .46, .95)) + .05 * np.sin(t * 2 * np.pi * 44 / D) * sm(u, .1, .2) * (1 - sm(u, .30, .38)))((t / D) % 1)
BR = 4.4; save('lie', BR, lambda t: solve(lie(air(t, BR))), breath=[round(float(air(i / FPS, BR)), 3) for i in range(int(BR * FPS) + 1)])
save('smack', 2.6, lambda t: solve(lie(.3 * sm(t, 0, .2) * (1 - sm(t, 2, 2.6)), sm(t, .35, .8) * (1 - sm(t, 1.6, 2.2)) * (1 + .03 * np.sin(t * 22)), sm(t, 0, .12) * (1 - sm(t, 1.6, 2.5)))), 1)
save('side', BR, lambda t: solve(side(.8 * air(t, BR)))); save('peek', BR, lambda t: solve(side(.4 * air(t, BR), 1)))
# between two poses every part starts at its own moment: hips first, then the arm that hangs, then the legs
def over(a, b, t, D, lead):
    o = blend(a, b, sm(t, 0, D))
    for n, (u, v) in lead.items():
        k = sm(t, u * D, v * D); o[n] = blend({n: a[n]}, {n: b[n]}, k)[n]
    return o
def lifted(o, t, a, b, h, n='RightF'): k = np.sin(np.pi * np.clip((t - a) / (b - a), 0, 1)); o[n] = (o[n][0] + A(0, h, .02) * k, *o[n][1:]); return o
def roll(t, D=1.7): o = over(lie(), side(), t, D, {'head': (.0, .6), 'LeftH': (0, .7), 'RightF': (.1, .8), 'LeftF': (.2, 1.), 'RightH': (.2, 1.)}); return lifted(lifted(o, t, .1 * D, .8 * D, .10), t, 0, .7 * D, .10, 'LeftH')
save('roll', 1.7, lambda t: solve(roll(t)), 1); save('settle', 1.9, lambda t: solve(roll(1.7 * (1 - t / 1.9))), 1)
# ---- up. ankle height standing
Fh = P0[I['LeftFoot']][1]; HW, HX = fk(HIPS, HT); STAND = A(.05, 0, 1.02); up = qmul(HW[H], qinv(W0[H])); FL = qmul(HW[I['LeftFoot']], qinv(W0[I['LeftFoot']])); FR = qmul(HW[I['RightFoot']], qinv(W0[I['RightFoot']])); lf, rf = HX[I['LeftFoot']] + STAND, HX[I['RightFoot']] + STAND
G = lambda s: (HX[I[s + 'Hand']] + STAND, qrot(HW[I[s + 'Hand']], A(0, 1, 0)), -qrot(HW[I[s + 'Hand']], A(0, 0, 1)), un(HX[I[s + 'ForeArm']] - (HX[I[s + 'Arm']] + HX[I[s + 'Hand']]) / 2), 0.)
sit = {'q': q(-6, 0, 0), 'p': A(.05, .60, .22), 'spine': A(20, 0, 0), 'head': A(-10, 0, 0), 'LeftF': (lf, FL, A(.2, .2, 1)), 'RightF': (rf, FR, A(-.2, .2, 1)), 'LeftH': (A(.42, .50, .36), A(.3, -.25, 1), A(0, -1, -.2), A(.8, .3, -.6), 0.), 'RightH': (A(-.32, .50, .36), A(-.3, -.25, 1), A(0, -1, -.2), A(-.8, .3, -.6), 0.)}
lean = {**sit, 'q': q(24, 0, 0), 'p': A(.05, .66, .44), 'spine': A(30, 0, 0), 'head': A(-34, 0, 0)}
half = {**lean, 'q': q(30, 0, 0), 'p': A(.05, .72, .72), 'spine': A(26, 0, 0), 'head': A(-32, 0, 0), 'LeftH': (A(.24, .66, 1.0), A(-.1, -.5, 1), A(0, -1, -.4), A(.9, .3, -.3), 0.), 'RightH': (A(-.14, .66, 1.0), A(.1, -.5, 1), A(0, -1, -.4), A(-.9, .3, -.3), 0.)}
stand = {'q': up, 'p': HX[H] + STAND, 'spine': A(6, 0, 0), 'head': A(0, 0, 0), 'LeftF': (lf, FL, A(.12, .1, 1)), 'RightF': (rf, FR, A(-.12, .1, 1)), 'LeftH': G('Left'), 'RightH': G('Right')}
def rise(t):
    s0 = side(.2, 1)
    if t < .75:
        o = over(s0, sit, t, .75, {'LeftF': (.0, .75), 'RightF': (.08, .85), 'LeftH': (0, .45), 'RightH': (.3, 1.), 'head': (0, .6)}); o = lifted(lifted(o, t, 0, .56, .16, 'LeftF'), t, .06, .64, .18); o['q'] = mix(s0['q'], sit['q'], sm(t, .05, .75)); o['p'] = o['p'] + A(0, .06, .10) * np.sin(np.pi * sm(t, 0, .75)); return solve(o)
    if t < 1.0: return solve(blend(sit, lean, sm(t, .75, 1.02)))
    if t < 1.25: return solve(blend(blend(sit, lean, sm(t, .75, 1.02)), half, sm(t, .97, 1.27)))
    R, T = solve(blend(half, stand, sm(t, 1.24, 1.75))); k = sm(t, 1.45, 1.75); TT = HT.copy(); TT[H] = HT[H] + qrot(qinv(pq), STAND); return mix(R, HIPS, k), T * (1 - k) + TT * k
save('rise', 1.75, rise, 1, stand=[round(float(v), 3) for v in STAND], seen=[0, .75, 1.0, 1.25, 1.75])
# ---- on his feet
def arm(R, T, s, at, f, stick, pole, fist=1):
    f = un(A(*f)); stick = un(A(*stick) - f * (A(*stick) @ f)); limb(R, T, ARM(s), A(*at), A(*pole), hand_q(f, np.cross(stick, f) if s == 'Right' else np.cross(f, stick))); fingers(R, s, FIST if fist else EASY)
def keys(t, K):
    for a, b in zip(K, K[1:]):
        if t <= b[0]: k = sm(t, a[0], b[0]); return [np.array(x, float) * (1 - k) + np.array(y, float) * k for x, y in zip(a[1:], b[1:])]
    return [np.array(x, float) for x in K[-1][1:]]
G2 = Glb(sys.argv[2]); ts, RR, TR = G2.sample('run'); assert G2.names == g.names
def run(t):
    k = min(len(ts) - 1, int(round(t / ts[-1] * (len(ts) - 1)))); R, T = RR[k].copy(), TR[k].copy(); a = 2 * np.pi * t / ts[-1]; turn(R, T, 'Spine1', 6); turn(R, T, 'Neck', -5); turn(R, T, 'Head', -5); W, X = fk(R, T); c = X[I['RightArm']]
    arm(R, T, 'Right', c + A(-.12, .27 + .035 * np.sin(2 * a), .16 + .05 * np.sin(2 * a + .6)), (.15, .75, .55), (.1, .9, -.75), (-1, -.1, -.2)); fingers(R, 'Left', FIST); return R, T
save('run', ts[-1], run)
# the slap: over his head, down on whatever is there, and back. hit = when it lands
def slap(t):
    R, T = HIPS.copy(), HT.copy(); b, = keys(t, [(0, 0), (.20, -9), (.33, 26), (.48, 22), (.8, 0)]); w, = keys(t, [(0, 0), (.2, -22), (.33, 24), (.8, 0)]); T[H] = T[H] + qrot(qinv(pq), A(0, -.03 * sm(t, .2, .33) * (1 - sm(t, .5, .8)), .07 * sm(t, .15, .33) * (1 - sm(t, .5, .8)))); W1, X1 = fk(HIPS, HT)
    for s in ('Left', 'Right'): limb(R, T, LEG(s), X1[I[s + 'Foot']], A(.1 if s == 'Left' else -.1, .1, 1), W1[I[s + 'Foot']])
    for n, k in (('Spine', .3), ('Spine1', .35), ('Spine2', .35)): turn(R, T, n, b * k, w * k)
    turn(R, T, 'Head', -b * .7, -w * .7); at, f, st, po = keys(t, [(0, (-.30, 1.02, .22), (-.1, .2, 1), (.1, 1, .1), (-1, -.3, -.4)), (.20, (-.28, 1.66, -.02), (.1, .8, -.3), (.1, .1, -1), (-1, .1, .2)), (.33, (-.10, 1.22, .52), (.05, -.45, .9), (.05, .5, .9), (-1, -.3, 0)), (.45, (-.06, 1.02, .47), (.05, -.8, .6), (.05, .1, 1), (-1, -.3, -.1)), (.8, (-.30, 1.02, .22), (-.1, .2, 1), (.1, 1, .1), (-1, -.3, -.4))]); arm(R, T, 'Right', at, f, st, po); return R, T
save('slap', .8, slap, 1, hit=.32)
# the slipper: out of the pocket of his robe, back behind his ear, gone. take, off = when he has it, when it leaves his hand
def throw(t):
    R, T = HIPS.copy(), HT.copy(); b, w = keys(t, [(0, 0, 0), (.35, 7, -8), (.72, -10, -34), (.92, 20, 26), (1.4, 0, 0)]); W1, X1 = fk(HIPS, HT); T[H] = T[H] + qrot(qinv(pq), A(0, -.02, .08) * sm(t, .7, .92) * (1 - sm(t, 1.05, 1.4)))
    for s in ('Left', 'Right'): limb(R, T, LEG(s), X1[I[s + 'Foot']], A(.1 if s == 'Left' else -.1, .1, 1), W1[I[s + 'Foot']])
    for n, k in (('Spine', .3), ('Spine1', .35), ('Spine2', .35)): turn(R, T, n, b * k, w * k)
    turn(R, T, 'Head', -b * .7 + 6 * sm(t, .1, .3) * (1 - sm(t, .4, .6)), -w * .8); at, f, st, po = keys(t, [(0, (-.30, .95, .20), (-.1, -.2, 1), (.1, 1, .1), (-1, -.3, -.4)), (.32, (-.23, .80, .12), (.15, -1, .1), (.1, .1, 1), (-1, .1, -.5)), (.42, (-.23, .82, .14), (.15, -1, .1), (.1, .1, 1), (-1, .1, -.5)), (.72, (-.38, 1.50, -.16), (.1, .9, -.3), (.1, .3, -1), (-1, -.1, .1)), (.92, (-.10, 1.36, .52), (.1, .1, 1), (.1, 1, -.1), (-1, -.1, 0)), (1.08, (.02, 1.02, .42), (.4, -.8, .6), (.1, .3, 1), (-1, -.1, 0)), (1.4, (-.30, .95, .20), (-.1, -.2, 1), (.1, 1, .1), (-1, -.3, -.4))]); arm(R, T, 'Right', at, f, st, po); return R, T
save('throw', 1.4, throw, 1, take=.36, off=.88)
json.dump(OUT, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'moves.json'), 'w'), separators=(',', ':'))
