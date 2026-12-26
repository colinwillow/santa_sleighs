"""Crooked, hilly roads for Lower Holly: shapes first, then checked, then built (the idea is Cyanide's tools/tracks: Colin picks by the shape).
A road = corners [x, y, radius, height] in metres (y north), straight between them, a true arc in every corner, height eased between the corners.
python3 tools/roads/roads.py            draws images/feedback/push/map/roads.jpg and prints the checks
python3 tools/roads/roads.py out <name> prints the line as JSON [x, z, height] every 2 m (x, z as in the game, z = -y)"""
import math,sys,json,os
from plans import PLANS
STEP=2.
def line(C,closed):
    n=len(C);P=[];
    def cut(i):
        a,b,c=C[(i-1)%n],C[i],C[(i+1)%n];u=(a[0]-b[0],a[1]-b[1]);v=(c[0]-b[0],c[1]-b[1]);lu,lv=math.hypot(*u),math.hypot(*v);u=(u[0]/lu,u[1]/lu);v=(v[0]/lv,v[1]/lv)
        d=max(-1,min(1,u[0]*v[0]+u[1]*v[1]));t=math.acos(d)
        if math.pi-t<.02: return [(b[0],b[1])],1e9,b
        L=min(b[2]/math.tan(t/2),lu*.499,lv*.499);r=L*math.tan(t/2);m=(u[0]+v[0],u[1]+v[1]);k=math.hypot(*m);D=r/math.sin(t/2);o=(b[0]+m[0]/k*D,b[1]+m[1]/k*D)
        p0=(b[0]+u[0]*L,b[1]+u[1]*L);p1=(b[0]+v[0]*L,b[1]+v[1]*L);a0=math.atan2(p0[1]-o[1],p0[0]-o[0]);a1=math.atan2(p1[1]-o[1],p1[0]-o[0]);w=(a1-a0+math.pi)%(2*math.pi)-math.pi;q=max(2,int(abs(w)*r/1.5))
        return [(o[0]+r*math.cos(a0+w*j/q),o[1]+r*math.sin(a0+w*j/q)) for j in range(q+1)],r,b
    keys=[];rmin=1e9
    for i in range(n):
        if not closed and i in(0,n-1): pts=[(C[i][0],C[i][1])];r=1e9
        else: pts,r,_=cut(i)
        rmin=min(rmin,r);keys.append((len(P)+len(pts)//2,C[i][3],len(C[i])>4 and C[i][4]));P+=pts
    if closed: P.append(P[0])
    S=[0]
    for a,b in zip(P,P[1:]): S.append(S[-1]+math.hypot(b[0]-a[0],b[1]-a[1]))
    kick=[k for *_,k in keys];K=[(S[i],h) for i,h,_ in keys]
    if closed: K=[(K[-1][0]-S[-1],K[-1][1])]+K+[(K[0][0]+S[-1],K[0][1])]
    # a corner's 5th value = a lip there (how sharp, 1.5 to 2)
    # height: a smooth curve through the corners that never overshoots (monotone cubic)
    m=[]
    d=[(K[i+1][1]-K[i][1])/max(.01,K[i+1][0]-K[i][0]) for i in range(len(K)-1)]
    for i in range(len(K)):
        a=d[i-1] if i else 0;b=d[i] if i<len(d) else 0;m.append(0 if a*b<=0 else 2*a*b/(a+b))
    def H(s):
        for i in range(len(K)-1):
            if K[i][0]<=s<=K[i+1][0]:
                h=K[i+1][0]-K[i][0] or 1;t=(s-K[i][0])/h
                # a lip: the climb gets steeper up to its end and stops there, the next piece starts flat (Cyanide's shape 'q'); one takes off
                if not closed and kick[i+1]: return K[i][1]+(K[i+1][1]-K[i][1])*t**kick[i+1]
                return (2*t**3-3*t*t+1)*K[i][1]+(t**3-2*t*t+t)*h*m[i]+(3*t*t-2*t**3)*K[i+1][1]+(t**3-t*t)*h*m[i+1]
        return K[-1][1]
    out=[];j=0;N=max(2,int(S[-1]/STEP))
    for q in range(N+1):
        s=S[-1]*q/N
        while j<len(S)-2 and S[j+1]<s: j+=1
        t=(s-S[j])/max(1e-6,S[j+1]-S[j]);out.append((P[j][0]+(P[j+1][0]-P[j][0])*t,P[j][1]+(P[j+1][1]-P[j][1])*t,H(s),s))
    return out,rmin
def check(plan):
    R=[(r,*line(r['c'],r.get('closed',False))) for r in plan['roads']];bad=[];cross=[];g=0
    for r,L,rm in R:
        if rm<6.5: bad.append('%s: corner radius %.1f m'%(r['n'],rm))
        e=max(abs(b[2]-a[2])/STEP for a,b in zip(L,L[1:]));g=max(g,e)
        if e>r.get('steep',.2): bad.append('%s: %d %% steep'%(r['n'],e*100))
    A=[(i,k,p) for i,(r,L,_) in enumerate(R) for k,p in enumerate(L)];near={}
    for x in range(len(A)):
        i,k,p=A[x]
        for y in range(x+1,len(A)):
            j,l,q=A[y]
            d=math.hypot(p[0]-q[0],p[1]-q[1])
            if d>9: continue
            if i==j:
                T=R[i][1][-1][3];s=abs(p[3]-q[3]);s=min(s,T-s) if R[i][0].get('closed') else s
                if s<34: continue
            z=abs(p[2]-q[2])
            key=(i,j,round((p[0]+q[0])/60),round((p[1]+q[1])/60))
            if key not in near or d<near[key][0]: near[key]=(d,z,p,q)
    for (i,j,*_),(d,z,p,q) in near.items():
        joint=i!=j and any(math.hypot(e[0]-q[0],e[1]-q[1])<14 or math.hypot(e[0]-p[0],e[1]-p[1])<14 for L in(R[i][1],R[j][1]) for e in((L[0],L[-1]) if not R[i if L is R[i][1] else j][0].get('closed') else ()))
        if joint:
            if z>1.6: bad.append('%s meets %s with a step of %.1f m'%(R[i][0]['n'],R[j][0]['n'],z))
        elif z>=4.6: d<3 and cross.append((p if p[2]>q[2] else q,z))
        elif d<8.4: bad.append('%s and %s too close at %d,%d (%.1f m apart, %.1f m in height)'%(R[i][0]['n'],R[j][0]['n'],p[0],p[1],d,z))
    return R,bad,cross,g
if __name__=='__main__':
    if len(sys.argv)>2 and sys.argv[1]=='out':
        R,*_=check(PLANS[sys.argv[2]]);print(json.dumps([{'name':r['n'],'closed':r.get('closed',False),'w':r.get('w',7),'line':[[round(p[0],2),round(-p[1],2),round(p[2],2)] for p in L]} for r,L,_ in R]));sys.exit()
    from sheet import sheet
    sheet({k:(p,*check(p)) for k,p in PLANS.items()})
