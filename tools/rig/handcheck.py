"""Only the hands, every finger its own colour, out of a baked file: python3 -B handcheck.py in.glb out.jpg clip:seconds ... (rest = without a clip, fist:85,95,60,26,28,28 = from rest every finger bent by so many degrees at its three joints, then the thumb). Each row: right hand from the back, the palm, the thumb's side, the fingertips; then the left.
thumb yellow, index red, middle green, ring blue, little finger violet. in.glb = plain (before make.mjs packs it)."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../stocky'))
from glb import *; from PIL import Image, ImageDraw
g = Glb(sys.argv[1]); P, _, _, F = g.skin(); sk = g.j['skins'][0]; at = g.prim['attributes']; J, W = g.acc(at['JOINTS_0']).astype(int), g.acc(at['WEIGHTS_0']).astype(float); W = W / W.sum(1, keepdims=True); jn = sk['joints']; ib = g.acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); nm = [g.j['nodes'][i]['name'] for i in jn]; raw = g.acc(at['POSITION']).astype(float)
COL = {'Thumb': (250, 205, 50), 'Index': (225, 60, 50), 'Middle': (70, 180, 80), 'Ring': (70, 120, 230), 'Pinky': (170, 80, 200)}; Z = 220; rows = []
def mat(q): x, y, z, w = q; return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
for a in sys.argv[3:]:
    n, _, t = a.partition(':')
    if n == 'rest': R, T = g.R, g.T
    elif n == 'fist':
        R, T = g.R.copy(), g.T; v = [float(x) for x in t.split(',')]; v += [0, 0, 0][len(v) - 3:] if len(v) < 6 else []
        for S in ('Right', 'Left'):
            for f in COL:
                for q in (1, 2, 3): i = g.id[f'{S}Hand{f}{q}']; b = np.radians(-v[q - 1 + 3 * (f == 'Thumb')]) / 2; R[i] = qmul(g.R[i], np.array([np.sin(b), 0, 0, np.cos(b)]))
    else: ts, Rs, Ts = g.sample(n); k = int(np.abs(ts - float(t or 0)).argmin()); R, T = Rs[k], Ts[k]
    WR, WT = g.fk(R[None], T[None]); M = np.zeros((len(jn), 4, 4)); M[:, 3, 3] = 1
    for q, i in enumerate(jn): M[q, :3, :3] = mat(WR[0, i]); M[q, :3, 3] = WT[0, i]
    M = M @ ib; H = np.c_[raw, np.ones(len(raw))]; X = np.einsum('vk,vkij,vj->vi', W, M[J], H)[:, :3]; row = Image.new('RGB', (Z * 8, Z), (150, 165, 160)); d = ImageDraw.Draw(row)
    for h, S in enumerate(('Right', 'Left')):
        on = np.array([S + 'Hand' in x for x in nm]); w = (W * on[J]).sum(1); f = F[(w[F] > .4).all(1)]; dom = np.array([nm[q] for q in J[np.arange(len(J)), W.argmax(1)]]); p = lambda n: WT[0, g.id[S + 'Hand' + n]]
        u = p('Middle2') - p(''); u /= np.linalg.norm(u); s = p('Index1') - p('Pinky1'); s -= u * (s @ u); s /= np.linalg.norm(s); b = np.cross(s, u) * (1 if S == 'Left' else -1); c = p('') + u * .11
        for v, (dirn, up) in enumerate(((b, -u), (-b, -u), (s, -u), (u, b))):
            r = np.cross(up, dirn); Q = X - c; x, y, z = Q @ r, Q @ up, Q @ dirn; tri = f[np.argsort(z[f].mean(1))]
            for q in tri:
                nn = np.cross(X[q[1]] - X[q[0]], X[q[2]] - X[q[0]]); nn = nn / (np.linalg.norm(nn) + 1e-12); l = nn @ dirn
                if l < 0: continue
                part = [k for k in COL if any(k in dom[i] for i in q)]; col = COL[part[0]] if part else (205, 195, 185); o = (h * 4 + v) * Z
                d.polygon([(o + Z / 2 + x[i] * 800, Z / 2 - y[i] * 800) for i in q], fill=tuple(int(k * (.45 + .55 * l)) for k in col), outline=tuple(int(k * .35) for k in col))
    d.text((4, 4), a, fill=(0, 0, 0)); rows.append(row)
o = Image.new('RGB', (Z * 8, Z * len(rows)))
for i, r in enumerate(rows): o.paste(r, (0, i * Z))
o.save(sys.argv[2], quality=88)
