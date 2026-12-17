# THE SLEIGH, game-ready (bpy 5.x):   bl/bin/python rig_sleigh.py plain.glb out.glb [length_m=5.25]
# plain.glb = his v1/models/sleighs/sleigh_01.glb (133 Tripo parts, one texture) with Draco + WebP undone (his file is never edited).
# Frame = Cyanide's jet (05q_jet.js): +Z = nose, +X = its LEFT, +Y = up. The model already faces that way. Origin = the middle of its
# footprint, the runners' undersides on y = 0 (parked on the ground). Scaled to LENGTH m nose to tail: v1 showed it at 6 m beside a 2.0 m
# Santa, ours is 1.75 m in the file, so 6 x 1.75 / 2 = 5.25 m.
# Nodes (each its own mesh; the rest is ONE merged body):
#   sleigh > body                      everything that doesn't move
#          > booster_L / booster_R     PIVOTS (empties) at each rocket's centre -- swivel them like the jet's pods (rotate about X);
#              > booster_L_mesh ...     the rocket + its fins
#              > flame_L / flame_R      at the nozzle mouth, flame out along -Z
#          > sack                       the present sack + parcels on the back (can sway / be shot open)
#          > runner_L / runner_R        the two runners + their struts
#          > empties: seat_santa, seat_elf, sack_rider, reins_L, reins_R, peg_L, peg_R, mount_L, mount_R, drop, hitch_L, hitch_R,
#            hitch_C, deck (a box: position = centre, scale = HALF sizes: the cabin floor, dash to sack), centre (the hull's middle)
# BREAKING (v1 sleighmodel.js): every mesh keeps his 133 parts apart by a PART ID in its second UV set (TEXCOORD_1.x = id + .5, floor it);
# the node's extras.parts lists each id: { id, name, kind, hp, c: centre, r: radius } in the sleigh's frame (metres, three.js axes).
import bpy, bmesh, sys, json, math
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
LEN = float(a[2]) if len(a) > 2 else 5.25
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
ms = [o for o in bpy.data.objects if o.type == 'MESH']
for o in ms:   # bake every transform into the mesh, unparent
    o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix()
for o in [o for o in bpy.data.objects if o.type != 'MESH']: bpy.data.objects.remove(o)
def box(o):
    P = [v.co for v in o.data.vertices]
    lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)]); return lo, hi
allP = [v.co for o in ms for v in o.data.vertices]
lo = Vector([min(p[i] for p in allP) for i in range(3)]); hi = Vector([max(p[i] for p in allP) for i in range(3)])
k = LEN / (hi.y - lo.y); off = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
for o in ms: o.data.transform(Matrix.Scale(k, 4) @ Matrix.Translation(-off))
B = {o.name: box(o) for o in ms}
# Blender (Z up, -Y = nose) -> three.js (Y up, +Z = nose):  (x, y, z) -> (x, z, -y)
tj = lambda v: [round(v.x, 4), round(v.z, 4), round(-v.y, 4)]
H = (hi.z - lo.z) * k; W = (hi.x - lo.x) * k
# ---- classify (sizes in units of the length, as v1 did)
def kind(n):
    l, h = B[n]; c = (l + h) / 2 / LEN; s = (h - l) / LEN
    if n == 'tripo_part_0': return 'hull'
    if abs(c.x) > .2 and c.y > .12: return 'booster_L' if c.x > 0 else 'booster_R'
    if abs(c.x) < .2 and c.y > .12 and c.z * LEN > .55 * H: return 'sack'
    if c.z * LEN < .17 * H and abs(c.x) > .08: return 'runner_L' if c.x > 0 else 'runner_R'
    return 'body'
groups = {}
for o in ms: groups.setdefault(kind(o.name), []).append(o)
print('[SLEIGH] %.2f m long, %.2f m wide, %.2f m tall (x%.3f); groups %s' % (LEN, W, H, k, {g: len(v) for g, v in groups.items()}))
# ---- part ids (TEXCOORD_1) + the part table
order = sorted(ms, key=lambda o: int(o.name.split('_')[-1]) if o.name.split('_')[-1].isdigit() else 999)
table = {}
for pid, o in enumerate(order):
    me = o.data; uv = me.uv_layers.new(name='part')
    for lp in me.loops: uv.data[lp.index].uv = (pid + .5, 0)
    l, h = B[o.name]; c = (l + h) / 2; r = (h - l).length / 2; tris = sum(len(p.vertices) - 2 for p in me.polygons)
    kd = kind(o.name); size = max(h - l) / LEN
    big = tris > 200 or size > .25; boosterBody = kd.startswith('booster') and (h.y - l.y) / LEN > .3
    hp = None if kd == 'hull' else 10 if boosterBody else 5 if big else 2
    table[o.name] = {'id': pid, 'name': o.name, 'kind': kd + ('_body' if boosterBody else ''), 'hp': hp, 'c': tj(c), 'r': round(r, 3)}
def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name; return o
root = bpy.data.objects.new('sleigh', None); bpy.context.scene.collection.objects.link(root)
def empty(name, p, par=root, scale=None):
    e = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(e); e.parent = par
    e.matrix_world = Matrix.Translation(p) @ (Matrix.Diagonal((*scale, 1)) if scale else Matrix()); e.empty_display_size = .15; return e
meshes = {}
for g, objs in groups.items():
    names = [o.name for o in objs]; o = join(objs, g if not g.startswith('booster') else g + '_mesh')
    o['parts'] = json.dumps([table[n] for n in sorted(names, key=lambda n: table[n]['id'])])
    meshes[g] = o
