import bpy,bmesh,numpy as np
from mathutils.bvhtree import BVHTree
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath='plain.glb')
o=[q for q in bpy.data.objects if q.type=='MESH'][0];mw=o.matrix_world.copy();o.parent=None;o.data.transform(mw);o.matrix_world.identity()
bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bm.faces.ensure_lookup_table();bm.verts.ensure_lookup_table()
# loose scraps
seen=set();small=[]
for v in bm.verts:
    if v in seen: continue
    st=[v];seen.add(v);c=[v]
    while st:
        for e in st.pop().link_edges:
            for w in e.verts:
                if w not in seen: seen.add(w);st.append(w);c.append(w)
    if len(c)<60: small+=c
bmesh.ops.delete(bm,geom=small,context='VERTS');bm.faces.ensure_lookup_table();bm.normal_update()
T=BVHTree.FromBMesh(bm);card=set()
for f in bm.faces:
    c=f.calc_center_median();n=f.normal;h=T.ray_cast(c-n*2e-4,-n)
    if h[0] is None or h[1].dot(-n)<0: card.add(f.index)

seed=min((f for f in bm.faces if f.index not in card),key=lambda f:(f.calc_center_median()-__import__('mathutils').Vector((0,-.40,.42))).length)
keep={seed};st=[seed]
while st:
    for e in st.pop().edges:
        if len(e.link_faces)>2:continue
        for g in e.link_faces:
            if g not in keep and g.index not in card: keep.add(g);st.append(g)
gone=[f for f in bm.faces if f not in keep];print('kept',len(keep),'cut',len(gone))
left=[f for f in gone if f.index not in card];print('cut without a mark',len(left),[tuple(round(q,2) for q in f.calc_center_median()) for f in left][:40])
bmesh.ops.delete(bm,geom=gone,context='FACES');bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
B=[e for e in bm.edges if e.is_boundary];print('holes edges',len(B),[tuple(round(q,2) for q in e.verts[0].co) for e in B][:30])
uv=bm.loops.layers.uv.active
if B:
    r=bmesh.ops.holes_fill(bm,edges=[e for e in B if e.verts[0].co.z>.05],sides=0)
    for f in r['faces']:
        nb=[g for e in f.edges for g in e.link_faces if g not in r['faces']]
        nb=max(nb,key=lambda g:g.calc_center_median().z) if nb else None
        if nb:
            m=sum((l[uv].uv for l in nb.loops),__import__('mathutils').Vector((0,0)))/len(nb.loops)
            for l in f.loops: l[uv].uv=m
    bmesh.ops.triangulate(bm,faces=r['faces']);print('filled',len(r['faces']))
bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);o.name='roger_head'
for p in o.data.polygons:p.use_smooth=True
print('triangles',len(o.data.polygons));bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath='/tmp/claude-0/s/765018263269/scratchpad/rhead/clean.blend')
import math,mathutils as M
sc=bpy.context.scene;sc.render.engine='BLENDER_WORKBENCH';sc.display.shading.light='FLAT';sc.display.shading.color_type='TEXTURE';sc.view_settings.view_transform='Standard';sc.render.resolution_x=sc.render.resolution_y=520;sc.render.film_transparent=True
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=1.2
k=0
R='/home/user/santa_sleighs/models/raw/'
for sx,sz in ((1,1),(1.16,.86)):
    o.scale=(sx,1.02,sz)
    for a,e in ((0,0),(35,5),(90,0),(180,0)):
        d=M.Vector((math.sin(math.radians(a))*math.cos(math.radians(e)),-math.cos(math.radians(a))*math.cos(math.radians(e)),math.sin(math.radians(e))));cam.location=M.Vector((0,0,.4*sz))+d*3;cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();sc.render.filepath=f'/tmp/claude-0/s/765018263269/scratchpad/rhead/d{k}.png';bpy.ops.render.render(write_still=True);k+=1

bpy.data.objects.remove(cam);o.scale=(1.16,1.02,.86);bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.transform_apply(scale=True)
bpy.ops.export_scene.gltf(filepath=R+'roger_head_clean.glb',export_format='GLB')
