# HIS MOUTH SHUT FOR GOOD (Colin, Dec 28: words are read off drawn mouths, not off a modelled one). No hole, no teeth, no tongue: one smooth piece of skin from under his nose to his chin, the drawings lie on it (mouths.py). His jaw still drops, and takes the skin along.
# ROGER_MOUTH=drawn python3 -B tools/rig/roger_head/out.py writes pieces/corner/people/rogerhead/drawn/ ; without it the head with the real mouth (?mouth=real)
from tex import *
from scipy.spatial import Delaunay
from scipy.interpolate import RBFInterpolator
import scipy.sparse as sp,scipy.sparse.linalg as sl
# points that lie on each other move together, or cracks open
_,_w=np.unique(P.round(4),axis=0,return_inverse=True);_w=_w.ravel();_n=np.bincount(_w)
for _k in D: D[_k]=np.stack([(np.bincount(_w,D[_k][:,c])/_n)[_w] for c in range(3)],1)
P=np.stack([(np.bincount(_w,P[:,c])/_n)[_w] for c in range(3)],1)
# closed is how he is now, everything else counts from there
P=P+D['shut_'];SH_=D.pop('shut_');D['open']=(D['open']-SH_);D['open'][:,2]+=.034*J   # and forward, clear of his collar
_x,_y,_z=A['P'].T;_u=ul*sm(ax,.0,.12);_m=np.maximum(J*sm(_y,.09,.15),ul)
f=np.zeros((n0,3));f[:,0]=sg*.030*_m*sm(ax,.0,.12)*(1-sm(ax,.21,.30));f[:,1]=.012*_m*sm(ax,.08,.2);f[:,2]=-.018*_m*(1-.4*sm(ax,.1,.2));D['ee']=f
f=np.zeros((n0,3));f[:,0]=-_x*.30*_m*sm(.27-ax,0,.06);f[:,2]=.030*_m;D['oh']=f
# ---- what goes: the hole, the lips and what lies close round them
c=P[I].mean(1);k=(A['inn'][I].max(1)>.01)|(A['top'][I].max(1)>.01)|(A['low'][I].max(1)>.01)|((c[:,2]>.09)&(abs(c[:,0])<.24)&(c[:,1]>.122)&(c[:,1]<.262)&(A['nose'][I].max(1)<.5))
# ---- clean skin round about: the shadows of the old lips and the scraps of folds at their corners go, one shadow under his chin stays
_c=np.median(SHEET.reshape(-1,3)[(on&(PY>.27)&(PY<.38)&(abs(PX)>.17)&(abs(PX)<.25)&(PZ>.1)).ravel()],0);SKINC=_c
_m=(sm(PZ,.03,.09)*(1-sm(PY,.232,.262))*(1-sm(abs(PX),.215,.262))*(1-np.clip(nd.gaussian_filter(nd.binary_dilation(small(poly(RI,RU,2048,nose[W[RI]].all(1))),iterations=2).astype(float),1.5)*2,0,1))*on)[...,None]
_t=np.where((PY<.085)[...,None],_c*[.74,.64,.62],_c);SHEET=(SHEET*(1-_m)+_t*_m).round()
# ---- the edge of the hole, once round
_,wd=np.unique(P.round(5),axis=0,return_inverse=True);wd=wd.ravel()
def edge(k):
    from collections import Counter
    t=wd[I[~k]];h=wd[I[k]];C=Counter();q=lambda T:[(a,b) for u in T for a,b in((u[0],u[1]),(u[1],u[2]),(u[2],u[0]))];S=set(tuple(sorted(e)) for e in q(t))
    for e in q(h): C[tuple(sorted(e))]+=1
    return [e for e in q(h) if tuple(sorted(e)) in S and C[tuple(sorted(e))]==1]
# no notches: a triangle that has two sides on the hole goes too
for _i in range(4):
    S_=set(tuple(sorted(e)) for e in edge(k));no=(A['nose'][I].max(1)>.5);two=np.array([sum(tuple(sorted((u[a],u[b]))) in S_ for a,b in((0,1),(1,2),(2,0)))>1 for u in wd[I]])&~k&~no
    if not two.any(): break
    k|=two
