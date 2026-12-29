import json,struct,io,numpy as np
from PIL import Image,ImageDraw
b=open('plain.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=bytearray(b[20+n+8:])
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def rd(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];d=np.dtype(CT[a['componentType']]);c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',d.itemsize*c)
    r=np.ndarray((a['count'],c),d,bytes(B),o,(st,d.itemsize)).copy()
    return r,a.get('normalized',False)
p=j['meshes'][0]['primitives'][0];A={k:rd(i) for k,i in p['attributes'].items()};F=rd(p['indices'])[0].reshape(-1,3).astype(int)
print({k:(v[0].dtype,v[0].shape,v[1]) for k,v in A.items()},[x for x in j['nodes'] if 'mesh' in x])
P=A['POSITION'][0].astype(float);m=np.load('mesh.npz');print('same order',len(P)==len(m['P']) and np.abs(m['P']-P).max(),P.min(0),P.max(0),m['P'].min(0),m['P'].max(0))
W=1024;cx,cz,size=0,.81543,.3
fx=lambda P:np.stack([((P[:,0]-cx)/size+.5)*W,(.5-(P[:,1]-cz)/size)*W],1)
# welded points
_,wid=np.unique(np.round(P,5),axis=0,return_inverse=True);wid=wid.ravel();nw=wid.max()+1;WP=np.zeros((nw,3));WP[wid]=P;WF=wid[F]
q=fx(WP);poly=[(292,575),(300,520),(330,480),(385,462),(512,456),(640,462),(700,480),(738,520),(746,575),(738,622),(690,648),(512,660),(340,648),(300,622)]
g=Image.new('L',(W,W),0);ImageDraw.Draw(g).polygon(poly,fill=255);g=np.asarray(g)>0
c=q[WF].mean(1).astype(int).clip(0,W-1);z=WP[WF][:,:,2].mean(1);reg=g[c[:,1],c[:,0]]&(z>.03)
# all corners' faces; fill holes: a face whose three neighbours are in
from collections import defaultdict
def edges(sel):
    E=defaultdict(list)
    for i in np.where(sel)[0]:
        for a,b in ((0,1),(1,2),(2,0)): E[tuple(sorted((WF[i][a],WF[i][b])))].append(i)
    return E
allE=edges(np.ones(len(WF),bool))
for _ in range(6):
    add=0
    for i in np.where(~reg)[0]:
        k=0
        for a,b in ((0,1),(1,2),(2,0)): k+=any(reg[o] for o in allE[tuple(sorted((WF[i][a],WF[i][b])))] if o!=i)
        if k>=2 and z[i]>.02 and abs(WP[WF[i]][:,1].mean()-cz)<.06: reg[i]=True;add+=1
    if not add:break
E=edges(reg);bd={v for e,l in E.items() if len(l)==1 for v in e};ins=sorted(set(WF[reg].ravel())-bd);print('faces',reg.sum(),'inner',len(ins),'rim',len(bd))
N=defaultdict(set)
for a,b_ in E: N[a].add(b_);N[b_].add(a)
idx={v:i for i,v in enumerate(ins)};L=np.zeros((len(ins),)*2);R=np.zeros((len(ins),3))
for v,i in idx.items():
    for o in N[v]:
        L[i,i]+=1
        if o in idx: L[i,idx[o]]-=1
        else: R[i]+=WP[o]
S=np.linalg.solve(L,R);
# a little fullness, so that it is no dent: the harmonic sheet lies behind the lips
q2=WP.copy();q2[ins]=S;r=fx(q2);e=((r[:,0]-515)/200)**2+((r[:,1]-556)/85)**2;q2[ins,2]+=.006*np.clip(1-e[ins],0,1)
def flips(Q):
    t=fx(Q)[WF[reg]];return ((t[:,1,0]-t[:,0,0])*(t[:,2,1]-t[:,0,1])-(t[:,2,0]-t[:,0,0])*(t[:,1,1]-t[:,0,1]))
f=flips(q2);print('turned over',(f>0).sum(),(f<0).sum());b0,b1=fx(q2)[np.unique(WF[reg])].min(0),fx(q2)[np.unique(WF[reg])].max(0);print('front box',b0,b1)
np.savez('reg.npz',reg=reg,q2=q2,wid=wid,b0=b0,b1=b1)
U=A['TEXCOORD_0'][0][F];im=Image.new('L',(1024,1024),0);d=ImageDraw.Draw(im)
for t in U[~reg]: d.polygon([tuple(k*1024) for k in t],fill=255,outline=255)
a=np.asarray(im)>0;SS=np.pad(a.cumsum(0).cumsum(1),((1,0),(1,0)));w,h=(b1-b0)
PICK=None
for s in (.9,.85,.8,.75,.7,.65,.6):
    for rot in (0,1):
        ww,hh=[int(np.ceil((v*s+12)/2)) for v in ((h,w) if rot else (w,h))];o=SS[hh:,ww:]-SS[:-hh,ww:]-SS[hh:,:-ww]+SS[:-hh,:-ww];k=np.argwhere(o==0);
        if rot and len(k) and PICK is None: PICK=(s,*(k[len(k)//2][::-1]*2),ww*2,hh*2)
print('PICK',PICK)
# ---- write the copy: region gets its own points and its own patch of paint
sc_,X0,Y0,PW,PH=PICK;TW=2048
rw=np.unique(WF[reg]);first={};[first.setdefault(w_,i) for i,w_ in enumerate(wid)];src=np.array([first[v] for v in rw]);new={v:len(P)+i for i,v in enumerate(rw)}
f2=fx(q2);uvn=np.stack([(X0+6+(f2[rw,1]-b0[1])*sc_)/TW,(Y0+6+(f2[rw,0]-b0[0])*sc_)/TW],1)
VN=np.zeros((nw,3));fn=np.cross(q2[WF[:,1]]-q2[WF[:,0]],q2[WF[:,2]]-q2[WF[:,0]]);[np.add.at(VN,WF[:,k],fn) for k in range(3)];VN/=np.linalg.norm(VN,axis=1,keepdims=True)+1e-12
OUT={}
for k,(v,_) in A.items():
    a=v[src].copy()
    if k=='POSITION':a=q2[rw]
    if k=='TEXCOORD_0':a=uvn
    if k=='NORMAL':
        a=VN[rw].copy()
    OUT[k]=np.concatenate([v,a.astype(v.dtype)])
F2=F.copy();F2[reg]=np.vectorize(new.get)(WF[reg])
# drop points nobody uses
u=np.unique(F2);mp=-np.ones(len(OUT['POSITION']),int);mp[u]=np.arange(len(u));F2=mp[F2];OUT={k:v[u] for k,v in OUT.items()}
T=np.asarray(Image.open('tex.png').convert('RGB')).copy();R0=np.asarray(Image.open('front.png').convert('RGB')).astype(float)
ww,hh=PW,PH;yy,xx=np.mgrid[0:hh,0:ww];fx_=b0[0]+(xx*0+yy-6+.5)/sc_;fy_=b0[1]+(xx-6+.5)/sc_
fx_=fx_.clip(0,W-2);fy_=fy_.clip(0,W-2);ix,iy=fx_.astype(int),fy_.astype(int);du,dv=(fx_-ix)[...,None],(fy_-iy)[...,None]
T[Y0:Y0+hh,X0:X0+ww]=(R0[iy,ix]*(1-du)*(1-dv)+R0[iy,ix+1]*du*(1-dv)+R0[iy+1,ix]*(1-du)*dv+R0[iy+1,ix+1]*du*dv).clip(0,255)
Image.fromarray(T).save('tex2.png')
def add(b_,mime=None,target=None):
    while len(B)%4:B.append(0)
    v={'buffer':0,'byteOffset':len(B),'byteLength':len(b_)}
    if target:v['target']=target
    B.extend(b_);j['bufferViews'].append(v);return len(j['bufferViews'])-1
for k,v in OUT.items():
    a=j['accessors'][p['attributes'][k]];n_=dict(a);n_.pop('byteOffset',None);n_['bufferView']=add(v.tobytes(),target=34962);n_['count']=len(v)
    if k=='POSITION':n_['min']=v.min(0).tolist();n_['max']=v.max(0).tolist()
    j['accessors'].append(n_);p['attributes'][k]=len(j['accessors'])-1
ix_=F2.astype('<u2');j['accessors'].append({'bufferView':add(ix_.tobytes(),target=34963),'componentType':5123,'count':ix_.size,'type':'SCALAR'});p['indices']=len(j['accessors'])-1
bio=io.BytesIO();Image.fromarray(T).save(bio,'WEBP',quality=95,method=4);j['images'][0].update(bufferView=add(bio.getvalue()),mimeType='image/webp');j['images'][0].pop('uri',None)
# garbage: keep only what is still used
used={j['images'][0]['bufferView']}|{a['bufferView'] for i,a in enumerate(j['accessors']) if i in set(p['attributes'].values())|{p['indices']}|{s['inverseBindMatrices'] for s in j['skins']}}
nb=bytearray();mv={};vs=[]
for i in sorted(used):
    v=dict(j['bufferViews'][i]);o=v.get('byteOffset',0)
    while len(nb)%4:nb.append(0)
    v['byteOffset']=len(nb);nb+=B[o:o+v['byteLength']];mv[i]=len(vs);vs.append(v)
am={};ac=[]
for i in sorted(set(p['attributes'].values())|{p['indices']}|{s['inverseBindMatrices'] for s in j['skins']}): am[i]=len(ac);a=dict(j['accessors'][i]);a['bufferView']=mv[a['bufferView']];ac.append(a)
p['attributes']={k:am[v] for k,v in p['attributes'].items()};p['indices']=am[p['indices']]
for s in j['skins']:s['inverseBindMatrices']=am[s['inverseBindMatrices']]
j['images'][0]['bufferView']=mv[j['images'][0]['bufferView']];j['accessors']=ac;j['bufferViews']=vs
while len(nb)%4:nb.append(0)
j['buffers']=[{'byteLength':len(nb)}];J=json.dumps(j,separators=(',',':')).encode();J+=b' '*(-len(J)%4)
open('smooth.glb','wb').write(struct.pack('<4sII',b'glTF',2,12+8+len(J)+8+len(nb))+struct.pack('<II',len(J),0x4E4F534A)+J+struct.pack('<II',len(nb),0x004E4942)+bytes(nb))
np.savez('mesh2.npz',P=OUT['POSITION'],F=F2,U=OUT['TEXCOORD_0'][F2]);print('points',len(OUT['POSITION']),'faces',len(F2))

import json as js_
q_='/home/user/santa_sleighs/tools/talk/barkeep.json';c=js_.load(open(q_));c.update(face=-1.1,deep=1,uv=[int(X0),int(Y0),int(X0+PW),int(Y0+PH)],mask=[[308,570],[316,522],[340,494],[390,477],[512,470],[634,477],[688,494],[722,522],[731,570],[724,612],[684,634],[512,646],[344,634],[316,612]]);js_.dump(c,open(q_,'w'))
