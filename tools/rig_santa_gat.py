# Santa's GATLING HOLD, authored as CLIPS (bpy 5.x). Colin on b136's code-forced two-hand IK: "his arms cut through his body ... it feels like
# the old game". So the hold is found here, offline, where every candidate can be checked, and baked as keys; the game plays it, no forced IK.
#   bl/bin/python rig_santa_gat.py search santa.glb gatling_plain.glb            -> a table of candidates (gun place / size / elbows)
#   bl/bin/python rig_santa_gat.py bake   santa.glb gatling_plain.glb out.glb   -> + gat_idle, gat_fire baked in (the chosen HOLD below)
# The gun hangs on his RIGHT weapon joint exactly as the game mounts it (fistFrames + gunMountM: grip -> grip_tip on the joint's -Y, barrel
# down -X): so the right hand is SOLVED from the gun (hand = gun place x mount^-1), and the LEFT hand reaches the support grip (grip_l) by a
# two-bone IK with the elbow pushed out. The gun is placed level, centred in front of his hips, in the hips' frame.
# CLEARANCE (both arms): every forearm + hand vertex against his body outline at its own height (a 5 cm slice of every non-arm vertex,
# 24 bearings round the slice centre): negative = inside his belly / belt / pouches. Scored: left-hand miss, worst clearance, both 3rd pct.
import bpy, sys, math, os, json
import numpy as np
from mathutils import Vector, Matrix, Quaternion
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
MODE, SRC, GUN = a[0], a[1], a[2]; OUT = a[3] if len(a) > 3 else None
# the chosen hold (from the search): gun grip from the HIPS joint (his right +, forward +, up +, metres), gun scale, left elbow pole
# THE HOLD (searched, then picked by the pictures): a one-hand HIP CARRY -- the gun level at his right hip, outside his belly, his right forearm
# along it (the natural bend of a short arm), his LEFT arm as his calm idle has it (hanging free, already spread clear of the belt), fist closed.
# (A fist on his chest strap was tried: its forearm presses 8-18 cm into his round chest wherever it rests.) The two-hand holds were
# searched first (with the gun at 0.8 x 1.35 m = the 1.08 m it now ships at): with the gun in front of the belly his left hand fell 13-31 cm short of any support grip, or the arms / the gun went 15-20 cm
# into his belly; a chest twist (v1's gunner stance) let the left reach but then the right could not (25 cm short).
HOLD = json.loads(os.environ.get("GATHOLD", "{\"right\": 0.48, \"fwd\": 0.25, \"up\": 0.2, \"scale\": 1.0, \"pitch\": 0, \"pole\": [0.3, 0.6, -0.6], \"left\": \"free\", \"twist\": 0}"))
GM = dict(along=.5, out=.5, heel=.3)
FIST_DIAG = 27.9  # (lane B) = src/07_player.js santa row fistDiag: the fist's diagonal set, not read off his knuckles (None = the plain GUNMOUNT.heel rule)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; mw = arm.matrix_world; mwi = mw.inverted(); B = arm.data.bones
mesh = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
arm.animation_data_create(); sc = bpy.context.scene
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
base = {o: o.matrix_world.copy() for o in gun if o.parent not in gun}
gbody = next(o for o in gun if o.type == 'MESH' and o.name == 'gatling'); GV = [o.matrix_world @ v.co for o in [gbody] for v in o.data.vertices]
# the TOP CARRY BAR (the highest run of the handle, over the body): its line from the rear post forward -- the support hand's overhand grip
zt = max(p.z for p in GV); TB = [p for p in GV if p.z > zt - .035 and -.45 < p.x < .05]
tb0 = Vector((max(p.x for p in TB), sum(p.y for p in TB) / len(TB), sum(p.z for p in TB) / len(TB)))   # rear end of the bar
tb1 = Vector((min(p.x for p in TB), tb0.y, tb0.z))                                                     # front end
GSAMP = GV[::12]   # gun points for the gun-in-body test
E0 = dict(E)
def support(t):   # the support grip at fraction t along the top bar (0 = its rear end), the fist axis along the bar
    p = tb0.lerp(tb1, t) - Vector((0, 0, .012)); E['grip_l'] = p; E['grip_l_tip'] = p + (tb0 - tb1).normalized() * .06
