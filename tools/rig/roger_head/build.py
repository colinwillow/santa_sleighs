# mesh and shapes. python3 -B tools/rig/roger_head/out.py writes pieces/corner/people/rogerhead/ ; look.py draws the faces without the game
from base import *
sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
gs=lambda x,m,w:np.exp(-((np.asarray(x,float)-m)/w)**2)
SCALE=.60;AT=np.array([.012,-.064,.036])   # from his model to the axes of his head
place=lambda p:np.asarray(p)*SCALE+AT
_,W=np.unique(RP.round(5),axis=0,return_inverse=True);W=W.ravel();nw=W.max()+1;WP=np.zeros((nw,3));WP[W]=RP
mir=np.array([np.argmin(((WP*[-1,1,1])-p@np.eye(3)).__pow__(2).sum(1)) for p in WP])
def both(l): return sorted(set(l)|{int(mir[i]) for i in l})
# ---- his mesh by name (numbers of the welded points, left half)
EDGE=[431,476,557,619,637,636];EYE=both(EDGE+[466,506,547,614,627,432]);BULGE=[438,479,581,640];CREASE=[439,478,567,624,629]
ROOF=both([389,490,385,497,589,634]);TONG=both([380,381,382,383,450,486,503,510,575]);BACK=both([385,497,589,634,383,503,382,510])
UP=both([386,496,574,632]);LOW=both([378,377,376,475,477,484,549,548,573,612,620,654])
val=lambda d:(lambda a:([a.__setitem__(both([k]),v) for k,v in d.items()],a)[1])(np.zeros(nw))
lid=val({431:.8,476:1,557:1,619:1,637:.85,636:.6,438:.22,479:.95,581:.95,640:.72,657:.1,478:.12,567:.14,624:.12,629:.1})
und=val({432:.25,434:.25,466:.7,459:.7,458:.7,502:1,500:.7,554:1,621:.9,643:.45,505:.4,582:.4,639:.35})
x,y,z=WP.T;ax=abs(x)
# where his closed mouth runs: tired, the corners hang
LINE=lambda a:.2275-.62*np.minimum(np.abs(a),.2)**2
UPX=[0,.064,.110,.160,.199];UPY=[.237,.242,.242,.230,.210];UPZ=[.335,.324,.294,.239,.185];LOX=[0,.055,.105,.148,.180,.199];LOY=[.168,.168,.1755,.190,.209,.210]
inner=np.zeros(nw,bool);inner[ROOF+TONG]=1;inner[both([377,477,548,612])]=1;inner[UP]=0
kind=np.zeros(nw);kind[inner]=1
# how much of his jaw a point has
jaw=sm(LINE(x)-y,-.004,.02)*sm(z,.0,.17)*sm(y,.0,.09)*(1-sm(ax,.20,.31));jaw[UP]=0;jaw[ROOF]=0;jaw[both([663])]=.42;jaw[LOW]=1;jaw[both([654])]=.72;jaw[TONG]=1;jaw[both([382,510,575])]=.8;jaw[both([383,503,634])]=.5
nose=(z>.30)&(y>.245)&(ax<.135)|(z>.35)&(y>.236);jaw[nose]=0
rim=np.zeros(nw);rim[both(EDGE+BULGE)]=1;rim2=np.zeros(nw);rim2[both([432,466,506,547,614,627,636,434,459,458,502,554,621,643])]=1
A=dict(rim=rim[W],rim2=rim2[W],P=WP[W],N=RN/np.linalg.norm(RN,axis=1)[:,None],U=RU.copy(),lid=lid[W],und=und[W],jaw=jaw[W],inn=kind[W],top=np.isin(W,UP).astype(float),low=np.isin(W,LOW).astype(float),nose=nose[W].astype(float));I=RI.copy();TW=W[RI]
I=I[~np.isin(TW,EYE).all(1)];ball_gone=1
# finer round eyes and mouth
def finer(A,I,sel,bow=.55):
    n=len(A['P']);key=[tuple(q) for q in A['P'].round(5)];mid={};add={k:[] for k in A};cut={tuple(sorted((key[t[a]],key[t[b]]))) for t in I[sel] for a,b in((0,1),(1,2),(2,0))};out=[]
    def m(i,q):
        k=(min(i,q),max(i,q))
        if k not in mid:
            mid[k]=n+len(add['P']);p,r=A['P'][i],A['P'][q];na,nb=A['N'][i],A['N'][q];c=(p+r)/2
            if na@nb>.3: c=c+bow*((((p-c)@na)*na+((r-c)@nb)*nb)/2)*1.
            for f in A: add[f].append(c if f=='P' else (lambda v:v/np.linalg.norm(v))(na+nb+1e-9) if f=='N' else (A[f][i]+A[f][q])/2)
        return mid[k]
    for t in I:
        e=[tuple(sorted((key[t[a]],key[t[b]]))) in cut for a,b in((0,1),(1,2),(2,0))];s=sum(e)
        if not s: out.append(t);continue
        while (s==1 and not e[0]) or (s==2 and e[2]): t=np.roll(t,-1);e=e[1:]+e[:1]
        a,b_,c=t
        if s==1: q=m(a,b_);out+=[(a,q,c),(q,b_,c)]
        elif s==2: q,r=m(a,b_),m(b_,c);out+=[(q,b_,r),(a,q,r),(a,r,c)]
        else: q,r,u=m(a,b_),m(b_,c),m(c,a);out+=[(a,q,u),(q,b_,r),(u,r,c),(q,r,u)]
    return {k:np.concatenate([A[k],np.array(add[k])]) for k in A},np.array(out)
