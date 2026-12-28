# ROGER'S OWN HEAD (models/raw/roger_head_clean.glb, Colin's model, only read) for the body of elf.glb. Everything in the axes of his head when he stands straight: x to his left, y up, z ahead, metres
import os,sys,tempfile
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE);os.chdir(os.path.join(HERE,'../../..'))
from lib import *
S=os.path.join(tempfile.gettempdir() if 'ROGER_TMP' not in os.environ else os.environ['ROGER_TMP'],'roger_head/');os.makedirs(S,exist_ok=True)
j,b,o=glb('pieces/corner/people/elf.glb');sk=j['skins'][0];JN=[j['nodes'][k]['name'] for k in sk['joints']];IBA=acc(j,b,o,sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);IB=IBA[JN.index('mixamorig_Head')]
_R=np.linalg.inv(IB)[:3,:3];_R=_R/np.linalg.norm(_R,axis=0);TO=np.eye(4);TO[:3,:3]=_R;TO=TO@IB
def mesh(n):
    m=j['meshes'][n]['primitives'][0];A=m['attributes'];P=acc(j,b,o,A['POSITION'])@TO[:3,:3].T+TO[:3,3];N=acc(j,b,o,A['NORMAL'])@TO[:3,:3].T;N/=np.linalg.norm(N,axis=1)[:,None]+1e-9;J=acc(j,b,o,A['JOINTS_0']).astype(int);W=acc(j,b,o,A['WEIGHTS_0']);I=acc(j,b,o,m['indices']).astype(int).reshape(-1,3);W=W/W.sum(1)[:,None]
    f=lambda t:np.where(np.isin(J,[k for k,x in enumerate(JN) if t(x)]),W,0).sum(1)
    return dict(P=P,N=N,I=I,U=acc(j,b,o,A['TEXCOORD_0']) if 'TEXCOORD_0' in A else None,head=f(lambda x:x=='mixamorig_Head'),neck=f(lambda x:x=='mixamorig_Neck'),hat=f(lambda x:x.startswith('hat')),J=J,W=W)
OB,OK=mesh(0),mesh(1);OT=np.asarray(Image.open('pieces/corner/people/elf.webp').convert('RGB')).astype(float)
NECK=(TO@np.append(np.linalg.inv(IBA[JN.index('mixamorig_Neck')])[:3,3],1))[:3]
R=json.load(open('pieces/corner/santa/act/elf/hat.json'))
def flags(r):
    f=np.zeros(r[0],bool)
    for a,c in zip(r[1][::2],r[1][1::2]): f[a:a+c]=1
    return f
HB,HK=flags(R['body']),flags(R['ink'])
j2,b2,o2=glb('models/raw/roger_head_clean.glb');_m=j2['meshes'][0]['primitives'][0];RP,RN,RU,RI=[acc(j2,b2,o2,i) for i in(_m['attributes']['POSITION'],_m['attributes']['NORMAL'],_m['attributes']['TEXCOORD_0'],_m['indices'])];RI=RI.astype(int).reshape(-1,3);v_=j2['bufferViews'][j2['images'][0]['bufferView']];RT=np.asarray(Image.open(io.BytesIO(b2[o2+v_.get('byteOffset',0):][:v_['byteLength']])).convert('RGB')).astype(float)
