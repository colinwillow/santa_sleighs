"""python3 -B arcade.py <glb with the clip rest (the elf: calm)> <folder with wound.json> -> k_hook.json, k_back.json, k_spin.json, k_belly.json, k_haymaker.json (fists), c_*.json (cane, bell), a_*.json (in the air), g_*.json (a gun, on the ground and in the air) for arcade.js.
The arcade style shows POSES, not a movement (Colin, Dec 25): eight pictures a blow. 0 START, 1 the same, a little further; 2 and 3 on the way (smear); 4 CONTACT; 5 the same, further still; 6 springing back; 7 READY for whatever comes (fists up: fists and gloves only).
With a weapon ten pictures and no fists up (Colin, Dec 26): 0, 1 = the ready pose of that weapon or the end of the blow before it; 7 it runs out low, 8 a step catches him, 9 it hangs, as he stands and walks. r_*.json: the ready poses held, 25 pictures: he coils (0 to 12) and trembles (12 to 24, round and round).
Drawn by hand after his clips (Right_Hook, Mutant_Punch, the backhand spin, the belly), everything pushed further: shoulders, hips, belly. Sizes in heights of the hips, so the elf's come out as his own."""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from pose import *
Q = Pose(sys.argv[1]); g, I, fk, turn, limb = Q.g, Q.I, Q.fk, Q.turn, Q.limb; OUT = sys.argv[2]; h = I['Hips']; R0, T0 = Q.first('rest' if 'rest' in g.clips() else 'calm'); W0, P0 = fk(R0, T0); pq = W0[g.par[h]]; Z = P0[h][1] / .78
A = lambda *x: np.array(x, float) * Z; ARM = lambda s: (s + 'Arm', s + 'ForeArm', s + 'Hand'); LEG = lambda s: (s + 'UpLeg', s + 'Leg', s + 'Foot'); SPINE = ('Spine', 'Spine1', 'Spine2')
# his closed fist as blows.py made it
_w = json.load(open(os.path.join(OUT, 'wound.json')))['tr']; FIST = {I[k]: np.array(v[:4]) for k, v in _w.items() if k in I}
FR = [(I[k], I[k.replace('Right', 'Left')]) for k in I if 'RightHand' in k and k != 'RightHand' and I[k] in FIST and k.replace('Right', 'Left') in I]
Y = lambda a: rotvec(np.radians(np.array([[0, a, 0]], float)))[0]
ARMS = sum(np.linalg.norm(P0[I['Right' + a]] - P0[I['Right' + b]]) for a, b in (('Arm', 'ForeArm'), ('ForeArm', 'Hand'))) / Z / .829
def put(hips=(0, 0, 0), tilt=0, roll=0, yaw=0, twist=0, spine=0, neck=0, L=(.24, -.40, .04), R=(.24, -.40, .04), l=(0, 0, 0), r=(0, 0, 0), toe=(0, 0), out=(0, 0), whirl=0, face=0, low=0, far=0, bend=None, C=None, both=0, D=None):
    """x = to his left, y up, z the way he strikes. hips: moved by; tilt, spine (each of three), neck: degrees forward; roll: to his left; yaw: of the hips, twist: of the chest on top of that (all to his left).
    L, R = the fists, from their shoulders (x outwards); l, r = the feet, from where they stand (x outwards); toe: degrees on tiptoe; out: feet turned outwards; whirl: the whole pose turned; face: the head turned back; low: elbows down.
    C = which way the thing in his right fist points (cane, bell, gun): forearm and wrist turn as far as they go; both: the left hand on it as well, so far up the handle (below 0: down at its end, the arm then goes round before his belly). D = C for a second thing, in his left fist. far: 1 = the fists as far out as HIS arms are long (the elf's are longer for his size), 0 = as drawn for Santa. bend: how far his wrists may give for C and D, in degrees"""
    q, T = R0.copy(), T0.copy(); T[h] = T0[h] + qrot(qinv(pq), A(*hips)); turn(q, T, 'Hips', tilt, yaw, roll)
    for n in SPINE: turn(q, T, n, spine, twist / 3, roll / 4)
    m = 1 + (ARMS - 1) * far; L, R = [v * m for v in L], [v * m for v in R]
    turn(q, T, 'Neck', neck, face / 2); turn(q, T, 'Head', neck, face / 2)
    for k, (s, x, H, f) in enumerate((('Left', 1, L, l), ('Right', -1, R, r))):
        end = qmul(Y(out[k] * x), qmul(rotvec(np.radians(np.array([[toe[k], 0, 0]], float)))[0], W0[I[s + 'Foot']])); limb(q, T, LEG(s), P0[I[s + 'Foot']] + A(f[0] * x, f[1], f[2]), A(.3 * x, 0, 1), end)
        W, X = fk(q, T); reach(q, T, s, X[I[s + 'Arm']] + A(H[0] * x, H[1], H[2]), A((.8 - .45 * low) * x, -.15 - .7 * low, -.6), C if x < 0 else D, bend)
    if both > 0: W, X = fk(q, T); limb(q, T, ARM('Left'), X[I['RightHand']] + un(qrot(W[I['RightHand']], U)) * both * Z, A(.9, -.2, -.3), None); neutral(q, T, 'Left'); aim(q, T, un(qrot(W[I['RightHand']], U)), 'Left', bend)
    # down at its end: his palm is on it, thumb the way the thing points
    if both < 0:
        W, X = fk(q, T); r, w = I['weapon_root_right'], I['LeftHand']; way = un(qrot(W[I['RightHand']], U)); at = X[r] + way * both * Z; hold = qrot(qinv(W0[w]), P0[I['weapon_root_left']] - P0[w])
        for _ in range(4): W, X = fk(q, T); limb(q, T, ARM('Left'), at - qrot(W[w], hold), A(.6, -.4, .8), None); neutral(q, T, 'Left'); aim(q, T, way, 'Left', bend)
    for j, i in FR: q[j] = FIST[j]; q[i] = FIST[j] * np.array([1, -1, -1, 1])
    if whirl: W, _ = fk(q, T); q[h] = qmul(qinv(pq), qmul(Y(whirl), W[h])); T[h] = qrot(qinv(pq), qrot(Y(whirl), qrot(pq, T[h])))
    return q, T[h]
# the thing's own way in his hand, and how far a wrist bends
W1, P1 = W0, P0; U = un(qrot(qinv(W1[I['RightHand']]), P1[I['weapon_tip_2']] - P1[I['weapon_root_right']])); BEND = 40; ROLL = 1.4
# in Santa's fist it lies leaning back at his elbow: for the blows it is tipped towards the knuckles until his wrist can stay straight (hold.js, TIP, does the same with the thing itself)
_k = un(qrot(qinv(W1[I['RightHand']]), P1[I['RightHandMiddle1']] - P1[I['RightHand']])); _n = np.cross(U, _k); _a = max(0, np.arctan2(np.linalg.norm(_n), U @ _k) - np.radians(78)); U = un(qrot(rotvec((un(_n) * _a)[None])[0], U))
# the hand straight on the forearm and not turned round it at all, thumb side where the hinge of the elbow has it: rig.js R.check() counts the twist from here. So a limit on ROLL is a limit on a real forearm
def neutral(q, T, s):
    a, e, w = I[s + 'Arm'], I[s + 'ForeArm'], I[s + 'Hand']; W, X = fk(q, T); mat = lambda r: np.stack([qrot(r, v) for v in np.eye(3)], 1); D = lambda j: mat(W[j]) @ Q.rest(j)[0].T; sq = lambda v, d: un(v - d * (v @ d))
    p = lambda n: Q.rest(I[s + n])[1]; d0 = un(p('ForeArm') - p('Arm')); w0 = un(p('HandMiddle1') - p('Hand')); u0 = sq(p('HandIndex1') - p('HandPinky1'), w0); u, d = un(X[e] - X[a]), un(X[w] - X[e])
    y = sq(np.cross(np.cross(u, D(a) @ sq(np.array([0, 0, 1.]), d0)), d), d); base = lambda x, v: np.stack([x, v, np.cross(x, v)], 1); m = base(d, y) @ base(w0, u0).T @ Q.rest(w)[0]; q[w] = qmul(qinv(W[e]), quat(m))
def aim(q, T, C, s='Right', bend=None, ROLL=ROLL):
    V = U if s == 'Right' else U * np.array([-1, 1, 1]); e, w = I[s + 'ForeArm'], I[s + 'Hand']; W, X = fk(q, T); f = un(X[w] - X[e]); c, C = un(qrot(W[w], V)), un(C); flat = lambda v: un(v - f * (v @ f)); a, b = flat(c), flat(C); t = np.clip(np.arctan2(np.cross(a, b) @ f, a @ b), -ROLL, ROLL)
    q[e] = qmul(qinv(W[g.par[e]]), qmul(rotvec((f * t * .55)[None])[0], W[e])); W1 = qmul(rotvec((f * t)[None])[0], W[w]); c = un(qrot(W1, V)); n = np.cross(c, C); a = np.arctan2(np.linalg.norm(n), c @ C); n = un(n + 1e-9); n = n - f * (n @ f); W1 = qmul(rotvec((n * min(a, np.radians(bend or BEND)))[None])[0], W1); W, _ = fk(q, T); q[w] = qmul(qinv(W[e]), W1)
# a hand to its place. With a thing in it the elbow swings round (never to the wrong side of him) until the forearm need not turn further than a forearm turns: like a real arm it does the rest from the shoulder
def reach(q, T, s, goal, pole, C=None, bend=None):
    global fk
    k = 1 if s == 'Left' else -1; a, e, w = I[s + 'Arm'], I[s + 'ForeArm'], I[s + 'Hand']; S2 = I['Spine2']; slow = fk; Wb, Xb = fk(q, T); own = {j: qrot(qinv(Wb[g.par[j]]), Xb[j] - Xb[g.par[j]]) for j in (a, e, w)}
    # only this arm moves here: the rest of him need not be worked out again each time
    def quick(R, T):
        W, X = Wb.copy(), Xb.copy()
        for j in (a, e, w): p = g.par[j]; X[j] = X[p] + qrot(W[p], own[j]); W[j] = qmul(W[p], R[j])
        return W, X
    fk = Q.fk = quick
    try: swivel(q, T, s, goal, pole, C, bend, k, a, e, S2)
    finally: fk = slow; Q.fk = slow
