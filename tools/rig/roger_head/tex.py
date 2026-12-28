# his paint: skin in the colour of his hands, fine lines and stubble calmed (docs/MODEL_STYLE.md), folds, brows, bags and hair kept; and the patches for the new pieces
from build import *
from scipy import ndimage as nd
from PIL import ImageDraw
def poly(I_,U_,n,sel): 
    im=Image.new('L',(n,n));D_=ImageDraw.Draw(im)
    for t in I_[sel]: D_.polygon([tuple(U_[i]*n) for i in t],fill=255)
    return np.asarray(im)>0
T=RT/255;inn_=poly(RI,RU,2048,inner[W[RI]].any(1)&~nose[W[RI]].any(1));cov=poly(RI,RU,2048,np.ones(len(RI),bool));eyep=poly(RI,RU,2048,np.isin(W[RI],EYE).all(1))
r,g_,b_=T[...,0],T[...,1],T[...,2]
yel=inn_&(g_>.60*r)&(r>.36);yel=nd.binary_dilation(yel,iterations=9)&inn_&~((g_<.55*r)&(r>.6));T[yel]=[.30,.145,.09]
iy,ix=nd.distance_transform_edt(~cov,return_distances=False,return_indices=True);T=T[iy,ix]
# eyeballs out of the skin's sheet: under the lids it goes on in the colour of the lid's edge
T[nd.binary_dilation(eyep,iterations=1)&~nd.binary_erosion(~eyep,iterations=0)]=[.24,.12,.09]
r,g_,b_=T[...,0],T[...,1],T[...,2];lum=T@[.3,.59,.11]
hair=nd.gaussian_filter(((b_/np.maximum(r,.02)>.42)&(g_/np.maximum(r,.02)>.62)|(g_/np.maximum(r,.02)>.66)).astype(float),10);brown=nd.gaussian_filter(((lum<.42)).astype(float),12)
keep=np.clip(sm(hair,.12,.3)+sm(brown,.34,.55)+nd.gaussian_filter(nd.binary_dilation(eyep,iterations=14).astype(float),4)*1.4,0,1)[...,None]
fp=lambda n:np.hypot(*np.mgrid[-n:n+1,-n:n+1])<=n+.3
close=np.stack([nd.grey_erosion(nd.grey_dilation(T[...,c],footprint=fp(5)),footprint=fp(5)) for c in range(3)],2);calm=np.stack([nd.grey_dilation(nd.grey_erosion(close[...,c],footprint=fp(4)),footprint=fp(4)) for c in range(3)],2)
soft=np.stack([nd.gaussian_filter(calm[...,c],2.2) for c in range(3)],2);C=T*.12+soft*.88;C=C*(1-keep)+T*keep
# every spot of the sheet knows where on his head it lies: then folds and shadows can be drawn on the head instead of on the sheet
M_=1024
def onhead():
    pos=np.full((M_,M_,3),np.nan);nor=np.zeros((M_,M_,3))
    for t in RI:
        a,b,c=RU[t]*M_;x0,y0=np.floor(np.minimum(np.minimum(a,b),c)).astype(int)-1;x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)).astype(int)+1;xs,ys=np.meshgrid(np.arange(max(x0,0),min(x1,M_)),np.arange(max(y0,0),min(y1,M_)))
        d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-9 or not xs.size: continue
        px,py=xs+.5-a[0],ys+.5-a[1];v=(px*(c[1]-a[1])-py*(c[0]-a[0]))/d;w_=(py*(b[0]-a[0])-px*(b[1]-a[1]))/d;m=(v>=-.03)&(w_>=-.03)&(v+w_<=1.03);u=1-v-w_
        pos[ys[m],xs[m]]=u[m][:,None]*RP[t[0]]+v[m][:,None]*RP[t[1]]+w_[m][:,None]*RP[t[2]];nor[ys[m],xs[m]]=u[m][:,None]*RN[t[0]]+v[m][:,None]*RN[t[1]]+w_[m][:,None]*RN[t[2]]
    return pos,nor