body = join([meshes.pop('body'), meshes.pop('hull')], 'body')
body['parts'] = json.dumps(sorted([t for t in table.values() if t['kind'] in ('body', 'hull')], key=lambda t: t['id']))
body.parent = root
for g in ('sack', 'runner_L', 'runner_R'):
    if g in meshes: meshes[g].parent = root
# boosters: a pivot at the rocket body's centre, the flame at its nozzle (the back end, +Y in Blender)
for s in ('L', 'R'):
    m = meshes.get('booster_' + s)
    if not m: print('[SLEIGH] no booster', s); continue
    bodyp = max((t for t in json.loads(m['parts']) if t['kind'].endswith('_body')), key=lambda t: t['r'], default=None)
    l, h = B[bodyp['name']]
    c = (l + h) / 2; piv = empty('booster_' + s, c); m.parent = piv; m.matrix_parent_inverse = piv.matrix_world.inverted()
    empty('flame_' + s, Vector((c.x, h.y, c.z)), piv)
# ---- the seat, floor, sack top: measured by rays down onto the body
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
def bvh(objs):
    V = []; F = []
    for o in objs:
        n = len(V); V += [o.matrix_world @ v.co for v in o.data.vertices]; F += [[n + i for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(V, F)
T_body = bvh([body]); T_all = bvh([body] + [o for o in meshes.values()])
def down(T, x, y, top=H + 1):
    h = T.ray_cast(Vector((x, y, top)), Vector((0, 0, -1))); return h[0]
L = LEN
# the bench: scan the cabin (front half) for the highest flat-ish surface near the middle -> the seat; the lowest = the floor
cab = [(x * W, y * L) for x in (-.12, -.06, 0, .06, .12) for y in (-.25, -.2, -.15, -.1, -.05, 0, .05)]
hits = [(p, down(T_body, *p)) for p in cab]; hits = [(p, q) for p, q in hits if q is not None]
zs = sorted(q.z for _, q in hits)
print('[SLEIGH] cabin heights m: ' + ' '.join('%.2f' % z for z in zs))
fl = zs[0]
# Santa's bench = the surface over y in the cabin that sits ~ seat height (.35-.65 of a person's leg ~ 0.45 m) above the floor
seatz = [q for p, q in hits if .25 < q.z - fl < .9]
sy = sum(q.y for q in seatz) / len(seatz) if seatz else -.05 * L; sz = sum(q.z for q in seatz) / len(seatz) if seatz else fl + .45
seat_x = .11 * W
hw = max(abs(v.co.x) for v in body.data.vertices if abs(v.co.y - sy) < .3)   # the hull's half width beside the bench
fy = sy - .45   # feet in front of the bench (toward the nose = -Y)
fz = down(T_body, 0, fy); fz = fz.z if fz else fl
empty('seat_santa', Vector((-seat_x, sy, sz))); empty('seat_elf', Vector((seat_x, sy, sz)))
for s, sx in (('L', 1), ('R', -1)):
    empty('reins_' + s, Vector((sx * .16, sy - .55, sz + .35)))
    empty('peg_' + s, Vector((sx * (seat_x * .8 + .05), fy, fz)))
    empty('mount_' + s, Vector((sx * (hw + .45), sy, 0)))
sk = meshes.get('sack')
if sk:
    sl, sh = box(sk); st = down(T_all, (sl.x + sh.x) / 2, (sl.y + sh.y) / 2); empty('sack_rider', Vector(((sl.x + sh.x) / 2, (sl.y + sh.y) / 2, (st.z if st else sh.z))))
under = min(v.co.z for v in body.data.vertices if abs(v.co.x) < .2 * W and abs(v.co.y) < .1 * L) if body else .3
empty('drop', Vector((0, .05 * L, max(.05, under - .05))))
ry = min(v.co.y for o in [meshes.get('runner_L'), meshes.get('runner_R'), body] if o for v in o.data.vertices)
for s, sx in (('L', 1), ('R', -1)):
    r = meshes.get('runner_' + s); rx = (box(r)[0].x + box(r)[1].x) / 2 if r else sx * .4 * W
    empty('hitch_' + s, Vector((rx, ry, .35)))
empty('hitch_C', Vector((0, ry - .1, .45)))
# the standing deck: the cabin floor, dash to sack, inside the side rails (the sack top is sack_rider)
d0 = sy - .9; d1 = box(sk)[0].y if sk else .2 * L   # from the dash to the sack's front edge
empty('deck', Vector((0, (d0 + d1) / 2, fl)), scale=(hw * .8, abs(d1 - d0) / 2, .05))
empty('centre', Vector((0, 0, H / 2)))
for o in list(meshes.values()) + [body]:
    if o.parent is None: o.parent = root
print('[SLEIGH] floor %.2f, bench %.2f m (y %.2f), feet %.2f, drop %.2f; tris body %d' % (fl, sz, sy, fz, under, sum(len(p.vertices) - 2 for p in body.data.polygons)))
for e in sorted([o for o in bpy.data.objects if o.type == 'EMPTY'], key=lambda o: o.name):
    print('[SLEIGH] node %-12s three.js %s' % (e.name, tj(e.matrix_world.translation)))
root['sleigh'] = json.dumps({'length': LEN, 'width': round(W, 3), 'height': round(H, 3), 'frame': '+Z nose, +X left, +Y up; origin = footprint middle, runners on y=0',
                             'santa': 1.75, 'parts': len(table)})
bpy.ops.export_scene.gltf(filepath=a[1], export_image_format='AUTO', export_extras=True, export_animations=False)
