"""KAREN'S STAND-IN (pieces/town/karen.js) out of the waitress, until Colin's own model is there: taller, a long neck, a padded coat over a bathrobe, boots. Nothing of the waitress's files is changed.
python3 -B karen.py body waitress.glb plain.glb : the shape, no clips      python3 -B karen.py paint waitress.glb waitress.webp karen.webp : the paint, by where on her body each spot lies
Then the clips from the Mixamo library: HANDS=1 SOFT=1.2 python3 -B ../santa/clips.py plain.glb <retarget-anims/library/clips> clips.glb (list: CLIPS below), node karen.mjs clips.glb karen.glb <node_modules>, python3 ../santa/lit.py karen.webp, python3 tools/small.py karen.glb
HIS MODEL: Mixamo bone names, facing +z, then only the line with clips.py and karen.mjs; its name goes into WHO in body.js and into HER in karen.js."""
import sys, os; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../tools/stocky'))
from glb import *
CLIPS = 'k_shift=Weight_Shift:loop k_t0=Talking k_t1=Talking_1 k_t2=Talking_2 k_t3=Talking_3 k_ang=Angry_Gesture k_arg=Standing_Arguing:part/0/9 k_secret=Telling_A_Secret k_dis=Dismissing_Gesture_1 k_what=Whatever_Gesture k_shake=Annoyed_Head_Shake k_point=Pointing_2'
# how much bigger, how much longer the neck (metres before that)
BIG, NECK = 1.09, .075
st = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1); sm = lambda x: x * x * (3 - 2 * x); lum = lambda c: c @ np.array([.3, .59, .11])
def world(g, n): m = np.eye(4); m[:3, :3] = np.stack([qrot(g.W0[n], e) for e in np.eye(3)], 1); m[:3, 3] = g.X0[n]; return m
def rest(g): W, X = g.fk(g.R[None], g.T[None]); g.W0, g.X0 = W[0], X[0]
def prims(g):
    for x in g.j['nodes']:
        if 'mesh' in x and 'skin' in x:
            for p in g.j['meshes'][x['mesh']]['primitives']: yield p, np.array(g.j['skins'][x['skin']]['joints'])
def metres(g, p, jn): P = g.acc(p['attributes']['POSITION']).astype(float); A = world(g, int(jn[0])) @ g.ibm[int(jn[0])]; return P @ A[:3, :3].T + A[:3, 3]
# what of the waitress goes: her glasses, pencil, loose strands, the bow of her apron, its pockets. Whole loose pieces whose middle lies in one of these boxes [x to the side, y, z]
GONE = [[(0, .02), (1.46, 1.56), (.13, .16)], [(.11, .14), (1.50, 1.56), (0, .1)], [(.1, .16), (1.62, 1.72), (0, .13)], [(.12, .18), (1.40, 1.50), (-.03, .05)], [(0, .10), (1.36, 1.46), (-.12, -.05)], [(0, .14), (.85, 1.06), (-.2, -.1)], [(.06, .11), (.90, .95), (.08, .13)]]
def loose(g, p, jn):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    Q = metres(g, p, jn); F = g.acc(p['indices']).reshape(-1, 3).astype(int); key = np.unique((Q * 4e3).round().astype(int), axis=0, return_inverse=True)[1].reshape(-1); f = key[F]; n = key.max() + 1; _, l = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (n, n)), False); keep = np.ones(len(F), bool)
    for i in np.unique(l[f[:, 0]]):
        t = l[f[:, 0]] == i
        if t.sum() > 300: continue
        q = Q[np.unique(F[t])]; c = (q.min(0) + q.max(0)) / 2; c[0] = abs(c[0])
        if any(all(a <= v <= b for v, (a, b) in zip(c, box)) for box in GONE): keep &= ~t
    return F[keep]
def share(g, p, jn):
    J = jn[g.acc(p['attributes']['JOINTS_0']).astype(int)]; W = g.acc(p['attributes']['WEIGHTS_0']).astype(float); W /= W.sum(1, keepdims=True)
    return lambda pat: sum(np.where(np.array([any(s in n for s in pat) for n in g.names])[J[:, k]], W[:, k], 0) for k in range(4))