def near(): c=A['P'][I].mean(1);return (c[:,2]>.05)&(A['nose'][I].max(1)<.5)&((c[:,1]>.40)&(c[:,1]<.58)&(abs(c[:,0])<.21)|(c[:,1]>.12)&(c[:,1]<.27)&(abs(c[:,0])<.23))&(A['inn'][I].min(1)<.9)
A,I=finer(A,I,near());first=len(I)
def lids(): return (A['lid'][I].max(1)>.3)&(A['P'][I][:,:,1].min(1)>.455)
A,I=finer(A,I,lids(),.3)
P=A['P'];n0=len(P);x,y,z=P.T;ax=abs(x);sg=np.where(x>=0,1,-1);J=A['jaw'];inn=A['inn']>.5
# ---- his eyes: a real surface behind the lids
EX=[.0,.018,.050,.078,.103,.145,.163,.19];EZ=[.200,.207,.2275,.233,.2285,.203,.160,.10]
EYEP=np.polyfit([.018,.05,.078,.103,.145,.163],[.207,.2275,.233,.2285,.203,.166],4)
eyez=lambda a,b:np.polyval(EYEP,np.clip(np.abs(a),.012,.172))+.007-5.*(np.asarray(b)-.468)**2
lowy=lambda a:np.interp(np.abs(a),[.018,.042,.066,.102,.145,.163],[.472,.450,.441,.438,.446,.474])
upy=lambda a:np.interp(np.abs(a),[.018,.052,.103,.145,.163],[.487,.492,.492,.487,.478])
bow=lambda a:np.sqrt(np.maximum(0,1-(np.abs((np.abs(a)-.0905)/.0745))**2.6))
D={}
def shape(n): D[n]=np.zeros((n0,3));return D[n]
def halves(n,f):
    for s,k in((1,'L'),(-1,'R')): D[n+k]=f*(sm(s*x,-.03,.03) if n in('up','down','angry') else sg==s)[:,None]
