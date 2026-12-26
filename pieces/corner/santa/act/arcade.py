"""python3 -B arcade.py <glb with the clip rest (the elf: calm)> <folder with wound.json> -> k_hook.json, k_back.json, k_spin.json, k_belly.json, k_haymaker.json (fists), c_*.json (cane, bell), a_*.json (in the air), g_*.json (a gun, on the ground and in the air) for arcade.js.
The arcade style shows POSES, not a movement (Colin, Dec 25): eight pictures a blow. 0 START, 1 the same, a little further; 2 and 3 on the way (smear); 4 CONTACT; 5 the same, further still; 6 springing back; 7 READY for whatever comes.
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
def put(hips=(0, 0, 0), tilt=0, roll=0, yaw=0, twist=0, spine=0, neck=0, L=(.24, -.40, .04), R=(.24, -.40, .04), l=(0, 0, 0), r=(0, 0, 0), toe=(0, 0), out=(0, 0), whirl=0, face=0, low=0, C=None, both=0, D=None):
    """x = to his left, y up, z the way he strikes. hips: moved by; tilt, spine (each of three), neck: degrees forward; roll: to his left; yaw: of the hips, twist: of the chest on top of that (all to his left).
    L, R = the fists, from their shoulders (x outwards); l, r = the feet, from where they stand (x outwards); toe: degrees on tiptoe; out: feet turned outwards; whirl: the whole pose turned; face: the head turned back; low: elbows down.
    C = which way the thing in his right fist points (cane, bell, gun): forearm and wrist turn as far as they go; both: the left hand on it as well, so far up the handle. D = C for a second thing, in his left fist"""
    q, T = R0.copy(), T0.copy(); T[h] = T0[h] + qrot(qinv(pq), A(*hips)); turn(q, T, 'Hips', tilt, yaw, roll)
    for n in SPINE: turn(q, T, n, spine, twist / 3, roll / 4)
    turn(q, T, 'Neck', neck, face / 2); turn(q, T, 'Head', neck, face / 2)
    for k, (s, x, H, f) in enumerate((('Left', 1, L, l), ('Right', -1, R, r))):
        end = qmul(Y(out[k] * x), qmul(rotvec(np.radians(np.array([[toe[k], 0, 0]], float)))[0], W0[I[s + 'Foot']])); limb(q, T, LEG(s), P0[I[s + 'Foot']] + A(f[0] * x, f[1], f[2]), A(.3 * x, 0, 1), end)
        W, X = fk(q, T); limb(q, T, ARM(s), X[I[s + 'Arm']] + A(H[0] * x, H[1], H[2]), A((.8 - .45 * low) * x, -.15 - .7 * low, -.6), None)
    if C is not None: aim(q, T, C)
    if D is not None: aim(q, T, D, 'Left')
    if both: W, X = fk(q, T); limb(q, T, ARM('Left'), X[I['RightHand']] + un(qrot(W[I['RightHand']], U)) * both * Z, A(.9, -.2, -.3), None)
    for j, i in FR: q[j] = FIST[j]; q[i] = FIST[j] * np.array([1, -1, -1, 1])
    if whirl: W, _ = fk(q, T); q[h] = qmul(qinv(pq), qmul(Y(whirl), W[h])); T[h] = qrot(qinv(pq), qrot(Y(whirl), qrot(pq, T[h])))
    return q, T[h]
# the thing's own way in his hand, and how far a wrist bends
W1, P1 = W0, P0; U = un(qrot(qinv(W1[I['RightHand']]), P1[I['weapon_tip_2']] - P1[I['weapon_root_right']])); BEND = 58
def aim(q, T, C, s='Right'):
    V = U if s == 'Right' else U * np.array([-1, 1, 1]); e, w = I[s + 'ForeArm'], I[s + 'Hand']; W, X = fk(q, T); f = un(X[w] - X[e]); c, C = un(qrot(W[w], V)), un(C); flat = lambda v: un(v - f * (v @ f)); a, b = flat(c), flat(C); t = np.clip(np.arctan2(np.cross(a, b) @ f, a @ b), -1.9, 1.9)
    q[e] = qmul(qinv(W[g.par[e]]), qmul(rotvec((f * t * .55)[None])[0], W[e])); W1 = qmul(rotvec((f * t)[None])[0], W[w]); c = un(qrot(W1, V)); n = np.cross(c, C); a = np.arctan2(np.linalg.norm(n), c @ C); W1 = qmul(rotvec((un(n + 1e-9) * min(a, np.radians(BEND)))[None])[0], W1); W, _ = fk(q, T); q[w] = qmul(qinv(W[e]), W1)
def save(name, K):
    RR, TT = [np.array(v) for v in zip(*[put(**k) for k in K])]
    for i in range(1, len(RR)): RR[i] *= np.where((RR[i] * RR[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    json.dump({'fps': 30, 'frames': len(RR), 'hips': [round(float(v), 4) for v in TT.ravel()], 'tr': {n: [round(float(v), 4) for v in RR[:, i].ravel()] for i, n in enumerate(g.names) if n.startswith('mixamorig')}}, open(os.path.join(OUT, name + '.json'), 'w'), separators=(',', ':'))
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
def cane(K, C, both=(0,) * 8): return [d(k, C=c, both=b) for k, c, b in zip(K, C, both)]
R7 = d(READY, R=(.26, -.08, .30))
a = dict(hips=(-.06, -.17, -.14), tilt=2, roll=-9, yaw=-34, twist=-46, spine=-3, neck=-3, face=52, L=(.10, .06, .40), R=(.46, .24, -.22), l=(.06, 0, .22), r=(.12, 0, -.16), toe=(0, 6))
c = dict(hips=(.05, -.18, .26), tilt=18, roll=7, yaw=26, twist=36, spine=6, neck=-12, face=-46, L=(.54, -.12, -.20), R=(-.04, .02, .60), l=(.08, 0, .52), r=(.14, 0, -.40), toe=(0, 46), out=(8, 0))
SWEEP = [a, d(a, hips=(-.08, -.19, -.17), twist=-52), dict(hips=(-.02, -.10, .10), tilt=24, roll=-4, yaw=-10, twist=-14, spine=6, neck=-10, face=12, L=(.30, -.05, .20), R=(.58, .06, .08), l=(.05, .10, .40), r=(.10, .02, -.42), toe=(0, 60)), d(c, hips=(.02, -.14, .20), twist=16, yaw=12, face=-20, R=(.26, .04, .56)),
  c, d(c, hips=(.07, -.19, .28), twist=48, R=(-.22, .02, .56)), d(c, hips=(.02, -.15, .14), tilt=10, yaw=14, twist=24, face=-30, spine=3, neck=-7, L=(.28, -.06, .14), R=(-.02, -.06, .44), low=.7, l=(.08, 0, .34), r=(.12, 0, -.26), toe=(0, 26)), R7]
CS = [(-.4, .8, -.6), (-.3, .8, -.8), (-.95, .2, -.35), (-.6, .1, .8), (.3, .05, 1), (.95, .05, .4), (.7, .5, .5), (-.1, .8, .5)]
save('c_sweep', cane(SWEEP, CS))
a = dict(hips=(.08, -.19, -.08), tilt=8, roll=10, yaw=34, twist=44, spine=6, neck=-6, face=-52, L=(.36, -.26, -.20), R=(-.36, .16, .30), l=(.12, 0, .06), r=(.10, 0, -.04), toe=(6, 10))
c = dict(hips=(-.05, -.12, .22), tilt=4, roll=-9, yaw=-22, twist=-20, spine=-5, neck=2, face=30, L=(.46, -.16, -.26), R=(.44, .08, .44), l=(.10, 0, -.34), r=(.12, 0, .46), toe=(44, 0), out=(0, 10))
BACK = [a, d(a, hips=(.10, -.21, -.10), twist=50), dict(hips=(.03, -.10, .08), tilt=14, roll=4, yaw=10, twist=14, spine=2, neck=-6, face=-14, L=(.44, -.14, -.08), R=(-.08, .12, .55), l=(.10, .02, -.34), r=(.08, .10, .34), toe=(56, 0)), d(c, hips=(-.02, -.11, .18), yaw=-10, twist=-8, face=10, R=(.24, .10, .56)),
  c, d(c, hips=(-.06, -.12, .23), twist=-36, roll=-12, R=(.62, .12, .04)), d(c, hips=(-.02, -.13, .12), yaw=-18, twist=-14, spine=-1, neck=-1, face=24, L=(.30, -.06, .10), R=(.38, -.02, .34), low=.7, l=(.10, 0, -.18), r=(.10, 0, .28), toe=(24, 0)), R7]
CB = [(.6, .8, -.3), (.7, .7, -.5), (.8, .2, .6), (.3, .1, 1), (-.45, .05, .9), (-1, .1, -.1), (-.7, .5, .5), (-.1, .8, .5)]
save('c_back', cane(BACK, CB))
a = dict(hips=(.04, -.27, -.04), tilt=20, roll=4, yaw=30, twist=52, spine=9, neck=-10, face=-60, L=(.26, -.10, -.30), R=(-.40, -.02, .24), l=(.14, 0, .04), r=(.12, 0, -.02), toe=(0, 20))
c = dict(hips=(0, -.07, .20), tilt=6, roll=-10, yaw=-18, twist=-14, spine=-3, neck=0, face=26, L=(.58, .10, -.06), R=(.42, .06, .46), l=(.42, .34, -.26), r=(.02, 0, .14), toe=(40, 0), out=(20, 10))
w = d(c, roll=-6, yaw=-10, twist=-20, L=(.56, .06, .12), R=(.60, .04, .06), l=(.22, .22, -.22)); out = (-1, 0, .15); turned = lambda v, a: tuple(qrot(Y(a), np.array(v, float)))
K = [d(a, C=(.8, .2, -.5)), d(a, hips=(.05, -.29, -.05), twist=60, C=(.7, .2, -.7)), d(w, C=out, whirl=-110), d(w, C=out, whirl=-235), d(c, C=(-.5, .05, .9)), d(c, whirl=-18, roll=-13, L=(.58, .16, -.08), C=(-.6, .05, .8)), d(c, hips=(0, -.12, .10), roll=-3, twist=-10, yaw=-16, L=(.40, -.04, .14), R=(.36, -.06, .34), l=(.18, .04, -.10), toe=(20, 0), C=(-.6, .5, .6)), d(R7, C=CB[7])]
save('c_spin', K)
# both hands, from far behind his head down in front of his boots
a = dict(hips=(0, -.12, -.16), tilt=-14, spine=-8, neck=8, R=(-.12, .56, -.06), l=(.06, .10, .26), r=(.12, 0, -.14), toe=(-20, 10), C=(.1, .35, -1), both=.17)
c = dict(hips=(0, -.30, .22), tilt=42, spine=10, neck=-26, R=(-.18, -.22, .52), l=(.18, 0, .34), r=(.18, 0, -.22), toe=(0, 34), out=(14, 14), C=(.05, -.35, 1), both=.17)
SMASH = [a, d(a, hips=(0, -.14, -.20), tilt=-19, C=(.1, .1, -1)), dict(hips=(0, .14, .06), tilt=-4, spine=-4, neck=0, R=(-.12, .60, .16), l=(.10, .26, .12), r=(.10, .20, -.22), toe=(30, 50), C=(.05, 1, -.1), both=.17), dict(hips=(0, .04, .18), tilt=20, spine=5, neck=-14, R=(-.16, .34, .50), l=(.14, .12, .28), r=(.14, .06, -.26), toe=(10, 50), C=(.05, .6, .85), both=.17),
  c, d(c, hips=(0, -.33, .23), tilt=47, C=(.05, -.5, .95)), d(c, hips=(0, -.20, .12), tilt=20, spine=6, neck=-12, R=(-.10, -.16, .46), C=(0, .35, .9)), d(R7, C=CB[7])]
save('c_smash', SMASH)
# --- in the air: the same arms, legs drawn up and flying behind
def fly(K, L):
    o = []
    for i, k in enumerate(K): lx, rx = L[min(i, len(L) - 1)]; h = k['hips']; o.append(d(k, hips=(h[0], h[1] * .3 + .04, h[2] * .5), l=lx, r=rx, toe=(35, 45), out=(8, 8)))
    return o
UP = [((.10, .34, .20), (.12, .22, -.20)), ((.10, .36, .20), (.12, .24, -.22)), ((.10, .20, -.10), (.10, .30, -.30)), ((.12, .22, .10), (.14, .20, -.44)), ((.12, .28, .22), (.16, .16, -.50)), ((.12, .28, .22), (.16, .16, -.52)), ((.10, .18, .12), (.12, .14, -.24)), ((.08, .12, .12), (.10, .10, -.16))]
save('a_sweep', fly(cane(SWEEP, CS), UP)); save('a_back', fly(cane(BACK, CB), UP))
save('a_smash', fly(SMASH, [((.14, .30, -.24), (.14, .30, -.34)), ((.14, .34, -.28), (.14, .34, -.38)), ((.14, .30, -.10), (.14, .30, -.20)), ((.14, .34, .20), (.14, .34, .10)), ((.16, .44, .26), (.16, .40, .16)), ((.16, .46, .26), (.16, .42, .16)), ((.12, .22, .10), (.12, .20, -.04)), ((.08, .12, .12), (.10, .10, -.16))]))
# --- THE WHIRLWIND (fight.js, SWIRL): he turns round himself in the game, here only how he looks doing it: 0, 1 wound up low; 2, 3, 4 low, leaning out against it, arms flung wide; 5 braces himself; 6, 7 dizzy, to one side and to the other
def whirl_set(name, C):
    a = dict(hips=(.02, -.26, -.04), tilt=18, roll=4, yaw=32, twist=50, spine=8, neck=-10, face=-46, L=(.30, -.06, -.28), R=(-.36, .02, .28), l=(.16, 0, .04), r=(.16, 0, -.06), toe=(0, 14))
    w = dict(hips=(.03, -.24, .02), tilt=6, roll=13, yaw=0, twist=-16, spine=0, neck=0, face=22, L=(.60, .12, -.10), R=(.62, .02, .02), l=(.34, .16, -.20), r=(.06, 0, .06), toe=(34, 0), out=(20, 14))
    K = [a, d(a, hips=(.03, -.30, -.05), twist=58), w, d(w, hips=(.0, -.21, .05), tilt=15, roll=5, L=(.60, .02, -.04), R=(.60, .14, -.04), l=(.30, .26, -.14)), d(w, hips=(-.04, -.25, -.02), tilt=-3, roll=17, L=(.58, .24, -.06), R=(.62, -.08, .06), l=(.40, .10, -.10)),
      dict(hips=(0, -.27, -.12), tilt=-8, roll=-6, yaw=12, twist=20, spine=-4, neck=6, face=-24, L=(.56, .16, .20), R=(.50, .10, .28), l=(.26, 0, .34), r=(.24, 0, -.10), toe=(-14, 6), out=(24, 20)),
      dict(hips=(.10, -.12, .02), tilt=8, roll=13, yaw=8, twist=8, spine=4, neck=6, L=(.42, -.04, .22), R=(.40, .06, .14), low=.5, l=(.18, 0, .10), r=(.10, .03, -.08), toe=(0, 20), out=(14, 10)),
      dict(hips=(-.10, -.10, -.02), tilt=-6, roll=-13, yaw=-8, twist=-8, spine=-2, neck=-4, L=(.42, .08, .12), R=(.40, -.06, .22), low=.5, l=(.10, .03, -.06), r=(.18, 0, .10), toe=(20, 0), out=(10, 14))]
    save(name, cane(K, [(.8, .3, -.5), (.7, .25, -.7), (-1, .05, .1), (-1, .2, 0), (-1, -.1, .15), (-.9, .4, .3), (-.6, -.3, .7), (-.7, -.35, .5)]) if C else K)
whirl_set('w_fist', 0); whirl_set('w_cane', 1)
# --- TWO OF THEM, a cane or a bell in each fist (docs/HANDS.md): scissors from both sides, flung open again, the wheel, both of them down
def two(k, C): return d(k, C=C, D=(-C[0], C[1], C[2]))
T7 = two(d(READY, L=(.24, .0, .34), R=(.26, -.08, .30)), (-.1, .8, .5))
a = dict(hips=(0, -.15, -.16), tilt=-6, spine=-7, neck=4, L=(.50, .24, -.22), R=(.52, .18, -.26), l=(.08, 0, .22), r=(.12, 0, -.18), toe=(-6, 8))
c = dict(hips=(0, -.18, .28), tilt=20, spine=8, neck=-14, L=(-.08, -.04, .58), R=(-.08, .10, .58), l=(.08, 0, .50), r=(.14, 0, -.40), toe=(0, 46), out=(8, 0), low=.2)
CROSSED = [two(a, (-.6, .7, -.6)), two(d(a, hips=(0, -.17, -.20), tilt=-10), (-.6, .6, -.8)), two(dict(hips=(0, -.10, .10), tilt=12, spine=2, neck=-8, L=(.60, .10, .10), R=(.60, .10, .10), l=(.05, .10, .40), r=(.10, .02, -.42), toe=(0, 60)), (-1, .15, .1)), two(d(c, hips=(0, -.14, .20), L=(.26, .0, .56), R=(.26, .08, .56)), (-.5, .1, .9)),
  two(c, (.62, .05, .8)), two(d(c, hips=(0, -.19, .30), tilt=24, L=(-.22, -.04, .54), R=(-.22, .10, .54)), (.95, .05, .4)), two(d(c, hips=(0, -.15, .14), tilt=12, spine=5, neck=-9, L=(.02, -.06, .46), R=(.02, .04, .46), low=.6, l=(.08, 0, .34), r=(.12, 0, -.26), toe=(0, 26)), (.6, .5, .6)), T7]
a = dict(hips=(0, -.24, -.10), tilt=26, spine=9, neck=-18, L=(-.30, -.04, .32), R=(-.30, .12, .34), l=(.12, 0, .10), r=(.12, 0, -.08), toe=(4, 10), out=(6, 6))
c = dict(hips=(0, -.06, .24), tilt=-8, spine=-8, neck=8, L=(.52, .16, .26), R=(.52, .16, .26), l=(.10, 0, .44), r=(.14, 0, -.36), toe=(0, 50), out=(8, 8))
OPENED = [two(a, (.8, .5, -.2)), two(d(a, hips=(0, -.27, -.13), tilt=31), (.85, .4, -.4)), two(d(a, hips=(0, -.14, .08), tilt=10, spine=2, neck=-6, L=(-.02, .08, .54), R=(-.02, .16, .54)), (.6, .1, .8)), two(d(c, hips=(0, -.08, .18), tilt=0, spine=-3, L=(.28, .14, .52), R=(.28, .14, .52)), (-.3, .1, 1)),
  two(c, (-.85, .1, .5)), two(d(c, hips=(0, -.04, .27), tilt=-13, L=(.62, .22, -.02), R=(.62, .22, -.02)), (-1, .2, -.15)), two(d(c, hips=(0, -.11, .12), tilt=0, spine=-1, neck=-1, L=(.40, .02, .30), R=(.40, -.02, .30), low=.6, l=(.10, 0, .30), r=(.12, 0, -.24), toe=(0, 24)), (-.7, .5, .5)), T7]
a = dict(hips=(.04, -.29, -.04), tilt=20, roll=4, yaw=30, twist=52, spine=9, neck=-10, face=-60, L=(.34, -.02, -.32), R=(-.36, .0, .26), l=(.14, 0, .04), r=(.12, 0, -.02), toe=(0, 20))
c = dict(hips=(0, -.05, .20), tilt=6, roll=-9, yaw=-18, twist=-10, spine=-3, neck=0, face=24, L=(.62, .12, -.02), R=(.52, .08, .40), l=(.42, .36, -.26), r=(.02, 0, .14), toe=(40, 0), out=(20, 10))
w = d(c, roll=-5, yaw=-8, twist=-6, L=(.64, .08, .04), R=(.64, .06, .04), l=(.24, .24, -.24))
WHEEL = [d(a, C=(.8, .2, -.5), D=(.5, .3, -.8)), d(a, hips=(.05, -.32, -.05), twist=60, C=(.7, .2, -.7), D=(.2, .3, -.9)), d(w, C=(-1, .1, .1), D=(1, .1, -.1), whirl=-110), d(w, C=(-1, -.05, .1), D=(1, .2, -.1), whirl=-235), d(c, C=(-.6, .05, .85), D=(.9, .2, -.4), whirl=-360), d(c, whirl=-378, roll=-13, C=(-.7, .05, .75), D=(.8, .2, -.6)), d(c, whirl=-360, hips=(0, -.12, .10), roll=-3, twist=-10, yaw=-16, L=(.44, .0, .16), R=(.38, -.04, .34), l=(.18, .04, -.10), toe=(20, 0), C=(-.6, .5, .6), D=(.6, .6, .4)), d(T7, whirl=-360)]
a = dict(hips=(0, -.12, -.16), tilt=-14, spine=-8, neck=8, L=(.12, .60, -.02), R=(.12, .60, -.02), l=(.06, .10, .26), r=(.12, 0, -.14), toe=(-20, 10))
c = dict(hips=(0, -.31, .22), tilt=44, spine=10, neck=-26, L=(.10, -.20, .54), R=(.10, -.20, .54), l=(.18, 0, .34), r=(.18, 0, -.22), toe=(0, 34), out=(14, 14))
DOWN = [two(a, (-.2, .4, -1)), two(d(a, hips=(0, -.15, -.21), tilt=-20), (-.25, .0, -1)), two(d(a, hips=(0, .16, .08), tilt=-2, spine=-2, neck=0, L=(.14, .62, .22), R=(.14, .62, .22), l=(.10, .30, .12), r=(.10, .24, -.22), toe=(30, 50)), (-.15, 1, .0)), two(d(c, hips=(0, .02, .18), tilt=20, spine=5, neck=-14, L=(.12, .30, .56), R=(.12, .30, .56), l=(.14, .12, .28), r=(.14, .06, -.26), toe=(10, 50)), (-.1, .6, .85)),
  two(c, (-.05, -.3, 1)), two(d(c, hips=(0, -.34, .23), tilt=49), (-.05, -.45, .95)), two(d(c, hips=(0, -.20, .12), tilt=20, spine=6, neck=-12, L=(.20, -.14, .46), R=(.20, -.14, .46)), (-.15, .4, .9)), T7]
save('t_cross', CROSSED); save('t_open', OPENED); save('t_wheel', WHEEL); save('t_smash', DOWN); save('t_crossA', fly(CROSSED, UP)); save('t_openA', fly(OPENED, UP)); save('t_smashA', fly(DOWN, [((.14, .30, -.24), (.14, .30, -.34))] * 3 + [((.16, .40, .20), (.16, .36, .10))] * 3 + [((.10, .16, .10), (.12, .16, -.10))]))
a = dict(hips=(.02, -.26, -.04), tilt=18, roll=4, yaw=32, twist=50, spine=8, neck=-10, face=-46, L=(.36, .02, -.32), R=(-.34, .04, .30), l=(.16, 0, .04), r=(.16, 0, -.06), toe=(0, 14), C=(.8, .3, -.5), D=(.3, .5, -.8))
w = dict(hips=(.03, -.24, .02), tilt=6, roll=13, twist=-8, L=(.64, .12, .0), R=(.64, .04, .02), l=(.34, .16, -.20), r=(.06, 0, .06), toe=(34, 0), out=(20, 14), face=22, C=(-1, .0, .1), D=(1, .15, -.1))
save('w_twin', [a, d(a, hips=(.03, -.30, -.05), twist=58), w, d(w, hips=(0, -.21, .05), tilt=15, roll=5, L=(.64, .04, .04), R=(.64, .14, -.02), l=(.30, .26, -.14), C=(-1, .2, 0)), d(w, hips=(-.04, -.25, -.02), tilt=-3, roll=17, l=(.40, .10, -.10), C=(-1, -.1, .15), D=(1, .25, 0)),
  dict(hips=(0, -.27, -.12), tilt=-8, roll=-6, yaw=12, twist=20, spine=-4, neck=6, face=-24, L=(.56, .16, .20), R=(.50, .10, .28), l=(.26, 0, .34), r=(.24, 0, -.10), toe=(-14, 6), out=(24, 20), C=(-.9, .4, .3), D=(.9, .4, .3)),
  dict(hips=(.10, -.12, .02), tilt=8, roll=13, yaw=8, twist=8, spine=4, neck=6, L=(.42, -.04, .22), R=(.40, .06, .14), low=.5, l=(.18, 0, .10), r=(.10, .03, -.08), toe=(0, 20), out=(14, 10), C=(-.6, -.3, .7), D=(.6, -.4, .7)), dict(hips=(-.10, -.10, -.02), tilt=-6, roll=-13, yaw=-8, twist=-8, spine=-2, neck=-4, L=(.42, .08, .12), R=(.40, -.06, .22), low=.5, l=(.10, .03, -.06), r=(.18, 0, .10), toe=(20, 0), out=(10, 14), C=(-.7, -.35, .5), D=(.7, -.2, .5))])
save('t_wound', [d(a, hips=(.02 + .006 * (i % 2), -.26 - .008 * (i % 3), -.04), twist=50 + 1.5 * (i % 2)) for i in range(8)] + [a])
# ROUND THE CANE (Colin, Dec 25; santa/sideways.js): the pivot is on his RIGHT, he goes the way he faces (z), feet first. 0 the cane up; 1 the crook goes into the ground beside him; 2, 3, 4 he hangs on it, lying on the air, both boots ahead and outwards; 5 his boots are down, he leans away and pulls; 6 it comes out (from here on he looks the way he travels); 7 the blow; 8 further; 9 braces himself
v0 = dict(hips=(.08, -.14, -.06), tilt=-6, roll=10, yaw=-6, twist=-14, spine=-3, neck=2, face=-24, L=(.46, .16, .14), R=(.30, .58, .06), l=(.20, 0, .10), r=(.06, .16, .10), toe=(0, 20), C=(.15, 1, -.25), D=(.9, .5, .2))
v1 = dict(hips=(-.12, -.22, .04), tilt=14, roll=-20, yaw=-10, twist=-16, spine=3, neck=-4, face=-26, L=(.54, .30, -.10), R=(.48, -.34, .12), l=(.26, .06, -.18), r=(.20, 0, .18), toe=(40, 0), C=(-.72, -.70, .05), D=(.9, .5, -.3))
v2 = dict(hips=(.06, -.30, .02), tilt=-46, roll=-20, yaw=6, twist=-10, spine=-3, neck=14, face=10, L=(.56, .22, -.18), R=(.52, -.34, .06), l=(.42, .30, .74), r=(-.22, .20, .84), toe=(-18, -18), out=(10, 0), low=.2, C=(-.72, -.70, .0), D=(.9, .5, -.4))
v6 = dict(hips=(-.06, -.20, -.14), tilt=8, roll=-9, yaw=-34, twist=-46, spine=0, neck=-5, face=52, L=(.16, .06, .40), R=(.50, -.12, -.20), l=(.10, 0, .24), r=(.14, 0, -.18), toe=(0, 10), C=(-.55, -.25, -.8), D=(.4, .7, .5))
v7 = dict(hips=(.05, -.10, .28), tilt=8, roll=8, yaw=28, twist=38, spine=0, neck=-6, face=-46, L=(.56, -.10, -.24), R=(.0, .28, .62), l=(.08, 0, .54), r=(.14, .02, -.42), toe=(0, 56), out=(8, 0), C=(.25, .30, 1), D=(.8, .4, -.6))
v9 = dict(hips=(0, -.24, -.08), tilt=-6, roll=5, yaw=16, twist=20, spine=-2, neck=4, face=-26, L=(.50, .10, .24), R=(.10, .22, .54), l=(.24, 0, .34), r=(.20, 0, -.16), toe=(-12, 8), out=(20, 14), C=(.6, .8, .3), D=(.8, .5, .4))
save('v_cane', [v0, v1, v2, d(v2, tilt=-52, l=(.34, .40, .76), r=(-.26, .16, .86), L=(.54, .36, -.10)), d(v2, tilt=-42, roll=-24, l=(.46, .22, .78), r=(-.16, .30, .78), L=(.58, .12, -.24)),
  dict(hips=(.12, -.28, -.04), tilt=-8, roll=22, yaw=-10, twist=-16, spine=-2, neck=4, face=-20, L=(.50, .20, .20), R=(.56, -.30, .04), l=(.32, 0, .26), r=(.06, 0, -.08), toe=(-10, 0), out=(20, 10), C=(-.74, -.68, .0), D=(.8, .6, .2)), v6, v7, d(v7, hips=(.07, -.08, .30), tilt=0, twist=54, R=(-.20, .46, .48), C=(.85, .5, .1)), v9])
# THE BELL DRAGS HIM: the same arc. 0 swung far back; 1 heaved forward; 2, 3, 4 it flies ahead of him and he after it, arm stretched, boots dragging; 5 it stops, he does not; 6 up; 7 down on the ground; 8 deeper; 9 it lies there and he holds on to it
b2 = dict(hips=(-.04, -.20, .10), tilt=44, roll=-14, yaw=-12, twist=-16, spine=5, neck=-26, face=10, L=(.56, .26, -.30), R=(.20, .02, .64), l=(.14, .02, -.52), r=(.08, .10, -.66), toe=(66, 74), low=.1, C=(-.20, -.12, 1), D=(.9, .4, -.5))
save('v_bell', [dict(hips=(-.04, -.24, -.14), tilt=6, roll=-8, yaw=-30, twist=-44, spine=0, neck=-4, face=48, L=(.20, .04, .40), R=(.50, -.14, -.34), l=(.10, 0, .24), r=(.16, 0, -.18), toe=(0, 6), C=(-.4, -.3, -1), D=(.4, .7, .5)),
  dict(hips=(0, -.20, .04), tilt=16, roll=-8, yaw=0, twist=-6, spine=2, neck=-8, L=(.46, .10, -.06), R=(.34, -.24, .46), l=(.12, 0, .26), r=(.12, 0, -.28), toe=(0, 40), C=(-.3, -.35, 1), D=(.8, .5, -.2)), b2, d(b2, tilt=50, L=(.54, .36, -.18), l=(.12, .12, -.62), r=(.10, .02, -.54)), d(b2, tilt=40, roll=-19, L=(.58, .16, -.34), l=(.18, .0, -.50), r=(.06, .16, -.68), C=(-.3, -.05, 1)),
  dict(hips=(0, -.16, .22), tilt=30, roll=4, spine=4, neck=-16, L=(.44, .20, .20), R=(.12, .10, .60), l=(.10, 0, .42), r=(.12, 0, -.34), toe=(0, 44), C=(-.1, .3, 1), D=(.8, .5, .2)), *[d(SMASH[i], D=(.6, .7, .2)) for i in (2, 4, 5)], d(SMASH[6], C=(0, -.2, 1), D=(.6, .7, .2))])
# THE ROLLING BACKHAND, two of them (Colin, Dec 25), out to his right, looking the way he goes; the turning is the game's. 0, 1 his back to them, the fist far back at the other shoulder; 2 the back of it meets; 3 on past; 4, 5 over his shoulder he goes, bent, arms behind; 6 the second one, from above, his whole weight; 7 down past it; 8, 9 he looks for his balance, on one leg and on the other; 10 has it
a = dict(hips=(.10, -.24, -.12), tilt=16, roll=14, yaw=56, twist=58, spine=7, neck=-8, face=-84, L=(.34, -.24, -.22), R=(-.44, .16, .20), l=(.14, 0, .04), r=(.08, 0, .02), toe=(0, 20), low=.4)
c = dict(hips=(-.06, -.20, .32), tilt=6, roll=-12, yaw=-34, twist=-30, spine=-6, neck=2, face=44, L=(.70, .10, -.50), R=(.42, .22, .95), l=(.14, 0, -.46), r=(.14, 0, .56), toe=(50, 0), out=(0, 10), low=0)
e = dict(hips=(-.06, -.12, .30), tilt=18, roll=-20, yaw=-30, twist=-30, spine=3, neck=-8, face=44, L=(.56, .40, -.20), R=(.30, .10, .95), l=(.30, .44, -.46), r=(.06, 0, .40), toe=(60, 0), out=(10, 8), low=0)
m = dict(hips=(.02, -.24, .06), tilt=26, roll=-8, yaw=-10, twist=-34, spine=7, neck=-8, face=30, L=(.52, .06, .16), R=(.56, .10, -.26), l=(.14, .14, .14), r=(.06, 0, -.02), toe=(20, 20), low=.2)
z = dict(hips=(-.14, -.10, .10), tilt=20, roll=-20, yaw=-18, twist=-10, spine=4, neck=-4, face=14, L=(.56, .44, .0), R=(.52, -.16, .24), l=(.38, .30, -.16), r=(.04, 0, .20), toe=(30, 0), low=0)
save('w_back', [a, d(a, hips=(.12, -.28, -.15), twist=66, R=(-.46, .20, .16)), c, d(c, hips=(-.07, -.14, .28), twist=-50, R=(.95, .30, .20)), m, d(m, hips=(.03, -.20, .04), tilt=14, L=(.56, .20, .10), R=(.50, .34, -.20), l=(.10, .04, -.10), r=(.12, .16, .10)), e, d(e, hips=(-.07, -.20, .30), tilt=32, roll=-24, R=(.45, -.60, .70), l=(.30, .52, -.44)),
  z, d(z, hips=(.13, -.10, .0), tilt=-12, roll=18, yaw=6, twist=12, spine=-3, neck=6, face=-10, L=(.54, -.10, .20), R=(.54, .44, .10), l=(.06, 0, .12), r=(.34, .28, .24), toe=(0, -10)), d(READY, hips=(0, -.17, 0))])
# --- with a gun in his right fist: held by its middle, muzzle ahead, stock behind. How its barrel lies in RightHand is measured in the game (the big ones, assets/weapons/hold.js, G.swung)
U = un(A(*((-.94, .34, 0) if OUT.rstrip('/').endswith('elf') else (-.945, .31, .11)))); BEND = 66
save('g_sweep', cane(SWEEP, CS)); save('g_back', cane(BACK, CB)); GS = [d(k, both=.15 if k.get('both') else 0) for k in SMASH]
save('g_smash', GS); save('g_sweepA', fly(cane(SWEEP, CS), UP)); save('g_backA', fly(cane(BACK, CB), UP))
save('g_smashA', fly(GS, [((.14, .30, -.24), (.14, .30, -.34)), ((.14, .34, -.28), (.14, .34, -.38)), ((.14, .30, -.10), (.14, .30, -.20)), ((.14, .34, .20), (.14, .34, .10)), ((.16, .44, .26), (.16, .40, .16)), ((.16, .46, .26), (.16, .42, .16)), ((.12, .22, .10), (.12, .20, -.04)), ((.08, .12, .12), (.10, .10, -.16))]))
whirl_set('w_gun', 1)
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
