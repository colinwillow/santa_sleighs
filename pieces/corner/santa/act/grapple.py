"""python3 -B grapple.py <glb with the clips rest (or calm), swig> <folder> -> fling.json, hang_pull.json, climb_over.json for act.js: the light string grapple with his whole body.
fling: his right arm swings back and throws a hook up and forward; upper body only, so he can walk on. hit = the hook leaves his hand.
hang_pull: goes round. Hauled up and forward by his right fist high above him; the body leans in, the legs trail and paddle, the left hand keeps his hat on.
climb_over: he stands (P.pos) where he will stand in the end, EDGE metres behind the edge of the roof and at its height; the clip begins below it, belly over, one leg, the other, up.
Every place is told from his shoulders and hips, in lengths of his own arm and leg, so the elf gets the same."""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from pose import *
Q = Pose(sys.argv[1]); g, I, first, fk, turn, limb = Q.g, Q.I, Q.first, Q.fk, Q.turn, Q.limb; OUT = sys.argv[2]; FPS = 30; h = I['Hips']; R0, T0 = first('rest' if 'rest' in g.clips() else 'calm'); FIST = first('swig', 9)[0]; W0, P0 = fk(R0, T0); pq = W0[g.par[h]]
A = lambda *x: np.array(x, float); ARM = lambda s: (s + 'Arm', s + 'ForeArm', s + 'Hand'); LEG = lambda s: (s + 'UpLeg', s + 'Leg', s + 'Foot'); SIDES = (('Right', -1), ('Left', 1)); d = lambda a, b: np.linalg.norm(P0[I[a]] - P0[I[b]])
AL, LL = d('RightArm', 'RightForeArm') + d('RightForeArm', 'RightHand'), d('RightUpLeg', 'RightLeg') + d('RightLeg', 'RightFoot'); HIP = P0[h][1] - P0[I['RightFoot']][1]; print('arm', round(AL, 3), 'leg', round(LL, 3), 'hip over ankle', round(HIP, 3)); EDGE = 1.0 * HIP + .05
def keys(ks):
    """smooth through all of them, still at the ends"""
    from scipy.interpolate import PchipInterpolator
    t = [k[0] for k in ks]; f = PchipInterpolator(t, np.array([np.atleast_1d(np.asarray(k[1], float)) for k in ks]), axis=0); return lambda x: (lambda v: v if len(v) > 1 else float(v[0]))(f(min(max(x, t[0]), t[-1])))
def shut(R, side, k):
    for n, j in I.items():
        if n.startswith(side + 'Hand') and n != side + 'Hand': R[j] = mix(R[j], FIST[I[n.replace('Left', 'Right')]] * (A(1, -1, -1, 1) if side == 'Left' else 1), k)
