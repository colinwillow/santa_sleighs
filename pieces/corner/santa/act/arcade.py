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
def put(hips=(0, 0, 0), tilt=0, roll=0, yaw=0, twist=0, spine=0, neck=0, L=(.24, -.40, .04), R=(.24, -.40, .04), l=(0, 0, 0), r=(0, 0, 0), toe=(0, 0), out=(0, 0), whirl=0, face=0, low=0, C=None, both=0):
    """x = to his left, y up, z the way he strikes. hips: moved by; tilt, spine (each of three), neck: degrees forward; roll: to his left; yaw: of the hips, twist: of the chest on top of that (all to his left).
    L, R = the fists, from their shoulders (x outwards); l, r = the feet, from where they stand (x outwards); toe: degrees on tiptoe; out: feet turned outwards; whirl: the whole pose turned; face: the head turned back; low: elbows down.
    C = which way the thing in his right fist points (cane, bell, gun): forearm and wrist turn as far as they go; both: the left hand on it as well, so far up the handle"""
    q, T = R0.copy(), T0.copy(); T[h] = T0[h] + qrot(qinv(pq), A(*hips)); turn(q, T, 'Hips', tilt, yaw, roll)
    for n in SPINE: turn(q, T, n, spine, twist / 3, roll / 4)
    turn(q, T, 'Neck', neck, face / 2); turn(q, T, 'Head', neck, face / 2)
    for k, (s, x, H, f) in enumerate((('Left', 1, L, l), ('Right', -1, R, r))):
        end = qmul(Y(out[k] * x), qmul(rotvec(np.radians(np.array([[toe[k], 0, 0]], float)))[0], W0[I[s + 'Foot']])); limb(q, T, LEG(s), P0[I[s + 'Foot']] + A(f[0] * x, f[1], f[2]), A(.3 * x, 0, 1), end)
        W, X = fk(q, T); limb(q, T, ARM(s), X[I[s + 'Arm']] + A(H[0] * x, H[1], H[2]), A((.8 - .45 * low) * x, -.15 - .7 * low, -.6), None)
    if C is not None: aim(q, T, C)
    if both: W, X = fk(q, T); limb(q, T, ARM('Left'), X[I['RightHand']] + un(qrot(W[I['RightHand']], U)) * both * Z, A(.9, -.2, -.3), None)
    for j, i in FR: q[j] = FIST[j]; q[i] = FIST[j] * np.array([1, -1, -1, 1])
    if whirl: W, _ = fk(q, T); q[h] = qmul(qinv(pq), qmul(Y(whirl), W[h])); T[h] = qrot(qinv(pq), qrot(Y(whirl), qrot(pq, T[h])))
    return q, T[h]
# the thing's own way in his hand, and how far a wrist bends
W1, P1 = W0, P0; U = un(qrot(qinv(W1[I['RightHand']]), P1[I['weapon_tip_2']] - P1[I['weapon_root_right']])); BEND = 58
def aim(q, T, C):
    e, w = I['RightForeArm'], I['RightHand']; W, X = fk(q, T); f = un(X[w] - X[e]); c, C = un(qrot(W[w], U)), un(C); flat = lambda v: un(v - f * (v @ f)); a, b = flat(c), flat(C); t = np.clip(np.arctan2(np.cross(a, b) @ f, a @ b), -1.9, 1.9)
    q[e] = qmul(qinv(W[g.par[e]]), qmul(rotvec((f * t * .55)[None])[0], W[e])); W1 = qmul(rotvec((f * t)[None])[0], W[w]); c = un(qrot(W1, U)); n = np.cross(c, C); a = np.arctan2(np.linalg.norm(n), c @ C); W1 = qmul(rotvec((un(n + 1e-9) * min(a, np.radians(BEND)))[None])[0], W1); W, _ = fk(q, T); q[w] = qmul(qinv(W[e]), W1)
def save(name, K):
    RR, TT = [np.array(v) for v in zip(*[put(**k) for k in K])]
    for i in range(1, len(RR)): RR[i] *= np.where((RR[i] * RR[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    json.dump({'fps': 30, 'frames': len(RR), 'hips': [round(float(v), 4) for v in TT.ravel()], 'tr': {n: [round(float(v), 4) for v in RR[:, i].ravel()] for i, n in enumerate(g.names) if n.startswith('mixamorig')}}, open(os.path.join(OUT, name + '.json'), 'w'), separators=(',', ':'))
    W, X = fk(RR[4], np.where(np.arange(len(T0))[:, None] == h, TT[4], T0)); print(name, 'fists at the contact, metres in front of him: L %.2f R %.2f, up L %.2f R %.2f' % (X[I['LeftHand']][2], X[I['RightHand']][2], X[I['LeftHand']][1], X[I['RightHand']][1]))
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
# --- with a gun in his right fist: held by its middle, muzzle ahead, stock behind. How its barrel lies in RightHand is measured in the game (the big ones, assets/weapons/hold.js, G.swung)
U = un(A(*((-.94, .34, 0) if OUT.rstrip('/').endswith('elf') else (-.945, .31, .11)))); BEND = 66
save('g_sweep', cane(SWEEP, CS)); save('g_back', cane(BACK, CB)); GS = [d(k, both=.15 if k.get('both') else 0) for k in SMASH]
save('g_smash', GS); save('g_sweepA', fly(cane(SWEEP, CS), UP)); save('g_backA', fly(cane(BACK, CB), UP))
save('g_smashA', fly(GS, [((.14, .30, -.24), (.14, .30, -.34)), ((.14, .34, -.28), (.14, .34, -.38)), ((.14, .30, -.10), (.14, .30, -.20)), ((.14, .34, .20), (.14, .34, .10)), ((.16, .44, .26), (.16, .40, .16)), ((.16, .46, .26), (.16, .42, .16)), ((.12, .22, .10), (.12, .20, -.04)), ((.08, .12, .12), (.10, .10, -.16))]))
whirl_set('w_gun', 1)
