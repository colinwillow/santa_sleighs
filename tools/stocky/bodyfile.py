"""python bodyfile.py <who> char_plain.glb out.json : what the hands-on system needs to know about a body. { id, height, belly: [{bone, at, r}], palm: {L, R: {at, normal, fingers}}, hands: {shape: {finger joint: quaternion}} }
belly = balls INSIDE him, metres in the bone's own space; hands, elbows and carried things stay outside them. palm in the hand bone's space. Finger joints without the Mixamo prefix."""
import sys, json, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from solve import *; from fingers import shape, SHAPES; from scipy.spatial.transform import Rotation as Ro
who, src, out = sys.argv[1:4]; g = Glb(src); B = Body(g); r4 = lambda v: [round(float(x), 4) for x in v]
gr = np.stack(np.meshgrid(*[B.lo[i] + CELL * np.arange(B.n[i]) for i in range(3)], indexing='ij'), -1).reshape(-1, 3); D = -B.D.reshape(-1); own = B.WG.reshape(len(gr), -1).argmax(1); belly = []; left = D > .02; tot = left.sum()
# the biggest ball first, then the biggest that covers something new
for _ in range(26):
    if left.sum() < tot * .03: break
    c = np.where(D > .05)[0]; t = cKDTree(gr[left]); s = np.array([len(x) for x in t.query_ball_point(gr[c], D[c])]); i = c[s.argmax()]
    if s.max() < 8: break
    b = B.bones[own[i]]; M = g.ibm[b]; belly.append(dict(bone=g.names[b].replace('mixamorig_', ''), at=r4(M[:3, :3] @ gr[i] + M[:3, 3]), r=round(float(D[i]), 4))); left &= np.linalg.norm(gr - gr[i], axis=1) > D[i] + .012
palm = {}; bw = lambda n: np.linalg.inv(g.ibm[g.id[n]])
for S in ('Left', 'Right'):
    h = bw(S + 'Hand'); k = bw(S + 'HandMiddle1')[:3, 3]; x = k - h[:3, 3]; x /= np.linalg.norm(x); n = np.array([0, -1., 0]); n -= x * (n @ x); n /= np.linalg.norm(n); mid = h[:3, 3] * .4 + k * .6; q = B.arm_points(S, 'hand', 1); d = B.P[q] - mid; near = np.linalg.norm(d - np.outer(d @ n, n), axis=1) < .02
    sk = mid + n * max(0, np.percentile((d @ n)[near], 90)) if near.any() else mid; I = g.ibm[g.id[S + 'Hand']]; palm[S[0]] = dict(at=r4(I[:3, :3] @ sk + I[:3, 3]), normal=r4(I[:3, :3] @ n), fingers=r4(I[:3, :3] @ x))
hands = {k: {g.names[i].replace('mixamorig_', ''): r4(q) for S in ('Left', 'Right') for i, q in shape(g, k, S).items()} for k in SHAPES}
json.dump(dict(id=who, height=round(float(B.P[:, 1].max()), 3), belly=belly, palm=palm, hands=hands), open(out, 'w'), separators=(',', ':'))
print(who, 'height', round(float(B.P[:, 1].max()), 2), len(belly), 'balls', [(b['bone'], b['r']) for b in belly][:12], 'uncovered %.1f %%' % (100 * left.sum() / tot), palm)