if sys.argv[1] == 'body':
    g = Glb(sys.argv[2]); g.skin(); rest(g); g.j['animations'] = []; new = []
    for p, jn in prims(g): F = loose(g, p, jn); g.put(p['indices'], F.reshape(-1, 1))
    for p, jn in prims(g):
        Q = metres(g, p, jn); N = g.acc(p['attributes']['NORMAL']).astype(float); of = share(g, p, jn); head = of(['_Head', 'Neck']); arm = of(['Arm', 'Shoulder']); hand = of(['Hand']); foot = of(['Foot', 'Toe']); y = Q[:, 1].copy()
        # the coat hangs lower than her dress did, and wider: below the hips the hem goes down (only what stands off the legs is cloth)
        leg = [min(np.hypot(q[0] - s * .104, q[2] + .04) for s in (-1, 1)) for q in Q]; cloth = sm(st(.075, .105, np.array(leg))) * st(.95, .80, y) * st(.40, .47, y) * (1 - foot); Q[:, 1] -= cloth * (.90 - y) * .42; Q[:, 0] *= 1 + .10 * cloth; Q[:, 2] *= 1 + .08 * cloth
        # padding: sleeves most, tight again at the wrist; chest a little
        r = np.abs(Q[:, 0]); pad = .034 * arm * (1 - hand) * st(.63, .56, r) * (.75 + .25 * np.cos(r * 38)) + .020 * (1 - arm) * (1 - head) * (1 - foot) * st(.80, .95, y); Q += N * pad[:, None]
        # boots
        Q[:, 0] += N[:, 0] * .016 * foot; Q[:, 2] += N[:, 2] * .016 * foot
        # the neck: everything of her head goes up as a whole, and a bit forward
        up = sm(st(1.30, 1.40, y)) * head; Q[:, 1] += NECK * up; Q[:, 2] += .02 * up
        new.append((p, Q * BIG))
    # bones: the head up by the same, then everything bigger
    h = g.id['Head']; up = qrot(qinv(g.W0[g.par[h]]), np.array([0, NECK, .02])); g.T[h] += up; g.T *= BIG
    for i, x in enumerate(g.j['nodes']):
        if 'translation' in x or np.abs(g.T[i]).max() > 0: x['translation'] = [float(v) for v in g.T[i]]
    rest(g)
    for p, Q in new:
        g.put(p['attributes']['POSITION'], Q); F = g.acc(p['indices']).reshape(-1, 3).astype(int); key = np.unique((Q * 2e3).round().astype(int), axis=0, return_inverse=True)[1].reshape(-1); fn = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]); N = np.zeros((key.max() + 1, 3))
        for k in range(3): np.add.at(N, key[F[:, k]], fn)
        N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]; g.put(p['attributes']['NORMAL'], N[key])
    for sk in g.j['skins']: g.put(sk['inverseBindMatrices'], np.stack([np.linalg.inv(world(g, int(n))).T.reshape(-1) for n in sk['joints']]))
    g.save(sys.argv[3]); print('height', max(Q[:, 1].max() for _, Q in new))