def mount_for(a0, a1, G):   # the weapon-joint frame (world) that holds this handle line of the gun placed at G (gunMountM inverted)
    axw = (G.to_3x3() @ (a1 - a0)).normalized(); bw = (G.to_3x3() @ Vector((-1, 0, 0))).normalized(); bw = (bw - axw * bw.dot(axw)).normalized()
    Xw, Yw = -bw, -axw; J = Matrix((Xw, Yw, Xw.cross(Yw))).transposed().to_4x4(); J.translation = G @ a0; return J
gi = {g.index: g.name for g in mesh.vertex_groups}
def dom(v):
    b = max(v.groups, key=lambda g: g.weight, default=None); return gi.get(b.group, '') if b else ''
import re
armv = {'Left': [], 'Right': []}; forev = {'Left': [], 'Right': []}; bodyv = []
for v in mesh.data.vertices:
    n = dom(v)
    m = re.search(r'(Left|Right)(ForeArm|Hand)', n)
    if m:
        armv[m.group(1)].append(v.index)
        if m.group(2) == 'ForeArm': forev[m.group(1)].append(v.index)
    elif not re.search(r'(Shoulder|Arm|Hand|weapon|hat)', n): bodyv.append(v.index)
order = sorted(arm.pose.bones, key=lambda p: len(p.parent_recursive))
def deformed():
    dg = bpy.context.evaluated_depsgraph_get(); ev = mesh.evaluated_get(dg); m = ev.to_mesh()
    P = np.array([tuple(ev.matrix_world @ v.co) for v in m.vertices]); ev.to_mesh_clear(); return P
def clearance(P, which=None):
    Bd = P[bodyv]; out = {}; which = which or armv
    for S in ('Left', 'Right'):
        ds = []
        for p in P[which[S][::3]]:
            sl = Bd[np.abs(Bd[:, 2] - p[2]) < .025]
            if len(sl) < 20: ds.append(.2); continue
            c = sl[:, :2].mean(0); v = sl[:, :2] - c; ang = np.arctan2(v[:, 1], v[:, 0]); r = np.hypot(v[:, 0], v[:, 1])
            q = p[:2] - c; aq = math.atan2(q[1], q[0]); m = np.abs((ang - aq + math.pi) % (2 * math.pi) - math.pi) < math.pi / 24
            ds.append(math.hypot(*q) - r[m].max() if m.any() else .2)
        ds.sort(); out[S] = (ds[int(len(ds) * .03)], ds[0])
    return out
def set_pose(snap):
    for pb in order: pb.matrix = snap[pb.name]; bpy.context.view_layer.update()
def two_bone(S, target, pole_dir):   # analytic two-bone IK: upper arm + forearm so the HAND joint lands on target, the elbow toward pole_dir
    U, Fo, H = (arm.pose.bones['mixamorig_%s%s' % (S, n)] for n in ('Arm', 'ForeArm', 'Hand'))
    s = mw @ U.head; e = mw @ Fo.head; w = mw @ H.head; a_ = (e - s).length; b_ = (w - e).length
    d = target - s; dl = max(1e-4, min(d.length, (a_ + b_) * .999)); n = d.normalized()
    x = (a_ * a_ - b_ * b_ + dl * dl) / (2 * dl); h = math.sqrt(max(0, a_ * a_ - x * x))
    pd = pole_dir - n * pole_dir.dot(n); pd = pd.normalized() if pd.length > 1e-6 else Vector((0, 0, -1))
    K = s + n * x + pd * h; T = s + n * dl
    def swing(pb, cur, want):
        R = (mwi.to_quaternion() @ cur.rotation_difference(want) @ mw.to_quaternion()).to_matrix().to_4x4(); hh = pb.head.copy()
        pb.matrix = Matrix.Translation(hh) @ R @ Matrix.Translation(-hh) @ pb.matrix; bpy.context.view_layer.update()
    swing(U, (mw @ Fo.head) - s, K - s); swing(Fo, (mw @ H.head) - (mw @ Fo.head), T - (mw @ Fo.head))
    return ((mw @ H.head) - target).length
