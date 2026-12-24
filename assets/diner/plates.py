"""Draws the diner's surfaces with code (flat colour, wobbly ink, no light baked in) and packs plates.webp.  python3 assets/diner/plates.py [DIR with painted ones] [--view out.png]"""
import os,sys,random,math
import numpy as np
from PIL import Image,ImageDraw,ImageFont
HERE=os.path.dirname(os.path.abspath(__file__));INK=(24,26,20);K=2;FD='/usr/share/fonts/'
A=dict(enamel=(0,0,1024,256),inside=(0,256,1024,320),menu=(1024,0,640,420),juke=(1664,0,384,576),vinyl=(0,576,512,512),floor=(512,576,512,512),coffee=(1024,420,512,341),till=(1024,761,384,256),tv=(1536,576,512,341),pie=(1536,917,256,256),cream=(1792,917,256,256),wreath=(1024,1017,384,384),labels=(0,1088,512,256),formica=(512,1088,512,256),postA=(0,1344,340,512),postB=(340,1344,340,512),open=(680,1408,384,256),ceil=(680,1664,384,384),wood=(1408,1344,640,640),seat=(1072,1700,320,320),wc=(1068,1404,336,288),slips=(0,1860,340,184),card=(1412,1178,240,150),digits=(1400,1986,640,60),cig=(342,1860,334,184),ice=(1656,1184,200,150),order=(1862,1184,110,150),drive=(1408,762,126,388))
def noise(w,h,beta,seed,ax=1,ay=1):
    n=512;r=np.random.default_rng(seed);fx=np.fft.fftfreq(n)*n*ax;fy=np.fft.fftfreq(n)*n*ay;k=np.hypot(fx[None],fy[:,None]);k[0,0]=1
    f=np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*k**-beta).real;o=(np.argsort(np.argsort(f.ravel())).reshape(n,n)/(n*n-1)*255).astype('uint8')
    return np.array(Image.fromarray(o).resize((w,h),Image.BICUBIC))/255.
class D:
    def __init__(s,name,base,seed=1):
        _,_,s.w,s.h=A[name];s.i=Image.new('RGB',(s.w*K,s.h*K),base);s.d=ImageDraw.Draw(s.i);s.r=random.Random(seed);s.n=seed
    def wash(s,c,t,beta=1.6,ax=1,ay=1,box=None):
        s.n+=1;m=(noise(s.w*K,s.h*K,beta,s.n,ax,ay)>t)*255
        if box: q=np.zeros_like(m);x0,y0,x1,y1=[int(v*K) for v in box];q[y0:y1,x0:x1]=m[y0:y1,x0:x1];m=q
        s.i.paste(Image.new('RGB',s.i.size,c),(0,0),Image.fromarray(m.astype('uint8')));s.d=ImageDraw.Draw(s.i)
    def line(s,x0,y0,x1,y1,w=1.6,c=INK,gap=0,wob=.7):
        L=math.hypot(x1-x0,y1-y0);n=max(1,int(L/9));p=[(x0+(x1-x0)*i/n+s.r.uniform(-wob,wob)*(0<i<n),y0+(y1-y0)*i/n+s.r.uniform(-wob,wob)*(0<i<n)) for i in range(n+1)]
        for i in range(n):
            if s.r.random()<gap: continue
            s.d.line([v*K for v in p[i]+p[i+1]],fill=c,width=max(1,round(w*K*s.r.uniform(.7,1.2))))
    def path(s,P,w=1.6,c=INK,close=0,wob=.5):
        for a,b in zip(P,P[1:]+(P[:1] if close else [])): s.line(*a,*b,w,c,0,wob)
    def poly(s,P,c,w=1.6,ink=INK,wob=.5):
        s.d.polygon([(x*K,y*K) for x,y in P],fill=c)
        if w: s.path(list(P),w,ink,1,wob)
    def box(s,x0,y0,x1,y1,c,w=1.6,ink=INK): s.poly([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],c,w,ink)
    def ell(s,x,y,rx,ry,c,w=1.6,ink=INK,n=28,j=0): s.poly([(x+math.cos(a)*rx*(1+s.r.uniform(-j,j)),y+math.sin(a)*ry*(1+s.r.uniform(-j,j))) for a in [i*math.tau/n for i in range(n)]],c,w,ink)
    def rr(s,x0,y0,x1,y1,q,c,w=1.6,ink=INK):
        P=[]
        for cx,cy,a in((x1-q,y1-q,0),(x0+q,y1-q,90),(x0+q,y0+q,180),(x1-q,y0+q,270)): P+=[(cx+math.cos(math.radians(a+t))*q,cy+math.sin(math.radians(a+t))*q) for t in(0,22,45,68,90)]
        s.poly(P,c,w,ink,.2)
    def ticks(s,n,l=9,w=1.3,c=INK,sl=None):
        for _ in range(n):
            x,y=s.r.random()*s.w,s.r.random()*s.h;a=s.r.uniform(0,6.28) if sl is None else sl+s.r.uniform(-.25,.25);q=l*s.r.uniform(.3,1);s.line(x,y,x+math.cos(a)*q,y+math.sin(a)*q,w,c)
    def dots(s,n,r=1.6,c=INK):
        for _ in range(n): q=r*s.r.uniform(.4,1);s.ell(s.r.random()*s.w,s.r.random()*s.h,q,q,c,0,n=7,j=.3)
    # a crack that opens: a wandering band with ink on both lips, throwing off smaller ones
    def crack(s,x,y,a,l,w,c,depth=0):
        P=[];n=max(4,int(l/7))
        for i in range(n+1): t=i/n;P.append((x,y,w*math.sin(math.pi*min(1,.12+t*.88))**.7*s.r.uniform(.45,1.35)));a+=s.r.uniform(-.5,.5);x+=math.cos(a)*7;y+=math.sin(a)*7
        up=[(p[0]-math.sin(a)*p[2]*.5+s.r.uniform(-.7,.7),p[1]+math.cos(a)*p[2]*.5) for p in P];dn=[(p[0]+math.sin(a)*p[2]*.5,p[1]-math.cos(a)*p[2]*.5+s.r.uniform(-.7,.7)) for p in P]
        s.poly(up+dn[::-1],c,1.3)
        if depth<2:
            for k in range(s.r.randint(1,3)): p=P[s.r.randint(1,n-1)];s.crack(p[0],p[1],a+s.r.choice([-1.2,1.1,.8]),l*.45,w*.6,c,depth+1)
    def text(s,x,y,t,size,c,font='opentype/inter/InterDisplay-Black.otf',jit=.5,mid=0,sp=0):
        f=ImageFont.truetype(FD+font,int(size*K));W=sum(f.getlength(q)+sp*K for q in t);X=x*K-(W/2 if mid else 0)
        for q in t: s.d.text((X,y*K+s.r.uniform(-jit,jit)*K),q,font=f,fill=c);X+=f.getlength(q)+sp*K
        return X/K