L,Un=A['lid'],A['und']
f=np.zeros((n0,3));e=np.where(L>.3,1,0);edge=L*(np.interp(ax,[.018,.042,.066,.102,.145,.163],[.464,.443,.434,.431,.437,.452])-upy(x));f[:,1]=np.where(L>0,edge,0);f[:,1]+=-.010*gs(ax,.10,.07)*gs(y,.55,.03)*sm(z,.08,.15);f[:,2]+=.012*L*bow(x);halves('shut',f)
f=np.zeros((n0,3));f[:,1]=np.where(L>0,L*.044*bow(x),0)+np.where((L<=.3)&(y>.50),.030*gs(ax,.10,.085)*gs(y,.535,.035)*sm(z,.08,.16),0)*(1-L)-Un*.022*bow(x);halves('wide',f)
f=np.zeros((n0,3));f[:,1]=Un*.018*bow(x);f[:,2]=Un*.004;halves('low',f)
# ---- brows
bw=gs(y,.556,.036)*sm(z,.06,.13)*(1-sm(ax,.20,.27));cr=np.where((L>0)&(L<.3),.55,1)*(L<.3)
bu=np.where(y>.556,gs(y,.556,.082),gs(y,.556,.036))*sm(z,.06,.13)*(1-sm(ax,.20,.27));f=np.zeros((n0,3));f[:,1]=.050*bu*cr*(1-.45*sm(.03-ax,0,.03));f[:,2]=-.004*bw*cr;halves('up',f)
f=np.zeros((n0,3));f[:,1]=-.022*bw*cr;f[:,2]=.012*bw*cr;halves('down',f)
f=np.zeros((n0,3));f[:,1]=(-.056*gs(ax,.040,.055)+.020*gs(ax,.18,.05))*bw*cr;f[:,0]=-sg*.010*gs(ax,.05,.04)*bw*cr;f[:,2]=.016*gs(ax,.05,.05)*bw*cr;halves('angry',f)
# ---- mouth
lip=np.interp(ax,UPX,UPY);lipz=np.interp(ax,UPX,UPZ);lo=np.interp(ax,LOX,LOY);loz=np.interp(ax,[0,.058,.11,.148,.18,.199],[.340,.332,.300,.232,.190,.185])
top=A['top'];ul=np.where(inn|(A['nose']>.5),0,sm(y-lip,-.03,-.002)*(1-sm(y-lip,.004,.05)))*(1-J)*sm(.23-ax,0,.05)*sm(z,.1,.17)
rise=LINE(x)-lo                                       # how far his lower lip has to go up
def under(f,line,j):                                  # whatever is inside goes back behind his lip
    m=inn&(A['jaw']>.01);f[m,1]=np.minimum(P[m,1]+f[m,1],line(x[m])-.022)-P[m,1];f[m,2]-=.05*j;r=inn&(A['jaw']<=.01);f[r,2]-=.03*j;return f
g=.30+.70*sm(y,.03,.15)
f=shape('shut_');k=np.where(J>0,J*g,0);f[:,1]=k*rise;f[:,2]=k*(lipz+.010-loz)*sm(y,.10,.16);f[:,1]+=ul*(LINE(x)+.001-lip);under(f,LINE,1)
def turn(a,hy=.25,hz=-.02): c,s=np.cos(np.radians(a)),np.sin(np.radians(a));dy,dz=y-hy,z-hz;return np.stack([0*x,dy*c-dz*s-dy,dy*s+dz*c-dz],1)
f=shape('open');f+=J[:,None]*turn(22);f[:,2]+=.075*J*(1-sm(y,.16,.26)*.6);f[:,1]+=.012*J;f[:,1]+=.022*ul;f[:,0]+=-x*.10*np.maximum(J,ul);nk=sm(.05-y,0,.05)*sm(z,.0,.1);
f=shape('ee');wd=np.maximum(J*sm(y,.09,.15),ul)*sm(ax,.0,.12);f[:,0]=sg*.030*wd*(1-sm(ax,.21,.30));f[:,1]=.014*wd*sm(ax,.08,.2)-.016*J*g*(1-sm(ax,.15,.2))+.010*ul;f[:,2]=-.022*np.maximum(J*sm(y,.09,.15),ul)*(1-.4*sm(ax,.1,.2))
f=shape('oh');m_=np.maximum(J*sm(y,.09,.15),ul);f[:,0]=-x*.42*m_*sm(.27-ax,0,.06);f[:,2]=.030*m_;f[:,1]=-.020*J*g+.006*ul
c=np.where(inn,.6,1);f=shape('smileL')
for s,nme,a in((1,'smileL',1.),(-1,'smileR',1.)):
    f=np.zeros((n0,3));w=np.exp(-((s*x-.185)/.085)**2-((y-.205)/.055)**2)*sm(z,.02,.12)*(A['nose']<.5);md=np.maximum(J*sm(y,.09,.15),ul)*gs(s*x,-.02,.09);f[:,0]=s*.034*w;f[:,1]=.078*w-.012*md;f[:,2]=-.014*w;ck=np.exp(-((s*x-.20)/.07)**2-((y-.31)/.06)**2)*sm(z,.02,.12)*(A['nose']<.5);f[:,1]+=.016*ck;f[:,2]+=.014*ck;D[nme]=f