def save(name, RR, TT, keep):
    RR, TT = np.array(RR), np.array(TT)
    for i in range(1, len(RR)): RR[i] *= np.where((RR[i] * RR[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    ang = np.degrees(2 * np.arccos(np.clip(np.abs((RR[1:] * RR[:-1]).sum(-1)), 0, 1))); w = np.unravel_index(ang.argmax(), ang.shape); print(name, len(RR), 'frames', round((len(RR) - 1) / FPS, 2), 's, biggest turn', round(float(ang.max())), g.names[w[1]], 'at', round(w[0] / FPS, 2))
    json.dump({'fps': FPS, 'frames': len(RR), 'hips': [round(float(v), 4) for v in TT.ravel()], 'tr': {n: [round(float(v), 4) for v in RR[:, i].ravel()] for i, n in enumerate(g.names) if n.startswith('mixamorig') and keep(n)}}, open(os.path.join(OUT, name + '.json'), 'w'), separators=(',', ':'))
UPPER = lambda n: any(s in n for s in ('Spine', 'Neck', 'Head', 'Right')) and not any(s in n for s in ('UpLeg', 'Leg', 'Foot', 'Toe'))
at = lambda R, T, n: fk(R, T)[1][I[n]].copy()
# ---- the throw
hand0 = (P0[I['RightHand']] - P0[I['RightArm']]) / AL; K = [(0, hand0), (.13, A(-.42, -.52, -.62)), (.20, A(-.62, .30, -.30)), (.27, A(-.20, .84, .44)), (.35, A(.02, .34, .90)), (.42, A(.02, -.1, .72)), (.57, hand0)]; go, tw, lean = keys(K), keys([(0, 0), (.13, -11), (.27, 9), (.36, 12), (.57, 0)]), keys([(0, 0), (.13, -4), (.27, 3), (.36, 6), (.57, 0)]); RR, TT = [], []
for i in range(18):
    t = i / FPS; R, T = R0.copy(), T0.copy()
    for n in ('Spine', 'Spine1', 'Spine2'): turn(R, T, n, lean(t), tw(t), -.35 * tw(t))
    turn(R, T, 'Neck', -lean(t), -tw(t)); turn(R, T, 'Head', -2 * lean(t) - 8 * sm(t, .05, .2) * (1 - sm(t, .35, .55)), -1.6 * tw(t)); up = sm(t, .14, .26) * (1 - sm(t, .30, .44)); turn(R, T, 'RightShoulder', 0, 0, -16 * up)
    if 0 < i < 17: limb(R, T, ARM('Right'), at(R, T, 'RightArm') + go(t) * AL, A(-.8, -.35, -.3) if t > .05 else A(-.6, -.2, -.8), None)
    shut(R, 'Right', sm(t, 0, .06) * (1 - sm(t, .24, .28) * .9) if t < .30 else .1 * (1 - sm(t, .3, .5))); RR.append(R); TT.append(T[h])
save('fling', RR, TT, UPPER)
# ---- on the line
N = 36; RR, TT, short = [], [], 0; crown = at(R0, T0, 'Head_End' if 'Head_End' in I else 'HeadTop_End') if any(n in I for n in ('Head_End', 'HeadTop_End')) else P0[I['Head']] + A(0, .3, 0); print('head to crown', (crown - P0[I['Head']]).round(2))
for i in range(N + 1):
    w = 2 * np.pi * i / N; R, T = R0.copy(), T0.copy(); s1, s2 = np.sin(w), np.sin(2 * w); T[h] = T0[h] + qrot(qinv(pq), A(.02 * s1, .015 * s2, 0)); turn(R, T, 'Hips', 42 + 4 * s1, -8 + 3 * s1, -7)
    for n in ('Spine', 'Spine1', 'Spine2'): turn(R, T, n, -3 - s2, -3, -3)
    turn(R, T, 'Neck', -20, 5, 3); turn(R, T, 'Head', -28 + 2 * s2, 6, 4); turn(R, T, 'RightShoulder', 0, 0, -26)
    short = max(short, limb(R, T, ARM('Right'), at(R, T, 'RightArm') + AL * A(.08, .86, .50), A(-1, 0, -.3), None)); shut(R, 'Right', 1)
    for sd, x in SIDES: a = w + (0 if x < 0 else np.pi); limb(R, T, LEG(sd), at(R, T, sd + 'UpLeg') + LL * A(.12 * x, -.66 + .16 * np.cos(a), -.60 + .22 * np.sin(a)), A(.35 * x, -.1, 1), None); turn(R, T, sd + 'Foot', 34)
    W, X = fk(R, T); top = X[I['Head']] + qrot(W[I['Head']] if 0 else qmul(W[I['Head']], qinv(W0[I['Head']])), HAT := A(.17, .235, -.03) * (LL / .5)); short = max(short, 0); m = limb(R, T, ARM('Left'), top, A(1, .1, .1), None); RR.append(R); TT.append(T[h])
print('hang_pull: left hand short of the hat by cm', round(m * 100, 1)); RR[-1], TT[-1] = RR[0], TT[0]; save('hang_pull', RR, TT, lambda n: True); HANG = RR[0].copy()
# ---- over the edge: y = over the roof, z = ahead of where he stands. The edge is at z = -EDGE
END = .87; B = HIP; e0 = P0[I['RightFoot']][1]; hip = keys([(0, A(0, -.75 * B, -EDGE - .42 * B)), (.18, A(0, .28 * B, -EDGE - .05 * B)), (.32, A(0, .50 * B, -EDGE + .12 * B)), (.48, A(0, .72 * B, -.40 * B)), (.64, A(0, .66 * B, -.10 * B)), (END, A(0, B, 0))]); pitch = keys([(0, 4), (.18, 62), (.32, 74), (.48, 60), (.64, 36), (END, 0)])
grip = keys([(0, A(.62, .10, -EDGE + .06)), (.18, A(.66, .06, -EDGE + .20 * B)), (.32, A(.62, .06, -EDGE + 1.0 * B)), (.48, A(.55, .08, .30 * B)), (.60, A(.55, .16, .45 * B))]); RR, TT, m = [], [], [0, 0]
foot = {'Right': keys([(0, A(-.22, -1.7 * B, -EDGE - .5 * B)), (.18, A(-.30, -.55 * B, -EDGE - .75 * B)), (.32, A(-.62, .25 * B, -EDGE - .35 * B)), (.46, A(-.40, .16 * B, -.42 * B)), (.56, A(-.2, 0, 0)), (END, A(-.2, 0, 0))]), 'Left': keys([(0, A(.22, -1.55 * B, -EDGE - .62 * B)), (.18, A(.30, -.35 * B, -EDGE - .85 * B)), (.32, A(.30, .10 * B, -EDGE - .9 * B)), (.48, A(.36, .30 * B, -EDGE - .1 * B)), (.62, A(.28, .22 * B, -.25 * B)), (.70, A(.2, 0, 0)), (END, A(.2, 0, 0))])}
for i in range(int(round(END * FPS)) + 1):
    t = i / FPS; R, T = R0.copy(), T0.copy(); e = sm(t, .66, END - .02); T[h] = T0[h] + qrot(qinv(pq), hip(t) - A(0, B, 0)); p = pitch(t); turn(R, T, 'Hips', p, 0, 5 * np.sin(np.pi * sm(t, .2, .6)))
    for n in ('Spine', 'Spine1', 'Spine2'): turn(R, T, n, .10 * p)
    turn(R, T, 'Neck', -.42 * p); turn(R, T, 'Head', -.55 * p)
    for sd, x in SIDES:
        W, X = fk(R, T); f = foot[sd](t); on = sm(t, .50 if x < 0 else .62, .58 if x < 0 else .70); goal = A(f[0] * (AL / .62), f[1] + e0, f[2]); goal = goal * (1 - on) + P0[I[sd + 'Foot']] * on; toe = np.radians(A(60 * (1 - on), 0, 0)); m[0] = max(m[0], limb(R, T, LEG(sd), goal, A(.5 * x, .2 + .6 * sm(t, .2, .45) * (1 - e), 1), qmul(rotvec(toe[None])[0], W0[I[sd + 'Foot']])) * (t > .5))
        q = R.copy(); v = grip(t); v = A(v[0] * x * (AL / .62) * .62, v[1] * AL, v[2]); hh = AL * .16; far = limb(q, T, ARM(sd), v + A(0, hh, -.02), A(.9 * x, .25, -.45), None); m[1] = max(m[1], far * (t < .5)); k = 1 - sm(t, .54, .80)
        W2, _ = fk(q, T); j = I[sd + 'Hand']; dn = qrot(W2[j], A(0, 1, 0)); q[j] = qmul(qinv(W2[g.par[j]]), qmul(arc(dn, A(-.15 * x, -.10, 1)), W2[j]))
        for n in ARM(sd): R[I[n]] = mix(R[I[n]], q[I[n]], k)
    # it begins as he hung on the line
    R = mix(R, R0, e) if e > 0 else mix(HANG, R, sm(t, 0, .17)) if t < .17 else R; RR.append(R); TT.append(T[h] + (T0[h] - T[h]) * e)
print('climb_over: under', (-(hip(0) - A(0, B, 0))[[2, 1]]).round(2), 'EDGE', round(EDGE, 2), 'm behind him; legs, hands short by cm', [round(x * 100, 1) for x in m]); save('climb_over', RR, TT, lambda n: True)
