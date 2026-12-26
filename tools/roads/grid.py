"""The Corkscrew on a strict grid (Colin, Dec 26: boxy is what makes a layout look designed). One grid step = 26 m, one finished town square.
Straight streets from above, all the craziness in the height, ONE diagonal: the sled run. The creek is the only wiggly thing.
python3 tools/roads/grid.py draws images/feedback/push/map/grid.jpg and prints the checks"""
import math,os
from PIL import Image,ImageDraw,ImageFont
from roads import check
from sheet import tone,mix,INK,BG,F
U=26
def G(L,r=10): return [[x*U,(y+1)*U,r,*h] for x,y,*h in L]
def P(n,x,y): return (n,x*U,(y+1)*U)
PLAN={'roads':[
 {'n':'Holly Road','steep':.32,'c':G([(-6,-5,3),(-4,-5,4.9),(-4,-3,6.4),(-2,-3,6),(-2,-4,5.5),(-2,-5,6),(-1,-5,6),(-1,-4,6),(-1,-3,7),(1,-3,8),(1,-5,6.5),(3,-5,6),(3,-3,9),(5,-3,10),(5,-2.4,10.6),(5,-1.6,14.2,1.7),(5,-1,14.6),(3,-1,16.5),(3,0,20.5),(5,0,21),(5,.6,21.5),(5,1.3,25,1.7),(5,2,25.6),(4,2,26.5),(4,4,31),(2,4,31),(2,3,27),(0,3,27),(0,4,31),(-3,4,32),(-3,3,34),(-5,3,34),(-5,2.3,34),(-5,1.6,30.6),(-5,1,30.2),(-4,1,30.6),(-4,-1,35),(-3,-1,35),(-3,0,37),(-2,0,38),(-2,-1,40),(2,-1,41),(2,0,43),(2,1.8,49),(-1,1.8,50),(-1,.7,52),(.6,.7,52)])},
 {'n':'Sled run','w':5,'steep':.75,'c':[[-1*U,1.7*U,8,52],[-1.107*U,1.590*U,40,51.4],[-1.670*U,1.011*U,40,46.9],[-1.871*U,0.804*U,40,47.5],[-2.05*U,.62*U,40,45.2],[-3.1*U,-.45*U,40,33],[-4.1*U,-1.5*U,40,15],[-5.05*U,-2.65*U,30,6.4],[-6*U,-4*U,10,3]]},
 {'n':'The creek','w':9,'ice':1,'c':G([(-7,-3.6,0),(-5.2,-3.9,0),(-3.2,-4.3,0),(-1.5,-3.8,0),(0,-4.4,.2),(2,-3.8,.4),(4,-4.2,.6),(7,-3.7,1)],26)}],
 # what the test stretch needs besides (street.html?road=1): down from the garage onto the ice, and up from it again
 'extra':[{'n':'Down to the ice','steep':.3,'c':G([(-5.7,-5,3),(-7,-5,2.6),(-7,-4.2,.6),(-7,-3.5,0)],9)},{'n':'Up from the ice','steep':.32,'c':G([(4,-3.6,.6),(4,-4.3,1),(4,-5,4.6),(2.9,-5,6)],9)}],
 'jumps':[(5*U,-.4*U),(5*U,2.75*U),(-5*U,3.5*U),(-3.3*U,-.65*U)],
 'at':[P('GARAGE',-5.1,-5.55),P('Walter',-3,-5.55),P('Karen + Pat',-3,-2.5),P('DINER',0,-2.45),P('Park',2,-3),P('Parking lot',4.1,-2),P('Tree lot',4,1),P('Feud',3,4.6),P('Toy shop',1,3.6),P('Play street',-1.6,4.6),P('Scrapyard',-4,2.2),P('North Pole',0,-.45),P('THE WORKS',.6,1.25)]}
