# all pieces together, a function that lays the shapes as walterhead.js does, and the files
from tex import *
for q in PC:
    for k in q['d']: D.setdefault(k,np.zeros((n0,3)))
names=list(D)
# hair is flat strands: whatever is seen from behind gets a back of its own
def behind():
    seen=np.zeros(len(I),bool);F=unit(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]));Q=np.r_[P,PC[iN]['p'],PC[iF]['p']];T=np.r_[I,PC[iN]['t']+n0,PC[iF]['t']+n0+len(PC[iN]['p'])]
    for yaw in range(0,360,30):
        for pit in(-50,-15,20,55):
            _,t=render(Q,T,None,None,yaw,pit,(0,.55,-.1),1.0,260,260,col=np.zeros((len(T),3)));k,c=np.unique(t[t>=0],return_counts=True);k=k[(c>1)&(k<len(I))];a,e=np.radians(yaw),np.radians(pit);R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);X=np.array([[1,0,0],[0,np.cos(e),-np.sin(e)],[0,np.sin(e),np.cos(e)]]);v=(X@R)[2];seen[k[(F[k]@v)<-.02]]=1
    return seen&(P[I].mean(1)[:,2]<.02)&(P[I].mean(1)[:,1]>.50)
iN=[q['name'] for q in PC].index('neck');iF=[q['name'] for q in PC].index('floor');_c=S+'back%d.npy'%len(I);BK=np.load(_c) if os.path.exists(_c) else behind();np.save(_c,BK);print('strands with a back',BK.sum())
vb,ib=np.unique(I[BK],return_inverse=True);ib=ib.reshape(-1,3)
PA,UA,TA,inkT=[P,P[vb]],[A['U']*UVK,A['U'][vb]*UVK],[I,ib[:,::-1]+n0],[~(inn[I].any(1)),np.ones(len(ib),bool)]
stub=lambda p:np.zeros(len(p));BW=[np.stack([stub(P),stub(P),np.ones(n0)],1),np.tile([0,0,1.],(len(vb),1))];DA={k:[D[k],D[k][vb]] for k in names};where={'back':(n0,len(vb))}
for q in PC:
    a=sum(map(len,PA));where[q['name']]=(a,len(q['p']));PA.append(q['p']);UA.append(q['uv']);TA.append(q['t']+a);inkT.append(np.full(len(q['t']),q['ink']))
    for k in names: DA[k].append(q['d'].get(k,np.zeros((len(q['p']),3))))
    BW.append(q['bw'] if q['bw'] is not None else np.tile([0,0,1.],(len(q['p']),1)))
PA,UA,TA,inkT,BW=map(np.concatenate,(PA,UA,TA,inkT,BW));DA={k:np.concatenate(v) for k,v in DA.items()};n_=len(PA)
# how much a point of his hair swings: the ends of the strands
_p=PA[:n0+len(vb)];sway=np.zeros(n_);sway[:len(_p)]=sm(np.maximum(abs(_p[:,0])*.75,0)-_p[:,2],.36,.68)*(_p[:,1]>.53)*(_p[:,2]<-.12)
EYE=dict(at=[.093,.606],go=[.030,.034,.010],r=.0125)
def face(s={},look=(0,0)):
    p=PA.copy()
    for k,v in s.items(): p+=DA[k]*v
    for sd,k in SIDE:
        cx=sd*EYE['at'][0]+look[0]*EYE['go'][1 if look[0]*sd>0 else 0];cy=EYE['at'][1]+look[1]*EYE['go'][2]+.004*s.get('wide'+k,0)-.006*min(1,s.get('shut'+k,0))
        for n,r0,dx,dy,e in(('pupil',EYE['r'],0,0,.0016),('gleam',.0036,-.0035,.0045,.0028)): i,c=where[n+k];an=np.linspace(0,2*np.pi,c-1,endpoint=False);px=np.r_[0,np.cos(an)]*r0+cx+dx;py=np.r_[0,np.sin(an)]*r0+cy+dy;p[i:i+c]=np.stack([px,py,eyez(px,py)+e],1)
    return place(p)
def nrm(p,T):
    w,_=weld(np.c_[place(PA)]);w=w.copy();w[n0:n0+len(vb)]+=w.max()+1;n=np.cross(p[T[:,1]]-p[T[:,0]],p[T[:,2]]-p[T[:,0]]);s=np.zeros((w.max()+1,3))
    for c in range(3): np.add.at(s,w[T[:,c]],n)
    return unit(s)[w]
SCOWL=dict(shut_=1,sadL=.8,sadR=1,shutL=.30,shutR=.38,angryL=.5,angryR=.7,downR=.3,lowL=.2,lowR=.35)
FACES={'scowl (rest)':dict(s=SCOWL),'closed':dict(s=dict(shut_=1,shutL=.25,shutR=.25)),'half':dict(s=dict(shut_=.5,angryL=.6,angryR=.6,shutL=.1,shutR=.1)),'as modelled':dict(s={}),'wide':dict(s=dict(open=1,angryL=.8,angryR=.8,wideL=.6,wideR=.6)),'eyes shut':dict(s=dict(SCOWL,shutL=1,shutR=1,angryL=0,angryR=0,upL=.3,upR=.3)),'brows up':dict(s=dict(shut_=1,upL=1,upR=1,wideL=.8,wideR=.8)),'squint':dict(s=dict(SCOWL,lowL=1,lowR=1,shutL=.5,shutR=.55,downL=1,downR=1),look=(.8,0))}

