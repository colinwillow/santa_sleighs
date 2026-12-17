# Arm clearance BAKED into Santa's clips (bpy 5.x):   bl/bin/python rig_santa_arms.py santa_baked.glb santa_arms.glb
# Cyanide's armAuto (07_player) opens a borrowed-clip hero's arms at load; a hero with his OWN clips skips it ('own clips'), so Santa's
# belly + flared coat skirt (weighted to his thighs) are cleared here instead, by the same rule: per frame, the SMALLEST outward turn of
# the upper arm (0..MAX deg, 2 deg steps, about his forward axis through the shoulder) that keeps the forearm + hand skin >= PAD off
# every non-arm face of his body (3rd percentile per side, as armAuto reads it). Inside = ray parity in 6 directions, majority vote
# (on his layered, open Tripo coat a face-normal sign is not reliable). Where spreading alone cannot clear, the arm also swings
# FORWARD (0..30 deg); frames nothing clears stay as baked. Measured every STEP-th frame and interpolated, then held over neighbouring
# frames and smoothed so it never pops; only frames that are too close open (armAuto's armMin). ONLY lists the clips it touches.
# Prints the largest turns per clip per side and the clearance before -> after.
import bpy, sys, math, re
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
SRC, OUT = a[0], a[1]
PAD, MAX, STEP = .004, 30, 3
# ONLY the clips whose arms hang free get the spread. Everything else is left as baked: the RIFLE-HOLD clips (idle, the 8-way run, jump, swap)
# -- a turn there pulls the gun hand off the gun and wobbles across the 8-way blend; Cyanide's rifle hold works on those --, the pistol pack,
# throw, the katana / melee / kick clips (a swing passes close on purpose), flips, rolls and the get-ups.
ONLY = ('calm', 'idle2', 'walk', 'jog', 'legs_f', 'legs_b', 'legs_l', 'legs_r', 'land', 'float', 'float_back', 'float_belly', 'fall', 'chop', 'sweep')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
mesh = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
gi = {g.index: g.name for g in mesh.vertex_groups}
def dom(v):
    b = max(v.groups, key=lambda g: g.weight, default=None)
    return gi.get(b.group, '') if b else ''
body = set(); armv = {'Left': [], 'Right': []}
for v in mesh.data.vertices:
    n = dom(v)
    if not re.search(r'(Shoulder|Arm|ForeArm|Hand|weapon|gun_tip)', n): body.add(v.index)
    for S in armv:
        if re.search(S + r'(ForeArm|Hand)', n): armv[S].append(v.index)
polys = [tuple(p.vertices) for p in mesh.data.polygons if all(i in body for i in p.vertices)]
sc = bpy.context.scene; mw = arm.matrix_world; mwi = mw.inverted()
arm.animation_data_create()
def use(act):
    arm.animation_data.action = act
    if hasattr(act, 'slots') and act.slots: arm.animation_data.action_slot = act.slots[0]
def deformed():
    dg = bpy.context.evaluated_depsgraph_get(); ev = mesh.evaluated_get(dg); m = ev.to_mesh()
    P = [ev.matrix_world @ v.co for v in m.vertices]; ev.to_mesh_clear(); return P
rest_spine = (mw @ arm.data.bones['mixamorig_Spine2'].matrix_local).to_quaternion()
def fwd_axis():  # his forward (-Y at rest) carried by the chest's world turn from rest
    q = (mw @ arm.pose.bones['mixamorig_Spine2'].matrix).to_quaternion() @ rest_spine.inverted()
    return (q @ Vector((0, -1, 0))).normalized()
DIRS = [Vector(d).normalized() for d in ((1, .13, .07), (-1, .11, -.05), (.09, 1, .12), (-.1, -1, .08), (.07, -.12, 1), (.12, .06, -1))]
def inside(bvh, p):  # ray parity in 6 directions, majority vote (his Tripo coat is one open, layered shell: no single test is exact)
    odd = 0
    for d in DIRS:
        o = p.copy(); n = 0
        for _ in range(12):
            h = bvh.ray_cast(o, d)
            if h[0] is None: break
            n += 1; o = h[0] + d * 1e-4
        odd += n & 1
    return odd >= 4
def p3(ds): ds = sorted(ds); return ds[int(len(ds) * .03)] if ds else 9
SPREADS = list(range(0, MAX + 1, 2)); FLEX = (0, 6, 12, 18, 24, 30)
def turn(S, f_ax, spread, flex):  # outward about his forward axis, then forward about his side axis (the hand moves away from the belly)
    sgn = 1 if S == 'Left' else -1; side = f_ax.cross(Vector((0, 0, 1))).normalized()   # his left (+X at rest)
    return Quaternion(-side, math.radians(flex)) @ Quaternion(f_ax, math.radians(spread * sgn))