def set_hand(S, Hd):   # the hand's world frame -> its pose matrix (rotation only; the joint stays where the IK put it)
    hb = arm.pose.bones['mixamorig_%sHand' % S]; m = mwi @ Hd; m.translation = hb.matrix.translation; hb.matrix = m; bpy.context.view_layer.update()
def gun_in_body(P, G):   # the deepest gun point inside his body outline (m, positive = inside)
    Bd = P[bodyv]; worst = 0
    for q in GSAMP:
        p = np.array(tuple(G @ q))
        sl = Bd[np.abs(Bd[:, 2] - p[2]) < .025]
        if len(sl) < 20: continue
        c = sl[:, :2].mean(0); v = sl[:, :2] - c; ang = np.arctan2(v[:, 1], v[:, 0]); r = np.hypot(v[:, 0], v[:, 1])
        d = p[:2] - c; aq = math.atan2(d[1], d[0]); m = np.abs((ang - aq + math.pi) % (2 * math.pi) - math.pi) < math.pi / 24
        if m.any(): worst = max(worst, r[m].max() - math.hypot(*d))
    return worst
def solve(H, snap, pulse=Vector()):
    """pose: the snap pose + the gun placed by H (in the hips' frame) + arms solved. Returns misses + the gun's world matrix."""
    set_pose(snap)
    if 't' in H: support(H['t'])
    tw = H.get('twist', 0)   # the gunner stance (v1 b47): the chest turned toward his right so the LEFT shoulder leads to the gun
    if tw:
        for n in ('mixamorig_Spine1', 'mixamorig_Spine2'):
            pb = arm.pose.bones[n]; hh = pb.head.copy(); ax = (mwi.to_3x3() @ Vector((0, 0, 1))).normalized()
            pb.matrix = Matrix.Translation(hh) @ Matrix.Rotation(math.radians(-tw / 2), 4, ax) @ Matrix.Translation(-hh) @ pb.matrix; bpy.context.view_layer.update()
    hips = arm.pose.bones['mixamorig_Hips']; Hw = mw @ hips.matrix; hq = Hw.to_quaternion() @ (mw @ B['mixamorig_Hips'].matrix_local).to_quaternion().inverted()
    side, fwd, up = Vector((-1, 0, 0)), Vector((0, -1, 0)), Vector((0, 0, 1))      # his right, forward: the MODEL's frame (the game aims along it; the action idle turns his hips)
    # gun frame: its -X -> his forward, +Z up (level), pitch about his right axis; scale about the grip
    Rg = Matrix((fwd.cross(up).normalized() * -1, -fwd, up)).transposed() if False else Matrix((-fwd, side * -1, up)).transposed()
    Rg = Quaternion(side, math.radians(H.get('pitch', 0))).to_matrix() @ Rg
    G = Rg.to_4x4() @ Matrix.Scale(H['scale'], 4); gp = (mw @ hips.head) + side * H['right'] + fwd * H['fwd'] + up * H['up'] + pulse
    G.translation = gp - (G.to_3x3() @ E['grip'])
    for o, m0 in base.items(): o.matrix_world = G @ m0
    # right hand: the joint that holds the gun's grip line -> the hand frame
    HdR = mount_for(E['grip'], E['grip_tip'], G) @ JR.inverted() @ HR0
    HdL = mount_for(E['grip_l'], E['grip_l_tip'], G) @ JL.inverted() @ HL0
    pole = Vector(H['pole']); pl = Vector(H.get('poleL', H['pole'])); polR = (side * pole.x + fwd * pole.y + up * pole.z); polL = (-side * pl.x + fwd * pl.y + up * pl.z)
    mR = two_bone('Right', HdR.translation, polR); set_hand('Right', HdR)
    if H.get('left') == 'free':   # his calm left arm, as baked (already spread clear of the belt), only the fist closes
        mL = 0.0
    elif H.get('left') == 'strap':
        P0 = deformed(); sp2 = mw @ arm.pose.bones['mixamorig_Spine2'].head; Bd = P0[bodyv]
        sx = H.get('strap_x', [.04, .16]); band = Bd[(np.abs(Bd[:, 2] - (sp2.z + H.get('strap_up', 0))) < .03) & (Bd[:, 0] > sx[0]) & (Bd[:, 0] < sx[1])]
        fr = band[np.argmin(band[:, 1])]; tgt = Vector(tuple(fr)) + Vector((0, -H.get('strap_out', .05), 0))      # in front of the strap by the fist's thickness
        HdL = Matrix.Translation(tgt) @ Matrix.Rotation(math.radians(-80), 4, 'Z').to_4x4() @ Matrix.Rotation(math.radians(90), 4, 'Y').to_4x4()
        mL = two_bone('Left', tgt, polL)
    else:
        mL = two_bone('Left', HdL.translation, polL); set_hand('Left', HdL)
    return mR, mL, G