def mix(a,b,t): return tuple(int(p+(q-p)*t) for p,q in zip(a,b))
def enamel():
    t=D('enamel',(158,54,42),3);t.wash((136,44,36),.66,1.7,.6,1.2);t.wash((172,66,50),.86,1.6);W,H=t.i.size
    # flaked places: torn noise, some of it pulled down into runs, with an inked lip
    from PIL import ImageFilter
    n=noise(W,H,1.45,41,.55,1.1);r=noise(W,H,1.3,57,4,.35);g=noise(W,H,2.2,63,.5,1);m=((n+.10*(g-.5)>.905)|((r>.93)&(n>.72)));M=Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MedianFilter(7));E=M.filter(ImageFilter.MaxFilter(5))
    t.i.paste(Image.new('RGB',(W,H),(38,26,20)),(0,0),E);t.i.paste(Image.new('RGB',(W,H),(162,152,126)),(0,0),M);S=np.array(M.filter(ImageFilter.MinFilter(9)))*(noise(W,H,1.4,71)>.72);t.i.paste(Image.new('RGB',(W,H),(128,82,54)),(0,0),Image.fromarray(S.astype('uint8')));t.d=ImageDraw.Draw(t.i)
    t.ticks(60,12,1.2);t.dots(110,1.5);t.ticks(14,46,1.1,sl=1.57);return t.i
def inside():
    # the room itself, squinted at: brown boards, pools under the lamps, black board, steel, red benches
    t=D('inside',(158,102,46),4);d,m,l=(66,42,24),(112,72,36),(214,150,62);dk=(74,46,24)
    for x in range(0,1024,26): t.line(x,0,x,240,1.3,(112,70,32),.05)
    t.wash((138,88,40),.62,1.7,.5,1)
    for x in (70,250,470,690,900): t.ell(x,62,78,64,(196,132,54),0,j=.05);t.ell(x,48,50,40,(228,166,72),0,j=.05)
    t.box(0,0,1024,14,(92,84,50),1.5,d);t.box(0,112,390,119,d,0);t.box(660,112,1024,119,d,0)
    for a,b in((10,380),(668,1010)):
        x=a
        while x<b-14:
            w=t.r.uniform(9,17);h=t.r.uniform(13,34);c=t.r.choice([(170,164,140),(150,56,42),(196,180,140),(92,110,100)]);t.box(x,112-h,x+w,112,c,1.2,dk);t.line(x+2,112-h*.6,x+w-2,112-h*.6,1,dk);x+=w+t.r.choice([2,3,4,18])
    t.box(404,56,646,196,(82,54,30),2.2,d);t.box(414,66,636,186,(33,34,28),1.5,d);[t.line(430,84+k*17,430+t.r.uniform(60,90),84+k*17,2.2,(196,186,150),.1) for k in range(6)];[t.line(540,84+k*17,540+t.r.uniform(50,80),84+k*17,2.2,(196,186,150),.1) for k in range(6)]
    t.box(120,140,232,236,(136,136,118),1.8,d);t.box(132,152,220,184,(196,190,160),1.2,d);[t.ell(146+k*20,146,3.5,3.5,(150,52,38),0) for k in range(4)];t.box(700,150,840,236,(150,150,130),1.8,d);t.line(700,192,840,192,1.6,d);[t.ell(735+k*50,188,20,9,(204,138,58),1.2,d) for k in range(2)];[t.ell(735+k*50,232,20,9,(204,138,58),1.2,d) for k in range(2)]
    t.box(0,236,1024,250,(188,184,156),1.8,d);t.box(0,250,1024,320,(146,50,38),0);[t.line(x,250,x,320,1.4,(78,28,22),.06) for x in range(20,1024,52)];return t.i
