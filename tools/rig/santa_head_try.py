# Colin's new head (models/raw/santa_head.glb) tried on santa3_rig.glb: xvfb-run -a blender -b --factory-startup --python tools/rig/santa_head_try.py -- .52,.46,.45,.695,1.545,.065,.13,.30  (scale x y z, eye height there and here, back, longer beard, beard forwards)
import bpy,bmesh,sys,math,numpy as np
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath='models/characters/santa3_rig.glb')
me=max((o for o in bpy.data.objects if o.type=='MESH'),key=lambda o:len(o.data.vertices))
for o in list(bpy.data.objects):
    if o.type=='MESH' and o is not me: bpy.data.objects.remove(o)
im=next(i for i in bpy.data.images if i.size[0]>500);N=im.size[0];T=np.array(im.pixels[:],dtype=np.float32).reshape(N,N,4)[...,:3]
D=me.data;uv=D.uv_layers.active.data;hi=me.vertex_groups['mixamorig_Head'].index;hats=[g.index for g in me.vertex_groups if g.name.startswith('hat')]
hw=np.array([sum(g.weight for g in v.groups if g.group==hi) for v in D.vertices]);hat=np.array([sum(g.weight for g in v.groups if g.group in hats) for v in D.vertices])
M=me.matrix_world;P=np.array([tuple(M@v.co) for v in D.vertices]);kill=[]
for f in D.polygons:
    v=list(f.vertices);q=P[v].mean(0)
    if hw[v].mean()<.6 or hat[v].max()>.05 or q[2]<1.40: continue
    u=np.mean([uv[l].uv for l in f.loop_indices],0);c=T[int(u[1]*N)%N,int(u[0]*N)%N]
    red=c[0]>2.2*c[1] and c[0]-c[1]>.25;brown=c.sum()<1.05
    if q[2]>1.60 or red or brown: continue
    kill.append(f.index)
print('KILL',len(kill));bm=bmesh.new();bm.from_mesh(D);bm.faces.ensure_lookup_table();bmesh.ops.delete(bm,geom=[bm.faces[i] for i in kill],context='FACES_ONLY');bm.to_mesh(D);bm.free()
bpy.ops.import_scene.gltf(filepath='models/raw/santa_head.glb');h=next(o for o in bpy.data.objects if o.type=='MESH' and o is not me);Q=[h.matrix_world@v.co for v in h.data.vertices]
h.parent=None;h.matrix_world.identity()
SX,SY,SZ,EY,EZ,CY,LEN,FWD=[float(x) for x in sys.argv[sys.argv.index('--')+1].split(',')]
for v,q in zip(h.data.vertices,Q):
    z=q.z-EY;x,y=q.x*SX,q.y*SY+CY;dn=max(0,.46-q.z)/.46
    v.co=(x*(1+.12*dn),y-FWD*dn**1.2,EZ+z*SZ-LEN*dn**1.1)
s=bpy.context.scene;s.render.engine='BLENDER_WORKBENCH';s.display.shading.light='FLAT';s.display.shading.color_type='TEXTURE';s.view_settings.view_transform='Standard';w=bpy.data.worlds.new('w');s.world=w;s.display.shading.background_type='VIEWPORT';s.display.shading.background_color=(.12,.2,.2)
c=bpy.data.cameras.new('c');c.type='ORTHO';o=bpy.data.objects.new('c',c);s.collection.objects.link(o);s.camera=o;s.render.resolution_x=520;s.render.resolution_y=560
for n,a,cz,sz in(('a',0,1.42,.95),('b',40,1.42,.95),('c',90,1.42,.95),('d',0,.88,1.9)):
    a=math.radians(a);o.location=Vector((math.sin(a),-math.cos(a),0))*6+Vector((0,0,cz));o.rotation_euler=(math.pi/2,0,a);c.ortho_scale=sz;s.render.filepath='/tmp/m_'+n+'.png';bpy.ops.render.render(write_still=True)
