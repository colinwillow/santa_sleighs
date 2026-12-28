"""python3 nosefix.py plain.glb in.png out.png: the painted edge lines of his nose go (Colin: from an angle they run across it); the outline of the game draws the real edge. Filled from the skin round them, measured on the model, not in the paint."""
import sys,numpy as np;sys.path.insert(0,'/home/user/santa_sleighs/tools/stocky');from glb import Glb
from PIL import Image;from scipy.spatial import cKDTree
g=Glb(sys.argv[1]);P,_,_,F=g.skin();P=np.array(P);P=P/P[:,1].max();F=np.array(F).reshape(-1,3);U=np.array(g.acc(g.prim['attributes']['TEXCOORD_0']),float);T=np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(float);N=T.shape[0]
Y0,X0,Q=[],[],[]
for t in F:
    if not((np.abs(P[t,0])<.03).all() and (P[t,1]>.84).all() and (P[t,1]<.925).all() and (P[t,2]>.02).all()):continue
    u=U[t]*N;a0=np.floor(u.min(0)).astype(int)-1;a1=np.ceil(u.max(0)).astype(int)+1;X,Y=np.meshgrid(np.arange(a0[0],a1[0]+1),np.arange(a0[1],a1[1]+1));a,b,c=u;d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
    if abs(d)<1e-9:continue
    w1=((X+.5-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y+.5-a[1]))/d;w2=((b[0]-a[0])*(Y+.5-a[1])-(X+.5-a[0])*(b[1]-a[1]))/d;w0=1-w1-w2;e=.06;k=(w0>-e)&(w1>-e)&(w2>-e)
    Y0.append(Y[k]);X0.append(X[k]);Q.append(w0[k][:,None]*P[t[0]]+w1[k][:,None]*P[t[1]]+w2[k][:,None]*P[t[2]])
y,x,q=np.concatenate(Y0)%N,np.concatenate(X0)%N,np.concatenate(Q);C=T[y,x];L=C@[.3,.59,.11];X_=np.abs(q[:,0]);H=q[:,1]
zone=(((X_<.0128)&(H>.8605))|((X_<.0112)&(H>.8535)))&(H<.8925)&(q[:,2]>np.percentile(q[:,2],35))&(C[:,0]>C[:,2]*2.2);top0=np.percentile(L[C[:,0]>C[:,2]*2.9],72);dark=zone&(L<top0*.90);tr=cKDTree(q)
dk=cKDTree(q[dark]).query(q)[0]<.0015;fix=zone&dk;top=np.percentile(L[C[:,0]>C[:,2]*2.9],72);good=~dk&(L>top*.95)&(L<top*1.08)&(C[:,0]>C[:,2]*2.9);G=cKDTree(q[good]);d,i=G.query(q[fix],160);w=1/(d+1.2e-3)**2;new=(C[good][i]*w[...,None]).sum(1)/w.sum(1)[:,None];s_=lambda v,a,b:np.clip((v-a)/(b-a),0,1)**2*(3-2*np.clip((v-a)/(b-a),0,1));xf,hf=X_[fix],H[fix];new*=(1-.13*s_(xf,.004,.0085)*(1-s_(xf,.0105,.0128)*.6)-.20*(1-s_(hf,.8545,.8625))-.10*s_(hf,.886,.8925))[:,None]   # a soft shadow down both sides, under the tip and between the brows
edge=np.clip((.0015-cKDTree(q[dark]).query(q[fix])[0])/.0004,0,1)[:,None];T[y[fix],x[fix]]=C[fix]*(1-edge)+new*edge;Image.fromarray(T.clip(0,255).astype('uint8')).save(sys.argv[3]);print('texels',len(q),'painted over',int(fix.sum()))