def menu():
    t=D('menu',(132,128,108),5);t.wash((108,104,88),.6);t.box(4,4,636,416,(132,128,108),0);t.box(16,16,624,404,(29,31,26),2.4);t.wash((37,40,33),.6,box=(18,18,622,402))
    for y in range(28,400,9): t.line(18,y,622,y,.8,(20,22,18))
    c=(222,214,184);t.text(320,26,'TODAY, PROBABLY',34,(226,172,52),mid=1,sp=3);t.box(60,72,580,75,(150,52,40),0)
    Lq=[('PANCAKES, FLAT','1.10'),('SOUP OF YESTERDAY','.60'),('EGGS, NERVOUS','.90'),('MEATLOAF, LOOSE','1.40'),('GRAVY BY THE CUP','.35')];Rq=[('TOAST, ONE SIDE','.20'),('CHEESE OF SORTS','.80'),('PIE (ASK THE PIE)','.75'),('COFFEE, USED TWICE','.15'),('MILK','GONE')]
    for X,q in((34,Lq),(332,Rq)):
        for i,(a,b) in enumerate(q): y=92+i*50;t.text(X,y,a,19.5,c,'opentype/inter/InterDisplay-Bold.otf',.9,sp=.6);w=ImageFont.truetype(FD+'opentype/inter/InterDisplay-Bold.otf',40).getlength(b)/2;t.text(X+276-w-2,y,b,19.5,(226,172,52),'opentype/inter/InterDisplay-Bold.otf',.9)
    t.line(320,92,320,330,1.4,(70,72,60),.1);t.text(34,356,'WE ARE OUT OF FORKS',17,(196,84,62),'opentype/inter/InterDisplay-Bold.otf',1.2,sp=1.4)
    for k in range(11): x=470+k*13;y=372-k*2.2;[t.line(x,y,x+8,y+s*11,2,(70,98,62)) for s in(-1,1)]
    t.line(466,373,616,348,1.8,(92,66,40));[t.ell(x,y,4,4,(172,52,40),1) for x,y in((500,374),(511,378),(545,366))]
    for x,y in((9,9),(631,9),(9,411),(631,411)): t.ell(x,y,4,4,(92,88,72),1.2)
    return t.i
def juke():
    t=D('juke',(96,40,32),6);t.wash((78,32,28),.6);am,am2=(244,186,74),(214,140,44)
    P=[(20,250)]+[(192+math.cos(a)*172,186+math.sin(a)*170) for a in [math.pi+math.pi*i/20 for i in range(21)]]+[(364,250)];t.poly(P,(120,84,34),2.4);P=[(34,244)]+[(192+math.cos(a)*156,184+math.sin(a)*154) for a in [math.pi+math.pi*i/20 for i in range(21)]]+[(350,244)];t.poly(P,(40,42,34),2)
    for k in range(17): x=66+k*15.5;h=70+math.sin((k+.5)/17*3.14)*40;t.box(x,232-h,x+11,232,[(70,66,48),(94,80,48),(58,62,50)][k%3],1.3);t.box(x+2,232-h*.62,x+9,232-h*.45,[(196,84,52),am,(170,176,140)][k*7%3],0)
    t.path([(76,70),(150,92),(196,120)],4,(150,148,126));t.ell(76,70,9,9,(150,148,126),1.6);t.box(30,236,354,252,(150,144,118),1.8)
    for j in range(2):
        for i in range(4):
            x,y=30+i*82,262+j*46;t.box(x,y,x+76,y+40,am,1.6);t.box(x,y+17,x+76,y+22,(176,64,42),0);[t.line(x+7,y+q,x+t.r.uniform(48,70),y+q+t.r.uniform(-1,1),1.4,(92,58,22),.12) for q in(6,12,28,34)]
    t.box(24,356,360,384,(150,144,118),1.8);[t.rr(34+k*25,361,54+k*25,379,3,(224,212,176) if k%5 else (176,64,42),1.3) for k in range(10)];t.box(296,361,350,379,(70,66,54),1.3);t.line(320,364,320,376,2)
    t.box(24,392,360,564,(104,34,30),2);
    for k in range(-9,18):
        for sl in(1,-1):
            a=24+k*28 if sl>0 else 360-k*28;p=[(a+sl*q,392+q) for q in(0,172)]
            x0,y0,x1,y1=*p[0],*p[1];xs=[max(24,min(360,x)) for x in(x0,x1)]
            if xs[0]==xs[1]: continue
            f=lambda x:392+(x-a)*sl;t.line(xs[0],f(xs[0]),xs[1],f(xs[1]),4.4,INK,0,.2);t.line(xs[0],f(xs[0]),xs[1],f(xs[1]),2.6,(188,146,66),0,.2)
    for y in(392,564): t.line(24,y,360,y,4,(150,144,118))
    return t.i
