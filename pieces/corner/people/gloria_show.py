"""GLORIA'S SHOWGIRL SUIT for the stage number (the approved picture images/feedback/push/club/6_gloria_showgirl): sequins from the collar to the hips, wide brown belt with a brass buckle, white fur at collar, arms and legs, long green gloves, thick grey-white tights. Painted on her own body by where a spot lies in the rest pose, over gloria_granny.webp.
python3 -B gloria_show.py plain.glb   (plain.glb = what gloria.py writes)   ->  gloria_show.webp and its _lit"""
import sys, json, struct, subprocess, numpy as np
from PIL import Image
d = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + n]); b = d[28 + n:]; T = {5126: 'f4', 5123: 'u2', 5121: 'u1', 5125: 'u4'}; C = {'SCALAR': 1, 'VEC3': 3, 'VEC2': 2, 'VEC4': 4, 'MAT4': 16}
def acc(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; return np.frombuffer(b, T[a['componentType']], a['count'] * C[a['type']], v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], -1)
q = J['meshes'][0]['primitives'][0]; at = q['attributes']; P = acc(at['POSITION']); UV = acc(at['TEXCOORD_0']); I = acc(at['JOINTS_0']); W = acc(at['WEIGHTS_0']).astype(float); F = acc(q['indices']).reshape(-1, 3); N = [J['nodes'][j]['name'] for j in J['skins'][0]['joints']]; D = np.zeros((len(P), len(N)))
for c in range(4): np.add.at(D, (np.arange(len(P)), I[:, c]), W[:, c])
D /= D.sum(1, keepdims=True); part = lambda *k: D[:, [i for i, s in enumerate(N) if any(s.endswith(x) for x in k)]].sum(1)
head = part('_Head', 'hat_01', 'hat_02', 'ear_l', 'ear_r'); arm = part('LeftArm', 'RightArm', 'ForeArm') + D[:, [i for i, s in enumerate(N) if 'Hand' in s]].sum(1); foot = D[:, [i for i, s in enumerate(N) if 'Foot' in s or 'Toe' in s]].sum(1)
A = np.asarray(Image.open('gloria_granny.webp').convert('RGB')).astype('f4') / 255; SZ = A.shape[0]; at5 = np.full((SZ, SZ, 6), 9., 'f4'); at5[..., 3] = 1
for t in F:
    X = (UV[t][:, 0] % 1) * SZ; Y = (UV[t][:, 1] % 1) * SZ; ax, bx, ay, by = int(max(0, X.min() - 2)), int(min(SZ, X.max() + 3)), int(max(0, Y.min() - 2)), int(min(SZ, Y.max() + 3)); D5 = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2])
    if ax >= bx or ay >= by or abs(D5) < 1e-9: continue
    gx, gy = np.meshgrid(np.arange(ax, bx) + .5, np.arange(ay, by) + .5); l0 = ((Y[1] - Y[2]) * (gx - X[2]) + (X[2] - X[1]) * (gy - Y[2])) / D5; l1 = ((Y[2] - Y[0]) * (gx - X[2]) + (X[0] - X[2]) * (gy - Y[2])) / D5; l = np.stack([l0, l1, 1 - l0 - l1], -1); m = l.min(-1) > -.08; v = np.c_[P[t], head[t], arm[t], foot[t]]; at5[ay:by, ax:bx][m] = (l @ v)[m]
x, y, z, hd, ar, ft = [at5[..., i] for i in range(6)]; X = np.abs(x); th = np.arctan2(x, z - .03); g = np.random.default_rng(4); body = (hd < .35) & (y < 5)
wob = .006 * np.sin(th * 19) + .004 * np.sin(th * 37 + 1); col = lambda *c: np.array(c) / 255.; INK = col(31, 17, 14)
def seq(u, v, c=.0125):
    row = np.floor(v / c); u = u / c + row % 2 * .5; k = np.floor(u); fx = u - k - .5; fy = v / c - row; r = g.random(4096)[(k.astype(int) * 7919 + row.astype(int) * 104729) % 4096]; o = col(158, 30, 28) * (.72 + .45 * r[..., None]); o = np.where((r > .93)[..., None], col(232, 150, 84), o); return np.where(((fx * 2) ** 2 + ((fy - .55) * 1.6) ** 2 > .95)[..., None], col(84, 14, 18), o)
def tuft(u, v): return col(236, 226, 203) * (1 - .30 * (np.sin(u * 88 + v * 300) * np.sin(v * 410 - u * 60) > .3)[..., None])
O = A.copy(); put = lambda m, c: O.__setitem__(m, (c if c.ndim == 1 else c[m]))
# legs: thick tights up to the suit, one tone and a soft fold at knee and ankle; her shoes stay
leg = body & (ar < .4) & (y < .74) & (ft < .5); top = .575 + .10 * np.clip((X - .10) / .13, 0, 1) + wob; put(leg, col(186, 178, 160) * (1 - .16 * (np.abs(np.sin(y * 34 + th * 2)) < .10)[..., None] - .10 * (z < 0)[..., None]))
trunk = body & (ar < .5) & (y >= top) & (y < 1.25); put(trunk, seq(np.where(y < .60, x * 1.2 + np.sign(z) * 3, th * .27), y))
# folds under the bust line and over the hips, large and few
fold = trunk & (np.abs(np.sin(th * 4 + y * 19)) < .055) & (y > .66); O[fold] *= .62
put(leg & (y > top - .034) & (y < top + .006), tuft(th, y)); put(leg & (np.abs(y - top + .037) < .0035), INK)
belt = trunk & (np.abs(y - .885 - .3 * wob) < .037); put(belt, col(84, 48, 28)); put(trunk & (np.abs(np.abs(y - .885 - .3 * wob) - .037) < .0045), INK); hole = belt & ((th * 7 % 1 - .5) ** 2 + ((y - .885) / .03) ** 2 < .05); put(hole, col(214, 160, 72))
bk = np.maximum(X / .062, np.abs(y - .885) / .054); fr = trunk & (z > 0); put(fr & (bk < 1.1), INK); put(fr & (bk < 1), col(222, 164, 66)); put(fr & (bk < .62), INK); put(fr & (bk < .52), col(84, 48, 28))
# collar and arm holes: fur; upper arms hers; gloves from above the elbow, bangles go under them
collar = body & (ar < .5) & (y > 1.165 + wob) & (y < 1.30); put(collar, tuft(th, y)); put(body & (ar < .5) & (np.abs(y - 1.163 - wob) < .004), INK)
hole2 = body & (ar >= .22) & (ar < .72) & (y > .95); put(hole2, tuft(y * 9, X)); glove = body & (ar >= .5) & (X > .40 + .004 * np.sin(y * 200)); put(glove, col(58, 82, 58) * (1 - .22 * (np.abs(np.sin(X * 52 + y * 9)) < .13)[..., None])); put(glove & (X < .413), INK)
Image.fromarray((O.clip(0, 1) * 255).astype('u1')).save('gloria_show.webp', quality=90, method=6); subprocess.run([sys.executable, '-B', '../santa/lit.py', 'gloria_show.webp'], check=True)
