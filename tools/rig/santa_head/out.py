from cull import *
from r import RING
import heapq,os
z=np.load(S+'cull.npz');n=len(BODY);v,b=z['v'],z['b'];c=OB['P'][BODY].mean(1)
fo=ids[(b[:n]>45)&(abs(c[:,0])>.14)&(abs(c[:,0])<.29)&(c[:,1]>-.17)&(c[:,1]<.03)&(c[:,2]>-.12)&(c[:,2]<.16)]
cn=P1[I].mean(1);fnw=(b[n:]>250)&((cn[:,2]<-.04)|(abs(cn[:,0])>.15)|(abs(cn[:,1]-.05)<.04)&(abs(cn[:,0])>.09));keep=v[n:]>14
F1=I[keep];FL=I[fnw&keep][:,::-1]
# drop unused vertices
allF=np.r_[F1,FL];used=np.unique(allF);mp_=-np.ones(len(P1),int);mp_[used]=np.arange(len(used))
# ---- ink: welded by place and piece, no teeth, no inside of the mouth, no patches under the brows; then thinned to points it already has
w2=wid;ok=~((S1>.2)&(abs(P1[:,0])<.115))[F1].all(1)&~(isT|floor_&(ry>.45)|cap)[F1].any(1);K=w2[F1[ok]];first={}
for i in used: first.setdefault(w2[i],i)
faces={k:tuple(t) for k,t in enumerate(K) if len(set(t))==3};vf=collections.defaultdict(set)
for k,t in faces.items():
    for a in t: vf[a].add(k)
Pw={a:P1[first[a]] for a in vf};moves=(abs(shut)+abs(wide)).sum(1)>0
def plane(t): p=[Pw[a] for a in t];m=np.cross(p[1]-p[0],p[2]-p[0]);l=np.linalg.norm(m);m=m/(l+1e-15);return m,-(m@p[0]),l
Qd=collections.defaultdict(lambda:np.zeros((4,4)))
ec=collections.Counter()
for k,t in faces.items():
    m_,d_,l=plane(t);h=np.r_[m_,d_]
    for a in t: Qd[a]+=np.outer(h,h)
    for a,b_ in((0,1),(1,2),(2,0)): ec[tuple(sorted((t[a],t[b_])))]+=1
border={a for e,x in ec.items() if x!=2 for a in e}
def cost(a,b_): h=np.r_[Pw[b_],1];return h@(Qd[a]+Qd[b_])@h+1e-6*np.sum((Pw[a]-Pw[b_])**2)
hp=[];alive=set(vf)
def push(a):
    if a in border: return
    for x in {q_ for k in vf[a] for q_ in faces[k]}-{a}: heapq.heappush(hp,(cost(a,x),a,x))
for a in list(vf): push(a)
LIM=(.0060)**2;TARGET=880
while hp and len(faces)>TARGET:
    c_,a,x=heapq.heappop(hp)
    if a not in alive or x not in alive or c_>LIM*3: continue
    if not (vf[a]&vf[x]) or abs(cost(a,x)-c_)>1e-12: continue
    na={q_ for k in vf[a] for q_ in faces[k]};nx_={q_ for k in vf[x] for q_ in faces[k]}
    if len((na&nx_)-{a,x})!=2: continue
    bad=False
    for k in vf[a]-vf[x]:
        t=faces[k];m0,_,_=plane(t);m1,_,l1=plane(tuple(x if q_==a else q_ for q_ in t))
        if m0@m1<-.2 or l1<1e-8: bad=True;break
    if bad: continue
    for k in list(vf[a]&vf[x]):
        for q_ in faces[k]: vf[q_].discard(k)
        del faces[k]
    for k in list(vf[a]): faces[k]=tuple(x if q_==a else q_ for q_ in faces[k]);vf[x].add(k)
    del vf[a];alive.discard(a);Qd[x]=Qd[x]+Qd[a];push(x)
    for y in {q_ for k in vf[x] for q_ in faces[k]}-{x}: push(y)
