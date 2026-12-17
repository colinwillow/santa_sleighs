# Smooth torso weights (bpy 5.x), for every lane-D character (elves + snowman):   bl/bin/python rig_elf_torso.py in.glb out.glb [amount=1]
# The game layers an upper-body aim clip (Spine and up) over a run, so Spine..Spine2 twist against the legs. v1's rigs put the
# waist almost all on Spine1 (the elves' Spine2 owns no vertex at all), so the whole twist lands in one ring = a pinched waist.
# Here the CHAIN share of each vertex (its Hips + Spine + Spine1 + Spine2 weight, never anything else: legs, arms, neck, jiggle,
# hat stay exactly as they were) is re-dealt by height between the bone centres: below the Hips centre all Hips, above the Spine2
# centre all Spine2, linear (smoothstepped) in between. Head-dominated vertices (hair, hat) are left alone. Joints don't move.
import bpy, sys
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
AMT = float(a[2]) if len(a) > 2 else 1.0
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0], bone_heuristic='FORTUNE')
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
CH = ['mixamorig_Hips', 'mixamorig_Spine', 'mixamorig_Spine1', 'mixamorig_Spine2']
z = [(arm.matrix_world @ arm.data.bones[n].head_local).z for n in CH + ['mixamorig_Neck']]
cen = [(z[i] + z[i + 1]) / 2 for i in range(4)]
def basis(h):
    w = [0.0] * 4
    if h <= cen[0]: w[0] = 1; return w
    if h >= cen[3]: w[3] = 1; return w
    for i in range(3):
        if cen[i] <= h <= cen[i + 1]:
            t = (h - cen[i]) / (cen[i + 1] - cen[i]); t = t * t * (3 - 2 * t)
            w[i] = 1 - t; w[i + 1] = t; return w
    return w
for mesh in [o for o in bpy.data.objects if o.type == 'MESH']:
    vg = mesh.vertex_groups
    for n in CH:
        if n not in vg: vg.new(name=n)
    idx = [vg[n].index for n in CH]; gi = {g.index: g.name for g in vg}
    before = [0] * 4; after = [0] * 4; moved = 0
    for v in mesh.data.vertices:
        if not v.groups: continue
        dom = gi[max(v.groups, key=lambda g: g.weight).group]
        cur = {g.group: g.weight for g in v.groups}
        old = [cur.get(i, 0.0) for i in idx]; s = sum(old)
        if old.index(max(old)) >= 0 and s > 0: before[old.index(max(old))] += 1 if max(old) >= max(cur.values()) else 0
        if s <= 1e-4 or dom in ('mixamorig_Head', 'mixamorig_HeadTop_End') or dom.startswith('hat'): continue
        h = (mesh.matrix_world @ v.co).z; b = basis(h)
        new = [old[k] * (1 - AMT) + s * b[k] * AMT for k in range(4)]
        for k in range(4):
            if new[k] > 1e-4: vg[CH[k]].add([v.index], new[k], 'REPLACE')
            elif idx[k] in cur: vg[CH[k]].remove([v.index])
        moved += 1
    for v in mesh.data.vertices:
        if not v.groups: continue
        g = max(v.groups, key=lambda g: g.weight)
        if g.group in idx: after[idx.index(g.group)] += 1
    print('TORSO %s: centres %s, %d verts re-dealt; dominated by Hips/Spine/Spine1/Spine2 before %s after %s' % (
        mesh.name, ' '.join('%.3f' % c for c in cen), moved, before, after))
bpy.ops.export_scene.gltf(filepath=a[1], export_image_format='AUTO', export_animations=False)
