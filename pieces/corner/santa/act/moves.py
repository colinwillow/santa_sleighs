"""python3 -B moves.py <glb with the clips rest (the elf: calm), throw, swig> <folder> -> belt.json for act.js (same form as bake.py's)
belt: his right hand goes to the bottles on his belt, takes one with a jerk and ends where `throw` begins. Only spine, head and right arm, so his legs and his left arm walk on. hit = his hand closes round the bottle."""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from pose import *
Q = Pose(sys.argv[1]); g, I, first, fk, turn, limb = Q.g, Q.I, Q.first, Q.fk, Q.turn, Q.limb; OUT = sys.argv[2]; FPS = 30; h = I['Hips']; R0, T0 = first('rest' if 'rest' in g.clips() else 'calm'); FIST = first('swig', 9)[0]; TH = first('throw', .3)[0]; W0, P0 = fk(R0, T0); pq = W0[g.par[h]]
A = lambda *x: np.array(x, float); F = [I[k] for k in I if k.startswith('RightHand') and k != 'RightHand']; FL = [I[k] for k in I if k.startswith('LeftHand') and k != 'LeftHand']; ARM = lambda s: (s + 'Arm', s + 'ForeArm', s + 'Hand'); LEG = lambda s: (s + 'UpLeg', s + 'Leg', s + 'Foot')
def save(name, RR, TT, keep):
    RR, TT = np.array(RR), np.array(TT)
    for i in range(1, len(RR)): RR[i] *= np.where((RR[i] * RR[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    ang = np.degrees(2 * np.arccos(np.clip(np.abs((RR[1:] * RR[:-1]).sum(-1)), 0, 1))); w = np.unravel_index(ang.argmax(), ang.shape); print(name, len(RR), 'frames', round((len(RR) - 1) / FPS, 2), 's, biggest turn', round(float(ang.max())), g.names[w[1]], 'at', round(w[0] / FPS, 2))
    json.dump({'fps': FPS, 'frames': len(RR), 'hips': [round(float(v), 4) for v in TT.ravel()], 'tr': {n: [round(float(v), 4) for v in RR[:, i].ravel()] for i, n in enumerate(g.names) if n.startswith('mixamorig') and keep(n)}}, open(os.path.join(OUT, name + '.json'), 'w'), separators=(',', ':'))
# ---- the bottle off the belt
GRAB, UP, END = .27, .46, .87; SIZE = 1 if 'bottle_1' in I else P0[I['RightArm']][1] / 1.383; one = A; A = lambda *x: one(*x) * SIZE; bottle = P0[I['bottle_1']] if 'bottle_1' in I else P0[I['RightUpLeg']] + A(-.17, .27, .24); RR, TT, miss = [], [], 0
for i in range(int(round(END * FPS)) + 1):
    t = i / FPS; R, T = R0.copy(), T0.copy(); down = sm(t, 0, GRAB - .03) * (1 - sm(t, GRAB + .05, UP)); yank = sm(t, GRAB + .02, UP - .04) * (1 - sm(t, UP, END)); ready = sm(t, GRAB + .08, UP + .16)
    for n in ('Spine', 'Spine1', 'Spine2'): turn(R, T, n, 5 * down - 3 * yank, -4 * down + 5 * yank, 3 * down - 1.5 * yank)
    turn(R, T, 'Neck', 9 * down, -10 * down); turn(R, T, 'Head', 11 * down - 4 * yank, -16 * down)
    W, X = fk(R, T); rest = X[I['RightHand']].copy(); q = R.copy()
    for n in ('RightShoulder', 'RightArm', 'RightForeArm', 'RightHand'): q[I[n]] = TH[I[n]]
    W2, X2 = fk(q, T); aim = X2[I['RightHand']]; at = bottle + A(-.03, .115, .02); high = A(-.36, 1.22, .34)
    a, b, c = sm(t, .0, GRAB - .03), sm(t, GRAB + .02, UP - .03), sm(t, UP - .05, UP + .24); out = A(-.12, .06, .02) * np.sin(np.pi * a) * (1 - b); goal = rest * (1 - a) + at * a + out; goal = (goal * (1 - b) + high * b) * (1 - c) + aim * c
    if t > 0: miss = max(miss, limb(R, T, ARM('Right'), goal, A(-.75, -.25, -.65), None) * (a >= 1))
    # over the last bit the arm turns into the throw's own first picture; his fingers open on the way and close with a snap
    for n in ('RightShoulder', 'RightArm', 'RightForeArm', 'RightHand'): R[I[n]] = mix(R[I[n]], TH[I[n]], c)
    if b < 1: W, X = fk(R, T); j = I['RightHand']; p = arc(qrot(W[j], A(0, 1, 0)), A(.1, -.95, .3)); p = p if p[3] >= 0 else -p; k = a * (1 - b); R[j] = qmul(qinv(W[g.par[j]]), qmul(un(np.r_[p[:3] * k, 1 - k + p[3] * k]), W[j]))
    snap = sm(t, GRAB - .04, GRAB + .03); wide = sm(t, .04, .16) * (1 - snap)
    for j in F: R[j] = mix(mix(R0[j], g.R[j], wide * .8), FIST[j], snap)
    RR.append(R); TT.append(T[h])
print('belt: arm short by cm', round(miss * 100, 1)); save('belt', RR, TT, lambda n: any(s in n for s in ('Spine', 'Neck', 'Head', 'Right')) and not any(s in n for s in ('UpLeg', 'Leg', 'Foot', 'Toe')))
