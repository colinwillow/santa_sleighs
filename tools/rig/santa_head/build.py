from g import *
# all in the axes of his head, metres. Vertices of the new head: welded corner = position; split only by uv
P=NP.copy();N=RN/np.array([.52,.45,.46]);N/=np.linalg.norm(N,axis=1)[:,None]+1e-9;U=RU.copy();I=RI.copy();raw=RP.copy();side=np.zeros(len(P),int);kind=np.zeros(len(P),int)
Br=[flood(1),flood(-1)];isb=np.zeros(len(I),int)
for n,b in enumerate(Br): isb[list(b)]=n+1
nx=len(P);aP,aN,aU,aR,aS=[],[],[],[],[]
def add(p,n,u,r,s):
    aP.append(p);aN.append(n);aU.append(u);aR.append(r);aS.append(s);return nx+len(aP)-1
skinuv=RU[np.where(W==804)[0][0]]
caps=[]
for n in(1,2):
    ts=np.where(isb==n)[0];be=set()
    for k in ts:
        for a,b in((0,1),(1,2),(2,0)): be.add(tuple(sorted((TW[k][a],TW[k][b]))))
    # brow vertices of their own
    own={}
    rim=set()
    for k in np.where(isb==0)[0]:
        for a in TW[k]: rim.add(a)
    for k in ts:
        for c in range(3):
            i=RI[k][c]
            if i not in own: own[i]=add(NP[i],N[i],RU[i],RP[i],n)
            I[k][c]=own[i]
    # the skin under it: every edge the skin shares with the brow, drawn to a line through the middle of the hole
    E=[]
    for k in np.where(isb==0)[0]:
        for a,b in((0,1),(1,2),(2,0)):
            i,q=TW[k][a],TW[k][b]
            if tuple(sorted((i,q))) in be: E.append((q,i))
    V=sorted(set(sum(map(list,E),[])));PW=place(WP);xs=PW[V]
    az=np.arctan2(xs[:,0],xs[:,2]+.02);kn=np.linspace(az.min(),az.max(),7)[1:-1];node=[]
    for a in kn:
        w=np.exp(-((az-a)/.10)**2);hi=xs[:,1]>np.average(xs[:,1],weights=w);A=np.average(xs[hi],axis=0,weights=w[hi]);C=np.average(xs[~hi],axis=0,weights=w[~hi]);p=(A+C)/2;p=p-p*np.array([1,0,1])/np.linalg.norm(p*np.array([1,0,1]))*.006;node.append(add(p,p*np.array([1,0,1])/np.linalg.norm(p*np.array([1,0,1])),skinuv,[0,.77,.3],0))
    cv={v:add(PW[v],N[np.where(W==v)[0][0]],skinuv,WP[v],0) for v in V};nn=lambda v:node[int(np.argmin(abs(kn-np.arctan2(PW[v][0],PW[v][2]+.02))))]
    for i,q in E:
        a,b=nn(i),nn(q);caps.append((cv[i],cv[q],a))
        if a!=b: caps.append((cv[q],b,a))
    # rims sink in a little
    for i,o in own.items():
        if W[i] in rim: aP[o-nx]=NP[i]-N[i]*.003
P=np.r_[P,aP];N=np.r_[N,aN];U=np.r_[U,aU];raw=np.r_[raw,aR];side=np.r_[side,aS].astype(int);I=np.r_[I,caps]
teeth=np.zeros(len(P),bool)
# ---- the old one: what goes
q=OB['P'][OB['I']].mean(1)
edge=lambda z:np.where(z>-.026,.062+.06*(z+.026),.062+.23*(z+.026))
SIDE=[.165,-.015]
def gone(M,HX):
    I0,P0=M['I'],M['P'];q=P0[I0].mean(1);hd=M['head'][I0].mean(1);cig=M['cig'][I0].max(1);x=abs(q[:,0]);base=(hd>.5)&~HX&(cig<.1)&(q[:,1]<edge(q[:,2])+.002)
    return base&(q[:,1]>-.078-1.6*np.minimum(x,.12)**2)&~((x>SIDE[0])&(q[:,1]<SIDE[1]-.35*(x-SIDE[0])*0)&(abs(P0[I0][:,:,0]).max(1)>.2))|(hd>.27)&(hd<=.5)&~HX&(cig<.1)&(q[:,1]>.0065)&(q[:,1]<edge(q[:,2]))&(q[:,2]<.03),base
