# mesh and shapes. python3 -B tools/rig/walter_head/out.py writes pieces/corner/people/walterhead/ ; look.py draws the faces without the game
from base import *
SCALE=.72;AT=np.array([0,.326,.085])
place=lambda p:np.asarray(p)*SCALE+AT
# ---- his mouth by name (welded points, left half): lip edge, upper teeth, lower teeth, what lies behind
LIPU=both([564,648,732,776,824,852,862]);LIPL=both([551,677,757,815,832,854,861])
TU=both([559,560,562,563,633,634,646,647,710,711,730,731,752,755,774,775,767,768,795,796]);TL=both([550,552,553,554,659,660,673,674,735,736,749,750,778,781,816,791,792,827,828])
CAV=both([555,556,557,558,561,656,664,668,685,686,751,754,756,758,763,806,830,841,839,840]);TONGUE=both([555,556,557,685,686,668,758,763,756])
kindw=np.zeros(nw);kindw[CAV]=1;kindw[TU]=2;kindw[TL]=3
# the stump of his neck comes in a bit, so that a thin neck grows out of it
STUB=both([803,int(mir[298]),int(mir[280]),int(mir[261]),int(mir[254]),int(mir[271]),int(mir[292]),int(mir[310]),int(mir[326]),int(mir[330])]);WP=WP.copy();PULL=np.ones(nw);PULL[STUB]=.80
_nk=(WP[:,2]<0)&(WP[:,1]<.45)&(abs(WP[:,0])<.21)&(abs(WP[:,0])>.10)&(WP[:,1]<.43);PULL[_nk]=np.minimum(PULL[_nk],.86);_sp=(abs(WP[:,0])>.185)&(WP[:,1]>.27)&(WP[:,1]<.40)&(WP[:,2]<.06);PULL[_sp]=.84;WP[:,0]*=PULL;RP=WP[W]
# how much of his jaw a point has: the lower lip and all below it whole, his cheeks less and less upwards, nothing at the hinge
def jawof(p):
    x,y,z=p.T;return (1-sm(y,.235,.50))*sm(z,.03,.17)
jw=jawof(WP);x,y,z=WP.T
side=sm(abs(x),.125,.185);jw=np.where((y<.345)&(z>.17),jw*side+(1-side),jw);up_=(y>.345)&(z>.17)&(abs(x)<.16);jw[up_]*=.35*side[up_]
jw[LIPU]=0;jw[both([862])]=.30;jw[both([852])]=.12;jw[LIPL]=1;jw[both([861])]=.72;jw[both([854])]=.92;jw[TU]=0;jw[TL]=1;jw[CAV]=.35;jw[TONGUE]=.8
nosew=(z>.27)&(y>.300)&(abs(x)<.075)&~np.isin(np.arange(nw),LIPU+LIPL+TU+TL+CAV);jw[nosew]=0
A=dict(P=RP.copy(),N=unit(RN),U=RU.copy(),jaw=jw[W],kind=kindw[W],nose=nosew[W].astype(float),lipu=np.isin(W,LIPU).astype(float),lipl=np.isin(W,LIPL).astype(float));I=RI[(TW[:,0]!=TW[:,1])&(TW[:,1]!=TW[:,2])&(TW[:,0]!=TW[:,2])].copy()
def finer(A,I,sel,bow=.55):
    n=len(A['P']);key=[tuple(q) for q in A['P'].round(5)];mid={};add={k:[] for k in A};cut={tuple(sorted((key[t[a]],key[t[c]]))) for t in I[sel] for a,c in((0,1),(1,2),(2,0))};out=[]
    def m(i,q):
        k=(min(i,q),max(i,q))
        if k not in mid:
            mid[k]=n+len(add['P']);p,r=A['P'][i],A['P'][q];na,nb=A['N'][i],A['N'][q];c=(p+r)/2
            if na@nb>.3: c=c+bow*(((p-c)@na)*na+((r-c)@nb)*nb)/2
            for f in A: add[f].append(c if f=='P' else unit(na+nb) if f=='N' else (A[f][i]+A[f][q])/2)
        return mid[k]
    for t in I:
        e=[tuple(sorted((key[t[a]],key[t[c]]))) in cut for a,c in((0,1),(1,2),(2,0))];s=sum(e)
        if not s: out.append(t);continue
        while (s==1 and not e[0]) or (s==2 and e[2]): t=np.roll(t,-1);e=e[1:]+e[:1]
        a,b_,c=t
        if s==1: q=m(a,b_);out+=[(a,q,c),(q,b_,c)]
        elif s==2: q,r=m(a,b_),m(b_,c);out+=[(q,b_,r),(a,q,r),(a,r,c)]
        else: q,r,u=m(a,b_),m(b_,c),m(c,a);out+=[(a,q,u),(q,b_,r),(u,r,c),(q,r,u)]
    return {k:np.concatenate([A[k],np.array(add[k])]) for k in A},np.array(out)
