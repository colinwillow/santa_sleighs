# Fist test (docs/NEW_CHARACTER.md step 2), lane D (bpy 5.x):   bl/bin/python rig_elf_fist.py joints.glb out.jpg [label]
# Bind pose; every finger joint curled 80 deg toward the palm (the thumb 40), both hands, four views each: back / palm / thumb side /
# pinky side. Also prints the vertices dominated by each finger bone (none may be 0). Palm side = the fist frame's n (fistFrames).
import bpy, sys, math, os, tempfile
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
SRC, OUT = a[0], a[1]; LABEL = a[2] if len(a) > 2 else ''
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; mw = arm.matrix_world; pb = arm.pose.bones; B = arm.data.bones
arm.animation_data_clear()
for b in arm.pose.bones: b.matrix_basis = Matrix()
mesh = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
gi = {g.index: g.name for g in mesh.vertex_groups}; cnt = {}
for v in mesh.data.vertices:
    if v.groups: n = gi[max(v.groups, key=lambda g: g.weight).group]; cnt[n] = cnt.get(n, 0) + 1
F = ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')
for S in ('Left', 'Right'):
    print('FIST verts %s: palm %d, %s' % (S, cnt.get('mixamorig_%sHand' % S, 0), ', '.join(
        '%s %s' % (f, ' / '.join(str(cnt.get('mixamorig_%sHand%s%d' % (S, f, i), 0)) for i in (1, 2, 3))) for f in F)))
P = lambda n: mw @ B[n].head_local
def normal(S):
    h, i1, m1, k1 = (P('mixamorig_%s%s' % (S, n)) for n in ('Hand', 'HandIndex1', 'HandMiddle1', 'HandPinky1'))
    x = (m1 - h).normalized(); n = x.cross(k1 - i1)
    if S == 'Left': n = -n
    return (n - x * n.dot(x)).normalized(), x
for S in ('Left', 'Right'):
    n, x = normal(S)
    for f in F:
        ang = math.radians(40 if f == 'Thumb' else 80)
        for i in (1, 2, 3):
            nm = 'mixamorig_%sHand%s%d' % (S, f, i)
            if nm not in pb: continue
            bpy.context.view_layer.update()
            M = mw @ pb[nm].matrix; hd = M.translation.copy()
            ch = [c for c in pb[nm].children]; tip = (mw @ ch[0].head) if ch else (mw @ pb[nm].tail)
            d = (tip - hd).normalized(); ax = d.cross(n)
            if ax.length < 1e-6: continue
            R = Matrix.Rotation(ang, 4, ax.normalized())
            pb[nm].matrix = mw.inverted() @ (Matrix.Translation(hd) @ R @ Matrix.Translation(-hd) @ M)
bpy.context.view_layer.update()
sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = 320; sc.render.resolution_y = 320
sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'
sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.82, 0.84, 0.9)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
tmp = tempfile.mkdtemp(); tiles = []
for S in ('Left', 'Right'):
    n, x = normal(S); h = mw @ pb['mixamorig_%sHand' % S].head; m1 = mw @ pb['mixamorig_%sHandMiddle1' % S].head
    L = (m1 - h).length; side = x.cross(n).normalized()
    pts = [mw @ b.head for b in pb if b.name.startswith('mixamorig_%sHand' % S)]; c = sum(pts, Vector()) / len(pts)
    cam.data.ortho_scale = L * 3.2; cam.data.clip_start = 1 - L * 2.5; cam.data.clip_end = 1 + L * 2.5
    for k, d in enumerate((-n, n, side, -side)):
        cam.location = c - d * 1.0
        cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        p = os.path.join(tmp, '%s%d.png' % (S, k)); sc.render.filepath = p; bpy.ops.render.render(write_still=True); tiles.append(p)
from PIL import Image, ImageDraw
w = 320; I = Image.new('RGB', (w * 4, w * 2 + 26), (30, 30, 36)); dr = ImageDraw.Draw(I)
for i, p in enumerate(tiles): I.paste(Image.open(p).convert('RGB'), ((i % 4) * w, 26 + (i // 4) * w))
dr.text((6, 7), LABEL + ' FIST TEST: every finger joint 80 deg toward the palm (thumb 40). Top LEFT hand, bottom RIGHT: back / palm / thumb side / pinky side (a slab round each hand)', fill=(255, 255, 255))
I.save(OUT, quality=88); print('FIST', OUT)