KB,_=gone(OB,HB);KK,_=gone(OK,HK)
# one lock of his collar on each side stood up dark behind his ear, half of it gone with the old hat: away with both (out.py, neck, is behind it)
lock=lambda M:(np.linalg.norm(abs(M['P'][M['I']]*[1,0,0])+M['P'][M['I']]*[0,1,1]-np.array([.123,.022,-.171]),axis=2).min(1)<.006)
KB|=lock(OB);KK|=lock(OK)
# no line along the upper edge of that fur: with his head turned one looked at the inside of it, black
_c=OK['P'][OK['I']].mean(1);KK|=(_c[:,1]>-.05)&(_c[:,1]<.06)&(_c[:,2]<-.03)&(abs(_c[:,0])<.24)&~HK
# field: how far forward the old beard is, seen from the front
G=.002;X0,Y0,GW,GH=-.4,-.5,401,301   # x: -.4...4, y: -.5...1
def field(P0,I0,sel):
    z=np.full((GH,GW),-9.);
    for t in I0[sel]:
        p=P0[t];x=(p[:,0]-X0)/G;y=(p[:,1]-Y0)/G;d=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0])
        if d<=1e-9: continue
        a0,a1=int(max(0,x.min())),int(min(GW-1,x.max()+1));b0,b1=int(max(0,y.min())),int(min(GH-1,y.max()+1))
        if a0>a1 or b0>b1: continue
        gx,gy=np.meshgrid(np.arange(a0,a1+1),np.arange(b0,b1+1));w1=((gx-x[0])*(y[2]-y[0])-(x[2]-x[0])*(gy-y[0]))/d;w2=((x[1]-x[0])*(gy-y[0])-(gx-x[0])*(y[1]-y[0]))/d;w0=1-w1-w2;m=(w0>=-.01)&(w1>=-.01)&(w2>=-.01);zz=w0*p[0,2]+w1*p[1,2]+w2*p[2,2];s=z[b0:b1+1,a0:a1+1];s[m]=np.maximum(s[m],zz[m])
    return z
