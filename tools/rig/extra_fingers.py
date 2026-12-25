import json,struct,numpy as np,sys
FREE=float(sys.argv[4]) if len(sys.argv)>4 else .12;RINGS=int(sys.argv[2]) if len(sys.argv)>2 else 2;ITER=int(sys.argv[3]) if len(sys.argv)>3 else 30
import heapq
def dijkstra(G,directed=False,indices=0):
    d=np.full(len(G),np.inf);d[indices]=0;h=[(0.,int(indices))]
    while h:
        a,i=heapq.heappop(h)
        if a>d[i]: continue
        for q,w in G[i].items():
            if a+w<d[q]: d[q]=a+w;heapq.heappush(h,(a+w,q))
    return d
b=open(__import__('os').environ.get('IN','santa3_rig.glb'),'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:]
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    o=v.get('byteOffset',0)+a.get('byteOffset',0);assert not v.get('byteStride') or v['byteStride']==np.dtype(t).itemsize*k
    return np.frombuffer(B,t,a['count']*k,o).reshape(-1,k)
print([ (m.get('name'),len(m['primitives']),{k:j['accessors'][v]['type']+str(j['accessors'][v]['componentType']) for k,v in m['primitives'][0]['attributes'].items()}) for m in j['meshes']], j.get('extensionsUsed'))
p=j['meshes'][0]['primitives'][0];P=acc(p['attributes']['POSITION']);F=acc(p['indices']).ravel().reshape(-1,3).astype(int)
print(P.shape,F.shape,P.min(0),P.max(0),[ (nd.get('name'),nd.get('scale'),nd.get('rotation')) for nd in j['nodes'] if 'mesh' in nd])
u,k=np.unique(P.round(5),axis=0,return_inverse=True);k=k.ravel();E=np.concatenate([k[F[:,[0,1]]],k[F[:,[1,2]]],k[F[:,[2,0]]]]);w=np.linalg.norm(u[E[:,0]]-u[E[:,1]],axis=1)
G=[{} for _ in u]
for (a,c),q in zip(E,w): G[a][c]=q;G[c][a]=q

a=p['attributes'];N=acc(a['NORMAL']).copy();UV=acc(a['TEXCOORD_0']);J=acc(a['JOINTS_0']);W=acc(a['WEIGHTS_0'])
names=[j['nodes'][q]['name'] for q in j['skins'][0]['joints']]
adj=[set(g) for g in G];U=u.astype(float).copy()
WW=np.zeros((len(u),len(names)))
for i in range(len(P)): WW[k[i]]=0
for i in range(len(P)):
    for q in range(4): WW[k[i],J[i,q]]=max(WW[k[i],J[i,q]],W[i,q])
WW/=WW.sum(1,keepdims=True)
kf=k[F];dead=np.zeros(len(u),bool);caps=[];region=np.zeros(len(u),bool);LIM=float(sys.argv[1]) if len(sys.argv)>1 else .14
NEAR=np.full(len(u),9.)
for sd in(1,-1):
    x=u[:,0]*sd;s=np.argmin(np.linalg.norm(u-[sd*1.0,1.35,-.12],axis=1));D=dijkstra(G,indices=s)
    tips=[i for i in range(len(u)) if x[i]>1.0 and np.isfinite(D[i]) and D[i]>.24 and all(D[q]<=D[i] for q in adj[i]) and not(u[i][1]<1.32 and D[i]>.36)]
    ex=[t for t in tips if u[t][1]>1.42];real=[t for t in tips if t not in ex];print(sd,'extra',ex,'real',len(real));assert len(ex)==2 and len(real)==5
    hand=names.index('mixamorig_'+('Left' if sd>0 else 'Right')+'Hand')
    near=np.min([dijkstra(G,indices=t) for t in real],0);de=[dijkstra(G,indices=t) for t in ex]
    for d in de:
        m=d<LIM;dead|=m
    NEAR=np.minimum(NEAR,near)
    region|=(np.min(de,0)<LIM+.06)&(near>.15)
    caps.append((hand,region.copy()))
NEAR=np.append(NEAR,[1]*50);keep=~dead[kf].any(1);kk=kf[keep]
# open edges = the holes
cnt={}
for f in kk:
    for q in range(3): cnt[(f[q],f[(q+1)%3])]=1
old={(f[q],f[(q+1)%3]) for f in kf for q in range(3)}
nx={}
for (q,c) in cnt:
    if (c,q) not in cnt and (c,q) in old: nx.setdefault(c,[]).append(q)
loops=[]
while any(nx.values()):
    c=next(q for q in nx if nx[q]);path=[c]
    while True:
        assert nx.get(path[-1]),('open end',path);c=nx[path[-1]].pop()
        if c in path:
            q=path.index(c);l=path[q:];path=path[:q+1];
            if len(l)>2: loops.append(l);print('loop',len(l),u[l].mean(0).round(3))
            if len(path)==1 and not nx.get(path[0]): break
        else: path.append(c)
M=len(u);newF=[];U=np.vstack([U,np.zeros((len(loops),3))]);WW=np.vstack([WW,np.zeros((len(loops),len(names)))]);region=np.append(region,[True]*len(loops))
nb=[set() for _ in range(M+len(loops))]
for f in kk:
    for q in range(3): nb[f[q]]|={f[(q+1)%3],f[(q+2)%3]}
for i,l in enumerate(loops):
    U[M+i]=U[l].mean(0)
    for q in range(len(l)):
        x0,x1=l[q],l[(q+1)%len(l)];newF.append((x0,x1,M+i));nb[M+i]|={x0};nb[x0]|={M+i}
region[:M]&=~dead
R=np.where(region)[0]
rim=set(sum(loops,[]))|{M+i for i in range(len(loops))};soft=set(rim)
for _ in range(RINGS): soft|={q for r_ in list(soft) for q in nb[r_] if NEAR[q]>FREE}
soft=sorted(soft)
for it in range(ITER):
    V=U.copy()
    for q in soft: V[q]=.4*U[q]+.6*U[list(nb[q])].mean(0)
    U=V
for q in R:
    h=names.index('mixamorig_'+('Left' if U[q,0]>0 else 'Right')+'Hand');WW[q]=0;WW[q,h]=1
for it in range(3):
    V=WW.copy()
    for q in R: V[q]=.5*WW[q]+.5*WW[list(nb[q])].mean(0)
    WW=V
WW[WW<.02]=0;idx=np.argsort(-WW,1)[:,:4];w4=np.take_along_axis(WW,idx,1);w4/=np.maximum(w4.sum(1,keepdims=True),1e-9)
allF=np.vstack([kk,np.array(newF)]);fn=np.cross(U[allF[:,1]]-U[allF[:,0]],U[allF[:,2]]-U[allF[:,0]]);VN=np.zeros_like(U)
for q in range(3): np.add.at(VN,allF[:,q],fn)
VN/=np.maximum(np.linalg.norm(VN,axis=1,keepdims=True),1e-12)
P2=P.astype('f4').copy();N2=N.astype('f4').copy();J2=J.astype('u1').copy();W2=W.astype('f4').copy();sm=np.zeros(len(U),bool);sm[soft]=True;pt=(region|sm)[k]&~dead[k];touch=region[k]&~dead[k]
P2[pt]=U[k[pt]];N2[pt]=VN[k[pt]];J2[touch]=idx[k[touch]];W2[touch]=w4[k[touch]]
# caps: own copies of the rim with one flat glove colour
xp=[];xn=[];xu=[];xj=[];xw=[];xf=[];base=len(P)
import io
im=None
try:
    from PIL import Image;mt=j['materials'][p.get('material',0)];ti=mt['pbrMetallicRoughness']['baseColorTexture']['index'];bv=j['bufferViews'][j['images'][j['textures'][ti]['source']]['bufferView']];im=np.asarray(Image.open(io.BytesIO(B[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']])).convert('RGB')).astype(int)
except Exception as e: print('no picture',e)
px_=lambda ur: im[np.clip((ur[:,1]%1*im.shape[0]).astype(int),0,im.shape[0]-1),np.clip((ur[:,0]%1*im.shape[1]).astype(int),0,im.shape[1]-1)]
hi=[names.index('mixamorig_LeftHand'),names.index('mixamorig_RightHand')]
bk=[i for i in range(len(P)) if not dead[k[i]] and WW[k[i],hi].sum()>.6 and N[i,1]>.5 and abs(P[i,0])>1.03];cb_=px_(UV[bk]);tg=np.median(cb_[(cb_[:,0]>120)&(cb_[:,1]<70)],0);bp=bk[int(np.argmin(np.abs(cb_-tg).sum(1)))];print('glove colour',tg,cb_[bk.index(bp)],len(bk))
for i,l in enumerate(loops):
    c=[q for q in range(len(P)) if k[q] in set(l)];ur=UV[c]
    if im is not None:
        px=im[np.clip((ur[:,1]%1*im.shape[0]).astype(int),0,im.shape[0]-1),np.clip((ur[:,0]%1*im.shape[1]).astype(int),0,im.shape[1]-1)];b0=np.argsort(px.sum(1));best=b0[int(len(b0)*.6)];print('cap colour',px[best],'rim',px.min(0),px.max(0))
    else: best=0
    ids={}
    for q in l+[M+i]: ids[q]=base+len(xp);xp.append(U[q]);xn.append(VN[q]);xu.append(UV[bp]);xj.append(idx[q]);xw.append(w4[q])
    xf+=[[ids[x0] for x0 in f] for f in newF if f[2]==M+i]
ss=set(soft);patch=[i for i,f in enumerate(kk) if all(q in ss for q in f)];Fk=F[keep].copy();pc={}
for i in patch:
    for q in range(3):
        o=Fk[i,q];w0=kk[i][q]
        if o not in pc:
            sd0=0 if U[w0,0]>0 else 1;src=next(t for t in range(len(xp)) if (xp[t][0]>0)==(sd0==0));pc[o]=base+len(xp);xp.append(U[w0]);xn.append(VN[w0]);xu.append(xu[src]);xj.append(idx[w0]);xw.append(w4[w0])
        Fk[i,q]=pc[o]
F2=np.vstack([Fk,np.array(xf)]);P2=np.vstack([P2,xp]).astype('f4');N2=np.vstack([N2,xn]).astype('f4');T2=np.vstack([UV,xu]).astype('f4');J2=np.vstack([J2,xj]).astype('u1');W2=np.vstack([W2,xw]).astype('f4')
us=np.unique(F2);mp=np.full(len(P2),-1);mp[us]=np.arange(len(us));F2=mp[F2]
blob=bytearray(B)
def put(i,d):
    while len(blob)%4: blob.append(0)
    j['bufferViews'].append({'buffer':0,'byteOffset':len(blob),'byteLength':d.nbytes,'target':34963 if d.ndim==1 else 34962});blob.extend(d.tobytes());ac=j['accessors'][i];ac['bufferView']=len(j['bufferViews'])-1;ac['byteOffset']=0;ac['count']=len(d);ac.pop('sparse',None)
    if 'min' in ac: ac['min']=np.atleast_1d(d.min(0)).tolist();ac['max']=np.atleast_1d(d.max(0)).tolist()
for q,d in(('POSITION',P2),('NORMAL',N2),('TEXCOORD_0',T2),('JOINTS_0',J2),('WEIGHTS_0',W2)): put(a[q],d[us])
j['accessors'][p['indices']]['componentType']=5123;put(p['indices'],F2.astype('<u2').ravel())
j['buffers'][0]['byteLength']=len(blob);js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
while len(blob)%4: blob.append(0)
open(sys.argv[5] if len(sys.argv)>5 else 'santa3/hands_rig.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(blob))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
print('triangles',len(F),'->',len(F2),'verts',len(P),'->',len(us))

ed={}
for i,f in enumerate(allF):
    for q in range(3): ed.setdefault(tuple(sorted((f[q],f[(q+1)%3]))),[]).append(i)
fnn=fn/np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-12)
an=[np.degrees(np.arccos(np.clip(fnn[v[0]]@fnn[v[1]],-1,1))) for e,v in ed.items() if len(v)==2 and (e[0] in ss or e[1] in ss)]
print('FOLD max %.0f  p90 %.0f  over60 %d of %d'%(max(an),np.percentile(an,90),sum(x>60 for x in an),len(an)))
