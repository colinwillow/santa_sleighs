# GRIP proof: Cyanide's pistol + rifle in Santa's right fist with the fingers CLOSED ON THE GUN, as the game's FINGER GRIP does (bpy 5.x):
#   bl/bin/python rig_santa_grip.py santa.glb repo_root outdir [tag]
# The gun is mounted exactly as rig_santa_hands.py / the game do it (fistFrames + gunMountM). Then each finger chain (Index, Middle, Ring, Pinky,
# then the thumb) starts STRAIGHT (bind) and is curled toward the palm, all three joints together about the finger's own knuckle axis, in 3 deg steps, until its skin
# would enter the gun (inside = ray parity on the gun mesh), and held one step before -- the idea of 09 gripCurl. An APPROXIMATION: the guns
# are not closed meshes, so a finger that starts inside (the thumb, the rifle's thick grip) cannot be judged and stays near straight; the
# game's own solve works on the gun's triangles and reaches further. Renders four
# views (only the right forearm + hand skin drawn, so the beard never hides it) + prints the curl each finger reached and the deepest finger vertex into the gun.
import bpy, sys, math, os
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
SRC, ROOT, OUT = a[0], a[1], a[2]; TAG = a[3] if len(a) > 3 else 'grip'
os.makedirs(OUT, exist_ok=True)
GUNPTS = {'pistol': dict(h0=(.057, -.032, .0005), d=(.33, -.94, 0), bar=(-1, 0, 0)), 'rifle': dict(h0=(.029, -.025, -.006), d=(.47, -.88, 0), bar=(-.983, -.183, 0))}
GM = dict(along=.5, out=.5, heel=.3, tip=.08)
FIST_DIAG = 27.9  # (lane B) = src/07_player.js santa row fistDiag: the fist's diagonal set, not read off his knuckles (None = the plain GUNMOUNT.heel rule)
cv = lambda v: Vector((v[0], -v[2], v[1]))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; mw = arm.matrix_world; mwi = mw.inverted()
mesh = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
arm.animation_data_create(); B = arm.data.bones
gi = {g.index: g.name for g in mesh.vertex_groups}
FING = ('Index', 'Middle', 'Ring', 'Pinky', 'Thumb')
fv = {f: [] for f in FING}
for v in mesh.data.vertices:
    b = max(v.groups, key=lambda g: g.weight, default=None); n = gi.get(b.group, '') if b else ''
    for f in FING:
        if n.startswith('mixamorig_RightHand' + f): fv[f].append(v.index)
def fist():
    P = lambda n: mw @ B['mixamorig_Right%s' % n].head_local
    h, i1, m1, k1 = P('Hand'), P('HandIndex1'), P('HandMiddle1'), P('HandPinky1')
    L = (m1 - h).length; x = (m1 - h).normalized(); n = x.cross(k1 - i1); n = (n - x * n.dot(x)).normalized()
    A = (k1 - x * (GM['heel'] * L)) - i1; A = (A - n * A.dot(n)).normalized()
    if FIST_DIAG is not None:  # his fist's diagonal SET (07 def.fistDiag = CYANIDE's 27.9 deg): his bind knuckles read 1.9
        _c = k1 - i1; _c = _c - n * _c.dot(n); _c = _c - x * _c.dot(x); _c.normalize(); _d = math.radians(FIST_DIAG); A = (_c * math.cos(_d) - x * math.sin(_d)).normalized()
    F = (x - A * x.dot(A)).normalized(); root = h + x * (GM['along'] * L) + n * (GM['out'] * L)
    X, Y = -F, -A; M = Matrix((X, Y, X.cross(Y))).transposed().to_4x4(); M.translation = root; return M
J0 = fist(); H0 = mw @ B['mixamorig_RightHand'].matrix_local
def gun_mount(name):
    G = GUNPTS[name]; h0 = cv(G['h0']); ax = cv(G['d']).normalized(); b = cv(G['bar']).normalized(); b = (b - ax * b.dot(ax)).normalized()
    X, Y = -b, -ax; return Matrix((X, Y, X.cross(Y))).to_4x4() @ Matrix.Translation(-h0)
