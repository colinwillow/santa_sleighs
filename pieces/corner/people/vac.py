"""python3 -B vac.py elf_raw.glb elf_vac.json : how the elf stands, trots, floats and empties with his vacuum (roger.js). Drawn by hand as poses (santa/act/arcade.py, its put()), here as loops of N frames, 15 a second.
Both fists are on the pipe: the right one at its end by his hip, the left one further down. The pipe itself is laid through the two fists (vac.js), so nothing has to be bent to it."""
import sys, os, json; sys.dont_write_bytecode = True
AC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../santa/act'); OUTF = sys.argv[2]; sys.argv[2] = os.path.join(AC, 'elf'); __file__ = os.path.join(AC, 'arcade.py')
exec(open(__file__).read().split('# HOOK:')[0])
C = {}; s = lambda u, p=0.: float(np.sin((u + p) * 2 * np.pi)); up = lambda u, p=0.: max(0., s(u, p))
def loop(name, n, f, once=False):
    K = [put(**f(i / (n - 1 if once else n))) for i in range(n)] + ([] if once else [put(**f(0.))]); R, H = [np.array(v) for v in zip(*K)]
    for i in range(1, len(R)): R[i] *= np.where((R[i] * R[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    R, H = R[::2], H[::2]; C[name] = {'fps': 15, 'frames': len(R), 'hips': [round(float(v), 4) for v in H.ravel()], 'tr': {x: [round(float(v), 4) for v in R[:, j].ravel()] for j, x in enumerate(g.names) if x.startswith('mixamorig') and not x.endswith(('_End', '4'))}}
    W, X = fk(K[0][0], np.where(np.arange(len(T0))[:, None] == h, K[0][1], T0)); print(name, len(R), 'right fist', X[I['RightHand']].round(2), 'left', X[I['LeftHand']].round(2))
G = dict(L=(-.02, -.44, .40), R=(.22, -.42, .02), low=.6)
# sucking: wide, bent over it, the pipe pushed out and drawn back
loop('suck', 36, lambda u: d(G, hips=(.02 * s(u), -.15, -.03 + .03 * s(u)), tilt=20, spine=5 + 2 * s(u, .1), neck=-15, yaw=-24 + 4 * s(u), twist=-24, face=40, L=(-.16, -.42 + .02 * s(u), .40 + .06 * s(u)), R=(.20, -.50, -.10 + .07 * s(u)), l=(.10, 0, .20), r=(.12, 0, -.18), toe=(0, 10), out=(12, 12)))
# nothing to do: the pipe across his belly, nozzle on the ground, he breathes
loop('stand', 60, lambda u: d(G, hips=(.02 * s(u), -.05 + .008 * s(u, .2), 0), tilt=6, spine=5 + 1.2 * s(u, .3), neck=-4, yaw=-20, twist=-20, face=34 + 8 * s(u), L=(-.14, -.46, .34), R=(.18, -.50, -.06), l=(.06, 0, .08), r=(.08, 0, -.06), out=(14, 14)))
# running with it (only what is above the hips is used): the pipe held up before his chest
loop('hug', 20, lambda u: d(G, tilt=10, spine=4, neck=-6, twist=-20 + 6 * s(u), face=16, L=(-.10, -.32 + .03 * s(u, .1), .36), R=(.18, -.48 + .03 * s(u), .02)))
# so light that only his toes are left: arms out, tiny steps on the spot of his weight
loop('tip', 24, lambda u: d(G, hips=(0, .05 + .02 * abs(s(u)), 0), tilt=4, spine=-3, neck=6, roll=4 * s(u), L=(.52, -.02 + .10 * s(u), .10), R=(.24, -.40, .06), l=(-.02, .10 * up(u), .13 * s(u, .25)), r=(-.02, .10 * up(u, .5), -.13 * s(u, .25)), toe=(52, 52)))
# in the air: hung up by his straps, he paddles
loop('float', 26, lambda u: d(G, hips=(0, .02, 0), tilt=-6 + 5 * s(u), spine=2, neck=8, roll=5 * s(u, .3), L=(.48, .02 + .22 * s(u), .16), R=(.26, -.36, .12), l=(.06, .20 + .12 * s(u), .30 * s(u, .25)), r=(.06, .20 + .12 * s(u, .5), -.30 * s(u, .25)), toe=(38, 38)))
# the nozzle up in Santa's sack, both arms high, he leans into it and shakes
loop('pour', 16, lambda u: d(G, hips=(.01 * s(u), -.02 + .02 * s(u), .06), tilt=6, spine=-3, neck=-14, yaw=-20, twist=-20, face=34, L=(-.14, .16 + .03 * s(u, .1), .46), R=(.04, -.12 + .03 * s(u), .20), l=(.07, 0, .20), r=(.08, 0, -.20), toe=(0, 26)))
# under Santa's arms and boots: down, the hat between his shoulders
loop('duck', 20, lambda u: d(G, hips=(0, -.40 + .01 * s(u), -.10), tilt=34, spine=14, neck=12, yaw=-14, twist=-20, face=24, L=(-.10, -.30, .34), R=(.08, -.34, .10), l=(.14, 0, .10), r=(.14, 0, -.06), toe=(14, 26), out=(22, 22)))
# dust: back, back ... and out with it
def sn(u): a = sm(u, 0, .42) * (1 - sm(u, .46, .54)); b = sm(u, .46, .54) * (1 - sm(u, .62, 1)); return d(G, hips=(0, -.05 - .10 * b, -.05 * a + .06 * b), tilt=6 - 12 * a + 30 * b, spine=4 - 8 * a + 12 * b, neck=-4 - 22 * a + 22 * b, yaw=-20, twist=-20, face=34, L=(-.14, -.46, .34), R=(.18, -.50, -.06), l=(.06, 0, .08), r=(.08, 0, -.06), out=(14, 14))
loop('sneeze', 51, sn, True)
json.dump(C, open(OUTF, 'w'), separators=(',', ':'))
