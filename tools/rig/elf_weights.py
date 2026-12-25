import bpy,json,numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath='elf5/mix.glb')
for o in list(bpy.data.objects):
    if o.type=='MESH' and o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
arm=next(o for o in bpy.data.objects if o.type=='ARMATURE');me=max((o for o in bpy.data.objects if o.type=='MESH'),key=lambda o:len(o.data.vertices))
im=bpy.data.images.load('elf_tex0.png');W=im.size[0];px=np.array(im.pixels[:]).reshape(W,W,4)[:,:,:3]
P=np.array([tuple(me.matrix_world@v.co) for v in me.data.vertices]);P[:,2]-=P[:,2].min();H=P[:,2].max();P/=H
print('IN',P.min(0),P.max(0))
key={};rep=np.array([key.setdefault(tuple(np.round(p,4)),i) for i,p in enumerate(P)]);uv=me.data.uv_layers.active.data
col={};nb={}
for p in me.data.polygons:
    us=np.array([uv[l].uv[:] for l in p.loop_indices]);c=us.mean(0)
    for l,vi in zip(p.loop_indices,p.vertices):
        u=np.array(uv[l].uv[:])*.7+c*.3;x=int(np.clip(u[0]%1*W,0,W-1));y=int(np.clip(u[1]%1*W,0,W-1));col.setdefault(rep[vi],[]).append(px[y,x])
for e in me.data.edges:
    a,b=rep[list(e.vertices)]
    if a!=b: nb.setdefault(a,set()).add(b);nb.setdefault(b,set()).add(a)
C={k:np.mean(v,0) for k,v in col.items()}
def kind(c):
    r,g,b=c
    if g>=r*.78: return 'green'
    if g<r*.5: return 'red'
    return 'skin'
K={k:kind(c) for k,c in C.items()}
from collections import Counter
for _ in range(2): K={k:Counter([K[k]]*2+[K[n] for n in nb.get(k,()) if n in K]).most_common(1)[0][0] for k in K}
seen=set();comps=[]
for s in nb:
    if s in seen: continue
    q=[s];cc={s}
    while q:
        for b in nb[q.pop()]:
            if b not in cc: cc.add(b);q.append(b)
    seen|=cc;comps.append(cc)
comps.sort(key=len,reverse=True)
names={g.index:g.name for g in me.vertex_groups};NG={n:i for i,n in names.items()};M='mixamorig_'
wt={i:{names[g.group]:g.weight for g in me.data.vertices[i].groups} for i in range(len(P))}
new={};hair=[]
for n,cc in enumerate(comps):
    q=P[list(cc)];lo,hi=q.min(0),q.max(0)
    print('CP',n,len(cc),np.round(lo,3),np.round(hi,3),np.round(np.mean([C[k] for k in cc if k in C],0),2),dict(Counter(K.get(k) for k in cc)))
    if n and lo[2]>.66:
        for k in cc: new[k]={M+'Head':1.}
        if len(cc)<30: hair.append(cc)
    elif n and lo[2]>.45:
        for k in cc: new[k]={M+'Spine2':1.}
import heapq
arms={}
for sd,sg in(('Left',1),('Right',-1)):
    s=max(comps[0],key=lambda k:sg*P[k][0]-(9 if P[k][2]>.4 else 0));D={s:0.};h=[(0.,s)]
    while h:
        d,a=heapq.heappop(h)
        if d>D[a] or d>.56: continue
        for b in nb[a]:
            w=float(np.linalg.norm(P[a]-P[b]))
            if d+w<D.get(b,9e9): D[b]=d+w;heapq.heappush(h,(d+w,b))
    arms[sd]=D;q=P[[k for k in D if D[k]<.50]];print('ARM',sd,np.round(P[s],3),len(q),np.round(q.min(0),3),np.round(q.max(0),3))
armb=('Shoulder','Arm','Hand')
def drop(w,f):
    r={k:v for k,v in w.items() if not f(k)};s=sum(r.values());return {k:v/s for k,v in r.items()} if s>.02 else None
for k in comps[0]:
    x,y,z=P[k];ax=abs(x);w=dict(wt[k]);kd=K.get(k,'red');side='Left' if x>0 else 'Right'
    skin=kd=='skin'
    if z>.72 or (skin and z>.57 and ax<.16) or (skin and z>.665): w={M+'Head':1.}
    elif arms[side].get(k,9)<.50:                       # forearms and hands: nothing of the body
        w=drop(w,lambda n:not(side in n and any(a in n for a in armb))) or {M+side+'Hand':1.}
    else:
        if (z<.56 or kd=='green') and z>.12: w=drop(w,lambda n:any(a in n for a in armb)) or {M+('Spine1' if z>.4 else 'Hips'):1.}
        if z<.655:
            h=w.pop(M+'Head',0)+w.pop(M+'Neck',0)
            if h: w[M+'Spine2']=w.get(M+'Spine2',0)+h
    new[k]=w
# soften only between body parts of one kind, never across head/arm
for _ in range(3):
    nx={}
    for k in comps[0]:
        if new[k].get(M+'Head')==1. or arms['Left' if P[k][0]>0 else 'Right'].get(k,9)<.42: continue
        ns=[n for n in nb[k] if new[n].get(M+'Head')!=1.]
        if not ns: continue
        a={}
        for n in ns:
            for g,v in new[n].items(): a[g]=a.get(g,0)+v/len(ns)*.5
        for g,v in new[k].items(): a[g]=a.get(g,0)+v*.5
        nx[k]=a
    new.update(nx)
for i in range(len(P)):
    if rep[i] not in new: continue
    w=sorted(new[rep[i]].items(),key=lambda t:-t[1])[:4];s=sum(v for _,v in w)
    for g in me.vertex_groups: g.remove([i])
    for n,v in w:
        if v/s>.005: (me.vertex_groups.get(n) or me.vertex_groups.new(name=n)).add([i],v/s,'REPLACE')
hs=set().union(*hair) if hair else set()
json.dump([[list(uv[l].uv[:]) for l in p.loop_indices]+[[float(P[v][2]) for v in p.vertices]] for p in me.data.polygons if rep[p.vertices[0]] in hs],open('elf_hair.json','w'))
print('HAIR polys',len(hs));bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath='elf5/mix_w.glb',export_image_format='JPEG',export_animations=False,use_selection=True)