def near():
    c=A['P'][I].mean(1);X,Y,Z=abs(c[:,0]),c[:,1],c[:,2];return (A['kind'][I].max(1)<.5)&(A['nose'][I].max(1)<.5)&(Z>.05)&((X<.21)&(Y>.56)&(Y<.73)|(X<.215)&(Y>.19)&(Y<.50))
A,I=finer(A,I,near())
P=A['P'];n0=len(P);x,y,z=P.T;ax=abs(x);sg=np.where(x>=0,1,-1);J=A['jaw'];inn=(A['kind']>.5)&(A['lipu']<.4)&(A['lipl']<.4)
# ---- the front of his face as a height over x, y (nose left out)
_c=P[I].mean(1);_f=I[(_c[:,2]>.05)&(A['nose'][I].max(1)<.5)&(A['kind'][I].max(1)<.5)]
def skin(q):
    q=np.atleast_2d(q)[:,:2];t=P[_f];a,b_,c=t[:,0],t[:,1],t[:,2];d=(b_[:,0]-a[:,0])*(c[:,1]-a[:,1])-(c[:,0]-a[:,0])*(b_[:,1]-a[:,1]);ok=d>1e-7;o_=np.full(len(q),np.nan)
    for i,(u,v) in enumerate(q):
        px,py=u-a[:,0],v-a[:,1]
        with np.errstate(all='ignore'): w1=(px*(c[:,1]-a[:,1])-py*(c[:,0]-a[:,0]))/d;w2=(py*(b_[:,0]-a[:,0])-px*(b_[:,1]-a[:,1]))/d
        m=ok&(w1>-1e-3)&(w2>-1e-3)&(w1+w2<1.001);o_[i]=(a[:,2]+w1*(b_[:,2]-a[:,2])+w2*(c[:,2]-a[:,2]))[m].max() if m.any() else np.nan
    return o_
D={}
# ---- brows: f(points) so that the lids can go along with them
BY=lambda a:np.interp(a,[.02,.05,.10,.16,.20],[.632,.645,.668,.684,.680])
def brow(kind,p,n_):
    x,y,z=p.T;a=np.abs(x);s=np.where(x>=0,1,-1);by=BY(a);f=np.zeros_like(p);on=sm(z,.10,.18)*(1-sm(a,.20,.26))*(1-n_)*sm(a,.0,.03);b=np.where(y>by,gs(y,by,.075),gs(y,by,.040))*on;c=gs(y,by,.034)*on
    if kind=='up': f[:,1]=.040*b*(1.25-.6*sm(a,.03,.15));f[:,2]=-.004*c
    if kind=='down': f[:,1]=-.022*c;f[:,2]=.012*c
    if kind=='angry': f[:,1]=(-.034*gs(a,.045,.05)+.018*gs(a,.17,.05))*c;f[:,0]=-s*.010*gs(a,.05,.045)*c;f[:,2]=.014*gs(a,.05,.06)*c
    return f
SIDE=((1,'L'),(-1,'R'));half=lambda f,p,s:f*sm(s*p[:,0],-.02,.02)[:,None]
for k in('up','down','angry'):
    for s,n in SIDE: D[k+n]=half(brow(k,P,A['nose']),P,s)