def swivel(q, T, s, goal, pole, C, bend, k, a, e, S2):
    def side(X): W, _ = fk(q, T); M = qmul(W[S2], qinv(W0[S2])); v = un(goal - X[a]); p = qrot(M, np.array([.62 * k, -.58, -.52])); el = X[e] - X[a]; f = lambda u: un(u - v * (u @ v)); return np.degrees(np.arccos(np.clip(f(p) @ f(el), -1, 1)))
    if C is None:
        limb(q, T, ARM(s), goal, pole, None); return
    # 130 at the most (R.check() says up to 131): with a hard 90 the weapons point 37 degrees off on average instead of 15, and the ready poses are gone
    q0 = q.copy(); _, X = fk(q, T); v = un(goal - X[a]); best = None
    for deg in range(-90, 91, 15):
      for roll in (70, 90, 110, 130):
        q[:] = q0; limb(q, T, ARM(s), goal, qrot(rotvec((v * np.radians(deg))[None])[0], pole), None); _, X = fk(q, T); sd = side(X); neutral(q, T, s); aim(q, T, C, s, bend, np.radians(roll)); W, _ = fk(q, T); off = np.degrees(np.arccos(np.clip(un(qrot(W[I[s + 'Hand']], U if k < 0 else U * np.array([-1, 1, 1]))) @ un(C), -1, 1))); cost = off + .2 * (roll - 70) + .12 * abs(deg) + 3 * max(0, sd - 70)
        if best is None or cost < best[0]: best = cost, q.copy()
    q[:] = best[1]