def need(P, bvh, S, f_ax):
    sh = mw @ arm.pose.bones['mixamorig_%sArm' % S].head
    pts = [P[i] - sh for i in armv[S][::3]]
    def clear(spread, flex):
        R = turn(S, f_ax, spread, flex); ps = [sh + R @ q for q in pts]; ds = []; near = []
        for k, p in enumerate(ps):
            h = bvh.find_nearest(p); d = (p - h[0]).length if h[0] is not None else 9
            ds.append(d)
            if d < .12: near.append(k)
        for k in near:
            if inside(bvh, ps[k]): ds[k] = -ds[k]
        return p3(ds)
    c0 = clear(0, 0)
    if c0 >= PAD: return (0, 0), c0, c0
    for flex in FLEX:   # the smallest turn that clears: spread first (hands hanging by the coat), forward only if spread alone cannot
        for spread in (SPREADS if flex == 0 else SPREADS[:11]):
            if spread == 0 and flex == 0: continue
            c = clear(spread, flex)
            if c >= PAD: return (spread, flex), c0, c
    return (0, 0), c0, c0   # nothing clears it: left as baked (reported)
report = []
for act in sorted(bpy.data.actions, key=lambda x: x.name):
    if act.name not in ONLY: report.append('%-8s left as baked' % act.name); print('[ARMS]', report[-1]); continue
    use(act); f0, f1 = (int(round(v)) for v in act.frame_range); frames = list(range(f0, f1 + 1))
    want = {S: [] for S in armv}; before = {S: 9 for S in armv}; after = {S: 9 for S in armv}
    meas = frames[::STEP] + ([frames[-1]] if (len(frames) - 1) % STEP else [])
    got = {S: {} for S in armv}
    for f in meas:
        sc.frame_set(f); P = deformed(); bvh = BVHTree.FromPolygons(P, polys); fa = fwd_axis()
        for S in armv:
            d, c0, c1 = need(P, bvh, S, fa); got[S][f] = d; before[S] = min(before[S], c0); after[S] = min(after[S], c1)
    for S in armv:
        for f in frames:
            lo = max(m for m in meas if m <= f); hi = min(m for m in meas if m >= f)
            g0, g1 = got[S][lo], got[S][hi]; t = 0 if hi == lo else (f - lo) / (hi - lo)
            want[S].append(tuple(g0[j] + (g1[j] - g0[j]) * t for j in (0, 1)))
    # hold each need over +-3 frames, then a 5-frame average: opens a little early, closes a little late, no pops
    sm = {}
    for S in armv:
        n = len(want[S]); chans = []
        for j in (0, 1):
            w = [x[j] for x in want[S]]
            held = [max(w[max(0, i - 3):i + 4]) for i in range(n)]
            c = [sum(held[max(0, i - 2):i + 3]) / len(held[max(0, i - 2):i + 3]) for i in range(n)]
            if act.name in ('calm', 'idle', 'legs_f', 'legs_b', 'legs_l', 'legs_r', 'float') or act.name.startswith('run_'):  # loops: no seam
                c[-1] = c[0] = max(c[0], c[-1])
            chans.append(c)
        sm[S] = list(zip(*chans))
    if any(max(max(x) for x in sm[S]) > 0 for S in armv):
        for i, f in enumerate(frames):
            sc.frame_set(f); fa = fwd_axis()
            for S in armv:
                spread, flex = sm[S][i]
                if spread <= 0 and flex <= 0: continue
                pb = arm.pose.bones['mixamorig_%sArm' % S]; h = pb.head.copy()
                R = (mwi.to_quaternion() @ turn(S, fa, spread, flex) @ mw.to_quaternion()).to_matrix().to_4x4()
                pb.matrix = Matrix.Translation(h) @ R @ Matrix.Translation(-h) @ pb.matrix
                bpy.context.view_layer.update()
                pb.keyframe_insert('rotation_quaternion', frame=f)
    mx = lambda S, j: max(x[j] for x in sm[S])
    report.append('%-8s L out %4.1f fwd %4.1f deg (p3 %5.1f -> %5.1f cm)   R out %4.1f fwd %4.1f deg (p3 %5.1f -> %5.1f cm)' % (
        act.name, mx('Left', 0), mx('Left', 1), before['Left'] * 100, after['Left'] * 100,
        mx('Right', 0), mx('Right', 1), before['Right'] * 100, after['Right'] * 100))
    print('[ARMS]', report[-1], flush=True)
# export like bake.py: one NLA track per clip
acts = sorted(bpy.data.actions, key=lambda x: x.name)
arm.animation_data.action = None
for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
for act in acts:
    tr = arm.animation_data.nla_tracks.new(); tr.name = act.name
    st = tr.strips.new(act.name, int(act.frame_range[0]), act)
    if hasattr(st, 'action_slot') and act.slots: st.action_slot = act.slots[0]
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.data.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_image_format='JPEG')
print('[ARMS] wrote', OUT, len(acts), 'clips')
