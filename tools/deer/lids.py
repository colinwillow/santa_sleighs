# HIS EYES SHUT, for the one on the roof: deer.webp, deer_lit.webp -> deer_shut.webp, deer_shut_lit.webp. Colin's own picture stays as it is.
# The eyes lie cut up on many pieces of the picture, so every dot is looked up on his face first (x to the side, y up, as in deer.glb) and painted there: the lid down to the lower rim, a dark line under it.
#   python3 tools/deer/lids.py mesh.json     from the main folder; mesh.json = { P: [x, y, z, ...], U: [u, v, ...], I: [...] } of the mesh `body` in deer.glb, as three.js reads it
import json,sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter
d=json.load(open(sys.argv[1]));P=np.array(d['P']).reshape(-1,3);U=np.array(d['U']).reshape(-1,2);I=np.array(d['I']).reshape(-1,3)
im=np.array(Image.open('pieces/corner/people/deer.webp').convert('RGB'));N=im.shape[0]
pos=np.full((N,N,3),np.nan)
for t in I:
    u=U[t]*N-.5;lo=np.floor(u.min(0)).astype(int)-2;hi=np.ceil(u.max(0)).astype(int)+2
    xs,ys=np.meshgrid(np.arange(max(lo[0],0),min(hi[0],N-1)+1),np.arange(max(lo[1],0),min(hi[1],N-1)+1))
    a,b,c=u;D=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    if abs(D)<1e-9:continue
    v=((xs-a[0])*(c[1]-a[1])-(ys-a[1])*(c[0]-a[0]))/D;w=((b[0]-a[0])*(ys-a[1])-(b[1]-a[1])*(xs-a[0]))/D
    e=.0 ; big=max(np.ptp(u,0)); m0=-1.5/max(big,1)
    ins=(v>=0)&(w>=0)&(v+w<=1); near=(v>=m0)&(w>=m0)&(v+w<=1-m0)
    p=P[t[0]]+v[...,None]*(P[t[1]]-P[t[0]])+w[...,None]*(P[t[2]]-P[t[0]])
    un=np.isnan(pos[ys,xs,0]); k=ins|(near&un); pos[ys[k],xs[k]]=p[k]
D='pieces/corner/people/'
K=4;W,H=1300*K,800*K
top=[[(280,345),(330,330),(450,322),(560,325),(622,345)],[(690,345),(760,325),(880,330),(960,350),(1003,375)]]
bot=[[(624,385),(606,455),(550,512),(470,545),(395,532),(325,470),(284,395)],[(1005,408),(985,480),(915,540),(835,560),(760,530),(708,455),(690,385)]]
def smooth(p,n=12):
    p=np.array(p,float);q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]);o=[]
    for i in range(1,len(q)-2):
        for t in np.linspace(0,1,n,endpoint=False):o.append(.5*(2*q[i]+(q[i+1]-q[i-1])*t+(2*q[i-1]-5*q[i]+4*q[i+1]-q[i+2])*t*t+(3*q[i]-q[i-1]-3*q[i+1]+q[i+2])*t**3))
    o.append(p[-1]);return [(a*K,b*K) for a,b in o]
fill=Image.new('L',(W,H));line=Image.new('L',(W,H));df,dl=ImageDraw.Draw(fill),ImageDraw.Draw(line)
for a,b in zip(top,bot):
    s=smooth(b);df.polygon([(x*K,y*K) for x,y in a]+s,fill=255)
    for i,(x,y) in enumerate(s):
        r=(5+8*np.sin(np.pi*i/(len(s)-1)))*K;dl.ellipse((x-r,y-r,x+r,y+r),fill=255)
fill=np.array(fill.filter(ImageFilter.GaussianBlur(3*K)),float)/255;line=np.array(line.filter(ImageFilter.GaussianBlur(1.5*K)),float)/255
P0=pos
for n in ('deer','deer_lit'):
    im=np.array(Image.open(D+n+'.webp').convert('RGB')).astype(float);j=((np.arange(im.shape[0])+.5)*P0.shape[0]/im.shape[0]).astype(int);pos=P0[np.ix_(j,j)]
    x=(pos[...,0]+.12)*5000*K;y=(.46-pos[...,1])*5000*K
    ok=~np.isnan(x)&(np.nan_to_num(x,nan=-1)>=0)&(np.nan_to_num(x,nan=-1)<W)&(np.nan_to_num(y,nan=-1)>=0)&(np.nan_to_num(y,nan=-1)<H)&(np.nan_to_num(pos[...,2])>.3)
    xi,yi=x[ok].astype(int),y[ok].astype(int);f=fill[yi,xi][:,None];l=line[yi,xi][:,None]
    lid=((yi/K>270)&(yi/K<330)&(((xi/K>380)&(xi/K<540))|((xi/K>770)&(xi/K<930))))
    c=im[ok];brown=np.median(c[lid],0);dark=np.percentile(c,3,0)
    down=np.clip((yi/K-340)/200,0,1)[:,None];c2=c*(1-f)+brown*(1.04-.2*down)*f;c2=c2*(1-l)+dark*l;im[ok]=c2
    out=D+n.replace('deer','deer_shut')+'.webp';Image.fromarray(np.clip(im,0,255).astype(np.uint8)).save(out,quality=88,method=6);print(n,brown,dark)
