from plan import *
import plan
S=150;OX,OY=190,330
X=lambda x:OX+x*S
Y=lambda y:OY+y*S
k=S/P
def d(segs):
    s='M%.1f %.1f'%(X(segs[0][1][0]),Y(segs[0][1][1]))
    for g in segs:
        q=g[2]
        s+=(' L%.1f %.1f'%(X(q[0]),Y(q[1]))) if g[0]=='L' else ' A%.1f %.1f 0 0 %d %.1f %.1f'%(g[3]*S,g[3]*S,1 if g[4]>0 else 0,X(q[0]),Y(q[1]))
    return s
st,rn=path(STREET),path(RUN);ps,pr=pts(st),pts(rn)
W,H=1900,1660;o=[]
A=o.append
A(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" font-family="DejaVu Sans"><rect width="{W}" height="{H}" fill="#eef1fb"/>')
A('<defs><marker id="a" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="1" markerHeight="1" orient="auto"><path d="M0 0L10 5L0 10z" fill="#fff"/></marker></defs>')
allp=ps+pr
near=lambda x,y,q:min(math.hypot(x-a,y-b) for a,b in q[::4])
# block grid
PL=getattr(plan,'PLACES',[])
for i in range(-1,11):
  for j in range(-1,8):
    A(f'<rect x="{X(i)+k*7:.0f}" y="{Y(j)+k*7:.0f}" width="{S-k*14:.0f}" height="{S-k*14:.0f}" rx="10" fill="#d9e0f2"/>')
    for a in(0,1):
      for b in(0,1):
        s=(S-k*14)/2-10;A(f'<rect x="{X(i)+k*7+6+a*(s+8):.0f}" y="{Y(j)+k*7+6+b*(s+8):.0f}" width="{s:.0f}" height="{s:.0f}" rx="5" fill="#fff"/>')
COL={'hill':'#2f6a78','old':'#9a2438','sub':'#c06a2c','nice':'#e0a020','bad':'#1f9a72'}
for n,x,y,c,w,h in PL:
    A(f'<rect x="{X(x)+k*6.5:.0f}" y="{Y(y)+k*6.5:.0f}" width="{w*S-k*13:.0f}" height="{h*S-k*13:.0f}" rx="12" fill="{COL[c]}"/>')
    ls=n.split('|')
    for q,t in enumerate(ls): A(f'<text x="{X(x+w/2):.0f}" y="{Y(y+h/2)+7+(q-(len(ls)-1)/2)*23:.0f}" font-size="18" font-weight="700" fill="#fff" text-anchor="middle">{t}</text>')
for a,b in plan.SIDE:
    for e,c in((3,'#1a1838'),(1.8,'#fff'),(0,'#7a86b4')): A(f'<path d="M{X(a[0])} {Y(a[1])}L{X(b[0])} {Y(b[1])}" stroke="{c}" stroke-width="{(7+e)*k:.1f}"/>')
for t,w,cs in((st,10,('#1a1838','#fff','#3b4570')),):
    for e,c in zip((3.2,2,0),cs): A(f'<path d="{d(t)}" fill="none" stroke="{c}" stroke-width="{(w+e)*k:.1f}"/>')
    A(f'<path d="{d(t)}" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="12 9"/>')
A(f'<path d="{d(rn)}" fill="none" stroke="#1a1838" stroke-opacity=".25" stroke-width="{14*k:.1f}" transform="translate(7,13)"/>')
for e,c in((3.4,'#1a1838'),(2.4,'#ffc24a'),(0,'#b8283c')): A(f'<path d="{d(rn)}" fill="none" stroke="{c}" stroke-width="{(12+e)*k:.1f}"/>')
A(f'<path d="{d(rn)}" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="12 9"/>')
def arrow(p,i):
    a,b=p[i],p[i+3];t=math.degrees(math.atan2(b[1]-a[1],b[0]-a[0]));A(f'<path transform="translate({X(a[0]):.0f},{Y(a[1]):.0f}) rotate({t:.0f})" d="M-13 -11L15 0L-13 11L-6 0z" fill="#fff"/>')
for p,n in((ps,11),(pr,6)):
    for q in range(n): arrow(p,int((q+.5)/n*(len(p)-4)))
cr=[]
for i in range(0,len(ps)-1):
    a,b=ps[i],ps[i+1]
    for j in range(0,len(pr)-1):
        c,e=pr[j],pr[j+1]
        if abs(a[0]-c[0])>.05 or abs(a[1]-c[1])>.05: continue
        D=(b[0]-a[0])*(e[1]-c[1])-(b[1]-a[1])*(e[0]-c[0])
        if abs(D)<1e-12: continue
        t=((c[0]-a[0])*(e[1]-c[1])-(c[1]-a[1])*(e[0]-c[0]))/D;u=((c[0]-a[0])*(b[1]-a[1])-(c[1]-a[1])*(b[0]-a[0]))/D
        if 0<=t<1 and 0<=u<1: cr.append((round(a[0],2),round(a[1],2)))
sl,rl=length(ps)*P,length(pr)*P
A('<text x="60" y="92" font-size="60" font-weight="700" fill="#1a1838">SANTA SLAYS</text><text x="62" y="138" font-size="28" font-weight="700" fill="#b8283c">THE TOWN / PLAN A</text>')
A(f'<rect y="{H-130}" width="{W}" height="130" fill="#1a1838"/>')
for x,a,b,c in((60,'STREET','10 m wide, %.2f km'%(sl/1000),'#aebbe6'),(560,'SLED RUN','12 m wide / +8 m, %d m'%rl,'#ffc24a'),(1130,'BLOCK','48 m','#aebbe6'),(1400,'CROSSINGS',str(len(cr)),'#aebbe6'),(1640,'SIZE','%d x %d m'%(11*P,8*P),'#aebbe6')):
    A(f'<text x="{x}" y="{H-82}" font-size="22" font-weight="700" fill="{c}">{a}</text><text x="{x}" y="{H-40}" font-size="30" font-weight="700" fill="#fff">{b}</text>')
A('</svg>');open('plan.svg','w').write('\n'.join(o))
# self clearance
bad=0
for i in range(0,len(ps),5):
    for j in range(i+60,len(ps),5):
        if math.dist(ps[i],ps[j])<.45 : bad+=1
print('street',round(sl),'run',round(rl),'crossings',cr,'too close',bad)

import heapq
G={}
def link(p,q):
    w=math.dist(p,q)*P;G.setdefault(p,[]).append((q,w));G.setdefault(q,[]).append((p,w))
def grid(V):
    for (x,y,*_),(u,v,*_) in zip(V,V[1:]):
        n=max(abs(u-x),abs(v-y))
        for i in range(int(n)): link((x+(u-x)*i/n,y+(v-y)*i/n),(x+(u-x)*(i+1)/n,y+(v-y)*(i+1)/n))
grid(STREET)
for q in plan.SIDE: grid(q)
D={(1,1):0};h=[(0,(1,1))]
while h:
    l,p=heapq.heappop(h)
    if l>D[p]: continue
    for q,w in G[p]:
        if l+w<D.get(q,1e9): D[q]=l+w;heapq.heappush(h,(l+w,q))
print('foot m',D.get((8,6)),'s at 6 m/s',D[(8,6)]/6)
for n,x,y,c,w,hh in PL:
    def gap(p,half):  # metres from road edge to the 36 m place square
        return min(math.hypot(max(x+.125-a,0,a-(x+w-.125)),max(y+.125-b,0,b-(y+hh-.125))) for a,b in p)*P-half
    print(n.replace('|',' '),'street gap %.1f'%gap(ps,5),'run gap %.1f'%gap(pr,6))