def calm_snap(f=None):
    act = bpy.data.actions['calm']; arm.animation_data.action = act
    if act.slots: arm.animation_data.action_slot = act.slots[0]
    sc.frame_set(int(act.frame_range[0]) if f is None else f); bpy.context.view_layer.update()
    s = {pb.name: pb.matrix.copy() for pb in arm.pose.bones}; arm.animation_data.action = None; return s
if MODE == 'search':
    snap = calm_snap(); rows = []
    for scale in (.8, .9):
        for right in (.38, .45, .52):
            for fwd_ in (.15, .25, .35):
                for up_ in (.0, .1, .2):
                    for pole in ([.6, .5, -.3], [.3, .6, -.6]):
                        H = dict(right=right, fwd=fwd_, up=up_, scale=scale, pitch=0, pole=pole, left='strap', twist=0)
                        mR, mL, G = solve(H, snap); P = deformed(); c = clearance(P); gb = gun_in_body(P, G)
                        cl = min(c['Left'][0], c['Right'][0])
                        score = mR * 400 + mL * 200 + max(0, .005 - cl) * 200 + gb * 300
                        rows.append((score, round(mR * 100, 1), round(cl * 100, 1), round(c['Left'][0] * 100, 1), round(c['Right'][0] * 100, 1), round(gb * 100, 1), H))
    rows.sort(key=lambda r: r[0])
    for r in rows[:15]: print('[GATSRCH] score %5.1f Rmiss %5.1f clear %5.1f (L %5.1f R %5.1f) gun-in-body %4.1f %s' % r)
    sys.exit(0)
def render(prefix, views=('front', 'q34', 'side'), close=False):
    sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = 420; sc.render.resolution_y = 480
    sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'; sc.world = bpy.data.worlds.get('w') or bpy.data.worlds.new('w'); sc.world.color = (.84, .86, .9)
    cam = bpy.data.objects.get('gcam') or bpy.data.objects.new('gcam', bpy.data.cameras.new('gcam'))
    if cam.name not in sc.collection.objects: sc.collection.objects.link(cam)
    sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = .7 if close else 2.2
    c = (mw @ arm.pose.bones['mixamorig_RightHand'].head) if close else Vector((0, 0, .9)); fs = []
    for v in views:
        ang = {'front': 0, 'q34': 40, 'side': 90, 'q34l': -40, 'top': 0}[v]; r = math.radians(ang)
        if v == 'top': cam.location = c + Vector((0, -.6, 4)); cam.rotation_euler = (math.radians(8), 0, 0)
        else: cam.location = (c.x + 8 * math.sin(r), c.y - 8 * math.cos(r), c.z); cam.rotation_euler = (math.pi / 2, 0, r)
        f = '%s_%s.png' % (prefix, v); sc.render.filepath = f; bpy.ops.render.render(write_still=True); fs.append(f)
    return fs
if MODE == 'show':
    snap = calm_snap(); mR, mL, G = solve(HOLD, snap); P = deformed(); c = clearance(P)
    cf = clearance(P, forev)
    print('[GATSHOW] Lmiss %.1f Rmiss %.1f clear (forearm + hand) L %.1f R %.1f, forearms only L %.1f R %.1f, gun-in-body %.1f (cm)' % (mL * 100, mR * 100, c['Left'][0] * 100, c['Right'][0] * 100, cf['Left'][0] * 100, cf['Right'][0] * 100, gun_in_body(P, G) * 100))
    render(OUT); sys.exit(0)

