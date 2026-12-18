# RESCUE TOSS (the balloon rescue: he clips a carabiner onto a kid at waist height, then tosses the kid up overhead). bpy 5.x:
#   bl/bin/python rig_santa_toss.py in.glb out.glb
# in.glb carries `toss_src` = Mixamo THROW IN (retarget-anims, Y Bot), baked onto the character by blender-addons pipeline/bake.py: both hands
# start at the belt together, scoop down, then rise together overhead (on Santa 0.84 m -> 1.6 m, head joint 1.32 m) before the throw goes
# forward / behind the head -- that last part is cut. Built here, at 24 fps (the bake's rate):
#   0.00-0.30 s   hands at the belt (source frames 1-3): the clip-on
#   0.30-1.00 s   the scoop and the lift (source 3-27): the TOSS LEAVES HIS HANDS at 1.00 s = frame 24, the hands at their peak in front of him
#   1.00-1.20 s   follow-through upward (source 27-30)
# UPPER BODY ONLY: keys on Spine and up (arms, hands, fingers, neck, head); no Hips / leg tracks, so the legs keep their own clip. toss_src goes.
import bpy, sys
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
FPS, OUT_N, RELEASE = 24, 29, 24
SEG = [(0, 7, 1, 3), (7, 24, 3, 27), (24, 29, 27, 30)]   # (out from, out to, source from, source to), frames
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; sc = bpy.context.scene
arm.animation_data_create()
for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
src = bpy.data.actions['toss_src']
def use(act):
    arm.animation_data.action = act
    if hasattr(act, 'slots') and act.slots: arm.animation_data.action_slot = act.slots[0]
hip = next(pb for pb in arm.pose.bones if pb.name.endswith('Hips'))
UP = [pb for pb in arm.pose.bones if pb is not hip and not pb.name.startswith(('weapon', 'gun_tip')) and
      any(pb.name.endswith(k) or k in pb.name for k in ('Spine', 'Neck', 'Head', 'Shoulder', 'Arm', 'Hand'))]
def sample(fs):   # local rotations of the upper bones at a (fractional) source frame
    sc.frame_set(int(fs), subframe=fs - int(fs)); return {pb.name: pb.rotation_quaternion.copy() for pb in UP}
use(src); keys = {}
for o0, o1, s0, s1 in SEG:
    for o in range(o0, o1 + (1 if o1 == OUT_N else 0)):
        u = (o - o0) / max(1, o1 - o0); u = u * u * (3 - 2 * u) if o0 == 7 else u   # ease the lift in and out
        keys[o] = sample(s0 + (s1 - s0) * u)
old = bpy.data.actions.get('rescue_toss')
if old: bpy.data.actions.remove(old)
act = bpy.data.actions.new('rescue_toss'); use(act)
for o, Q in sorted(keys.items()):
    for pb in UP:
        pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = Q[pb.name]; pb.keyframe_insert('rotation_quaternion', frame=o)
bpy.data.actions.remove(src)
mw = arm.matrix_world; use(act)
hz = []
for o in range(OUT_N + 1):
    sc.frame_set(o); L = next(p for p in arm.pose.bones if p.name.endswith('LeftHand')); R = next(p for p in arm.pose.bones if p.name.endswith('RightHand'))
    hz.append(((mw @ L.head).z + (mw @ R.head).z) / 2)
print('[TOSS] rescue_toss %d frames (%.2f s at %d fps), upper body only (%d bones); release at frame %d = %.2f s, hands %.2f m (start %.2f, peak %.2f at frame %d)'
      % (OUT_N + 1, OUT_N / FPS, FPS, len(UP), RELEASE, RELEASE / FPS, hz[RELEASE], hz[0], max(hz), hz.index(max(hz))))
arm.animation_data.action = None
for x in sorted(bpy.data.actions, key=lambda x: x.name):
    tr = arm.animation_data.nla_tracks.new(); tr.name = x.name
    st = tr.strips.new(x.name, int(x.frame_range[0]), x)
    if hasattr(st, 'action_slot') and x.slots: st.action_slot = x.slots[0]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=a[1], use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_image_format='JPEG')
