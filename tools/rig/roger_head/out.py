# all pieces together, a function that lays the shapes as rogerhead.js does, and the files
import os
DRAWN=os.environ.get('ROGER_MOUTH')=='drawn'
if DRAWN: from drawn import *
else: from tex import *
names=list(D);off=[n0];PA,UA,TA,inkT=[P],[A['U']],[I],[~(A['inn'][I].min(1)>.5)]
DA={k:[D[k]] for k in names};BW=[np.stack([np.zeros(n0),1-sm(P[:,1],.02,.12)*1.],1)];where={}
BW[0]=np.stack([0*x,(1-sm(y,.03,.13))*.8],1)
for q in PC:
    a=sum(map(len,PA));where[q['name']]=(a,len(q['p']));PA.append(q['p']);UA.append(q['uv']);TA.append(q['t']+a);inkT.append(np.full(len(q['t']),q['ink']))
    for k in names: DA[k].append(q['d'].get(k,np.zeros((len(q['p']),3))))
    BW.append(np.array([(1-w,w) for _z,w in q['bones']]) if q['bones'] else np.zeros((len(q['p']),2)))
PA,UA,TA,inkT,BW=map(np.concatenate,(PA,UA,TA,inkT,BW));DA={k:np.concatenate(v) for k,v in DA.items()}
LV=np.r_[np.where((A['lid']>.08)|(A['und']>.2))[0],[where[t][0]+i for t,v in LINEV for i in range(len(v))]].astype(int)
LK=np.where(LV<n0,A['lid'][np.minimum(LV,n0-1)]>.3,np.array([1. if LINEV[0][0]=='line' else 0]*len(LV)))*1.
for t,v in LINEV: LK[(LV>=where[t][0])&(LV<sum(where[t]))]=t=='line'
LOWER=.026   # the pupil goes down with a heavy lid, so one still sees where he looks
def face(s={},look=(0,0),size=1.):
    s={k:v for k,v in {'press':1,**s}.items() if k in DA};p=PA.copy()
    for k,v in s.items(): p+=DA[k]*v
    q=p[LV];a=abs(q[:,0]);m=(a>.012)&(a<.172);z_=eyez(a,q[:,1])+.0065+.004*LK-.046*(1-bow(np.clip(a,.0165,.1615)))**2;q[:,2]=np.where(m,np.maximum(q[:,2],z_),q[:,2]);p[LV]=q
    for sd,k in((1,'L'),(-1,'R')):
        w=s.get('wide'+k,0);cx=sd*.078+look[0]*(.034 if look[0]*sd>0 else .040);cy=.480+w*.034+look[1]*.012-LOWER*max(0,min(1,s.get('shut'+k,0)))
        for n,r0,dx,dy,e in(('pupil',.0128*size,0,0,.0022),('gleam',.0034,-.0035,.0045,.0036)):
            i,c=where[n+k];an=np.linspace(0,2*np.pi,c-1,endpoint=False);px=np.r_[0,np.cos(an)]*r0+cx+dx;py=np.r_[0,np.sin(an)]*r0*1.05+cy+dy;p[i:i+c]=np.stack([px,py,ez2(px,py)+e],1)
    return place(p)
def nrm(p,I_):
    _,w=np.unique(place(PA).round(5),axis=0,return_inverse=True);w=w.ravel();n=np.cross(p[I_[:,1]]-p[I_[:,0]],p[I_[:,2]]-p[I_[:,0]]);s=np.zeros((w.max()+1,3))
    for c in range(3): np.add.at(s,w[I_[:,c]],n)
    s/=np.linalg.norm(s,axis=1)[:,None]+1e-12;return s[w]
