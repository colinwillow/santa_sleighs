# his paint: skin in the colour of his hands, a bit worn, the orange out of it; dots and the orange ends of his hair out, every line of Colin's kept; hair grey-white; and the patches for the new pieces
from build import *
from scipy import ndimage as nd
from PIL import ImageDraw
def poly(I_,U_,n,sel):
    im=Image.new('L',(n,n));D_=ImageDraw.Draw(im)
    for t in I_[sel]: D_.polygon([tuple(U_[i]*n) for i in t],fill=255)
    return np.asarray(im)>0
T=RT/255;cov=poly(RI,RU,2048,np.ones(len(RI),bool));kt=kindw[W[RI]];mouth=poly(RI,RU,2048,kt.min(1)>0)
r,g,b_=T[...,0],T[...,1],T[...,2];lum=T@[.3,.59,.11];sat=1-b_/np.maximum(r,.02)
# small round spots: darker than their surroundings, short in every direction. Lines are long and stay
def dots(L):
    d=nd.median_filter(L,size=25)-L;m=(d>.018)&cov&~mouth;lab,n=nd.label(nd.binary_dilation(m,iterations=1));ob=nd.find_objects(lab);kill=np.zeros(n+1,bool)
    for i,s in enumerate(ob):
        h,w=s[0].stop-s[0].start,s[1].stop-s[1].start
        if max(h,w)<=30 and min(h,w)/max(h,w)>.45: kill[i+1]=1
    return kill[lab]
sheet=nd.median_filter(((g/np.maximum(r,.02)>.74)&(b_/np.maximum(r,.02)>.50)).astype(np.uint8),size=9)>0   # hair, brows, teeth: pale
spot=nd.binary_dilation(dots(lum),iterations=4)&~sheet&cov
def fill(T,m):
    w=nd.gaussian_filter((~m&cov).astype(float),9);o_=T.copy()
    for c in range(3): q=nd.gaussian_filter(np.where(~m&cov,T[...,c],0),9)/np.maximum(w,1e-4);o_[...,c]=np.where(m,q,T[...,c])
    return o_
T=fill(T,spot)
# where on his head every spot of the sheet lies
M_=1024
def onhead():
    pos=np.full((M_,M_,3),np.nan)
    for t in RI:
        a,b,c=RU[t]*M_;x0,y0=np.floor(np.minimum(np.minimum(a,b),c)).astype(int)-1;x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)).astype(int)+1;xs,ys=np.meshgrid(np.arange(max(x0,0),min(x1,M_)),np.arange(max(y0,0),min(y1,M_)));d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-9 or not xs.size: continue
        px,py=xs+.5-a[0],ys+.5-a[1];v=(px*(c[1]-a[1])-py*(c[0]-a[0]))/d;w_=(py*(b[0]-a[0])-px*(b[1]-a[1]))/d;m=(v>=-.03)&(w_>=-.03)&(v+w_<=1.03);u=1-v-w_;pos[ys[m],xs[m]]=u[m][:,None]*RP[t[0]]+v[m][:,None]*RP[t[1]]+w_[m][:,None]*RP[t[2]]
    return pos
