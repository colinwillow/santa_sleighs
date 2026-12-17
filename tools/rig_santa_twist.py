# WAIST TWIST proof (bpy 5.x):   bl/bin/python rig_santa_twist.py santa.glb outdir tag [deg=75]
# The worst case in game: the legs play the run (run_f) while the upper body aims DEG off the run direction -- the two clips meet at the Spine
# joint, so the whole turn lands there. Posed here the same way: every bone on its run_f frame, then the Spine turned DEG about the world up
# axis through its joint (Spine1, Spine2 and up follow). Renders (plain grey + cavity, so a crease shows) front, three-quarter, side and back of the waist; prints the narrowest
# waist cross-section (the pinch) vs the same height at no twist. 'spread' as the 5th argument shares the turn a third each over Spine /
# Spine1 / Spine2 (what the game's upper-body layer could do) instead of all at the Spine.
import bpy, sys, math, os
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
SRC, OUT, TAG = a[0], a[1], a[2]; DEG = float(a[3]) if len(a) > 3 else 75; SPREAD = len(a) > 4 and a[4] == 'spread'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; mw = arm.matrix_world; mwi = mw.inverted()
mesh = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
arm.animation_data_create(); sc = bpy.context.scene
act = bpy.data.actions['run_f']; arm.animation_data.action = act
if act.slots: arm.animation_data.action_slot = act.slots[0]
f0, f1 = act.frame_range; sc.frame_set(int(f0 + (f1 - f0) * .25)); bpy.context.view_layer.update()
snap = {pb.name: pb.matrix.copy() for pb in arm.pose.bones}; arm.animation_data.action = None
order = sorted(arm.pose.bones, key=lambda p: len(p.parent_recursive))
def pose(deg):
    for pb in order: pb.matrix = snap[pb.name]; bpy.context.view_layer.update()
    ax = (mwi.to_3x3() @ Vector((0, 0, 1))).normalized()
    for n, k in ((('mixamorig_Spine', 1 / 3), ('mixamorig_Spine1', 1 / 3), ('mixamorig_Spine2', 1 / 3)) if SPREAD else (('mixamorig_Spine', 1),)):
        pb = arm.pose.bones[n]; h = pb.head.copy()
        pb.matrix = Matrix.Translation(h) @ Matrix.Rotation(math.radians(deg * k), 4, ax) @ Matrix.Translation(-h) @ pb.matrix
        bpy.context.view_layer.update()
def section():   # the waist's horizontal area proxy: mean radius of the skin in 2 cm slices from the hips joint up to Spine1
    dg = bpy.context.evaluated_depsgraph_get(); ev = mesh.evaluated_get(dg); m = ev.to_mesh(); P = [ev.matrix_world @ v.co for v in m.vertices]; ev.to_mesh_clear()
    z0 = (mw @ arm.pose.bones['mixamorig_Hips'].head).z; z1 = (mw @ arm.pose.bones['mixamorig_Spine1'].head).z
    c = mw @ arm.pose.bones['mixamorig_Spine'].head; out = []
    z = z0
    while z < z1:
        r = [math.hypot(p.x - c.x, p.y - c.y) for p in P if z <= p.z < z + .02]
        r = [x for x in r if x < .45]
        if len(r) > 10: r.sort(); out.append((round(z, 3), sum(r[len(r) // 2:]) / max(1, len(r) - len(r) // 2)))
        z += .02
    return out
pose(0); s0 = section(); pose(DEG); s1 = section()
worst = min(((b / a_, z) for (z, a_), (_, b) in zip(s0, s1)), default=(1, 0))
print('[TWIST] %s %d deg: narrowest waist slice keeps %.0f %% of its untwisted outer radius (at %.2f m)' % (TAG, DEG, worst[0] * 100, worst[1]))
sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = 400; sc.render.resolution_y = 400
sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'SINGLE'; sc.display.shading.single_color = (.8, .78, .75); sc.display.shading.show_cavity = True; sc.display.shading.cavity_type = 'BOTH'; sc.world = bpy.data.worlds.new('w'); sc.world.color = (.84, .86, .9)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = .85
c = mw @ arm.pose.bones['mixamorig_Spine'].head
for v, ang in (('front', 0), ('q34', 40), ('side', 90), ('back', 180)):
    r = math.radians(ang); cam.location = (c.x + 6 * math.sin(r), c.y - 6 * math.cos(r), c.z); cam.rotation_euler = (math.pi / 2, 0, r)
    sc.render.filepath = os.path.join(OUT, '%s_%s.png' % (TAG, v)); bpy.ops.render.render(write_still=True)