def save(name, K, fps=30):
    RR, TT = [np.array(v) for v in zip(*[put(**k) for k in K])]
    for i in range(1, len(RR)): RR[i] *= np.where((RR[i] * RR[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    json.dump({'fps': fps, 'frames': len(RR), 'hips': [round(float(v), 4) for v in TT.ravel()], 'tr': {n: [round(float(v), 4) for v in RR[:, i].ravel()] for i, n in enumerate(g.names) if n.startswith('mixamorig')}}, open(os.path.join(OUT, name + '.json'), 'w'), separators=(',', ':'))
    W, X = fk(RR[4], np.where(np.arange(len(T0))[:, None] == h, TT[4], T0)); print(name, 'fists at the contact, metres in front of him: L %.2f R %.2f, up L %.2f R %.2f' % (X[I['LeftHand']][2], X[I['RightHand']][2], X[I['LeftHand']][1], X[I['RightHand']][1]), *(['pitch of the forearms %d %d' % tuple(np.degrees(np.arcsin(un(X[I[a + 'Hand']] - X[I[a + 'ForeArm']])[1])) for a in ('Left', 'Right'))] if name[0] == 'b' else []))
d = lambda a, **k: {**a, **k}
# after every blow he may stand like this for a moment: low, wide, fists up, belly first
READY = dict(hips=(0, -.12, .02), tilt=6, yaw=-14, spine=3, neck=-7, L=(.14, .02, .34), R=(.20, -.06, .24), l=(.08, 0, .16), r=(.10, 0, -.16), toe=(0, 14), low=1)
# HOOK: the right fist far out and back, chest turned away, weight on the back leg -> across to his left with everything behind it
a = dict(hips=(-.06, -.17, -.14), tilt=2, roll=-9, yaw=-34, twist=-46, spine=-3, neck=-3, face=52, L=(.10, .06, .40), R=(.50, .20, -.16), l=(.06, 0, .22), r=(.12, 0, -.16), toe=(0, 6))
c = dict(hips=(.05, -.18, .26), tilt=20, roll=7, yaw=30, twist=46, spine=6, neck=-12, face=-52, L=(.54, -.12, -.20), R=(-.20, .04, .58), l=(.08, 0, .52), r=(.14, 0, -.40), toe=(0, 46), out=(8, 0))
save('k_hook', [a, d(a, hips=(-.08, -.19, -.17), twist=-52, R=(.50, .24, -.20)), dict(hips=(-.02, -.10, .10), tilt=26, roll=-4, yaw=-10, twist=-14, spine=6, neck=-10, face=12, L=(.30, -.05, .20), R=(.56, .10, .10), l=(.05, .10, .40), r=(.10, .02, -.42), toe=(0, 60)), d(c, hips=(.02, -.14, .20), twist=22, yaw=14, face=-24, R=(.16, .08, .58)),
  c, d(c, hips=(.07, -.19, .28), twist=54, R=(-.26, .02, .55)), d(c, hips=(.02, -.15, .14), tilt=10, yaw=14, twist=26, face=-30, spine=3, neck=-7, L=(.28, -.06, .14), R=(-.06, -.02, .42), low=.7, l=(.08, 0, .34), r=(.12, 0, -.26), toe=(0, 26)), READY])
# BACKHAND: out of the end of the hook: the fist at his left shoulder, chest turned to the left -> flung out to the right, chest wide open
a = dict(hips=(.08, -.19, -.08), tilt=8, roll=10, yaw=34, twist=44, spine=6, neck=-6, face=-52, L=(.36, -.26, -.20), R=(-.40, .14, .26), l=(.12, 0, .06), r=(.10, 0, -.04), toe=(6, 10))
c = dict(hips=(-.05, -.12, .22), tilt=2, roll=-9, yaw=-26, twist=-26, spine=-7, neck=4, face=34, L=(.46, -.16, -.26), R=(.58, .10, .24), l=(.10, 0, -.34), r=(.12, 0, .46), toe=(44, 0), out=(0, 10))
save('k_back', [a, d(a, hips=(.10, -.21, -.10), twist=50, R=(-.44, .16, .22)), dict(hips=(.03, -.10, .08), tilt=14, roll=4, yaw=10, twist=14, spine=2, neck=-6, face=-14, L=(.44, -.14, -.08), R=(-.10, .16, .52), l=(.10, .02, -.34), r=(.08, .10, .34), toe=(56, 0)), d(c, hips=(-.02, -.11, .18), yaw=-16, twist=-14, face=16, R=(.40, .14, .46)),
  c, d(c, hips=(-.06, -.12, .23), twist=-38, roll=-12, R=(.62, .12, .02)), d(c, hips=(-.02, -.13, .12), yaw=-22, twist=-18, spine=-1, neck=-1, face=28, L=(.30, -.06, .10), R=(.36, .06, .32), low=.7, l=(.10, 0, -.18), r=(.10, 0, .28), toe=(24, 0)), READY])
# SPIN: curled up low, both fists wrapped round him to the left -> once round to the right, arms like a merry-go-round, one leg in the air
a = dict(hips=(.04, -.27, -.04), tilt=20, roll=4, yaw=30, twist=52, spine=9, neck=-10, face=-60, L=(.26, -.10, -.30), R=(-.40, -.06, .22), l=(.14, 0, .04), r=(.12, 0, -.02), toe=(0, 20))
c = dict(hips=(0, -.07, .20), tilt=6, roll=-12, yaw=-30, twist=-22, spine=-3, neck=0, face=40, L=(.58, .10, -.06), R=(.48, .10, .34), l=(.42, .34, -.26), r=(.02, 0, .14), toe=(40, 0), out=(20, 10))
w = d(c, roll=-6, yaw=-10, twist=-20, L=(.56, .06, .12), R=(.56, .06, .12), l=(.22, .22, -.22))
save('k_spin', [a, d(a, hips=(.05, -.29, -.05), twist=60), d(w, whirl=-110), d(w, whirl=-235), d(c, whirl=-360), d(c, whirl=-378, roll=-15, L=(.58, .16, -.08)), d(c, whirl=-360, hips=(0, -.12, .10), roll=-3, twist=-10, yaw=-20, L=(.40, -.04, .14), R=(.36, -.02, .30), low=.7, l=(.18, .04, -.10), toe=(20, 0)), d(READY, whirl=-360)])
# BELLY: bent over it, arms far back -> belly first through the air, arms and legs behind
a = dict(hips=(0, -.22, -.24), tilt=34, spine=8, neck=-22, L=(.44, .06, -.34), R=(.44, .06, -.34), l=(.12, 0, .06), r=(.12, 0, -.08), toe=(0, 0))
c = dict(hips=(0, .13, .44), tilt=-24, spine=-10, neck=15, L=(.54, .28, -.20), R=(.54, .28, -.20), l=(.16, .20, -.02), r=(.16, .12, -.16), toe=(58, 62), out=(16, 16))
save('k_belly', [a, d(a, hips=(0, -.25, -.28), tilt=38, L=(.44, .12, -.32), R=(.44, .12, -.32)), dict(hips=(0, -.02, .06), tilt=22, spine=2, neck=-12, L=(.48, -.10, -.32), R=(.48, -.10, -.32), l=(.10, .06, .10), r=(.10, .03, -.34), toe=(20, 60)), d(c, hips=(0, .10, .30), tilt=-6, spine=-4, neck=4, L=(.56, .06, -.28), R=(.56, .06, -.28)),
  c, d(c, hips=(0, .15, .48), tilt=-29, spine=-12, L=(.52, .36, -.18), R=(.52, .36, -.18)), dict(hips=(0, -.16, .16), tilt=8, spine=3, neck=-7, L=(.44, -.06, .08), R=(.44, -.06, .08), low=.7, l=(.14, 0, .12), r=(.14, 0, -.08), toe=(0, 8)), READY])
# HAYMAKER, the big one held first: out of the wound-up pose a straight right with the whole man behind it, almost lying in the air
a = dict(hips=(-.05, -.24, -.20), tilt=0, roll=-10, yaw=-40, twist=-50, spine=-5, neck=-2, face=62, L=(.06, .04, .44), R=(.46, .30, -.30), l=(.06, .06, .24), r=(.14, 0, -.18))
c = dict(hips=(.04, -.12, .40), tilt=36, roll=6, yaw=34, twist=44, spine=5, neck=-20, face=-56, L=(.40, -.06, -.36), R=(.02, .06, .64), l=(.08, 0, .58), r=(.12, .16, -.52), toe=(0, 78), out=(6, 0))
save('k_haymaker', [a, d(a, hips=(-.07, -.26, -.23), twist=-56, R=(.46, .36, -.32)), dict(hips=(0, -.06, .14), tilt=30, yaw=-6, twist=-10, spine=6, neck=-14, face=8, L=(.36, -.02, .10), R=(.48, .20, .12), l=(.05, .14, .44), r=(.10, .06, -.46), toe=(0, 66)), d(c, hips=(.02, -.09, .30), yaw=16, twist=20, face=-24, R=(.20, .12, .62)),
  c, d(c, hips=(.05, -.13, .44), twist=52, R=(-.06, .05, .63)), d(c, hips=(.02, -.18, .20), tilt=16, yaw=18, twist=24, spine=5, neck=-10, face=-32, L=(.28, -.08, .06), R=(.04, -.06, .44), low=.7, l=(.08, 0, .40), r=(.12, 0, -.30), toe=(0, 34)), READY])
# --- with the cane or the bell in his right fist
def cane(K, C): return [d(k, C=c) for k, c in zip(K, C)]
# READY, held up (Colin, Dec 26: "hunched down ... the weapon in his right arm would be backwards almost like a samurai puts his weapon back and he's about to charge it ... and he's kind of kneeling down"). Also the start of the first blow, so nothing jumps when a swipe turns into a hold. RC the cane in both hands at his right hip, RB the bell hanging far behind him, the free hand ahead, RT one in each hand: the right one far back, the left one lies across in front of him, RF his bare fists
RC = dict(bend=26, hips=(-.05, -.25, -.14), tilt=26, roll=-5, yaw=-30, twist=-38, spine=5, neck=-12, face=56, R=(.42, -.60, -.06), l=(.10, 0, .34), r=(.16, 0, -.22), toe=(0, 12), out=(4, 26), C=(-.55, -.30, -1), both=-.20)
RB = dict(bend=26, hips=(-.05, -.24, -.12), tilt=30, roll=-7, yaw=-28, twist=-36, spine=6, neck=-14, face=54, far=.6, L=(.12, -.16, .50), R=(.34, -.44, -.34), l=(.10, 0, .36), r=(.16, 0, -.26), toe=(0, 14), out=(4, 26), C=(-.35, -.65, -.75))
RT = dict(bend=26, hips=(-.04, -.26, -.10), tilt=30, roll=-6, yaw=-24, twist=-32, spine=6, neck=-14, face=46, far=.6, L=(-.04, -.46, .34), R=(.36, -.42, -.34), l=(.12, 0, .36), r=(.16, 0, -.26), toe=(0, 14), out=(6, 26), C=(-.35, -.45, -.85), D=(-.85, -.10, .45))
RF = dict(hips=(-.05, -.25, -.12), tilt=20, roll=-7, yaw=-32, twist=-42, spine=4, neck=-9, face=62, L=(.10, -.12, .46), R=(.36, -.34, -.30), l=(.10, 0, .34), r=(.16, 0, -.24), toe=(0, 10), out=(4, 24), low=.4)
# so much further when it is charged to the full
def coil(p, u): h = p['hips']; f = p['R']; return d(p, hips=(h[0] - .02 * u, h[1] - .07 * u, h[2] - .05 * u), tilt=p['tilt'] + 4 * u, twist=p['twist'] - 14 * u, face=p['face'] + 13 * u, R=(f[0] + .02 * u, f[1] + .05 * u, f[2] - .06 * u))
# held: 0 to 12 he coils, 12 to 24 he trembles with it, round and round (15 pictures a second; fight.js picks the picture out of the charge)
def held(name, p):
    K = []
    for i in range(25):
        u = min(1, i / 12); t = i / 12 * 2 * np.pi; m = .35 + .65 * u; k = coil(p, u * u * (3 - 2 * u)); h = k['hips']; f = k['R']; a, b = np.sin(2 * t), np.sin(3 * t + 1)
        K.append(d(k, hips=(h[0] + .004 * m * b, h[1] - .007 * m * a, h[2]), twist=k['twist'] + 1.3 * m * b, roll=k['roll'] + .7 * m * a, R=(f[0], f[1] + .014 * m * a, f[2] + .010 * m * b)))
    save(name, K, 15)
# THE END OF A BLOW with a weapon: no arms up (Colin, Dec 26: "he always ends every little segment by putting his arms up in front of his body ... are they coming from punching poses?"). 6 it goes on past him; 7 where its own weight takes it: from there the next one of the string starts; 8 a foot comes after to catch him; 9 shoulders down, the thing hanging, nearly how he stands with it
# to his left, low across him
LOWL = dict(bend=26, hips=(.06, -.17, .16), tilt=20, roll=6, yaw=24, twist=34, spine=6, neck=-10, face=-44, far=.8, L=(.46, -.52, -.20), R=(-.32, -.46, .36), l=(.10, 0, .34), r=(.12, 0, -.28), toe=(0, 34), out=(8, 0), C=(.95, -.25, .10))
# to his right, low beside and behind him
LOWR = dict(bend=26, hips=(-.05, -.17, .12), tilt=16, roll=-7, yaw=-26, twist=-30, spine=5, neck=-9, face=44, far=.8, L=(.32, -.52, .28), R=(.50, -.50, -.24), l=(.10, 0, -.26), r=(.12, 0, .32), toe=(30, 0), out=(0, 10), C=(-.80, -.35, -.50))
HANG = dict(bend=26, hips=(0, -.05, .04), tilt=9, roll=0, yaw=-4, twist=-4, spine=4, neck=-3, face=4, far=.9, L=(.36, -.68, .10), R=(.42, -.66, .04), l=(.07, 0, .08), r=(.09, 0, -.04), toe=(0, 0), out=(6, 10), C=(-.30, -.30, .90))
# half way down, the arm long
def long(v): return tuple(un(un(np.array(v)) + un(np.array(HANG['R'])) + np.array([.1, -.2, .1])) * .80)
def ends(p, f): q = d(p, hips=(p['hips'][0] * .4, -.09, .10), tilt=15, roll=p['roll'] * .4, yaw=p['yaw'] * .4, twist=p['twist'] * .4, face=p['face'] * .4, L=(.40, -.60, .04), R=long(p['R']), C=tuple(un(np.array(p['C'])) + un(np.array(HANG['C']))), out=(6, 6), toe=(0, 0)); return [p, d(q, **{f: (.09, .07, .06 if p[f][2] < 0 else .10)}, toe=(24, 0) if f == 'l' else (0, 24)), HANG]
def start(p): return [p, coil(p, .35)]
a = dict(hips=(-.06, -.17, -.14), tilt=2, roll=-9, yaw=-34, twist=-46, spine=-3, neck=-3, face=52, L=(.10, .06, .40), R=(.46, .24, -.22), l=(.06, 0, .22), r=(.12, 0, -.16), toe=(0, 6))
c = dict(hips=(.05, -.18, .26), tilt=18, roll=7, yaw=26, twist=36, spine=6, neck=-12, face=-46, L=(.54, -.12, -.20), R=(-.04, .02, .60), l=(.08, 0, .52), r=(.14, 0, -.40), toe=(0, 46), out=(8, 0))
SW = [0, 0, dict(hips=(-.02, -.10, .10), tilt=24, roll=-4, yaw=-10, twist=-14, spine=6, neck=-10, face=12, L=(.30, -.05, .20), R=(.58, .06, .08), l=(.05, .10, .40), r=(.10, .02, -.42), toe=(0, 60)), d(c, hips=(.02, -.14, .20), twist=16, yaw=12, face=-20, R=(.26, .04, .56)),
  c, d(c, hips=(.07, -.19, .28), twist=48, R=(-.22, .02, .56)), d(c, hips=(.02, -.15, .14), tilt=10, yaw=14, twist=24, face=-30, spine=3, neck=-7, L=(.34, -.24, .0), R=(-.16, -.16, .42), l=(.08, 0, .34), r=(.12, 0, -.26), toe=(0, 26))]
CS = [0, 0, (-.95, .2, -.35), (-.6, .1, .8), (.3, .05, 1), (.95, .05, .4), (.98, -.10, .15)]
SWEEP = lambda p: start(p) + cane(SW[2:], CS[2:]) + ends(LOWL, 'r')
save('c_sweep', SWEEP(RC))
c = dict(hips=(-.05, -.12, .22), tilt=4, roll=-9, yaw=-22, twist=-20, spine=-5, neck=2, face=30, L=(.46, -.16, -.26), R=(.44, -.10, .44), l=(.10, 0, -.34), r=(.12, 0, .46), toe=(44, 0), out=(0, 10))
BK = [0, 0, dict(hips=(.03, -.10, .08), tilt=14, roll=4, yaw=10, twist=14, spine=2, neck=-6, face=-14, L=(.44, -.14, -.08), R=(-.08, .12, .55), l=(.10, .02, -.34), r=(.08, .10, .34), toe=(56, 0)), d(c, hips=(-.02, -.11, .18), yaw=-10, twist=-8, face=10, R=(.24, .10, .56)),
  c, d(c, hips=(-.06, -.12, .23), twist=-36, roll=-12, R=(.62, .02, .04)), d(c, hips=(-.02, -.13, .12), yaw=-18, twist=-14, spine=-1, neck=-1, face=24, L=(.30, -.24, .10), R=(.52, -.16, .10), l=(.10, 0, -.18), r=(.10, 0, .28), toe=(24, 0))]
CB = [0, 0, (.8, .2, .6), (.3, .1, 1), (-.45, -.22, .9), (-1, -.05, -.1), (-1, -.10, -.25)]
# out of the end of the sweep: the same low place at his left, wound up a little more
WL = d(LOWL, hips=(.08, -.21, .0), twist=44, face=-54, R=(-.36, -.42, .32), l=(.12, 0, .14), r=(.10, 0, -.08), toe=(4, 14), C=(.95, -.20, -.10))
BACK = [WL, d(WL, hips=(.09, -.23, -.03), twist=50, face=-60)] + cane(BK[2:], CB[2:]) + ends(LOWR, 'l')
save('c_back', BACK)
# out of the end of the backhand, from low behind him at the right once round to his LEFT, so the string never has to turn back
WR = d(LOWR, hips=(-.06, -.25, -.06), tilt=22, twist=-46, face=62, R=(.48, -.48, -.32), l=(.12, 0, .10), r=(.12, 0, .02), toe=(8, 6), C=(-.75, -.30, -.65))
c = dict(hips=(.02, -.07, .20), tilt=8, roll=10, yaw=18, twist=16, spine=-1, neck=-2, face=-28, L=(.58, .06, -.10), R=(.10, .04, .60), l=(.02, 0, .16), r=(.40, .32, -.28), toe=(0, 40), out=(10, 20))
w = d(c, roll=-7, yaw=-6, twist=-16, face=18, L=(.56, .06, .10), R=(.60, .02, .04), r=(.24, .22, -.22)); out = (-1, -.05, .10)
K = [WR, d(WR, hips=(-.07, -.28, -.08), twist=-54, face=70), d(w, C=out, whirl=110), d(w, C=out, whirl=235), d(c, C=(.10, .05, 1)), d(c, whirl=16, roll=13, L=(.58, .10, -.14), C=(.6, .0, .8)), d(c, hips=(.03, -.12, .14), roll=6, twist=26, yaw=20, face=-40, L=(.44, -.18, -.06), R=(-.14, -.14, .44), r=(.18, .06, -.20), toe=(0, 26), C=(.95, -.10, .25))] + ends(LOWL, 'r')
save('c_spin', K)
# both hands, from far behind his head down in front of his boots
# the wind-up is a wheel: from where the last one left it, low at his left (cane) or low behind him at the right (bell, gun), up over his head and down
c = dict(hips=(0, -.30, .22), tilt=42, spine=10, neck=-26, R=(-.18, -.22, .52), l=(.18, 0, .34), r=(.18, 0, -.22), toe=(0, 34), out=(14, 14), C=(.05, -.35, 1), both=.17)
SM = [dict(hips=(0, .14, .06), tilt=-4, spine=-4, neck=0, R=(-.12, .60, .16), l=(.10, .26, .12), r=(.10, .20, -.22), toe=(30, 50), C=(.05, 1, -.1), both=.17), dict(hips=(0, .04, .18), tilt=20, spine=5, neck=-14, R=(-.16, .34, .50), l=(.14, .12, .28), r=(.14, .06, -.26), toe=(10, 50), C=(.05, .6, .85), both=.17),
  c, d(c, hips=(0, -.33, .23), tilt=47, C=(.05, -.5, .95))]
# it lies there, he hangs over it; he hauls it out with a step; it hangs
DEEP = d(c, bend=26, hips=(0, -.29, .20), tilt=40, spine=9, neck=-22, R=(-.12, -.26, .48), C=(-.05, -.55, .85))
def after(p, both): return [DEEP, d(p, both=both), d(p, hips=(0, -.13, .12), tilt=20, spine=6, neck=-10, far=.8, L=(.38, -.60, .08), R=(.22, -.68, .30), l=(.10, 0, .20), r=(.10, .07, -.02), toe=(0, 24), out=(8, 8), both=0, C=(-.20, -.50, .85)), HANG]
DOWN1 = d(c, bend=26, hips=(0, -.23, .16), tilt=31, spine=8, neck=-17, R=(-.06, -.36, .42), l=(.14, 0, .28), r=(.14, 0, -.20), C=(-.10, -.58, .80))
SMASH = lambda p: start(p) + SM + after(DOWN1, .17)
save('c_smash', SMASH(d(WL, hips=(.06, -.25, -.04), R=(-.22, -.44, .34), both=-.15, C=(.90, -.25, -.40)))); save('e_smash', SMASH(RB))
# --- in the air: the same arms, legs drawn up and flying behind
def fly(K, L):
    o = []
    for i, k in enumerate(K): lx, rx = L[min(i, len(L) - 1)]; h = k['hips']; o.append(d(k, hips=(h[0], h[1] * .3 + .04, h[2] * .5), l=lx, r=rx, toe=(35, 45), out=(8, 8)))
    return o
UP = [((.10, .34, .20), (.12, .22, -.20)), ((.10, .36, .20), (.12, .24, -.22)), ((.10, .20, -.10), (.10, .30, -.30)), ((.12, .22, .10), (.14, .20, -.44)), ((.12, .28, .22), (.16, .16, -.50)), ((.12, .28, .22), (.16, .16, -.52)), ((.10, .18, .12), (.12, .14, -.24)), ((.08, .12, .12), (.10, .10, -.16))]
AIR0 = [dict(hips=(0, -.12, -.16), tilt=-14, spine=-8, neck=8, R=(-.12, .56, -.06), C=(.1, .35, -1), both=.17), dict(hips=(0, -.14, -.20), tilt=-19, spine=-8, neck=8, R=(-.12, .56, -.06), C=(.1, .1, -1), both=.17)]
E1 = SMASH(RB); OVER = AIR0 + E1[2:]
save('a_sweep', fly(SWEEP(RB), UP)); save('a_back', fly(BACK, UP))
save('a_smash', fly(OVER, [((.14, .30, -.24), (.14, .30, -.34)), ((.14, .34, -.28), (.14, .34, -.38)), ((.14, .30, -.10), (.14, .30, -.20)), ((.14, .34, .20), (.14, .34, .10)), ((.16, .44, .26), (.16, .40, .16)), ((.16, .46, .26), (.16, .42, .16)), ((.12, .22, .10), (.12, .20, -.04)), ((.08, .12, .12), (.10, .10, -.16))]))
# --- THE WHIRLWIND (fight.js, SWIRL): he turns round himself in the game, here only how he looks doing it: 0, 1 wound up low; 2, 3, 4 low, leaning out against it, arms flung wide; 5 braces himself; 6, 7 dizzy, to one side and to the other
def whirl_set(name, C, p=None):
    a = dict(hips=(.02, -.26, -.04), tilt=18, roll=4, yaw=32, twist=50, spine=8, neck=-10, face=-46, L=(.30, -.06, -.28), R=(-.36, .02, .28), l=(.16, 0, .04), r=(.16, 0, -.06), toe=(0, 14))
    w = dict(hips=(.03, -.24, .02), tilt=6, roll=13, yaw=0, twist=-16, spine=0, neck=0, face=22, L=(.60, .12, -.10), R=(.62, .02, .02), l=(.34, .16, -.20), r=(.06, 0, .06), toe=(34, 0), out=(20, 14))
    K = [a, d(a, hips=(.03, -.30, -.05), twist=58), w, d(w, hips=(.0, -.21, .05), tilt=15, roll=5, L=(.60, .02, -.04), R=(.60, .14, -.04), l=(.30, .26, -.14)), d(w, hips=(-.04, -.25, -.02), tilt=-3, roll=17, L=(.58, .24, -.06), R=(.62, -.08, .06), l=(.40, .10, -.10)),
      dict(hips=(0, -.27, -.12), tilt=-8, roll=-6, yaw=12, twist=20, spine=-4, neck=6, face=-24, L=(.56, .16, .20), R=(.50, .10, .28), l=(.26, 0, .34), r=(.24, 0, -.10), toe=(-14, 6), out=(24, 20)),
      dict(hips=(.10, -.12, .02), tilt=8, roll=13, yaw=8, twist=8, spine=4, neck=6, L=(.42, -.04, .22), R=(.40, .06, .14), low=.5, l=(.18, 0, .10), r=(.10, .03, -.08), toe=(0, 20), out=(14, 10)),
      dict(hips=(-.10, -.10, -.02), tilt=-6, roll=-13, yaw=-8, twist=-8, spine=-2, neck=-4, L=(.42, .08, .12), R=(.40, -.06, .22), low=.5, l=(.10, .03, -.06), r=(.18, 0, .10), toe=(20, 0), out=(10, 14))]
    # with a weapon: out of the ready pose, and dizzy with the thing hanging
    if C: K[0:2] = [coil(p, .6), coil(p, 1)]; K[5] = d(K[5], yaw=-10, twist=-18, face=20, roll=5, L=(.52, -.10, .16), R=(.50, -.20, .10)); K[6] = d(K[6], L=(.40, -.30, .14), R=(.38, -.38, .12)); K[7] = d(K[7], L=(.40, -.24, .06), R=(.36, -.42, .14))
    save(name, K[:2] + cane(K[2:], [(-1, .05, .1), (-1, .2, 0), (-1, -.1, .15), (-.9, -.25, .3), (-.6, -.5, .6), (-.6, -.55, .5)]) if C else K)
whirl_set('w_fist', 0); whirl_set('w_cane', 1, RC); whirl_set('w_bell', 1, RB)
# --- TWO OF THEM, a cane or a bell in each fist (docs/HANDS.md): scissors from both sides, flung open again, the wheel, both of them down
def two(k, C): return d(k, C=C, D=(-C[0], C[1], C[2]))
# both hanging; crossed low before him; flung open and sunk, low at both sides
T9 = two(d(HANG, yaw=0, twist=0, face=0, L=(.42, -.66, .04)), HANG['C'])
XLOW = two(dict(bend=26, hips=(0, -.21, .12), tilt=26, spine=8, neck=-15, far=.8, L=(-.26, -.50, .40), R=(-.28, -.38, .46), l=(.10, 0, .32), r=(.12, 0, -.26), toe=(0, 30), out=(6, 6)), (.90, -.25, .35))
OLOW = two(dict(bend=26, hips=(0, -.15, .10), tilt=12, spine=4, neck=-6, far=.8, L=(.52, -.46, -.14), R=(.52, -.46, -.14), l=(.10, 0, .28), r=(.12, 0, -.24), toe=(0, 26), out=(8, 8)), (-.80, -.45, -.30))
def ends2(p): h = lambda k: long(p[k]); m = lambda k: tuple(un(np.array(p[k])) + un(np.array(T9[k])) + np.array([.0, 0, .1])); return [p, d(p, hips=(0, -.10, .10), tilt=16, roll=0, yaw=0, twist=0, face=0, spine=5, neck=-7, L=h('L'), R=h('R'), C=m('C'), D=m('D'), l=(.09, 0, .18), r=(.10, .07, .02), toe=(0, 24), out=(6, 8)), T9]
# EACH HAND ITS OWN JOB (Colin, Dec 26: "a 1-2, slightly offset, so there was a purpose to having two"). A blow with both hands one after the other has twelve pictures: 4 the first one meets, 5 the other one is on its way, 6 it meets, 7 through, 8 falling, 9 the end = the start of the next, 10 11 as ever
# the end that is a start again: the right one far back, the left one across in front; and the same the other way round
EA = d(RT, hips=(-.04, -.22, .06), tilt=28, l=(.12, 0, .34), r=(.14, 0, -.24))
EB = dict(bend=26, hips=(.05, -.20, .08), tilt=25, roll=6, yaw=24, twist=32, spine=6, neck=-12, face=-44, far=.6, L=(.38, -.42, -.32), R=(-.10, -.46, .36), l=(.12, 0, .24), r=(.12, 0, -.20), toe=(0, 24), out=(10, 4), C=(.85, -.15, .45), D=(.35, -.45, -.85))
# CANE AND BELL 1: the cane reaches out past him and catches him, he hauls it back to his hip with his whole back, and the bell comes over the top
c = dict(hips=(-.02, -.28, .24), tilt=38, roll=-4, yaw=-14, twist=-30, spine=8, neck=-20, face=26, L=(-.10, -.06, .60), R=(.50, -.24, -.28), l=(.10, 0, .46), r=(.16, 0, -.32), toe=(0, 40), out=(10, 6), C=(-.6, .1, -.8), D=(-.10, -.2, 1))
save('t_hook', start(RT) + [
  dict(hips=(0, -.12, .10), tilt=22, roll=-3, yaw=4, twist=6, spine=5, neck=-10, face=-4, L=(.30, -.30, .10), R=(.46, -.04, .34), l=(.05, .10, .40), r=(.10, .02, -.42), toe=(0, 60), C=(-.6, .1, .8), D=(.2, -.6, -.7)),
  dict(hips=(.02, -.15, .22), tilt=25, roll=2, yaw=10, twist=20, spine=6, neck=-12, face=-16, L=(.46, -.10, -.20), R=(.22, .06, .58), l=(.08, .02, .50), r=(.12, 0, -.42), toe=(0, 52), C=(-.1, .15, 1), D=(.5, -.2, -.8)),
  dict(hips=(.02, -.18, .30), tilt=27, roll=4, yaw=16, twist=32, spine=6, neck=-13, face=-24, L=(.50, .16, -.16), R=(.06, .06, .64), l=(.08, 0, .52), r=(.14, 0, -.40), toe=(0, 46), out=(8, 0), C=(.35, .0, .95), D=(.2, .7, -.7)),
  dict(hips=(-.02, -.12, .10), tilt=0, roll=-6, yaw=-8, twist=-14, spine=-4, neck=2, face=14, L=(.10, .60, .10), R=(.42, -.26, .06), l=(.08, .08, .44), r=(.14, 0, -.26), toe=(-14, 10), out=(8, 6), C=(.1, .05, 1), D=(-.05, 1, -.2)),
  c, d(c, hips=(-.02, -.32, .25), tilt=44, twist=-36, L=(-.12, -.20, .54), D=(-.15, -.5, .85)), d(c, hips=(-.03, -.27, .16), tilt=35, bend=26, L=(-.10, -.38, .44), R=(.44, -.38, -.32), C=(-.5, -.3, -.8), D=(-.5, -.5, .7))] + ends2(EA))
# 2: the cane low through his legs, the bell flies up behind him against it
SHIN = dict(hips=(.05, -.26, .26), tilt=30, roll=7, yaw=24, twist=32, spine=8, neck=-18, face=-42, L=(.56, .05, -.28), R=(-.04, -.24, .58), l=(.08, 0, .52), r=(.14, 0, -.40), toe=(0, 46), out=(8, 0), C=(.3, -.3, .9), D=(.7, .15, -.7))
def legs(L, D): return [d(SHIN, hips=(-.02, -.17, .10), roll=-4, yaw=-10, twist=-14, face=12, L=L[0], D=D[0], R=(.56, -.20, .12), C=(-.9, -.3, -.2), l=(.05, .10, .40), r=(.10, .02, -.42), toe=(0, 60)), d(SHIN, hips=(.02, -.22, .20), yaw=12, twist=14, face=-18, L=L[1], D=D[1], R=(.26, -.22, .54), C=(-.5, -.3, .8)), d(SHIN, L=L[2], D=D[2]), d(SHIN, hips=(.07, -.27, .28), twist=44, L=L[3], D=D[3], R=(-.22, -.22, .54), C=(.95, -.2, .4))]
LEGS = [d(EA, hips=(-.05, -.25, -.02), twist=-38, face=52), coil(d(EA, hips=(-.05, -.26, -.04)), .5)] + legs([(.30, -.30, .20), (.50, -.10, -.10), (.56, .05, -.28), (.52, .16, -.36)], [(-.4, -.6, .6), (.7, -.3, -.5), (.7, .15, -.7), (.5, .35, -.8)]) + [d(EB, hips=(.05, -.22, .16), l=(.09, 0, .38), r=(.13, 0, -.30), R=(-.20, -.34, .44), L=(.46, -.10, -.36), D=(.45, .0, -.9))] + ends2(EB)
save('t_legs', LEGS)
# 3: the bell with everything he has, the cane flung out so that he doesn't fall over
c = dict(hips=(0, -.31, .23), tilt=42, roll=-3, yaw=-8, twist=-22, spine=9, neck=-24, face=18, L=(-.06, -.20, .56), R=(.62, .14, -.14), l=(.16, 0, .40), r=(.18, 0, -.28), toe=(0, 38), out=(14, 14), C=(-1, .25, -.2), D=(-.05, -.35, 1))
BELL = [d(EB, hips=(.06, -.25, -.02)), d(EB, hips=(.07, -.28, -.05), twist=42, face=-54, L=(.38, -.36, -.40)), dict(hips=(.02, .14, .08), tilt=-4, roll=3, yaw=10, twist=20, spine=-4, neck=0, face=-14, L=(.12, .62, .14), R=(.20, -.10, .48), l=(.10, .28, .12), r=(.10, .22, -.22), toe=(30, 50), C=(-.3, .1, .9), D=(-.05, 1, -.2)),
  d(c, hips=(0, .02, .18), tilt=18, twist=-4, yaw=0, face=2, spine=5, neck=-13, L=(.02, .32, .56), R=(.54, .04, .16), l=(.14, .12, .30), r=(.14, .06, -.26), toe=(10, 50), C=(-.85, .15, .4), D=(-.05, .6, .85)),
  c, d(c, hips=(0, -.34, .24), tilt=47, twist=-28, D=(-.05, -.5, .95)), d(c, hips=(0, -.30, .20), tilt=38, L=(-.04, -.28, .50), R=(.58, -.06, -.14), C=(-1, .0, -.2), D=(-.1, -.6, .8))]
save('t_bell', BELL + ends2(d(c, bend=26, hips=(0, -.23, .15), tilt=29, twist=-14, yaw=-6, face=12, L=(.04, -.42, .40), R=(.52, -.40, -.10), l=(.13, 0, .28), r=(.13, 0, -.20), C=(-.85, -.35, -.2), D=(-.25, -.6, .75))))
# TWO CANES: the right one low at his shins, right after it the left one high over it, both to his left; then the same mirrored
G = legs([(-.14, -.20, .42), (-.24, .04, .40), (-.26, .20, .34), (-.02, .24, .54)], [(-.85, .1, .4), (-.85, .4, .1), (-.75, .6, -.1), (-.55, .35, .75)])
c = d(SHIN, hips=(.05, -.18, .24), tilt=16, yaw=28, twist=44, spine=3, neck=-8, face=-50, L=(.34, .20, .50), R=(-.26, -.34, .46), C=(.95, -.25, .2), D=(.35, .2, .95))
save('t_two', start(RT) + G + [c, d(c, twist=54, face=-58, L=(.62, .14, .12), D=(1, .1, .1)), d(c, tilt=20, twist=44, L=(.54, -.18, -.16), R=(-.20, -.42, .42), l=(.10, 0, .36), r=(.12, 0, -.28), toe=(0, 30), D=(.85, -.15, -.5), C=(.9, -.2, .35))] + ends2(EB))
# the last one: both of them low round his legs from outside, and he throws himself back
c = two(dict(hips=(0, -.29, .28), tilt=36, spine=9, neck=-22, L=(.10, -.26, .58), R=(.10, -.26, .58), l=(.12, 0, .50), r=(.16, 0, -.36), toe=(0, 44), out=(10, 10)), (.5, -.35, .85))
save('t_yank', start(RT) + [two(d(c, hips=(0, -.16, .10), tilt=26, L=(.58, -.16, .12), R=(.58, -.16, .12), l=(.05, .10, .40), r=(.10, .02, -.42), toe=(0, 60)), (-.9, -.3, .3)), two(d(c, hips=(0, -.24, .21), tilt=32, L=(.36, -.24, .50), R=(.36, -.24, .50)), (-.2, -.35, .95)), c,
  two(d(c, hips=(0, -.20, .06), tilt=8, spine=0, neck=-2, L=(.38, -.28, .10), R=(.38, -.28, .10), l=(.14, .06, .40), r=(.16, 0, -.22), toe=(-16, 10)), (.3, -.1, .95)), two(d(c, hips=(0, -.22, -.06), tilt=-8, spine=-5, neck=5, L=(.46, -.26, -.10), R=(.46, -.26, -.10), l=(.16, .04, .30), r=(.18, 0, -.24), toe=(-18, 6)), (-.1, .1, 1))] + ends2(d(OLOW, hips=(0, -.17, .02), tilt=8)))
# TWO BELLS, slow: one swings round from the side, the other comes over the top and runs on past his hip; then both, wide open, and his head between them
c = dict(hips=(-.01, -.28, .24), tilt=37, roll=3, yaw=8, twist=6, spine=8, neck=-20, face=-8, L=(-.02, -.06, .60), R=(-.24, -.26, .46), l=(.10, 0, .46), r=(.16, 0, -.32), toe=(0, 40), out=(10, 6), C=(.95, -.25, .2), D=(-.05, -.2, 1))
save('t_ding', start(RT) + [d(SW[2], L=(.10, -.30, .34), D=(-.7, -.5, .5), C=(-.95, .0, -.25), R=(.58, -.06, .08)), d(SW[3], L=(.40, -.10, .06), D=(.3, -.7, -.6), C=(-.6, .05, .8)), d(SW[4], L=(.48, .20, -.14), D=(.2, .8, -.6), C=(.3, .05, 1)),
  d(SW[5], hips=(.04, -.14, .20), tilt=10, twist=38, L=(.12, .60, .12), R=(-.24, -.08, .52), C=(.95, .0, .4), D=(-.05, 1, -.2)), c, d(c, hips=(0, -.31, .25), tilt=42, L=(.12, -.34, .48), D=(.05, -.75, .65)), d(c, bend=26, hips=(.02, -.26, .18), tilt=34, twist=18, face=-20, L=(.34, -.48, .06), R=(-.20, -.36, .42), C=(.9, -.25, .3), D=(.2, -.95, -.2))] + ends2(EB))
a = two(d(OLOW, hips=(0, -.24, -.04), tilt=14, L=(.56, -.30, -.22), R=(.56, -.30, -.22), l=(.12, 0, .16), r=(.12, 0, -.12), toe=(0, 10)), (-.85, -.30, -.45))
c = two(dict(hips=(0, -.10, .28), tilt=20, spine=6, neck=-12, L=(.16, .20, .60), R=(.16, .20, .60), l=(.10, 0, .48), r=(.14, 0, -.40), toe=(0, 50), out=(8, 8)), (.35, .15, .95))
save('t_clap', [a, two(d(a, hips=(0, -.27, -.08), tilt=8, spine=-2, neck=0, L=(.62, -.14, -.24), R=(.62, -.14, -.24)), (-.9, -.05, -.45)), two(d(c, hips=(0, -.05, .08), tilt=-6, spine=-6, neck=6, L=(.64, .14, .02), R=(.64, .14, .02), l=(.06, .10, .38), r=(.10, .02, -.40), toe=(0, 58)), (-.95, .2, .1)), two(d(c, hips=(0, -.07, .20), tilt=10, L=(.46, .18, .44), R=(.46, .18, .44)), (-.4, .2, .9)),
  c, two(d(c, tilt=23, L=(.21, .19, .58), R=(.21, .19, .58)), (.15, .2, .95)), two(d(c, hips=(0, -.12, .20), tilt=14, L=(.46, .0, .36), R=(.46, .0, .36)), (-.45, .1, .85))] + ends2(OLOW))
a = dict(hips=(0, -.12, -.16), tilt=-14, spine=-8, neck=8, L=(.12, .60, -.02), R=(.12, .60, -.02), l=(.06, .10, .26), r=(.12, 0, -.14), toe=(-20, 10))
c = dict(hips=(0, -.31, .22), tilt=44, spine=10, neck=-26, L=(.10, -.20, .54), R=(.10, -.20, .54), l=(.18, 0, .34), r=(.18, 0, -.22), toe=(0, 34), out=(14, 14))
B2 = two(dict(bend=26, hips=(0, -.27, -.08), tilt=24, spine=6, neck=-12, L=(.38, -.38, -.28), R=(.38, -.38, -.28), l=(.12, 0, .18), r=(.12, 0, -.14), toe=(0, 10), out=(8, 10)), (-.45, -.35, -.85))
DOWN = [B2, d(B2, hips=(0, -.31, -.11), tilt=28), two(d(a, hips=(0, .16, .08), tilt=-2, spine=-2, neck=0, L=(.14, .62, .22), R=(.14, .62, .22), l=(.10, .30, .12), r=(.10, .24, -.22), toe=(30, 50)), (-.15, 1, .0)), two(d(c, hips=(0, .02, .18), tilt=20, spine=5, neck=-14, L=(.12, .30, .56), R=(.12, .30, .56), l=(.14, .12, .28), r=(.14, .06, -.26), toe=(10, 50)), (-.1, .6, .85)),
  two(c, (-.05, -.3, 1)), two(d(c, hips=(0, -.34, .23), tilt=49), (-.05, -.45, .95)), two(d(c, hips=(0, -.30, .20), tilt=41, L=(.12, -.26, .48), R=(.12, -.26, .48)), (-.08, -.55, .85))] + ends2(two(d(c, bend=26, hips=(0, -.23, .16), tilt=30, spine=8, neck=-17, L=(.18, -.36, .40), R=(.18, -.36, .40), l=(.14, 0, .28), r=(.14, 0, -.20)), (-.15, -.55, .80)))
A2 = [two(a, (-.2, .4, -1)), two(d(a, hips=(0, -.15, -.21), tilt=-20), (-.25, .0, -1))]
save('t_airA', fly([d(k, C=(k['C'][0], k['C'][1] + .25, k['C'][2]), R=(k['R'][0], k['R'][1] + (.22 if 2 <= i <= 5 else 0), k['R'][2])) for i, k in enumerate(LEGS)], UP)); save('t_smashA', fly(A2 + DOWN[2:], [((.14, .30, -.24), (.14, .30, -.34))] * 3 + [((.16, .40, .20), (.16, .36, .10))] * 3 + [((.10, .16, .10), (.12, .16, -.10))]))
a = dict(hips=(.02, -.26, -.04), tilt=18, roll=4, yaw=32, twist=50, spine=8, neck=-10, face=-46, L=(.36, .02, -.32), R=(-.34, .04, .30), l=(.16, 0, .04), r=(.16, 0, -.06), toe=(0, 14), C=(.8, .3, -.5), D=(.3, .5, -.8))
a2, w = a, dict(hips=(.03, -.24, .02), tilt=6, roll=13, twist=-8, L=(.64, .12, .0), R=(.64, .04, .02), l=(.34, .16, -.20), r=(.06, 0, .06), toe=(34, 0), out=(20, 14), face=22, C=(-1, .0, .1), D=(1, .15, -.1))
save('w_twin', [coil(RT, .6), coil(RT, 1), w, d(w, hips=(0, -.21, .05), tilt=15, roll=5, L=(.64, .04, .04), R=(.64, .14, -.02), l=(.30, .26, -.14), C=(-1, .2, 0)), d(w, hips=(-.04, -.25, -.02), tilt=-3, roll=17, l=(.40, .10, -.10), C=(-1, -.1, .15), D=(1, .25, 0)),
  dict(hips=(0, -.27, -.12), tilt=-8, roll=-6, yaw=12, twist=20, spine=-4, neck=6, face=-24, L=(.56, .16, .20), R=(.50, .10, .28), l=(.26, 0, .34), r=(.24, 0, -.10), toe=(-14, 6), out=(24, 20), C=(-.9, .4, .3), D=(.9, .4, .3)),
  dict(hips=(.10, -.12, .02), tilt=8, roll=13, yaw=8, twist=8, spine=4, neck=6, L=(.42, -.04, .22), R=(.40, .06, .14), low=.5, l=(.18, 0, .10), r=(.10, .03, -.08), toe=(0, 20), out=(14, 10), C=(-.6, -.3, .7), D=(.6, -.4, .7)), dict(hips=(-.10, -.10, -.02), tilt=-6, roll=-13, yaw=-8, twist=-8, spine=-2, neck=-4, L=(.42, .08, .12), R=(.40, -.06, .22), low=.5, l=(.10, .03, -.06), r=(.18, 0, .10), toe=(20, 0), out=(10, 14), C=(-.7, -.35, .5), D=(.7, -.2, .5))])
held('r_cane', RC); held('r_bell', RB); held('r_twin', RT); held('r_fist', RF)
# ROUND THE CANE (Colin, Dec 25; santa/sideways.js): the pivot is on his RIGHT, he goes the way he faces (z), feet first. 0 the cane up; 1 the crook goes into the ground beside him; 2, 3, 4 he hangs on it, lying on the air, both boots ahead and outwards; 5 his boots are down, he leans away and pulls; 6 it comes out (from here on he looks the way he travels); 7 the blow; 8 further; 9 braces himself
v0 = dict(hips=(.08, -.14, -.06), tilt=-6, roll=10, yaw=-6, twist=-14, spine=-3, neck=2, face=-24, L=(.46, .16, .14), R=(.30, .58, .06), l=(.20, 0, .10), r=(.06, .16, .10), toe=(0, 20), C=(.15, 1, -.25), D=(.9, .5, .2))
v1 = dict(hips=(-.12, -.22, .04), tilt=14, roll=-20, yaw=-10, twist=-16, spine=3, neck=-4, face=-26, L=(.54, .30, -.10), R=(.48, -.34, .12), l=(.26, .06, -.18), r=(.20, 0, .18), toe=(40, 0), C=(-.72, -.70, .05), D=(.9, .5, -.3))
v2 = dict(hips=(.06, -.30, .02), tilt=-46, roll=-20, yaw=6, twist=-10, spine=-3, neck=14, face=10, L=(.56, .22, -.18), R=(.52, -.34, .06), l=(.42, .30, .74), r=(-.22, .20, .84), toe=(-18, -18), out=(10, 0), low=.2, C=(-.72, -.70, .0), D=(.9, .5, -.4))
v6 = dict(hips=(-.06, -.20, -.14), tilt=8, roll=-9, yaw=-34, twist=-46, spine=0, neck=-5, face=52, L=(.16, .06, .40), R=(.50, -.12, -.20), l=(.10, 0, .24), r=(.14, 0, -.18), toe=(0, 10), C=(-.55, -.25, -.8), D=(.4, .7, .5))
v7 = dict(hips=(.05, -.10, .28), tilt=8, roll=8, yaw=28, twist=38, spine=0, neck=-6, face=-46, L=(.56, -.10, -.24), R=(.0, .28, .62), l=(.08, 0, .54), r=(.14, .02, -.42), toe=(0, 56), out=(8, 0), C=(.25, .30, 1), D=(.8, .4, -.6))
v9 = dict(hips=(0, -.24, -.08), tilt=-6, roll=5, yaw=16, twist=20, spine=-2, neck=4, face=-26, L=(.62, -.36, .04), R=(.04, -.56, .46), l=(.24, 0, .34), r=(.20, 0, -.16), toe=(-12, 8), out=(20, 14), C=(.9, -.25, .35), D=(.8, -.2, .5))
save('v_cane', [v0, v1, v2, d(v2, tilt=-52, l=(.34, .40, .76), r=(-.26, .16, .86), L=(.54, .36, -.10)), d(v2, tilt=-42, roll=-24, l=(.46, .22, .78), r=(-.16, .30, .78), L=(.58, .12, -.24)),
  dict(hips=(.12, -.28, -.04), tilt=-8, roll=22, yaw=-10, twist=-16, spine=-2, neck=4, face=-20, L=(.50, .20, .20), R=(.56, -.30, .04), l=(.32, 0, .26), r=(.06, 0, -.08), toe=(-10, 0), out=(20, 10), C=(-.74, -.68, .0), D=(.8, .6, .2)), v6, v7, d(v7, hips=(.07, -.08, .30), tilt=0, twist=54, R=(-.20, .46, .48), C=(.85, .5, .1)), v9])
# THE BELL DRAGS HIM: the same arc. 0 swung far back; 1 heaved forward; 2, 3, 4 it flies ahead of him and he after it, arm stretched, boots dragging; 5 it stops, he does not; 6 up; 7 down on the ground; 8 deeper; 9 it lies there and he holds on to it
b2 = dict(hips=(-.04, -.20, .10), tilt=44, roll=-14, yaw=-12, twist=-16, spine=5, neck=-26, face=10, L=(.56, .26, -.30), R=(.20, .02, .64), l=(.14, .02, -.52), r=(.08, .10, -.66), toe=(66, 74), low=.1, C=(-.20, -.12, 1), D=(.9, .4, -.5))
save('v_bell', [dict(hips=(-.04, -.24, -.14), tilt=6, roll=-8, yaw=-30, twist=-44, spine=0, neck=-4, face=48, L=(.20, .04, .40), R=(.50, -.14, -.34), l=(.10, 0, .24), r=(.16, 0, -.18), toe=(0, 6), C=(-.4, -.3, -1), D=(.4, .7, .5)),
  dict(hips=(0, -.20, .04), tilt=16, roll=-8, yaw=0, twist=-6, spine=2, neck=-8, L=(.46, .10, -.06), R=(.34, -.24, .46), l=(.12, 0, .26), r=(.12, 0, -.28), toe=(0, 40), C=(-.3, -.35, 1), D=(.8, .5, -.2)), b2, d(b2, tilt=50, L=(.54, .36, -.18), l=(.12, .12, -.62), r=(.10, .02, -.54)), d(b2, tilt=40, roll=-19, L=(.58, .16, -.34), l=(.18, .0, -.50), r=(.06, .16, -.68), C=(-.3, -.05, 1)),
  dict(hips=(0, -.16, .22), tilt=30, roll=4, spine=4, neck=-16, L=(.44, .20, .20), R=(.12, .10, .60), l=(.10, 0, .42), r=(.12, 0, -.34), toe=(0, 44), C=(-.1, .3, 1), D=(.8, .5, .2)), *[d(E1[i], D=(.6, .7, .2)) for i in (2, 4, 5)], d(E1[6], C=(0, -.5, .9), D=(.6, .7, .2))])
# THE ROLLING BACKHAND, two of them (Colin, Dec 25), out to his right, looking the way he goes; the turning is the game's. 0, 1 his back to them, the fist far back at the other shoulder; 2 the back of it meets; 3 on past; 4, 5 over his shoulder he goes, bent, arms behind; 6 the second one, from above, his whole weight; 7 down past it; 8, 9 he looks for his balance, on one leg and on the other; 10 has it
a = dict(hips=(.10, -.24, -.12), tilt=16, roll=14, yaw=56, twist=58, spine=7, neck=-8, face=-84, L=(.34, -.24, -.22), R=(-.44, .16, .20), l=(.14, 0, .04), r=(.08, 0, .02), toe=(0, 20), low=.4)
c = dict(hips=(-.06, -.20, .32), tilt=6, roll=-12, yaw=-34, twist=-30, spine=-6, neck=2, face=44, L=(.70, .10, -.50), R=(.42, .22, .95), l=(.14, 0, -.46), r=(.14, 0, .56), toe=(50, 0), out=(0, 10), low=0)
e = dict(hips=(-.06, -.12, .30), tilt=18, roll=-20, yaw=-30, twist=-30, spine=3, neck=-8, face=44, L=(.56, .40, -.20), R=(.30, .10, .95), l=(.30, .44, -.46), r=(.06, 0, .40), toe=(60, 0), out=(10, 8), low=0)
m = dict(hips=(.02, -.24, .06), tilt=26, roll=-8, yaw=-10, twist=-34, spine=7, neck=-8, face=30, L=(.52, .06, .16), R=(.56, .10, -.26), l=(.14, .14, .14), r=(.06, 0, -.02), toe=(20, 20), low=.2)
z = dict(hips=(-.14, -.10, .10), tilt=20, roll=-20, yaw=-18, twist=-10, spine=4, neck=-4, face=14, L=(.56, .44, .0), R=(.52, -.16, .24), l=(.38, .30, -.16), r=(.04, 0, .20), toe=(30, 0), low=0)
save('w_back', [a, d(a, hips=(.12, -.28, -.15), twist=66, R=(-.46, .20, .16)), c, d(c, hips=(-.07, -.14, .28), twist=-50, R=(.95, .30, .20)), m, d(m, hips=(.03, -.20, .04), tilt=14, L=(.56, .20, .10), R=(.50, .34, -.20), l=(.10, .04, -.10), r=(.12, .16, .10)), e, d(e, hips=(-.07, -.20, .30), tilt=32, roll=-24, R=(.45, -.60, .70), l=(.30, .52, -.44)),
  z, d(z, hips=(.13, -.10, .0), tilt=-12, roll=18, yaw=6, twist=12, spine=-3, neck=6, face=-10, L=(.54, -.10, .20), R=(.54, .44, .10), l=(.06, 0, .12), r=(.34, .28, .24), toe=(0, -10)), d(READY, hips=(0, -.17, 0))])
# --- with a gun in his right fist: held by its middle, muzzle ahead, stock behind. How its barrel lies in RightHand is measured in the game (the big ones, assets/weapons/hold.js, G.swung)
U = un(A(*((-.94, .34, 0) if OUT.rstrip('/').endswith('elf') else (-.945, .31, .11)))); BEND = 50
save('g_sweep', SWEEP(RB)); save('g_back', BACK); G2 = lambda K: [d(k, both=.15 if k.get('both') else 0) for k in K]; GS = G2(SMASH(d(WR, hips=(-.05, -.25, -.08)))); GA = G2(OVER)
save('g_smash', GS); save('g_sweepA', fly(SWEEP(RB), UP)); save('g_backA', fly(BACK, UP))
save('g_smashA', fly(GA, [((.14, .30, -.24), (.14, .30, -.34)), ((.14, .34, -.28), (.14, .34, -.38)), ((.14, .30, -.10), (.14, .30, -.20)), ((.14, .34, .20), (.14, .34, .10)), ((.16, .44, .26), (.16, .40, .16)), ((.16, .46, .26), (.16, .42, .16)), ((.12, .22, .10), (.12, .20, -.04)), ((.08, .12, .12), (.10, .10, -.16))]))
whirl_set('w_gun', 1, RB)
# --- THE BOXING GLOVES (Colin, Dec 25: "big punches and melee launches ... an acrobatic boxer"): each is half a metre wide, so the fists stay away from his belly, his face and one another. Everything bigger than with bare fists, further back and further through
GUARD = dict(hips=(0, -.10, .02), tilt=7, yaw=-16, spine=4, neck=-8, face=12, L=(.24, .06, .44), R=(.32, -.02, .30), l=(.08, 0, .18), r=(.12, 0, -.18), toe=(4, 18), low=1)
# JAB: the left one straight out of the shoulder, the right one stays at his chin
a = dict(hips=(.03, -.17, -.12), tilt=4, roll=5, yaw=14, twist=26, spine=2, neck=-6, face=-32, L=(.34, .06, -.02), R=(.30, .04, .34), l=(.08, 0, .20), r=(.12, 0, -.16), toe=(0, 8), low=.8)
c = dict(hips=(0, -.13, .30), tilt=18, roll=-3, yaw=-26, twist=-34, spine=5, neck=-12, face=42, L=(.14, .12, .95), R=(.36, .06, .16), l=(.06, 0, .56), r=(.12, 0, -.38), toe=(0, 50), low=0)
JAB = [a, d(a, hips=(.05, -.19, -.16), twist=32, L=(.36, .06, -.08)), dict(hips=(.01, -.10, .10), tilt=16, yaw=-6, twist=-4, spine=4, neck=-9, L=(.24, .06, .30), R=(.34, .04, .26), l=(.06, .12, .40), r=(.12, 0, -.30), toe=(0, 40), low=.6), d(c, hips=(0, -.11, .22), twist=-22, yaw=-18, L=(.18, .12, .80)),
  c, d(c, hips=(0, -.13, .34), twist=-40, L=(.12, .12, .95)), d(c, hips=(0, -.13, .16), tilt=11, yaw=-20, twist=-14, face=26, L=(.18, .04, .50), low=.8, l=(.08, 0, .36), r=(.12, 0, -.26), toe=(0, 30)), GUARD]
save('b_jab', JAB)
# CROSS: the right one, hips and all, the back foot turns with it
a = dict(hips=(-.05, -.19, -.16), tilt=2, roll=-7, yaw=-34, twist=-44, spine=-2, neck=-4, face=54, L=(.22, .08, .42), R=(.44, .10, -.16), l=(.08, 0, .22), r=(.12, 0, -.18), toe=(0, 6), low=.8)
c = dict(hips=(.03, -.15, .34), tilt=24, roll=5, yaw=32, twist=42, spine=6, neck=-15, face=-54, L=(.40, .02, .06), R=(.14, .16, .95), l=(.08, 0, .56), r=(.12, .02, -.42), toe=(0, 62), low=0)
CROSS = [a, d(a, hips=(-.07, -.21, -.20), twist=-52, R=(.46, .12, -.24)), dict(hips=(-.01, -.09, .12), tilt=22, yaw=-4, twist=-8, spine=5, neck=-11, face=8, L=(.32, .04, .26), R=(.36, .10, .16), l=(.06, .12, .42), r=(.12, .02, -.40), toe=(0, 60), low=.6), d(c, hips=(.02, -.12, .26), yaw=20, twist=24, face=-30, R=(.18, .16, .80)),
  c, d(c, hips=(.03, -.15, .38), twist=50, R=(.12, .16, .95)), d(c, hips=(.01, -.15, .18), tilt=14, yaw=16, twist=20, face=-28, spine=4, neck=-9, L=(.30, .02, .24), R=(.16, .02, .46), low=.8, l=(.08, 0, .36), r=(.12, 0, -.28), toe=(0, 34)), GUARD]
save('b_cross', CROSS)
# WIDE HOOK: the left one, arm like a crane, from far behind him all the way across to his right
a = dict(hips=(.08, -.22, -.12), tilt=6, roll=11, yaw=38, twist=56, spine=2, neck=-5, face=-66, L=(.52, .16, -.26), R=(.22, .06, .42), l=(.14, 0, -.10), r=(.10, 0, .16), toe=(8, 0), low=.4)
c = dict(hips=(-.05, -.19, .26), tilt=18, roll=-9, yaw=-36, twist=-50, spine=5, neck=-10, face=62, L=(-.26, .10, .56), R=(.52, -.02, -.14), l=(.16, 0, -.36), r=(.10, 0, .50), toe=(50, 0), out=(0, 12), low=.1)
HOOK = [a, d(a, hips=(.10, -.25, -.15), twist=64, L=(.52, .20, -.34)), dict(hips=(.03, -.12, .06), tilt=18, roll=5, yaw=12, twist=16, spine=4, neck=-8, face=-18, L=(.64, .14, .10), R=(.36, .02, .24), l=(.12, .06, -.34), r=(.08, .12, .34), toe=(60, 0), low=.1), d(c, hips=(-.01, -.15, .18), yaw=-14, twist=-20, roll=-3, face=28, L=(.30, .14, .58)),
  c, d(c, hips=(-.07, -.20, .29), twist=-60, L=(-.32, .08, .52)), d(c, hips=(-.03, -.16, .14), tilt=11, yaw=-24, twist=-26, roll=-4, face=38, L=(.06, .04, .50), R=(.40, .0, .10), low=.7, l=(.12, 0, -.22), r=(.10, 0, .30), toe=(26, 0)), d(GUARD, yaw=-18)]
save('b_hook', HOOK)
# SPINNING UPPERCUT: down into his knees, once round himself on the way up, the right one straight to the sky
a = dict(hips=(-.03, -.36, -.06), tilt=26, roll=-7, yaw=-30, twist=-46, spine=6, neck=-16, face=50, L=(.26, .06, .38), R=(.36, -.44, -.10), l=(.10, 0, .18), r=(.14, 0, -.14), toe=(0, 16), out=(8, 8), low=.6)
c = dict(hips=(.02, .16, .20), tilt=-9, roll=5, yaw=22, twist=30, spine=-5, neck=2, face=-34, L=(.40, -.32, .02), R=(.02, .66, .26), l=(.10, .30, .16), r=(.12, .08, -.24), toe=(20, 70), low=.2)
UPPER = [a, d(a, hips=(-.04, -.41, -.08), twist=-54, R=(.36, -.46, -.16)), d(a, hips=(0, -.20, .06), tilt=12, whirl=120, twist=-20, yaw=-10, face=10, R=(.34, -.24, .30), r=(.10, .10, -.20), toe=(20, 50)), d(c, hips=(.01, .02, .14), whirl=245, tilt=0, twist=8, yaw=8, R=(.16, .24, .50), l=(.10, .20, .10)),
  d(c, whirl=360), d(c, whirl=378, hips=(.02, .22, .20), tilt=-13, R=(-.02, .68, .18), l=(.10, .36, .18)), dict(hips=(0, -.12, .10), tilt=6, yaw=6, twist=10, spine=0, neck=-4, L=(.30, -.10, .28), R=(.24, .30, .40), l=(.08, 0, .22), r=(.12, 0, -.20), toe=(6, 24), low=.6, whirl=360), d(GUARD, whirl=360)]
save('b_upper', UPPER)
# in the air: jab and cross with the legs behind him, for the flurry; then both of them down
AIRL = [((.10, .30, .16), (.12, .20, -.20)), ((.10, .32, .16), (.12, .22, -.22)), ((.10, .24, .0), (.10, .24, -.30)), ((.12, .24, .06), (.14, .20, -.44)), ((.12, .30, .18), (.16, .16, -.50)), ((.12, .30, .18), (.16, .16, -.52)), ((.10, .20, .12), (.12, .14, -.26)), ((.08, .14, .12), (.10, .12, -.16))]
save('b_jabA', fly(JAB, AIRL)); save('b_crossA', fly(CROSS, [(r, l) for l, r in AIRL]))
a = dict(hips=(0, -.10, -.10), tilt=-14, spine=-8, neck=8, L=(.14, .60, .04), R=(.14, .60, .04)); c = dict(hips=(0, -.16, .18), tilt=40, spine=9, neck=-24, L=(.06, -.20, .56), R=(.06, -.20, .56))
save('b_hammer', fly([a, d(a, tilt=-19, L=(.14, .60, -.06), R=(.14, .60, -.06)), d(a, tilt=0, spine=0, neck=0, L=(.12, .58, .28), R=(.12, .58, .28)), d(c, tilt=22, spine=5, neck=-14, L=(.08, .24, .60), R=(.08, .24, .60)), c, d(c, tilt=46, L=(.06, -.28, .52), R=(.06, -.28, .52)), d(c, tilt=18, spine=4, neck=-10, L=(.20, -.10, .46), R=(.24, -.12, .40)), GUARD],
  [((.14, .30, -.24), (.14, .30, -.34)), ((.14, .34, -.28), (.14, .34, -.38)), ((.14, .30, -.10), (.14, .30, -.20)), ((.14, .34, .20), (.14, .34, .10)), ((.16, .44, .26), (.16, .40, .16)), ((.16, .46, .26), (.16, .42, .16)), ((.12, .22, .10), (.12, .20, -.04)), ((.08, .12, .12), (.10, .10, -.16))]))
# held up: the right one as far back as it goes, the left one points; he trembles with it (a loop)
b0 = dict(hips=(-.06, -.26, -.16), tilt=2, roll=-9, yaw=-42, twist=-54, spine=-3, neck=-3, face=68, L=(.16, .10, .52), R=(.46, .16, -.36), l=(.08, 0, .28), r=(.14, 0, -.22), toe=(0, 4), low=.6)
save('b_wound', [b0, d(b0, hips=(-.065, -.27, -.17), R=(.47, .18, -.38)), d(b0, hips=(-.055, -.265, -.16), R=(.45, .17, -.37)), d(b0, hips=(-.065, -.255, -.17), R=(.47, .15, -.38)), d(b0, hips=(-.06, -.265, -.165), R=(.46, .17, -.36)), d(b0, hips=(-.055, -.26, -.17), R=(.45, .16, -.38)), d(b0, hips=(-.065, -.265, -.16), R=(.47, .17, -.37)), b0])
# let go: flat behind the glove, a long line from his boots to the leather
c = dict(hips=(.03, .06, .40), tilt=52, roll=5, yaw=30, twist=40, spine=5, neck=-28, face=-50, L=(.48, -.34, -.34), R=(.08, .34, .92), l=(.10, .26, -.44), r=(.12, .40, -.62), toe=(70, 78), low=.3)
save('b_big', [d(b0, hips=(-.08, -.28, -.20)), dict(hips=(0, -.06, .14), tilt=32, yaw=0, twist=-4, spine=5, neck=-16, L=(.36, .0, .10), R=(.40, .14, .20), l=(.08, .14, .30), r=(.12, .10, -.46), toe=(20, 70)), d(c, tilt=46), c, c, d(c, tilt=55, twist=46), d(c, l=(.10, .32, -.42), r=(.12, .36, -.62)), c])
# rocket: out of the knees, straight up behind the right one
c = dict(hips=(.02, .12, .06), tilt=-10, roll=4, yaw=16, twist=24, spine=-5, neck=6, face=-26, L=(.36, -.42, -.06), R=(.0, .70, .14), l=(.10, .16, -.06), r=(.12, .34, .14), toe=(66, 40), low=.2)
save('b_rocket', [a := dict(hips=(-.03, -.38, -.06), tilt=24, roll=-6, yaw=-24, twist=-36, spine=6, neck=-16, face=40, L=(.26, .04, .38), R=(.34, -.42, .0), l=(.10, 0, .14), r=(.14, 0, -.12), toe=(0, 16), low=.6), d(c, hips=(0, -.10, .10), tilt=6, twist=-6, yaw=0, face=0, R=(.20, .20, .46), l=(.10, 0, .10), r=(.12, 0, -.20), toe=(10, 60)), d(c, R=(.06, .62, .28)), c, c, d(c, tilt=-13), c, c])
# both of them ahead, flying
c = dict(hips=(0, .04, .30), tilt=50, spine=5, neck=-28, L=(.14, .34, .92), R=(.14, .34, .92), l=(.12, .30, -.52), r=(.12, .34, -.58), toe=(74, 76), low=.3)
save('b_double', [dict(hips=(0, -.30, -.16), tilt=22, spine=6, neck=-16, L=(.40, -.10, -.18), R=(.40, -.10, -.18), l=(.12, 0, .10), r=(.12, 0, -.14), toe=(0, 14)), dict(hips=(0, -.06, .12), tilt=36, spine=5, neck=-20, L=(.32, .06, .28), R=(.32, .06, .28), l=(.12, .10, -.24), r=(.12, .06, -.42), toe=(50, 70)), c, c, c, d(c, tilt=54), d(c, l=(.12, .26, -.52), r=(.12, .38, -.56)), c])
# THE TORNADO (Colin, Dec 25: "like almost like a tornado punch"; fight.js, SWIRL.gloves; the turning itself is the game's). Drawn turning to his LEFT, to the right it is the mirror. 0, 1 wound up low the other way; 2, 3, 4 a top: upright on the toes of one foot, both arms pulled out straight by the gloves; 5 the right one far behind; 6 comes round and up; 7 further; 8 skids; 9, 10 dizzy, the gloves hang down and pull him about
a = dict(hips=(-.03, -.36, -.04), tilt=24, roll=-6, yaw=-34, twist=-54, spine=7, neck=-14, face=62, L=(-.10, -.06, .52), R=(.50, -.26, -.34), l=(.16, 0, .10), r=(.16, 0, -.10), toe=(10, 0), out=(6, 10), low=.4)
w = dict(hips=(.0, .10, .0), tilt=-3, roll=6, twist=6, spine=-2, neck=2, L=(.93, .20, .22), R=(.93, .12, -.22), l=(-.02, .12, .0), r=(-.02, .46, .20), toe=(66, 40), low=0)
c = dict(hips=(.03, -.10, .34), tilt=2, roll=8, yaw=36, twist=48, spine=-3, neck=-4, face=-52, L=(.56, -.20, -.30), R=(-.02, .56, .74), l=(.10, 0, .56), r=(.12, .02, -.44), toe=(0, 66), out=(6, 0), low=0)
z = dict(hips=(.13, -.13, .03), tilt=12, roll=15, yaw=10, twist=8, spine=6, neck=9, L=(.42, -.62, .16), R=(.34, -.66, .10), l=(.22, 0, .10), r=(.10, .03, -.08), toe=(0, 22), out=(16, 10), low=.1)
save('b_torn', [a, d(a, hips=(-.04, -.42, -.05), twist=-62, R=(.50, -.22, -.42)), w, d(w, roll=-7, tilt=5, L=(.93, .06, .22), R=(.93, .28, -.22)), d(w, roll=1, tilt=-8, hips=(0, .13, 0), L=(.93, .24, .18), R=(.93, .20, -.24), r=(-.02, .54, .16)),
  dict(hips=(-.01, -.26, .10), tilt=20, roll=-6, yaw=-14, twist=-30, spine=4, neck=-10, face=32, L=(.40, .06, .34), R=(.74, -.34, -.40), l=(.08, .08, .42), r=(.12, 0, -.32), toe=(0, 44), low=0), c, d(c, hips=(.05, -.07, .36), tilt=-6, twist=60, R=(-.14, .74, .58)),
  dict(hips=(0, -.30, -.16), tilt=-14, roll=5, yaw=24, twist=26, spine=-3, neck=8, face=-30, L=(.84, .06, .30), R=(.52, .36, .66), l=(.28, 0, .40), r=(.24, 0, -.12), toe=(-16, 8), out=(24, 20), low=0), z, d(z, hips=(-.13, -.11, -.03), tilt=-5, roll=-15, yaw=-10, twist=-8, spine=-2, neck=-6, L=(.34, -.66, .02), R=(.42, -.62, .14), l=(.10, .03, -.06), r=(.22, 0, .10), toe=(22, 0), out=(10, 16)), d(GUARD, hips=(0, -.13, 0))])
# --- how he stands and walks with them: up and down on his toes, two bounces, the weight from one foot to the other, the fists going a little against it (a loop, 30 pictures)
B = []
for i in range(31):
    t = i / 30 * 2 * np.pi; u = abs(np.sin(t)); s = np.cos(t); B.append(d(GUARD, hips=(.025 * s, -.15 + .085 * u, .02), roll=2.5 * s, tilt=8 - 2 * u, twist=4 * s, L=(.24, .06 + .03 * np.sin(2 * t), .44 + .02 * s), R=(.32, -.02 - .03 * np.sin(2 * t + .6), .30 - .02 * s), l=(.08, .05 * max(0, np.sin(t)), .18), r=(.12, .05 * max(0, -np.sin(t)), -.18), toe=(4 + 22 * u, 18 + 16 * u)))
save('b_guard', B)