def draw(R,cross,g):
    W,H,A=1300,1330,2;S=Image.new('RGB',(W*2,H),BG)
    # 1: from above
    im=Image.new('RGB',(W*A,H*A),BG);d=ImageDraw.Draw(im);K=3.2;X=lambda x,y:((650+x*K)*A,(625-y*K)*A);top=max(q[2] for _,L,_ in R for q in L)
    for i in range(-8,8):
        for j in range(-6,7):
            a=X(i*U+5,j*U+5);b=X(i*U+U-5,j*U+U-5)
            if a[1]>200*A and a[1]<1130*A: d.rounded_rectangle([a[0],b[1],b[0],a[1]],14,fill=(217,208,184))
    seg=sorted(((a[2]+b[2])/2,a,b,r.get('w',7),r) for r,L,_ in R for a,b in zip(L,L[1:])) if 0 else sorted([((a[2]+b[2])/2,a,b,r.get('w',7),r) for r,L,_ in R for a,b in zip(L,L[1:])],key=lambda q:q[0])
    def bar(a,b,w,c):
        p,q=X(a[0],a[1]),X(b[0],b[1]);k=w*K*A/2;d.line([p,q],fill=c,width=int(k*2));[d.ellipse([x-k,y-k,x+k,y+k],fill=c) for x,y in(p,q)]
    col=lambda r,h: (176,214,216) if r.get('ice') else (206,92,60) if r['n']=='Sled run' else tone(h,top)
    lo=0
    while lo<len(seg):
        hi=lo
        while hi<len(seg) and seg[hi][0]<seg[lo][0]+1.2: hi+=1
        for h,a,b,w,r in seg[lo:hi]: bar(a,b,w+2.4,INK)
        z=lo
        while z and seg[z-1][0]>seg[lo][0]-1.3: z-=1
        for h,a,b,w,r in seg[z:hi]: bar(a,b,w,col(r,h))
        lo=hi
    for x,y in PLAN['jumps']:
        x,y=X(x,y);d.polygon([(x-24,y+15),(x+24,y+15),(x,y-26)],fill=(250,245,230),outline=INK)
    def tag(d,x,y,t,s=19):
        f=F(s*A);w=d.textlength(t,font=f);big=t in('GARAGE','THE WORKS');d.rounded_rectangle([x-w/2-14,y-26,x+w/2+14,y+26],12,fill=(196,60,40) if big else (250,245,230),outline=INK,width=4);d.text((x-w/2,y-s*1.15),t,font=f,fill=(255,250,235) if big else INK)
    for t,x,y in PLAN['at']: tag(d,*X(x,y),t)
    d.text((40*A,24*A),'THE CORKSCREW, ON A GRID',font=F(42*A),fill=INK)
    d.text((42*A,80*A),'Ruler-straight from above. Dark = low, yellow = high.',font=F(22*A,0),fill=INK);d.text((42*A,110*A),'Red = the sled run. White triangles = you take off.',font=F(22*A,0),fill=INK)
    L=R[0][1];T=L[-1][3];q=[((60+1180*a[3]/T)*A,(1250-a[2]*2.1)*A) for a in L];d.polygon([(60*A,1250*A)]+q+[(1240*A,1250*A)],fill=(150,172,164));d.line(q,fill=INK,width=6)
    d.text((60*A,1265*A),'the street from the side:  %d feet long, %d feet up'%(round(T*3.28,-1),round(top*3.28)),font=F(20*A,0),fill=INK)
    S.paste(im.resize((W,H),Image.LANCZOS),(0,0))
    # 2: at an angle, heights true to scale
    im=Image.new('RGB',(W*A,H*A),(38,72,78));d=ImageDraw.Draw(im);k=3.05;c,s=math.cos(.42),math.sin(.42)
    Y=lambda x,y,h:((640+(x*c-y*s)*k)*A,(730-((x*s+y*c)*.55+h*1.0)*k)*A);dep=lambda x,y:x*s+y*c
    pts=[q for r,L,_ in R if r['n']=='Holly Road' for q in L[::4]]+[(q[0],q[1],0) for r,L,_ in R if r.get('ice') for q in L[::4]]
    def hill(x,y):
        n=m=0
        for q in pts:
            e=(q[0]-x)**2+(q[1]-y)**2;w=1/(e+30)**2;n+=w*q[2];m+=w
        edge=max(0,max(abs(x)-150,abs(y)-140)/30);return (n/m-1.5)*max(0,1-edge)
    Z=[];N=8
    grid={(i,j):hill(i*N,j*N) for i in range(-23,24) for j in range(-22,22)}
    for (i,j),h in grid.items():
        if (i+1,j+1) in grid:
            v=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)];hs=[grid[p] for p in v];sl=(hs[1]-hs[0])*.09+(hs[0]-hs[3])*.05
            Z.append((dep((i+.5)*N,(j+.5)*N)+3,'g',[Y(p[0]*N,p[1]*N,q) for p,q in zip(v,hs)],mix((150,184,180),(240,232,212),.62+sl)))
    for r,L,_ in R:
        w=r.get('w',7)/2+.6
        for a,b in zip(L,L[1:]):
            l=math.hypot(b[0]-a[0],b[1]-a[1]) or 1;nx,ny=-(b[1]-a[1])/l*w,(b[0]-a[0])/l*w;ex,ey=(b[0]-a[0])*.15,(b[1]-a[1])*.15
            t=[(a[0]+nx-ex,a[1]+ny-ey,a[2]),(b[0]+nx+ex,b[1]+ny+ey,b[2]),(b[0]-nx+ex,b[1]-ny+ey,b[2]),(a[0]-nx-ex,a[1]-ny-ey,a[2])]
            Z.append((min(dep(p[0],p[1]) for p in t)-2-(6 if r['n']=='Sled run' else 0),'r',t,col(r,(a[2]+b[2])/2),r))
    for z in sorted(Z,key=lambda z:-z[0]):
        if z[1]=='g': d.polygon(z[2],fill=z[3])
        else:
            t=z[2]
            for a,b in((t[0],t[1]),(t[2],t[3])):
                u=1.6;d.polygon([Y(*a),Y(*b),Y(b[0],b[1],b[2]-u),Y(a[0],a[1],a[2]-u)],fill=INK)
            d.polygon([Y(*p) for p in t],fill=z[3])
            for a,b in((t[0],t[1]),(t[2],t[3])): d.line([Y(*a),Y(*b)],fill=INK,width=5)
    for t,x,y in PLAN['at']:
        h=hill(x,y);a=Y(x,y,h);d.line([a,(a[0],a[1]-54)],fill=INK,width=5);tag(d,a[0],a[1]-76,t,16)
    d.text((40*A,24*A),'THE SAME TOWN AT AN ANGLE',font=F(42*A),fill=(250,245,230));d.text((42*A,80*A),'Real heights, not exaggerated',font=F(22*A,0),fill=(250,245,230))
    S.paste(im.resize((W,H),Image.LANCZOS),(W,0));S.save(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../images/feedback/push/map/grid.jpg'),quality=91)
if __name__=='__main__':
    R,bad,cross,g=check(PLAN);print('steepest %d %%'%(g*100),'%.0f m'%R[0][1][-1][3],'over',[(round(q[0]/U,1),round(q[1]/U-1,1),round(z,1)) for q,z in cross]);[print('BAD',b) for b in bad];draw(R,cross,g)
