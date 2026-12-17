# Re-rig the snowman's FINGERS from his mesh (bpy 5.x):   bl/bin/python rig_snowman_fingers.py in.glb out.glb
# v1's ARP finger joints don't follow his glove (Middle zig-zags up 7 cm then down 14; Index3's vertices sit 15 cm from its bone), so any
# curl -- a punch clip's fist, the game's finger grip -- tore the hand. The idea of blender-addons pipeline/handrig.py, for five fingers:
# per hand, the hand's vertices (mostly hand + finger weight) are cut across the palm axis, moving the cut out until what is left falls into
# FOUR connected blobs (the fingers; connectivity by POSITION, glTF splits vertices on UV seams), and the thumb the same way along its own
# axis (old thumb root -> the hand point farthest off the palm axis). Fingers are matched to the old chains by nearest root, and a new 3-joint chain runs through the blob's own centroids (root, 45 %, 75 %,
# tip of its length along the blob's main axis). Its vertices are weighted along that chain (each joint blended over 25 % of a segment,
# the root blended back to the hand); the palm keeps the Hand. Only bone REST positions move (edit mode); weights outside the hands, every
# other bone and the mesh are untouched. Run right after rig_santa_prep.py (before rig_santa_weights.py smooths the hands).
import bpy, sys, itertools
import numpy as np
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0], bone_heuristic='FORTUNE')
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; mw = arm.matrix_world; B = arm.data.bones
me = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices)); vg = me.vertex_groups
V = me.data.vertices; n = len(V); P = np.array([tuple(me.matrix_world @ v.co) for v in V])
F = ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky'); FR = (0, .45, .75, 1.0); BL = .25
key = {}; rep = np.zeros(n, int)
for i in range(n): rep[i] = key.setdefault(tuple(np.round(P[i], 5)), i)
nb = {}
for e in me.data.edges:
    i, j = rep[e.vertices[0]], rep[e.vertices[1]]
    if i != j: nb.setdefault(i, set()).add(j); nb.setdefault(j, set()).add(i)
gname = {g.index: g.name for g in vg}
def comps(S):
    S = set(S); seen = set(); out = []
    for s in S:
        if s in seen: continue
        st = [s]; seen.add(s); c = []
        while st:
            k = st.pop(); c.append(k)
            for m in nb.get(k, ()):
                if m in S and m not in seen: seen.add(m); st.append(m)
        out.append(c)
    return sorted(out, key=len, reverse=True)
plan = {}
for Sd in ('Left', 'Right'):
    hand = 'mixamorig_%sHand' % Sd
    chain = {f: ['mixamorig_%sHand%s%d' % (Sd, f, i) for i in (1, 2, 3)] for f in F}
    names = {hand} | {b for c in chain.values() for b in c}
    hidx = {vg[x].index for x in names if x in vg}
    hv = []
    for i in range(n):
        if rep[i] != i: continue
        tot = sum(g.weight for g in V[i].groups) or 1
        if sum(g.weight for g in V[i].groups if g.group in hidx) / tot >= .5: hv.append(i)
    wr = np.array(tuple(mw @ B[hand].head_local)); roots = {f: np.array(tuple(mw @ B[chain[f][0]].head_local)) for f in F}
    x = np.mean([roots[f] for f in F if f != 'Thumb'], axis=0) - wr; L = np.linalg.norm(x); x /= L
    t = {i: float(np.dot(P[i] - wr, x)) for i in hv}
    best = None
    for k in np.linspace(.6, 1.8, 61):
        cs = [c for c in comps([i for i in hv if t[i] > k * L]) if len(c) >= max(8, len(hv) * .01)]
        if len(cs) == 4: best = (k, cs); break
    if not best: raise SystemExit('[SFING] %s hand: the four fingers never part' % Sd)
    k, cs = best; inF = set(i for c in cs for i in c)
    # the THUMB: on its own axis -- from the old thumb root toward the hand vertex that stands farthest off the palm axis
    rest = [i for i in hv if i not in inF]
    perp = lambda i: np.linalg.norm((P[i] - wr) - np.dot(P[i] - wr, x) * x)
    tip = max(rest, key=perp); th0 = roots['Thumb']; ut = P[tip] - th0; Lt = np.linalg.norm(ut); ut /= Lt
    tt = {i: float(np.dot(P[i] - th0, ut)) for i in rest}; thumb = None
    for k2 in np.linspace(-.3, .9, 61):
        for c in comps([i for i in rest if tt[i] > k2 * Lt]):
            if tip in c and len(c) >= 8:
                tmin = min(t[i] for i in c)
                if len(c) < len(rest) * .6: thumb = (k2, c)
                break
        if thumb: break
    if not thumb: raise SystemExit('[SFING] %s hand: no thumb blob' % Sd)
    cs = [thumb[1]] + cs
    base = [P[min(c, key=lambda i: t[i])] for c in cs[1:]]
    pm4 = min(itertools.permutations(range(4)), key=lambda pm: sum(np.linalg.norm(base[j] - roots[F[1 + pm[j]]]) for j in range(4)))
    perm = [0] + [1 + p for p in pm4]
    fingers = {}
    for j, c in enumerate(cs):
        f = F[perm[j]]; Q = P[c]; ctr = Q.mean(0)
        u = np.linalg.svd(Q - ctr)[2][0]
        if np.dot(u, ctr - wr) < 0: u = -u
        s = (Q - ctr) @ u; s0, s1 = s.min(), s.max(); sn = (s - s0) / (s1 - s0)
        J = []
        for fr in FR:
            sel = np.abs(sn - fr) < .08
            if sel.sum() < 3: sel = np.argsort(np.abs(sn - fr))[:5]
            J.append(Q[sel].mean(0))
        fingers[f] = (c, sn, J)
    plan[Sd] = (hand, chain, hidx, hv, fingers, k)
    print('[SFING] %s: %d hand points, fingers cut at %.2f of the palm, thumb at %.2f of its axis; blobs %s' % (Sd, len(hv), k, thumb[0], ', '.join('%s %d' % (f, len(fingers[f][0])) for f in F)))
