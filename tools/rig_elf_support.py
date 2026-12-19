# THE ELVES' copy of lane B's tools/rig_santa_support.py (b218): the same re-solve of pose_rifle's left arm, so the left weapon joint sits where
# CYANIDE's does on the gun. Two things differ, both flags (Santa's values are his): the elves' rows carry no fistDiag (--diag none, the game's
# standard fist frame), and D (the game's own layers on the right hand, measured in game per hero) can be given: --dfix px,py,pz,w,x,y,z, or
# measured: --rgame px,py,pz,w,x,y,z (the elf's left joint in her right joint's frame, in game, on the INPUT pose) -- tools/rig_elf_supmeasure.mjs.
#   bl/bin/python rig_elf_support.py poses_baked.glb out.glb [--diag none|DEG] [--dfix ...] [--rgame ...] [clip ...]
# Santa's RIFLE SUPPORT HAND, authored INTO his pose_rifle (bpy 5.x; no runtime IK). CYANIDE's left hand sits on the fore-stock because her pose_rifle was
# posed on her own body with her gun; baked onto Santa's short arms + big body it hung ~31 cm off the gun (measured in game, b207). The game holds a long gun
# on the RIGHT weapon joint, so "on the fore-stock" = his LEFT weapon joint (07 fistFrames, the same rule both hands) at CYANIDE's place relative to the
# right joint. Measured in game (pose_rifle held, standing; both joint frames world scale 1, metres): CYANIDE's left joint in her right joint's frame:
REL_POS = (-0.1881, 0.1012, 0.0117); REL_Q = (0.5689, 0.554, -0.5497, 0.2523)   # (w, x, y, z); the settled stand (tools: 30+ samples, posed, pose weight 1)
# Here: the pose's left arm re-solved (two-bone, the elbow kept in its own plane) so his left joint lands on that frame, the hand turned to its rotation.
#   bl/bin/python rig_santa_support.py poses_baked.glb out.glb [clip ...] [--measure]     (default clip: pose_rifle)
# Check in game after: tools/rig_santa_audit.mjs (the rifle close-ups idleL / fireL); b218 measured 0.2 cm / 0.1 deg off CYANIDE's place.
import bpy, sys, math
from mathutils import Vector, Matrix, Quaternion
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
SRC, OUT = a[0], a[1]
def flag(k, d=None):
    return a[a.index(k) + 1] if k in a else d
_skip = {i for k in ('--diag', '--dfix', '--rgame') if k in a for i in (a.index(k), a.index(k) + 1)}
CLIPS = [x for i, x in enumerate(a[2:], 2) if i not in _skip and x != '--measure'] or ['pose_rifle']
GM = dict(along=.5, out=.5, heel=.3); _dg = flag('--diag', 'none'); FIST_DIAG = None if _dg == 'none' else float(_dg)   # = the row's fistDiag (07 fistFrames); the elves have none
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; mw = arm.matrix_world; mwi = mw.inverted(); B = arm.data.bones
arm.animation_data_create(); sc = bpy.context.scene
def fist(side):
    P = lambda n: mw @ B['mixamorig_%s%s' % (side, n)].head_local
    h, i1, m1, k1 = P('Hand'), P('HandIndex1'), P('HandMiddle1'), P('HandPinky1')
    L = (m1 - h).length; x = (m1 - h).normalized(); n = x.cross(k1 - i1)
    if side == 'Left': n = -n
    n = (n - x * n.dot(x)).normalized(); A = (k1 - x * (GM['heel'] * L)) - i1; A = (A - n * A.dot(n)).normalized()
    if FIST_DIAG is not None:
        c = k1 - i1; c = c - n * c.dot(n); c = c - x * c.dot(x); c.normalize(); d = math.radians(FIST_DIAG); A = (c * math.cos(d) - x * math.sin(d)).normalized()
    F = (x - A * x.dot(A)).normalized(); root = h + x * (GM['along'] * L) + n * (GM['out'] * L)
    X, Y = -F, -A; M = Matrix((X, Y, X.cross(Y))).transposed().to_4x4(); M.translation = root; return M
