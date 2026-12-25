"""python3 -B gestures.py in.glb out.glb who : gestures the clip library does not have, made on top of a clip the figure already has in the file. The right hand goes through KEYS (metres, from the floor under him; z = where he looks, his right = -x), arm solved once here, nothing of it runs in the game.
left: the same for the left hand. loop: a clip that goes round; both hands stay where the keys say and `rub` moves them (times a clip, phase, wrist, fingers, palm).
wrist, fing: where the fingers point, palm: where the palm looks, hand: 0 as in the clip, 1 fist, 2 first finger out, 3 relaxed, 4 two fingers out (a cigarette), 5 flat, 6 a pencil between thumb and first finger. body: lean of the back, + forward; head: nod, + down."""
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
  # down behind the counter, one hand on her hair (the going down and the coming up are the melting of the clips, waitress.js)
  'duck': {'base': 'squat', 'len': 2.4, 'loop': 1, 'keys': [(0, [-.17, .925, .235], [.80, .02, .40], [.05, -1, .1], 5)], 'rub': (6, 0, [.004, .003, 0], [0, 0, 0], [0, 0, 0]), 'sway': (1, .12)},
  # takes it out of the ashtray, two pulls, puts it back
  'smoke': {'base': 'breath', 'len': 9, 'left': [(0, *HIP), (9, *HIP)], 'keys': [(0,), (.8, ASH, [.05, -.55, .8], [.1, -.8, -.6], 4), (1.0, ASH, [.05, -.55, .8], [.1, -.8, -.6], 4), (1.9, *LIPS), (2.8, *LIPS), (3.6, *CIG), (5.3, *CIG), (6.0, *LIPS), (6.7, *LIPS), (7.3, *CIG), (7.6, *CIG), (8.2, ASH, [.05, -.55, .8], [.1, -.8, -.6], 4), (8.35, ASH, [.05, -.55, .8], [.1, -.8, -.6], 4), (9,)], 'body': [(0, .03), (.8, .24), (1.0, .24), (1.8, .0), (3.2, -.03), (7.6, -.03), (8.2, .24), (8.4, .24), (9, .03)], 'head': [(0, 0), (.8, .1), (1.8, .06), (2.9, .04), (3.5, -.18), (5.3, -.18), (5.8, .0), (6.7, .05), (7.2, -.18), (7.6, -.18), (8.0, .1), (9, 0)], 'look': [(0, 0), (2.9, 0), (3.5, .30), (5.3, .30), (5.9, 0), (6.7, 0), (7.2, .30), (7.6, .30), (8.1, 0), (9, 0)]}}
