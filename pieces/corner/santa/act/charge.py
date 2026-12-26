"""python3 -B charge.py <glb with the clip rest (the elf: calm)> <folder with wound.json> [only these names] -> how he stands while a thumb is held (fight.js: STANCE), and the three big things his bare fists do.
Colin, Dec 26, on the crouch he had: "really stupid. We need to make that much more like action charge". d_*: DOWN held, coiled low and wide, the weapon far back at his hip. u_*: UP held, tall, the weapon high behind him; the bare fist goes round like a windmill.
Both as arcade.py's r_* (its put(), its sizes): 25 pictures, 15 a second: 0 to 12 it tightens with the charge, 12 to 24 he trembles, round and round. u_fist is one turn of the windmill, 25 pictures. The step itself while he walks is low_*.json's and legs_*'s."""
import sys, os; sys.dont_write_bytecode = True
ONLY = sys.argv[3:]; __file__ = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'arcade.py'); _s = open(__file__).read(); exec(_s.split('# HOOK:')[0]); _save = save
def save(name, K, fps=30):
    if not ONLY or name in ONLY: _save(name, K, fps)
def shake(name, f):
    """f(u): the pose at so much charge; from the full one on he trembles"""
    K = []
    for i in range(25):
        u = min(1, i / 12); t = i / 12 * 2 * np.pi; m = .25 + .9 * u; k = f(u * u * (3 - 2 * u)); H = k['hips']; r = k['R']; a, b = np.sin(2 * t), np.sin(3 * t + 1)
        K.append(d(k, hips=(H[0] + .005 * m * b, H[1] - .007 * m * a, H[2]), twist=k['twist'] + 1.6 * m * b, roll=k['roll'] + .8 * m * a, R=(r[0], r[1] + .014 * m * a, r[2] + .012 * m * b)))
    save(name, K, 15)