# ---- mouth. As he was modelled it is wide open; shut_ closes it. The line of the closed mouth is an arch, the corners hang
LINE=lambda a:.402-.050*np.minimum(np.abs(a)/.150,1.25)**2.2
UX=[0,.039,.077,.108,.131,.146,.153];UYl=[.437,.437,.437,.430,.411,.386,.353];LX=[0,.051,.096,.126,.135,.147,.153];LYl=[.270,.271,.276,.285,.285,.301,.324]
uy=np.interp(ax,UX,UYl);ly=np.interp(ax,LX,LYl);wu=np.where(inn|(A['nose']>.5),0,sm(uy-y,-.055,-.004)*(y>=uy-.02))*(1-sm(ax,.150,.195))*(1-J)*sm(z,.12,.2)
def lift(phi,dy,dz,piv=(.44,.02)):
    c,s=np.cos(np.radians(phi)),np.sin(np.radians(phi));v,w_=y-piv[0],z-piv[1];return np.stack([0*x,v*c+w_*s-v+dy,w_*c-v*s-w_+dz],1)
def shape(n): D[n]=np.zeros((n0,3));return D[n]
f=shape('shut_');base=lift(4.,.100,-.022);f+=J[:,None]*base
# the lower lip goes exactly to the line, the chin under it follows; the upper lip comes down to it
near_=sm(y,.13,.25)*sm(.165-ax,0,.03)*np.where(z>.16,1,0)*(A['kind']<.5);lipdy=LINE(x)-ly;lk=J*near_*(J>.6);f[:,1]+=lk*(lipdy-(base[:,1]));f[:,2]+=lk*.012
f[:,1]+=wu*(LINE(x)+.0015-uy);f[:,2]+=wu*.004
f[J>.6,0]+=0;m=inn&(J>=.3);f[m,1]=np.minimum(P[m,1]+f[m,1],LINE(x[m])-.034)-P[m,1];f[m,2]-=.110;m=inn&(J<.3);f[m,1]=np.maximum(P[m,1]+.020,LINE(x[m])+.034)-P[m,1];f[m,2]-=.110
YC=y+D['shut_'][:,1]
# wider than modelled: a yell
f=shape('open');f+=J[:,None]*lift(-13.,-.012,-.004);f[:,1]+=.016*wu;f[:,0]+=-x*.10*np.maximum(J*sm(y,.12,.24),wu)
# the corners down, the lower lip pushed up in the middle; tuned for the closed mouth
for s,n in SIDE:
    f=shape('sad'+n);c=np.exp(-((s*x-.158)/.050)**2-((YC-.350)/.080)**2)*sm(z,.05,.15)*(A['nose']<.5)*~inn;md=(np.maximum(lk,wu))*gs(s*x,.0,.075);f[:,1]=-.064*c+.010*md;f[:,0]=s*.004*c;f[:,2]=.004*c+.006*md
# one side of the upper lip up: disgust
for s,n in SIDE:
    f=shape('sneer'+n);c=np.exp(-((s*x-.085)/.050)**2)*sm(y,uy-.02,uy)*(1-sm(y,uy+.02,uy+.09))*sm(z,.12,.2)*(A['nose']<.5)*~inn;f[:,1]=.026*c;f[:,2]=.006*c
# ---- pieces of their own
UV0=lambda px:np.asarray(px,float)/1024
PATCH=dict(neck=(4,892,872,1020),cream=(892,8,964,58),lid=(892,66,964,146),dark=(892,154,924,186),black=(932,154,964,186),light=(972,154,1004,186),wood=(892,196,1012,260),jaw=(892,270,1016,520),pink=(972,66,1012,146))
PC=[]
def piece(name,p,uv,tri,dd=None,ink=True,bw=None,n=None): PC.append(dict(name=name,p=np.array(p,float),uv=np.array(uv,float),t=np.array(tri,int),d=dd or {},ink=ink,bw=bw,n=n))
mid=lambda k:UV0(((PATCH[k][0]+PATCH[k][2])/2,(PATCH[k][1]+PATCH[k][3])/2))
def grid(NX,NY,flip): 
    t=[]
    for r in range(NY-1):
        for c in range(NX-1): a=r*NX+c;q=[(a,a+1,a+NX),(a+1,a+NX+1,a+NX)];t+=[u[::-1] for u in q] if flip else q
    return t
