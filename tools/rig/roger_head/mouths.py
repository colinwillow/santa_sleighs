# The drawn mouths on Roger's head. ROGER_MOUTH=drawn python3 -B tools/rig/roger_head/mouths.py plain    front pictures of the bare skin, one per jaw: what gets drawn on (docs/vision/gen_rogermouths.py)
#   ... mouths.py sheet     takes the drawings off those pictures and lays them on the sheet people/rogerhead/drawn/mouths.webp
import os,sys;os.environ['ROGER_MOUTH']='drawn'
from out import *
from scipy import ndimage as nd
import subprocess
DR='images/feedback/push/rogermouth/draw/';os.makedirs(DR,exist_ok=True);VIEW=dict(c=(.012,.085,0),h=.40);N_=1024
A0,M0=where['mouth'];cw,ch=CELL;TRI=T_
# ---- the bare skin of the sheet: what his paint has along the edge, run together softly in between
_b=np.stack([nd.median_filter(SHEET[...,c],7) for c in range(3)],2);ecol=np.array([np.median(_b[max(0,int(v*1024)-4):int(v*1024)+5,max(0,int(u*1024)-4):int(u*1024)+5].reshape(-1,3),0) for u,v in EUV])
def fill(vals,w=cw,h=ch):                       # values at the points -> a picture of one cell; every spot knows its triangle
    o=np.full((h,w,vals.shape[1]),np.nan);q=MUV*[w,h]
    for t in TRI:
        a,b,c=q[t];x0,y0=np.floor(np.minimum(np.minimum(a,b),c)).astype(int)-2;x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)).astype(int)+3;X,Y=np.meshgrid(np.arange(max(0,x0),min(w,x1)),np.arange(max(0,y0),min(h,y1)));d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        px,py=X+.5-a[0],Y+.5-a[1];u=(px*(c[1]-a[1])-py*(c[0]-a[0]))/d;v=(py*(b[0]-a[0])-px*(b[1]-a[1]))/d;m=(u>=-1e-4)&(v>=-1e-4)&(u+v<=1.0001);o[Y[m],X[m]]=((1-u-v)[...,None]*vals[t[0]]+u[...,None]*vals[t[1]]+v[...,None]*vals[t[2]])[m]
    return o
def grow(a):                                    # past the edge the nearest colour goes on
    bad=~np.isfinite(a[...,0]);i=nd.distance_transform_edt(bad,return_distances=False,return_indices=True);return a[i[0],i[1]]