img = bpy.data.images.load(os.path.join(ROOT, 'textures', 'weapons_01.webp'))
guns = {}
for name in GUNPTS:
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'models', 'guns', name + '.glb'))
    objs = [o for o in bpy.data.objects if o not in before]
    for o in objs:
        if o.type != 'MESH': continue
        if not o.data.materials or not o.data.materials[0]: o.data.materials.clear(); o.data.materials.append(bpy.data.materials.new('gunMat'))
        for m in o.data.materials:
            m.use_nodes = True; nt = m.node_tree; bsdf = next((x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'), None)
            t = nt.nodes.new('ShaderNodeTexImage'); t.image = img
            if bsdf: nt.links.new(t.outputs['Color'], bsdf.inputs['Base Color'])
    guns[name] = (objs, {o: o.matrix_world.copy() for o in objs if o.parent not in objs}, gun_mount(name))
sc = bpy.context.scene
sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = sc.render.resolution_y = 520
sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'; sc.world = bpy.data.worlds.new('w'); sc.world.color = (.84, .86, .9)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = .36
# only the right forearm + hand skin is drawn (a Mask modifier on the weights), so his beard and belly never hide the grip
mk = mesh.vertex_groups.new(name='grip_view')
for v in mesh.data.vertices:
    if sum(g.weight for g in v.groups if gi[g.group].startswith(('mixamorig_RightHand', 'mixamorig_RightForeArm'))) > .3: mk.add([v.index], 1, 'REPLACE')
mod = mesh.modifiers.new('grip_view', 'MASK'); mod.vertex_group = 'grip_view'; mod.show_viewport = False; mod.show_render = True
def deformed():
    dg = bpy.context.evaluated_depsgraph_get(); ev = mesh.evaluated_get(dg); m = ev.to_mesh(); P = [ev.matrix_world @ v.co for v in m.vertices]; ev.to_mesh_clear(); return P
for name, clip, t in (('pistol', 'p_idle', .3), ('rifle', 'idle', .5)):
    act = bpy.data.actions[clip]; arm.animation_data.action = act
    if act.slots: arm.animation_data.action_slot = act.slots[0]
    f0, f1 = act.frame_range; sc.frame_set(int(f0 + (f1 - f0) * t)); bpy.context.view_layer.update()
    # freeze the clip pose on the bones (so the finger turns below stick), then drop the action
    snap = {pb.name: pb.matrix.copy() for pb in arm.pose.bones}; arm.animation_data.action = None
    for pb in sorted(arm.pose.bones, key=lambda p: len(p.parent_recursive)): pb.matrix = snap[pb.name]; bpy.context.view_layer.update()
    for pb in arm.pose.bones:   # the fingers start OPEN (straight, as bound), like the game's grip solve, then each closes until it touches
        if pb.name.startswith('mixamorig_RightHand') and pb.name != 'mixamorig_RightHand': pb.matrix_basis.identity()
    bpy.context.view_layer.update()
    Hp = mw @ arm.pose.bones['mixamorig_RightHand'].matrix; J = Hp @ H0.inverted() @ J0
    for n2, (objs, base, M) in guns.items():
        for o in objs: o.hide_render = n2 != name
        for o, m0 in base.items(): o.matrix_world = J @ M @ m0
    bpy.context.view_layer.update()
    gm = [o for o in guns[name][0] if o.type == 'MESH']; gp, gf = [], []
    for o in gm:
        off = len(gp); gp += [o.matrix_world @ v.co for v in o.data.vertices]; gf += [tuple(off + i for i in p.vertices) for p in o.data.polygons]
    bvh = BVHTree.FromPolygons(gp, gf)
    DIRS = [Vector(d).normalized() for d in ((1, .13, .07), (-.1, -1, .08), (.07, -.12, 1))]
    def inside(p):   # ray parity on the closed gun mesh, 3 directions, majority
        odd = 0
        for d in DIRS:
            o = p.copy(); k = 0
            for _ in range(16):
                h = bvh.ray_cast(o, d)
                if h[0] is None: break
                k += 1; o = h[0] + d * 1e-5
            odd += k & 1
        return odd >= 2
    def depth(f):   # the deepest finger vertex inside the gun (m)
        P = deformed(); worst = 0
        for i in fv[f][::2]:
            if inside(P[i]):
                h = bvh.find_nearest(P[i]); worst = max(worst, (P[i] - h[0]).length)
        return worst
    hand = arm.pose.bones['mixamorig_RightHand']
    res = {}
    for f in FING:
        chain = [arm.pose.bones.get('mixamorig_RightHand%s%d' % (f, i)) for i in (1, 2, 3)]; chain = [c for c in chain if c]
        if not chain: continue
        hw = mw @ hand.head
        m1w = mw @ arm.pose.bones['mixamorig_RightHandMiddle1'].head; i1w = mw @ arm.pose.bones['mixamorig_RightHandIndex1'].head; k1w = mw @ arm.pose.bones['mixamorig_RightHandPinky1'].head
        x = (m1w - hw).normalized(); n = x.cross(k1w - i1w); n = (n - x * n.dot(x)).normalized()   # the palm side, as fistFrames
        def turn(deg):
            for c in (chain if deg > 0 else reversed(chain)):
                hd = mw @ c.head; d = ((mw @ c.tail) - hd).normalized(); ax = d.cross(n).normalized()
                R = (mwi.to_quaternion() @ Quaternion(ax, math.radians(deg)) @ mw.to_quaternion()).to_matrix().to_4x4()
                hh = c.head.copy(); c.matrix = Matrix.Translation(hh) @ R @ Matrix.Translation(-hh) @ c.matrix; bpy.context.view_layer.update()
        OPEN = 0   # (opening first was tried: the gun meshes are not closed, so a splayed finger reads as inside) -- straight, then close
        if OPEN: turn(-OPEN)
        step = 3; got = -OPEN; d0 = depth(f)
        for deg in range(step - OPEN, (75 if f == 'Thumb' else 105) + 1, step):
            for c in chain:
                hd = mw @ c.head; d = ((mw @ c.tail) - hd).normalized(); ax = d.cross(n).normalized()
                R = (mwi.to_quaternion() @ Quaternion(ax, math.radians(step)) @ mw.to_quaternion()).to_matrix().to_4x4()
                hh = c.head.copy(); c.matrix = Matrix.Translation(hh) @ R @ Matrix.Translation(-hh) @ c.matrix; bpy.context.view_layer.update()
            if depth(f) > d0 + .0015:   # into the gun: back off one step
                for c in reversed(chain):
                    hd = mw @ c.head; d = ((mw @ c.tail) - hd).normalized(); ax = d.cross(n).normalized()
                    R = (mwi.to_quaternion() @ Quaternion(ax, math.radians(-step)) @ mw.to_quaternion()).to_matrix().to_4x4()
                    hh = c.head.copy(); c.matrix = Matrix.Translation(hh) @ R @ Matrix.Translation(-hh) @ c.matrix; bpy.context.view_layer.update()
                break
            got = deg
        res[f] = (got, round(depth(f) * 1000, 1))
    print('[GRIP] %s %s: curl deg + deepest mm into the gun %s' % (TAG, name, res))
    root = J.translation; up = Vector((0, 0, 1)); fwd = (J.to_3x3() @ Vector((-1, 0, 0))).normalized(); side = fwd.cross(up).normalized()
    for v, d in (('out', -side), ('in', side), ('above', up - fwd * .3), ('below', -up - side * .4)):
        d = d.normalized(); cam.location = root + d * 2; cam.rotation_euler = (-d).to_track_quat('-Z', 'X' if v == 'above' else 'Y').to_euler()
        sc.render.filepath = os.path.join(OUT, '%s_%s_%s.png' % (TAG, name, v)); bpy.ops.render.render(write_still=True)
