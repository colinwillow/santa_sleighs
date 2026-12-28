# finish.py in.glb raw.png out.glb height [hat]: real size, root bone, hat chain, original texture
import bpy,sys,heapq,numpy as np
from mathutils import Vector,Matrix
src,png,out,HT=sys.argv[1:5];HT=float(HT);HAT='hat' in sys.argv;BAG='bag' in sys.argv;S3='santa3' in sys.argv;WT='waitress' in sys.argv;ELF='elf' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=src)
for o in list(bpy.data.objects):
    if o.type=='MESH' and o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
arm=next(o for o in bpy.data.objects if o.type=='ARMATURE');me=max((o for o in bpy.data.objects if o.type=='MESH'),key=lambda o:len(o.data.vertices))
for o in list(bpy.data.objects):
    if o not in(arm,me): bpy.data.objects.remove(o)
mw=me.matrix_world.copy();aw=arm.matrix_world.copy();z=min((mw@v.co).z for v in me.data.vertices);top=max((mw@v.co).z for v in me.data.vertices);S=Matrix.Scale(HT/(top-z),4)@Matrix.Translation((0,0,-z))
me.parent=None;me.matrix_world=Matrix();arm.matrix_world=Matrix();me.data.transform(S@mw);arm.data.transform(S@aw);me.parent=arm;me.matrix_parent_inverse=Matrix();me.name='body';arm.name='rig'
for m in me.modifiers:
    if m.type=='ARMATURE': m.object=arm
im=bpy.data.images.load(png)
for mat in me.data.materials:
    for n in mat.node_tree.nodes:
        if n.type=='TEX_IMAGE': n.image=im
V=me.data.vertices;P=np.array([tuple(v.co) for v in V]);H=HT
key={};rep=np.array([key.setdefault(tuple(np.round(p/H,4)),i) for i,p in enumerate(P)]);nb={}
for e in me.data.edges:
    a,b=rep[list(e.vertices)]
    if a!=b: w=float(np.linalg.norm(P[a]-P[b]));nb.setdefault(a,{})[b]=w;nb.setdefault(b,{})[a]=w
def comp(s):
    q=[s];C={s}
    while q:
        for b in nb.get(q.pop(),{}):
            if b not in C: C.add(b);q.append(b)
    return C
if S3:
    q=P/H;sel=np.where((q[:,0]<-.13)&(q[:,0]>-.23)&(q[:,2]>.868)&(q[:,1]>.12))[0];bc3=(q[sel].min(0)+q[sel].max(0))/2;print('BOB',len(sel),bc3,q[sel].min(0),q[sel].max(0))
    HP=[(-.035,.06,.965),(-.085,.125,.968),(-.135,.17,.940),tuple(bc3),tuple(bc3+np.array([-.005,.005,-.04]))]
bpy.context.view_layer.objects.active=arm;arm.select_set(True);bpy.ops.object.mode_set(mode='EDIT');eb=arm.data.edit_bones
root=eb.get('root') or eb.new('root');root.parent=None;root.head=(0,0,0);root.tail=(0,.15,0);root.use_deform=False;eb['mixamorig_Hips'].parent=root;eb['mixamorig_Hips'].use_connect=False
def chain(par,names,pts):
    p=eb[par]
    for i,n in enumerate(names): b=eb.new(n);b.head=Vector(pts[i])*H;b.tail=Vector(pts[i+1])*H;b.parent=p;p=b
if HAT: chain('mixamorig_Head',['hat_01','hat_02','hat_03','hat_tip'],[(-.060,.120,.915),(-.125,.150,.882),(-.172,.176,.852),(-.191,.193,.815),(-.198,.200,.785)])
if ELF: chain('mixamorig_Head',['hat_01','hat_02','hat_03','hat_tip'],[(-.055,.095,.935),(-.125,.080,.972),(-.195,.085,.940),(-.244,.100,.862),(-.248,.100,.800)])
if S3: chain('mixamorig_Head',['hat_01','hat_02','hat_03','hat_tip'],HP)
bpy.ops.object.mode_set(mode='OBJECT')
def setw(i,d):
    for g in me.vertex_groups: g.remove([int(i)])
    for n,w in d.items():
        if w>1e-3: (me.vertex_groups.get(n) or me.vertex_groups.new(name=n)).add([int(i)],float(w),'REPLACE')