def between(a, b): return lambda u: {k: (tuple(x + (y - x) * u for x, y in zip(a[k], b[k])) if isinstance(b[k], tuple) else a[k] + (b[k] - a[k]) * u if isinstance(b[k], (int, float)) else b[k]) for k in b}
# --- DOWN: the front knee over its boot, the other leg long behind, the chest turned away, chin down, eyes where he will go
LOW0 = dict(hips=(-.03, -.24, -.06), tilt=24, roll=-5, yaw=-12, twist=-50, spine=5, neck=-12, face=54, L=(.14, -.12, .50), R=(.40, -.40, -.30), l=(.12, 0, .38), r=(.20, 0, -.30), toe=(0, 20), out=(6, 34), low=.3)
LOW1 = dict(hips=(-.07, -.35, -.14), tilt=33, roll=-9, yaw=-16, twist=-66, spine=6, neck=-17, face=70, L=(.10, -.04, .56), R=(.38, -.28, -.50), l=(.14, 0, .46), r=(.26, 0, -.40), toe=(0, 26), out=(8, 40), low=.3)
shake('d_fist', between(LOW0, LOW1))
W = dict(bend=30, far=.6, low=0)
shake('d_cane', between(d(LOW0, **W, C=(-.40, -.40, -1)), d(LOW1, **W, R=(.42, -.34, -.44), C=(-.30, -.05, -1))))
shake('d_bell', between(d(LOW0, **W, C=(-.35, -.60, -.85)), d(LOW1, **W, R=(.40, -.32, -.46), C=(-.25, -.30, -1))))
# both hands full: both far back, like wings
WING = dict(yaw=-8, twist=-10, face=16, roll=-3)
shake('d_twin', between(d(LOW0, **W, **WING, L=(.46, -.40, -.26), R=(.46, -.40, -.30), C=(-.6, -.35, -.9), D=(.6, -.35, -.9)), d(LOW1, **W, **WING, L=(.50, -.22, -.42), R=(.50, -.22, -.46), C=(-.55, .1, -1), D=(.55, .1, -1))))
shake('d_glove', between(d(LOW0, **WING, far=.6, L=(.42, -.36, -.26), R=(.42, -.36, -.30)), d(LOW1, **WING, far=.6, L=(.46, -.20, -.42), R=(.46, -.20, -.46))))
# a gun: at his hip, its mouth ahead, the free hand reaches out before it
shake('d_gun', between(d(LOW0, **W, R=(.34, -.44, -.14), C=(-.05, .05, 1)), d(LOW1, **W, R=(.36, -.36, -.30), C=(-.05, .10, 1))))
# --- UP: tall, on the back leg, leaning away
TALL0 = dict(hips=(-.03, -.08, -.06), tilt=0, roll=-5, yaw=-10, twist=-42, spine=-2, neck=0, face=44, L=(.14, .10, .50), R=(.34, .40, -.14), l=(.06, 0, .24), r=(.12, 0, -.16), toe=(0, 6), out=(4, 24), low=.2)
TALL1 = dict(hips=(-.07, -.03, -.13), tilt=-9, roll=-9, yaw=-14, twist=-58, spine=-5, neck=2, face=62, L=(.12, .20, .54), R=(.32, .52, -.26), l=(.04, .20, .30), r=(.10, 0, -.14), toe=(-14, 4), out=(4, 28), low=.2)
shake('u_cane', between(d(TALL0, **W, C=(-.20, .80, -.50)), d(TALL1, **W, C=(-.10, .35, -1))))
shake('u_bell', between(d(TALL0, **W, R=(.30, .48, -.10), C=(-.15, .30, -1)), d(TALL1, **W, R=(.24, .60, -.18), C=(-.05, -.40, -1))))
shake('u_twin', between(d(TALL0, **W, yaw=-10, twist=-10, face=18, L=(.46, .34, -.04), R=(.46, .34, -.06), C=(-.6, .75, -.4), D=(.6, .75, -.4)), d(TALL1, **W, yaw=-10, twist=-10, face=18, L=(.46, .50, -.16), R=(.46, .50, -.18), C=(-.5, .5, -.9), D=(.5, .5, -.9))))
# the windmill: back, up, over, down ahead of him; the whole man goes with it
K = []
for i in range(25):
    t = i / 24 * 2 * np.pi; s, c = np.sin(t), np.cos(t)
    K.append(d(TALL1, hips=(-.05, -.10 + .05 * s, -.08 + .05 * c), tilt=2 + 8 * c, roll=-6 - 4 * s, yaw=-24 + 8 * c, twist=-22 + 22 * c, face=42 - 26 * c, spine=0, R=(.36, .04 + .62 * s, .04 + .60 * c), l=(.06, .0, .28), r=(.12, 0, -.18), toe=(0, 14 + 10 * c), out=(4, 20)))
save('u_fist', K, 25)
# --- THE GIANT PUNCH: 0, 1 the arm stands still far behind him; 2 the step; 3 the fist comes; 4 through; 5, 6 he stands in it; 7 back
a = dict(hips=(-.09, -.26, -.26), tilt=-6, roll=-14, yaw=-46, twist=-60, spine=-6, neck=0, face=80, L=(.08, .10, .52), R=(.44, .10, -.52), l=(.04, .16, .30), r=(.18, 0, -.24), toe=(-16, 0), out=(0, 30))
c = dict(hips=(.05, -.27, .50), tilt=33, roll=6, yaw=40, twist=50, spine=5, neck=-20, face=-64, L=(.42, .10, -.46), R=(-.02, .10, .66), l=(.12, 0, .74), r=(.14, .04, -.62), toe=(0, 74), out=(8, 0))
save('k_giant', [a, d(a, hips=(-.10, -.30, -.30), twist=-66, R=(.42, .16, -.56)), dict(hips=(-.02, -.04, .10), tilt=18, roll=-6, yaw=-26, twist=-40, spine=3, neck=-10, face=52, L=(.24, .08, .40), R=(.50, .22, -.34), l=(.05, .36, .52), r=(.10, .02, -.48), toe=(-20, 62)), d(c, hips=(.02, -.18, .36), yaw=10, twist=10, face=-14, R=(.34, .14, .52), L=(.36, .06, .10), l=(.10, .06, .70)),
  c, d(c, hips=(.06, -.29, .55), twist=58, R=(-.08, .10, .65)), d(c, hips=(.04, -.24, .36), tilt=22, yaw=26, twist=34, face=-44, L=(.34, -.06, -.10), R=(.02, .0, .56), l=(.12, 0, .58), r=(.14, 0, -.40), toe=(0, 50)), d(READY, hips=(0, -.16, .06))])
