# python3 -B bake.py <glb with the clip `swig` from clips.py> : right arm, fingers, neck and head of one swig (Sitting_Drinking, 7.0 to 12.4 s) -> swig.json, turns against the parent bone, 20 a second
import sys, os, json, re
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../..'); sys.path.insert(0, os.path.join(R, 'tools/stocky'))
from glb import *
g = Glb(sys.argv[1]); A, B, FPS = 7.0, 12.4, 20; t, rot, _ = g.sample('swig'); names = [n for n in g.names if re.search('Neck|Head$|Right(Shoulder|Arm|ForeArm|Hand)', n)]; k = [int(np.abs(t - x).argmin()) for x in np.arange(A, B, 1 / FPS)]; q = rot[k][:, [g.id[n.replace('mixamorig_', '').replace('mixamorig:', '')] for n in names]].copy()
# his head is bigger than the clip's: while he drinks, the opening of the bottle is brought to his lips and its bottom tipped up (shoulder, elbow and wrist turned, the elbow keeps its side). MOUTH and TO in his head's metres, GRIP and NECK as in index.js
GRIP, NECK, TOP, MOUTH, TO = np.array([.02, .115, -.08]), np.array([-1, .1, .12]), .105, np.array([0, -.075, .185]), np.array([.34, -.42, -.84]); 
if os.environ.get('OWN') == 'elf': MOUTH, TO = np.array([-.065, .005, -.150]), np.array([.72, .42, .55])   # his head bone stands on its head (y down, z back); past his nose, into the corner of his mouth
NECK = NECK / np.linalg.norm(NECK); TO = TO / np.linalg.norm(TO)
def arc(a, b): a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.r_[np.cross(a, b), 1 + a @ b]; return v / np.linalg.norm(v)
def part(r, e): r = r * (1 if r[3] >= 0 else -1); v = np.r_[r[:3] * e, 1 - e + r[3] * e]; return v / np.linalg.norm(v)
_, RR, TT = g.sample('swig'); RR, TT = RR[k].copy(), TT[k].copy(); sec = np.arange(len(k)) / FPS; ramp = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); E = ramp((sec - .25) / .75) * ramp((4.75 - sec) / .8); a, f, h, hd = [g.id[n] for n in ('RightArm', 'RightForeArm', 'RightHand', 'Head')]
def turn(i, j, d, W): RR[i, j] = qmul(qinv(W[g.par[j]]), qmul(d, W[j]))
for i, e in enumerate(E):
    if e <= 0: continue
    W, X = [x[0] for x in g.fk(RR[i:i + 1], TT[i:i + 1])]; to = qrot(W[hd], TO); d = part(arc(qrot(W[h], NECK), to), e); H = qmul(d, W[h]); goal = X[hd] + qrot(W[hd], MOUTH) - to * TOP - qrot(H, GRIP); goal = X[h] + (goal - X[h]) * e
    la, lb = np.linalg.norm(X[f] - X[a]), np.linalg.norm(X[h] - X[f]); u = goal - X[a]; L = min(np.linalg.norm(u), (la + lb) * .995); u /= np.linalg.norm(u); side = X[f] - X[a]; side -= u * (side @ u); side /= np.linalg.norm(side); c = (la * la + L * L - lb * lb) / (2 * la * L); elbow = X[a] + u * la * c + side * la * np.sqrt(max(0, 1 - c * c))
    turn(i, a, arc(X[f] - X[a], elbow - X[a]), W); W, X = [x[0] for x in g.fk(RR[i:i + 1], TT[i:i + 1])]; turn(i, f, arc(X[h] - X[f], goal - X[f]), W); W, X = [x[0] for x in g.fk(RR[i:i + 1], TT[i:i + 1])]; RR[i, h] = qmul(qinv(W[f]), H)
    if i == 52: W, X = [x[0] for x in g.fk(RR[i:i + 1], TT[i:i + 1])]; print('opening to lips cm', round(100 * float(np.linalg.norm(X[h] + qrot(W[h], GRIP + NECK * TOP) - X[hd] - qrot(W[hd], MOUTH))), 1), 'wrist turned', round(float(np.degrees(2 * np.arccos(min(1, abs(d[3])))))))
q = RR[:, [g.id[n.replace('mixamorig_', '').replace('mixamorig:', '')] for n in names]].copy()
for i in range(1, len(q)): q[i] *= np.where((q[i] * q[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
json.dump({'fps': FPS, 'bones': names, 'q': [[[round(float(v), 4) for v in b] for b in f] for f in q]}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), os.environ.get('OWN', ''), 'swig.json'), 'w'), separators=(',', ':')); print(len(q), 'frames', names)