# the corner of his mouth hangs, a sour old man
for s,nme in((1,'sadL'),(-1,'sadR')):
    f=np.zeros((n0,3));w=np.exp(-((s*x-.185)/.075)**2-((y-.205)/.055)**2)*sm(z,.02,.12)*(A['nose']<.5);md=np.maximum(J*sm(y,.09,.15),ul)*gs(s*x,.02,.075);f[:,0]=s*.010*w;f[:,1]=-.058*w+.010*md;f[:,2]=.006*w;D[nme]=f
# ---- ears
ew=sm(ax,.30,.44)*sm(y,.24,.30)*(1-sm(y,.52,.58))
f=shape('ears');q=np.radians(22);dx,dy=ax-.31,y-.40;f[:,0]=sg*ew*(dx*np.cos(q)+dy*np.sin(q)-dx);f[:,1]=ew*(-dx*np.sin(q)+dy*np.cos(q)-dy)
# ---- under his hat the skull keeps clear of it
HATC=np.array([0,.25,0]);_a=np.radians(5.);HATR=np.array([[np.cos(_a),-np.sin(_a),0],[np.sin(_a),np.cos(_a),0],[0,0,1]]).T;HATM=np.array([0,.050,-.004]);hatmove=lambda p:(p-HATC)@HATR.T+HATC+HATM
H3=hatmove(OB['P'])[OB['I'][HB]];mid=np.array([.0,.30,.0]);PP=place(P);d=PP-mid;l=np.linalg.norm(d,axis=1);d/=l[:,None]
def ray(o,d,T):
    e1,e2=T[:,1]-T[:,0],T[:,2]-T[:,0];h=np.cross(d,e2);a=(e1*h).sum(1);ok=abs(a)>1e-9;i=1/np.where(ok,a,1);s=o-T[:,0];u=i*(s*h).sum(1);q=np.cross(s,e1);v=i*(q@d);t=i*(e2*q).sum(1);m=ok&(u>=-.01)&(v>=-.01)&(u+v<=1.01)&(t>.01);return t[m].min() if m.any() else 9.
F0=place([0,.44,0]);reach=np.array([ray(mid,q,H3) if p[1]>.20 else 9. for p,q in zip(PP,d)])
f=shape('press');t=np.minimum(l,reach-.010);m=(reach<9)&(t<l)&(ax<.32);f[m]=(d*(t-l)[:,None])[m]/SCALE
# neighbours of what is pressed go along softly
E_=np.unique(np.sort(np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]],1),axis=0);_,wq=np.unique(P.round(5),axis=0,return_inverse=True);wq=wq.ravel();nq=wq.max()+1;Fq=np.zeros((nq,3));np.maximum.at(Fq,wq,0);cnt=np.bincount(wq);Fq=np.stack([np.bincount(wq,f[:,c])/cnt for c in range(3)],1);E_=np.unique(np.sort(wq[E_],1),axis=0)
hard=np.bincount(wq,m)>0
for _i in range(6):
    s_=np.zeros((nq,3));k_=np.zeros(nq)
    for a,b_ in((0,1),(1,0)): np.add.at(s_,E_[:,a],Fq[E_[:,b_]]);np.add.at(k_,E_[:,a],1)
    av=s_/k_[:,None];Fq=np.where(hard[:,None],np.where((np.linalg.norm(av,axis=1)>np.linalg.norm(Fq,axis=1))[:,None],av,Fq),av*.5*sm(place(np.stack([np.bincount(wq,P[:,c])/cnt for c in range(3)],1))[:,1],.20,.29)[:,None])