# --- THE SHOULDER BARGE, the way he goes is z: 0 down behind his shoulder; 1, 2, 3, 4 four steps of it, belly and shoulder ahead, the arm across him; 5 the last push; 6, 7 he digs his heels in; 8 shrugs, upright
b = dict(hips=(.0, -.20, .14), tilt=30, roll=6, yaw=44, twist=22, spine=3, neck=-14, face=-62, L=(.40, -.20, -.36), R=(-.10, -.34, .30), out=(10, 0), low=.8)
save('v_barge', [d(b, hips=(-.02, -.32, -.16), tilt=36, yaw=20, twist=6, face=-24, l=(.12, 0, .34), r=(.16, 0, -.30), toe=(0, 24)),
  d(b, l=(.06, .04, .56), r=(.10, .22, -.56), toe=(-12, 70)), d(b, hips=(0, -.13, .15), l=(.08, 0, .06), r=(.08, .34, -.06), toe=(10, 50)), d(b, l=(.10, .22, -.56), r=(.06, .04, .56), toe=(70, -12)), d(b, hips=(0, -.13, .15), l=(.08, .34, -.06), r=(.08, 0, .06), toe=(50, 10)),
  d(b, hips=(.02, -.14, .36), tilt=12, spine=-6, neck=-2, roll=12, L=(.52, .06, -.36), l=(.10, .06, .56), r=(.12, .14, -.44), toe=(-10, 70)),
  dict(hips=(0, -.30, -.18), tilt=-14, roll=5, yaw=30, twist=16, spine=-3, neck=8, face=-42, L=(.60, .20, .10), R=(.40, .0, .34), l=(.26, 0, .44), r=(.24, 0, -.06), toe=(-18, 0), out=(24, 20)), dict(hips=(0, -.22, -.10), tilt=-6, roll=3, yaw=24, twist=10, spine=0, neck=4, face=-32, L=(.50, .0, .12), R=(.38, -.10, .28), l=(.22, 0, .32), r=(.20, 0, -.08), toe=(-8, 0), out=(22, 18)),
  d(READY, hips=(0, -.13, 0))])
# --- THE HAT OVER HIS SHOULDER, his back to them: 0, 1 his right hand goes up for it (hatthrow.js leads it), hip out, looking back past his shoulder; 2 over the shoulder; 3 the arm runs out behind him; 4 he stands there
p = dict(hips=(.05, -.08, .02), tilt=8, roll=8, yaw=10, twist=10, spine=4, neck=0, face=40, L=(.34, -.30, .02), R=(.26, .40, .16), l=(.10, 0, .10), r=(.10, 0, -.08), toe=(0, 20), out=(14, 10))
o = dict(hips=(-.04, -.12, -.08), tilt=-16, roll=-10, yaw=-20, twist=-30, spine=-6, neck=-4, face=-60, L=(.44, -.06, .30), R=(.30, .46, -.44), l=(.14, .10, .30), r=(.12, 0, -.10), toe=(-14, 0), out=(14, 16))
save('v_hat', [p, d(p, hips=(.06, -.12, .06), tilt=16, face=54), o, d(o, tilt=-10, twist=-38, face=-70, R=(.52, .10, -.46), l=(.14, 0, .22)), dict(hips=(.05, -.07, 0), tilt=-2, roll=6, yaw=-6, twist=-14, spine=-1, neck=0, face=-56, L=(.36, -.28, .08), R=(.44, -.22, -.24), l=(.10, 0, .14), r=(.10, 0, -.06), toe=(0, 6), out=(16, 14))])
