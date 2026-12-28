"""Colin's reindeer on a skeleton of his own: joints measured on the mesh, weights by region, then smoothed over the welded skin.
blender -b --factory-startup --python rig.py -- plain.glb out.blend
He faces -Y, up is Z, 1 unit = hoof to antler tip. A turn about +X: legs swing BACK, head goes DOWN."""
import bpy,sys,numpy as np
from mathutils import Vector as V3
src,out=sys.argv[sys.argv.index('--')+1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=src)
o=[q for q in bpy.data.objects if q.type=='MESH'][0]
mw=o.matrix_world.copy();o.parent=None;o.data.transform(mw);o.matrix_world.identity()
for q in list(bpy.data.objects):
    if q!=o: bpy.data.objects.remove(q)
o.name='reindeer'
P=np.array([v.co for v in o.data.vertices])
C=-.01  # his middle sits a little to his right
J={ # name: (parent, head, tail)
'root':(None,(C,.05,0),(C,-.05,0)),
'hips':('root',(C,.20,.42),(C,.05,.42)),'chest':('hips',(C,.05,.42),(C,-.14,.47)),
'neck':('chest',(C,-.14,.52),(C,-.225,.655)),'head':('neck',(C,-.225,.665),(C,-.385,.575)),
'tail1':('hips',(C,.30,.51),(C,.35,.475)),'tail2':('tail1',(C,.35,.475),(C,.40,.41)),
'ear_L':('head',(.035,-.225,.70),(.135,-.215,.69)),'ear_R':('head',(-.055,-.225,.70),(-.155,-.215,.69))}
LEG={}
for s,xf,xh in (('L',.110,.070),('R',-.130,-.090)):
    LEG['f'+s]=(xf,-.127);LEG['h'+s]=(xh,.235);k=1 if s=='L' else -1
    J['f1_'+s]=('chest',(xf+k*.018,-.095,.37),(xf,-.127,.168));J['f2_'+s]=('f1_'+s,(xf,-.127,.168),(xf+k*.002,-.129,.052));J['f3_'+s]=('f2_'+s,(xf+k*.002,-.129,.052),(xf+k*.018,-.195,.006))
    J['h1_'+s]=('hips',(xh+k*.045,.185,.37),(xh,.237,.168));J['h2_'+s]=('h1_'+s,(xh,.237,.168),(xh+k*.003,.233,.052));J['h3_'+s]=('h2_'+s,(xh+k*.003,.233,.052),(xh+k*.022,.170,.006))
# welded skin
key=np.round(P*1e4).astype(int);_,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();W=P[first];n=len(W)
E=np.array([[inv[e.vertices[0]],inv[e.vertices[1]]] for e in o.data.edges]);E=E[E[:,0]!=E[:,1]]
par=np.arange(n)
def root(a):
    while par[a]!=a: par[a]=par[par[a]];a=par[a]
    return a
for a,b in E: par[root(a)]=root(b)
lab=np.array([root(a) for a in range(n)]);ids,cnt=np.unique(lab,return_counts=True);main=ids[cnt.argmax()]
bells=[i for i,c in zip(ids,cnt) if 80<c<110];eyes=[i for i,c in zip(ids,cnt) if c<60]
for k,i in enumerate(sorted(bells,key=lambda i:-W[lab==i][:,0].mean())):
    q=W[lab==i];c=q.mean(0);J['bell%d'%(k+1)]=('chest',(c[0],c[1],q[:,2].max()),(c[0],c[1],q[:,2].min()))
