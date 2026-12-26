# gunlady.py, run by finish.py: hair, glasses, face and earrings fixed to the head, buckle and vest buttons each move as one piece with the cloth under them
from collections import defaultdict as _dd
def _w(i): return {me.vertex_groups[g.group].name:g.weight for g in V[int(i)].groups if g.weight>1e-4}
_c=[];_d=set()
for _i in set(rep):
    if _i not in _d: _k=comp(_i);_d|=_k;_c.append(_k)
_c.sort(key=len);_big=np.array(sorted(_c[-1]));_n=0
for _k in _c[:-1]:
    _q=P[sorted(_k)].mean(0);_m=_dd(float);_near=_big[np.argsort(np.linalg.norm(P[_big]-_q,axis=1))[:8]]
    if .68*H<_q[2]<.75*H and abs(_q[0])>.05*H: _m={'mixamorig_Head':1.}
    else:
        for _i in _near:
            for _g,_x in _w(_i).items(): _m[_g]+=_x/8
        _m=dict(sorted(_m.items(),key=lambda t:-t[1])[:4]);_s=sum(_m.values());_m={a:b/_s for a,b in _m.items()}
    for _i in range(len(P)):
        if rep[_i] in _k: setw(_i,_m);_n+=1
print('LOOSE',len(_c)-1,_n)
# everything of the head that isn't neck: from the jaw up fully the head's, soft over the jowls; the vest's shoulders lie further out or behind
_sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))));_n=0
for _i in range(len(P)):
    x,y,z=P[_i]/H;k=max(_sm(.715,.745,z),_sm(.655,.685,z)*_sm(.05,.09,-y))
    if k<=0: continue
    m=_w(_i);t={a:b*(1-k) for a,b in m.items()};t['mixamorig_Head']=t.get('mixamorig_Head',0)+k;setw(_i,t);_n+=1
print('HEAD',_n)