def vinyl():
    t=D('vinyl',(152,46,40),7);t.wash((130,38,34),.64);t.wash((168,60,50),.88,1.5);c=(196,178,136)
    for x,y,a,l,w in((40,90,.4,210,13),(300,30,1.2,150,10),(210,300,-.5,220,14),(70,430,.1,130,9),(430,470,-2,140,10),(350,250,.9,110,8)): t.crack(x,y,a,l,w,c)
    for x,y,q in((196,122,24),(392,372,20)): t.ell(x,y,q*1.25,q,c,1.6,n=15,j=.28);t.ell(x+2,y+2,q*.8,q*.6,(198,148,56),1.2,n=12,j=.25);t.ticks(0)
    for _ in range(40): x,y=t.r.random()*512,t.r.random()*512;a=t.r.uniform(0,6.28);t.path([(x,y),(x+math.cos(a)*14,y+math.sin(a)*14),(x+math.cos(a+.6)*26,y+math.sin(a+.6)*26)],1)
    t.dots(60,1.5);return t.i
def seat():
    t=D('seat',(152,46,40),27);t.wash((130,38,34),.62);t.wash((168,60,50),.88,1.5);c=(200,182,140)
    for k,(a,l) in enumerate(((.4,150),(2.3,130),(3.9,150),(5.3,110))): t.crack(160+math.cos(a)*14,160+math.sin(a)*14,a,l,17-k%2*4,c)
    t.ell(150,166,21,16,c,1.6,n=13,j=.28);t.ell(151,167,13,9,(198,148,56),1.2,n=11,j=.25)
    for _ in range(16): x,y=t.r.random()*320,t.r.random()*320;a=t.r.uniform(0,6.28);t.path([(x,y),(x+math.cos(a)*14,y+math.sin(a)*14),(x+math.cos(a+.6)*26,y+math.sin(a+.6)*26)],1)
    t.dots(24,1.5);return t.i
def floor():
    t=D('floor',(190,182,152),8);q=128
    for j in range(4):
        for i in range(4):
            dk=(i+j)%2;b=(43,50,45) if dk else (190,182,152);v=t.r.uniform(-.09,.09);t.box(i*q,j*q,i*q+q,j*q+q,mix(b,(255,240,200) if v>0 else (0,0,0),abs(v)),0)
    for j in range(4):
        for i in range(4):
            dk=(i+j)%2
            for _ in range(t.r.randint(3,6)): x,y=i*q+t.r.uniform(12,q-40),j*q+t.r.uniform(12,q-14);t.line(x,y,x+t.r.uniform(10,34),y+t.r.uniform(-9,9),t.r.uniform(1.2,3.5),(66,74,66) if dk else (160,152,124))
            if t.r.random()<.5: x,y=(i+t.r.choice([0,1]))*q,(j+t.r.choice([0,1]))*q;s=t.r.uniform(10,20);sx=1 if x==i*q else -1;sy=1 if y==j*q else -1;t.poly([(x,y),(x+sx*s,y),(x+sx*s*.5,y+sy*s*.4),(x,y+sy*s*.9)],(120,104,78),1.3)
    for k in range(5): t.line(0,k*q,512,k*q,1.7,INK,.03);t.line(k*q,0,k*q,512,1.7,INK,.03)
    t.path([(150,20),(190,66),(178,120),(214,180)],1.3);t.path([(330,300),(372,330),(380,400)],1.3);t.wash((104,96,70),.965,1.5);t.ticks(50,10,1.1);t.dots(130,1.5);return t.i
def coffee():
    g,dk,lt=(138,138,120),(98,100,88),(168,166,144);t=D('coffee',g,9);t.wash(lt,.62);t.box(0,0,512,14,lt,1.6);t.box(0,120,512,134,lt,1.8);t.box(24,134,488,292,(38,42,36),2)
    for k in range(5): x=60+k*52;t.ell(x,48,15,15,dk,1.8);t.ell(x,48,10,10,(196,58,42) if k!=3 else (92,40,34),1.4);t.ell(x-3,44,3,3,(240,150,110) if k!=3 else dk,0)
    for k in range(3): x=338+k*42;t.box(x-9,34,x+9,62,dk,1.5);t.line(x,48,x+(3 if k else -3),32,4,lt)
    t.ell(462,48,20,20,(214,206,176),1.8);t.line(462,48,474,38,1.8);t.box(40,82,300,104,dk,1.5);[t.line(46+i*11,86,46+i*11,100,1.3) for i in range(23)]
    for x in(140,366): t.box(x-44,134,x+44,160,lt,1.8);t.box(x-28,160,x+28,176,dk,1.6);t.poly([(x-20,176),(x+20,176),(x+12,190),(x-12,190)],dk,1.5);t.rr(x-7,176,x+7,232,5,(26,27,23),1.6);[t.line(x+s*9,190,x+s*9,200,2,(92,58,30)) for s in(-1,1)]
    t.box(24,292,488,341,dk,1.8);[t.line(34+i*15,298,34+i*15,316,2) for i in range(30)]
    for x,y,l in((120,316,18),(380,140,40),(230,104,14),(52,134,60),(470,140,30)): t.line(x,y,x+2,y+l,3,(112,70,38))
    t.ticks(20,12,1.1);t.dots(40,1.5);return t.i