OZ=field(OB['P'],OB['I'],~KB&(OB['cig'][OB['I']].max(1)<.1)&(OB['hat'][OB['I']].max(1)<.1)&(q[:,1]<.0))
hole=OZ<-1;iy,ix=nd.distance_transform_edt(hole,return_distances=False,return_indices=True);OZ=OZ[iy,ix];OZs=nd.gaussian_filter(OZ,4)
at=lambda F,x,y:nd.map_coordinates(F,[(np.asarray(y)-Y0)/G,(np.asarray(x)-X0)/G],order=1,mode='nearest')
rx,ry,rz=abs(raw[:,0]),raw[:,1],raw[:,2]
# moustache: in front of the inner line, above its lower edge
zin=np.interp(rx,[0,.1,.13,.16,.2,.25,.4],[.33,.285,.268,.25,.205,.185,.1]);tash=(ry>.445)&(rz>zin+.022)&(rx>.085)|(ry>.485)
beardtop=np.interp(rx,[0,.09,.12,.16,.3],[.415,.42,.445,.46,.47])
f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);fn=f/(np.linalg.norm(f,axis=1)[:,None]+1e-12)
fr=np.zeros(len(P),bool);ff=(fn[:,2]>.18)&(P[I][:,:,2].min(1)>.02)&(raw[I][:,:,1].max(1)<.50)
wfr=np.zeros(nw,bool)
wid=np.r_[W,np.arange(nw,nw+len(P)-nx)]
fr0=np.zeros(wid.max()+1,bool);fr0[wid[I[ff]].ravel()]=1;fr=fr0[wid]&(ry<beardtop+.001)&~tash
mask=field(P,I,ff&(raw[I][:,:,1].min(1)<.44))>-1
ext=np.cumsum(mask,0)>0;top=np.cumsum(mask[::-1],0)[::-1]>0;ext=ext;dist=nd.distance_transform_edt(ext)*G
bury=.012;ONTO=.010
def lift(x,y): d=at(dist,x,y);return -bury+(bury+ONTO)*sm(d,.002,.034)
def sit(x,y,z,s): return z*(1-s)+(at(OZs,x,y)+lift(x,y))*s
depth=(beardtop-ry);S1=sm(depth,-.004,.05)*fr
P1=P.copy();P1[fr,2]=sit(P[fr,0],P[fr,1],P[fr,2],S1[fr])
# old beard that lies wholly under the new one goes
NZ=field(P1,I,ff|(P1[I][:,:,2].min(1)>.1));
def under(M,K):
    t=M['P'][M['I']];ok=~K&(M['cig'][M['I']].max(1)<.1)&(M['hat'][M['I']].max(1)<.1)&(t[:,:,1].max(1)<-.03)&(t[:,:,1].min(1)>-.235)&(abs(t[:,:,0]).max(1)<.2)&(t[:,:,2].min(1)>.05)
    r=np.ones(len(t),bool)
    for w in((1,0,0),(0,1,0),(0,0,1),(.5,.5,0),(0,.5,.5),(.5,0,.5),(1/3,1/3,1/3)):
        p=t[:,0]*w[0]+t[:,1]*w[1]+t[:,2]*w[2];r&=(at(NZ,p[:,0],p[:,1])>p[:,2]-.004)|(p[:,1]>-.205)&(abs(p[:,0])<.112)
    return ok&r
KB2=KB|under(OB,KB);KK2=KK|under(OK,KK)
# folded over at its lower edge: goes
f1=np.cross(P1[I[:,1]]-P1[I[:,0]],P1[I[:,2]]-P1[I[:,0]]);fold=(f1[:,2]<=0)&fr[I].any(1)&(raw[I][:,:,1].mean(1)<.36)
tc=tcol(U,I,HT);fold|=fr[I].any(1)&(tc[:,2]<.60*tc[:,0])&(raw[I][:,:,1].mean(1)<.37)

KB,KK=KB2,KK2;I=I[~fold];isT=np.zeros(len(P),bool)
# loose teeth
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as cc
_,lab=cc(coo_matrix((np.ones(len(TW)*2),(np.r_[TW[:,0],TW[:,1]],np.r_[TW[:,1],TW[:,2]])),(nw,nw)),False);isT[:nx]=np.bincount(lab,minlength=lab.max()+1)[lab[W]]<=4
brow=side>0;cap=np.arange(len(P))>=nx;cap&=~brow
# ---- the jaw
H=np.interp(rx,[0,.06,.12,.2,.3],[1,.97,.62,.3,0]);floor_=(rx<.125)&(rz>.20)&(ry>.40)&(ry<.505)&~tash&~isT&~cap&~brow
back=floor_&(ry>.462);beard=(ry<beardtop+.03)&(rz>.08)&~tash&~isT&~cap&~brow&(ry<.485)
g1=np.where(floor_&~back,1,np.where(back,.45,0));gb=(1-sm(depth,.02,.29))*(1-np.where(rx>.12,sm(ry,.44,.49),0))*beard*sm(rz,.08,.2);w=np.maximum(g1,np.where(floor_,0,gb))*H
rise=np.interp(rx,[0,.035,.07,.10,.14,.3],[.066,.060,.050,.030,.016,0])*.45*np.maximum(np.where(back,.6,g1),np.where(floor_,0,gb))
DROP=.040;F=lambda x,y:at(OZs,x,y)+lift(x,y)
def slide(dy,lipz): 
    y=P1[:,1]+dy;dz=(F(P1[:,0],y)-F(P1[:,0],P1[:,1]))*S1*.8+lipz*(1-S1);return np.c_[np.zeros(len(P)),dy,np.where(dy!=0,dz,0)]