SOUR=dict(shut_=1,angryL=.70,angryR=1,downL=0,downR=.6,shutL=.24,shutR=.36,lowL=.1,lowR=.25,sadL=.45,sadR=1,ears=.25)
FACES={'sour (rest)':dict(s=SOUR),'grumpy':dict(s=dict(shut_=1,angryL=1.2,angryR=1.2,downL=.7,downR=.7,shutL=.12,shutR=.12,lowL=.5,lowR=.5,sadL=1.35,sadR=1.35,ears=-.5)),'scream':dict(s=dict(open=1.1,wideL=.75,wideR=.75,upL=1,upR=1,ears=-.8)),'sceptical':dict(s=dict(shut_=1,upL=1.1,angryR=1.2,downR=.9,shutR=.4,lowR=.6,wideL=.35,smileL=.55,sadR=1.1),look=(.95,-.1)),'asleep':dict(s=dict(shutL=1,shutR=1,upL=.45,upR=.45,open=.25,oh=.3,ears=.9)),'grin':dict(s=dict(shut_=.55,smileL=1.15,smileR=.8,upL=1,angryR=.5,downR=.7,lowR=.8,lowL=.4,shutR=.15,ee=.35),look=(.5,0)),'bored':dict(s=dict(shut_=1,upL=.35,upR=.35,shutL=.56,shutR=.56,sadL=.5,sadR=.5,ears=1.1),look=(-.9,-.6))}
if __name__=='__main__':
    print('triangles',len(I),'with pieces',len(TA),'ink',inkT.sum(),'points',len(PA))
    import subprocess
    D_='pieces/corner/people/rogerhead/'+('drawn/' if DRAWN else '');os.makedirs(D_,exist_ok=True);Q=place(PA);N_=nrm(face(FACES['sour (rest)']['s']),TA);soft_=np.zeros(len(PA));soft_[:n0]=np.where(inn,.92,np.where(A['lid']>.08,.55,0));N_=N_*(1-soft_[:,None])+np.array([0,.25,.97])*soft_[:,None];N_/=np.linalg.norm(N_,axis=1)[:,None];wet=np.zeros(len(PA));wet[:n0]=np.clip(A['inn']+A['top']+A['low'],0,1);N_*=(1-.45*wet)[:,None];blob=b'';J={}
    def put_(k,a,t):
        global blob
        a=np.asarray(a);blob+=b'\0'*(-len(blob)%4);J[k]=[len(blob),int(a.size),t];blob+=a.astype(dict(s='<i2',S='<u2',b='i1',B='u1')[t]).tobytes()
    put_('p',(Q*1e4).round().ravel(),'s');put_('n',(N_*127).round().ravel(),'b');put_('u',(UA*65535).round().clip(0,65535).ravel(),'S');put_('i',TA.ravel(),'S');put_('k',TA[inkT].ravel(),'S');put_('w',(BW*200).round().ravel(),'B')
    for k in names:
        d=(DA[k]*SCALE*1e4).round();m=np.where(np.abs(d).max(1)>=1)[0];put_('s_'+k,m,'S');put_('d_'+k,d[m].ravel(),'s')
    put_('lid',LV,'S');put_('lidk',(LK*1).astype(int),'B');put_('gb',GB,'S');put_('gk',GK,'S');put_('xb',scraps(OB,HB,GB,HVB).ravel(),'S');put_('xk',scraps(OK,HK,GK,HVK).ravel(),'S');print('scraps',len(scraps(OB,HB,GB,HVB)),len(scraps(OK,HK,GK,HVK)));put_('hb',HVB,'S');put_('hk',HVK,'S')
    J=dict(bin=J,shapes=names,n=len(PA),tris=[len(OB['I']),len(OK['I'])],scale=SCALE,at=AT.tolist(),eye=[float(v) for v in EYEP],pupil={k:where[k] for k in('pupilL','gleamL','pupilR','gleamR')},lining=where['lining'],spot=SPOT.tolist(),hat=dict(c=HATC.tolist(),turn=5.,move=HATM.tolist()),**(dict(mouth=where['mouth'],pose=POSE,grid=GRID) if DRAWN else {}))
    open(D_+'head.json','w').write(json.dumps(J,separators=(',',':')));open(D_+'head.bin','wb').write(blob);Image.fromarray(SHEET.astype('u1')).save(D_+'head.webp',quality=90,method=6);subprocess.run([sys.executable,'pieces/corner/santa/lit.py',D_+'head.webp'],check=True)
    subprocess.run(['node','tools/rig/roger_head/far.mjs',D_],check=True)