else:
    from PIL import Image; from scipy.ndimage import distance_transform_edt, gaussian_filter
    g = Glb(sys.argv[2]); P, J, W, F = g.skin(); rest(g); p = g.prim; jn = g.jn; Q = metres(g, p, jn); of = share(g, p, jn); im = np.asarray(Image.open(sys.argv[3]).convert('RGB')).astype(float) / 255; n = im.shape[0]; uv = g.acc(p['attributes']['TEXCOORD_0']).astype(float) * n
    at = np.stack([Q[:, 0], Q[:, 1], Q[:, 2], of(['_Head']), of(['Hand']), of(['Foot', 'Toe']), of(['Arm', 'Shoulder']), of(['Neck']), of(['UpLeg', '_LeftLeg', '_RightLeg', '_Hips'])], 1); M = np.zeros((n, n, at.shape[1])); hit = np.zeros((n, n), bool)
    for t in F:
        a, b, c = uv[t]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int).clip(0, n - 1); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int).clip(0, n - 1); X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(d) < 1e-9: continue
        v = ((X - a[0]) * (c[1] - a[1]) - (Y - a[1]) * (c[0] - a[0])) / d; w = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / d; k = (v > -.02) & (w > -.02) & (v + w < 1.02); M[y0:y1 + 1, x0:x1 + 1][k] = ((1 - v - w)[..., None] * at[t[0]] + v[..., None] * at[t[1]] + w[..., None] * at[t[2]])[k]; hit[y0:y1 + 1, x0:x1 + 1] |= k
    i = distance_transform_edt(~hit, return_distances=False, return_indices=True); M = M[i[0], i[1]]; x, y, z, head, hand, foot, arm, neck, leg = np.moveaxis(M, -1, 0); L = lum(im); mx, mn = im.max(2), im.min(2); sat = (mx - mn) / np.maximum(mx, 1e-3); r, gr, b = np.moveaxis(im, -1, 0); C = lambda h: np.array([h >> 16, h >> 8 & 255, h & 255]) / 255
    skin = (sat > .30) & (gr / np.maximum(r, 1e-3) < .76) & (r > .38); scruff = (head < .5) & (y > 1.28) & (sat < .3); body = (head < .4) & (hand < .5) & (foot < .5) & (~((neck > .4) & (y > 1.31)) | scruff); bare = body & (y < .52) & (np.hypot(np.abs(x) - .104, z + .04) < .098)
    out = im.copy(); rnd = np.random.default_rng(3); noise = gaussian_filter(rnd.standard_normal((n, n)), 26); noise /= noise.std()
    # coat: mustard, stitched in diamonds; open at the front. Folds: where the old paint was dark, and big calm shapes
    sleeve = (arm > .5) & (np.abs(x) > .16); s = np.abs(x) - .16; around = np.arctan2(z + .09, y - 1.24) * .085; u = np.where(sleeve, s, np.arctan2(x, z + .04) * .20); h = np.where(sleeve, around, y); q = .105; e = np.minimum(np.abs(((u + h) / q) % 1 - .5), np.abs(((u - h) / q) % 1 - .5)) * q; puff = np.minimum(1, e / .045)
    fold = sm(st(.62, .30, L)) * .55 + st(.2, 1.4, noise) * .6; dark = (fold > .42) | ((z < -.02) & (noise > .3) & ~sleeve); coat = np.where(dark[..., None], C(0x8a5f16), C(0xd09527)); coat = coat * (1 + .10 * (puff - .5))[..., None]; coat = np.where(((puff > .8) & ~dark & (noise < -.2))[..., None], C(0xe0a83a), coat); line = np.minimum(e, 9) < .0036; coat = np.where(line[..., None], C(0x5a3d12), coat)
    # bathrobe: a wedge, narrow at the neck, wide at the hem; crossed over, a belt
    wide = np.interp(y, [.45, .9, 1.05, 1.31], [.120, .092, .082, .045]); front = body & (z > -.06) & (np.abs(x) < wide) & ~sleeve; robe = np.where((sm(st(.55, .25, L)) + st(.3, 1.5, noise) > .5)[..., None], C(0x23524c), C(0x3f7f74)); cross = np.abs(x + .05 - (y - 1.05) * .20) < .0035; robe = np.where((cross & (y > 1.05))[..., None], C(0x173833), robe); robe = np.where(((np.abs(x - .010) < .003) & (y < 1.0))[..., None], C(0x173833), robe)
    belt = (np.abs(y - 1.03) < .021) | ((np.abs(x - .030 - (1.0 - y) * .10) < .014) & (y > .80) & (y < 1.03)) | ((np.abs(x + .012 + (1.0 - y) * .06) < .013) & (y > .84) & (y < 1.03)); robe = np.where(belt[..., None], C(0x5a9a8b), robe); edge = belt & ((np.abs(np.abs(y - 1.03) - .021) < .003)); robe = np.where(edge[..., None], C(0x173833), robe); lip = np.abs(np.abs(x) - wide) < .0045
    out = np.where(body[..., None], coat, out); out = np.where(front[..., None], robe, out); out = np.where((front & lip | body & (z > -.06) & ~sleeve & lip)[..., None], C(0x2a200f), out)
    # buttons down the edge
    bt = body & (z > 0) & ~sleeve & (np.hypot(np.abs(x) - wide - .020, (y % .10) - .05) < .009); out = np.where(bt[..., None], C(0x9c9a86), out)
    # cuffs of the robe at her wrists; bare shins; boots with a fur edge
    cuff = body & (np.abs(x) > .585) & (arm > .3); out = np.where(cuff[..., None], C(0x3f7f74), out); out = np.where(bare[..., None], np.where((L > .42)[..., None], C(0xd79a7c), C(0xa56650)), out)
    boot = (foot > .5) | bare & (y < .245); fur = boot & (y > .185) | bare & (y < .27) & (y > .185); out = np.where(boot[..., None], np.where((noise > .5)[..., None], C(0x2f3632), C(0x46504a)), out); out = np.where((boot & (y < .028))[..., None], C(0x23251f), out); out = np.where((boot & (y > .03) & (y < .062) & (noise > -.3))[..., None], C(0xc9cbb8), out); out = np.where(fur[..., None], np.where((np.abs(noise) > .8)[..., None], C(0xb9ab86), C(0xd9cda8)), out)
    # her hair, wound up: what is grey on her head becomes brown rose. Eyes, lashes, teeth and pearl stay
    hair = (head > .4) & (sat < .30) & (L > .16) & ~((z > .085) & (y < 1.57)) & ~((np.abs(np.abs(x) - .083) < .024) & (np.abs(y - 1.402) < .026) & (z > .035)); out = np.where(hair[..., None], C(0x9a6a52) * (.42 + .85 * L)[..., None], out)
    out = np.where((hit | (distance_transform_edt(~hit) < 9))[..., None], out, im); Image.fromarray((out.clip(0, 1) * 255).round().astype('u1')).save(sys.argv[4], quality=90, method=6)