# the elf and the present that is far too big for him (elf.js): he has it from below, flat hands under its near edge, his back bent backwards under the weight. SIDE = where he takes hold of it on the ground. keep = the clip underneath already goes round, laps = so many times of it, so that something happens only now and then
def both(w, f, p, n=5): return (w, f, p, n), ([-w[0], *w[1:]], [-f[0], *f[1:]], [-p[0], *p[1:]], n)
BOX, BOL = both([-.225, .455, .13], [.08, .10, 1], [.12, 1, 0]); LOW, LOL = both([-.345, .16, .25], [.10, -.42, 1], [1, .12, 0]); MID, MIL = both([-.25, .36, .17], [.08, .05, 1], [.35, 1, 0]); BOB = (2, 0, [0, .012, 0], [0, 0, 0], [0, 0, 0]); BENT = -.34; aside = lambda K, x: ([K[0][0] + x, *K[0][1:]], *K[1:])
ARM, ARL = both([-.30, 1.08, .05], [-.25, 1, .1], [.2, .1, 1], 5); EAR, EAL = both([-.215, .60, .44], [.45, .85, .10], [.9, -.45, .1], 1); GR = lambda *w: (list(w), [.40, .90, .02], [.9, -.4, .1], 1); GL = lambda *w: (list(w), [-.15, .98, .02], [-.98, -.15, .1], 1)
UPB, UPL = both([-.21, .84, .20], [.05, .55, 1], [.1, .6, .8]); OUT, OUL = both([-.20, .72, .32], [.0, .1, 1], [.1, -.5, .8]); POC, POL = both([-.285, .50, .055], [.32, -.85, .30], [1, .3, -.1], 1); PAD = ([.20, .47, .20], [-.62, .10, .55], [.1, 1, -.30], 5)
NOTE = ([-.115, .585, .235], [.72, -.42, .42], [-.2, -.75, -.6], 6); LICK = ([-.135, .665, .155], [.75, .42, .02], [.1, .1, -1], 6)
MOVES['elf'] = {
  'carry': {'base': 'walk', 'len': 0, 'loop': 1, 'keep': 1, 'keys': [(0, *BOX)], 'left': [(0, *BOL)], 'rub': BOB, 'rubl': BOB, 'body': [(0, BENT), (9, BENT)], 'head': [(0, .12), (9, .12)], 'sway': (1, .12)},
  # out to the left past it while the present goes to the right, back, and once more, further
  'peek': {'base': 'walk', 'len': 0, 'laps': 3, 'loop': 1, 'keep': 1, 'keys': [(0, *BOX), (.5, *aside(BOX, -.09)), (1.2, *aside(BOX, -.09)), (1.55, *aside(BOX, -.03)), (1.95, *aside(BOX, -.13)), (2.8, *aside(BOX, -.13)), (3.4, *BOX)], 'left': [(0, *BOL), (.5, *aside(BOL, -.09)), (1.2, *aside(BOL, -.09)), (1.55, *aside(BOL, -.03)), (1.95, *aside(BOL, -.13)), (2.8, *aside(BOL, -.13)), (3.4, *BOL)], 'rub': (6, *BOB[1:]), 'rubl': (6, *BOB[1:]), 'body': [(0, BENT), (.5, -.18), (2.9, -.18), (3.4, BENT)], 'head': [(0, .12), (9, .12)], 'side': [(0, 0), (.5, -.90), (1.2, -.84), (1.55, -.3), (1.95, -1.08), (2.8, -1.02), (3.35, 0)], 'step': [(0, 0), (.5, .15), (1.2, .15), (1.55, .10), (1.95, .26), (2.8, .26), (3.4, 0)], 'look': [(0, 0), (.5, -.25), (1.2, -.1), (1.95, -.35), (2.8, .05), (3.3, 0)]},
  'hold': {'base': 'dis', 'len': 4, 'loop': 1, 'keys': [(0, *BOX), (.7, *aside(BOX, -.12)), (1.7, *aside(BOX, -.12)), (2.3, *aside(BOX, .12)), (3.1, *aside(BOX, .12)), (3.8, *BOX)], 'left': [(0, *BOL), (.7, *aside(BOL, -.12)), (1.7, *aside(BOL, -.12)), (2.3, *aside(BOL, .12)), (3.1, *aside(BOL, .12)), (3.8, *BOL)], 'body': [(0, BENT), (.7, -.18), (3.2, -.18), (3.8, BENT), (4, BENT)], 'head': [(0, .12), (4, .12)], 'side': [(0, 0), (.7, -1.0), (1.7, -.95), (2.3, .95), (3.1, 1.0), (3.8, 0), (4, 0)], 'step': [(0, 0), (.7, .25), (1.7, .25), (2.3, -.25), (3.1, -.25), (3.8, 0)], 'look': [(0, 0), (.7, -.3), (1.7, 0), (2.3, .3), (3.1, 0), (3.8, 0)]},
  'heave': {'base': 'sigh', 'len': 2.0, 'keys': [(0,), (.55, *LOW), (.95, *LOW), (1.3, *MID), (1.7, *BOX), (2.0, *BOX)], 'left': [(0,), (.55, *LOL), (.95, *LOL), (1.3, *MIL), (1.7, *BOL), (2.0, *BOL)], 'body': [(0, 0), (.55, .75), (.95, .80), (1.35, .1), (1.62, BENT - .12), (2.0, BENT)], 'head': [(0, 0), (.55, -.3), (.95, -.35), (1.6, .12), (2, .12)]},
  # throws it at somebody: down into the knees of his back, up over his head and away (it leaves his hands at .62)
  'toss': {'base': 'dis', 'len': 1.5, 'keys': [(0, *BOX), (.30, *MID), (.58, *UPB), (.74, *OUT), (1.0, *OUT), (1.5,)], 'left': [(0, *BOL), (.30, *MIL), (.58, *UPL), (.74, *OUL), (1.0, *OUL), (1.5,)], 'body': [(0, BENT), (.30, .10), (.55, -.42), (.76, .50), (1.0, .42), (1.5, 0)], 'head': [(0, .12), (.30, -.1), (.76, -.35), (1.5, 0)]},
  # off he goes, arms in the air; squats behind something, hat pulled over his ears, trembling; leans out to his left to see whether it is over, twice
  'flee': {'base': 'goofy', 'len': 0, 'loop': 1, 'keep': 1, 'keys': [(0, *ARM)], 'left': [(0, *ARL)], 'rub': (2, 0, [.05, .02, .07], [.35, 0, .5], [0, 0, 0]), 'rubl': (2, 2.4, [.05, .02, .07], [.35, 0, .5], [0, 0, 0]), 'head': [(0, -.22), (9, -.22)]},
  'cower': {'base': 'low', 'len': 0, 'loop': 1, 'keep': 1, 'keys': [(0, *EAR)], 'left': [(0, *EAL)], 'rub': (22, 0, [.004, .005, 0], [0, .03, 0], [0, 0, 0]), 'rubl': (22, 1.5, [.004, .005, 0], [0, .03, 0], [0, 0, 0]), 'head': [(0, .10), (9, .10)]},
  'spy': {'base': 'low', 'len': 3.6, 'keys': [(0, *EAR), (.45, *GR(.12, .70, .25)), (1.15, *GR(.125, .70, .28)), (1.45, *GR(-.06, .65, .36)), (1.9, *GR(.27, .69, .18)), (3.0, *GR(.25, .70, .23)), (3.3, *EAR), (3.6, *EAR)], 'left': [(0, *EAL), (.45, *GL(.53, .58, .30)), (1.15, *GL(.54, .59, .25)), (1.45, *GL(.38, .60, .39)), (1.9, *GL(.66, .55, .28)), (3.0, *GL(.66, .555, .24)), (3.3, *EAL), (3.6, *EAL)], 'body': [(0, 0), (.45, -.45), (1.15, -.45), (1.45, -.1), (1.9, -.55), (3.0, -.55), (3.25, 0), (3.6, 0)], 'head': [(0, .10), (.45, -.1), (3.0, -.1), (3.3, .10), (3.6, .10)], 'side': [(0, 0), (.45, -.62), (1.15, -.58), (1.45, -.2), (1.9, -.80), (3.0, -.74), (3.25, 0), (3.6, 0)], 'step': [(0, 0), (.45, .16), (1.15, .16), (1.45, .10), (1.9, .24), (3.0, .24), (3.25, 0), (3.6, 0)], 'look': [(0, 0), (.5, -.2), (1.1, .15), (1.9, -.35), (2.5, .2), (3.0, 0), (3.6, 0)]},
  # what he does for himself: fists in his pockets, scratches his belly, licks the pencil and writes it down in his own hand, points things out
  'pockets': {'base': 'dwarf', 'len': 0, 'loop': 1, 'keep': 1, 'keys': [(0, *POC)], 'left': [(0, *POL)], 'body': [(0, -.06), (9, -.06)], 'head': [(0, .10), (9, .10)], 'sway': (1, .16)},
  'belly': {'base': 'sigh', 'len': 3.0, 'keys': [(0,), (.5, [-.17, .46, .235], [.85, .25, .10], [.1, 0, -1], 3), (2.5, [-.17, .46, .235], [.85, .25, .10], [.1, 0, -1], 3), (3.0,)], 'rub': (12, 0, [.012, .040, 0], [0, .25, 0], [0, 0, 0]), 'body': [(0, 0), (.5, -.16), (2.5, -.16), (3, 0)], 'head': [(0, 0), (.6, -.12), (2.4, -.12), (3, 0)]},
  'note': {'base': 'sigh', 'len': 4.6, 'keys': [(0,), (.6, *LICK), (1.25, *LICK), (1.7, *NOTE), (3.9, *NOTE), (4.6,)], 'left': [(0,), (.8, *PAD), (3.9, *PAD), (4.6,)], 'shake': (1.8, 3.6, 3.4, [.030, .004, -.012], [0, .05, 0]), 'body': [(0, 0), (.6, .02), (1.7, .02), (3.9, .02), (4.6, 0)], 'head': [(0, 0), (.6, .0), (1.25, .0), (1.7, .16), (3.7, .16), (4.6, 0)]},
  'point': {'base': 'sigh', 'len': 2.6, 'keys': [(0,), (.4, [-.30, .82, .26], [-.12, .10, 1], [.5, -1, 0], 2), (1.9, [-.30, .82, .26], [-.12, .10, 1], [.5, -1, 0], 2), (2.6,)], 'left': [(0,), (.4, *POL), (1.9, *POL), (2.6,)], 'shake': (.45, 1.7, 2.4, [0, .02, .06], [0, .12, 0]), 'body': [(0, 0), (.4, .10), (1.9, .10), (2.6, 0)], 'head': [(0, 0), (.4, 0), (1.9, 0), (2.6, 0)]}}
