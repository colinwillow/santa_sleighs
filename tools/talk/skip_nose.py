"""python3 nosefix.py plain.glb in.png out.png: the painted edge lines of his nose fade out on the way down (Colin: from an angle they run across it; the crown between the brows stays as painted, and so do the brush marks). Filled from the skin round them, measured on the model, not in the paint."""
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
sm=lambda v,a,b:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1));org=C[:,0]>C[:,2]*2.9;top=np.percentile(L[org],72)
# how much of a dark mark is taken away: nothing at the crown, nearly all halfway down, half under the tip; only near the ridge, never at eyes, lids and nostrils
wide=.0098+.0022*sm(H,.878,.868);take=(1-sm(H,.8765,.8835))*(1-sm(X_,wide-.001,wide+.0022))*(.35+.65*sm(H,.8545,.8615))*(q[:,2]>np.percentile(q[:,2],35))
want=top*(1-.17*sm(X_,.0035,.0085))*(1-.13*(1-sm(H,.856,.866)))          # the light the skin should have there: a shadow down the sides and under the tip
soft=np.minimum(1,(L/want));keep=want*(1-(1-soft)*.24)                    # his own marks stay, at a quarter of their strength
dark=soft<.97;base=C[org&(L>top*.93)&(L<top*1.1)].mean(0);tone=base*(1/(base@[.3,.59,.11]));new=tone*keep[:,None]*.88+C*(keep/np.maximum(L,1))[:,None]*.12
k=(take*dark)[:,None];T[y,x]=C*(1-k)+new*k;Image.fromarray(T.clip(0,255).astype('uint8')).save(sys.argv[3]);print('texels',len(q),'changed',int((k>.02).sum()))
