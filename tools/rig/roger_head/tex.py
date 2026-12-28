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
# what is his skin colour: the old face, the old hands
def tone(I_,U_,TX,sel):
    u=U_[I_[sel]].mean(1);h,w=TX.shape[:2];c=TX[np.clip((u[:,1]*h).astype(int),0,h-1),np.clip((u[:,0]*w).astype(int),0,w-1)];k=(c[:,0]>c[:,1]*1.2)&(c.sum(1)>.9)&(c[:,1]>c[:,0]*.55);return np.median(c[k],0)
hand=np.isin(OB['J'][np.arange(len(OB['J'])),OB['W'].argmax(1)],[k for k,n in enumerate(JN) if 'Hand' in n and 'gun' not in n]);old=tone(OB['I'],OB['U'],OT/255,(OB['head'][OB['I']].min(1)>.9)&(OB['P'][OB['I']][:,:,2].mean(1)>.12));hnd=tone(OB['I'],OB['U'],OT/255,hand[OB['I']].all(1));new=tone(RI,RU,C,~nose[W[RI]].any(1)&~inner[W[RI]].any(1)&(RP[RI][:,:,2].mean(1)>.1))
if __name__=='__main__': print('skin old',old.round(3),'hands',hnd.round(3),'new',new.round(3))
goal=(old+hnd)/2;k=goal/new;w=1-np.clip(sm(hair,.15,.35)*1.,0,1)[...,None]*.55;C=C*(k*w+(1-w)*k.mean()*np.array([1.,1.,1.02]))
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