def till():
    br=(150,112,52);t=D('till',br,10);t.wash((126,92,44),.6);t.box(12,12,310,244,(44,38,30),2)
    for j in range(4):
        for i in range(6): x,y=40+i*48,42+j*54;t.ell(x,y+5,18,18,(26,24,19),0);t.ell(x,y,18,18,(150,146,124),1.6);t.ell(x,y,13.5,13.5,(222,210,174) if (i*3+j)%5 else (54,50,42),1.2);t.path([(x-4,y-5),(x+3,y-2),(x-3,y+3),(x+4,y+6)],1.5,INK if (i*3+j)%5 else (222,210,174))
    t.rr(324,24,370,232,8,(168,52,40),2);[t.path([(334+a*8,60+k*56),(352-a*6,50+k*56),(356,66+k*56),(340,70+k*56)],1.3,(98,32,26)) for k in range(3) for a in(0,1)];t.dots(30,1.4);return t.i
def tv():
    w=(104,72,42);t=D('tv',w,11);t.wash((86,58,34),.55,1.5,.4,3);[t.line(0,y,512,y+t.r.uniform(-4,4),1,(64,42,26),.3) for y in range(8,341,17)]
    t.rr(16,16,356,325,40,(46,42,34),2.4);t.rr(30,30,342,311,42,(74,96,88),2);t.wash((60,80,74),.6,box=(44,50,328,290))
    sn=(214,222,204);t.poly([(38,270)]+[(38+i*30,262+math.sin(i*1.1)*7) for i in range(11)]+[(334,280),(322,298),(296,308),(76,308),(48,296)],sn,0)
    for k,(y,r) in enumerate(((88,26),(122,44),(160,60),(200,76),(242,90))): P=[(186,y-36)]+[(186+r*(1-i/5*2)*1.0,y+22+(i%2)*9) for i in range(6)];t.poly(P,(128,146,132) if k%2 else (150,166,150),1.2);t.poly([(186,y-36),(186+r*.5,y+4),(186+r*.1,y-4),(186-r*.36,y+6)],sn,0)
    t.box(180,268,192,284,(60,62,52),0);t.poly([(186,34),(190,46),(200,47),(192,54),(195,66),(186,58),(177,66),(180,54),(172,47),(182,46)],(240,240,216),0)
    for _ in range(46): x,y=t.r.uniform(46,326),t.r.uniform(44,292);q=t.r.uniform(1,2.8);t.ell(x,y,q,q,(232,236,220),0,n=8)
    for y in range(36,308,6): t.line(36,y,336,y,.7,(66,86,78),.1)
    for y in(62,132): t.ell(430,y,29,29,(66,58,44),2);t.ell(430,y,20,20,(156,138,94),1.6);t.line(430,y,444,y-14,3.5);[t.line(430+math.cos(a)*32,y+math.sin(a)*32,430+math.cos(a)*37,y+math.sin(a)*37,1.4,(214,200,156)) for a in[i*.52 for i in range(12)]]
    t.box(384,186,478,300,(52,42,30),1.8);[t.line(388,y,474,y,2.6,(122,94,58)) for y in range(196,298,10)];return t.i
def pie():
    t=D('pie',(200,140,64),12)
    for k in range(26): a=k/26*math.tau;t.ell(128+math.cos(a)*113,128+math.sin(a)*113,17,17,(206,146,66) if k%2 else (186,122,52),1.7)
    t.ell(128,128,103,103,(112,28,26),2);t.wash((84,20,22),.7,box=(30,30,226,226))
    for j in range(5):
        for v in(0,1):
            q=52+j*38;h=math.sqrt(max(0,100**2-(q-128)**2));P=[(q-9,128-h),(q+9,128-h),(q+9,128+h),(q-9,128+h)];P=P if v else [(y,x) for x,y in P];t.poly(P,(214,156,76),1.6);t.line(P[0][0]+(4 if v else 6),P[0][1]+(6 if v else 4),P[3][0]+(4 if v else -6),P[3][1]+(-6 if v else 4),1.4,(236,186,106),.3)
    for x,y in((70,90),(150,60),(176,170),(100,186)): t.ell(x,y,7,5,(160,96,40),0,j=.3)
    return t.i
def cream():
    t=D('cream',(200,140,64),13)
    for k in range(26): a=k/26*math.tau;t.ell(128+math.cos(a)*113,128+math.sin(a)*113,17,17,(206,146,66) if k%2 else (186,122,52),1.7)
    for R,n in((86,16),(56,11),(26,5),(0,1)):
        for k in range(n): a=k/n*math.tau+R;x,y=128+math.cos(a)*R,128+math.sin(a)*R;t.ell(x,y,21,20,(228,214,174),1.5);t.path([(x-9,y+6),(x-10,y-5),(x,y-11),(x+9,y-4),(x+4,y+5),(x-2,y+1)],1.4,(178,132,70));t.ell(x+2,y-2,6,4,(204,146,70),0,j=.3)
    return t.i