# the elf when he is played and nobody asks anything of him (santa/elfish.js): the same, and arms crossed, one foot tapping
MOVES['play'] = {'i_cross': {'base': 'dwarf', 'len': 0, 'loop': 1, 'keep': 1, 'keys': [(0, [.025, .635, .235], [.95, .12, -.28], [0, -.25, -1], 3)], 'left': [(0, [-.025, .595, .270], [-.95, .18, -.24], [0, -.2, -1], 3)], 'tap': 2.0, 'body': [(0, -.10), (9, -.10)], 'head': [(0, .08), (9, .08)], 'sway': (1, .22)}, **{'i_' + k: MOVES['elf'][k] for k in ('belly', 'note', 'pockets')}}
# there! He stands side-on, face to the camera, and throws his whole arm out to his right and a little back, jabbing; looks along it, then at Santa: well? (helper.js, taken out of the file by there.py)
THERE = ([-.55, .92, -.14], [-.93, .22, -.30], [.1, -1, 0], 2)
WALL = ([-.13, .78, .40], [.05, 1, .10], [0, -.1, 1], 0)
MOVES['helper'] = {'there': {'base': 'sigh', 'len': 3.2, 'keys': [(0,), (.28, [-.30, .62, .20], [-.3, .5, .8], [.3, -1, 0], 2), (.5, *THERE), (2.6, *THERE), (3.2,)], 'left': [(0,), (.4, *POL), (2.7, *POL), (3.2,)], 'shake': (.6, 2.5, 2.2, [.10, -.03, .035], [0, .10, 0]), 'side': [(0, 0), (.28, -.10), (.5, .26), (2.5, .22), (3.2, 0)], 'body': [(0, 0), (.5, -.04), (2.6, -.04), (3.2, 0)], 'look': [(0, .3), (.35, -.75), (1.05, -.75), (1.35, .75), (2.7, .75), (3.2, .3)], 'head': [(0, 0), (.4, -.12), (2.6, -.12), (3.2, 0)]},
  # Santa is on the roof: head right back, fists in his pockets. And his flat hand on the wall while something fat comes down inside
  'gaze': {'base': 'dwarf', 'len': 0, 'loop': 1, 'keep': 1, 'keys': [(0, *POC)], 'left': [(0, *POL)], 'body': [(0, -.22), (9, -.22)], 'head': [(0, -.62), (9, -.62)], 'sway': (1, .20)},
  'feel': {'base': 'dwarf', 'len': 0, 'loop': 1, 'keep': 1, 'keys': [(0, *WALL)], 'left': [(0, *POL)], 'rub': (3, 0, [.02, .035, 0], [0, 0, 0], [0, 0, 0]), 'body': [(0, .10), (9, .10)], 'head': [(0, -.42), (9, -.42)], 'sway': (1, .10)}}
