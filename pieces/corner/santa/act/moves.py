"""python3 -B moves.py <glb with the clips rest (the elf: calm), throw, swig> <folder> -> belt.json, kick.json for act.js (same form as bake.py's)
belt: his right hand goes to the bottles on his belt, takes one with a jerk and ends where `throw` begins. Only spine, head and right arm, so his legs and his left arm walk on. hit = his hand closes round the bottle.
kick: the flat right boot against something as high as his hip (a vending machine), and then it hurts: he holds the foot and hops on the other one. hit = the boot is on it, FRONT = how far in front of him that is."""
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
    turn(R, T, 'RightShoulder', 0, -8 * down, 6 * down); turn(R, T, 'Neck', 9 * down, -10 * down); turn(R, T, 'Head', 11 * down - 4 * yank, -16 * down)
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
# ---- the kick, and what it does to his foot (everything in lengths of his leg)
LEN = lambda s: sum(np.linalg.norm(P0[I[s + a]] - P0[I[s + b]]) for a, b in (('UpLeg', 'Leg'), ('Leg', 'Foot'))); KL = 1 if 'bottle_1' in I else LEN('Right') / .503; one_ = one; A = lambda *x: one_(*x) * KL
COCK, HIT, OFF, HOP, N, END = .30, .42, .56, .86, 3, 2.75; ONE = .40; DONE = HOP + N * ONE; RR, TT, front, miss = [], [], 0, 0; f0 = P0[I['RightFoot']]; toes = lambda d: qmul(rotvec(np.radians(one_(d, 0, 0))[None])[0], W0[I['RightFoot']])
for i in range(int(round(END * FPS)) + 1):
    t = i / FPS; R, T = R0.copy(), T0.copy(); cock = sm(t, .02, COCK) * (1 - sm(t, COCK, HIT)); hit = sm(t, COCK + .02, HIT) * (1 - sm(t, HIT + .07, OFF + .08)); hurt = sm(t, HIT + .10, HOP) * (1 - sm(t, DONE - .05, DONE + .40)); one = cock + hit + hurt; one = min(1, one)
    u = (t - HOP) / ONE; hop = np.sin(np.pi * (u % 1)) * (0 <= u < N); land = np.exp(-(u % 1) * 9) * (0 < u < N + .5); jar = np.exp(-max(0, t - HIT) * 9) * (t >= HIT)
    T[h] = T0[h] + qrot(qinv(pq), A(.13 * one, -.03 * cock - .05 * hurt * (1 - hop) + .17 * hop - .02 * land * hurt, -.05 * cock + .10 * hit - .03 * hurt)); turn(R, T, 'Hips', -8 * cock - 20 * hit + 7 * hurt, 0, -5 * one)
    for n in ('Spine', 'Spine1', 'Spine2'): turn(R, T, n, -2 * cock - 3 * hit + 6 * hurt + 7 * land * hurt, 0, 2 * one)
    turn(R, T, 'Neck', 9 * hit - 17 * hurt * (1 - .5 * land) + 5 * jar); turn(R, T, 'Head', 14 * hit - 24 * hurt * (1 - .6 * land) - 6 * hop + 8 * jar, 0, 8 * hurt * np.sin(u * 2 * np.pi))
    # the left foot stands, and hops
    P1 = P0[I['LeftFoot']]; limb(R, T, LEG('Left'), P1 + A(-.05 * one, .17 * hop, 0), A(.2, 0, 1), W0[I['LeftFoot']])
    up, there, held = A(-.13, .52, .20), A(-.12, .70, .60), A(-.06, .60, .38); goal = f0.copy(); goal = goal + (up - goal) * sm(t, .02, COCK); goal = goal + (there - goal) * sm(t, COCK, HIT) + 0; goal = goal + (up - goal) * sm(t, HIT + .07, OFF + .04); goal = goal + (held + A(0, .17 * hop - .03, 0) - goal) * sm(t, OFF, HOP); goal = goal + (f0 - goal) * sm(t, DONE, DONE + .42)
    deg = -35 * sm(t, .02, COCK) - 45 * sm(t, COCK, HIT) + 45 * sm(t, HIT + .07, OFF) + 5 * sm(t, OFF, HOP) + 30 * sm(t, DONE, DONE + .40); s = limb(R, T, LEG('Right'), goal, A(-.45, .7, .75) if t < DONE else A(-.3, .3, 1), toes(deg)); W, X = fk(R, T)
    if abs(t - HIT) < .02: front = X[I['RightFoot']][2] + f0[1]; miss = s; high = X[I['RightFoot']][1]
    # his arms: out for balance, then both hands on the shin
    W, X = fk(R, T); shin = X[I['RightLeg']] * .45 + X[I['RightFoot']] * .55; take = sm(t, OFF - .02, HOP) * (1 - sm(t, DONE - .04, DONE + .25)); bal = min(1, cock + hit) * (1 - take)
    for sd, x in (('Right', -1), ('Left', 1)):
        r = X[I[sd + 'Hand']].copy(); bl = X[I[sd + 'Arm']] + A(.36 * x, -.20 + .06 * hit, .16 - .10 * hit); go = r + (bl - r) * bal; go = go + (shin + A(.13 * x, .02, .06) - go) * take; w = max(bal, take)
        if w > .001: el = X[I[sd + 'ForeArm']] - X[I[sd + 'Arm']]; limb(R, T, ARM(sd), go, un(un(el) * (1 - w) + A(.85 * x, -.1, -.35) * w), None)
    for j in F + FL:
        if g.names[j].replace('mixamorig_', '').startswith('Right'): R[j] = mix(R0[j], FIST[j], .75 * one)
    e = min(1, i / 3, (END * FPS - i) / 6); RR.append(mix(R0, R, e * e * (3 - 2 * e))); TT.append(T0[h] + (T[h] - T0[h]) * e)
print('kick: the sole is', round(front, 2), 'm in front of him, ankle', round(high, 2), 'm high, leg short by cm', round(miss * 100, 1)); save('kick', RR, TT, lambda n: True)