wide=slide(-DROP*w,-.22*DROP*w);shut=slide(rise,.10*rise)
# ---- the brows: they are pieces of their own, nothing else moves with them
u=np.clip((abs(P1[:,0])-.01)/.13,0,1);sg=np.where(side==1,1,-1);dyU=.0155-.004*u;dyD=-.0095+.0065*u
up=np.c_[0*u,dyU,.001+0*u]*brow[:,None];down=np.c_[-.003*sg,dyD,.004+0*u]*brow[:,None]
# ---- under the hat
T3=OB['P'][OB['I'][HB|((OB['head'][OB['I']].mean(1)>.5)&~KB&(OB['cig'][OB['I']].max(1)<.1)&(OB['P'][OB['I']].mean(1)[:,1]>.0))]];m=np.array([0,.045,-.045]);GAP=.011
def reach(d):
    e1,e2=T3[:,1]-T3[:,0],T3[:,2]-T3[:,0];h=np.cross(d,e2);a=(e1*h).sum(1);a[abs(a)<1e-12]=1e-12;s_=m-T3[:,0];uu=(s_*h).sum(1)/a;qq=np.cross(s_,e1);v=(qq@d)/a;t=(e2*qq).sum(1)/a;k=(uu>=-.01)&(v>=-.01)&(uu+v<=1.01)&(t>.02);return t[k].min() if k.any() else 9.
press=np.zeros_like(P1)
for i in range(len(P1)):
    if P1[i,1]<-.02 or side[i]: continue
    d=P1[i]-m;l=np.linalg.norm(d);r=reach(d/l)
    if r-GAP<l: press[i]=d/l*(max(r-GAP,.03)-l)
print('pressed',(abs(press).sum(1)>0).sum(),'jaw',(w>0).sum())
# ---- bones: the lower beard goes with the old beard's bones
nb_=len(JN);hd=JN.index('mixamorig_Head');WT=np.zeros((len(P),nb_));WT[:,hd]=1;OW=np.zeros((len(OB['P']),nb_));np.add.at(OW,(np.arange(len(OW))[:,None],OB['J']),OB['W']);old=np.where((OB['P'][:,2]>.08)&(abs(OB['P'][:,0])<.24)&(OB['P'][:,1]<-.05)&(OB['P'][:,1]>-.36)&(OB['cig']<.1))[0]
for i in np.where(fr)[0]:
    d=np.linalg.norm(OB['P'][old]-P1[i],axis=1);k=np.argsort(d)[:4];a=1/(d[k]+.004)**2;a/=a.sum();b=(OW[old[k]]*a[:,None]).sum(0);b=b*np.array([not('Shoulder' in x or 'Arm' in x or 'Hand' in x) for x in JN]);b/=b.sum()+1e-9;s_=sm(depth[i],.03,.16);WT[i]=WT[i]*(1-s_)+b*s_
WT/=WT.sum(1)[:,None]
# normals of what was bent
f=np.cross(P1[I[:,1]]-P1[I[:,0]],P1[I[:,2]]-P1[I[:,0]]);acc_=np.zeros((wid.max()+1,3));
for c in range(3): np.add.at(acc_,wid[I[:,c]],f)
sn=acc_[wid];sn/=np.linalg.norm(sn,axis=1)[:,None]+1e-12;N2=N*(1-S1[:,None])+sn*S1[:,None];N2/=np.linalg.norm(N2,axis=1)[:,None]+1e-9
OF=OB['I'][~KB]
