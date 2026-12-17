# The MILK JUG grenade prop, cut from No-coat Santa's own mesh (his body file is not changed). bpy 5.x:
#   bl/bin/python rig_santa_jug.py santa_rig.glb out_plain.glb [which=0]
# His belt carries three cow-face milk bottles on his RIGHT hip, each a loose part of the body mesh (weighted to RightUpLeg). This copies one
# (which = 0 / 1 / 2, largest first; 0 is the most intact) into its own object, stands it up (its long axis -> +Y in glTF, the cap up), puts
# the ORIGIN at the neck (a Molotov is held by the neck: the middle of the bottle's top 25 %), bakes its own 256 px texture on a compact UV
# layout, and adds the two grip points of docs/WEAPON_JOINTS.md: `grip` = the origin, `grip_tip` = 6 cm down
# the bottle's axis (toward the base, the butt of the "handle"). One mesh, one material = one draw. Prints each bottle's rest-pose box
# (glTF metres, model space, as the game loads him) for SANTA.md.
import bpy, bmesh, sys, os, math
from collections import defaultdict
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
SRC, OUT = a[0], a[1]; WHICH = int(a[2]) if len(a) > 2 else 0
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
mesh = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices)); me = mesh.data
gi = {g.index: g.name for g in mesh.vertex_groups}
# loose parts (seam duplicates joined by position)
par = list(range(len(me.vertices)))
def f(x):
    while par[x] != x: par[x] = par[par[x]]; x = par[x]
    return x
for e in me.edges: par[f(e.vertices[0])] = f(e.vertices[1])
seen = {}
for v in me.vertices:
    k = (round(v.co.x, 4), round(v.co.y, 4), round(v.co.z, 4))
    if k in seen: par[f(v.index)] = f(seen[k])
    else: seen[k] = v.index
comp = defaultdict(list)
for v in me.vertices: comp[f(v.index)].append(v.index)
def dom(vs):
    d = defaultdict(float)
    for i in vs:
        for g in me.vertices[i].groups: d[gi[g.group]] += g.weight
    return max(d, key=d.get) if d else ''
jugs = sorted([vs for vs in comp.values() if 150 < len(vs) < 400 and dom(vs) == 'mixamorig_RightUpLeg'], key=len, reverse=True)
print('[JUG] belt bottles found:', len(jugs))
toG = lambda p: (round(p.x, 3), round(p.z, 3), round(-p.y, 3))
for k, vs in enumerate(jugs):
    P = [mesh.matrix_world @ me.vertices[i].co for i in vs]
    lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)])
    print('[JUG] bottle %d: %d verts, rest box (glTF m) min %s max %s' % (k, len(vs), toG(Vector((lo.x, hi.y, lo.z))), toG(Vector((hi.x, lo.y, hi.z)))))
keep = set(jugs[WHICH])
# a standalone copy: no armature, no other vertices
bpy.ops.object.select_all(action='DESELECT'); mesh.select_set(True); bpy.context.view_layer.objects.active = mesh
bpy.ops.object.duplicate(); jug = bpy.context.active_object; jug.name = 'milk_jug'; jug.data.name = 'milk_jug'
for m in list(jug.modifiers): jug.modifiers.remove(m)
jug.parent = None; jug.matrix_world = mesh.matrix_world.copy()
bm = bmesh.new(); bm.from_mesh(jug.data); bm.verts.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index not in keep], context='VERTS'); bm.to_mesh(jug.data); bm.free()
jug.vertex_groups.clear()
for o in [o for o in bpy.data.objects if o is not jug]: bpy.data.objects.remove(o)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
P = [v.co.copy() for v in jug.data.vertices]; c = sum(P, Vector()) / len(P)
# the long axis (power iteration on the covariance), the cap end = where the rest pose has it higher
C = Matrix(((0,) * 3,) * 3)
for p in P:
    d = p - c
    for i in range(3):
        for j in range(3): C[i][j] += d[i] * d[j]
ax = Vector((0, 0, 1))
for _ in range(50): ax = (C @ ax).normalized()
if ax.z < 0: ax = -ax
t = [(p - c).dot(ax) for p in P]; t0, t1 = min(t), max(t); L = t1 - t0
neck = [p for p, s in zip(P, t) if s > t1 - .25 * L]; grip = sum(neck, Vector()) / len(neck)
grip = c + ax * (grip - c).dot(ax)                                   # on the axis
R = ax.rotation_difference(Vector((0, 0, 1))).to_matrix().to_4x4()   # axis -> Blender +Z (= glTF +Y)
jug.data.transform(R @ Matrix.Translation(-grip))
# its own texture: his Tripo UVs scatter the bottle's islands over the whole atlas, so it gets a COMPACT layout of its own (Smart UV
# Project) and his texture is baked onto a TEX x TEX map through it (Cycles, emission bake: old UVs -> atlas colour -> new UVs)
TEX = 256
me2 = jug.data; old = me2.uv_layers.active; old.name = 'tripo'; new = me2.uv_layers.new(name='jug'); me2.uv_layers.active = new
bpy.context.view_layer.objects.active = jug; jug.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.03); bpy.ops.object.mode_set(mode='OBJECT')
mat = me2.materials[0]; src_img = next(n.image for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)
m2 = bpy.data.materials.new('milk_jug'); m2.use_nodes = True; nt = m2.node_tree; nt.nodes.clear()
uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'tripo'
src = nt.nodes.new('ShaderNodeTexImage'); src.image = src_img; nt.links.new(uvn.outputs['UV'], src.inputs['Vector'])
em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(src.outputs['Color'], em.inputs['Color'])
outn = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs['Emission'], outn.inputs['Surface'])
crop = bpy.data.images.new('milk_jug', TEX, TEX); tgt = nt.nodes.new('ShaderNodeTexImage'); tgt.image = crop
uvj = nt.nodes.new('ShaderNodeUVMap'); uvj.uv_map = 'jug'; nt.links.new(uvj.outputs['UV'], tgt.inputs['Vector'])
nt.nodes.active = tgt; me2.materials.clear(); me2.materials.append(m2)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 4
bpy.ops.object.bake(type='EMIT', margin=4, uv_layer='jug')
crop.pack()
# the shipped material: the baked map on the compact UVs only
nt.nodes.clear(); bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled'); outn = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(bsdf.outputs['BSDF'], outn.inputs['Surface'])
tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = crop; nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .6
me2.uv_layers.remove(me2.uv_layers['tripo']); cw = ch = TEX
# the grip points (docs/WEAPON_JOINTS.md): grip at the origin, grip_tip 6 cm down the axis
g = bpy.data.objects.new('grip', None); bpy.context.scene.collection.objects.link(g); g.parent = jug
gt = bpy.data.objects.new('grip_tip', None); bpy.context.scene.collection.objects.link(gt); gt.parent = jug; gt.location = (0, 0, -.06)
bb = [v.co for v in jug.data.vertices]
print('[JUG] prop: %d verts, %d faces, %.3f m tall (axis), %d x %d px texture, grip at the neck, grip_tip 6 cm down'
      % (len(jug.data.vertices), len(jug.data.polygons), max(v.z for v in bb) - min(v.z for v in bb), cw, ch))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT, use_selection=True, export_image_format='AUTO', export_animations=False, export_skins=False)
