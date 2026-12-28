from view import *
import multiprocessing as mp
ON=~KB;ctr=OB['P'][OB['I']].mean(1);noarm=(abs(OB['P'][OB['I']][:,:,0]).max(1)<9)&(OB['cig'][OB['I']].max(1)<.1);cap_=HB|((OB['head'][OB['I']].mean(1)>.5)&(ctr[:,1]>.03));BODY=OB['I'][ON&noarm&~cap_];nO=len(OB['P']);ids=np.where(ON&noarm&~cap_)[0]
HO=OB['head'];HN=WT[:,hd]
def rot(p,w,y,x):
    a,b=np.radians(y),np.radians(x);R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])@np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]]);return p*(1-w[:,None])+(p@R.T)*w[:,None]
J=[(st,t,y,p) for st,t in((0,(0,0)),(1,(0,0)),(2,(35,-12)),(3,(-35,14))) for y in range(0,360,20) for p in(-35,0,35,70)]
def go(a):
    st,t,yaw,pit=a;m_=[shut,wide+up,shut+up,wide+down][st];pn=rot(P1+m_,HN,*t);po=rot(OB['P'],HO,*t);PP=np.r_[po,pn];II=np.r_[BODY,I+nO];S_=420
    # two pictures: which one is in front, seen from its good side or its bad one
    im,tid=render(PP,II,None,None,yaw,pit,(0,-.03,.02),.62,S_,S_,col=np.full((len(II),3),200.),shade=0);v=np.bincount(tid[tid>=0],minlength=len(II))
    bad=(im[...,1]<im[...,0]-60)&(tid>=0);b=np.bincount(tid[bad],minlength=len(II));return v,b
if __name__=='__main__':
    with mp.Pool() as pool: r=pool.map(go,J)
    v=sum(x[0] for x in r);b=sum(x[1] for x in r);np.savez(S+'cull.npz',v=v,b=b,ids=ids);n=len(BODY);print(len(I),'seen',(v[n:]>3).sum(),'seen from behind',(b[n:]>25).sum(),'old behind',(b[:n]>40).sum(),mp.cpu_count())
