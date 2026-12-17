# Pose check for the baked Santa (bpy 5.x): renders + arm clearance.
#   bl/bin/python rig_santa_check.py santa_baked.glb guns_plain.glb outdir
# (both inputs WITHOUT Draco: gltf-transform copy + png first; tools/rig_santa.sh makes them in its work dir)
# 1. CLEARANCE: 13 frames across every clip:
#    the forearm + hand skin vs every other face of his body (coat skirt included): distance, negative when inside (ray parity), 3rd
#    percentile per side as Cyanide's armAuto reads it, the single deepest vertex, and the share of arm skin inside. Printed as a table and written to outdir/clearance.txt.
# 2. RENDERS: calm / run_f / idle (the rifle aim) / chop / sweep at a chosen frame, front + side, the Gatling on his right hand
#    (its grip_r at weapon_root_right, barrel along the forearm, scaled as v1: 1.75 x 1.3 x 0.85 at 2.0 m -> his height),
#    + a skeleton pass (LEFT blue / RIGHT red, as v1's tools/pose). PNGs in outdir; tools/rig_santa.sh joins them into a strip.
import bpy, sys, math, os
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
SRC, GUNS, OUT = a[0], a[1], a[2]
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
mesh = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
gi = {g.index: g.name for g in mesh.vertex_groups}
def dom(v):
    best = max(v.groups, key=lambda g: g.weight, default=None)
    return gi.get(best.group, '') if best else ''
import re
from mathutils.bvhtree import BVHTree
body = set(); armv = {'L': [], 'R': []}
for v in mesh.data.vertices:
    n = dom(v)
    if not re.search(r'(Shoulder|Arm|ForeArm|Hand|weapon|gun_tip)', n): body.add(v.index)
    for S, side in (('L', 'Left'), ('R', 'Right')):
        if re.search(side + r'(ForeArm|Hand)', n): armv[S].append(v.index)
polys = [tuple(p.vertices) for p in mesh.data.polygons if all(i in body for i in p.vertices)]
print('CHECK body verts', len(body), 'arm verts L', len(armv['L']), 'R', len(armv['R']))
DIRS = [Vector(d).normalized() for d in ((1, .13, .07), (-1, .11, -.05), (.09, 1, .12), (-.1, -1, .08), (.07, -.12, 1), (.12, .06, -1))]
def inside(bvh, p):  # ray parity, 6 directions, majority vote (as tools/rig_santa_arms.py)
    odd = 0
    for d in DIRS:
        o = p.copy(); n = 0
        for _ in range(12):
            h = bvh.ray_cast(o, d)
            if h[0] is None: break
            n += 1; o = h[0] + d * 1e-4
        odd += n & 1
    return odd >= 4
sc = bpy.context.scene
arm.animation_data_create()
acts = sorted(bpy.data.actions, key=lambda x: x.name)
def use(act):
    arm.animation_data.action = act
    if hasattr(act, 'slots') and act.slots: arm.animation_data.action_slot = act.slots[0]
def deformed():
    dg = bpy.context.evaluated_depsgraph_get(); ev = mesh.evaluated_get(dg); m = ev.to_mesh()
    P = [ev.matrix_world @ v.co for v in m.vertices]; ev.to_mesh_clear(); return P
def clearance():
    P = deformed(); bvh = BVHTree.FromPolygons(P, polys); out = {}
    for S in 'LR':
        ds = []; inn = 0
        for i in armv[S][::2]:
            h = bvh.find_nearest(P[i]); d = (P[i] - h[0]).length if h[0] is not None else 9
            if d < .12 and inside(bvh, P[i]): d = -d; inn += 1
            ds.append(d)
        ds.sort(); out[S] = (ds[int(len(ds) * .03)], ds[0], inn / max(1, len(ds)))
    return out