# his eyes: E0..E1 from corner to corner, lower and upper edge of the opening; a real ball surface before the painted one, lids over it
E0,E1=.036,.158;tt=lambda a:np.clip((np.asarray(a)-E0)/(E1-E0),0,1)
hump=lambda a:np.maximum(0,1-np.abs(2*tt(a)-1)**2.4)
lowy=lambda a:.606+.004*tt(a)-.030*hump(a)**.8
topy=lambda a:.612+.006*tt(a)+.022*hump(a)**.8
_g=[(a,v) for a in np.linspace(.050,.17,15) for v in np.linspace(.56,.655,8)];_z=skin(_g);_k=np.isfinite(_z);_g=np.array(_g)[_k];_B=lambda a,v:np.stack([np.ones_like(a),a,a*a,a**3,v-.605,(v-.605)*a,(v-.605)**2],-1);EF=np.linalg.lstsq(_B(_g[:,0],_g[:,1]),_z[_k],rcond=None)[0];_r=(_B(_g[:,0],_g[:,1])@EF-_z[_k]);LIFT=float(np.max(-_r))+.002
eyez=lambda a,v:_B(np.maximum(.056,np.abs(np.asarray(a,float))),np.asarray(v,float))@EF+LIFT+.016*np.maximum(0,1-((np.abs(a)-.097)/.066)**2-((np.asarray(v)-.606)/.045)**2)
NX=11
for s,k in SIDE:
    A_=np.linspace(E0-.004,E1+.004,NX);fl=s<0;x0,y0,x1,y1=PATCH['cream'];p,uv=[],[]
    for r in range(5):
        for a in A_: v=r/4;b_=(lowy(a)-.004)*(1-v)+(topy(a)+.008)*v;p.append((s*a,b_,float(eyez(a,b_))));uv.append(UV0((x0+3+(x1-x0-6)*float(tt(a)),y1-3-(y1-y0-6)*v)))
    piece('eye'+k,p,uv,grid(NX,5,fl),{'low'+k:np.array([(0,0,-.022 if i<NX else 0) for i in range(len(p))])},False)
    # upper lid: rows from the skin over the ball to its edge, then the dark line under it
    def lid(up):
        A2=np.linspace(E0-.008,E1+.010,NX);rows=[(0,1.),(.40,1.),(.8,1.),(1,1.),(1,0)] if up else [(0,1.),(.6,1.),(1,1.),(1,0)];p,uv,sh,wd,br=[],[],[],[],{q:[] for q in('up','down','angry')};x0,y0,x1,y1=PATCH['lid' if up else 'pink'];n=len(rows)
        for i,(v,_) in enumerate(rows):
            for a in A2:
                ed=float(topy(a) if up else lowy(a));rt=ed+(.026 if up else -.020)*(.45+.55*float(hump(a)));y_=rt+(ed-rt)*v;line=i==n-1
                if line: y_-=(.0052 if up else -.0030)*(.4+.6*float(hump(a)))
                def zz(yy): return float(np.nanmin([skin([[a,yy]])[0]-.002,float(eyez(max(a,.045),yy))+.010])) if i==0 else float(eyez(a,yy))+(.0060+.005*np.sin(np.pi*min(v,.8)/.8)) -(.0015 if line else 0)
                z_=zz(y_);p.append((s*a,y_,z_));uv.append(mid('dark') if line or (not up and i==n-2 and 0) else UV0((x0+3+(x1-x0-6)*float(tt(a)),(y0+4+(y1-y0-8)*v) if up else (y1-4-(y1-y0-8)*v))))
                if up: g=v**1.0;t=(float(lowy(a))+.003-ed)*g;sh.append((0,t,zz(y_+t)-z_));t=(.014*g)*float(hump(a));wd.append((0,t,zz(y_+t)-z_))
                else: t=.013*v*float(hump(a));sh.append((0,t,zz(y_+t)-z_));t=-.006*v*float(hump(a));wd.append((0,t,zz(y_+t)-z_))
        p=np.array(p);d={('shut' if up else 'low')+k:np.array(sh),'wide'+k:np.array(wd)}
        if up:
            root=np.repeat([1-v**2 for v,_ in rows],NX)[:,None]
            for q in('up','down','angry'): d[q+k]=brow(q,np.c_[p[:,0],np.maximum(p[:,1],BY(abs(p[:,0]))-.030),p[:,2]],np.zeros(len(p)))*root*.75
        t=grid(NX,n,(s<0)!=up)
        piece(('top' if up else 'bot')+k,p,uv,t,d,False)
    lid(True);lid(False)
    for nme,n,col in(('pupil',16,'black'),('gleam',7,'light')): piece(nme+k,[(s*.09,.60,.3)]*(n+1),[mid(col)]*(n+1),[(0,1+i,1+(i+1)%n) for i in range(n)],{},False)