POS=onhead();up2=lambda a:np.repeat(np.repeat(a,2,0),2,1);PX,PY,PZ=[up2(POS[...,k]) for k in range(3)];ok=np.isfinite(PX)
# hair: everything that sticks out behind and beside his skull is hair, whatever colour it came in
pale=nd.median_filter(((g/np.maximum(r,.02)>.66)).astype(np.uint8),size=9)>0;sheet=sheet|(pale&ok&(PZ<-.05)&(PY>.44)&(PY<.76));hairy=nd.gaussian_filter(sheet.astype(float),5);tail=ok&(PZ<-.20)&((abs(PX)>.20)|(PZ<-.36))&(PY>.54)&~((abs(PX)<.17)&(PY>.70));hairy=np.where(tail,1,hairy);H=sm(hairy,.35,.65)[...,None]*(~mouth[...,None])
iy,ix=nd.distance_transform_edt(~cov,return_distances=False,return_indices=True);T=T[iy,ix];H=H[iy,ix]
lum=T@[.3,.59,.11]
# what is his skin: his hands and his old face
hU=OB['U'][OB['I']].mean(1);hc=OT[np.clip((hU[:,1]*1792).astype(int),0,1791),np.clip((hU[:,0]*1792).astype(int),0,1791)]/255
hand=np.isin(OB['J'][np.arange(len(OB['J'])),OB['W'].argmax(1)],[k for k,n in enumerate(JN) if 'Hand' in n]);warm=(hc[:,0]>hc[:,1]*1.25)&(hc.sum(1)>1.4)&(hc[:,1]>hc[:,0]*.55);hnd=np.median(hc[hand[OB['I']].all(1)&warm],0);oldf=np.median(hc[(OB['head'][OB['I']].min(1)>.9)&warm],0)
skinm=cov&~sheet&~mouth&(sat>.45)&(lum>.5);now=np.median(T[skinm],0);GOAL=(hnd+oldf)/2*np.array([.985,1.0,1.0])
k=GOAL/now;S1=T*k;ls=lum[...,None];S1=S1*.80+(S1@[.3,.59,.11])[...,None]*GOAL/(GOAL@[.3,.59,.11])*.20
# dark lines stay dark and brown
hm=T[sheet&cov&~mouth&(lum>.55)];hl=np.median(hm@[.3,.59,.11]);HAIR=np.array([.800,.765,.665]);S2=(lum/hl)[...,None]*HAIR;S2=np.where(S2>HAIR,HAIR+(S2-HAIR)*.6,S2)
M3=T*np.array([.93,.97,1.02]);C=S1*(1-H)+S2*H;C=np.where(mouth[iy,ix][...,None],M3,C)
# the painted eyes: under the lids it is lid
E_=ok&(PZ>.1)&(abs(PX)>.036)&(abs(PX)<.166)&(PY>lowy(np.nan_to_num(abs(PX)))-.004)&(PY<topy(np.nan_to_num(abs(PX)))+.010);LIDC=GOAL*np.array([.86,.70,.66]);e_=nd.gaussian_filter(E_.astype(float),2)[...,None];C=C*(1-e_)+LIDC*e_
# redder: nose tip and what hangs under his eyes; darker under brow and nose
ns=np.where(ok&(PZ>.33)&(abs(PX)<.08)&(PY>.31)&(PY<.50),sm(PZ,.36,.47),0);ns=nd.gaussian_filter(ns.astype(float),3)[...,None];C=C*(1-ns*np.array([.0,.13,.12]))
A8=np.asarray(Image.fromarray((C.clip(0,1)*255).astype('u1')).resize((880,880),Image.LANCZOS)).astype(float)/255
SHEET=np.tile(GOAL,(1024,1024,1));SHEET[:880,:880]=A8;UVK=880/1024
def put(n,a): x0,y0,x1,y1=PATCH[n];SHEET[y0:y1,x0:x1]=a
def size(n): x0,y0,x1,y1=PATCH[n];return y1-y0,x1-x0
INK=np.array([.27,.135,.095]);DARK=GOAL*np.array([.76,.64,.62])
h,w=size('cream');v=np.linspace(0,1,h)[:,None,None];q=np.tile(np.array([.93,.875,.755]),(h,w,1));q*=np.where(v<.30,.82,1.);u_=np.linspace(0,1,w)[None,:,None];q=q*(1-.10*(sm(u_,.18,.0)+sm(u_,.82,1.))*np.array([.6,1.6,1.6]));put('cream',q)
h,w=size('lid');v=np.linspace(0,1,h)[:,None,None];q=np.where(v<.30,GOAL*[.80,.68,.64],GOAL*[.93,.80,.77])*np.ones((h,w,1));q=np.where(abs(v-.55)<.022,INK*1.6,q);put('lid',q)
h,w=size('pink');v=np.linspace(0,1,h)[:,None,None];put('pink',np.where(v<.35,GOAL*[.94,.70,.66],GOAL*[.97,.85,.82])*np.ones((h,w,1)))
put('dark',np.array([.20,.105,.085]));put('black',np.array([.075,.05,.045]));put('light',np.array([.98,.96,.90]))
# horn: brown, a few long streaks
h,w=size('wood');R_=np.random.default_rng(5);s_=nd.gaussian_filter(R_.random((h,w)),(1.2,14));s_=(s_-s_.min())/np.ptp(s_);put('wood',(np.array([.375,.225,.130])*(.80+.40*np.round(s_*3)/3)[...,None]))
# one stroke with thin ends
def strokes(h,w,L,wrap=False):
    ys,xs=np.mgrid[0:h,0:w];o_=np.zeros((h,w))
    for pts,wide in L:
        q=np.array(pts,float);tt=np.linspace(0,1,50);t=np.linspace(0,1,len(q));k=min(3,len(q)-1);cx=np.polyval(np.polyfit(t,q[:,0],k),tt)*w;cy=np.polyval(np.polyfit(t,q[:,1],k),tt)*h;d=np.full((h,w),99.)
        for a,c,u in zip(cx,cy,tt):
            dx=xs-a;dx=(dx+w/2)%w-w/2 if wrap else dx;d=np.minimum(d,np.hypot(dx,ys-c)/(wide*np.sin(np.pi*min(1,max(0,u)))**.7+.25))
        o_=np.maximum(o_,sm(d,1.25,.8))
    return o_[...,None]
