"""python3 -B vac.py elf_raw.glb elf_vac.json : how the elf stands, trots, floats and empties with his vacuum (roger.js). Drawn by hand as poses (santa/act/arcade.py, its put()), here as loops of N frames, 15 a second.
Both fists are on the pipe: the right one at its end by his hip, the left one further down. The pipe itself is laid through the two fists (vac.js), so nothing has to be bent to it."""
import sys, os, json; sys.dont_write_bytecode = True
AC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../santa/act'); OUTF = sys.argv[2]; sys.argv[2] = os.path.join(AC, 'elf'); __file__ = os.path.join(AC, 'arcade.py')
exec(open(__file__).read().split('# HOOK:')[0])
C = {}; s = lambda u, p=0.: float(np.sin((u + p) * 2 * np.pi)); up = lambda u, p=0.: max(0., s(u, p))
def loop(name, n, f, once=False, spread=False):
    K = [put(**f(i / (n - 1 if once else n))) for i in range(n)] + ([] if once else [put(**f(0.))]); R, H = [np.array(v) for v in zip(*K)]
    for i in range(1, len(R)): R[i] *= np.where((R[i] * R[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    if spread:
        for j in {k for x in FR for k in x}: R[:, j] = R0[j]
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
# --- a person at work (roger.js, ROGER.work)
# picking at single pieces: short pushes, a stop, a little poke to the side
def pk(u): a = .07 * s(u) + .05 * up(u * 2, .3); b = .05 * s(u, .2); return d(G, hips=(.03 * s(u, .1), -.17 - .02 * up(u, .5), -.02 + .3 * a), tilt=22 + 3 * s(u, .1), spine=6 + 2 * s(u, .1), neck=-12 + 3 * s(u * 2), yaw=-24 + 6 * s(u, .2), twist=-24, face=40 - 5 * s(u, .2), L=(-.16 + b, -.44 + .02 * s(u * 2), .40 + a), R=(.20 - b, -.51, -.08 + a), l=(.11, 0, .22), r=(.12, 0, -.16), out=(16, 20))
loop('pick', 54, pk)
# done: upright, the back of his left hand over his forehead, a breath out, back to the pipe
def wp(u): k = sm(u, .05, .26) * (1 - sm(u, .76, .97)); x = sm(u, .28, .70); b = sm(u, .55, .75) * (1 - sm(u, .8, 1)); return d(G, hips=(-.02 * k, -.05 - .03 * b, -.02 * k), tilt=6 - 7 * k + 6 * b, spine=5 - 6 * k + 5 * b, neck=-4 - 8 * k + 16 * b, yaw=-20 + 8 * k, twist=-20 + 10 * k, face=34 - 24 * k, L=(-.14 + k * (-.10 + .30 * x), -.46 + k * .76 - .04 * b, .34 + k * (.06 - .10 * x)), R=(.18, -.50, -.06), l=(.06, 0, .08), r=(.08, 0, -.06), out=(14, 14), low=.6 - .5 * k)
loop('wipe', 45, wp, True)
# the hose shaken out: up with the pipe, three hard jerks, listen
def sh(u): k = sm(u, 0, .18) * (1 - sm(u, .82, 1)); j = s(u * 5) * sm(u, .16, .24) * (1 - sm(u, .62, .70)); q = sm(u, .70, .78) * k; return d(G, hips=(0, -.05 - .03 * k + .02 * j, 0), tilt=6 + 4 * j - 2 * k, spine=5 + 3 * j, neck=-4 + 10 * k - 5 * j, roll=6 * q, yaw=-20, twist=-20, face=34 - 14 * k + 10 * q, L=(-.14 + .02 * k, -.46 + .32 * k + .10 * j, .34 + .02 * k), R=(.18, -.50 + .12 * k + .08 * j, -.06 + .06 * k), l=(.08, 0, .10), r=(.10, 0, -.08), out=(14, 14))
loop('shake', 45, sh, True)
# he looks the thing over: turns to the bag on his back, first over the one shoulder, then the pipe before his nose
def ck(u): a = sm(u, .03, .18) * (1 - sm(u, .40, .50)); b = sm(u, .52, .66) * (1 - sm(u, .88, 1)); return d(G, hips=(.03 * a, -.05 - .02 * b, 0), tilt=6 - 4 * a + 6 * b, spine=5 - 3 * a + 4 * b, neck=-4 + 5 * a + 10 * b, yaw=-20 - 10 * a, twist=-20 - 26 * a, face=34 - 86 * a - 14 * b + 5 * s(u * 5) * a, L=(-.14, -.46 + .24 * b, .34), R=(.18, -.50 + .10 * b, -.06 + .06 * b), l=(.06, 0, .08), r=(.08, 0, -.06), out=(14, 14))
loop('check', 75, ck, True)
# on his bottom in the snow or on a kerb: legs out, one foot rocks, the pipe across his lap
loop('sit', 72, lambda u: d(G, hips=(0, -.60, -.10), tilt=-4 + 1.5 * s(u), spine=7 + 1.5 * s(u, .2), neck=-2 + 4 * s(u, .6), yaw=0, twist=-10, face=14 * s(u, .1), L=(-.10, -.40, .32), R=(.16, -.42, .10), l=(.10, .05, .62), r=(.13, .05, .56), toe=(-58 + 14 * s(u * 2), -52), out=(16 + 6 * s(u * 2, .2), 26)))
# --- in Santa's fist, in the air, on somebody's head (throw.js). spread: his fingers open
loop('dangle', 18, lambda u: d(G, tilt=-4 + 4 * s(u), spine=5, neck=12 + 5 * s(u * 2), roll=5 * s(u), face=16 * s(u, .2), L=(.42 + .06 * s(u, .2), .06 + .26 * s(u), .16 + .14 * s(u, .3)), R=(.42 + .06 * s(u, .7), .06 - .26 * s(u), .16 - .14 * s(u, .3)), l=(.06, .20 + .12 * s(u), .32 * s(u, .25)), r=(.06, .20 - .12 * s(u), -.32 * s(u, .25)), toe=(34, 34), low=0), spread=True)
loop('flyr', 20, lambda u: d(G, tilt=2, spine=-5, neck=-16, roll=0, face=0, yaw=0, twist=8 * s(u), L=(.56, .22 + .10 * s(u * 2), .02), R=(.56, .22 - .10 * s(u * 2), .02), l=(.30, .16, .12 * s(u)), r=(.30, .16, -.12 * s(u)), toe=(50, 50), low=0), spread=True)
loop('ball', 10, lambda u: d(G, hips=(0, -.1, 0), tilt=30, spine=20, neck=26, yaw=0, twist=0, face=0, L=(-.02, -.36, .34), R=(-.02, -.36, .34), l=(.05, .40 + .02 * s(u), .26), r=(.05, .40 - .02 * s(u), .26), toe=(20, 20)))
loop('dizzy', 36, lambda u: d(G, hips=(0, -.60, -.10), tilt=-2 + 5 * s(u, .25), roll=9 * s(u), spine=5, neck=4 + 8 * s(u, .3), yaw=0, twist=0, face=16 * s(u, .1), L=(.02 + .04 * s(u), .16, .26), R=(.30, -.52, -.06), l=(.14, .05, .62), r=(.16, .05, .56), toe=(-50, -58), out=(22, 28)), spread=True)
def cl(u): a, b = up(u) ** 2, up(u, .5) ** 2; return d(G, tilt=8, spine=5 + 4 * (a + b), neck=-6 + 10 * (a + b), roll=5 * s(u), yaw=0, twist=10 * s(u), face=0, L=(.10, .34 - .36 * a, .06 + .34 * a), R=(.10, .34 - .36 * b, .06 + .34 * b), l=(.20, .34, .34), r=(.20, .34, .34), toe=(30, 30), low=0)
loop('cling', 14, cl)
loop('ledge', 20, lambda u: d(G, tilt=-4 + 5 * s(u), spine=0, neck=-14, roll=4 * s(u), yaw=0, twist=0, face=0, L=(-.02, .50, .12), R=(-.02, .50, .12), l=(.05, .14 + .10 * s(u), .26 * s(u, .25)), r=(.05, .14 - .10 * s(u), -.26 * s(u, .25)), toe=(30, 30)))
# --- held by Santa (throw.js, held.js): every one of them hangs, the legs and arms trail by themselves on top of it
# just picked up: he kicks with all he has and looks up at whoever dares
loop('kicks', 16, lambda u: d(G, tilt=-6 + 5 * s(u), spine=2 + 4 * s(u * 2), neck=-20, roll=8 * s(u), twist=10 * s(u, .25), face=-24, L=(.46, .02 + .30 * s(u), .22 * s(u, .3)), R=(.46, .02 - .30 * s(u), -.22 * s(u, .3)), l=(.06, .24 + .16 * s(u), .42 * s(u, .25)), r=(.06, .24 - .16 * s(u), -.42 * s(u, .25)), toe=(20, 20), low=0), spread=True)
# after a while: thumbs in his braces (crossed arms end up in his nose), nose in the air and away from Santa, only one foot jiggles
loop('sulk', 60, lambda u: d(G, tilt=2 + 1.5 * s(u), spine=6 + 1.5 * s(u, .2), neck=-20 + 3 * s(u, .4), roll=2 * s(u), yaw=0, twist=0, face=-38 + 6 * s(u, .1), L=(.12, -.34 + .012 * s(u, .2), .06), R=(.12, -.34 + .012 * s(u, .2), .06), l=(.03, .10, .05 + .03 * s(u)), r=(.03, .12 + .02 * s(u * 4), .02 + .06 * s(u * 4)), toe=(38, 30 + 14 * s(u * 4)), low=1))
# carried along: over there, that way! The other hand hangs, he pushes the finger forward again and again
loop('there', 30, lambda u: d(G, tilt=8, spine=2, neck=-14, roll=3 * s(u), yaw=0, twist=10, face=-16, L=(.26, -.46 + .04 * s(u), .02 - .08 * s(u)), R=(.40 + .03 * s(u * 2), .24 + .03 * s(u * 2), .26 + .06 * s(u * 2)), l=(.05, .14 + .06 * s(u), .14 * s(u, .25)), r=(.05, .14 - .06 * s(u), -.14 * s(u, .25)), toe=(34, 34), low=0))
# he is the club: rolled up, both arms round his head, he does not want to see it
loop('guard', 12, lambda u: d(G, tilt=16, spine=14 + 2 * s(u), neck=20, roll=3 * s(u), yaw=0, twist=0, face=0, L=(-.10, .20 + .01 * s(u), .20), R=(-.10, .24 - .01 * s(u), .22), l=(.05, .26 + .03 * s(u), .22), r=(.05, .26 - .03 * s(u), .22), toe=(24, 24), low=0))
# Santa hits him where he stands: up, everything flung out, down on one leg and the other, crooked
def hp(u): a = sm(u, 0, .12) * (1 - sm(u, .40, .55)); b = sm(u, .45, .62) * (1 - sm(u, .80, 1)); return d(G, hips=(.05 * b * s(u * 2), -.04 + .02 * a - .10 * b, -.05 * a), tilt=-14 * a + 14 * b, spine=4 - 8 * a + 6 * b, neck=-4 - 16 * a + 8 * b, roll=16 * a + 14 * b * s(u * 2.5), yaw=0, twist=20 * a, face=0, L=(.30 + .22 * a + .16 * b, -.30 + .52 * a + .16 * b * s(u * 3), .08), R=(.30 + .22 * a + .16 * b, -.30 + .60 * a - .16 * b * s(u * 3), .08), l=(.10 + .10 * a, .22 * a + .10 * b * up(u, .1), .10 * b), r=(.10 + .14 * a, .30 * a + .10 * b * up(u, .6), -.14 * a), toe=(30 * a, 30 * a), out=(16, 16), low=.2)
loop('hop', 27, hp, True, spread=True)
# more names on the command line: only those are written, into the file that is there
ONLY = sys.argv[3:]
if ONLY: C = {**json.load(open(OUTF)), **{k: C[k] for k in ONLY}}
json.dump(C, open(OUTF, 'w'), separators=(',', ':'))
