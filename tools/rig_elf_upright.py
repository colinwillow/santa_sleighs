# THE ELVES' GUN POSES, CHEST UPRIGHT (bpy 5.x):   bl/bin/python rig_elf_upright.py poses_baked.glb out.glb [clip ...]   (default: all three poses)
# Found by lane B (Dec 19): the game's spineStab (09_combat, STAB: w .85, split .3 / .35 / .35) turns Spine / Spine1 / Spine2 while a gun is up so the
# chest line Spine2 -> Neck points to world UP. CYANIDE's pose_rifle is already upright there (+0.1 deg), Santa's leans +7.9 forward; baked on the
# elves' chibi spines the poses lean the chest far BACK (red -25.9, brown -52.5), so the stab threw the chest forward and the rifle tipped ~20 deg down.
# Here, per pose (every key of it): Spine / Spine1 / Spine2 pitched about the model's side axis, split .3 / .35 / .35 as the stab does, until
# Spine2 -> Neck reads 0 deg; both Shoulder bones keep their WORLD rotation (counter-turned by the same total), so the arms and the gun keep their pose
# in the world (the hands move only by the chest's pivot, a few cm; the support pass runs after this). The Neck keeps its world rotation too (no nod).
#   bl/bin/python rig_elf_upright.py in.glb out.glb [--spine2] [clip ...]
import bpy, sys, math
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
SRC, OUT = a[0], a[1]; ONLY2 = '--spine2' in a; CLIPS = [x for x in a[2:] if not x.startswith('--')] or ['pose_rifle', 'pose_pistol', 'pose_rpg']
# --spine2: the whole turn on Spine2 (where the bake's lean sits: brown's lower spine leans forward, her Spine2 back -- spread, it folded her over)
SPLIT = (('Spine2', 1.0),) if ONLY2 else (('Spine', .3), ('Spine1', .35), ('Spine2', .35))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; mw = arm.matrix_world; mwi = mw.inverted(); sc = bpy.context.scene
arm.animation_data_create(); pbs = arm.pose.bones
P = lambda n: pbs['mixamorig_' + n]
FWD = Vector((0, -1, 0)); UP = Vector((0, 0, 1)); SIDE = FWD.cross(UP).normalized()   # world axes: glTF +Z nose = Blender -Y (mw already carries the Y-up turn)
def tilt():
    bpy.context.view_layer.update(); v = (mw @ P('Neck').head) - (mw @ P('Spine2').head)
    return math.degrees(math.atan2(v.dot(FWD), v.dot(UP)))   # + = the chest leans forward
def turn(pb, deg):
    R = (mwi.to_3x3() @ Matrix.Rotation(math.radians(deg), 3, SIDE) @ mw.to_3x3()).to_4x4(); hh = pb.head.copy()
    pb.matrix = Matrix.Translation(hh) @ R @ Matrix.Translation(-hh) @ pb.matrix; bpy.context.view_layer.update()
for name in CLIPS:
    act = bpy.data.actions.get(name)
    if not act: print('[UPRIGHT] no', name); continue
    f0, f1 = (int(round(v)) for v in act.frame_range)
    for f in range(f0, f1 + 1):
        arm.animation_data.action = act
        if act.slots: arm.animation_data.action_slot = act.slots[0]
        sc.frame_set(f); bpy.context.view_layer.update(); snap = {pb.name: pb.matrix.copy() for pb in pbs}
        arm.animation_data.action = None
        for pb in sorted(pbs, key=lambda p: len(p.parent_recursive)): pb.matrix = snap[pb.name]; bpy.context.view_layer.update()
        t0 = tilt(); sh = {s: (mw @ P(s + 'Shoulder').matrix).to_quaternion() for s in ('Left', 'Right')}; nk = (mw @ P('Neck').matrix).to_quaternion()
        # which sign of the side-axis turn leans the chest forward: try a degree
        turn(P('Spine'), 1.0); s = 1 if tilt() > t0 else -1; turn(P('Spine'), -1.0)
        th = -t0 * s
        for _ in range(3):   # the split is applied down the chain, so iterate the residual out
            for n, k in SPLIT: turn(P(n), th * k)
            r = tilt(); th = -r * s
            if abs(r) < .05: break
        for side, q in sh.items():   # shoulders back to their world rotation (arms + gun keep the pose)
            pb = P(side + 'Shoulder'); m = (mwi.to_quaternion() @ q).to_matrix().to_4x4(); m.translation = pb.matrix.translation; pb.matrix = m; bpy.context.view_layer.update()
        pb = P('Neck'); m = (mwi.to_quaternion() @ nk).to_matrix().to_4x4(); m.translation = pb.matrix.translation; pb.matrix = m; bpy.context.view_layer.update()   # the head keeps its world rotation (no nod)
        arm.animation_data.action = act
        if act.slots: arm.animation_data.action_slot = act.slots[0]
        for pb in [P(n) for n, _ in SPLIT] + [P('LeftShoulder'), P('RightShoulder'), P('Neck')]:
            pb.rotation_mode = 'QUATERNION'; pb.keyframe_insert('rotation_quaternion', frame=f)
        arm.animation_data.action = None
        if f == f0: print('[UPRIGHT] %s: chest Spine2 -> Neck %+.1f deg -> %+.1f' % (name, t0, tilt()))
for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
for act in sorted(bpy.data.actions, key=lambda x: x.name):
    tr = arm.animation_data.nla_tracks.new(); tr.name = act.name
    stp = tr.strips.new(act.name, int(act.frame_range[0]), act)
    if hasattr(stp, 'action_slot') and act.slots: stp.action_slot = act.slots[0]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT, use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_image_format='JPEG')
print('[UPRIGHT] wrote', OUT)