POS,NOR=onhead();on=np.isfinite(POS[...,0]);PX=np.where(on,POS[...,0],9);PY=np.where(on,POS[...,1],9);PZ=np.where(on,POS[...,2],-9);up_=lambda a:np.asarray(Image.fromarray(a.astype('f4')).resize((2048,2048),Image.BILINEAR))
small=lambda m:np.asarray(Image.fromarray(m).resize((M_,M_)))>0
front=(PZ>.02)&~small(inn_);cheek=front&~nd.binary_dilation(small(poly(RI,RU,2048,nose[W[RI]].all(1))),iterations=2)
# one stroke: points [x, y] seen from the front (both sides), how wide in the middle; it tapers to nothing at both ends
def stroke(pts,wide,sides=(1,-1),blunt=0.):
    q=np.array(pts,float);t=np.linspace(0,1,len(q));tt=np.linspace(0,1,60);k=min(3,len(q)-1);cx=np.polyval(np.polyfit(t,q[:,0],k),tt);cy=np.polyval(np.polyfit(t,q[:,1],k),tt);o=np.zeros((M_,M_))
    for s in sides:
        d=np.full((M_,M_),9.);
        for a,b_,u in zip(cx,cy,tt): d=np.minimum(d,np.hypot(PX*s-a,PY-b_)/(wide*max(blunt,np.sin(np.pi*min(1,max(0,u)))**.7)+1e-4))
        o=np.maximum(o,sm(d,1.12,.88)*cheek)
    return o
# what is his skin colour: the old face, the old hands
def tone(I_,U_,TX,sel):
    u=U_[I_[sel]].mean(1);h,w=TX.shape[:2];c=TX[np.clip((u[:,1]*h).astype(int),0,h-1),np.clip((u[:,0]*w).astype(int),0,w-1)];k=(c[:,0]>c[:,1]*1.2)&(c.sum(1)>.9)&(c[:,1]>c[:,0]*.55);return np.median(c[k],0)