D['press']=Fq[wq]
# ---- pieces of their own: pos, uv, triangles, the shapes they follow, ink or not, whose bone
UV0=lambda px:np.asarray(px,float)/1024
PATCH=dict(cream=(270,268,300,372),black=(306,268,330,292),light=(306,298,330,322),line=(306,328,330,352),tooth=(336,268,366,318),shirt=(20,430,150,524),lining=(20,560,44,584),pencil=(372,268,520,380))
PC=[]
def piece(name,p,uv,tri,dd=None,ink=True,bones=None): PC.append(dict(name=name,p=np.array(p,float),uv=np.array(uv,float),t=np.array(tri,int),d=dd or {},ink=ink,bones=bones))
NX,NY=9,6
ez2=lambda a,b:eyez(a,b)-.046*(1-bow(a))**2
for s,k in((1,'L'),(-1,'R')):
    p,uv,w=[],[],[];x0,y0,x1,y1=PATCH['cream']
    for r in range(NY):
        for c in range(NX):
            a=.0165+(.1615-.0165)*c/(NX-1);v=r/(NY-1);b0=lowy(a)-.009+(upy(a)-lowy(a)+.017)*v;b1=b0+(-.022*(1-v)+.044*v)*bow(a);p.append((s*a,b0,ez2(a,b0)));w.append((0,b1-b0,ez2(a,b1)-ez2(a,b0)));uv.append(UV0((x0+4+(x1-x0-8)*c/(NX-1),y1-4-(y1-y0-8)*v)))
    tr=[]
    for r in range(NY-1):
        for c in range(NX-1):
            a=r*NX+c;q=[(a,a+1,a+NX),(a+1,a+NX+1,a+NX)];tr+=q if s>0 else [u[::-1] for u in q]
    piece('eye'+k,p,uv,tr,{'wide'+k:np.array(w),'shut'+k:np.array([(0,0,-.03)]*len(w))},False)
for s,k in((1,'L'),(-1,'R')):
    for nme,n,col in(('pupil',14,'black'),('gleam',7,'light')):
        x0,y0,x1,y1=PATCH[col];c=UV0(((x0+x1)/2,(y0+y1)/2));piece(nme+k,[(s*.078,.473,.25)]*(n+1),[c]*(n+1),[(0,1+i,1+(i+1)%n) for i in range(n)],{},False)
# his tooth: over his lower lip, a little crooked
tq=np.array([(-.0205,.006,-.012),(.0205,.006,-.012),(.0185,-.040,-.008),(-.0165,-.037,-.008),(-.0205,.006,.004),(.0205,.006,.004),(.0185,-.040,.004),(-.0165,-.037,.004)]);r_=np.radians(-4);tq=np.stack([tq[:,0]*np.cos(r_)-tq[:,1]*np.sin(r_),tq[:,0]*np.sin(r_)+tq[:,1]*np.cos(r_),tq[:,2]-.42*tq[:,0]],1);root=np.array([.113,.2385,.3035]);x0,y0,x1,y1=PATCH['tooth'];near_=int(np.argmin(((P-[.110,.242,.294])**2).sum(1)))
piece('tooth',tq+root,[UV0((x0+3+(x1-x0-6)*(u+.0205)/.041,y0+3+(y1-y0-6)*(.006-v)/.046)) for u,v in zip([-.0205,.0205,.0185,-.0165]*2,[.006,.006,-.040,-.037]*2)],[(4,7,6),(4,6,5),(0,4,5),(0,5,1),(1,5,6),(1,6,2),(3,2,6),(3,6,7),(0,3,7),(0,7,4)],{k:np.repeat(D[k][near_][None]+([0,0,.020] if k=='shut_' else [0,0,0]),8,0) for k in D if k!='press'})
# the collar of his shirt: closes his body where the old head used to sit. Already in the axes of his head
NA=22;ring=[];cz=.040
def rg(rx,zf,zb,yf,ys,yb,w): 
    o_=[]
    for i in range(NA):
        a=2*np.pi*i/NA;c,s=np.cos(a),np.sin(a);o_.append((s*rx*(1+(.34 if rx>.2 else 0)*max(0,-c)*abs(s)*(1 if s<0 else .5)),ys*(1-c*c)+(yf if c>0 else yb)*c*c,cz+(c*zf if c>0 else c*zb)))
    ring.append((o_,w))