lines = ['clip        frames   L p3 cm  L min cm  L in %   R p3 cm  R min cm  R in %   (forearm + hand vs the rest of his body; negative = inside; p3 = the 3rd percentile armAuto reads; in % = worst frame share of arm skin inside)']
worst = {}
for act in acts:
    use(act); f0, f1 = (int(round(v)) for v in act.frame_range)
    lo = {'L': [9, 9, 0], 'R': [9, 9, 0]}
    for f in range(f0, f1 + 1, max(1, (f1 - f0) // 12)):
        sc.frame_set(f); c = clearance()
        for S in 'LR': lo[S] = [min(lo[S][0], c[S][0]), min(lo[S][1], c[S][1]), max(lo[S][2], c[S][2])]
    worst[act.name] = lo
    lines.append('%-11s %4d   %7.1f   %7.1f  %5.1f   %7.1f   %7.1f  %5.1f' % (act.name, f1 - f0 + 1, lo['L'][0] * 100, lo['L'][1] * 100, lo['L'][2] * 100, lo['R'][0] * 100, lo['R'][1] * 100, lo['R'][2] * 100))
open(os.path.join(OUT, 'clearance.txt'), 'w').write('\n'.join(lines) + '\n'); print('\n'.join(lines))
# ---- the Gatling on weapon_root_right
before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=GUNS); new = [o for o in bpy.data.objects if o not in before]
gat = next(o for o in new if o.name == 'gatling')
keep = {gat} | set(gat.children_recursive)
for o in new:
    if o not in keep: bpy.data.objects.remove(o)
grip = next(o for o in gat.children_recursive if o.name.startswith('grip_r'))
gat.parent = None; gat.matrix_world = Matrix()
bpy.context.view_layer.update()
gm = [o for o in [gat] + list(gat.children_recursive) if o.type == 'MESH']
ys = [(o.matrix_world @ Vector(c)).y for o in gm for c in o.bound_box]
glen = max(ys) - min(ys)   # three.js +Z forward = Blender -Y after import: the gun's length runs along Y
H = 1.75; GS = 1.75 * 1.3 * .85 * H / 2.0 / glen
grip_local = grip.matrix_world.translation.copy()
holder = bpy.data.objects.new('gun_holder', None); sc.collection.objects.link(holder)
gat.parent = holder; gat.matrix_parent_inverse = Matrix()
gat.matrix_basis = Matrix.Diagonal((GS, GS, GS, 1)) @ Matrix.Translation(-grip_local)
def seat_gun():
    pb = arm.pose.bones
    fa = arm.matrix_world @ pb['mixamorig_RightForeArm'].head; hd = arm.matrix_world @ pb['mixamorig_RightHand'].head
    wr = arm.matrix_world @ (pb['weapon_root_right'].head if 'weapon_root_right' in pb else pb['mixamorig_RightHand'].tail)
    fwd = (hd - fa).normalized()          # barrel along the forearm
    up = Vector((0, 0, 1)); up = (up - fwd * up.dot(fwd)).normalized()
    # gun's own axes after import: forward = -Y (three.js +Z), up = +Z  -> columns X, Y, Z of the holder
    x = up.cross(fwd).normalized()
    M = Matrix((x, -fwd, up)).transposed().to_4x4(); M.translation = wr
    holder.matrix_world = M
# ---- renders
sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = 420; sc.render.resolution_y = 560
sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'
sc.render.film_transparent = False; sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.82, 0.84, 0.9)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 3.1
POSES = [('calm', .3), ('run_f', .25), ('idle', .5), ('chop', .45), ('sweep', .45)]
for name, t in POSES:
    act = bpy.data.actions.get(name)
    if not act: print('missing', name); continue
    use(act); f0, f1 = act.frame_range; f = int(round(f0 + (f1 - f0) * t)); sc.frame_set(f); bpy.context.view_layer.update()
    seat_gun(); bpy.context.view_layer.update()
    P = deformed(); lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)]); mid = (lo + hi) / 2
    for side, d, rz in (('front', Vector((0, -10, 0)), 0), ('side', Vector((10, 0, 0)), math.pi / 2)):
        cam.location = Vector((mid.x, mid.y, 1.0)) + d; cam.rotation_euler = (math.pi / 2, 0, rz)
        sc.render.filepath = os.path.join(OUT, '%s_%s.png' % (name, side)); bpy.ops.render.render(write_still=True)
        # skeleton overlay data: project the arm / leg joints for the strip script (LEFT blue / RIGHT red)
        from bpy_extras.object_utils import world_to_camera_view
        pb = arm.pose.bones; segs = []
        for S, col in (('Left', 'b'), ('Right', 'r')):
            for ch in (('Shoulder', 'Arm', 'ForeArm', 'Hand'), ('UpLeg', 'Leg', 'Foot', 'ToeBase')):
                pts = [world_to_camera_view(sc, cam, arm.matrix_world @ pb['mixamorig_' + S + c].head) for c in ch]
                segs.append(col + ' ' + ' '.join('%.4f,%.4f' % (p.x, 1 - p.y) for p in pts))
        pts = [world_to_camera_view(sc, cam, arm.matrix_world @ pb['mixamorig_' + c].head) for c in ('Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head')]
        segs.append('w ' + ' '.join('%.4f,%.4f' % (p.x, 1 - p.y) for p in pts))
        open(os.path.join(OUT, '%s_%s.skel' % (name, side)), 'w').write('\n'.join(segs) + '\n')
    print('CHECK rendered', name, 'frame', f)
hb = arm.matrix_world @ arm.data.bones['mixamorig_Head'].head_local
P = None; use(bpy.data.actions['calm']); sc.frame_set(1); P = deformed()
print('CHECK head joint %.3f m, top %.3f m, hips %.3f m' % (hb.z, max(p.z for p in P), (arm.matrix_world @ arm.data.bones['mixamorig_Hips'].head_local).z))
