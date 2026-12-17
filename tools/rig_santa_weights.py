# Skin-weight clean-up on the prepared rig, before the bake (bpy 5.x):   bl/bin/python rig_santa_weights.py rig.glb out.glb
# HANDS (Colin, b108: "make sure they're properly rigged, ARP struggles on thick characters ... a real grip, fingers wrapped, no warping").
#   Measured first: every hand vertex already sits on the right finger (0 of 733 on another finger than the nearest), but the steps between the
#   palm and each finger segment are hard, so a closed hand creases and facets at the knuckles. Smoothed here: N rounds of
#   w = (1 - K) * w + K * mean(neighbours), over the hand + finger groups only, a neighbour counted only if it belongs to the SAME finger or to the
#   palm (so fingers never bleed into each other); each vertex keeps its own total hand weight (the wrist / forearm blend is untouched).
# glTF splits vertices along UV seams: duplicates at one position are treated as ONE point (same weights), so no crack opens at a seam.
import bpy, sys, re
from collections import defaultdict
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
HAND_N, HAND_K = 6, .5
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
mesh = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
me = mesh.data; VG = mesh.vertex_groups
# points: seam duplicates welded by position
key = lambda co: (round(co.x, 5), round(co.y, 5), round(co.z, 5))
pid = {}; pts = []
for v in me.vertices:
    k = key(v.co)
    if k not in pid: pid[k] = len(pts); pts.append([])
    pts[pid[k]].append(v.index)
vp = {i: pid[key(me.vertices[i].co)] for i in range(len(me.vertices))}
nb = defaultdict(set)
for e in me.edges:
    p, q = vp[e.vertices[0]], vp[e.vertices[1]]
    if p != q: nb[p].add(q); nb[q].add(p)
def read(names):  # point -> {group: weight} (from the point's first vertex), only the named groups
    ids = {VG[n].index: n for n in names if n in VG}; W = {}
    for p, vs in enumerate(pts):
        d = {ids[g.group]: g.weight for g in me.vertices[vs[0]].groups if g.group in ids}
        if d: W[p] = d
    return W
def write(W, names):
    for p, d in W.items():
        for vi in pts[p]:
            for n in names:
                if n not in VG: continue
                w = d.get(n, 0.0)
                if w > 1e-5: VG[n].add([vi], w, 'REPLACE')
                else: VG[n].remove([vi])
report = []
for S in ('Left', 'Right'):
    fam = {'mixamorig_%sHand' % S: 'palm'}
    for f in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky'):
        for i in (1, 2, 3, 4): fam['mixamorig_%sHand%s%d' % (S, f, i)] = f
    names = [n for n in fam if n in VG]
    W = read(names); tot0 = {p: sum(d.values()) for p, d in W.items()}
    dom = lambda d: fam[max(d, key=d.get)]
    for _ in range(HAND_N):
        new = {}
        for p, d in W.items():
            fp = dom(d); ns = [W[q] for q in nb[p] if q in W and (fp == 'palm' or dom(W[q]) in (fp, 'palm'))]
            if not ns: new[p] = d; continue
            m = defaultdict(float)
            for q in ns:
                for n, w in q.items(): m[n] += w / len(ns)
            e = {n: (1 - HAND_K) * d.get(n, 0) + HAND_K * m.get(n, 0) for n in set(d) | set(m)}
            if fp != 'palm': e = {n: w for n, w in e.items() if fam[n] in (fp, 'palm')}   # a finger point takes no weight from another finger
            s = sum(e.values()) or 1; new[p] = {n: w * tot0[p] / s for n, w in e.items() if w * tot0[p] / s > 1e-4}
        W = new
    write(W, names)
    report.append('%s hand: %d points smoothed (%d rounds, k %.2f)' % (S, len(W), HAND_N, HAND_K))
print('[WEIGHTS]', '; '.join(report))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=a[1], export_image_format='AUTO', export_animations=False)