rg(.198,.112,.150,-.125,-.100,-.100,0);rg(.200,.122,.150,-.050,.028,.012,0);rg(.160,.108,.128,-.036,.026,.014,.1);rg(.108,.090,.100,-.036,-.004,.000,.4);rg(.112,.094,.104,-.024,.008,.012,.5);rg(.105,.087,.097,-.014,.018,.022,.6);rg(.092,.076,.085,-.018,.012,.016,.6);rg(.086,.072,.078,-.050,-.03,-.03,.5)
cp=[q for r,_w in ring for q in r];x0,y0,x1,y1=PATCH['shirt'];cu=[UV0((x0+6+(x1-x0-12)*abs(((i/NA*2)%2)-1),y0+6+(y1-y0-12)*[0,.35,.6,.8,.84,.9,.95,1][r])) for r in range(len(ring)) for i in range(NA)]
ct=[u for r in range(len(ring)-1) for i in range(NA) for u in((r*NA+i,r*NA+(i+1)%NA,(r+1)*NA+i),(r*NA+(i+1)%NA,(r+1)*NA+(i+1)%NA,(r+1)*NA+i))]
piece('collar',(np.array(cp)-AT)/SCALE,cu,ct,{},True,[(0,w) for r,w in ring for _j in range(NA)])
# the pencil, his own from the old paint, behind his new ear
q=OB['P'][OB['I']].reshape(-1,3,3);
_,w4=np.unique(OB['P'].round(4),axis=0,return_inverse=True);w4=w4.ravel();import scipy.sparse as sp,scipy.sparse.csgraph as cg
T4=w4[OB['I']];n4=w4.max()+1;_k,l4=cg.connected_components(sp.coo_matrix((np.ones(len(T4)*2),(np.r_[T4[:,0],T4[:,1]],np.r_[T4[:,1],T4[:,2]])),(n4,n4)),False);lt=l4[T4[:,0]];nt=np.bincount(lt);pt=np.where((nt[lt]>70)&(nt[lt]<100)&(OB['head'][OB['I']].min(1)>.9))[0];pv,pi=np.unique(OB['I'][pt],return_inverse=True);pp=OB['P'][pv]
PENCIL=dict(turn=(0,0,0),move=(0,0,0))
pu=OB['U'][pv];PUV=(pu.min(0),pu.max(0));x0,y0,x1,y1=PATCH['pencil'];piece('pencil',(pp-AT)/SCALE,UV0((x0+2,y0+2))+(pu-PUV[0])/(PUV[1]-PUV[0])*UV0((x1-x0-4,y1-y0-4)),pi.reshape(-1,3),{})

# the dark line along his lids: the narrow rim between lid and eye gets a colour of its own
for at,tag in(('rim','line'),('rim2','line2')):
    m=(A[at][I].min(1)>.99)&(A['P'][I].std(1).max(1)>0)
    vv,ii=np.unique(I[m],return_inverse=True);x0,y0,x1,y1=PATCH['line'];piece(tag,P[vv],np.repeat(UV0(((x0+x1)/2,(y0+y1)/2))[None],len(vv),0),ii.reshape(-1,3),{k:D[k][vv] for k in D},True);I=I[~m]
    LINEV=(LINEV if at=='rim2' else [])+[(tag,vv)]

# the old head in his body: its points go into the neck (counts of triangles stay, hat.json and the far lists need them). The hat's own triangles stay and move with hatmove
# the lining of his hat: from below one looks into it (one-sided model)
SPOT=np.array([0,-.02,.03])
def away(O,H):
    p=O['P'];c=p[O['I']].mean(1);ear=H&((c[:,0]<-.22)&(c[:,1]<.188)&(c[:,2]>0)|(c[:,2]<-.118)&(c[:,1]<.225));h=np.zeros(len(p),bool);h[O['I'][H&~ear]]=1;pc=np.zeros(len(p),bool);g=((O['head']+O['hat']>.4)&~h)|np.isin(np.arange(len(p)),O['I'][ear])&~h;
    if O is OB: g[O['I'][[6520,6521]]]=1   # a scrap of strap that hung on the old neck
    return np.where(g&~h)[0],np.where(h)[0]
scraps=lambda O,H,G,V:O['I'][~H&np.isin(O['I'],V).any(1)&~np.isin(O['I'],G).any(1)]   # bits of the old head sewn only to the hat
GB,HVB=away(OB,HB);GK,HVK=away(OK,HK)
hp=hatmove(OB['P']);c=hp[OB['I']].mean(1);m=HB&(c[:,1]>.17)&(c[:,1]<.36)&(c[:,0]>-.24)&~np.isin(OB['I'],GB).any(1);cd=c[:,1]
vv,ii=np.unique(OB['I'][m],return_inverse=True);x0,y0,x1,y1=PATCH['lining'];hn=OB['N'][vv]@HATR.T;piece('lining',(hp[vv]-hn*.003-AT)/SCALE,np.repeat(UV0(((x0+x1)/2,(y0+y1)/2))[None],len(vv),0),ii.reshape(-1,3)[:,::-1],{},False)
