# Finger re-weight for a rig whose v1 finger weights are thin (bpy 5.x):   bl/bin/python rig_elf_fingers.py in.glb out.glb
# The brown elf's v1 rig (ARP) left whole knuckle segments almost empty (Middle1/2 owned 4 + 3 vertices, Pinky2 none), so a curled
# finger bent only at its tip -- a claw, not a fist. Here, per hand, every vertex whose weight is mostly hand + fingers keeps its total
# hand share, but that share is re-dealt by geometry: the nearest of the palm segments (wrist -> each finger's first knuckle, wrist -> thumb
# root) and the 15 finger segments (each bone head -> tail, tails on the child joints = FORTUNE import), blended with the parent bone over the
# first quarter of a segment so each knuckle bends smoothly. Fingers never share weight with each other. Run BEFORE rig_santa_weights.py.
import bpy, sys
from mathutils import Vector
from mathutils.geometry import intersect_point_line
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0], bone_heuristic='FORTUNE')
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; B = arm.data.bones; mw = arm.matrix_world
mesh = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices)); vg = mesh.vertex_groups
F = ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky'); BLEND = .25
def seg_d(p, h, t):
    q, f = intersect_point_line(p, h, t); f = min(1, max(0, f)); return (p - (h + (t - h) * f)).length, f
for S in ('Left', 'Right'):
    hand = 'mixamorig_%sHand' % S; W = lambda n: mw @ n
    segs = []   # (bone, parent bone or None, head, tail)
    hh = W(B[hand].head_local)
    for f in F: segs.append((hand, None, hh, W(B['mixamorig_%sHand%s1' % (S, f)].head_local)))
    for f in F:
        for i in (1, 2, 3):
            n = 'mixamorig_%sHand%s%d' % (S, f, i); par = hand if i == 1 else 'mixamorig_%sHand%s%d' % (S, f, i - 1)
            segs.append((n, par, W(B[n].head_local), W(B[n].tail_local)))
    names = {s[0] for s in segs}
    for n in names:
        if n not in vg: vg.new(name=n)
    gidx = {vg[n].index: n for n in names}
    cnt = {}; done = 0
    for v in mesh.data.vertices:
        cur = {g.group: g.weight for g in v.groups}; tot = sum(cur.values()) or 1
        hs = sum(w for gi, w in cur.items() if gi in gidx)
        if hs / tot < .5: continue
        p = mesh.matrix_world @ v.co
        best = min(segs, key=lambda s: seg_d(p, s[2], s[3])[0]); d, f = seg_d(p, best[2], best[3])
        new = {best[0]: hs}
        if best[1] and f < BLEND:
            k = .5 * (1 - f / BLEND); new = {best[0]: hs * (1 - k), best[1]: hs * k}
        for gi in list(cur):
            if gi in gidx: vg[gidx[gi]].remove([v.index])
        for n, w in new.items(): vg[n].add([v.index], w, 'REPLACE')
        done += 1
    for v in mesh.data.vertices:
        if v.groups:
            g = max(v.groups, key=lambda g: g.weight)
            if g.group in gidx: cnt[gidx[g.group]] = cnt.get(gidx[g.group], 0) + 1
    print('[FINGERS] %s: %d verts re-dealt; palm %d, %s' % (S, done, cnt.get(hand, 0), ', '.join('%s %s' % (f, ' / '.join(
        str(cnt.get('mixamorig_%sHand%s%d' % (S, f, i), 0)) for i in (1, 2, 3))) for f in F)))
bpy.ops.export_scene.gltf(filepath=a[1], export_image_format='AUTO', export_animations=False)