skin_=np.median(ecol[ecol.sum(1)>np.percentile(ecol.sum(1),50)],0)
base=grow(fill(spread(ecol)));INSIDE=np.isfinite(fill(MP)[...,0]);DIST=nd.distance_transform_edt(np.pad(INSIDE,1))[1:-1,1:-1]
base=np.stack([nd.gaussian_filter(base[...,c],5) for c in range(3)],2)*np.clip(DIST/9,0,1)[...,None]+base*(1-np.clip(DIST/9,0,1))[...,None]
# the shadow of his nose, one clean shape
_q=grow(fill(MP));_s=sm(((_q[...,0]/.120)**2+((_q[...,1]-.262)/.036)**2),1.06,.94)[...,None];base=base*(1-_s+_s*np.array([.74,.64,.62]))
def cells(L):
    o=np.zeros((ch*GRID[1],cw*GRID[0],3))
    for i,a in enumerate(L): o[i//GRID[0]*ch:(i//GRID[0]+1)*ch,i%GRID[0]*cw:(i%GRID[0]+1)*cw]=a
    return o
CALM={**{k:0 for k in DA},**{k:v for k,v in SOUR.items() if k!='shut_' and not k.startswith('sad')}}
HP_=OB['P'].copy();HP_[HVB]=hatmove(HP_[HVB]);BI_=OB['I'][~np.isin(OB['I'],GB).any(1)]
# everything in one picture: body sheet, his own, one cell
def picture_(i,cell,yaw=0,pit=0,st=None,n=N_,body=True,**v):
    jw,ee_,oh_=POSE[i];s={**CALM,'open':jw,'ee':ee_,'oh':oh_,**(st or {})};p=face(s);TX=np.zeros((1792,2816+cw,3));TX[:,:1792]=OT;TX[:1024,1792:2816]=SHEET;TX[:ch,2816:]=cell;W_=2816+cw
    ua=UA*[1024/W_,1024/1792]+[1792/W_,0];ua[A0:A0+M0]=(MUV*[cw-1,ch-1]+.5+[2816,0])/[W_,1792];V={**VIEW,**v}
    if not body: return render(p,TA,ua,TX,yaw,pit,V['c'],V['h'],n,n,cull=True)
    return render(np.r_[HP_,p],np.r_[BI_,TA+len(HP_)],np.r_[OB['U']*[1792/W_,1],ua],TX,yaw,pit,V['c'],V['h'],n,n,cull=False)
if __name__=='__main__' and sys.argv[1]=='plain':
    for i,k in enumerate(NAMES):
        r=picture_(i,base);Image.fromarray(np.asarray(r[0]).clip(0,255).astype('u1')).save(DR+'plain_%d.png'%i);print(k,len(r))
SLIM={0:.95,4:.92,9:.88}     # wider than his skin has room for: a little narrower
# in the pictures these were drawn on, his collar still showed through his chin here
SPOTS={2:[(318,764,380,808),(644,764,704,808)],5:[(318,744,368,770),(644,744,698,770)],9:[(326,862,388,932),(632,862,698,932)]}
def sheet():
    L=[]
    for i,k in enumerate(NAMES):
        I_=np.asarray(Image.open(DR+k+'.png').convert('RGB')).astype(float);jw,ee_,oh_=POSE[i];p=face({**CALM,'open':jw,'ee':ee_,'oh':oh_});im,tid=picture_(i,base,body=False)[:2]
        m0=np.where((TA[:,0]>=A0)&(TA[:,0]<A0+M0))[0];mine=np.isin(tid,m0);yy=np.mgrid[:N_,:N_][0];qy=np.where(mine.any(0),mine.argmax(0),0)
        # his nose (whatever lies before the mouth from above) and spots where his clothes came through: the nearest drawn colour instead
        nose_=np.zeros((N_,N_),bool);nt=np.where(tid>=0,P[np.minimum(TA[:,0],n0-1)][tid][...,2]>.335,False)&(np.where(tid>=0,TA[tid][...,0],n0)<n0);nose_=nd.binary_dilation(nd.binary_opening(nt,iterations=2),iterations=9);poke=np.zeros_like(nose_);
        for x0,y0,x1,y1 in SPOTS.get(i,[]): poke[y0:y1,x0:x1]=1
        bad=nose_|poke
        j_=nd.distance_transform_edt(bad,return_distances=False,return_indices=True);I_=I_[j_[0],j_[1]]
        sk=(tid>=0)&~nose_&(yy>380)&(yy<560);sk&=abs(im.astype(float)-SKINC).sum(2)<40;r=np.median(im[sk],0)/np.median(np.asarray(Image.open(DR+k+'.png').convert('RGB'))[sk],0);I_=np.stack([nd.gaussian_filter((I_[...,c]*r[c]).clip(0,255),.7) for c in range(3)],2)
        s_=N_/VIEW['h'];q=p[A0:A0+M0];px=np.c_[(q[:,0]-VIEW['c'][0])*s_+N_/2,N_/2-(q[:,1]-VIEW['c'][1])*s_];px[:,0]=N_/2+(px[:,0]-N_/2)/SLIM.get(i,1);g_=fill(px);ok=np.isfinite(g_[...,0]);o=base.copy()
        got=np.stack([nd.map_coordinates(I_[...,c],[g_[ok][:,1]-.5,g_[ok][:,0]-.5],order=1,mode='nearest') for c in range(3)],1);w=sm(DIST[ok],1.,11.)[:,None];
        # the fold of his cheek belongs where his paint has it, not where a narrowed drawing puts it
        if i in SLIM: _g3=grow(fill(MP))[ok];w=w*(1-sm(abs(_g3[:,0]),*(.208,.214))*sm(_g3[:,1],*(.222,.232)))[:,None]
        o[ok]=o[ok]*(1-w)+got*w;out_=~ok;jj=nd.distance_transform_edt(out_,return_distances=False,return_indices=True);L.append(o[jj[0],jj[1]]);print(k,'colour',r.round(3),'poked',int(poke.sum()))
    return L
D2='pieces/corner/people/rogerhead/drawn/'
if __name__=='__main__' and sys.argv[1]=='sheet':
    L=sheet();os.makedirs(D2,exist_ok=True);np.save(S+'cells.npy',np.array(L));Image.fromarray(cells(L).clip(0,255).astype('u1')).save(D2+'mouths.webp',quality=90,method=6);subprocess.run([sys.executable,'pieces/corner/santa/lit.py',D2+'mouths.webp'],check=True)
    a=[[picture_(i,L[i],yw,0,None,420,h=.44)[0] for i in range(10)] for yw in(0,40,85)];R_=[row(q) for q in a];o=Image.new('RGB',(R_[0].width,sum(r.height for r in R_)));yy=0
    for r in R_: o.paste(r,(0,yy));yy+=r.height
    o.save(S+'check.png');print(S+'check.png')
