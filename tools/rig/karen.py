# karen.py, run by finish.py: her wide puffer coat (sleeves must not drag the body of the coat along), the skirt of coat and robe over both legs, curlers and earrings fixed to the head, and her glasses as real frames with see-through lenses
import math
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
Q=P/H;parts=[];done=set()
for i in set(rep):
    if i not in done: c=comp(i);done|=c;parts.append(c)
parts.sort(key=len,reverse=True);coat=parts[0];print('PARTS',[len(c) for c in parts])
# way along the cloth from each cuff
G=np.full(len(P),9.)
for s in(1,-1):
    x=max(s*Q[i][0] for i in coat);src=[i for i in coat if s*Q[i][0]>x-.02];D={i:0. for i in src};h=[(0.,i) for i in src]
    while h:
        d,a=heapq.heappop(h)
        if d>D[a]: continue
        for b,w in nb.get(a,{}).items():
            if d+w/H<D.get(b,9e9): D[b]=d+w/H;heapq.heappush(h,(d+w/H,b))
    for i,d in D.items(): G[i]=min(G[i],d)
print('CUFF x',x,'G at armpit height',sorted(round(float(G[i]),3) for i in coat if abs(Q[i][0])<.12 and .6<Q[i][2]<.66)[:12])
names={g.index:g.name for g in me.vertex_groups};arms_=('Arm','ForeArm','Hand');n=0
heads=set().union(*[c for c in parts[1:] if min(Q[i][2] for i in c)>.75])
A0,A1=.235,.315
for i in range(len(P)):
    r=int(rep[i]);x,y,z=Q[i]
    if r in heads: setw(i,{'mixamorig_Head':1});continue
    if r not in coat: continue
    w={names[g.group]:g.weight for g in V[i].groups};armw=sum(v for k,v in w.items() if 'Hand' in k or k.endswith('Arm'));keep=1-sm(A0,A1,G[r])
    if z>.80: continue
    t={}
    if armw>0:
        for k,v in w.items():
            if 'Hand' in k or k.endswith('Arm'): t[k]=v*keep
            else: t[k]=v
        lost=armw*(1-keep)
    else: t=dict(w);lost=0
    if keep<.999:
        # the body of the coat by height
        u=sm(.60,.70,z);m=sm(.50,.60,z)*(1-u);l=1-u-m;hz=1-sm(.46,.56,z);tr={'mixamorig_Spine2':u,'mixamorig_Spine1':m,'mixamorig_Spine':l*(1-hz),'mixamorig_Hips':l*hz}
        if z<.56:
            leg=.88*(1-sm(.36,.54,z));L=sm(-.10,.10,x-.003);k=.55*(1-sm(.24,.36,z));f=l*hz
            tr['mixamorig_Hips']=f*(1-leg);tr.update({'mixamorig_LeftUpLeg':f*leg*L*(1-k),'mixamorig_RightUpLeg':f*leg*(1-L)*(1-k),'mixamorig_LeftLeg':f*leg*L*k,'mixamorig_RightLeg':f*leg*(1-L)*k})
        sh={k:v for k,v in t.items() if z>.68};b=(1-keep) if z<=.68 else lost
        base=t if z>.68 else {k:v*keep for k,v in t.items()}
        t={k:base.get(k,0)+b*tr.get(k,0) for k in set(base)|set(tr)}
        s=sum(t.values()) or 1;t={k:v/s for k,v in t.items()}
    setw(i,t);n+=1
print('COAT',n)
# glasses: rings where the old ones sat (old middle points measured from Colin's model, in shares of her height)
import json as _j
g=_j.load(open(__file__.replace('finish.py','karen_glasses.json')))
def mk(name,vs,fs,col,alpha):
    m=bpy.data.meshes.new(name);m.from_pydata([Vector(v)*H for v in vs],[],fs);m.update();o=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(o)
    mt=bpy.data.materials.new(name);mt.use_nodes=True;b=mt.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1);b.inputs['Alpha'].default_value=alpha;b.inputs['Roughness'].default_value=.6;mt.use_backface_culling=False
    if alpha<1: mt.blend_method='BLEND'
    mt.diffuse_color=(*col,alpha);m.materials.append(mt);v=o.vertex_groups.new(name='mixamorig_Head');v.add(range(len(vs)),1,'REPLACE');o.parent=arm;md=o.modifiers.new('a','ARMATURE');md.object=arm
    return o
FV,FF,LV,LF=[],[],[],[]
def tube(pts,r,closed=False,ns=6):
    b0=len(FV);n=len(pts);pts=[Vector(p) for p in pts]
    for i,p in enumerate(pts):
        d=(pts[(i+1)%n]-pts[i-1]) if closed else (pts[min(i+1,n-1)]-pts[max(i-1,0)]);d.normalize();u=d.cross(Vector((0,1,0)) if abs(d.y)<.8 else Vector((0,0,1))).normalized();v=d.cross(u)
        for k in range(ns): a=2*math.pi*k/ns;FV.append(tuple(p+(u*math.cos(a)+v*math.sin(a))*r))
    for i in range(n if closed else n-1):
        j=(i+1)%n
        for k in range(ns): FF.append((b0+i*ns+k,b0+i*ns+(k+1)%ns,b0+j*ns+(k+1)%ns,b0+j*ns+k))
    if not closed: FF.append(tuple(b0+k for k in range(ns))[::-1]);FF.append(tuple(b0+(n-1)*ns+k for k in range(ns)))
up=Vector(g['up']).normalized()
for c,s in((g['l'],1),(g['r'],-1)):
    c=Vector(c);ring=[c+Vector((math.cos(2*math.pi*k/20)*g['rad'],0,0))+up*math.sin(2*math.pi*k/20)*g['rad'] for k in range(20)];tube(ring,.0024,True)
    b=len(LV);LV+=[tuple(c)]+[tuple(p) for p in ring];LF+=[(b,b+1+k,b+1+(k+1)%20) for k in range(20)]
    o=c+Vector((s*g['rad'],0,0))+up*.004;tube([o,o+Vector((s*.004,.004,0)),Vector((o.x+s*.002,-.012,o.z)),Vector((o.x-s*.004,.004,o.z-.004))],.0019)
l,r=Vector(g['l']),Vector(g['r']);m=(l+r)/2+up*.006+Vector((0,-.002,0));tube([l+Vector((-g['rad'],0,0))+up*.002,m,r+Vector((g['rad'],0,0))+up*.002],.0021)
mk('glasses',FV,FF,(.13,.045,.02),1);mk('lenses',LV,LF,(.85,.36,.05),.34);print('GLASSES',len(FF),len(LF))
