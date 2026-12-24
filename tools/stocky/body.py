"""THE COLLISION BODY of a character, measured from its own mesh: a signed distance field of everything that is not an arm (belly, chest, beard, hips, thighs, belt), in the bind pose, 2.5 cm cells.
Inside / outside comes from the winding number, so the open seams of a generated mesh do not matter. A posed point is carried back to the bind pose by each body bone and the answers are mixed by the skin weights there.
    B = Body(glb); depth, bone = B.depth(points[f, k, 3], WR, WT)     depth > 0 = metres inside him"""
import numpy as np, re, os, hashlib
from scipy.spatial import cKDTree
from glb import *
ARM = re.compile(r'(Left|Right)(Shoulder|Arm|ForeArm|Hand)|weapon|hat|Hair|hair|ear', re.I); CELL = .025
KEEP = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg']
class Body:
    def __init__(s, g, cache='/tmp/stocky_cache'):
        s.g = g; P, J, W, F = g.skin(); s.P, s.J, s.W, s.F = P, J, W, F; nm = g.names
        s.bones = [g.id[k] for k in KEEP]; arm = np.array([bool(re.search(r'(Left|Right)(Arm|ForeArm|Hand)|weapon', x)) for x in nm]); hat = np.array([bool(re.match(r'hat|hair', x, re.I)) for x in nm])
        aw = (W * arm[J]).sum(1); hw = (W * hat[J]).sum(1); s.aw = aw; body = (aw < .5) & (hw < .5); s.body = body; fb = F[body[F].all(1)]
        # weights of the body bones at each body vertex; a shoulder counts as chest
        up = {n: i for i, n in enumerate(s.bones)}
        def own(n):
            while n >= 0 and n not in up: n = g.par[n]
            return up.get(n, 0)
        m = np.array([own(i) for i in range(len(nm))]); BW = np.zeros((len(P), len(s.bones)))
        for k in range(W.shape[1]): np.add.at(BW, (np.arange(len(P)), m[J[:, k]]), W[:, k])
        s.BW = BW; lo = P[body].min(0) - .12; hi = P[body].max(0) + .12; s.lo = lo; s.n = np.ceil((hi - lo) / CELL).astype(int) + 1
        key = hashlib.md5(P.tobytes() + W.tobytes() + b'4').hexdigest(); os.makedirs(cache, exist_ok=True); fn = f'{cache}/{key}.npz'
        if os.path.exists(fn): z = np.load(fn); s.D, s.WG = z['D'], z['WG']; return
        gr = np.stack(np.meshgrid(*[lo[i] + CELL * np.arange(s.n[i]) for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
        A, B, C = P[fb[:, 0]], P[fb[:, 1]], P[fb[:, 2]]; w = np.zeros(len(gr))
        for i in range(0, len(gr), 400):
            q = gr[i:i + 400, None]; a, b, c = A - q, B - q, C - q; la, lb, lc = (np.linalg.norm(x, axis=2) for x in (a, b, c)); det = (a * np.cross(b, c)).sum(2)
            w[i:i + 400] = np.arctan2(det, la * lb * lc + (a * b).sum(2) * lc + (b * c).sum(2) * la + (c * a).sum(2) * lb).sum(1) / (2 * np.pi)
        r = np.random.default_rng(1); u = r.random((len(fb) * 6, 2)); k = u.sum(1) > 1; u[k] = 1 - u[k]; f6 = np.repeat(fb, 6, 0); S = P[f6[:, 0]] * (1 - u.sum(1))[:, None] + P[f6[:, 1]] * u[:, :1] + P[f6[:, 2]] * u[:, 1:]
        S = np.concatenate([P[body], S]); SW = np.concatenate([BW[body], BW[f6].mean(1)]); d, i = cKDTree(S).query(gr, k=4)
        s.D = (d[:, 0] * np.where(w > .5, -1, 1)).reshape(s.n); s.WG = SW[i].mean(1).reshape(*s.n, -1); np.savez(fn, D=s.D, WG=s.WG)
    def grid(s, q, A):
        """trilinear read; outside the box = the edge value"""
        u = np.clip((q - s.lo) / CELL, 0, s.n - 1.001); i = u.astype(int); f = u - i; r = 0
        for c in range(8):
            o = np.array([c & 1, c >> 1 & 1, c >> 2 & 1]); w = np.prod(np.where(o, f, 1 - f), -1); k = i + o; v = A[k[..., 0], k[..., 1], k[..., 2]]; r = r + (w[..., None] if v.ndim > w.ndim else w) * v
        return r
    def depth(s, p, WR, WT, bones=None):
        """p [f, k, 3] world points, WR / WT the posed skeleton -> depth [f, k] (inside > 0) and which bone's flesh it is"""
        num = np.zeros(p.shape[:2]); den = np.zeros(p.shape[:2]); best = np.zeros(p.shape[:2]); who = np.zeros(p.shape[:2], int)
        for bi, n in enumerate(s.bones):
            if bones is not None and bi not in bones: continue
            M = s.g.ibm[n]; Bi = np.linalg.inv(M); q = qrot(qinv(WR[:, n])[:, None], p - WT[:, n][:, None]); q = q @ Bi[:3, :3].T + Bi[:3, 3]; w = np.maximum(s.grid(q, s.WG[..., bi]), 0) ** 2; out = np.any((q < s.lo - .02) | (q > s.lo + CELL * (s.n - 1) + .02), -1); w = np.where(out, 0, w); d = s.grid(q, s.D); num += w * d; den += w
            k = w > best; best[k] = w[k]; who[k] = bi
        return np.where(den > 1e-4, -num / np.maximum(den, 1e-4), -.2), who
    def skinned(s, idx, WR, WT):
        """the posed place of some mesh points: [f, k, 3]"""
        out = np.zeros((len(WR), len(idx), 3)); P = s.P[idx]
        for k in range(s.J.shape[1]):
            for n in np.unique(s.J[idx, k]):
                m = (s.J[idx, k] == n) & (s.W[idx, k] > 0)
                if not m.any(): continue
                M = s.g.ibm[int(n)]; l = P[m] @ M[:3, :3].T + M[:3, 3]; out[:, m] += s.W[idx][m, k][None, :, None] * (qrot(WR[:, n][:, None], l[None]) + WT[:, n][:, None])
        return out
    def arm_points(s, side, part='all', every=2):
        """mesh points of one arm that should never be inside him: the hand and forearm, and the upper arm once it is clear of the armpit"""
        nm = s.g.names; dom = s.J[np.arange(len(s.P)), s.W.argmax(1)]; tag = np.array([re.sub('mixamorig_', '', nm[d]) for d in dom]); h = np.array([t.startswith(side + 'Hand') for t in tag]); f = tag == side + 'ForeArm'; u = tag == side + 'Arm'; ax = np.abs(s.P[:, 0]); e = abs(s.g_fore(side)); u &= ax > e - .07
        m = {'all': h | f | u, 'hand': h, 'fore': f, 'upper': u}[part]; return np.where(m)[0][::every]
    def g_fore(s, side): return np.linalg.inv(s.g.ibm[s.g.id[side + 'ForeArm']])[0, 3]