# ---- move the joints (edit mode), each chain: 1 -> 2 -> 3 -> tip (bone 4 if the rig has one)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT'); E = arm.data.edit_bones; inv = mw.inverted()
for Sd, (hand, chain, hidx, hv, fingers, k) in plan.items():
    for f, (c, sn, J) in fingers.items():
        bs = chain[f] + (['mixamorig_%sHand%s4' % (Sd, f)] if 'mixamorig_%sHand%s4' % (Sd, f) in E else [])
        for bi, b in enumerate(chain[f]):
            eb = E[b]; eb.use_connect = False
            eb.head = inv @ Vector(J[bi]); eb.tail = inv @ Vector(J[bi + 1])
        if len(bs) == 4:
            eb = E[bs[3]]; eb.use_connect = False; d = Vector(J[3]) - Vector(J[2])
            eb.head = inv @ Vector(J[3]); eb.tail = inv @ (Vector(J[3]) + d * .5)
bpy.ops.object.mode_set(mode='OBJECT')
# ---- weights: blob vertices along their chain, the rest of the hand to the Hand
for Sd, (hand, chain, hidx, hv, fingers, k) in plan.items():
    owner = {}
    for f, (c, sn, J) in fingers.items():
        for i, s in zip(c, sn): owner[i] = (f, float(s))
    for b in [hand] + [x for cc in chain.values() for x in cc]:
        if b not in vg: vg.new(name=b)
    cnt = {}; hvs = set(hv)
    for i in range(n):
        r = rep[i]
        if r not in owner and r not in hvs: continue
        cur = {g.group: g.weight for g in V[i].groups}; hs = sum(w for gi, w in cur.items() if gi in hidx)
        if hs <= 0: continue
        if r in owner:
            f, s = owner[r]; seg = 0 if s < FR[1] else 1 if s < FR[2] else 2
            lo, hi = FR[seg], FR[seg + 1]; ft = (s - lo) / (hi - lo)
            par = hand if seg == 0 else chain[f][seg - 1]; me_b = chain[f][seg]
            new = {me_b: hs}
            if ft < BL: kk = .5 * (1 - ft / BL); new = {me_b: hs * (1 - kk), par: hs * kk}
        else:
            new = {hand: hs}
        for gi in list(cur):
            if gi in hidx: vg[gname[gi]].remove([i])
        for b, w in new.items(): vg[b].add([i], w, 'REPLACE')
        dom = max(new, key=new.get); cnt[dom] = cnt.get(dom, 0) + 1
    print('[SFING] %s weights (welded points dominated): palm %d, %s' % (Sd, cnt.get(hand, 0), ', '.join('%s %s' % (f, ' / '.join(
        str(cnt.get(b, 0)) for b in chain[f])) for f in F)))
bpy.ops.export_scene.gltf(filepath=a[1], export_image_format='AUTO', export_animations=False)
