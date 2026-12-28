# WALTER'S OWN HEAD (models/raw/walter_head.glb, Colin's model, only read) for the body of oldman.glb. Two spaces: his model as it came (x to his left, y up, z ahead) and the body as it stands with its arms out (1 = half his height); place() goes from the first to the second
import os,sys,tempfile
HERE=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[HERE,os.path.join(HERE,'../roger_head')];os.chdir(os.path.join(HERE,'../../..'))
from lib import *
from collections import Counter,defaultdict
S=os.path.join(os.environ.get('WALTER_TMP') or tempfile.gettempdir(),'walter_head/');os.makedirs(S,exist_ok=True)
sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
gs=lambda x,m,w:np.exp(-((np.asarray(x,float)-m)/w)**2)
unit=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-12)
# ---- the body
j,b,o=glb('pieces/corner/people/oldman.glb');sk=j['skins'][0];JN=[j['nodes'][k]['name'] for k in sk['joints']];BONES=['mixamorig_Spine2','mixamorig_Neck','mixamorig_Head']
def mesh(n):
    m=j['meshes'][n]['primitives'][0];A=m['attributes'];J=acc(j,b,o,A['JOINTS_0']).astype(int);W=acc(j,b,o,A['WEIGHTS_0']);W=W/W.sum(1)[:,None]
    f=lambda x:np.where(J==JN.index(x),W,0).sum(1)
    return dict(P=acc(j,b,o,A['POSITION']),N=unit(acc(j,b,o,A['NORMAL'])),I=acc(j,b,o,m['indices']).astype(int).reshape(-1,3),U=acc(j,b,o,A['TEXCOORD_0']) if 'TEXCOORD_0' in A else None,J=J,W=W,neck=f(BONES[1]),head=f(BONES[2]))
OB,OK=mesh(0),mesh(1);OT=np.asarray(Image.open('pieces/corner/people/oldman.webp').convert('RGB')).astype(float)
def weld(P,n=5): _,w=np.unique(P.round(n),axis=0,return_inverse=True);w=w.ravel();q=np.zeros((w.max()+1,3));q[w]=P;return w,q
OW,OQ=weld(OB['P'],4)
# what of the old one goes: everything of the head, and the front of the neck above the ring where the new neck starts (numbers of the welded points, front middle to the back on his left)
RING=[[1298],[1409,1222],[1526,1105],[1543,1084]]
KEEP=set(sum(RING,[]))|{1312,1160,1475,1085,1548,1032,1611,1125,1506,993,1649,982,1053,1581,943,944,825,826,765,748,1087,1094,1305,1311,1540,1550,1315,1100,1531}
_x=OQ;gone_=(np.array([OB['head'][np.where(OW==i)[0][0]] for i in range(len(_x))])>.15)|(_x[:,1]>.56)
gone_|=(_x[:,1]>.484)&(abs(_x[:,0])<.05)&(_x[:,2]>-.05);gone_[list(KEEP)]=False;gone_[[1101,1532]]=True
OUT_B=gone_[OW]
_d=((OK['P'][:,None]-OQ[None])**2).sum(2);OUT_K=gone_[_d.argmin(1)]|(OK['head']>.3)|(OK['P'][:,1]>.57)
# ---- his own
j2,b2,o2=glb('models/raw/walter_head.glb');_m=j2['meshes'][0]['primitives'][0]['attributes'];RP,RN,RU=[acc(j2,b2,o2,_m[k]) for k in('POSITION','NORMAL','TEXCOORD_0')];RI=acc(j2,b2,o2,j2['meshes'][0]['primitives'][0]['indices']).astype(int).reshape(-1,3);v_=j2['bufferViews'][j2['images'][0]['bufferView']];RT=np.asarray(Image.open(io.BytesIO(b2[o2+v_.get('byteOffset',0):][:v_['byteLength']])).convert('RGB')).astype(float)
W,WP=weld(RP);nw=len(WP);TW=W[RI];mir=np.array([np.argmin(((WP*[-1,1,1]-p)**2).sum(1)) for p in WP])
def both(l): return sorted(set(l)|{int(mir[i]) for i in l})