N=list(J);B={k:i for i,k in enumerate(N)}
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
w=np.zeros((n,len(N)));x,y,z=W.T
# trunk: hips -> chest along y, then neck, head along the neck line
ch=sm(.13,-.03,y);a=np.array(J['neck'][1]);b=np.array(J['neck'][2]);d=(b-a)/((b-a)@(b-a));t=(W-a)@d
nk=sm(-.05,.55,t)*sm(-.13,-.19,y-.25*(z-.55).clip(0));hd=sm(.62,1.08,t)
hd=np.maximum(hd,sm(-.30,-.335,y)*sm(.50,.53,z));nk=np.maximum(nk,hd)
w[:,B['hips']]=1-ch;w[:,B['chest']]=ch*(1-nk);w[:,B['neck']]=ch*nk*(1-hd);w[:,B['head']]=nk*hd
w[z>.735]=0;w[z>.735,B['head']]=1
# ears: outward of the skull, below the antler roots
for s,k in (('L',1),('R',-1)):
    r=k*(x-C);e=sm(.045,.075,r)*((z>.655)&(z<.735)&(y>-.30)&(y<-.12));w*=(1-e)[:,None];w[:,B['ear_'+s]]+=e
# tail
u=sm(.315,.345,y)*sm(.38,.40,z);v=sm(.345,.38,y);w*=(1-u)[:,None];w[:,B['tail1']]+=u*(1-v);w[:,B['tail2']]+=u*v
# legs
for g,(lx,ly) in LEG.items():
    s=g[1];k=1 if s=='L' else -1;f=g[0];side=(k*(x-C)>0)&((y<.05) if f=='f' else (y>.05))
    h=np.array(J[f+'1_'+s][1]);kn=np.array(J[f+'1_'+s][2]);q=np.clip((z-kn[2])/(h[2]-kn[2]),0,1)[:,None];ax=kn+(h-kn)*q
    r=np.hypot(W[:,0]-ax[:,0],W[:,1]-ax[:,1]);up=sm(.40,.23,z)*np.maximum(sm(.10,.045,r),0)
    thin=(z<.205)&(r<.06);up=np.where(thin,1,up)*side
    low=(z<.19)&side&(r<.075)|((z<.06)&side);up=np.where(low,1,up)
    k2=sm(.188,.148,z);k3=sm(.066,.040,z)
    w*=(1-up)[:,None];w[:,B[f+'1_'+s]]+=up*(1-k2);w[:,B[f+'2_'+s]]+=up*k2*(1-k3);w[:,B[f+'3_'+s]]+=up*k2*k3
# smooth over the skin, but not the thin legs, antlers
deg=np.bincount(E.ravel(),minlength=n).clip(1);free=((z>.20)&(z<.73)).astype(float)[:,None]
for _ in range(10):
    m=np.zeros_like(w);np.add.at(m,E[:,0],w[E[:,1]]);np.add.at(m,E[:,1],w[E[:,0]]);m/=deg[:,None];w=w*(1-.5*free)+m*.5*free
for i in eyes: w[lab==i]=0;w[lab==i,B['head']]=1
for i in bells:
    c=W[lab==i].mean(0);j=min((q for q in N if q.startswith('bell')),key=lambda q:np.hypot(*(np.array(J[q][1])[:2]-c[:2])));w[lab==i]=0;w[lab==i,B[j]]=1
# four strongest
o4=np.argsort(-w,1)[:,4:];np.put_along_axis(w,o4,0,1);w[w<.01]=0;w/=w.sum(1,keepdims=True)
arm=bpy.data.armatures.new('rig');A=bpy.data.objects.new('rig',arm);bpy.context.scene.collection.objects.link(A);bpy.context.view_layer.objects.active=A;bpy.ops.object.mode_set(mode='EDIT')
for k,(p,h,t) in J.items():
    e=arm.edit_bones.new(k);e.head=h;e.tail=t;e.align_roll(V3((1,0,0)))
    if p: e.parent=arm.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
G=[o.vertex_groups.new(name=k) for k in N];ww=w[inv]
for i,j in zip(*np.nonzero(ww)): G[j].add([int(i)],float(ww[i,j]),'REPLACE')
o.parent=A;md=o.modifiers.new('rig','ARMATURE');md.object=A
print('RIG bones',len(N),'skin points',n,'bells',len(bells),'eye parts',len(eyes),'heaviest',{k:int((w[:,B[k]]>.5).sum()) for k in N})
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=out)