E_=edge(k);nx={}
for a,b in E_: nx.setdefault(a,[]).append(b)
loops=[];left=dict((a,list(b)) for a,b in nx.items())
while any(left.values()):
    a=next(i for i,v in left.items() if v);L_=[a]
    while left.get(L_[-1]):
        L_.append(left[L_[-1]].pop())
        if L_[-1]==a: break
    loops.append(L_[:-1])
if __name__=='__main__': print('edges of the hole',[len(l) for l in loops])
rep={};
for t in I[~k]:
    for i in t: rep.setdefault(wd[i],i)
LOOP=[rep[w_] for w_ in max(loops,key=len)];B_=P[LOOP]
if ((B_[:,0]*np.roll(B_[:,1],-1)-np.roll(B_[:,0],-1)*B_[:,1]).sum()<0): LOOP=LOOP[::-1];B_=B_[::-1]
# ---- the new skin: points in rows inside the edge, as round as what lies about it
def inside(q):
    o=np.zeros(len(q),bool);a=B_[:,:2];b=np.roll(a,-1,0)
    for (x0,y0),(x1,y1) in zip(a,b):
        if y0!=y1: o^=((y0>q[:,1])!=(y1>q[:,1]))&(q[:,0]<(x1-x0)*(q[:,1]-y0)/(y1-y0)+x0)
    return o