KF=np.array([[first[a] for a in t] for t in faces.values()]);kv=np.unique(KF);km={a:i for i,a in enumerate(kv)}
f_=np.cross(P1[KF[:,1]]-P1[KF[:,0]],P1[KF[:,2]]-P1[KF[:,0]]);KN=np.zeros((len(P1),3))
for q_ in range(3): np.add.at(KN,KF[:,q_],f_)
KN/=np.linalg.norm(KN,axis=1)[:,None]+1e-12
runs=lambda t:[int(x) for r in np.split(t,np.where(np.diff(t)!=1)[0]+1) for x in (r[0],len(r))]
q4=lambda a,k:np.round(np.asarray(a)*k).astype(int)
def sparse(d): 
    k=np.where(abs(d[used]).max(1)>2e-4)[0];return np.c_[k,q4(d[used][k],1e4)].ravel().tolist()
bones=[i for i in range(nb_) if (WT[used][:,i]>.004).any()];sk_=[]
for r_,i in enumerate(used):
    o_=np.argsort(-WT[i])[:4]
    if WT[i,hd]<.999: a=WT[i,o_];a=a/a.sum();sk_.append([r_]+sum([[bones.index(int(k)),int(round(x*200))] for k,x in zip(o_,a) if x>.01],[]))
bw=[(x/4,y/4,1-x/4-y/4) for x in range(5) for y in range(5-x)];smp=lambda T_,B_:np.concatenate([T_[:,0]*a+T_[:,1]*b_+T_[:,2]*c_ for a,b_,c_ in B_])
from scipy.spatial import cKDTree
kd=cKDTree(smp(OB['P'][OB['I'][fo]],bw));tk=OK['P'][OK['I']];nr=np.stack([kd.query(tk[:,0]*a+tk[:,1]*b_+tk[:,2]*c_)[0] for a,b_,c_ in((1/3,1/3,1/3),(.7,.15,.15),(.15,.7,.15),(.15,.15,.7))],1);KK=KK|(np.sort(nr,1)[:,2]<.014)&(OK['cig'][OK['I']].max(1)<.1)&(abs(tk[:,:,0]).min(1)>.1)
# single ones that fill the gap between whiskers and collar with black, and their mirror images
BAD=np.array([[.197,-.129,.122],[.131,-.106,.166],[.181,-.008,-.164],[.182,-.075,.083],[.163,.012,-.15]]);BAD=np.r_[BAD,BAD*[-1,1,1]];KK=KK|(cKDTree(BAD).query(tk.mean(1))[0]<.012)&(OK['cig'][OK['I']].max(1)<.1)
NB_=np.array([[.176,.03,-.091],[.157,-.022,.078]]);NB_=np.r_[NB_,NB_*[-1,1,1]];KF=KF[cKDTree(NB_).query(P1[KF].mean(1))[0]>.004]
rimof=lambda M,K,H_:(M['head'][M['I']].mean(1)>.5)&~K&~H_&(M['cig'][M['I']].max(1)<.1)&(M['P'][M['I']].mean(1)[:,1]>.0)
out=dict(strap=RING,body=[len(OB['I']),runs(np.where(KB)[0])],inkGone=[len(OK['I']),runs(np.where(KK)[0])],back=[int(x) for x in fo],rim=runs(np.where(rimof(OB,KB,HB))[0]),inkRim=runs(np.where(rimof(OK,KK,HK))[0]),p=q4(P1[used],1e4).ravel().tolist(),n=q4(N2[used],100).ravel().tolist(),u=q4(U[used],1e4).ravel().tolist(),i=mp_[allF].ravel().tolist(),ink=dict(v=mp_[kv].tolist(),n=q4(KN[kv],100).ravel().tolist(),i=[km[a] for a in KF.ravel()]),bones=[JN[i] for i in bones],w=sk_,side=[int(x) for x in np.where(side[used]==1,1,np.where(side[used]==2,2,0))],press=sparse(press),shut=sparse(shut),wide=sparse(wide),up=sparse(up),down=sparse(down))
D='pieces/corner/santa/head/';os.makedirs(D,exist_ok=True);json.dump(out,open(D+'head.json','w'),separators=(',',':'))
for f in('head.webp','head_lit.webp'): open(D+f,'wb').write(open(S+f,'rb').read())
print('body +',len(allF),'-',KB.sum(),'back',len(fo),'ink +',len(KF),'-',KK.sum(),'verts',len(used),len(kv),'bones',out['bones'],os.path.getsize(D+'head.json'))
