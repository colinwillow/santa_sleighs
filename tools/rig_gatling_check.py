# The Gatling on Santa (bpy 5.x):   bl/bin/python rig_gatling_check.py santa_joints.glb gatling_plain.glb outdir
# Mounted the GUN MOUNT STANDARD way (src/07_player.js fistFrames + src/09_combat.js gunMountM): its grip -> grip_tip handle line on the right
# weapon joint's -Y, its barrel (-X in the gun file) square to that line down the joint's -X, grip on the joint. Posed in calm (the action
# idle), run_f and idle (the rifle aim), front + side. Prints where his LEFT hand is against the gun's support grip (grip_l): the distance
# and the direction, i.e. how far an IK would have to reach. Writes outdir/strip.jpg.
import bpy, sys, math, os
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
SRC, GUN, OUT = a[0], a[1], a[2]; os.makedirs(OUT, exist_ok=True)
GM = dict(along=.5, out=.5, heel=.3)
FIST_DIAG = 27.9  # (lane B) = src/07_player.js santa row fistDiag: the fist's diagonal set, not read off his knuckles (None = the plain GUNMOUNT.heel rule)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; mw = arm.matrix_world; B = arm.data.bones; arm.animation_data_create()
def fist(side):
    P = lambda n: mw @ B['mixamorig_%s%s' % (side, n)].head_local
    h, i1, m1, k1 = P('Hand'), P('HandIndex1'), P('HandMiddle1'), P('HandPinky1')
    L = (m1 - h).length; x = (m1 - h).normalized(); n = x.cross(k1 - i1)
    if side == 'Left': n = -n
    n = (n - x * n.dot(x)).normalized(); A = (k1 - x * (GM['heel'] * L)) - i1; A = (A - n * A.dot(n)).normalized()
    if FIST_DIAG is not None:  # his fist's diagonal SET (07 def.fistDiag = CYANIDE's 27.9 deg): his bind knuckles read 1.9
        _c = k1 - i1; _c = _c - n * _c.dot(n); _c = _c - x * _c.dot(x); _c.normalize(); _d = math.radians(FIST_DIAG); A = (_c * math.cos(_d) - x * math.sin(_d)).normalized()
    F = (x - A * x.dot(A)).normalized(); root = h + x * (GM['along'] * L) + n * (GM['out'] * L)
    X, Y = -F, -A; M = Matrix((X, Y, X.cross(Y))).transposed().to_4x4(); M.translation = root; return M
JR, JL = fist('Right'), fist('Left'); HR0 = mw @ B['mixamorig_RightHand'].matrix_local; HL0 = mw @ B['mixamorig_LeftHand'].matrix_local
before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=GUN); gun = [o for o in bpy.data.objects if o not in before]
E = {o.name: o.matrix_world.translation.copy() for o in gun if o.type == 'EMPTY'}
h0, h1 = E['grip'], E['grip_tip']; ax = (h1 - h0).normalized(); b = Vector((-1, 0, 0)); b = (b - ax * b.dot(ax)).normalized()
X, Y = -b, -ax; M = Matrix((X, Y, X.cross(Y))).to_4x4() @ Matrix.Translation(-h0)     # gunMountM
base = {o: o.matrix_world.copy() for o in gun if o.parent not in gun}
sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = 420; sc.render.resolution_y = 480
sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'; sc.world = bpy.data.worlds.new('w'); sc.world.color = (.84, .86, .9)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.4
rows = []
for clip, t, lab in (('calm', .3, 'CALM (action idle)'), ('run_f', .25, 'RUN'), ('idle', .5, 'RIFLE AIM')):
    act = bpy.data.actions[clip]; arm.animation_data.action = act
    if act.slots: arm.animation_data.action_slot = act.slots[0]
    f0, f1 = act.frame_range; sc.frame_set(int(f0 + (f1 - f0) * t)); bpy.context.view_layer.update()
    J = (mw @ arm.pose.bones['mixamorig_RightHand'].matrix) @ HR0.inverted() @ JR
    for o, m0 in base.items(): o.matrix_world = J @ M @ m0
    bpy.context.view_layer.update()
    gl = next(o for o in gun if o.name == 'grip_l').matrix_world.translation
    jl = ((mw @ arm.pose.bones['mixamorig_LeftHand'].matrix) @ HL0.inverted() @ JL).translation
    d = gl - jl
    mz = next(o for o in gun if o.name == 'muzzle').matrix_world.translation; gr = J.translation
    print('[GATCHK] %-6s left fist -> support grip %.0f cm (x %+.0f, fwd %+.0f, up %+.0f); muzzle %.2f m off the floor, barrel %+.0f deg from level'
          % (clip, d.length * 100, d.x * 100, -d.y * 100, d.z * 100, mz.z, math.degrees(math.asin(max(-1, min(1, (mz - gr).normalized().z))))))
    row = []
    for v, loc, rot in (('front', (0, -10, .9), (math.pi / 2, 0, 0)), ('side', (10, 0, .9), (math.pi / 2, 0, math.pi / 2))):
        cam.location = loc; cam.rotation_euler = rot; f = os.path.join(OUT, '%s_%s.png' % (clip, v)); sc.render.filepath = f; bpy.ops.render.render(write_still=True); row.append(f)
    rows.append((lab, row, d.length))