hand=np.isin(OB['J'][np.arange(len(OB['J'])),OB['W'].argmax(1)],[k for k,n in enumerate(JN) if 'Hand' in n and 'gun' not in n]);old=tone(OB['I'],OB['U'],OT/255,(OB['head'][OB['I']].min(1)>.9)&(OB['P'][OB['I']][:,:,2].mean(1)>.12));hnd=tone(OB['I'],OB['U'],OT/255,hand[OB['I']].all(1));new=tone(RI,RU,C,~nose[W[RI]].any(1)&~inner[W[RI]].any(1)&(RP[RI][:,:,2].mean(1)>.1))
if __name__=='__main__': print('skin old',old.round(3),'hands',hnd.round(3),'new',new.round(3))
goal=(old+hnd)/2;k=goal/new;w=1-np.clip(sm(hair,.15,.35)*1.,0,1)[...,None]*.55;C=C*(k*w+(1-w)*k.mean()*np.array([1.,1.,1.02]))
# whole sections in one darker tone with a hard edge: what his nose, brows and chin keep the light from. The light stands straight before and above him, both sides alike
def shaded():
    ys,xs=np.where(on&(PZ>-.05));st_=2;k=(ys%st_==0)&(xs%st_==0);ys,xs=ys[k],xs[k];o=POS[ys,xs]+NOR[ys,xs]*.006;TR=RP[RI];e1,e2=TR[:,1]-TR[:,0],TR[:,2]-TR[:,0];g=np.zeros(len(o))
    for L_ in((0,.80,.60),(.22,.82,.55),(-.22,.82,.55)):
        L_=np.array(L_)/np.linalg.norm(L_);h=np.cross(L_,e2);a=(e1*h).sum(1);ok=np.abs(a)>1e-9;f_=1/np.where(ok,a,1);hit=np.zeros(len(o),bool)
        for c0 in range(0,len(o),4000):
            s=o[c0:c0+4000,None]-TR[None,:,0];u=f_*(s*h).sum(2);q=np.cross(s,e1);v=f_*(q@L_);t=f_*(q*e2).sum(2);hit[c0:c0+4000]=(ok&(u>0)&(v>0)&(u+v<1)&(t>.004)).any(1)
        g+=np.where(hit|((NOR[ys,xs]@L_)<.02),1,0)/3
    m=np.zeros((M_//st_,)*2);m[ys//st_,xs//st_]=g;v_=np.zeros_like(m);v_[ys//st_,xs//st_]=1;b=nd.gaussian_filter(m,4.5)/np.maximum(nd.gaussian_filter(v_,4.5),1e-3);return np.asarray(Image.fromarray(b.astype('f4')).resize((2048,2048),Image.BICUBIC))
eyes_=nd.gaussian_filter(nd.binary_dilation(eyep,iterations=6).astype(float),2)
SHD=(sm(shaded(),.46,.54)*(1-eyes_)*up_(front.astype(float)))[...,None];C=C*(1-SHD+SHD*np.array([.74,.64,.62]))
# a few big folds, clean: forehead, between his brows, under his eyes, beside his nose, from the corner of his mouth to his chin
FOLDS=[([[-.16,.612],[-.08,.628],[0,.622],[.08,.628],[.16,.612]],.0060,(1,)),([[.013,.590],[.020,.562],[.016,.532]],.0055,(1,-1)),([[.090,.412],[.120,.400],[.158,.404],[.196,.432]],.0062,(1,-1)),([[.112,.366],[.170,.330],[.222,.275],[.252,.205]],.0066,(1,-1)),([[.212,.182],[.222,.150],[.214,.118]],.0050,(1,-1))]
INK_=np.zeros((M_,M_))
for q,w_,s_ in FOLDS: INK_=np.maximum(INK_,stroke(q,w_,s_))
INK_=up_(INK_)[...,None]*(1-eyes_[...,None]);C=C*(1-INK_*.90)+INK_*.90*np.array([.34,.155,.105])
# his brows broad and dark, so that they read on a phone
BR=up_(stroke([[.022,.536],[.070,.550],[.130,.556],[.208,.532]],.0240,(1,-1),.55))[...,None];hairs=(.86+.28*nd.gaussian_filter(np.random.default_rng(3).random((2048,2048)),(1.2,5))[...,None]*1.0);C=C*(1-BR)+BR*np.array([.265,.150,.085])*hairs
nz=nd.gaussian_filter(poly(RI,RU,2048,nose[W[RI]].all(1)).astype(float),14)[...,None];C=C*(1-nz+nz*np.array([1.0,.90,.90]))
O_=np.asarray(Image.fromarray((C.clip(0,1)*255).astype('u1')).resize((1024,1024),Image.LANCZOS)).astype(float)/255;O_=O_.copy()
def put(n,a): x0,y0,x1,y1=PATCH[n];O_[y0:y1,x0:x1]=a
x0,y0,x1,y1=PATCH['cream'];v=np.linspace(0,1,y1-y0)[:,None,None];cr_=np.array([.965,.885,.755]);put('cream',cr_*np.where(v<.30,.80,1.)*np.array([1,1,1])+0*v)
_h=np.linspace(0,1,x1-x0)[None,:,None];O_[y0:y1,x0:x1]*=(1-.76*sm(_h,.80,.89))*(1-.7*sm(_h,.07,.02));put('black',np.array([.085,.055,.05]));put('lining',np.array([.17,.19,.07]));put('line',np.array([.20,.105,.085]));put('light',np.array([.98,.95,.88]));v=np.linspace(0,1,50)[:,None,None];put('tooth',np.array([.94,.80,.45])*np.where(v<.22,.80,1.))
# shirt and pencil out of the body's own sheet
hT=OT/255;s0=tone  # the red of his shirt: the commonest one on his back
ub=OB['U'][OB['I'][(OB['P'][OB['I']][:,:,2].mean(1)<-.05)&(OB['P'][OB['I']][:,:,1].mean(1)<-.02)&(OB['P'][OB['I']][:,:,1].mean(1)>-.2)&(OB['head'][OB['I']].max(1)<.1)]].mean(1);cb=hT[(ub[:,1]*1791).astype(int),(ub[:,0]*1791).astype(int)];red=np.median(cb[cb[:,0]>cb[:,1]*2],0)
x0,y0,x1,y1=PATCH['shirt'];v=np.linspace(0,1,y1-y0)[:,None,None];put('shirt',red*np.where((v>.785)&(v<.815)|(v>.93),.52,np.where(v>.815,1.12,1.)))
x0,y0,x1,y1=PATCH['pencil'];(u0,v0),(u1,v1)=PUV;pw=Image.fromarray(OT.astype('u1')).crop((int(u0*1792),int(v0*1792),int(np.ceil(u1*1792)),int(np.ceil(v1*1792)))).resize((x1-x0-4,y1-y0-4),Image.LANCZOS);a=np.pad(np.asarray(pw)/255.,((2,2),(2,2),(0,0)),'edge');put('pencil',a)
SHEET=(O_.clip(0,1)*255).round()
if __name__=='__main__': Image.fromarray(SHEET.astype('u1')).save(S+'sheet.png')