JR, JL = fist('Right'), fist('Left'); HR0 = mw @ B['mixamorig_RightHand'].matrix_local; HL0 = mw @ B['mixamorig_LeftHand'].matrix_local
REL = Quaternion(REL_Q).to_matrix().to_4x4(); REL.translation = Vector(REL_POS)
# THE GAME'S LAYERS on the right hand (LONG GUN LEVEL rolls the hand about the barrel, the aim turn, the additive idle) move the gun after the pose: D = that
# change in the right joint's own frame, from Santa's left joint measured both ways -- here in the baked pose (r_off) and in game (r_game, b207, the same pose):
# the left arm is not touched by them, so r_game = D^-1 r_off. The pose's left joint must then sit at D REL.
def M_(p, q): m = Quaternion(q).to_matrix().to_4x4(); m.translation = Vector(p); return m
MEASURE = '--rgame' in a or '--measure' in a   # --measure: D from R_GAME (Santa's left joint measured in game on the input pose); default: the stored D_FIX
D_FIX = M_((0.00397, 0.01154, -0.00506), (0.99402, -0.10424, 0.03248, -5e-05))   # measured (b218): 12.5 deg, 1.3 cm -- the right arm's own layers, unchanged by this pass
R_GAME = M_((-0.113, 0.3556, 0.2286), (0.4172, 0.7758, -0.3941, 0.2574))
_v = lambda t: [float(x) for x in t.split(',')]
if flag('--dfix'): _d = _v(flag('--dfix')); D_FIX = M_(_d[:3], _d[3:])
if flag('--rgame'): _r = _v(flag('--rgame')); R_GAME = M_(_r[:3], _r[3:])   # measured on the pose this pass starts from (the first support pass)
pbs = arm.pose.bones
def swing(pb, cur, want):
    R = (mwi.to_quaternion() @ cur.rotation_difference(want) @ mw.to_quaternion()).to_matrix().to_4x4(); hh = pb.head.copy()
    pb.matrix = Matrix.Translation(hh) @ R @ Matrix.Translation(-hh) @ pb.matrix; bpy.context.view_layer.update()
for name in CLIPS:
    act = bpy.data.actions[name]; arm.animation_data.action = act
    if act.slots: arm.animation_data.action_slot = act.slots[0]
    f0 = int(round(act.frame_range[0])); sc.frame_set(f0); bpy.context.view_layer.update()
    snap = {pb.name: pb.matrix.copy() for pb in pbs}
    arm.animation_data.action = None
    for pb in sorted(pbs, key=lambda p: len(p.parent_recursive)): pb.matrix = snap[pb.name]; bpy.context.view_layer.update()
    JRw = (mw @ pbs['mixamorig_RightHand'].matrix) @ HR0.inverted() @ JR
    JLw0 = (mw @ pbs['mixamorig_LeftHand'].matrix) @ HL0.inverted() @ JL
    r_off = JRw.inverted() @ JLw0; D = (r_off @ R_GAME.inverted()) if MEASURE else D_FIX; Dq = D.to_quaternion(); print('[SUPPORT] D_FIX = M_(%s, %s)' % (tuple(round(v, 5) for v in D.translation), tuple(round(v, 5) for v in (Dq.w, Dq.x, Dq.y, Dq.z)))); print('[SUPPORT] game right-hand change D: %.1f deg, %.1f cm' % (math.degrees(D.to_quaternion().angle), D.translation.length * 100))
    want = JRw @ D @ REL; HLw = want @ JL.inverted() @ HL0
    print('[SUPPORT] %s before: left joint %.1f cm off the support grip' % (name, (JLw0.translation - want.translation).length * 100))
    r0 = JRw.inverted() @ JLw0; print('[SUPPORT] %s before: left joint in the right joint frame %s' % (name, tuple(round(v, 4) for v in r0.translation)))
    U, Fo, H = pbs['mixamorig_LeftArm'], pbs['mixamorig_LeftForeArm'], pbs['mixamorig_LeftHand']
    s = mw @ U.head; e = mw @ Fo.head; w = mw @ H.head; la = (e - s).length; lb = (w - e).length
    tgt = HLw.translation; d = tgt - s; dl = max(1e-4, min(d.length, (la + lb) * .999)); n = d.normalized()
    pole = e - s; pd = pole - n * pole.dot(n); pd = pd.normalized() if pd.length > 1e-6 else Vector((0, 0, -1))
    xx = (la * la - lb * lb + dl * dl) / (2 * dl); hgt = math.sqrt(max(0, la * la - xx * xx)); K = s + n * xx + pd * hgt; T = s + n * dl
    swing(U, (mw @ Fo.head) - s, K - s); swing(Fo, (mw @ H.head) - (mw @ Fo.head), T - (mw @ Fo.head))
    m = mwi @ HLw; m.translation = H.matrix.translation; H.matrix = m; bpy.context.view_layer.update()
    JLw = (mw @ H.matrix) @ HL0.inverted() @ JL; ang = math.degrees(JLw.to_quaternion().rotation_difference(want.to_quaternion()).angle)
    print('[SUPPORT] %s after: %.1f cm off, %.1f deg (reach %.1f of %.1f cm)' % (name, (JLw.translation - want.translation).length * 100, ang, d.length * 100, (la + lb) * 100))
    arm.animation_data.action = act
    if act.slots: arm.animation_data.action_slot = act.slots[0]
    for pb in (U, Fo, H):
        pb.rotation_mode = 'QUATERNION'; pb.keyframe_insert('rotation_quaternion', frame=f0)
    arm.animation_data.action = None
for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
for act in sorted(bpy.data.actions, key=lambda x: x.name):
    tr = arm.animation_data.nla_tracks.new(); tr.name = act.name
    stp = tr.strips.new(act.name, int(act.frame_range[0]), act)
    if hasattr(stp, 'action_slot') and act.slots: stp.action_slot = act.slots[0]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT, use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_image_format='JPEG')
print('[SUPPORT] wrote', OUT)
