# Sleigh check renders (bpy 5.x):   bl/bin/python rig_sleigh_check.py sleigh_plain.glb santa_plain.glb elf_plain.glb outdir
# (inputs WITHOUT Draco). Two strips: <outdir>/views.jpg (his texture; Santa on the ground by mount_R, the red elf by mount_L,
# both in their calm clip, for scale) and <outdir>/nodes.jpg (each node a flat colour + every empty as a marker; legend on the image).
import bpy, sys, math, os, tempfile
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
SL, SA, EL, OUT = a[:4]; os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
def load(p):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=p); return [o for o in bpy.data.objects if o not in before]
sl = load(SL); E = {o.name: o for o in sl if o.type == 'EMPTY'}
def place(objs, at, yaw=0):
    arm = next(o for o in objs if o.type == 'ARMATURE'); top = [o for o in objs if o.parent is None]
    g = bpy.data.objects.new('g', None); bpy.context.scene.collection.objects.link(g)
    for o in top: o.parent = g
    g.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(yaw, 4, 'Z')
    act = bpy.data.actions.get('calm')
    if act and arm.animation_data:
        arm.animation_data.action = act
        if act.slots: arm.animation_data.action_slot = act.slots[0]
    return objs
chars = place(load(SA), E['mount_R'].matrix_world.translation + Vector((-.6, 0, 0)), 0) + \
        place(load(EL), E['mount_L'].matrix_world.translation + Vector((.5, 0, 0)), 0)
bpy.context.scene.frame_set(10)
sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = 640; sc.render.resolution_y = 480
sc.display.shading.light = 'STUDIO'; sc.world = bpy.data.worlds.new('w'); sc.world.color = (.82, .84, .9)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 6.6
COL = {'body': (.75, .72, .66), 'booster_L_mesh': (.2, .45, 1), 'booster_R_mesh': (1, .25, .2), 'sack': (.95, .8, .1), 'runner_L': (.3, .8, .9), 'runner_R': (.9, .4, .8)}
MK = {'seat_santa': (1, 0, 0), 'seat_elf': (0, .8, 0), 'sack_rider': (1, .6, 0), 'reins_L': (.6, 0, 1), 'reins_R': (.6, 0, 1), 'peg_L': (0, .3, .2), 'peg_R': (0, .3, .2),
      'mount_L': (0, 0, 0), 'mount_R': (0, 0, 0), 'drop': (1, 1, 0), 'hitch_L': (0, 1, 1), 'hitch_R': (0, 1, 1), 'hitch_C': (0, 1, 1), 'flame_L': (1, .5, 0), 'flame_R': (1, .5, 0),
      'booster_L': (0, 0, 1), 'booster_R': (1, 0, 0)}
marks = []
for n, c in MK.items():
    if n not in E: continue
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.09, location=E[n].matrix_world.translation); m = bpy.context.active_object; m.color = (*c, 1); m.hide_render = True; marks.append(m)
d = E['deck']; bpy.ops.mesh.primitive_cube_add(size=2); dk = bpy.context.active_object; dk.matrix_world = d.matrix_world; dk.display_type = 'WIRE'; dk.color = (0, .6, 0, 1); dk.hide_render = True; marks.append(dk)
c0 = Vector((0, 0, 1.3))
VIEWS = [('3/4 FRONT', 35, 22), ('SIDE (from its left)', 90, 0), ('TOP (nose down)', 0, 89), ('3/4 BACK', -145, 22)]
def shoot(tag):
    out = []
    for k, (lab, az, el) in enumerate(VIEWS):
        t, e = math.radians(az), math.radians(el); dv = Vector((math.sin(t) * math.cos(e), -math.cos(t) * math.cos(e), math.sin(e)))
        cam.location = c0 + dv * 30; cam.rotation_euler = (-dv).to_track_quat('-Z', 'Y').to_euler()
        p = os.path.join(tempfile.gettempdir(), '%s%d.png' % (tag, k)); sc.render.filepath = p; bpy.ops.render.render(write_still=True); out.append((lab, p))
    return out
sc.display.shading.color_type = 'TEXTURE'; v1 = shoot('t')
for o in chars: o.hide_render = True
for o in sl:
    if o.type == 'MESH': o.color = (*COL.get(o.name, (.5, .5, .5)), 1)
for m in marks: m.hide_render = False
dk.hide_render = False
sc.display.shading.color_type = 'OBJECT'; v2 = shoot('n')
from PIL import Image, ImageDraw
def strip(v, name, title, legend=None):
    I = Image.new('RGB', (1280, 990 + (60 if legend else 0)), (30, 30, 36)); d = ImageDraw.Draw(I); d.text((8, 8), title, fill=(255, 255, 255))
    for i, (lab, p) in enumerate(v): x, y = (i % 2) * 640, 30 + (i // 2) * 480; I.paste(Image.open(p).convert('RGB'), (x, y)); d.text((x + 6, y + 4), lab, fill=(20, 20, 20))
    if legend:
        x, y = 8, 996
        for n, c in legend:
            d.rectangle((x, y, x + 12, y + 12), fill=tuple(int(v * 255) for v in c)); d.text((x + 16, y), n, fill=(230, 230, 230)); x += 150
            if x > 1180: x, y = 8, y + 22
    I.save(os.path.join(OUT, name), quality=88)
strip(v1, 'views.jpg', "THE SLEIGH (his sleigh_01, 5.25 m) -- No-coat Santa (1.75 m) by its right side, the red elf (1.575 m) by its left. Nose = +Z, +X = its left")
strip(v2, 'nodes.jpg', 'THE SLEIGH -- nodes by colour (body / boosters / sack / runners) + its empties as dots', [(n, c) for n, c in list(COL.items()) + list(MK.items()) if not n.endswith('_R') or n in COL])
print('[SCHECK] views.jpg nodes.jpg ->', OUT)