if __name__=='__main__':
    import subprocess
    D_='pieces/corner/people/walterhead/';os.makedirs(D_,exist_ok=True);Q=place(PA);N_=nrm(face(SCOWL),TA);soft=np.zeros(n_);wet=np.zeros(n_)
    soft[:n0]=np.where(inn,.92,0);wet[:n0]=np.where(A['kind']>0,1,0)
    for k in 'LR':
        for q_,v in(('eye',.8),('pupil',.8),('gleam',.8),('top',.35),('bot',.35)): i,c=where[q_+k];soft[i:i+c]=v
        for q_ in('eye','pupil','gleam'): i,c=where[q_+k];wet[i:i+c]=1
    N_=unit(N_*(1-soft[:,None])+np.array([0,.25,.97])*soft[:,None])
    # where the neck grows out of the old chest it has the chest's light
    a0,_c0=where['neck']
    for i in range(NN):
        if abs(th[i])<1.2: q=B_[i];N_[a0+i]=unit(OB['N'][~OUT_B][np.argmin(((OB['P'][~OUT_B]-q)**2).sum(1))])
    # outline: at the free ends of flat strands it goes outwards
    NK=nrm(face(SCOWL),TA);wB,_q=weld(PA);e=defaultdict(list);HT=np.r_[I[BK]]
    for t in HT:
        for a_,b_ in((0,1),(1,2),(2,0)): e[tuple(sorted((wB[t[a_]],wB[t[b_]])))].append((t[a_],t[b_],t[3-a_-b_]))
    allE=Counter(tuple(sorted((wB[t[a_]],wB[t[b_]]))) for t in I for a_,b_ in((0,1),(1,2),(2,0)));out_=np.zeros((wB.max()+1,3))
    for k_,l in e.items():
        if allE[k_]==1: a_,b_,c_=l[0];d_=unit(PA[b_]-PA[a_]);v=PA[a_]-PA[c_];v=v-(v@d_)*d_;out_[wB[a_]]+=unit(v);out_[wB[b_]]+=unit(v)
    m=np.linalg.norm(out_[wB],axis=1)>.1;m[n0+len(vb):]=0;NK[m]=unit(unit(out_[wB])[m]+.35*NK[m])
    # no turquoise edge light round his mouth
    lipz=np.zeros(n_);x_,y_,z_=PA[:n0].T;lipz[:n0]=sm(z_,.06,.12)*sm(y_,.17,.23)*(1-sm(y_,.42,.47))*(1-A['nose']);wet=np.maximum(wet,.5*lipz)
    # the line of his hair lies a bit deeper (short normals, walterhead.js): only round the whole tuft, not on every strand
    hair_=(PA[:,2]<-.10)&(PA[:,1]>.45);hair_[n0+len(vb):]=0;NK*=np.where(hair_,.6,1)[:,None]
    eyz=np.zeros(n_);eyz[:n0]=sm(z_,.06,.14)*sm(y_,.42,.47)*(1-sm(y_,.66,.70))*(1-sm(abs(x_),.17,.21))*(1-A['nose']);wet=np.maximum(wet,.5*eyz)
    N_*=(1-.45*wet)[:,None];blob=b'';JS={}
    def put_(k,a,t):
        global blob
        a=np.asarray(a);blob+=b'\0'*(-len(blob)%4);JS[k]=[len(blob),int(a.size),t];blob+=a.astype(dict(s='<i2',S='<u2',b='i1',B='u1')[t]).tobytes()
    put_('p',(Q*1e4).round().ravel(),'s');put_('n',(N_*127).round().ravel(),'b');put_('nk',(NK*127).round().ravel(),'b');put_('u',(UA*65535).round().clip(0,65535).ravel(),'S');put_('i',TA.ravel(),'S');put_('k',TA[inkT].ravel(),'S');put_('w',(BW*200).round().ravel(),'B');put_('sway',(sway*255).round(),'B')
    for k in names:
        d=(DA[k]*SCALE*1e4).round();m=np.where(np.abs(d).max(1)>=1)[0];put_('s_'+k,m,'S');put_('d_'+k,d[m].ravel(),'s')
    put_('gb',np.where(OUT_B)[0],'S');put_('gk',np.where(OUT_K)[0],'S')
    LP=place(LENS['p']);put_('lp',(LP*1e4).round().ravel(),'s');put_('lu',(LENS['u']*65535).round().ravel(),'S');put_('lt',LENS['t'].ravel(),'S')
    J_=dict(bin=JS,shapes=names,n=n_,tris=[len(OB['I']),len(OK['I'])],pts=[len(OB['P']),len(OK['P'])],scale=SCALE,at=AT.tolist(),eye=[float(v) for v in EF],lift=LIFT,pupil={k+s:where[k+s] for s in 'LR' for k in('pupil','gleam')},glasses=where['glasses'],spot=[0,.462,-.035],bones=BONES,see=EYE)
    open(D_+'head.json','w').write(json.dumps(J_,separators=(',',':')));open(D_+'head.bin','wb').write(blob);Image.fromarray(SHEET.astype('u1')).save(D_+'head.webp',quality=90,method=6);subprocess.run([sys.executable,'pieces/corner/santa/lit.py',D_+'head.webp'],check=True);subprocess.run(['node','tools/rig/walter_head/far.mjs'],check=True)
    print('triangles: his model',len(RI),'-> head with neck, eyes, glasses',len(TA),'; old body',len(OB['I']),'-> kept',(~OUT_B[OB['I']].any(1)).sum(),'; ink',len(OK['I']),'-> kept',(~OUT_K[OK['I']].any(1)).sum(),'+',inkT.sum())