# ---------------- BAKE: gat_idle (his calm breath, the hold re-solved every frame) + gat_fire (a recoil loop) ----------------
def fists():   # close both fists (the game's FINGER GRIP refines the right one on the gun's triangles)
    for S, deg in (('Right', 65), ('Left', 80)):
        Hb = arm.pose.bones['mixamorig_%sHand' % S]; hw = mw @ Hb.head
        m1 = mw @ arm.pose.bones['mixamorig_%sHandMiddle1' % S].head; i1 = mw @ arm.pose.bones['mixamorig_%sHandIndex1' % S].head; k1 = mw @ arm.pose.bones['mixamorig_%sHandPinky1' % S].head
        x = (m1 - hw).normalized(); n = x.cross(k1 - i1)
        if S == 'Left': n = -n
        n = (n - x * n.dot(x)).normalized()
        for f in ('Index', 'Middle', 'Ring', 'Pinky', 'Thumb'):
            for j in (1, 2, 3):
                pb = arm.pose.bones.get('mixamorig_%sHand%s%d' % (S, f, j))
                if not pb: continue
                hd = mw @ pb.head; d = ((mw @ pb.tail) - hd).normalized(); ax = d.cross(n).normalized(); k = .45 if f == 'Thumb' else 1
                R = (mwi.to_quaternion() @ Quaternion(ax, math.radians(deg * k / 3 * (1.2 if j == 1 else .9))) @ mw.to_quaternion()).to_matrix().to_4x4()
                hh = pb.head.copy(); pb.matrix = Matrix.Translation(hh) @ R @ Matrix.Translation(-hh) @ pb.matrix; bpy.context.view_layer.update()
def key_all(act, f):
    arm.animation_data.action = act
    if act.slots: arm.animation_data.action_slot = act.slots[0]
    for pb in arm.pose.bones:
        if pb.name.startswith(('weapon', 'hat')): continue
        pb.rotation_mode = 'QUATERNION'; pb.keyframe_insert('rotation_quaternion', frame=f)
        if pb.name.endswith('Hips'): pb.keyframe_insert('location', frame=f)
    arm.animation_data.action = None
if MODE == 'render':   # the BAKED clips as the game plays them: the gun hung on his right weapon joint (fistFrames + gunMountM), nothing solved
    h0, h1 = E['grip'], E['grip_tip']; ax = (h1 - h0).normalized(); bb = Vector((-1, 0, 0)); bb = (bb - ax * bb.dot(ax)).normalized()
    Xg, Yg = -bb, -ax; Mg = Matrix((Xg, Yg, Xg.cross(Yg))).to_4x4() @ Matrix.Translation(-h0)
    from PIL import Image, ImageDraw
    tiles = []
    for clip, t, lab in (('gat_idle', .0, 'gat_idle'), ('gat_idle', .5, 'gat_idle (mid breath)'), ('gat_fire', .0, 'gat_fire (a kick)')):
        act = bpy.data.actions[clip]; arm.animation_data.action = act
        if act.slots: arm.animation_data.action_slot = act.slots[0]
        f0, f1 = act.frame_range; sc.frame_set(int(f0 + (f1 - f0) * t)); bpy.context.view_layer.update()
        J = (mw @ arm.pose.bones['mixamorig_RightHand'].matrix) @ HR0.inverted() @ JR
        for o, m0 in base.items(): o.matrix_world = J @ Mg @ m0
        bpy.context.view_layer.update(); P = deformed(); c = clearance(P, forev)
        print('[GATREND] %-22s forearm clearance L %.1f R %.1f cm, gun-in-body %.1f cm' % (lab, c['Left'][0] * 100, c['Right'][0] * 100, gun_in_body(P, J @ Mg) * 100))
        if t == .0 and clip == 'gat_idle': tiles.append((lab, render(OUT + '_' + clip, ('front', 'q34', 'side', 'q34l'))))
        if clip == 'gat_idle' and t == .0: tiles.append(('hands close-up', render(OUT + '_close', ('front', 'q34', 'side', 'top'), close=True)))
        if clip == 'gat_fire': tiles.append((lab, render(OUT + '_fire', ('q34', 'side'))))
    W_, H_ = 420, 480; rows = [tiles[0], tiles[1], tiles[2]]
    img = Image.new('RGB', (W_ * 4, (H_ + 24) * 3 + 36), (30, 30, 40)); dr = ImageDraw.Draw(img)
    dr.text((8, 10), 'SANTA + GATLING (1.08 m) -- the hold as CLIPS (gat_idle / gat_fire), the gun on his right weapon joint exactly as the game mounts it. No IK.', fill=(255, 255, 255))
    for r, (lab, fs) in enumerate(rows):
        y = 36 + r * (H_ + 24); dr.text((8, y + 5), lab + ('' if r != 1 else '  (front / 3-4 / side / top, close)'), fill=(255, 230, 120))
        for j, f in enumerate(fs): img.paste(Image.open(f).convert('RGB'), (W_ * j, y + 24))
    img.save(OUT + '_strip.jpg', quality=86); print('[GATREND] strip', OUT + '_strip.jpg'); sys.exit(0)
