"""Colin's smooth Skip gets drawn mouths: each front drawing is laid straight from the front onto his own paint (only what the front camera sees, only round the mouth)."""
import sys,numpy as np;sys.path.insert(0,'/home/user/santa_sleighs/tools/stocky');from glb import Glb
from PIL import Image,ImageDraw,ImageFilter
S='/tmp/claude-0/s/765018263269/scratchpad/skip/sm/';M='/home/user/santa_sleighs/images/feedback/push/skip/mouths/'
g=Glb(S+'plain.glb');P,_,_,F=g.skin();P=np.array(P);F=np.array(F).reshape(-1,3);A=g.prim['attributes'];U=np.array(g.acc(A['TEXCOORD_0']),float)
T=np.asarray(Image.open(S+'tex.png').convert('RGB')).astype(float);N=T.shape[0]
px=np.stack([(P[:,0]/.20+.5)*1024,(.5-(P[:,1]-.865)/.20)*1024],1)
def ras(tri2,vals,H,W):      # every pixel of a triangle with its blended values
    x0,y0=np.floor(tri2.min(0)).astype(int)-1;x1,y1=np.ceil(tri2.max(0)).astype(int)+1;x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,W-1),min(y1,H-1)
    if x1<x0 or y1<y0:return None
    X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));a,b,c=tri2;d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
    if abs(d)<1e-9:return None
    w1=((X+.5-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y+.5-a[1]))/d;w2=((b[0]-a[0])*(Y+.5-a[1])-(X+.5-a[0])*(b[1]-a[1]))/d;w0=1-w1-w2;return X,Y,w0,w1,w2
Z=np.full((1024,1024),-9.);near=[t for t in F if (np.abs(P[t,0])<.12).any() and (P[t,1]>.72).any()]
for t in near:
    r=ras(px[t],None,1024,1024)
    if r is None:continue
    X,Y,a,b,c=r;k=(a>=-.001)&(b>=-.001)&(c>=-.001);z=a*P[t[0],2]+b*P[t[1],2]+c*P[t[2],2];np.maximum.at(Z,(Y[k],X[k]),z[k])
# texel -> place in the drawing
MX=np.full((N,N),-1.);MY=MX.copy();SEE=np.zeros((N,N),bool)
for t in near:
    n=np.cross(P[t[1]]-P[t[0]],P[t[2]]-P[t[0]]);n/=np.linalg.norm(n)+1e-12
    if n[2]<.04:continue
    r=ras(U[t]*N,None,N,N)
    if r is None:continue
    X,Y,a,b,c=r;e=1.5/np.sqrt(max(1,len(X)));k=(a>=-e)&(b>=-e)&(c>=-e);q=a[...,None]*px[t[0]]+b[...,None]*px[t[1]]+c[...,None]*px[t[2]];z=a*P[t[0],2]+b*P[t[1],2]+c*P[t[2],2]
    qx=np.clip(q[...,0],0,1022);qy=np.clip(q[...,1],0,1022);k&=z>Z[qy.astype(int),qx.astype(int)]-.012
    MX[Y[k],X[k]]=qx[k];MY[Y[k],X[k]]=qy[k];SEE[Y[k],X[k]]=True
m=Image.new('L',(1024,1024),0);ImageDraw.Draw(m).polygon([(212,462),(385,480),(396,545),(440,578),(480,592),(545,592),(585,578),(628,545),(638,480),(812,462),(828,700),(800,940),(225,940),(196,700)],fill=255);m=np.asarray(m.filter(ImageFilter.GaussianBlur(4))).astype(float)/255
def pick(I,x,y):
    x0=x.astype(int);y0=y.astype(int);fx=(x-x0);fy=(y-y0);s=(lambda v:v[...,None]) if I.ndim==3 else (lambda v:v);return (I[y0,x0]*s((1-fx)*(1-fy))+I[y0,x0+1]*s(fx*(1-fy))+I[y0+1,x0]*s((1-fx)*fy)+I[y0+1,x0+1]*s(fx*fy))
yy,xx=np.where(SEE);x,y=MX[yy,xx],MY[yy,xx];w=pick(m,x,y);k=w>.004;yy,xx,x,y,w=yy[k],xx[k],x[k],y[k],w[k];print('texels',len(yy),'box in the paint',xx.min(),yy.min(),xx.max(),yy.max())
G=np.asarray(Image.open(M+'0_grin.png').convert('RGB')).astype(float);SK=(slice(235,300),slice(470,550));BE=(slice(870,960),slice(380,640))
Image.fromarray(T.astype('uint8')).save(S+'p0.png')
for i,n in enumerate('1_mbp 2_ah 3_eh 4_ee 5_oh 6_oo 7_fv 8_l'.split(),1):
    I=np.asarray(Image.open(M+n+'.png').convert('RGB')).astype(float);gs=G[SK].mean((0,1))/I[SK].mean((0,1));I=np.clip(I*gs,0,255);O=T.copy();O[yy,xx]=O[yy,xx]*(1-w[:,None])+pick(I,x,y)*w[:,None];Image.fromarray(O.astype('uint8')).save(S+'p%d.png'%i)