g = Glb(sys.argv[1]); ID = g.id; TH = 'Thumb'
def track(ks, t): return np.interp(t, [k[0] for k in ks], [k[1] for k in ks]) if ks else 0
for name, M in MOVES[sys.argv[3]].items():
    ts0, R0, T0 = g.sample(M['base']); M['len'] = M['len'] or ts0[-1] * M.get('laps', 1); t = np.linspace(0, M['len'], int(round(M['len'] * FPS)) + 1); i = (t / ts0[-1] * (len(ts0) - 1)).round().astype(int); i = i % (len(ts0) - 1) if 'laps' in M else np.minimum(i, len(ts0) - 1); L, TT = R0[i].copy(), T0[i].copy(); L[-1] = L[0]; TT[-1] = TT[0]
    if not M.get('keep'): n = max(4, int((.8 if M.get('loop') else .4) * FPS)); k = sm(np.linspace(0, 1, n))[:, None, None]; L[-n:] = slerp(L[-n:], np.repeat(R0[:1], n, 0), k); TT[-n:] = TT[-n:] * (1 - k) + T0[:1] * k
    def turn(n_, ax, ang):
        W, _ = g.fk(L, TT); j = ID[n_]; pw = W[:, g.par[j]]; v = np.zeros((len(t), 3)); v[:, ax] = ang; L[:, j] = qmul(qmul(qmul(qinv(pw), rotvec(v)), pw), L[:, j])
    b, hd = track(M.get('body'), t), track(M.get('head'), t); b, hd = (np.broadcast_to(np.asarray(v, float), t.shape) for v in (b, hd))
    for n_ in ('Spine', 'Spine1', 'Spine2'): turn(n_, 0, b / 3)
    turn('Neck', 0, hd * .4); turn('Head', 0, hd * .6)
    if 'tap' in M: h = round(M['tap'] * t[-1]) / t[-1]; w = np.maximum(0, np.sin(2 * np.pi * h * t)) * (np.sin(2 * np.pi * 2 * t / t[-1]) > -.35); turn('RightFoot', 0, -.42 * w)
    if 'step' in M: TT[:, ID['Hips'], 0] += track(M['step'], t)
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
                bend = [.35, .55, .5][k_ - 1] if fi == TH else 0.03 if (kind == 2 and fi == 'Index') else [.12, .18, .12][k_ - 1] if kind == 5 or (kind == 4 and fi in ('Index', 'Middle')) else [.75, .65, .35][k_ - 1] if kind == 6 and fi == 'Index' else [.55, .6, .4][k_ - 1] if kind == 3 else [1.35, 1.55, 1.0][k_ - 1]; goal = qmul(g.R[n_], rotvec(np.array([[-bend, 0, 0]]))[0]); L[f, n_] = slerp(L[f, n_][None], goal[None], min(1, on * 1.3))[0]
        print(name, SD, 'short of its goal by', round(out * 100, 1), 'cm')
    g.j['animations'].append({'name': name, 'channels': [], 'samplers': []})
    for i, n_ in enumerate(g.names):
        if n_.startswith('mixamorig_') and not n_.endswith(('_End', '4')): g.write_rot(name, i, t, L[:, i])
    a = g.clips()[name]; h = ID['Hips']; g.j['accessors'].append({'componentType': 5126, 'type': 'VEC3', 'count': len(t), 'bufferView': 0}); g.put(len(g.j['accessors']) - 1, TT[:, h]); a['samplers'].append({'input': a['samplers'][0]['input'], 'output': len(g.j['accessors']) - 1, 'interpolation': 'LINEAR'}); a['channels'].append({'sampler': len(a['samplers']) - 1, 'target': {'node': h, 'path': 'translation'}})
g.save(sys.argv[2]); print(*g.clips())
