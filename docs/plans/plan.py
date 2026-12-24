import math,json,sys
P=48.0   # metres per block pitch (36 m place + 10 m street + kerbs)
# x,y in pitches, r in pitches. straight lines + true arcs only.
R=.42
STREET=[(1,1,0),(1,2,R),(3,2,R),(3,3,R),(0,3,R),(0,6,.9),(2,6,.9),(2,4,R),(4,4,R),(4,6,.5),(5,6,.5),(5,0,.9),(10,0,.9),(10,2,.9),(7,2,R),(7,4,R),(9,4,R),(9,5,R),(8,5,R),(8,6,0)]
RUN=[(2,.5,0),(4,.5,1.6),(8,3.5,1.6),(11,3.5,1.5),(11,6.5,1.4),(9,6.5,0)]
SIDE=[((3,3),(5,3)),((4,4),(7,4)),((8,4),(8,5)),((5,2),(7,2)),((8,0),(8,2))]
PLACES=[('WORKSHOP|(NICE)',0,0,'nice',2,1),('COALWORKS|(NAUGHTY)',7,6,'bad',2,1),
('POND',1,2,'hill',1,1),('TREE|FARM',2,1,'hill',1,1),('SKI|LIFT',2,3,'hill',1,1),('SLED|RUN',0,4,'hill',1,1),('ICE|CAVE',1,3,'hill',1,1),
('TRAM|STOP',2,5,'old',1,1),('TOY|ALLEY',3,3,'old',1,1),('CLOCK|STEPS',4,4,'old',1,1),('MARKET',5,4,'old',1,1),
('DEAD|END',8,0,'sub',1,1),('GARDENS',7,1,'sub',1,1),('SCHOOL',8,1,'sub',1,1),('GARAGE',7,4,'sub',1,1)]
def path(V,closed=False):
    out=[];n=len(V);L=0;segs=[]
    prev=None
    for i,(x,y,r) in enumerate(V):
        if not closed and i in(0,n-1):
            if prev: segs.append(('L',prev,(x,y)))
            prev=(x,y);continue
        a=V[i-1];b=V[(i+1)%n]
        d1=(x-a[0],y-a[1]);d2=(b[0]-x,b[1]-y);l1=math.hypot(*d1);l2=math.hypot(*d2)
        u1=(d1[0]/l1,d1[1]/l1);u2=(d2[0]/l2,d2[1]/l2)
        cr=u1[0]*u2[1]-u1[1]*u2[0];th=math.atan2(cr,u1[0]*u2[0]+u1[1]*u2[1]);t=r*math.tan(abs(th)/2)
        p=(x-u1[0]*t,y-u1[1]*t);q=(x+u2[0]*t,y+u2[1]*t)
        segs.append(('L',prev or p,p));segs.append(('A',p,q,r,th,u1));prev=q
        if t>l1+1e-6 or t>l2+1e-6: print('RADIUS TOO BIG at',i,(x,y))
    if closed: segs[0]=('L',prev,segs[0][2])
    return segs
def pts(segs,step=.02):
    o=[]
    for s in segs:
        a,b=s[1],s[2]
        if s[0]=='L':
            n=max(1,int(math.dist(a,b)/step));o+=[(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n) for k in range(n)]
        else:
            r,th,u=s[3],s[4],s[5];sg=1 if th>0 else -1;c=(a[0]-u[1]*r*sg,a[1]+u[0]*r*sg);a0=math.atan2(a[1]-c[1],a[0]-c[0]);n=max(2,int(abs(th)*r/step))
            o+=[(c[0]+r*math.cos(a0+th*k/n),c[1]+r*math.sin(a0+th*k/n)) for k in range(n)]
    o.append(segs[-1][2]);return o
def length(p): return sum(math.dist(p[i],p[i+1]) for i in range(len(p)-1))
