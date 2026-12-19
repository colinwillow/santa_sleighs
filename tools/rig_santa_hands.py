# Hand close-ups: Cyanide's pistol + rifle in Santa's fist, mounted by the GUN MOUNT STANDARD exactly as the game does (bpy 5.x):
#   bl/bin/python rig_santa_hands.py santa_joints.glb repo_root outdir
# The joint frame from the BIND pose of the hand + finger joints (src/07_player.js fistFrames, GUNMOUNT .5 / .5 / .3 / .08), carried by the
# hand's pose; the gun by gunMountM (src/09_combat.js): its handle line (GUNPTS h0 -> h0 + .06 along d) on the joint's -Y, its barrel (bar,
# made square to the line) down -X, h0 on the joint. Pistol in p_idle, rifle in idle (the rifle aim). The fingers are the clip's own:
# in game the FINGER GRIP (09 gripCurl) closes them on the gun's triangles, which this render does not do. The camera clips to a 36 cm
# slab round the fist (his beard and belly would hide it from most sides).
import bpy, sys, math, os
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
SRC, ROOT, OUT = a[0], a[1], a[2]
os.makedirs(OUT, exist_ok=True)
GUNPTS = {'pistol': dict(h0=(.057, -.032, .0005), d=(.33, -.94, 0), bar=(-1, 0, 0)), 'rifle': dict(h0=(.029, -.025, -.006), d=(.47, -.88, 0), bar=(-.983, -.183, 0))}
GM = dict(along=.5, out=.5, heel=.3, tip=.08)
FIST_DIAG = 27.9  # (lane B) = src/07_player.js santa row fistDiag: the fist's diagonal set, not read off his knuckles (None = the plain GUNMOUNT.heel rule)
cv = lambda v: Vector((v[0], -v[2], v[1]))   # glTF (Y up) -> Blender (Z up)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; mw = arm.matrix_world
arm.animation_data_create()
B = arm.data.bones
def fist(side):  # bind-pose joint frame, world (fistFrames)
    P = lambda n: mw @ B['mixamorig_%s%s' % (side, n)].head_local
    h, i1, m1, k1 = P('Hand'), P('HandIndex1'), P('HandMiddle1'), P('HandPinky1')
    L = (m1 - h).length; x = (m1 - h).normalized(); n = x.cross(k1 - i1)
    if side == 'Left': n = -n
    n = (n - x * n.dot(x)).normalized()
    A = (k1 - x * (GM['heel'] * L)) - i1; A = (A - n * A.dot(n)).normalized()
    if FIST_DIAG is not None:  # his fist's diagonal SET (07 def.fistDiag = CYANIDE's 27.9 deg): his bind knuckles read 1.9
        _c = k1 - i1; _c = _c - n * _c.dot(n); _c = _c - x * _c.dot(x); _c.normalize(); _d = math.radians(FIST_DIAG); A = (_c * math.cos(_d) - x * math.sin(_d)).normalized()
    F = (x - A * x.dot(A)).normalized(); root = h + x * (GM['along'] * L) + n * (GM['out'] * L)
    X, Y = -F, -A; Z = X.cross(Y)
    M = Matrix((X, Y, Z)).transposed().to_4x4(); M.translation = root; return M
J0 = fist('Right'); H0 = mw @ B['mixamorig_RightHand'].matrix_local
def gun_mount(name):  # gun-space (Blender coords) -> joint frame, gunMountM
    G = GUNPTS[name]; h0 = cv(G['h0']); d = cv(G['d']).normalized(); h1 = h0 + d * .06
    ax = (h1 - h0).normalized(); b = cv(G['bar']).normalized(); b = (b - ax * b.dot(ax)).normalized()
    X, Y = -b, -ax; Z = X.cross(Y)
    R = Matrix((X, Y, Z)).to_4x4()   # rows: gun vectors -> joint coords
    return R @ Matrix.Translation(-h0)
guns = {}
img = bpy.data.images.load(os.path.join(ROOT, 'textures', 'weapons_01.webp'))
for name in GUNPTS:
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'models', 'guns', name + '.glb'))
    objs = [o for o in bpy.data.objects if o not in before]
    for o in objs:
        if o.type == 'MESH':
            if not o.data.materials or not o.data.materials[0]:
                mt = bpy.data.materials.new('gunMat'); o.data.materials.clear(); o.data.materials.append(mt)
            for m in o.data.materials:
                if not m: continue
                m.use_nodes = True; nt = m.node_tree; bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
                tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img
                if bsdf: nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    base = {o: o.matrix_world.copy() for o in objs if o.parent is None or o.parent not in objs}
    guns[name] = (objs, base, gun_mount(name))
sc = bpy.context.scene
sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = sc.render.resolution_y = 520
sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'; sc.world = bpy.data.worlds.new('w'); sc.world.color = (.84, .86, .9)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = .5
# the camera sees only a 36 cm slab round the fist, so his beard / belly in front of it drop out of the view
cam.data.clip_start = 2 - .18; cam.data.clip_end = 2 + .18
for name, clip, t in (('pistol', 'p_idle', .3), ('rifle', 'idle', .5)):
    act = bpy.data.actions[clip]; arm.animation_data.action = act
    if act.slots: arm.animation_data.action_slot = act.slots[0]
    f0, f1 = act.frame_range; sc.frame_set(int(f0 + (f1 - f0) * t)); bpy.context.view_layer.update()
    Hp = mw @ arm.pose.bones['mixamorig_RightHand'].matrix
    J = Hp @ H0.inverted() @ J0                       # the joint rides the hand
    for n2, (objs, base, M) in guns.items():
        for o in objs: o.hide_render = n2 != name
        for o, m0 in base.items(): o.matrix_world = J @ M @ m0
    bpy.context.view_layer.update()
    root = J.translation; up = Vector((0, 0, 1))
    fwd = (J.to_3x3() @ Vector((-1, 0, 0))).normalized()        # the barrel
    side = fwd.cross(up).normalized()
    for v, d in (('side_out', -side), ('side_in', side), ('above', up * 1 + fwd * -.3), ('below', -up + side * -.4)):
        d = d.normalized(); cam.location = root + d * 2
        cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
        if v in ('above',): cam.rotation_euler = (-d).to_track_quat('-Z', 'X').to_euler()
        sc.render.filepath = os.path.join(OUT, 'hand_%s_%s.png' % (name, v)); bpy.ops.render.render(write_still=True)
    print('HANDS rendered', name, 'in', clip)
# the strip: pistol (top) and rifle (bottom), four views each
from PIL import Image, ImageDraw
W = 360; strip = Image.new('RGB', (W * 4, W * 2 + 52), (30, 30, 40)); dr = ImageDraw.Draw(strip)
dr.text((8, 8), 'NO-COAT SANTA -- GUN MOUNT STANDARD: Cyanide pistol (top, p_idle) + rifle (bottom, rifle aim) on weapon_root_right', fill=(255, 255, 255))
dr.text((8, 28), 'views: outside / inside / above / below the fist, a 36 cm slab round it. Fingers as the clip has them (the game curls them on the gun).', fill=(200, 200, 210))
for r, g in enumerate(('pistol', 'rifle')):
    for c, v in enumerate(('side_out', 'side_in', 'above', 'below')):
        strip.paste(Image.open(os.path.join(OUT, 'hand_%s_%s.png' % (g, v))).convert('RGB').resize((W, W)), (W * c, 52 + W * r))
strip.save(os.path.join(OUT, 'hands.jpg'), quality=86); print('HANDS strip', os.path.join(OUT, 'hands.jpg'))