if HAT:
    bc0=np.array([-.191,.1933,.8212])*H;near=[i for i in set(rep) if np.linalg.norm(P[i]-bc0)<.07*H];done=set();cs=[]
    for i in near:
        if i not in done: c=comp(i);done|=c;cs.append(c)
    cs.sort(key=len);bob,hat=cs[0],cs[1];bc=P[list(bob)].mean(0);src=[i for i in hat if np.linalg.norm(P[i]-bc)<.052*H];D={i:0. for i in src};h=[(0.,i) for i in src]
    while h:
        d,a=heapq.heappop(h)
        if d>D[a]: continue
        for b,w in nb.get(a,{}).items():
            if d+w<D.get(b,9e9): D[b]=d+w;heapq.heappush(h,(d+w,b))
    sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))));n=0
    for i in range(len(P)):
        r=rep[i]
        if r in bob: setw(i,{'hat_03':1});n+=1
        elif r in D and D[r]<.20*H:
            d=D[r]/H;hd=sm(.11,.20,d);b3=1-sm(.01,.06,d);b2=(1-sm(.06,.125,d))*(1-b3);b1=1-b2-b3;k=1-hd;setw(i,{'mixamorig_Head':hd,'hat_01':b1*k,'hat_02':b2*k,'hat_03':b3*k});n+=1
    print('HAT verts',n)
def rigid(test,bone):
    done=set();n=0
    for i in set(rep):
        if i in done: continue
        c=comp(i);done|=c;q=P[list(c)]/H
        if len(c)<400 and test(q.min(0),q.max(0)):
            for k in range(len(P)):
                if rep[k] in c: setw(k,{bone:1});n+=1
    print('RIGID',bone,n)
if S3:
    sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))));bc=bc3*H;src=[i for i in set(rep) if np.linalg.norm(P[i]-bc)<.044*H];D={i:0. for i in src};h=[(0.,i) for i in src]
    while h:
        d,a=heapq.heappop(h)
        if d>D[a] or d>.3*H: continue
        for b,w in nb.get(a,{}).items():
            if d+w<D.get(b,9e9): D[b]=d+w;heapq.heappush(h,(d+w,b))
    n=0
    for i in range(len(P)):
        r=rep[i]
        if r in D and D[r]<.19*H and P[i][2]>.80*H:
            d=D[r]/H;hd=sm(.09,.19,d);b3=1-sm(.005,.055,d);b2=(1-sm(.05,.115,d))*(1-b3);b1=1-b2-b3;k=1-hd;setw(i,{'mixamorig_Head':hd,'hat_01':b1*k,'hat_02':b2*k,'hat_03':b3*k});n+=1
    print('HAT verts',n)
    rigid(lambda a,b:b[0]<-.11 and a[2]>.37 and b[2]<.56,'mixamorig_Hips');rigid(lambda a,b:a[2]>.77 and b[2]<.85 and b[1]<-.05 and b[0]<.12,'mixamorig_Head')
if ELF:
    sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))));n=0
    big=max((comp(i) for i in set(rep)),key=len)if len(P)<1 else None
    main=comp(max(set(rep),key=lambda i:len(nb.get(i,{}))));
    while len(main)<1500: main=comp(int(np.random.choice(rep)))
    J=np.array([(-.055,.095,.935),(-.125,.080,.972),(-.195,.085,.940),(-.244,.100,.862)]);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(J,axis=0),axis=1))]
    for i in range(len(P)):
        q=P[i]/H;r=rep[i]
        if r not in main:
            if q[0]<-.218 and .795<q[2]<.862 and q[1]>.07: setw(i,{'hat_03':1});n+=1
            continue
        if q[0]>-.02 or q[2]<.845 or (q[0]>-.17 and q[2]<.90): continue
        best=(9,0)
        for k in range(3):
            a,b=J[k],J[k+1];t=np.clip(np.dot(q-a,b-a)/np.dot(b-a,b-a),0,1);dd=np.linalg.norm(q-a-t*(b-a))
            if dd<best[0]: best=(dd,L[k]+t*(L[k+1]-L[k]))
        s=best[1];hd=1-sm(.0,.075,s);b1=1-sm(.05,.11,s);b3=sm(.12,.19,s);b2=max(0,1-b1-b3);k=1-hd;setw(i,{'mixamorig_Head':hd,'hat_01':b1*k,'hat_02':b2*k,'hat_03':b3*k});n+=1
    print('HAT verts',n)
if WT:
    rigid(lambda a,b:a[1]>.055 and a[2]>.42 and b[2]<.59,'mixamorig_Hips');rigid(lambda a,b:a[2]>.763,'mixamorig_Head')
if WT: exec(open(__file__.replace('finish.py','skirt.py')).read())
if 'pat' in sys.argv: exec(open(__file__.replace('finish.py','pat.py')).read())
if 'karen' in sys.argv: exec(open(__file__.replace('finish.py','karen.py')).read())
if 'gunlady' in sys.argv: exec(open(__file__.replace('finish.py','gunlady.py')).read())
if BAG: exec(open(__file__.replace('finish.py','bag.py')).read())
bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=out,export_image_format='JPEG',export_jpeg_quality=95,export_animations=False,use_selection=True)
print('DONE',out,len(arm.data.bones))
