# python3 -B clip_toss.py <glb with the clip, from pieces/corner/santa/clips.py>: Mixamo's Golf_Chip_4 (both hands together: back once, low through in front of him, out and up at the side, the weight goes over, the heel lifts), left and right swapped -> toss.json, 30 a second, for toss.js. He throws to his RIGHT, the bag is in his left hand.
#   HANDS=1 python3 pieces/corner/santa/clips.py <plain santa3_rig.glb> <retarget-anims/library/clips> clips.glb heave=Golf_Chip_4
# yaw: how far he has turned (taken out of his hips, toss.js turns all of him by it). Fingers are left out, hold.js closes them.
import sys, os, json, re, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(R, '../../tools/stocky'))
from glb import *
# the bag is heavy: he takes it back only as far as his chest (BACK); from there it goes over into the way down (DOWN), which passes through the same place, in GO frames
T0, BACK, DOWN, GO, T1 = .62, .94, 1.31, 4, 2.4
g = Glb(sys.argv[1]); ts, rot, tr = g.sample('heave'); near = lambda x: int(np.abs(ts - x).argmin()); a, b = [near(x) for x in np.arange(T0, BACK + .001, 1 / 30)], [near(x) for x in np.arange(DOWN, T1 + .001, 1 / 30)]
u = np.arange(1, GO + 1) / (GO + 1); u = u * u * (3 - 2 * u); mid = np.stack([slerp(rot[a[-1]], rot[b[0]], np.full((rot.shape[1], 1), x)) for x in u]); rot = np.concatenate([rot[a], mid, rot[b]]); tr = np.concatenate([tr[a], np.stack([tr[a[-1]] * (1 - x) + tr[b[0]] * x for x in u]), tr[b]]); F, n = len(rot), len(g.names); t = np.arange(F) / 30
# a soft turn round at the top of it
for i in range(1, F): rot[i] *= np.where((rot[i] * rot[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
w = np.array([1, 2, 3, 2, 1.]) / 9; pad = np.concatenate([rot[:1]] * 2 + [rot] + [rot[-1:]] * 2); rot = qnorm(sum(w[j] * pad[j:j + F] for j in range(5)))
WR = np.zeros((F, n, 4)); WP = np.zeros((F, n, 3))
for i in g.order:
    p = g.par[i]
    if p < 0: WR[:, i] = rot[:, i]; WP[:, i] = tr[:, i]
    else: WR[:, i] = qmul(WR[:, p], rot[:, i]); WP[:, i] = WP[:, p] + qrot(WR[:, p], tr[:, i] * g.S[p])
W0 = {}
for i in g.order: p = g.par[i]; W0[i] = g.R[i] if p < 0 else qmul(W0[p], g.R[i])
# mirrored in the world: every bone takes what its sister does
sis = [g.names.index(x.replace('Left', '#').replace('Right', 'Left').replace('#', 'Right')) if x.replace('Left', '#').replace('Right', 'Left').replace('#', 'Right') in g.names else i for i, x in enumerate(g.names)]
MR = WR[:, sis] * np.array([1, -1, -1, 1.]); H = g.id['Hips']; hp = WP[:, H] * np.array([-1, 1, 1.])
f = qrot(qmul(MR[:, H], np.broadcast_to(qinv(W0[H]), (F, 4))), np.broadcast_to(np.array([0, 0, 1.]), (F, 3))); yaw = np.unwrap(np.arctan2(f[:, 0], f[:, 2])); yaw = smooth = np.convolve(np.pad(yaw, 3, mode='edge'), np.ones(7) / 7, 'valid')
W0h = np.array([0, 0, 0.]); q0 = [H]
while g.par[q0[-1]] >= 0: q0.append(g.par[q0[-1]])
for i in q0: W0h = g.T[i] + qrot(g.R[i], W0h * g.S[i])
def ry(a): return np.stack([0 * a, np.sin(a / 2), 0 * a, np.cos(a / 2)], -1)
off = ry(-yaw); MR = qmul(np.broadcast_to(off[:, None], MR.shape), MR); c = hp[0] * [1, 0, 1]; hp = qrot(off, hp - c) + W0h * [1, 0, 1]
L = np.zeros_like(rot); par = g.par[H]; L[:] = rot
for i in g.order:
    p = g.par[i]
    if p >= 0 and re.match('mixamorig', g.names[i]): L[:, i] = qnorm(qmul(qinv(MR[:, p]) if p != par else np.broadcast_to(qinv(W0[p]), (F, 4)), MR[:, i]))
for i in range(1, F): L[i] *= np.where((L[i] * L[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
# his hips in the axes of what they hang on
hl = qrot(np.broadcast_to(qinv(W0[par]), (F, 4)), hp) / g.S[par] if par >= 0 else hp
json.dump({'fps': 30, 'frames': F, 'yaw': [round(float(v - yaw[0]), 4) for v in yaw], 'hips': [round(float(v), 4) for v in hl.ravel()], 'tr': {x: [round(float(v), 4) for v in L[:, i].ravel()] for i, x in enumerate(g.names) if x.startswith('mixamorig') and not re.search('Thumb|Index|Middle|Ring|Pinky|_End', x)}}, open(os.path.join(R, 'toss.json'), 'w'), separators=(',', ':'))
# where both fists are, seen from him: left, up, ahead
P2 = {}; Q2 = {}
for i in g.order:
    p = g.par[i]
    if p < 0: Q2[i] = np.broadcast_to(g.R[i], (F, 4)); P2[i] = np.broadcast_to(g.T[i], (F, 3))
    else: Q2[i] = qmul(Q2[p], L[:, i] if g.names[i].startswith('mixamorig') else np.broadcast_to(g.R[i], (F, 4))); P2[i] = P2[p] + qrot(Q2[p], (hl if i == H else np.broadcast_to(g.T[i], (F, 3))) * g.S[p])
for j in range(0, F, 3): print(round(t[j], 2), 'yaw', round(np.degrees(yaw[j] - yaw[0])), 'L', P2[g.id['LeftHand']][j].round(2), 'R', P2[g.id['RightHand']][j].round(2), 'hips', P2[H][j].round(2), 'toes', P2[g.id['LeftToeBase']][j].round(2), P2[g.id['RightToeBase']][j].round(2))
