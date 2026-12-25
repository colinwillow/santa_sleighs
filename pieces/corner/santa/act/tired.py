"""python3 -B tired.py <glb with rest, swig> <glb with yawn (library Yawn through clips.py)> <folder> -> yawn.json, slap.json, tug.json for act.js. All stand on both feet, start and end in `rest`.
yawn: spine, head and arms of the library clip, his legs stay as they are. slap: the flat right hand against something at his right side, chest high; hit = it lands, SIDE = how far from his middle. tug: the right hand grabs something in his beard, two short tugs, a big one; hit = it comes free."""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from pose import *
Q = Pose(sys.argv[1]); g, I, first, fk, turn, limb = Q.g, Q.I, Q.first, Q.fk, Q.turn, Q.limb; OUT = sys.argv[3]; FPS = 30; h = I['Hips']; R0, T0 = first('rest'); FIST = first('swig', 9)[0]; W0, P0 = fk(R0, T0); pq = W0[g.par[h]]
A = lambda *x: np.array(x, float); F = [I[k] for k in I if k.startswith('RightHand') and k != 'RightHand']; ARM = ('RightArm', 'RightForeArm', 'RightHand'); LEG = lambda s: (s + 'UpLeg', s + 'Leg', s + 'Foot'); r0 = P0[I['RightHand']]
def save(name, RR, TT, keep=lambda n: True):
    RR, TT = np.array(RR), np.array(TT)
    for i in range(1, len(RR)): RR[i] *= np.where((RR[i] * RR[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    ang = np.degrees(2 * np.arccos(np.clip(np.abs((RR[1:] * RR[:-1]).sum(-1)), 0, 1))); w = np.unravel_index(ang.argmax(), ang.shape); print(name, len(RR), 'frames', round((len(RR) - 1) / FPS, 2), 's, biggest turn', round(float(ang.max())), g.names[w[1]], 'at', round(w[0] / FPS, 2))
    json.dump({'fps': FPS, 'frames': len(RR), 'hips': [round(float(v), 4) for v in TT.ravel()], 'tr': {n: [round(float(v), 4) for v in RR[:, i].ravel()] for i, n in enumerate(g.names) if n.startswith('mixamorig') and keep(n)}}, open(os.path.join(OUT, name + '.json'), 'w'), separators=(',', ':'))
UP = lambda n: not any(s in n for s in ('Hips', 'UpLeg', 'Leg', 'Foot', 'Toe'))
def hand(R, T, to, palm, k):
    # fingers along `to`, palm towards `palm`, k of the way
    W, _ = fk(R, T); j = I['RightHand']; q = qmul(arc(qrot(W[j], A(0, 1, 0)), to), W[j]); a = qrot(q, A(0, 0, -1)); a = a - to * (a @ to); b = palm - to * (palm @ to); q = qmul(arc(a, b), q); R[j] = mix(R[j], qmul(qinv(W[g.par[j]]), q), k)
# ---- the yawn
Y = Pose(sys.argv[2]); t, RY, TY = Y.g.sample('yawn'); a, b = [float(x) for x in os.environ.get('YAWN', '2.7:7.9').split(':')]; ks = np.arange(int(round(a * 30)), int(round(b * 30)) + 1); ks = ks[ks < len(RY)]; to = [Y.g.names.index(n) if n in Y.g.names else -1 for n in g.names]; RR, TT = [], []
for i, k in enumerate(ks):
    R = R0.copy(); e = sm(i / FPS, 0, .5) * (1 - sm(i / FPS, (len(ks) - 1) / FPS - .7, (len(ks) - 1) / FPS))
    for j, n in enumerate(g.names):
        if n.startswith('mixamorig') and UP(n) and to[j] >= 0: R[j] = mix(R0[j], RY[k][to[j]], e)
    RR.append(R); TT.append(T0[h])
save('yawn', RR, TT, UP)
# ---- the slap
BACK, HIT, OFF, END = .34, .46, .66, 1.2; RR, TT, miss = [], [], 0; goal = A(-.86, 1.18, .10); way = A(-.62, 1.10, .34)
for i in range(int(round(END * FPS)) + 1):
    t = i / FPS; R, T = R0.copy(), T0.copy(); up = sm(t, 0, BACK); hit = sm(t, BACK, HIT) ** 1.5; off = sm(t, OFF, END - .02); lazy = np.exp(-max(0, t - HIT) * 9) * (t >= HIT); w = 1 - off
    for n in ('Spine', 'Spine1', 'Spine2'): turn(R, T, n, 1.5 * up * w, (4 * up - 9 * hit) * w, (-2 * up + 5 * hit) * w)
    turn(R, T, 'Neck', 5 * up * w + 3 * lazy, -4 * hit * w); turn(R, T, 'Head', 7 * up * w + 5 * lazy, -5 * up * w - 8 * hit * w, 4 * hit * w)
    W, X = fk(R, T); r = X[I['RightHand']].copy(); go = r + (way - r) * up; go = go + (goal - go) * hit; go = go + (r - go) * off + A(-.05, 0, .06) * np.sin(np.pi * off)
    k = up * w
    if k > 0: el = un(X[I['RightForeArm']] - X[I['RightArm']]); s = limb(R, T, ARM, go, un(el * (1 - k) + A(-.45, -.8, -.4) * k), None); miss = max(miss, s * (hit >= 1) * (off <= 0)); hand(R, T, un(A(-.15, .55, .85)), A(-1, 0, 0), k)
    for j in F: R[j] = mix(R0[j], g.R[j], .8 * k)
    RR.append(R); TT.append(T[h])
    if abs(t - HIT) < .02: print('slap: wrist at', fk(R, T)[1][I['RightHand']].round(2))
print('slap: arm short by cm', round(miss * 100, 1)); save('slap', RR, TT, UP)
# ---- tugging it out of his beard
GRAB, T1, T2, BIG, FREE, END = .45, .72, 1.05, 1.42, 1.62, 2.6; RR, TT, miss = [], [], 0; beard = A(*[float(x) for x in os.environ.get('BEARD', '-.09,1.24,.32').split(',')])
pull = lambda t, a, up, dn: sm(t, a, a + up) * (1 - sm(t, a + up, a + up + dn))
for i in range(int(round(END * FPS)) + 1):
    t = i / FPS; R, T = R0.copy(), T0.copy(); k = sm(t, 0, GRAB - .04) * (1 - sm(t, 1.95, END - .03)); sh = pull(t, T1, .08, .2) + pull(t, T2, .08, .22); load = sm(t, BIG, FREE) * (1 - sm(t, FREE, FREE + .05)); fly = sm(t, FREE, FREE + .13); jolt = np.exp(-max(0, t - FREE) * 6) * (t >= FREE) * sm(t, FREE, FREE + .1); brace = sm(t, BIG - .08, FREE) * (1 - sm(t, FREE + .3, END - .1))
    # his head goes with every tug, and back when it lets go
    T[h] = T0[h] + qrot(qinv(pq), A(0, -.035 * brace, -.02 * brace - .03 * jolt)); f = 5 * sh + 9 * load
    for n in ('Spine', 'Spine1', 'Spine2'): turn(R, T, n, .5 * f - 5 * jolt, (-1.5 * sh - 3 * load - 4 * fly * k), 0)
    turn(R, T, 'Neck', 5 * k + .9 * f - 9 * jolt, -.4 * f); turn(R, T, 'Head', 6 * k + 1.3 * f - 14 * jolt, -.8 * f, -.7 * f)
    for sd, x in (('Left', 1), ('Right', -1)): limb(R, T, LEG(sd), P0[I[sd + 'Foot']], A(.25 * x, 0, 1), W0[I[sd + 'Foot']])
    W, X = fk(R, T); r = X[I['RightHand']].copy(); hd = I['Head']; inhead = lambda p: X[hd] + qrot(W[hd], qrot(qinv(W0[hd]), p - P0[hd])); at = inhead(beard) + A(-.03, 0, .10) * sh + A(-.05, .02, .19) * load; off = A(-.52, 1.12, .44); go = r + (at - r) * k + A(-.10, .02, .06) * np.sin(np.pi * sm(t, 0, GRAB)); go = go + (off - at) * fly * k
    if k > 0: el = un(X[I['RightForeArm']] - X[I['RightArm']]); miss = max(miss, limb(R, T, ARM, go, un(el * (1 - k) + A(-.9, -.35, -.15) * k), None)); hand(R, T, un(A(.75, .45, .15) * (1 - fly) + A(-.1, .6, .8) * fly), A(.1, .1, -1) * (1 - fly) + A(.7, -.5, -.3) * fly, k)
    c = sm(t, GRAB - .08, GRAB + .04) * (1 - sm(t, 1.95, 2.4)); wide = sm(t, .1, .3) * (1 - sm(t, GRAB - .08, GRAB))
    for j in F: R[j] = mix(mix(R0[j], g.R[j], .7 * wide), FIST[j], c)
    RR.append(R); TT.append(T[h])
print('tug: arm short by cm', round(miss * 100, 1)); save('tug', RR, TT)
