# finish.py in.glb raw.png out.glb height [hat]: real size, root bone, hat chain, original texture
import bpy,sys,heapq,numpy as np
from mathutils import Vector,Matrix
src,png,out,HT=sys.argv[1:5];HT=float(HT);HAT='hat' in sys.argv;BAG='bag' in sys.argv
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
bpy.context.view_layer.objects.active=arm;arm.select_set(True);bpy.ops.object.mode_set(mode='EDIT');eb=arm.data.edit_bones
root=eb.new('root');root.head=(0,0,0);root.tail=(0,.15,0);root.use_deform=False;eb['mixamorig_Hips'].parent=root;eb['mixamorig_Hips'].use_connect=False
def chain(par,names,pts):
    p=eb[par]
    for i,n in enumerate(names): b=eb.new(n);b.head=Vector(pts[i])*H;b.tail=Vector(pts[i+1])*H;b.parent=p;p=b
if HAT: chain('mixamorig_Head',['hat_01','hat_02','hat_03','hat_tip'],[(-.060,.120,.915),(-.125,.150,.882),(-.172,.176,.852),(-.191,.193,.815),(-.198,.200,.785)])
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
if BAG: exec(open(__file__.replace('finish.py','bag.py')).read())
bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=out,export_image_format='JPEG',export_jpeg_quality=95,export_animations=False,use_selection=True)
print('DONE',out,len(arm.data.bones))
