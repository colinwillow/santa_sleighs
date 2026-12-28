from base import *
from scipy import ndimage as nd
from PIL import ImageDraw
import collections
sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
ncol=tcol(RU,RI,HT)
_,W=np.unique(RP.round(5),axis=0,return_inverse=True);W=W.ravel();nw=W.max()+1;WP=np.zeros((nw,3));WP[W]=RP
TW=W[RI]
# ---- brows: flood over cream triangles from a seed in the middle of each
e2t=collections.defaultdict(list)
for k,t in enumerate(TW):
    for a,b in((0,1),(1,2),(2,0)): e2t[tuple(sorted((t[a],t[b])))].append(k)
nb=[[q for a,b in((0,1),(1,2),(2,0)) for q in e2t[tuple(sorted((t[a],t[b])))] if q!=k] for k,t in enumerate(TW)]
cream=ncol[:,2]>.50*ncol[:,0]
cen=RP[RI].mean(1);box=(abs(cen[:,0])>.014)&(abs(cen[:,0])<.29)&(RP[RI][:,:,1].min(1)>.69)&(cen[:,1]<.875)
def flood(sgn):
    ok=box&(cen[:,0]*sgn>0);seed=np.argmin(np.linalg.norm(cen-[sgn*.12,.765,.40],axis=1));S0={seed};st=[seed]
    while st:
        k=st.pop()
        for q in nb[k]:
            if q not in S0 and ok[q] and cream[q]: S0.add(q);st.append(q)
    return S0
if __name__=='__main__':
    B=[flood(1),flood(-1)];print([len(b) for b in B])
    col=ncol.copy();col[list(B[0])]=[60,90,255];col[list(B[1])]=[60,200,90]
    row([render(RP,RI,RU,HT,y,p,(x,.76,.1),.42,700,560,col=col*(.85+.15*np.random.RandomState(2).rand(len(col),1)))[0] for y,p,x in((0,0,0),(55,0,.1),(0,40,0))]).save(S+'g1.png')
