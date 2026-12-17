# Santa's STAND-STILL clips, never Mixamo's Neutral_Idle (his: weight on one leg, hip shoved out, slouched -- CLAUDE.md). bpy 5.x:
#   bl/bin/python rig_santa_idle.py baked.glb out.glb
# Needs two helper clips baked in by tools/rig_santa.sh: calm_pose (Action_Idle_To_Standing_Idle: its FIRST frame is Mixamo's action idle
# stance -- left foot a little forward, right foot back, facing forward, arms asymmetric and ready) and calm_breath (Warrior_Idle: a square,
# symmetric idle, hip .04 in retarget-anims ratings/idles.json against Neutral_Idle's .62).
#   calm  = the action stance HELD (hips + legs frozen on that frame, so the feet stay planted) + a made 3 s breath on the chest, neck and arms
#           (Warrior_Idle's own upper body flings the arms out mid-loop, so it is not borrowed for this).
#   idle2 = Warrior_Idle as it is (the game's second idle, after standing still with a grenade: a fidget is fine there).
# The helper clips are removed. Every other clip is untouched.
import bpy, sys, math
from mathutils import Matrix, Vector
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; sc = bpy.context.scene
arm.animation_data_create()
for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
def use(act):
    arm.animation_data.action = act
    if hasattr(act, 'slots') and act.slots: arm.animation_data.action_slot = act.slots[0]
pose, breath = bpy.data.actions['calm_pose'], bpy.data.actions['calm_breath']
use(pose); sc.frame_set(int(pose.frame_range[0]))
P = {pb.name: (pb.rotation_quaternion.copy(), pb.location.copy()) for pb in arm.pose.bones}
for n in ('calm', 'idle2'):
    old = bpy.data.actions.get(n)
    if old: bpy.data.actions.remove(old)
# the breath: 0 -> 1 -> 0 over N frames (frame N == frame 0); world-axis turns through each joint, parent first.
# 'side' = his left (the chest rises and goes back), 'fwd' = his forward (the arms ease out); degrees at the peak
N = 90
BREATH = [('mixamorig_Spine1', 'side', 1.0), ('mixamorig_Spine2', 'side', 1.2), ('mixamorig_Neck', 'side', -1.9),
          ('mixamorig_LeftArm', 'fwd', 1.5), ('mixamorig_RightArm', 'fwd', -1.5)]
mw = arm.matrix_world; mwi = mw.inverted()
calm = bpy.data.actions.new('calm'); use(calm)
order = sorted(arm.pose.bones, key=lambda p: len(p.parent_recursive))
hip_rest = (mw @ arm.data.bones['mixamorig_Hips'].matrix_local).to_quaternion()
for f in range(N + 1):
    w = .5 - .5 * math.cos(2 * math.pi * f / N)
    for pb in order:
        q, loc = P[pb.name]; pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = q; pb.location = loc
    bpy.context.view_layer.update()
    hq = (mw @ arm.pose.bones['mixamorig_Hips'].matrix).to_quaternion() @ hip_rest.inverted()
    side, fwd = hq @ Vector((1, 0, 0)), hq @ Vector((0, -1, 0))
    for name, ax, deg in BREATH:
        pb = arm.pose.bones.get(name)
        if not pb: continue
        axis = (mwi.to_3x3() @ (side if ax == 'side' else fwd)).normalized(); h = pb.head.copy()
        pb.matrix = Matrix.Translation(h) @ Matrix.Rotation(math.radians(deg * w), 4, axis) @ Matrix.Translation(-h) @ pb.matrix
        bpy.context.view_layer.update()
    for pb in arm.pose.bones:
        pb.keyframe_insert('rotation_quaternion', frame=f)
        if pb.name.endswith('Hips'): pb.keyframe_insert('location', frame=f)
breath.name = 'idle2'; bpy.data.actions.remove(pose)
print('[IDLE] calm = the action stance held + a 3 s breath (%d frames); idle2 = Warrior_Idle' % (N + 1))
arm.animation_data.action = None
for act in sorted(bpy.data.actions, key=lambda x: x.name):
    tr = arm.animation_data.nla_tracks.new(); tr.name = act.name
    st = tr.strips.new(act.name, int(act.frame_range[0]), act)
    if hasattr(st, 'action_slot') and act.slots: st.action_slot = act.slots[0]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=a[1], use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_image_format='JPEG')