def labels():
    t=D('labels',(196,142,44),14)
    for k,(c,e) in enumerate((((196,142,44),(168,56,40)),((150,50,40),(216,204,168)),((74,112,98),(140,64,44)),((214,202,166),(92,116,112)))):
        x=k*128;t.box(x,0,x+128,256,c,1.8);t.box(x,20,x+128,34,e,1.2);t.box(x,222,x+128,236,e,1.2)
        if k==0: t.ell(x+64,120,34,31,e,1.8);[t.poly([(x+64,94),(x+64+math.cos(a)*22,94+math.sin(a)*9),(x+64+math.cos(a+.5)*8,95)],(84,104,58),1) for a in(0,1.2,2.4,3.6,5)]
        elif k==1: t.ell(x+64,122,46,30,e,1.8);[t.line(x+34,112+q,x+92,111+q,3,(92,34,28),.1) for q in(0,14)]
        elif k==2: [t.ell(x+36+i%3*27+i//3*8,96+i//3*24,13,9,e,1.5) for i in range(9)]
        else: t.poly([(x+18,122),(x+44,100),(x+84,106),(x+100,120),(x+118,104),(x+114,142),(x+100,126),(x+82,140),(x+44,142)],e,1.8);t.ell(x+38,116,3,3,INK,0)
        [t.line(x+18,186+q,x+t.r.uniform(80,110),186+q,1.4,INK,.2) for q in(0,9,18)]
    t.wash((120,96,60),.965,1.5);t.ticks(26,14,1.1);t.dots(30);return t.i
def formica():
    t=D('formica',(172,172,146),15);t.wash((158,160,136),.6);t.dots(420,1.5,(120,124,106));t.dots(160,1.5,(206,204,176));br=(138,108,70)
    for x,y,r in((150,110,34),(184,132,34),(400,170,30)):
        for k in range(40):
            if t.r.random()<.75: a=k/40*6.28;t.line(x+math.cos(a)*r,y+math.sin(a)*r,x+math.cos(a+.16)*r,y+math.sin(a+.16)*r,2.6,br)
    t.ell(300,60,9,4,(72,52,34),1);t.ticks(26,34,1);return t.i
def postA():
    t=D('postA',(210,156,52),16);t.wash((194,138,44),.62);f='truetype/crosextra/Caladea-Bold.ttf';r=(158,46,36)
    for x,y,q,s in((170,24,'PIE',92),(170,112,'WANTS',62)): t.text(x+3,y+3,q,s,INK,f,1.5,1,1);t.text(x,y,q,s,r,f,1.5,1,1)
    t.text(173,421,'YOU',74,INK,f,1.5,1,4);t.text(170,418,'YOU',74,r,f,1.5,1,4);t.ell(170,380,138,30,(222,212,178),2.2);t.ell(170,374,104,18,(198,188,154),1.4)
    t.poly([(60,276),(270,232),(284,250),(284,350),(72,372)],(116,30,28),2.2);t.poly([(48,262),(60,250),(272,206),(290,222),(286,246),(66,290)],(214,158,78),2.2);t.poly([(64,356),(286,336),(284,356),(74,378)],(206,146,66),2);[t.ell(90+k*32,300+(k%3)*18-k*4,10,8,(150,42,36),1.2) for k in range(6)]
    for x,y in((142,292),(206,279)): t.ell(x,y,19,17,(232,222,188),2);t.box(x-21,y-20,x+21,y-2,(148,42,36),0);t.line(x-22,y-1,x+22,y-3,2.8);t.ell(x+2,y+4,5,5,INK,0)
    t.path([(150,332),(172,327),(200,327)],3);t.path([(196,322),(203,331)],2)
    for P in([(0,0),(46,0),(0,34)],[(340,512),(300,512),(340,470)]): t.poly(P,(120,108,80),1.8)
    t.poly([(292,-4),(344,30),(330,52),(276,16)],(212,190,120),1.3);t.path([(0,200),(120,206),(340,196)],1.1,(150,104,34));t.ticks(24,16,1.1);return t.i
def postB():
    t=D('postB',(206,190,128),17);t.wash((188,170,110),.64);f='truetype/crosextra/Caladea-Bold.ttf';t.text(170,10,'LOST',98,INK,f,1.5,1,3);b=(142,104,66)
    t.ell(176,252,76,38,b,2.4);[t.poly([(x,270),(x+15,270),(x+12+s,352),(x+2+s,352)],b,2) for x,s in((116,-3),(142,4),(204,-2),(228,3))];[t.box(x+s,346,x+15+s,356,(40,34,28),0) for x,s in((116,-3),(142,4),(204,-2),(228,3))]
    t.poly([(110,240),(82,186),(104,170),(136,222)],b,2.2);t.poly([(110,164),(58,190),(36,222),(46,236),(74,230),(112,204)],b,2.2);t.ell(40,228,11,9,(166,48,38),1.8);t.ell(78,196,8,7,(226,214,176),1.6);t.line(68,194,88,193,2.4);t.ell(79,199,2.6,2.6,INK,0);t.poly([(110,172),(138,160),(122,184)],b,1.8);t.poly([(248,232),(268,226),(256,250)],b,1.8)
    for q in(0,20): t.path([(100+q,168),(104+q*1.6,130),(90+q*2.4,104)],3.4);t.path([(103+q*1.4,142),(122+q*1.7,120)],3);t.path([(102+q*1.5,128),(82+q*1.5,116)],3)
    t.text(170,368,'DOES NOT WANT',29,INK,f,1,1,1);t.text(170,400,'TO BE FOUND',29,INK,f,1,1,1)
    for k in range(9):
        x=k*38
        if k in(2,5,6): t.box(x,446,x+38,512,(84,74,56),0)
        else: t.line(x,446,x,512,1.6);[t.line(x+q,456,x+q,500,1.6,INK,.2) for q in(13,22)]
    t.line(0,446,340,446,1.3,INK,.3);t.ell(170,9,6,6,(158,46,36),1.5);t.ticks(18,14,1);return t.i
def open_():
    t=D('open',(158,48,38),18);t.wash((130,40,32),.66);t.rr(14,14,370,242,16,(220,208,172),2.4);t.wash((200,186,148),.72,box=(20,22,364,234));f='truetype/crosextra/Caladea-Bold.ttf';t.text(193,14,'OPEN',118,INK,f,.8,1,2);t.text(190,11,'OPEN',118,(162,48,38),f,.8,1,2)
    t.text(192,158,'AGAINST',30,INK,'opentype/inter/InterDisplay-Black.otf',.8,1,2);t.text(192,192,'BETTER ADVICE',30,INK,'opentype/inter/InterDisplay-Black.otf',.8,1,2)
    for x,y in((60,30),(324,30)): t.ell(x,y,6,6,(40,36,28),1)
    t.ell(330,216,14,10,(150,96,58),1.2,j=.3);t.ticks(14,14,1.1);return t.i
def wc():
    t=D('wc',(196,182,140),31);t.wash((178,160,116),.66);t.box(0,0,336,288,(196,182,140),0);t.wash((176,156,110),.7,box=(0,0,336,288));f='opentype/inter/InterDisplay-Black.otf'
    t.text(168,34,'OCCUPIED',58,(36,40,52),f,3.2,1);t.line(34,108,300,100,4,(150,44,34),0,1.5);t.line(48,117,292,111,3,(150,44,34),0,1.5)
    t.text(168,136,'(STILL)',54,(36,40,52),f,3.6,1);t.text(176,222,'SINCE NOVEMBER',21,(110,48,38),f,2.2,1)
    for x,y in((28,16),(306,20)): t.poly([(x-22,y-10),(x+22,y-13),(x+24,y+9),(x-20,y+12)],(214,200,150),1.2)
    t.ell(286,250,24,20,(150,110,64),0,j=.2);t.ell(286,250,18,15,(190,172,128),0,j=.2);t.ticks(12,12,1);return t.i
def card():
    t=D('card',(212,200,160),33);t.wash((196,180,136),.6);t.rr(7,7,233,143,8,(212,200,160),2);f='opentype/inter/InterDisplay-Black.otf'
    t.text(120,18,'RESERVED',36,(150,44,34),f,2.4,1);t.line(30,62,208,59,2.4,(36,40,52),0,1.2);t.text(120,70,'WALTER, 7:00',24,(36,40,52),f,2.4,1);t.line(38,86,206,84,2.2,(36,40,52),0,1);t.text(120,104,'8:00   9:00  ?',22,(36,40,52),f,2.4,1)
    t.ell(206,122,16,13,(160,116,66),0,j=.2);t.ell(206,122,12,9,(204,190,148),0,j=.2);return t.i
def slips():
    t=D('slips',(216,204,164),32);f='opentype/inter/InterDisplay-Bold.otf'
    for i,(a,b,c) in enumerate((('2 EGGS','NERVOUS',''),('PIE','(ASKED)','IT SAID NO'),('GRAVY','x 3','NO CUP'),('SANTA','AGAIN','ON THE HOUSE?'))):
        x=i*85;t.box(x,0,x+85,184,((216,204,164),(222,198,120),(206,196,160),(214,170,150))[i],0);t.line(x,0,x,184,2.4)
        t.text(x+43,20,a,19,(36,40,52),f,1.4,1);t.text(x+43,48,b,16,(36,40,52),f,1.4,1);t.text(x+43,78,c,9.5,(150,44,34),f,.8,1)
        for y in(104,120,136,152): t.line(x+10,y,x+75-t.r.uniform(0,26),y,1.1,(120,110,84),.15)
    t.ell(120,160,13,11,(160,116,66),0,j=.25);t.ell(300,146,9,8,(150,44,34),0,j=.3);return t.i
def ceil():
    t=D('ceil',(96,104,88),19);t.wash((84,92,78),.6)
    for cx,cy,r in((250,120,66),(268,136,46)): t.ell(cx,cy,r,r*.8,(120,100,66),1.2,(94,72,44),n=20,j=.13);t.ell(cx,cy,r*.82,r*.64,(104,106,84),0,n=20,j=.13)
    t.dots(420,1.3,(58,64,54));t.poly([(192,192),(222,192),(204,206),(192,226)],(36,38,32),1.4)
    for k in(0,192,384): t.line(0,k,384,k,6,(52,56,46),0,.2);t.line(k,0,k,384,6,(52,56,46),0,.2);t.line(0,k+3,384,k+3,1.3);t.line(k+3,0,k+3,384,1.3)
    t.ticks(16,14,1.1);return t.i
def wood():
    t=D('wood',(92,72,46),20)
    for i in range(8): x=i*80;t.box(x,0,x+80,640,mix((92,72,46),(40,34,24),t.r.uniform(0,.32)),0)
    t.wash((74,58,38),.62,1.6,3,.3);t.wash((116,94,62),.93,1.6,4,.3)
    for i in range(8):
        x=i*80;t.line(x,0,x,640,3.4,(22,21,16),.01);t.line(x+5,0,x+5,640,1.2,(122,100,68),.25)
        for _ in range(4): y=t.r.uniform(0,480);z=x+t.r.uniform(14,68);t.line(z,y,z+t.r.uniform(-5,5),y+t.r.uniform(50,190),1.3,(36,30,21),.1)
        if t.r.random()<.5: y=t.r.uniform(60,560);t.ell(x+42,y,8,12,(56,42,26),1.5);t.ell(x+42,y,3.5,6,(34,27,18),0)
    t.dots(50,1.8);t.ticks(20,24,1.2);return t.i
# the lot outside
def digits():
    t=D('digits',(206,198,168),31);t.wash((188,178,146),.66)
    for k in range(10): t.text(k*64+32,2,str(k),50,(34,34,28),mid=1,jit=1.2);t.line(k*64,0,k*64,60,1.2,(110,104,86))
    return t.i
def cig():
    t=D('cig',(212,196,150),32);t.wash((196,176,126),.6);C=[(158,54,42),(62,110,102),(214,158,56),(226,218,190),(88,92,80),(170,96,48),(120,60,66),(140,148,120)]
    t.box(6,6,328,178,(212,196,150),2.4);t.text(167,10,'CIGARETTES',26,(120,40,32),mid=1,sp=3);t.line(18,42,316,42,1.6)
    for k in range(8):
        x=16+k*38.6;c=C[k];e=k in(2,6);t.box(x,54,x+32,116,(58,52,40) if e else c,1.8)
        if not e:
            t.box(x,54,x+32,68,mix(c,(240,232,204),.7),1.2);q=k%4
            if q==0: t.ell(x+16,92,8,8,(232,222,190),1.2)
            elif q==1: t.poly([(x+16,80),(x+26,102),(x+6,102)],(232,222,190),1.2)
            elif q==2: t.box(x+5,84,x+27,98,(150,52,40),1.2)
            else: [t.line(x+5,82+j*7,x+27,82+j*7,2.2,(150,52,40)) for j in range(4)]
        else: t.text(x+16,78,'NO',12,(214,202,160),mid=1)
        t.box(x+3,124,x+29,136,(236,228,200),1.1);t.text(x+16,124,'.35' if k!=4 else '1.90',9,(40,38,30),mid=1)
    t.text(167,146,'PULL HARD. HARDER.',17,(62,54,40),mid=1,sp=1);t.dots(26,1.5);return t.i
def ice():
    t=D('ice',(196,196,176),33);t.wash((172,178,160),.6);t.text(100,-4,'ICE',92,(158,50,40),mid=1,sp=5)
    for x in(36,64,98,130,166): h=t.r.uniform(10,26);t.poly([(x-7,86),(x+7,86),(x+1,86+h)],(150,196,186),1.2)
    t.text(100,112,'AS IF YOU NEEDED IT',16,(44,60,56),mid=1);t.ticks(16,9,1.1);t.dots(22,1.8,(96,60,38));return t.i
def order():
    t=D('order',(206,194,156),34);t.wash((190,176,134),.6);t.box(4,4,106,146,(206,194,156),2);t.box(4,4,106,28,(150,50,40),1.6);t.text(55,6,'EAT HERE',16,(236,226,196),mid=1)
    for k,(a,b) in enumerate((('BURGER','.60'),('FRIES','.25'),('SHAKE','.40'),('REGRET','FREE'))): t.text(11,36+k*20,a,13,(40,36,28));t.text(74,36+k*20,b,13,(150,50,40))
    t.line(12,120,98,120,1.4);t.text(55,124,'HONK TWICE',12,(40,36,28),mid=1);return t.i
def drive():
    w,h=A['drive'][2:];A['drv']=(0,0,h,w);t=D('drv',(206,196,160),35);del A['drv'];t.wash((186,174,136),.6);t.box(5,5,h-5,w-5,(206,196,160),2.6);t.box(12,12,h-12,w-12,(206,196,160),1.4,(150,50,40))
    t.text(h/2,14,'DRIVE IN',58,(156,50,40),mid=1,sp=4,jit=1.5);t.text(h/2,78,'EAT IN YOUR CAR. WE DO NOT MIND.',17,(44,42,34),mid=1,sp=.5);t.dots(60,2.2,(120,74,44));t.ticks(18,12,1.3,(110,70,44));return t.i.rotate(90,expand=True)
if __name__=='__main__':
    a=sys.argv[1:];v=a.pop(a.index('--view')+1) if '--view' in a else None;a=[x for x in a if x[0]!='-'];O=Image.new('RGBA',(2048,2048),(128,128,128,255))
    for k,(x,y,w,h) in A.items():
        if k=='wreath': O.paste(Image.open(HERE+'/../../pieces/corner/art/plates.webp').convert('RGBA').crop((1536,1024,1920,1408)),(x,y));continue
        f=f'{a[0]}/{k}.png' if a else '';p=Image.open(f).convert('RGB') if f and os.path.exists(f) else globals()['open_' if k=='open' else k]()
        O.paste(p.resize((w,h),Image.LANCZOS),(x,y))
    O.save(HERE+'/plates.webp',quality=88,method=5,exact=True)
    if v: O.convert('RGB').save(v)
