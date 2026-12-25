import json,struct,numpy as np,sys
import heapq
def dijkstra(G,directed=False,indices=0):
    d=np.full(len(G),np.inf);d[indices]=0;h=[(0.,int(indices))]
    while h:
        a,i=heapq.heappop(h)
        if a>d[i]: continue
        for q,w in G[i].items():
            if a+w<d[q]: d[q]=a+w;heapq.heappush(h,(a+w,q))
    return d
b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:]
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
kf=k[F];dead=np.zeros(len(u),bool);caps=[];region=np.zeros(len(u),bool)

def loc(n):
    t=np.eye(4);x,y,z,w=n.get('rotation',[0,0,0,1]);t[:3,:3]=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])@np.diag(n.get('scale',[1,1,1]));t[:3,3]=n.get('translation',[0,0,0]);return t
Wm={}
def walk(q,m):
    m=m@loc(j['nodes'][q]);Wm[j['nodes'][q].get('name')]=m[:3,3]
    for c in j['nodes'][q].get('children',[]): walk(c,m)
for q in j['scenes'][0]['nodes']: walk(q,np.eye(4))
ss=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));done=np.zeros(len(u),bool)
for side in('Left','Right'):
    pre='mixamorig_'+side+'Hand';hd=names.index(pre);h=Wm[pre];cand=[i for i in range(len(u)) if np.linalg.norm(u[i]-h)<.32 and (u[i,0]-h[0])*np.sign(h[0])>0]
    ch={f:[Wm[pre+f+n] for n in '123'] for f in('Index','Middle','Ring','Pinky')};S=int(np.argmin(np.linalg.norm(u-h,axis=1)));D=dijkstra(G,indices=S);cs=set(cand)
    tips=[i for i in cand if D[i]>np.linalg.norm(ch['Pinky'][0]-h)*1.15 and all(D[q]<=D[i] for q in adj[i])]
    T=sorted(tips,key=lambda t:-D[t]);keepT=[]
    for t in T:
        if all(np.linalg.norm(u[t]-u[o])>.022 for o in keepT): keepT.append(t)
    dT={t:dijkstra(G,indices=t) for t in keepT}
    use={}
    for f,c in ch.items():
        e=c[2]+(c[2]-c[1]);t=min((t for t in keepT if t not in use.values()),key=lambda t:np.linalg.norm(u[t]-e));use[f]=t;print(side,f,'tip',u[t].round(3),'wanted',e.round(3))
    th=[t for t in keepT if t not in use.values()]
    for i in cand:
        ds={f:dT[t][i] for f,t in use.items()};f=min(ds,key=ds.get);c=ch[f];ax=u[use[f]]-c[0];L=np.linalg.norm(ax);ax/=L;p_=(u[i]-c[0])@ax
        if any(dT[t][i]<ds[f] for t in th) or p_<-.004 or ds[f]>L*1.25: continue
        j1=(c[1]-c[0])@ax;j2=(c[2]-c[0])@ax;bl=.3
        a0=.5+.5*ss(p_/(.4*j1)) if p_>0 else .5*ss(1+p_/.012);a1=ss((p_-j1*(1-bl))/(2*bl*j1));a2=ss((p_-(j2-bl*(j2-j1)))/(2*bl*(j2-j1)))
        w_=np.zeros(len(names));q=[names.index(pre+f+n) for n in '123'];w_[hd]=1-a0;w_[q[0]]=a0*(1-a1);w_[q[1]]=a0*a1*(1-a2);w_[q[2]]=a0*a1*a2;WW[i]=w_;done[i]=True
print('changed',done.sum())
idx=np.argsort(-WW,1)[:,:4];w4=np.take_along_axis(WW,idx,1);w4/=w4.sum(1,keepdims=True);m=done[k]
buf=bytearray(b);off=28+n
for q,d in(('JOINTS_0',idx),('WEIGHTS_0',w4)):
    ac=j['accessors'][a[q]];o=off+j['bufferViews'][ac['bufferView']].get('byteOffset',0)+ac.get('byteOffset',0);old=acc(a[q]).copy();old[m]=d[k[m]];r=old.tobytes();buf[o:o+len(r)]=r
open(sys.argv[2],'wb').write(buf)
