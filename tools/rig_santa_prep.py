# v1's santa_tough_rig.glb -> what blender-addons/pipeline/bake.py expects (bpy 5.x):
#   bl/bin/python rig_santa_prep.py in_plain.glb out.glb [height=1.75]
# in_plain.glb = the v1 rig with Draco + WebP undone (gltf-transform copy + png; pip bpy has no Draco).
# His rig's bone AXES are not along the bones (the arms' axes lie flat while the A-pose arms hang ~17 deg down; the neck 40 deg off),
# so Blender's default import points the tails the wrong way and bake.py's rest alignment (tail directions) would carry the
# A-pose offset into every clip (v1 lesson 1). The FORTUNE import points every tail at its child; the mesh and every joint
# position stay exactly where they were. Cyanide re-seats weapon_root_* from the hand + finger joints at load (GUN MOUNT
# STANDARD), so the mounts' own axes do not matter; the mount and hat bones are kept, weighted as before.
# The ARP dummy Icosphere goes; the whole character is scaled to HEIGHT metres (feet to hat top) with transforms applied.
import bpy, sys
A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
H = float(A[2]) if len(A) > 2 else 1.75
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=A[0], bone_heuristic='FORTUNE')
for o in [o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.vertices) < 100]:
    bpy.data.objects.remove(o)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
zs = [(o.matrix_world @ v.co).z for o in meshes for v in o.data.vertices]
k = H / (max(zs) - min(zs))
arm.scale = [s * k for s in arm.scale]
arm.location = arm.location * k
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = arm
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
bpy.context.view_layer.update()
zs = [(o.matrix_world @ v.co).z for o in meshes for v in o.data.vertices]
head = arm.matrix_world @ arm.data.bones['mixamorig_Head'].head_local
print('PREP scale x%.4f -> %.3f m tall (feet %.3f), head joint at %.3f m' % (k, max(zs) - min(zs), min(zs), head.z))
bpy.ops.export_scene.gltf(filepath=A[1], export_image_format='AUTO', export_animations=False)
