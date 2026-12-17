# Waist twist check (bpy 5.x):   bl/bin/python rig_elf_twist.py before.glb after.glb out.png [label]
# The game's upper-body aim layer turns Spine..Spine2 against the legs. Each glb is posed: rest, then Spine, Spine1, Spine2 each
# turned 15 deg about the vertical (45 deg in all, legs + hips still) and bent 10 deg forward (the aim lean). Front, 3/4 and side
# views, BEFORE (top row) vs AFTER (bottom row) the torso weights; a pinch shows as a waist ring wrung thin.
import bpy, sys, math, os
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
FILES, OUT = a[:2], a[2]; LABEL = a[3] if len(a) > 3 else ''
import tempfile; tmp = tempfile.mkdtemp()
tiles = []
for fi, f in enumerate(FILES):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f)
    arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    pb = arm.pose.bones
    for n in ('mixamorig_Spine', 'mixamorig_Spine1', 'mixamorig_Spine2'):
        bpy.context.view_layer.update()
        M = arm.matrix_world @ pb[n].matrix; hd = M.translation.copy()
        R = Matrix.Rotation(math.radians(30), 4, 'Z') @ Matrix.Rotation(math.radians(10 / 3), 4, 'X')
        W = Matrix.Translation(hd) @ R @ Matrix.Translation(-hd) @ M
        pb[n].matrix = arm.matrix_world.inverted() @ W
    bpy.context.view_layer.update()
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = 360; sc.render.resolution_y = 480
    sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'
    sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.82, 0.84, 0.9)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'
    dg = bpy.context.evaluated_depsgraph_get()
    P = []
    for o in meshes:
        ev = o.evaluated_get(dg); m = ev.to_mesh(); P += [ev.matrix_world @ v.co for v in m.vertices]; ev.to_mesh_clear()
    lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)])
    hz = (arm.matrix_world @ pb['mixamorig_Hips'].head).z; nz = (arm.matrix_world @ pb['mixamorig_Neck'].head).z
    mid = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, (hz + nz) / 2))
    cam.data.ortho_scale = (nz - hz) * 3.2
    row = []
    for k, ang in enumerate((0, 45, 90)):
        t = math.radians(ang); d = Vector((math.sin(t) * 10, -math.cos(t) * 10, 0))
        cam.location = mid + d; cam.rotation_euler = (math.pi / 2, 0, t)
        p = os.path.join(tmp, '%d_%d.png' % (fi, k)); sc.render.filepath = p; bpy.ops.render.render(write_still=True); row.append(p)
    tiles.append(row)
from PIL import Image, ImageDraw
ims = [[Image.open(p).convert('RGB') for p in r] for r in tiles]; w, h = ims[0][0].size
S = Image.new('RGB', (w * 3, h * 2 + 28), (30, 30, 36)); d = ImageDraw.Draw(S)
for r, row in enumerate(ims):
    for c, im in enumerate(row): S.paste(im, (c * w, 28 + r * h))
    d.rectangle((0, 28 + r * h, 330, 46 + r * h), fill=(0, 0, 0)); d.text((6, 32 + r * h), ('BEFORE rig_elf_torso (v1 + lane B hand/waist pass)', 'AFTER rig_elf_torso')[r], fill=(255, 220, 80))
d.text((6, 8), LABEL + '  upper body turned 90 deg against the legs (30 per spine bone) + 10 deg lean: front / 3-4 / side', fill=(255, 255, 255))
S.save(OUT, quality=88); print('TWIST', OUT)
