"""Lays drawn mouths (front pictures) onto a character's own paint and writes the mouth sheet for the game (people/mouths.js). Made for Karen, usable for anybody.
python3 tools/talk/mouths_on.py who.json      who.json: mesh (npz P,F,U of the resting body, y up, z forward), paint, drawings (folder), out (folder), name, cx, cz, size (what the front picture shows, metres),
  mask (polygon in picture points), feather, fine (how much finer than the paint), skin (patch [x0,y0,x1,y1]), face / deep (lips that hang over: how far a face may look away from the front, .04, and how far behind the foremost point it may lie, .006 m), guard (false: the mask lies wholly on the face, dark lines are no background), fit {number: [left, right, top, bottom in the drawing, and where they go]}"""
import sys,json,os,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFilter
C=json.load(open(sys.argv[1]));m=np.load(C['mesh']);P,F,U=m['P'],m['F'],m['U'];W=1024;K=C['fine'];base=Image.open(C['paint']).convert('RGB');N=base.width*K
px=np.stack([((P[:,0]-C['cx'])/C['size']+.5)*W,(.5-(P[:,1]-C['cz'])/C['size'])*W],1)
def ras(t,H,V):
    x0,y0=np.maximum(np.floor(t.min(0)).astype(int)-1,0);x1,y1=np.ceil(t.max(0)).astype(int)+1;x1=min(x1,H-1);y1=min(y1,V-1)
    if x1<x0 or y1<y0:return
    X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));a,b,c=t;d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
    if abs(d)<1e-9:return
    q=((X+.5-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y+.5-a[1]))/d;r=((b[0]-a[0])*(Y+.5-a[1])-(X+.5-a[0])*(b[1]-a[1]))/d;return X,Y,1-q-r,q,r
M=np.array(C['mask'],float);lo,hi=M.min(0)-30,M.max(0)+30;idx=[i for i,t in enumerate(F) if (px[t].max(0)>lo).all() and (px[t].min(0)<hi).all() and P[t,2].max()>0]
Z=np.full((W,W),-9.)
for i in idx:
    r=ras(px[F[i]],W,W)
    if r: X,Y,a,b,c=r;k=(a>=-1e-3)&(b>=-1e-3)&(c>=-1e-3);np.maximum.at(Z,(Y[k],X[k]),(a*P[F[i][0],2]+b*P[F[i][1],2]+c*P[F[i][2],2])[k])
R=[]
for i in idx:
    t=F[i];n=np.cross(P[t[1]]-P[t[0]],P[t[2]]-P[t[0]])
    if n[2]<=C.get('face',.04)*np.linalg.norm(n):continue
    r=ras(U[i]*N,N,N)
    if not r:continue
    X,Y,a,b,c=r;e=2.5*K/max(4,np.sqrt(len(X)*.5));k=(a>=-e)&(b>=-e)&(c>=-e);q=a[...,None]*px[t[0]]+b[...,None]*px[t[1]]+c[...,None]*px[t[2]];z=a*P[t[0],2]+b*P[t[1],2]+c*P[t[2],2];k&=(q>=1).all(-1)&(q<W-3).all(-1)
    qi=q.clip(0,W-1).astype(int);k&=z>Z[qi[...,1],qi[...,0]]-C.get('deep',.006);inn=(a>=0)&(b>=0)&(c>=0);R.append(np.column_stack([X[k],Y[k],q[k],inn[k]]))
R=np.concatenate(R);R=R[np.argsort(R[:,4],kind='stable')]          # points inside a triangle win over its rim
g=Image.new('L',(W,W),0);ImageDraw.Draw(g).polygon([tuple(p) for p in C['mask']],fill=255);g=np.asarray(g.filter(ImageFilter.GaussianBlur(C['feather']))).astype(float)/255
def pick(I,x,y):
    x=x.clip(0,W-2);y=y.clip(0,W-2);a=x.astype(int);b=y.astype(int);u=x-a;v=y-b;s=(lambda w:w[:,None]) if I.ndim==3 else (lambda w:w);return I[b,a]*s((1-u)*(1-v))+I[b,a+1]*s(u*(1-v))+I[b+1,a]*s((1-u)*v)+I[b+1,a+1]*s(u*v)
w=pick(g,R[:,2],R[:,3]);k=w>.004;R,w=R[k],w[k];x,y=R[:,0].astype(int),R[:,1].astype(int)
if 'uv' in C: q=C['uv'];k=(x>=q[0]*K)&(y>=q[1]*K)&(x<q[2]*K)&(y<q[3]*K);R,w,x,y=R[k],w[k],x[k],y[k]     # only this part of the paint
b=[x.min()//K-3,y.min()//K-3,x.max()//K+4,y.max()//K+4];bw,bh=b[2]-b[0],b[3]-b[1];print('box in the paint',b,'size',bw,bh,'points',len(x))
D=C['drawings'];rest=np.asarray(Image.open(D+'0_rest.png').convert('RGB')).astype(float);S=C['skin'];sk=(slice(S[1],S[3]),slice(S[0],S[2]));T=np.asarray(base.crop(b).resize((bw*K,bh*K),Image.BICUBIC)).astype(float)
A=Image.new('RGB',(bw*K*4,bh*K*2));os.makedirs(C['out'],exist_ok=True)
for i,n in enumerate('1_mbp 2_ah 3_eh 4_ee 5_oh 6_oo 7_fv 8_l'.split()):
    I=np.asarray(Image.open(D+n+'.png').convert('RGB')).astype(float);I=np.clip(I*np.median(rest[sk],(0,1))/np.median(I[sk],(0,1)),0,255);X,Y=R[:,2],R[:,3]
    if n[0] in C['fit']: l,r,t,d,L,Q,O,B=C['fit'][n[0]];X=l+(X-L)*(r-l)/(Q-L);Y=t+(Y-O)*(d-t)/(B-O)
    bg=(np.ptp(I,axis=2)<16)&(I.max(2)<95)&C.get('guard',True);bg=np.asarray(Image.fromarray((bg*255).astype('uint8')).filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(4))).astype(float)/255;w1=w*(1-pick(bg,X,Y).clip(0,1))      # never the background behind the face
    o=T.copy();o[y-b[1]*K,x-b[0]*K]=o[y-b[1]*K,x-b[0]*K]*(1-w1[:,None])+pick(I,X,Y)*w1[:,None];o=Image.fromarray(o.clip(0,255).astype('uint8'));A.paste(o,(i%4*bw*K,i//4*bh*K))
    f=(base.resize((N,N),Image.BICUBIC) if i==0 else f0.copy()) if C.get('look') else None
    if f: f0=f.copy();f.paste(o,(b[0]*K,b[1]*K));f.save(C['look']+'p%d.png'%(i+1),compress_level=1)
A.save(C['out']+C['name']+'_mouths.png');print('sheet',A.size,'at',[b[0]/base.width,b[1]/base.width,bw/base.width,bh/base.width])
