# Santa's GATLING in Cyanide's gun format (bpy 5.x):   bl/bin/python rig_gatling.py guns_rigged_plain.glb out_plain.glb [length=1.35]
# Source: the `gatling` in v1/models/weapons/guns_rigged.glb (his guns_01.glb never edited), Draco + WebP undone first. Out (glTF axes):
#  - barrel down -X, top up +Y (docs/WEAPON_JOINTS.md: "his guns point the barrel down -X"), LENGTH metres muzzle to back end (rifle .96, rpg 1.0);
#  - the body mesh `gatling` (origin = the right-hand grip) + the spinning cluster `barrels` as its own child node, its origin ON the spin axis
#    (the cluster's centre line), so `barrels.rotation.x += w*dt` spins it in place (the axis is the node's local X = the barrel line);
#  - empties: `grip` + `grip_tip` = the RIGHT (trigger) hand's handle line on the rear post of the top handle (a spade grip: the post's own axis,
#    grip at its middle, grip_tip 6 cm down it toward the back); `grip_l` + `grip_l_tip` = the SUPPORT hand on the top carry bar (the bar's
#    middle, 6 cm along it toward the back); `muzzle` (the barrel tips, ON the spin axis) and `eject` (casings, v1's, under the body by the belt).
# Two meshes, one material = 2 draws.
import bpy, sys, math
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
SRC, OUT = a[0], a[1]; LENGTH = float(a[2]) if len(a) > 2 else 1.35
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
root = bpy.data.objects['gatling']; keep = [root] + list(root.children_recursive)
for o in [o for o in bpy.data.objects if o not in keep]: bpy.data.objects.remove(o)
body = root; barrels = next(o for o in keep if o.name.startswith('barrels'))
sock = {o.name.split('.')[0]: o.matrix_world.translation.copy() for o in keep if o.type == 'EMPTY'}
for o in keep: o.matrix_world = o.matrix_world.copy()   # freeze
bpy.context.view_layer.update()
BW = lambda o: [o.matrix_world @ v.co for v in o.data.vertices]
PB, PR = BW(body), BW(barrels)
def pca(S):
    c = sum(S, Vector()) / len(S); C = Matrix(((0,) * 3,) * 3)
    for p in S:
        d = p - c
        for i in range(3):
            for j in range(3): C[i][j] += d[i] * d[j]
    ax = Vector((0, 0, 1))
    for _ in range(60): ax = (C @ ax).normalized()
    return c, ax
# source frame (Blender coords of the v1 file): barrel toward -Y, top +Z
post_c, post_ax = pca([p for p in PB if p.y > -.07 and p.z > .07 and abs(p.x) < .035])
bar_c, bar_ax = pca([p for p in PB if -.2 < p.y < -.08 and p.z > .12 and abs(p.x) < .035])
if post_ax.z < 0: post_ax = -post_ax          # up the post
if bar_ax.y < 0: bar_ax = -bar_ax             # toward the back
spin_c = Vector(((min(p.x for p in PR) + max(p.x for p in PR)) / 2, 0, (min(p.z for p in PR) + max(p.z for p in PR)) / 2))
ys = [p.y for p in PB + PR]; L0 = max(ys) - min(ys); k = LENGTH / L0
# out frame: scale k, turn -90 deg about Z (source -Y -> -X), the right grip at the origin
T = Matrix.Scale(k, 4) @ Matrix.Rotation(-math.pi / 2, 4, 'Z') @ Matrix.Translation(-post_c)
Tr = Matrix.Rotation(-math.pi / 2, 4, 'Z')
for o in (body, barrels):
    o.parent = None
    o.data.transform(o.matrix_world); o.matrix_world = Matrix()
    o.data.transform(T)
spin = T @ spin_c; spin.x = 0
spin_o = Vector((sum(v.co.x for v in barrels.data.vertices) / len(barrels.data.vertices), spin.y, spin.z))
barrels.data.transform(Matrix.Translation(-spin_o)); barrels.location = spin_o
for o in [o for o in keep if o.type == 'EMPTY']: bpy.data.objects.remove(o)
barrels.parent = body; barrels.matrix_parent_inverse = Matrix(); barrels.location = spin_o; barrels.name = 'barrels'; body.name = 'gatling'
def empty(n, p):
    e = bpy.data.objects.new(n, None); bpy.context.scene.collection.objects.link(e); e.parent = body; e.location = p; e.empty_display_size = .02; return e
down_post = (Tr @ -post_ax.to_4d()).to_3d().normalized(); back_bar = (Tr @ bar_ax.to_4d()).to_3d().normalized()
empty('grip', Vector()); empty('grip_tip', down_post * .06)
gl = T @ bar_c; empty('grip_l', gl); empty('grip_l_tip', gl + back_bar * .06)
mz = Vector((barrels.location.x + min(v.co.x for v in barrels.data.vertices), barrels.location.y, barrels.location.z)); empty('muzzle', mz); empty('eject', T @ sock['eject'])
bb = [v.co for v in body.data.vertices] + [barrels.location + v.co for v in barrels.data.vertices]
r3 = lambda v: tuple(round(x, 3) for x in v)
toG = lambda v: (round(v.x, 3), round(v.z, 3), round(-v.y, 3))   # Blender -> glTF axes, for the notes
print('[GAT] length %.3f m (x%.3f), box glTF min %s max %s' % (LENGTH, k, toG(Vector([min(p[i] for p in bb) for i in range(3)])), toG(Vector([max(p[i] for p in bb) for i in range(3)]))))
for e in [o for o in bpy.data.objects if o.type == 'EMPTY']: print('[GAT] %-10s glTF %s' % (e.name, toG(e.location)))
print('[GAT] barrels node glTF %s, spins about its local X (the barrel line); %d + %d verts' % (toG(barrels.location), len(body.data.vertices), len(barrels.data.vertices)))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT, use_selection=True, export_image_format='AUTO', export_animations=False)