# neck: u 0 = front middle, .5 = nape; v 0 = under his jaw. Dark under the jaw, cords light with a dark hollow beside them
h,w=size('neck');u=np.linspace(0,1,w)[None,:];v=np.linspace(0,1,h)[:,None];a=np.minimum(u,1-u)*2*np.pi;wob=.035*np.sin(u*2*np.pi*5+1)+.02*np.sin(u*2*np.pi*11);shade_=((v<.30+.14*np.cos(a)+wob)|(abs(a-(.36+.10*v))<.10+.05*v)|(abs(a-1.32+.25*v)<.13)|(abs(a-2.72)<.10+.1*(1-v))).astype(float);shade_=nd.gaussian_filter(shade_,1.1)[...,None]
q=GOAL*(1-shade_)+DARK*shade_;L=[]
for s in(0,1):
    f=lambda a_:(a_/(2*np.pi))%1 if s==0 else (-a_/(2*np.pi))%1
    for a0,a1,v0,v1,wd in((.50,.34,.22,.97,2.6),(.98,.92,.18,.90,2.2),(1.22,1.05,.35,.86,1.6),(1.75,1.55,.15,.80,2.0),(2.15,2.05,.30,.95,1.8),(2.55,2.62,.12,.75,2.2),(.20,.26,.50,.70,1.4),(.74,.66,.45,.78,1.2)): L.append(([[f(a0),v0],[f(a0*.6+a1*.4+.03),(v0+v1)/2],[f(a1),v1]],wd))
ik=strokes(h,w,L,True);q=q*(1-ik*.85)+INK*ik*.85
# at the bottom it has the colour of the old chest where it grows out of it
old=[]
for i in range(NN): d=((OB['P']-B_[i])**2).sum(1)+OUT_B*9;c=OT[int(OB['U'][d.argmin()][1]*1792)%1792,int(OB['U'][d.argmin()][0]*1792)%1792]/255;old.append(c)
old=np.array(old);uu=(th%(2*np.pi))/(2*np.pi);so=np.argsort(uu);edge=np.stack([np.interp(u[0],np.r_[uu[so],1],np.r_[old[so,c],old[so[0],c]]) for c in range(3)],1)[None];fr=(sm(1.0-a,0,.35)*sm(v,.86,.98))[...,None];q=q*(1-fr)+edge*fr;put('neck',q)
# jaw floor: in his own shadow, the edge towards the jaw a bit lighter
h,w=size('jaw');v=np.linspace(0,1,h)[:,None];u=np.linspace(0,1,w)[None,:];wv=.02*np.sin(v*22);e_=nd.gaussian_filter((((abs(u-.5)+wv)<.40)&(v>.10)).astype(float),1.5)[...,None];q=(GOAL*.86)*(1-e_)+DARK*.92*e_;ik=strokes(h,w,[([[.30,.35],[.36,.62],[.34,.95]],2.6),([[.70,.35],[.64,.62],[.66,.95]],2.6),([[.5,.5],[.49,.9]],2.),([[.12,.55],[.18,.85]],2.),([[.88,.55],[.82,.85]],2.)]);put('jaw',q*(1-ik*.8)+INK*ik*.8)
SHEET=(SHEET.clip(0,1)*255).round()
if __name__=='__main__': print('skin now',now.round(3),'goal',GOAL.round(3),'hands',hnd.round(3),'old face',oldf.round(3),'dots',nd.label(spot)[1]);Image.fromarray(SHEET.astype('u1')).save(S+'sheet.png')
