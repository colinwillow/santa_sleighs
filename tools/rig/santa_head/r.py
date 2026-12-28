from build import *
T3=P1[I]
at_=np.array([0,.087,-.040]);t=.255;Z=np.array([0,np.sin(t),np.cos(t)]);Q=np.array([0,np.cos(t),-np.sin(t)]);X=np.array([1.,0,0]);R=[]
for k in range(41):
    a=k/40*2*np.pi;d=np.sin(a)*X+np.cos(a)*Z;hs=[]
    for up_ in(-.013,-.006,0,.006,.013):
        o_=at_+Q*up_;e1,e2=T3[:,1]-T3[:,0],T3[:,2]-T3[:,0];h=np.cross(d,e2);A=(e1*h).sum(1);A[abs(A)<1e-12]=1e-12;s_=o_-T3[:,0];uu=(s_*h).sum(1)/A;qq=np.cross(s_,e1);v_=(qq@d)/A;tt=(e2*qq).sum(1)/A;ok=(uu>=0)&(v_>=0)&(uu+v_<=1)&(tt>.05);hs.append(sorted(tt[ok].round(3).tolist()))
    R.append(hs)

h=np.array([r[2][0] for r in R])+.0045;h=(h+h[::-1])/2;o=np.array([np.hypot(np.sin(k/40*2*np.pi)*.144,np.cos(k/40*2*np.pi)*.164) for k in range(41)])
a=np.minimum(np.arange(41),40-np.arange(41));f=sm(a,2.5,5.5);h=np.minimum(h,.146);h=o*(1-f)+h*f
for _ in range(2): h[1:-1]=np.maximum(h[1:-1],(h[:-2]+h[2:])/2)
RING=[round(float(x),4) for x in h]
# his hair lies under the strap, not through it: what stands out there is tied down to it
_v=P1-at_;_a=np.arctan2(_v@X,_v@Z)/(2*np.pi)%1*40;_r=np.hypot(_v@X,_v@Z);_h=abs(_v@Q);_k=(1-sm(_h,.020,.050))*sm(np.minimum(_a,40-_a),9.5,11)*(side==0)*(P1[:,1]>.0);_t=np.interp(_a,np.arange(41),RING)-.005;_n=np.where(_r>_t,1+(_t/np.maximum(_r,1e-6)-1)*_k,1.)
P1[:]=P1+(_n-1)[:,None]*((_v@X)[:,None]*X+(_v@Z)[:,None]*Z)
if __name__=='__main__': print(RING)