from PIL import Image, ImageDraw
W, H = 420, 480; img = Image.new('RGB', (W * 6, H + 30), (30, 30, 40)); dr = ImageDraw.Draw(img)
for i, (lab, row, dl) in enumerate(rows):
    for j, f in enumerate(row):
        img.paste(Image.open(f).convert('RGB'), (W * (2 * i + j), 30)); dr.text((W * (2 * i + j) + 6, 9), '%s %s  (left fist %.0f cm from the support grip)' % (lab, ('FRONT', 'SIDE')[j], dl * 100), fill=(255, 255, 255))
img.save(os.path.join(OUT, 'strip.jpg'), quality=86); print('[GATCHK] strip', os.path.join(OUT, 'strip.jpg'))
# ---- the SUGGESTED HOLD: hip fire. The gun level at his belly, a little to his right, muzzle forward; BOTH hands IK'd (two-bone, Blender IK)
# onto their grips (right: grip -> grip_tip, left: grip_l -> grip_l_tip, each laid on that hand's weapon joint by the same rule), the hands
# turned so the joint frames match. Prints how close each hand gets.
HIP = dict(zip(('right', 'fwd', 'up'), map(float, os.environ.get('HIP', '.20,.34,0').split(','))))   # gun grip from the Spine1 joint: his right, forward, up (m)
act = bpy.data.actions['calm']; arm.animation_data.action = act
if act.slots: arm.animation_data.action_slot = act.slots[0]
sc.frame_set(int(act.frame_range[0])); bpy.context.view_layer.update()
sp = mw @ arm.pose.bones['mixamorig_Spine1'].head
G = Matrix(((0, -1, 0), (1, 0, 0), (0, 0, 1))).to_4x4()   # gun -X -> world -Y (his forward), gun +Z (up) stays up
G.translation = sp + Vector((-HIP['right'], -HIP['fwd'], HIP['up'])) - G.to_3x3() @ h0
for o, m0 in base.items(): o.matrix_world = G @ m0
bpy.context.view_layer.update()
gp = lambda n: next(o for o in gun if o.name == n).matrix_world.translation.copy()
def mount(a0, a1):   # the joint frame that holds this handle line (gunMountM, inverted into world)
    axw = (a1 - a0).normalized(); bw = (G.to_3x3() @ Vector((-1, 0, 0))).normalized(); bw = (bw - axw * bw.dot(axw)).normalized()
    Xw, Yw = -bw, -axw; Jw = Matrix((Xw, Yw, Xw.cross(Yw))).transposed().to_4x4(); Jw.translation = a0; return Jw
want = {'Right': mount(gp('grip'), gp('grip_tip')) @ JR.inverted() @ HR0, 'Left': mount(gp('grip_l'), gp('grip_l_tip')) @ JL.inverted() @ HL0}
arm.animation_data.action = None
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='POSE')
for S, Hd in want.items():
    t = bpy.data.objects.new('ik_' + S, None); sc.collection.objects.link(t); t.location = Hd.translation
    pl = bpy.data.objects.new('pole_' + S, None); sc.collection.objects.link(pl)
    pl.location = (mw @ arm.pose.bones['mixamorig_%sForeArm' % S].head) + Vector((-.35 if S == 'Right' else .35, .25, -.1))   # elbows out + back
    c = arm.pose.bones['mixamorig_%sForeArm' % S].constraints.new('IK'); c.target = t; c.pole_target = pl; c.chain_count = 2; c.pole_angle = 0
bpy.context.view_layer.update(); bpy.ops.object.mode_set(mode='OBJECT')
snap = {pb.name: pb.matrix.copy() for pb in arm.pose.bones}
for pb in arm.pose.bones:
    for c in list(pb.constraints): pb.constraints.remove(c)
for pb in sorted(arm.pose.bones, key=lambda p: len(p.parent_recursive)): pb.matrix = snap[pb.name]; bpy.context.view_layer.update()
for S, Hd in want.items():
    hb = arm.pose.bones['mixamorig_%sHand' % S]; m = mw.inverted() @ Hd; m.translation = hb.matrix.translation; hb.matrix = m; bpy.context.view_layer.update()
    print('[GATCHK] hip-fire %-5s hand misses its grip by %.1f cm' % (S, ((mw @ hb.matrix).translation - Hd.translation).length * 100))
hrow = []
for v, loc, rot in (('front', (0, -10, .9), (math.pi / 2, 0, 0)), ('q34', (7, -7, .95), (math.pi / 2, 0, math.radians(45))), ('side', (10, 0, .9), (math.pi / 2, 0, math.pi / 2))):
    cam.location = loc; cam.rotation_euler = rot; f = os.path.join(OUT, 'hip_%s.png' % v); sc.render.filepath = f; bpy.ops.render.render(write_still=True); hrow.append(f)
img2 = Image.new('RGB', (W * 3, H + 30), (30, 30, 40)); dr = ImageDraw.Draw(img2)
for j, f in enumerate(hrow): img2.paste(Image.open(f).convert('RGB'), (W * j, 30))
dr.text((6, 9), 'SUGGESTED HOLD: hip fire -- the Gatling level at his belly, right hand on the rear post, left hand IK\'d onto the top bar (front / 3-4 / side)', fill=(255, 230, 120))
img2.save(os.path.join(OUT, 'hip.jpg'), quality=86); print('[GATCHK] hip', os.path.join(OUT, 'hip.jpg'))
