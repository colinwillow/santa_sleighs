# A baked hero GLB used as a bake.py DONOR (Cyanide's cybergirl.glb: the katana / melee / kick / pistol / hit clips), re-rested so every bone's
# TAIL lies on its main child joint (bpy 5.x):   bl/bin/python rig_santa_donor.py in_plain.glb out.glb
# bake.py lines the target's rest up with the donor's by tail directions. Her file's bone axes run 5-10 deg off her limbs and a default import
# puts the multi-child tails anywhere (hips 23 deg off the spine, chest 20 off the neck): through the alignment that is a 20 deg lean in every
# clip. So: record every bone's armature-space pose on every frame of every action, move each tail onto its main child (Hips -> Spine,
# Spine2 -> Neck, Hand -> Middle1, a lone child otherwise; leaves keep their direction), then re-key every frame so each bone deforms the mesh
# exactly as before (pose x rest^-1 kept). The motion is unchanged (checked: worst joint drift printed), only the rest frames move.
import bpy, sys
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=A[0])
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
sc = bpy.context.scene
acts = list(bpy.data.actions)
print('DONOR', len(arm.data.bones), 'bones,', len(acts), 'actions')
arm.animation_data_create()
def use(act):
    arm.animation_data.action = act
    if hasattr(act, 'slots') and act.slots: arm.animation_data.action_slot = act.slots[0]
for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
# 1. every frame's armature-space pose
rec = {}
for act in acts:
    use(act); f0, f1 = (int(round(v)) for v in act.frame_range); frames = {}
    for f in range(f0, f1 + 1):
        sc.frame_set(f); frames[f] = {pb.name: pb.matrix.copy() for pb in arm.pose.bones}
    rec[act.name] = frames
old_rest = {b.name: b.matrix_local.copy() for b in arm.data.bones}
# 2. tails onto the main child
MAIN = {'Hips': 'Spine', 'Spine2': 'Neck', 'LeftHand': 'LeftHandMiddle1', 'RightHand': 'RightHandMiddle1', 'Head': 'HeadTop_End'}
arm.animation_data.action = None
for pb in arm.pose.bones: pb.matrix_basis.identity()
bpy.context.view_layer.objects.active = arm; arm.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); eb = arm.data.edit_bones
for b in eb:
    key = b.name.replace('mixamorig_', '').replace('mixamorig:', '')
    want = MAIN.get(key); kids = list(b.children)
    c = next((k for k in kids if want and k.name.endswith(want)), None) or (kids[0] if len(kids) == 1 else None)
    if c and (c.head - b.head).length > 1e-4:
        b.tail = c.head.copy()
    elif not kids and b.parent:
        d = (b.parent.tail - b.parent.head).normalized(); b.tail = b.head + d * max(b.length, .01)
bpy.ops.object.mode_set(mode='OBJECT')
# 3. re-key: the same armature-space pose per bone, parent first
order = sorted(arm.pose.bones, key=lambda p: len(p.parent_recursive))
# same DEFORMATION per bone: pose * rest^-1 kept, so the new pose = old pose * old_rest^-1 * new_rest
fix = {b.name: old_rest[b.name].inverted() @ b.matrix_local for b in arm.data.bones}
drift = 0
for act in acts:
    new = bpy.data.actions.new(act.name + '__r'); use(new)
    for f, M in rec[act.name].items():
        sc.frame_set(f)
        for pb in order:
            pb.rotation_mode = 'QUATERNION'
            pb.matrix = M[pb.name] @ fix[pb.name]; bpy.context.view_layer.update()
            pb.keyframe_insert('rotation_quaternion', frame=f); pb.keyframe_insert('location', frame=f)
        for pb in order: drift = max(drift, (pb.head - M[pb.name].translation).length)
    name = act.name; bpy.data.actions.remove(act); new.name = name
print('DONOR re-keyed, worst joint drift %.2f mm' % (drift * 1000))
arm.animation_data.action = None
for act in bpy.data.actions:
    tr = arm.animation_data.nla_tracks.new(); tr.name = act.name
    st = tr.strips.new(act.name, int(act.frame_range[0]), act)
    if hasattr(st, 'action_slot') and act.slots: st.action_slot = act.slots[0]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=A[1], use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_image_format='JPEG')