if MODE in ('bake', 'render'):
    calm = bpy.data.actions['calm']; c0, c1 = (int(round(v)) for v in calm.frame_range)
    stats = []
    if MODE == 'bake':
        for n in ('gat_idle', 'gat_fire'):
            if bpy.data.actions.get(n): bpy.data.actions.remove(bpy.data.actions[n])
        idle = bpy.data.actions.new('gat_idle'); fire = bpy.data.actions.new('gat_fire')
        for f in range(c0, c1 + 1):
            snap = calm_snap(f); mR, mL, G = solve(HOLD, snap); fists()
            if f % 15 == 0:
                P = deformed(); cf = clearance(P, forev); stats.append((mR, mL, cf['Left'][0], cf['Right'][0], gun_in_body(P, G)))
            key_all(idle, f - c0)
        # recoil: 12 frames at 30 fps = 15 shots a second; each shot kicks the gun 1.2 cm back + .4 cm up (fast in, eased out), the chest
        # rocks .6 deg with it; the arms follow the gun (re-solved), so the hands never leave it
        snap0 = calm_snap(c0); N = 12
        for f in range(N + 1):
            ph = (f % 2) / 2.0; kick = (1 - ph) ** 2   # a shot every 2 frames
            pulse = Vector((0, .012 * kick, .004 * kick))
            snapk = dict(snap0)
            set_pose(snap0); sp2 = arm.pose.bones['mixamorig_Spine2']; hh = sp2.head.copy()
            sp2.matrix = Matrix.Translation(hh) @ Matrix.Rotation(math.radians(-.6 * kick), 4, (mwi.to_3x3() @ Vector((1, 0, 0))).normalized()) @ Matrix.Translation(-hh) @ sp2.matrix
            bpy.context.view_layer.update(); snapk = {pb.name: pb.matrix.copy() for pb in arm.pose.bones}
            mR, mL, G = solve(HOLD, snapk, pulse); fists(); key_all(fire, f)
        st = np.array(stats)
        print('[GATBAKE] gat_idle %d frames, gat_fire %d frames; over gat_idle: R miss max %.1f cm, L miss max %.1f cm, forearm clearance min L %.1f R %.1f cm, gun-in-body max %.1f cm'
              % (c1 - c0 + 1, N + 1, st[:, 0].max() * 100, st[:, 1].max() * 100, st[:, 2].min() * 100, st[:, 3].min() * 100, st[:, 4].max() * 100))
        for o in gun: bpy.data.objects.remove(o)
        arm.animation_data.action = None
        for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
        for act in sorted(bpy.data.actions, key=lambda x: x.name):
            tr = arm.animation_data.nla_tracks.new(); tr.name = act.name
            stp = tr.strips.new(act.name, int(act.frame_range[0]), act)
            if hasattr(stp, 'action_slot') and act.slots: stp.action_slot = act.slots[0]
        for o in [o for o in bpy.data.objects if o.type == 'EMPTY']: bpy.data.objects.remove(o)
        bpy.ops.object.select_all(action='SELECT')
        bpy.ops.export_scene.gltf(filepath=OUT, use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_image_format='JPEG')
        print('[GATBAKE] wrote', OUT)
