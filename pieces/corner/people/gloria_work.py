"""Gloria at work (docs/CLUB.md, picture 10): dark red wool trousers and brown boots painted over the tights and heels, for under the sweater. Only the paint of her legs changes, never her shape.
python3 -I gloria_work.py ../../../models/raw/gloria_open.glb gloria.webp gloria_lit.webp   ->  gloria_work.webp, gloria_work_lit.webp"""
import sys,json,struct
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);B=b[28+n:]
T={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'};C=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)
def acc(i):
    a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];t=np.dtype(T[a['componentType']]);c=C[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride',0) or t.itemsize*c
    x=np.ndarray((a['count'],c),t,B,o,(s,t.itemsize)).copy();return x/np.iinfo(t).max if a.get('normalized') else x
skin=J['skins'][0];names=[J['nodes'][j]['name'].split(':')[-1].replace('mixamorig_','') for j in skin['joints']]
leg={i for i,k in enumerate(names) if any(q in k for q in ('UpLeg','Leg','Foot','Toe'))};shoe={i for i,k in enumerate(names) if 'Foot' in k or 'Toe' in k};hip={i for i,k in enumerate(names) if k=='Hips'}
im=Image.open(sys.argv[2]).convert('RGB');W,H=im.size;ML=Image.new('L',(W,H));MB=Image.new('L',(W,H));dl,db=ImageDraw.Draw(ML),ImageDraw.Draw(MB);ys=[]
prims=[p for m in J['meshes'] for p in m['primitives'] if 'JOINTS_0' in p['attributes']]
P0=np.concatenate([acc(p['attributes']['POSITION']) for p in prims]);lo,hi=P0.min(0),P0.max(0);up=int(np.argmax(hi-lo));print('names',len(names),'up',up,lo,hi)
for p in prims:
    A=p['attributes'];P,U,Jt,Wt=acc(A['POSITION']),acc(A['TEXCOORD_0']),acc(A['JOINTS_0']),acc(A['WEIGHTS_0']);I=acc(p['indices'])[:,0].reshape(-1,3);h=(P[:,up]-lo[up])/(hi-lo)[up]
    w=lambda S:sum(np.where(np.isin(Jt[:,k],list(S)),Wt[:,k],0) for k in range(4));L,F,G=w(leg),w(shoe),w(hip)
    for t in I:
        q=[(U[i][0]%1*W,U[i][1]%1*H) for i in t]
        if max(h[t])<.075 or F[t].mean()>.55: db.polygon(q,255,255)
        elif (L[t].mean()>.5 or G[t].mean()>.6) and h[t].mean()<.40: dl.polygon(q,255,255)
grow=lambda m:np.asarray(m.filter(ImageFilter.MaxFilter(5)))[...,None]/255.
l,bt=grow(ML),grow(MB);print('trousers %.3f boots %.3f'%(l.mean(),bt.mean()))
R=np.random.default_rng(4);y,x=np.mgrid[0:H,0:W];wave=np.sin(x*.9+np.sin(y*.05)*2)*np.sin(y*.55)
for f,o in ((sys.argv[2],'gloria_work.webp'),(sys.argv[3],'gloria_work_lit.webp')):
    i=Image.open(f).convert('RGB');s=i.size;a=np.asarray(i.resize((W,H))).astype(float)/255;g=np.asarray(i.resize((W,H)).filter(ImageFilter.GaussianBlur(14)).convert('L')).astype(float)[...,None]/255
    k=1. if 'lit' not in o else .42;m=np.asarray(ML.filter(ImageFilter.GaussianBlur(20))).astype(float)[...,None]/255
    fold=np.where(g<np.median(g[l[...,0]>.5]),.80,1.);wool=np.array([.46,.085,.080])*fold*(1+.07*wave[...,None])*k;boot=np.array([.34,.215,.125])*(.8+.4*(g>np.median(g[bt[...,0]>.5])))*k
    a=a*(1-l)+wool*l;a=a*(1-bt)+boot*bt;Image.fromarray((a.clip(0,1)*255).round().astype('u1')).resize((1024,1024),Image.LANCZOS).save(o,quality=86,method=6)
