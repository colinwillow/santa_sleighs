# python3 assets/sack/fit.py skin.json: lays round-ended capsules (two centres, two radii, on one bone) into Santa's skin until their common surface runs along his, in all poses at once. Prints the table for body.js and how far it is off.
import json, sys, numpy as np
d = json.load(open(sys.argv[1])); rng = np.random.default_rng(3); dom = np.array(d['dom']); idx = np.array(d['idx']).reshape(-1, 3); O = d['out']; P = np.array([o['p'] for o in O]).reshape(len(O), -1, 3)
# points spread evenly over the triangles, not only their corners
a = P[0][idx]; ar = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1); skip = np.isin(dom[idx[:, 0]], ['cigar', 'hat_tip']) | np.array(['Index' in n or 'Middle' in n or 'Ring' in n or 'Pinky' in n or 'Thumb' in n for n in dom])[idx[:, 0]]; ar[skip] = 0
N = 5000; t = rng.choice(len(idx), N, p=ar / ar.sum()); u = rng.random((N, 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]; w = np.c_[1 - u.sum(1), u]; X = np.einsum('ptkc,tk->ptc', P[:, idx[t]], w); D = dom[idx[t][:, 0]]
M = {b: np.array([o['b'][b] for o in O]).reshape(len(O), 4, 4).transpose(0, 2, 1) for b in O[0]['b']}
at = lambda b, x: np.linalg.inv(M[b][0]) @ np.append(x, 1)
# name, bone, start and end in the standing pose, radii
R = [('bottom', 'Hips', (-.13, .72, -.10), (.13, .72, -.10), .22, .22), ('hips', 'Hips', (-.14, .80, .04), (.14, .80, .04), .24, .24), ('belly', 'Spine', (-.12, .93, .08), (.12, .93, .08), .25, .25), ('waist', 'Spine', (-.13, .95, -.10), (.13, .95, -.10), .24, .24), ('chest', 'Spine1', (-.12, 1.12, .02), (.12, 1.12, .02), .24, .24), ('back', 'Spine1', (-.12, 1.13, -.17), (.12, 1.13, -.17), .22, .22), ('blades', 'Spine2', (-.13, 1.29, -.2), (.13, 1.29, -.2), .19, .19), ('collar', 'Spine2', (-.15, 1.38, .0), (.15, 1.38, .0), .14, .14), ('neck', 'Spine2', (-.05, 1.42, -.2), (.05, 1.42, -.2), .16, .16)]
c = lambda b: M[b][0][:3, 3]
R += [('head', 'Head', c('Head') + (0, .02, .0), c('Head') + (0, .12, .02), .17, .16), ('hat', 'hat_01', c('hat_01'), c('hat_03'), .15, .08)]
for s in ('Left', 'Right'): R += [(s + ' shoulder', s + 'Arm', c(s + 'Arm'), (c(s + 'Arm') + c(s + 'ForeArm')) / 2, .15, .13), (s + ' arm', s + 'Arm', (c(s + 'Arm') + c(s + 'ForeArm')) / 2, c(s + 'ForeArm'), .12, .1), (s + ' forearm', s + 'ForeArm', c(s + 'ForeArm'), c(s + 'Hand'), .1, .07), (s + ' thigh', s + 'UpLeg', c(s + 'UpLeg'), c(s + 'Leg'), .16, .13), (s + ' shin', s + 'Leg', c(s + 'Leg'), c(s + 'Foot'), .12, .1), (s + ' foot', s + 'Foot', c(s + 'Foot') + (0, -.1, -.05), c(s + 'ToeBase'), .1, .1)]
for n in ('bottle_1', 'bottle_2'):
    q = P[0][dom == n]; m = q.mean(0); _, sv, vt = np.linalg.svd(q - m); h = vt[0] * np.ptp((q - m) @ vt[0]) * .33; R += [(n, n, m - h, m + h, .05, .03)]
K = len(R); A = np.array([at(r[1], r[2])[:3] for r in R]); B = np.array([at(r[1], r[3])[:3] for r in R]); ra = np.array([r[4] for r in R], float); rb = np.array([r[5] for r in R], float)
Mk = np.array([M[r[1]] for r in R]); sc = np.linalg.norm(Mk[:, 0, :3, 0], axis=1); A0, B0 = A.copy(), B.copy(); th = [A, B, ra, rb]; m1 = [np.zeros_like(x) for x in th]; m2 = [np.zeros_like(x) for x in th]
# where the sack lies: his back, his shoulders, his bottom
back = np.where((X[..., 2] < .02) & (X[..., 1] > .55) & np.isin(D, ['Hips', 'Spine', 'Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm'])[None], 2.5, 1.)
fam = [set(x) for x in [('Hips', 'Spine', 'Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder', 'Neck')]]
allow = np.ones((K, N), bool)
def dist():
    a = np.einsum('kpij,kj->kpi', Mk[..., :3, :3], A) + Mk[..., :3, 3]; b = np.einsum('kpij,kj->kpi', Mk[..., :3, :3], B) + Mk[..., :3, 3]; ab = b - a; L = (ab ** 2).sum(-1) + 1e-9
    s = np.clip(((X[None] - a[:, :, None]) * ab[:, :, None]).sum(-1) / L[..., None], 0, 1); v = X[None] - a[:, :, None] - s[..., None] * ab[:, :, None]; l = np.sqrt((v ** 2).sum(-1)) + 1e-9; return s, v / l[..., None], l - (ra[:, None, None] * (1 - s) + rb[:, None, None] * s)
for it in range(700):
    s, n, e = dist(); k = e.argmin(0); pi, xi = np.indices(k.shape); E = e[k, pi, xi]; S = s[k, pi, xi]; Nn = n[k, pi, xi]; W = np.where(E > 0, 4., np.where(E < -.07, 0., 1.)) * back; g = np.sign(E) * np.minimum(abs(E), .06) * W
    G = [np.zeros_like(x) for x in th]
    for j in range(K):
        q = k == j
        if not q.any(): continue
        z = g[q] / X.shape[1] / len(O); pj = pi[q]; loc = np.einsum('nij,ni->nj', Mk[j][pj][:, :3, :3], Nn[q]) / sc[j]; G[0][j] = -(z * (1 - S[q])) @ loc; G[1][j] = -(z * S[q]) @ loc; G[2][j] = -(z * (1 - S[q])).sum(); G[3][j] = -(z * S[q]).sum()
    lr = .004 * (1 if it < 450 else .25)
    for x, gr, p, q, isp in zip(th, G, m1, m2, (1, 1, 0, 0)):
        p[:] = .9 * p + .1 * gr; q[:] = .99 * q + .01 * gr ** 2; st = lr * p / (1 - .9 ** (it + 1)) / (np.sqrt(q / (1 - .99 ** (it + 1))) + 1e-7); x -= st / (sc[:, None] if isp else 1)
    ra.clip(.03, .4, out=ra); rb.clip(.03, .4, out=rb)
s, n, e = dist(); E = e.min(0); tor = np.isin(D, list(fam[0])); print('// off by (cm): middle %.1f, 95 %% within %.1f; skin sticks out of them at most %.1f (torso %.1f, 99 %% %.1f)' % (np.median(abs(E)) * 100, np.percentile(abs(E), 95) * 100, E.max() * 100, E[:, tor].max() * 100, np.percentile(E[:, tor], 99) * 100))
bk = E[back > 1]; print('// his back and shoulders: 99 %% of the skin sticks out less than %.1f cm, all of it less than %.1f' % (np.percentile(bk, 99) * 100, bk.max() * 100)); q = np.unravel_index(np.where(back > 1, E, -9).argmax(), E.shape); print('worst', X[q], D[q[1]], O[q[0]]['n'], file=sys.stderr)
for i, r in enumerate(R): print("  ['%s', '%s', [%s], [%s], %.3f, %.3f]," % (r[0], r[1], ', '.join('%.4g' % v for v in A[i]), ', '.join('%.4g' % v for v in B[i]), ra[i], rb[i]))
print(np.unique(sc.round(4)), file=sys.stderr)