# ---- jaw floor: from one side of his jaw to the other, sagging a little
def pt(i): return WP[i]
SL=[702,802,813,819,821,807,803];cc=537;rows=[]
fl=[];fuv=[];x0,y0,x1,y1=PATCH['jaw'];NC=7
for r,i in enumerate(SL):
    q=pt(i);sag=[0,.004,.008,.012,.016,.010,.002][r]
    for c in range(NC): u=1-2*c/(NC-1);fl.append((q[0]*u,q[1]-sag*.35*(1-u*u)+(.0 if r else -.012*(1-abs(u))),q[2]-sag*(1-u*u)+(.022*(1-abs(u)) if r==0 else 0)));fuv.append(UV0((x0+4+(x1-x0-8)*c/(NC-1),y0+4+(y1-y0-8)*r/(len(SL)-1))))
fl=np.array(fl);fl[NC//2]=pt(cc)
# ---- neck: from the ring of the old chest up to the stump, thin, two strong cords, an Adam's apple
Lm=lambda i:int(mir[i]);TOPH=[None,None,803,Lm(298),Lm(280),Lm(261),Lm(254),Lm(271),Lm(292),Lm(310),Lm(326),Lm(330),None,None,None]
TP=np.array([(0,0,0) if i is None else pt(i) for i in TOPH]);r_=(len(SL)-1)*NC;TP[0]=fl[r_+3];TP[1]=fl[r_+1]*.5+fl[r_+2]*.5;TP[12]=(.078,.470,-.180);TP[13]=(.042,.478,-.215);TP[14]=(0,.480,-.225)
T_=place(TP);BASE=np.array([(0,.4515,.0012),(.0175,.4575,.0008),(.0385,.477,-.0125),(.0445,.470,-.047),(.036,.488,-.070),(0,.492,-.078)]);ang=lambda q,c:np.arctan2(np.abs(q[:,0]),q[:,2]-c);ta=ang(T_,T_[:,2].mean());ta=np.maximum.accumulate(ta);ta[-1]=np.pi;ba=ang(BASE,-.035);ba[0]=0;ba[-1]=np.pi
B_=np.stack([np.interp(ta,ba,BASE[:,c]) for c in range(3)],1);full=lambda h:np.concatenate([h,(h*[-1,1,1])[1:-1][::-1]]);T_,B_=full(T_),full(B_);NN=len(T_);th=np.r_[ta,-ta[1:-1][::-1]]
CB,CT=B_.mean(0),T_.mean(0);NR=8;np_,nuv,nbw=[],[],[];x0,y0,x1,y1=PATCH['neck']
def bodyw(q):   # whose bones the old skin follows there
    d=((OB['P'][~OUT_B]-q)**2).sum(1);i=np.where(~OUT_B)[0][np.argsort(d)[:3]];return OB['neck'][i].mean()
for r in range(NR):
    t=r/(NR-1);e=sm(t,.25,1.05)*.85+t*.15 if r<NR-1 else 1.;c=CB*(1-t)+CT*t+np.array([0,.006,.020])*np.sin(np.pi*t)
    for i in range(NN):
        q=(B_[i]-CB)*(1-e)+(T_[i]-CT)*e
        if 0<r<NR-1: a=th[i];cord=np.exp(-((abs(a)-.75)/.26)**2)*.0060+np.exp(-((abs(a)-2.35)/.30)**2)*.0045-np.exp(-((abs(a)-1.45)/.35)**2)*.0050+np.exp(-(a/.30)**2)*.0075*np.exp(-((t-.45)/.16)**2);q=q+unit(q*[1,0,1])*cord*np.sin(np.pi*t)**.5
        np_.append(c+q);nuv.append(UV0((x0+3+(x1-x0-6)*(th[i]%(2*np.pi))/(2*np.pi),y0+4+(y1-y0-8)*(1-t))));h=sm(t,.15,.95);k=max(0,1-h)*(bodyw(B_[i])*(1-sm(t,0,.5))+sm(t,0,.5));nbw.append((1-h-k,k,h))
np_=np.array(np_);seam=[]
# under his robe it widens, so that nobody looks past it into him
for i in range(NN): q=np_[i];w_=sm(abs(th[i]),.5,1.1);np_=np.r_[np_,[q+np.array([0,-.030,-.012*(1-w_)])+unit((q-CB)*[1,0,1])*(.030*w_-.012*(1-w_))]];nuv.append(nuv[i]);nbw.append(nbw[i])
nt=[(a,b_,c) for i in range(NN) for a,b_,c in((NR*NN+i,NR*NN+(i+1)%NN,i),(NR*NN+(i+1)%NN,(i+1)%NN,i))]
for r in range(NR-1):
    for i in range(NN):
        a,b_=r*NN+i,r*NN+(i+1)%NN;nt+=[(a,b_,a+NN),(b_,b_+NN,a+NN)]
# the paint sheet of the neck goes round once: the last strip needs points of its own
_n=len(np_);np2,uv2,bw2=list(np_),list(nuv),list(nbw)
for r in range(NR): np2.append(np_[r*NN]);u=nuv[r*NN].copy();u[0]=UV0(x1-3);uv2.append(u);bw2.append(nbw[r*NN])
nt=nt[:2*NN]+[tuple(_n+q//NN if q%NN==0 and max(k%NN for k in t)>NN//2 else q for q in t) for t in nt[2*NN:]]
raw=lambda p:(np.asarray(p)-AT)/SCALE
ftri=grid(NC,len(SL),False);jd=lambda p:None
piece('floor',fl,fuv,ftri,{},True)
piece('neck',raw(np.array(np2)),uv2,nt,{},True,np.array(bw2))
# the floor goes with his jaw: every point as its two ends do
FD={}
_w0=weld(P)[0]
def at(p): return int(np.argmin(((P-p)**2).sum(1)))
ends=[(at(pt(i)),at(pt(int(mir[i])))) for i in SL]
for k in('shut_','open'): FD[k]=np.array([D[k][a]*(1-c/(NC-1))+D[k][b_]*(c/(NC-1)) for a,b_ in ends for c in range(NC)]);FD[k][NC//2]=D[k][at(pt(cc))]
PC[-2]['d']=FD
# and the top ring of the neck with the floor's last row and the stump
nd_={k:np.zeros((len(np2),3)) for k in FD};TR=raw(T_)
for k in FD:
    for i in range(NN):
        q=TR[i];a=at(q) if ((P-q)**2).sum(1).min()<1e-8 else None;v=D[k][a] if a is not None else FD[k][-NC:][np.argmin(((fl[-NC:]-q)**2).sum(1))]
        if a is None and q[2]<-.05: v=np.zeros(3)
        for r,g in((NR-1,1.),(NR-2,.5)): nd_[k][r*NN+i]=v*g
    for r in range(NR): nd_[k][_n+r]=nd_[k][r*NN]
PC[-1]['d']=nd_
# ---- glasses: thick, square, much too big, a bit crooked
GL=dict(w=.130,h=.112,cx=.147,cy=.622,z=.438,t=.030,d=.030,r=.032,yaw=13.,roll=-3.2)
def rim(s):
    c=[];w,h,r=GL['w'],GL['h'],GL['r'];o_=[];rot=np.radians(GL['yaw']*s)
    for k,(qx,qy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for a in(0,45,90): t=np.radians(k*90+a);o_.append((qx*(w-r)+r*np.cos(t),qy*(h-r)+r*np.sin(t)))
    o_=np.array(o_);o_[:,0]*=1-.05*(o_[:,1]<0);n=len(o_);i_=o_*[1-GL['t']/w,1-GL['t']/h];d=GL['d']/2;bev=.94
    L=[(i_,-d),(o_,-d),(o_*1.0,d*.55),((o_*.75+i_*.25)*1.0,d),((o_*.25+i_*.75),d),(i_,d*.55)];p=np.concatenate([np.c_[q,np.full(n,dz)] for q,dz in L]);t=[]
    for k in range(len(L)):
        for i in range(n): a,b_=k*n+i,k*n+(i+1)%n;c_=(k+1)%len(L)*n;t+=[(a,b_,c_+i),(b_,c_+(i+1)%n,c_+i)]
    R=np.array([[np.cos(rot),0,np.sin(rot)],[0,1,0],[-np.sin(rot),0,np.cos(rot)]]);C=np.array([s*GL['cx'],GL['cy'],GL['z']-.018]);return p@R.T+C,t,(np.c_[i_*1.03,np.zeros(n)]@R.T+C)
def bar(a,b_,w,h):
    a,b_=np.array(a,float),np.array(b_,float);f_=unit(b_-a);r=unit(np.cross(f_,[0,1,0]));u=np.cross(r,f_);p=[q+r*w*i+u*h*k for q in(a,b_) for i,k in((-1,-1),(1,-1),(1,1),(-1,1))];return np.array(p),[t for i in range(4) for t in((i,4+i,(i+1)%4),((i+1)%4,4+i,4+(i+1)%4))]+[(0,1,2),(0,2,3),(4,6,5),(4,7,6)]
gp,gt,lp,lt,lu=[],[],[],[],[]
def add(p,t): gt.extend([tuple(k+sum(map(len,gp)) for k in q) for q in t]);gp.append(p)
for s in(1,-1):
    p,t,l=rim(s);add(p,t);k=sum(map(len,lp));lp.append(np.r_[l,l.mean(0)[None]]);lt+=[(k+len(l),k+i,k+(i+1)%len(l)) for i in range(len(l))];q=(l-l.mean(0))[:,:2]/[GL['w'],GL['h']];lu+=[tuple(v) for v in q*.5+.5]+[(.5,.5)]
    e=np.array([s*(GL['cx']+GL['w']*.955),GL['cy']+.055,GL['z']-.018-s*0-np.sin(np.radians(GL['yaw']))*GL['w']*.955]);add(*bar(e,(s*.262,.632,-.060),.011,.015))
add(*bar((-.036,GL['cy']+.030,GL['z']+.006),(.036,GL['cy']+.030,GL['z']+.006),.011,.013))
gp=np.concatenate(gp);lp=np.concatenate(lp)
def crook(p): a=np.radians(GL['roll']);c=np.array([0,GL['cy'],0]);R=np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]]);k=sm(p[:,2],-.06,.10)[:,None];q=(p-c)@R.T+c;return p*(1-k)+q*k
gp,lp=crook(gp),crook(lp);gn=None
_v=gp[np.array(gt)];_u=np.c_[(gp[:,0]*1.3)%1,(gp[:,1]*2.3)%1];x0,y0,x1,y1=PATCH['wood'];gu=np.stack([UV0(x0+4+(x1-x0-8)*np.clip((gp[:,0]+.34)/.68,0,1)),UV0(y0+4+(y1-y0-8)*np.clip((gp[:,1]-.48)/.28,0,1))],1)
piece('glasses',gp,gu,gt,{},True)
LENS=dict(p=lp,t=np.array(lt),u=np.array(lu))
