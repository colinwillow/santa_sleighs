import bpy,sys,numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath='mail/mix_T.glb')
me=max((o for o in bpy.data.objects if o.type=='MESH'),key=lambda o:len(o.data.vertices));P=np.array([tuple(me.matrix_world@v.co) for v in me.data.vertices]);H=P[:,2].max()
key={};rep=[key.setdefault(tuple(np.round(p/H,4)),i) for i,p in enumerate(P)];nb={i:set() for i in rep}
for e in me.data.edges: a,b=rep[e.vertices[0]],rep[e.vertices[1]];nb[a].add(b);nb[b].add(a)
seen=set();leg=None
for s in nb:
    if s in seen: continue
    q=[s];C={s}
    while q:
        for b in nb[q.pop()]:
            if b not in C: C.add(b);q.append(b)
    seen|=C;p=P[list(C)]/H
    if .10<p[:,2].min()<.12 and .39<p[:,2].max()<.42: leg=C
import json
uv=me.data.uv_layers[0].data
json.dump([[1 if rep[f.vertices[0]] in leg else 0,[list(uv[l].uv) for l in f.loop_indices]] for f in me.data.polygons],open('leguv.json','w'));print('leg verts',len(leg))
