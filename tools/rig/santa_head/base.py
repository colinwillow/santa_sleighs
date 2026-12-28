# Santa's new head (models/raw/santa_head.glb, Colin's own, only read) onto the body of santa3.glb: python3 -B tools/rig/santa_head/tex.py ; cull.py ; out.py -> pieces/corner/santa/head/ (head.js reads it)
# base: both models in the axes of his head; g: the brows as pieces of their own; build: beard from the lip down over the old one, mouth and brow shapes, hair under the hat; tex: his paint matched to the body's; cull: what is never seen goes, what is seen from behind is doubled; r: the goggle strap; out: ink, list, file
import os,sys,tempfile
from lib import *
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE);os.chdir(os.path.join(HERE,'../../..'));S=os.path.join(tempfile.gettempdir(),'santa_head/');os.makedirs(S,exist_ok=True)
j,b,o=glb('pieces/corner/santa/santa3.glb');sk=j['skins'][0];JN=[j['nodes'][k]['name'] for k in sk['joints']];IB=acc(j,b,o,sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)[JN.index('mixamorig_Head')]
def mesh(n):
    m=j['meshes'][n]['primitives'][0];A=m['attributes'];P=acc(j,b,o,A['POSITION'])@IB[:3,:3].T+IB[:3,3];N=acc(j,b,o,A['NORMAL']);J=acc(j,b,o,A['JOINTS_0']).astype(int);W=acc(j,b,o,A['WEIGHTS_0']);I=acc(j,b,o,m['indices']).astype(int).reshape(-1,3)
    f=lambda t:np.where(np.isin(J,[k for k,x in enumerate(JN) if t(x)]),W,0).sum(1)
    return dict(P=P,N=N,I=I,U=acc(j,b,o,A['TEXCOORD_0']) if 'TEXCOORD_0' in A else None,head=f(lambda x:x=='mixamorig_Head'),hat=f(lambda x:x.startswith('hat')),cig=f(lambda x:x=='cigar'),J=J,W=W)
OB,OK=mesh(0),mesh(1);OT=np.asarray(Image.open('pieces/corner/santa/santa3.webp').convert('RGB')).astype(float)
R=json.load(open('pieces/corner/santa/act/three/hat.json'))
def flags(r): 
    f=np.zeros(r[0],bool)
    for a,c in zip(r[1][::2],r[1][1::2]): f[a:a+c]=1
    return f
HB,HK=flags(R['body']),flags(R['ink'])
j2,b2,o2=glb('models/raw/santa_head.glb');RP,RN,RU,RI=[acc(j2,b2,o2,i) for i in(0,1,2,3)];RI=RI.astype(int).reshape(-1,3);v_=j2['bufferViews'][j2['images'][0]['bufferView']];open(S+'head.png','wb').write(b2[o2+v_.get('byteOffset',0):][:v_['byteLength']]);HT=np.asarray(Image.open(S+'head.png').convert('RGB')).astype(float)
def place(p): return np.stack([p[:,0]*.52,.0301+(p[:,1]-.695)*.45,p[:,2]*.46-.0033],1)
NP=place(RP)
def tcol(U,I,T):
    out=[]
    for w in((1/3,1/3,1/3),(.6,.2,.2),(.2,.6,.2),(.2,.2,.6)):
        u=U[I[:,0]]*w[0]+U[I[:,1]]*w[1]+U[I[:,2]]*w[2];h,wd=T.shape[:2];out.append(T[np.clip((u[:,1]*h).astype(int),0,h-1),np.clip((u[:,0]*wd).astype(int),0,wd-1)])
    return np.median(out,0)