near_=np.unique(I[~k]);near_=near_[(P[near_,2]>.06)&(A['nose'][near_]<.5)&(P[near_,1]>.06)&(P[near_,1]<.36)&(abs(P[near_,0])<.33)];_,u1=np.unique(P[near_].round(4),axis=0,return_index=True);near_=near_[u1]
Zf=RBFInterpolator(P[near_][:,:2],P[near_][:,2],kernel='thin_plate_spline',smoothing=2e-5)
STEP=.0185;gx,gy=np.meshgrid(np.arange(-.29,.291,STEP),np.arange(.07,.32,STEP*.86));gx=gx+np.where(np.arange(len(gx))%2,STEP/2,0)[:,None];G=np.stack([gx.ravel(),gy.ravel()],1)
seg=np.stack([B_[:,:2],np.roll(B_[:,:2],-1,0)],1);d_=np.min([np.linalg.norm(G-(a+np.clip(((G-a)@(b-a))/((b-a)@(b-a)),0,1)[:,None]*(b-a)),axis=1) for a,b in seg],0);G=G[inside(G)&(d_>STEP*.55)]
nb=len(B_);Q2=np.r_[B_[:,:2],G];T_=Delaunay(Q2).simplices;c2=Q2[T_].mean(1);T_=T_[inside(c2)];a_,b_,c_=Q2[T_[:,0]],Q2[T_[:,1]],Q2[T_[:,2]];cr=(b_[:,0]-a_[:,0])*(c_[:,1]-a_[:,1])-(b_[:,1]-a_[:,1])*(c_[:,0]-a_[:,0]);T_=T_[abs(cr)>1e-8];cr=cr[abs(cr)>1e-8];T_[cr<0]=T_[cr<0][:,::-1]
have=set(tuple(sorted(e)) for t in T_ for e in((t[0],t[1]),(t[1],t[2]),(t[2],t[0])));lost=[i for i in range(nb) if tuple(sorted((i,(i+1)%nb))) not in have]
# a flat sheet over the hole takes on whatever its edge does, smoothly
ns=len(Q2);e=np.array(sorted(have));w=1/np.linalg.norm(Q2[e[:,0]]-Q2[e[:,1]],axis=1);La=sp.coo_matrix((np.r_[w,w],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(ns,ns)).tocsr();La=sp.diags(np.asarray(La.sum(1)).ravel())-La;inn2=np.arange(nb,ns)
def spread(b):
    o=np.zeros((ns,b.shape[1]));o[:nb]=b;o[nb:]=sl.spsolve(La[inn2][:,inn2].tocsc(),-(La[inn2][:,:nb]@b)).reshape(-1,b.shape[1]);return o
mz=np.r_[B_[:,2],Zf(G)];off_=spread((B_[:,2]-Zf(B_[:,:2]))[:,None])[:,0];mz[nb:]+=off_[nb:]
MP=np.c_[Q2,mz]
MD={n:spread(D[n][LOOP]) for n in D}
# what lifts and drops the corners of his mouth works in the middle of the sheet, not on its edge
def own(n,f): e_=f(MP);MD[n]=e_+spread(D[n][LOOP]-e_[:nb])
gs2=lambda p,s:np.exp(-((s*p[:,0]-.150)/.075)**2-((p[:,1]-.205)/.055)**2)
for s,q in((1,'L'),(-1,'R')):
    def up2(p): w=gs2(p,s);md=gs(s*p[:,0],-.02,.09);return np.stack([s*.022*w,.055*w-.010*md*sm(p[:,1],.13,.17),0*w],1)
    def dn2(p): w=gs2(p,s);return np.stack([0*w,-.030*w,0*w],1)
    own('smile'+q,up2);own('sad'+q,dn2)
# the lips come forward for O and U, his chin with them
b2=np.exp(-(MP[:,0]/.10)**2-((MP[:,1]-.200)/.045)**2);MD['oh'][:,2]+=.030*b2*(np.arange(ns)>=nb)
# chin and corners smooth, new skin and old together: a dent there would get an ink line of its own
_a=np.r_[P,MP];_t=np.r_[I[~k],T_+n0];_,_w=np.unique(_a.round(5),axis=0,return_inverse=True);_w=_w.ravel();_n=_w.max()+1;_c=np.maximum(np.bincount(_w,minlength=_n),1);avg=lambda v:np.stack([np.bincount(_w,v[:,c],minlength=_n)/_c for c in range(v.shape[1])],1)
_e=np.unique(np.sort(np.r_[_w[_t][:,[0,1]],_w[_t][:,[1,2]],_w[_t][:,[2,0]]],1),axis=0);_g=sp.coo_matrix((np.ones(2*len(_e)),(np.r_[_e[:,0],_e[:,1]],np.r_[_e[:,1],_e[:,0]])),(_n,_n)).tocsr();_d=np.maximum(np.asarray(_g.sum(1)).ravel(),1);_q=avg(_a);_no=np.bincount(_w,np.r_[A['nose']>.5,np.zeros(ns)],minlength=_n)>0
_s=(sm(_q[:,2],.04,.10)*(1-sm(_q[:,1],.195,.235))*(1-sm(abs(_q[:,0]),.25,.30))*sm(_q[:,1],.03,.07)*~_no)[:,None]
def ease(v,n=14,axes=(1,1,1)):
    v=avg(v)
    for i in range(n): v=v+_s*(.6 if i%2==0 else -.32)*((_g@v)/_d[:,None]-v)*np.array(axes)
    return v[_w]
_p=ease(_a,24);P=_p[:n0];MP=_p[n0:]
for q in ('open','ee','oh'): _v=ease(np.r_[D[q],MD[q]],16);D[q]=_v[:n0];MD[q]=_v[n0:]
if __name__=='__main__': print('sheet',ns,'points',len(T_),'triangles, instead of',int(k.sum()),'; edges missed',lost)
# ---- the sheet's own place in the drawings: straight from the front, his whole mouth
BOX=[MP[:,0].min()-.004,MP[:,1].min()-.004,MP[:,0].max()+.004,MP[:,1].max()+.004]
MUV=np.stack([(MP[:,0]-BOX[0])/(BOX[2]-BOX[0]),(BOX[3]-MP[:,1])/(BOX[3]-BOX[1])],1)
# the colours along the edge, out of his paint
EUV=A['U'][LOOP]
# ---- all of it together, without the points nobody needs
PC[:]=[q for q in PC if q['name']!='tooth']
for q in PC: q['d'].pop('shut_',None)
I=I[~k];us,ii=np.unique(I,return_inverse=True);I=ii.reshape(-1,3);P=P[us];A={n:v[us] for n,v in A.items()};D={n:v[us] for n,v in D.items()};n0=len(P);x,y,z=P.T;ax=abs(x);inn=A['inn']>.5
piece('mouth',MP,MUV,T_,MD,True,None)
# which drawing goes with how far his jaw drops [jaw, wide, round]: 0 his sour rest, 1 m b p, 2 ah, 3 eh, 4 ee, 5 oh, 6 oo, 7 f v, 8 l, 9 the scream
POSE=[[0,0,0],[0,.15,0],[.62,0,0],[.34,.15,0],[.20,.9,0],[.48,0,.55],[.20,0,1],[.10,.1,0],[.36,.1,0],[1.15,0,0]]
NAMES='0_rest 1_mbp 2_ah 3_eh 4_ee 5_oh 6_oo 7_fv 8_l 9_scream'.split()
CELL=(400,272);GRID=(4,3)
