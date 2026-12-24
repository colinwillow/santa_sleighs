"""The small surfaces of the home set that are drawn by code (no picture tool). Used by plates.py: a painted picture of the same name wins."""
import math,random
from PIL import Image,ImageDraw
INK=(30,31,24);CR=(230,214,172);RD=(165,58,44);MU=(212,156,50);TE=(74,112,103);BR=(107,74,46);DK=(52,44,34);GR=(150,146,124);OL=(112,112,60);OR=(201,98,46);CR2=(208,188,142);DR=(118,38,34);DT=(44,72,66)
class D:
    def __init__(s,w,h,bg=CR,seed=1): s.w,s.h=w,h;s.i=Image.new('RGB',(w,h),bg);s.d=ImageDraw.Draw(s.i);s.r=random.Random(seed)
    def j(s,a): return s.r.uniform(-a,a)
    def poly(s,p,c,ink=5,wob=0):
        p=[(x+s.j(wob),y+s.j(wob)) for x,y in p];s.d.polygon(p,fill=c)
        if ink: s.line(p+[p[0]],ink)
    def line(s,p,w=5,c=INK):
        for a,b in zip(p,p[1:]):
            L=math.hypot(b[0]-a[0],b[1]-a[1]);n=max(1,int(L/40));q=[(a[0]+(b[0]-a[0])*i/n+(s.j(w*.25) if 0<i<n else 0),a[1]+(b[1]-a[1])*i/n+(s.j(w*.25) if 0<i<n else 0)) for i in range(n+1)]
            for u,v in zip(q,q[1:]): s.d.line([u,v],fill=c,width=max(1,int(w*s.r.uniform(.7,1.25))))
    def rect(s,x0,y0,x1,y1,c,ink=5,wob=0): s.poly([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],c,ink,wob)
    def ell(s,x,y,rx,ry=None,c=CR,ink=5,n=48,j=0,a0=0,a1=math.tau): s.poly([(x+math.cos(a0+(a1-a0)*i/n)*rx*(1+s.j(j)),y+math.sin(a0+(a1-a0)*i/n)*(ry or rx)*(1+s.j(j))) for i in range(n)],c,ink)
    def star(s,x,y,r,c,n=5,k=.45,ink=4,rot=-math.pi/2): s.poly([(x+math.cos(rot+i*math.pi/n)*r*(k if i%2 else 1),y+math.sin(rot+i*math.pi/n)*r*(k if i%2 else 1)) for i in range(2*n)],c,ink)
    def spots(s,n,c,r=8,j=.5):
        for _ in range(n): q=s.r.uniform(.3,1)*r;s.ell(s.r.random()*s.w,s.r.random()*s.h,q,q*s.r.uniform(.5,1),c,0,9,j)
    def ticks(s,n,l=30,w=4,c=INK):
        for _ in range(n): x,y,a=s.r.random()*s.w,s.r.random()*s.h,s.r.random()*7;q=l*s.r.uniform(.3,1);s.line([(x,y),(x+math.cos(a)*q,y+math.sin(a)*q)],w,c)
    def hills(s,y,a,c,ink=5,f=1.): 
        o=s.r.random()*9;s.poly([(0,s.h)]+[(x,y+a*(math.sin(x*f/s.w*6+o)*.6+math.sin(x*f/s.w*15+o*2)*.3)) for x in range(0,s.w+1,16)]+[(s.w,s.h)],c,ink)
def house(d,x,y,w,h,wall,lit=1):
    d.rect(x,y-h,x+w,y,wall);d.poly([(x-w*.1,y-h),(x+w*.5,y-h*1.7),(x+w*1.1,y-h)],CR);d.rect(x+w*.3,y-h*.7,x+w*.6,y-h*.3,MU if lit else DK,4)
def town():
    d=D(1152,768,(166,168,150),3);d.spots(9,(182,182,162),120);d.hills(330,60,(128,136,124));d.hills(470,50,(214,206,178))
    for i in range(9): house(d,70+i*115+d.j(20),560+d.j(50),80,60,[(122,108,86),(146,128,98),(98,96,82)][i%3],i%3==0)
    d.rect(560,250,630,520,(134,122,98));d.poly([(545,250),(595,70),(645,250)],(96,98,86));d.rect(585,300,606,345,DK,3);d.hills(620,30,(226,218,190));d.ticks(40,40);d.spots(60,(240,234,212),6);return d.i
def ship():
    d=D(768,768,(150,166,156),5);d.spots(8,(172,182,166),130)
    for k in range(4): d.hills(560+k*55,24,[(120,140,134),(196,196,174),(140,156,146),(214,208,182)][k],5,2)
    d.poly([(620,300),(730,215),(710,330),(735,430)],(140,120,92));d.ell(390,320,280,105,(188,172,136));
    for k in(-50,0,50): d.line([(390-275*math.cos(math.asin(k/105)),320+k),(390,320+k*1.25),(390+275*math.cos(math.asin(k/105)),320+k)],4)
    d.rect(320,425,470,470,(110,92,70));[d.rect(335+i*32,435,355+i*32,455,MU,3) for i in range(4)];d.ticks(20,30);return d.i
def deer():
    d=D(1152,768,(66,100,94),7);d.spots(5,(82,118,108),150);d.hills(330,110,(46,74,70));d.hills(470,40,(196,142,48));d.hills(600,30,(176,120,40),4,2);d.ticks(130,40,5,(120,84,34))
    b=(140,90,54)
    for x in(420,500,690,750): d.rect(x,520,x+32,700,(112,70,44),5,4)
    d.ell(600,470,210,105,b);d.poly([(420,470),(385,270),(480,250),(560,420)],b,5);d.ell(420,250,78,92,b);d.ell(410,318,58,42,(190,150,104));d.ell(405,300,26,18,DK);
    for s in(-1,1):
        d.ell(420+s*36,215,30,32,(240,232,206));d.ell(420+s*20,222+s*6,11,13,INK,0);d.poly([(420+s*66,190),(420+s*130,160),(420+s*80,225)],b)
        d.line([(420+s*40,165),(420+s*90,90),(420+s*80,20)],16,(206,184,132));d.line([(420+s*85,85),(420+s*150,45)],14,(206,184,132));d.line([(420+s*62,130),(420+s*140,110)],12,(206,184,132))
    d.line([(385,345),(415,352),(450,338)],6);d.ell(815,440,26,20,CR);return d.i
def test():
    d=D(768,768,(92,98,90),2)
    for i in range(9): d.line([(i*96,0),(i*96,768)],5,CR);d.line([(0,i*96),(768,i*96)],5,CR)
    d.ell(384,384,350,None,(196,190,164),7)
    for i,c in enumerate([CR,MU,TE,(112,140,84),RD,DT,DK]): d.rect(110+i*78,230,188+i*78,400,c,4)
    for i in range(6): v=30+i*40;d.rect(150+i*78,400,228+i*78,480,(v,v+3,v-4),4)
    d.rect(200,130,568,230,DK);d.ell(384,180,34,None,CR);d.rect(235,480,533,570,RD);d.star(384,525,38,CR);d.line([(384,34),(384,734)],5);return d.i
def knit(d,step=24,c=None):
    for y in range(0,d.h,step):
        for x in range(0,d.w,step): d.line([(x,y),(x+step/2,y+step*.7)],3,c);d.line([(x+step,y),(x+step/2,y+step*.7)],3,c)
def st1():
    d=D(512,1024,RD,1);knit(d,26,DR)
    for i in range(6): 
        a=i*math.pi/3;q=lambda r,o=0:(256+math.cos(a+o)*r,430+math.sin(a+o)*r);d.line([q(0),q(170)],24,CR);d.line([q(170,.28),q(105),q(170,-.28)],18,CR)
    return d.i
def st2():
    d=D(512,1024,(178,66,38),2);knit(d,26,(132,42,32));y=430
    d.d.polygon([(120,y),(330,y-20),(380,y-120),(430,y-130),(455,y-95),(400,y-80),(370,y+60),(330,y+70),(420,y+170),(395,y+180),(290,y+80),(190,y+70),(120,y+190),(95,y+180),(140,y+60),(90,y+30)],fill=CR)
    for s in(0,34): d.line([(395+s*.4,y-125),(385+s,y-190),(350+s*2,y-230)],12,CR)
    return d.i
def st3():
    d=D(512,1024,RD,3);knit(d,26,DR)
    for k,y in enumerate((120,260,400,540,680,820,960)): d.line([(x*64,y+(40 if x%2 else -40)) for x in range(9)],34,CR if k%2==0 else MU)
    return d.i
def crease(d,c): 
    for _ in range(5): x,y=d.r.random()*d.w,d.r.random()*d.h;d.line([(x,y),(x+d.j(260),y+d.j(260))],4,c)
def wr1():
    d=D(768,768,MU,1);[d.star(48+(i+.5*(j%2))*128,64+j*128,30,RD,5,.45,3,d.j(1)) for i in range(-1,6) for j in range(6)];crease(d,(150,102,36));return d.i
def wr2():
    d=D(768,768,RD,2);[d.d.line([(i*96-768,768),(i*96,0)],fill=CR,width=20) for i in range(17)];crease(d,DR);return d.i
def wr3():
    d=D(768,768,TE,3)
    for i in range(-1,6):
        for j in range(6):
            x,y=60+(i+.5*(j%2))*128,64+j*128
            for k in range(3): d.poly([(x-14-k*9,y-14+k*18),(x,y-42+k*18),(x+14+k*9,y-14+k*18)],CR,0)
            d.rect(x-4,y+22,x+4,y+36,CR,0)
    crease(d,DT);return d.i
def wr4():
    d=D(768,768,(160,122,78),4);d.spots(14,(172,134,88),70);[crease(d,(112,80,48)) for _ in range(3)];d.rect(80,190,520,262,(206,180,112),4,5);d.rect(430,470,740,540,(206,180,112),4,5);d.ticks(20);return d.i
def grain(d,c,n=26):
    for _ in range(n): x,y=d.r.random()*d.w,d.r.random()*d.h;d.line([(x,y),(x+d.r.uniform(100,500),y+d.j(10))],4,c)
def knob(d,x,y,r,c=CR2): d.ell(x,y,r,None,DK);d.ell(x-3,y-4,r*.78,None,c,4);d.line([(x,y),(x+d.j(r),y-r*.7)],8)
def radio():
    d=D(960,768,(122,78,46),6);grain(d,(84,52,32));d.rect(50,50,910,420,(150,122,74),8);[d.line([(55,y),(905,y)],5,(104,80,48)) for y in range(64,416,18)]
    for y in(140,235,330): d.rect(50,y,910,y+26,(122,78,46),5)
    d.rect(250,470,710,690,CR,8);[d.line([(270,500+k*42),(690,500+k*42)],3) for k in range(5)];[d.line([(275+i*21,500+(i%4)*42),(275+i*21,522+(i%4)*42)],4) for i in range(20)];d.line([(560,478),(560,684)],9,RD);knob(d,140,585,84);knob(d,820,585,84);return d.i
def recf():
    d=D(960,768,(196,184,150),8);d.spots(20,(176,162,126),40);d.rect(50,70,590,700,(150,138,104),8)
    for i in range(70,590,22): d.line([(i,72),(i,698)],4,(84,74,54))
    for i in range(92,700,22): d.line([(52,i),(588,i)],4,(84,74,54))
    for x in(695,850):
        for y in(210,430): knob(d,x,y,58,(176,172,154));d.line([(x-46,y+84),(x+46,y+84)],4)
    d.rect(650,560,900,680,RD,6);d.ell(720,620,26,None,MU,4);d.ell(825,620,26,None,CR,4);d.spots(9,(150,96,60),18);return d.i
def spines(n,seed,cols,lo,hi,orn):
    d=D(2048,512,DK,seed);x=0
    while x<2040:
        w=d.r.uniform(lo,hi);t=0 if d.r.random()<.7 else d.r.uniform(8,60);c=d.r.choice(cols);d.rect(x,t,x+w,512,c,5)
        if orn:
            k=d.r.choice([MU,CR,DK,RD]);a=d.r.uniform(60,130);d.rect(x+4,t+a,x+w-4,t+a+d.r.uniform(14,40),k,3);d.rect(x+4,430,x+w-4,448,k,3)
            if d.r.random()<.5: d.star(x+w/2,t+a+110,min(30,w*.3),k,4,.5,3)
            elif d.r.random()<.6: d.rect(x+w*.3,t+a+80,x+w*.7,380,k,3)
        elif d.r.random()<.5: d.line([(x+w/2,t+60),(x+w/2,t+d.r.uniform(150,380))],4,INK if sum(c)>330 else CR)
        x+=w
    d.ticks(30,30,3);return d.i
def books(): return spines(20,4,[RD,MU,TE,BR,CR2,DR,DT,OL],60,125,1)
def recs(): return spines(50,9,[CR,CR2,GR,RD,MU,TE,DT,BR,(190,180,150)],22,50,0)
def clock():
    d=D(768,768,(150,106,48),5);c=384;d.ell(c,c,382,None,(186,136,58),8);d.ell(c,c,330,None,(222,206,162),8);d.ell(c,c,215,None,(206,186,138),4)
    for i in range(60): a=i*math.tau/60;d.line([(c+math.cos(a)*312,c+math.sin(a)*312),(c+math.cos(a)*324,c+math.sin(a)*324)],4)
    for i,n in enumerate([3,1,2,3,2,1,2,3,4,2,1,2]):
        a=i*math.tau/12-math.pi/2
        for k in range(n): o=(k-(n-1)/2)*.075;d.line([(c+math.cos(a+o)*232,c+math.sin(a+o)*232),(c+math.cos(a+o*.9)*300,c+math.sin(a+o*.9)*300)],14)
    for i in range(8): a=i*math.pi/4;d.star(c+math.cos(a)*120,c+math.sin(a)*120,26,(176,130,60),4,.4,3)
    d.spots(5,(196,170,116),26);return d.i
def mag1():
    d=D(576,768,MU,1);d.ell(290,330,220,None,OR,7);d.rect(0,560,576,768,DT,6);d.ell(280,480,150,120,TE,8);d.poly([(400,440),(510,370),(520,400),(415,510)],TE,8);d.ell(125,480,50,64,MU,14);d.ell(280,372,70,22,CR,7);d.ell(280,345,18,None,RD,5)
    for x in(470,515): d.line([(x,340),(x-25,290),(x+10,240),(x-15,180)],14,CR)
    d.rect(40,40,536,120,CR,6);d.rect(60,58,380,102,RD,0);d.poly([(576,0),(576,110),(480,0)],CR2,6);return d.i
def mag2():
    d=D(576,768,CR,2);[d.rect(i*96,0,i*96+48,768,MU,0) for i in range(6)];d.push=0
    d.rect(262,150,316,460,BR,7);d.rect(246,60,332,160,DK,7);d.ell(288,600,150,130,RD,8);d.ell(288,450,108,96,RD,8);d.ell(288,520,46,None,DK,6);d.rect(230,635,346,662,DK,5);[d.line([(272+k*10,90),(272+k*10,640)],3,CR) for k in range(4)]
    d.d.ellipse([350,620,530,800],outline=(132,84,46),width=9);d.rect(36,30,220,110,RD,6);d.ticks(12);return d.i
def photo(f,bg):
    d=D(512,512,(222,208,170),3);d.rect(48,48,464,464,bg,6);f(d);d.i.paste(D(512,48,(222,208,170)).i,(0,464));d.line([(48,464),(464,464)],6);return d.i
def ph1(): return photo(lambda d:(d.poly([(150,464),(180,300),(340,300),(370,464)],(170,166,150)),d.ell(260,260,92,84,(196,192,174)),d.poly([(170,220),(130,330),(190,320)],(80,78,70)),d.poly([(345,220),(392,330),(330,320)],(80,78,70)),d.ell(262,296,46,34,(222,216,198)),d.ell(262,282,17,12,INK,0),d.ell(226,246,9,None,INK,0),d.ell(294,246,9,None,INK,0),d.poly([(205,190),(275,64),(322,196)],(110,106,96)),d.ell(275,66,14,None,CR)),(130,128,116))
def ph2(): return photo(lambda d:(d.hills(380,14,(214,210,194)),d.ell(270,370,88,76,(230,226,210)),d.ell(236,250,62,56,(230,226,210)),d.ell(278,168,42,38,(230,226,210)),d.poly([(236,136),(318,150),(326,92),(256,80)],(48,46,42)),d.line([(180,250),(90,190)],8),d.line([(298,240),(398,280)],8),d.poly([(280,166),(350,186),(282,182)],(70,66,60)),d.ell(264,158,6,None,INK,0),d.ell(290,162,6,None,INK,0)),(120,120,112))
def ph3(): return photo(lambda d:(d.hills(400,8,(202,184,146)),house(d,140,380,190,130,(150,122,88)),d.rect(80,370,440,420,(92,74,54)),d.poly([(170,370),(210,326),(330,326),(370,370)],(112,92,68)),d.ell(150,424,28,None,DK),d.ell(370,424,28,None,DK)),(188,164,124))
def dial():
    d=D(512,512,(206,190,148),2);c=256;d.ell(c,c,252,None,(178,140,58),8);d.ell(c,c,226,None,(222,206,166),7)
    for i in range(10): a=-1.0-i*.5;d.ell(c+math.cos(a)*170,c+math.sin(a)*170,38,None,(62,52,38),6);d.ell(c+math.cos(a)*170+5,c+math.sin(a)*170+6,26,None,(196,180,140),0)
    d.ell(c,c,92,None,(200,170,96),6);d.rect(c+110,c+120,c+216,c+146,(190,190,172),6,6);return d.i
def label():
    d=D(512,512,OR,2);d.ell(256,256,254,None,OR,6);d.ell(256,300,150,60,CR,0);d.ell(256,256,214,None,None,4) if 0 else None;d.star(256,130,54,CR);d.line([(170,300),(342,300)],8);d.line([(200,325),(312,325)],6);d.ell(256,256,14,None,INK,0);return d.i
def cookie():
    d=D(512,512,(196,136,70),6);d.ell(256,256,254,None,(196,136,70),9);d.ell(236,236,205,None,(214,158,88),0,40,.03)
    for _ in range(17): a,q=d.r.random()*7,d.r.uniform(20,205);d.ell(256+math.cos(a)*q,256+math.sin(a)*q,d.r.uniform(18,32),d.r.uniform(16,28),(70,40,26),5,9,.2)
    for _ in range(8): a,q=d.r.random()*7,d.r.uniform(40,190);x,y=256+math.cos(a)*q,256+math.sin(a)*q;d.line([(x,y),(x+d.j(50),y+d.j(50)),(x+d.j(80),y+d.j(80))],5,(120,74,38))
    return d.i
def must():
    d=D(768,768,(160,120,46),7);d.spots(22,(176,136,60),70,.4);d.spots(14,(132,96,38),60,.4);d.spots(7,(214,190,130),20,.6);d.ticks(60,30,4,(120,86,34));d.ticks(16,46,4);return d.i
def olive():
    d=D(768,768,(126,120,58),17);d.spots(22,(140,134,70),70,.4);d.spots(8,(104,98,48),46,.4);d.spots(7,(178,166,112),20,.6);d.ticks(60,30,4,(78,74,36));d.ticks(16,46,4);return d.i
def red():
    d=D(768,768,(158,58,42),9);d.spots(20,(174,72,52),70,.4);d.spots(8,(134,46,36),46,.4)
    for _ in range(26):
        x,y=d.r.random()*768,d.r.random()*768;p=[(x,y)]
        for _ in range(4): x+=d.j(50);y+=d.j(50);p.append((x,y))
        d.line(p,4,(98,34,28))
    d.spots(9,(206,166,122),13,.6);return d.i
def games():
    d=D(960,768,RD,3)
    for k,c in enumerate([RD,MU,TE,CR2]):
        y=k*192;d.rect(0,y,960,y+192,c,9);e=[CR,DR,CR,TE][k];d.rect(40,y+44,960-d.r.uniform(260,420),y+148,e,6);d.star(830,y+96,58,[MU,CR,OR,RD][k],[5,8,4,6][k]);[d.ell(110+i*90,y+96,20,None,c,4) for i in range(4)]
    d.ticks(30);return d.i
def draw():
    d=D(576,768,(224,206,158),3)
    def scr(x,y,rx,ry,c,n=60):
        p=[]
        for i in range(n): t=-1+2*i/n;w=math.sqrt(max(0,1-t*t))*rx;p.append((x+(w if i%2 else -w)+d.j(8),y+t*ry))
        d.line(p,8,c)
    d.poly([(420,560),(470,200),(545,560)],(224,206,158),0);d.line([(420,560),(482,200),(545,560),(420,560)],9,(70,110,70));scr(482,470,46,90,(84,126,78),26);d.line([(485,560),(480,630)],14,BR)
    scr(230,520,140,120,RD);d.ell(230,300,82,78,(222,170,130),8);scr(230,370,76,70,(244,238,220),40);d.poly([(150,250),(280,90),(312,250)],RD,8);d.ell(280,92,24,None,CR);d.line([(180,265),(222,290)],10);d.line([(285,262),(242,290)],10);d.ell(205,302,8,None,INK,0);d.ell(258,302,8,None,INK,0)
    d.rect(360,440,410,540,(240,236,220),7);d.rect(374,410,396,440,(240,236,220),6);d.line([(330,480),(362,490)],12,RD)
    for x in(180,280): d.rect(x-28,630,x+28,700,DK,6)
    d.poly([(210,10),(380,0),(384,46),(214,58)],(206,190,120),4);return d.i
def cal():
    d=D(576,768,CR,5);d.rect(24,50,552,350,(90,122,116),6)
    for i in range(9): x=60+i*58;h=d.r.uniform(110,200);d.poly([(x-40,330),(x,330-h),(x+40,330)],DT,5);d.poly([(x-16,330-h*.6),(x,330-h),(x+16,330-h*.6)],CR,4)
    d.rect(24,310,552,350,(226,220,196),5);d.ell(470,100,26,None,CR,4)
    for j in range(5):
        for i in range(7):
            x,y=24+i*75.4,380+j*70;d.rect(x,y,x+75.4,y+70,CR,4)
            if j*7+i<24: d.line([(x+12,y+12),(x+60,y+56)],6,RD);d.line([(x+60,y+12),(x+14,y+56)],6,RD)
    d.poly([(552,768),(552,690),(480,768)],CR2,5);d.rect(0,0,576,34,BR,6);return d.i
def crack():
    d=D(768,768,(255,255,255),12);P=lambda r,j:[(384+math.cos(i*math.tau/40)*r*(1+d.j(j)),384+math.sin(i*math.tau/40)*r*.9*(1+d.j(j))) for i in range(40)]
    a=P(345,.12);d.poly(a,(156,148,112),8);d.poly([(384+(x-384)*.88+d.j(12),384+(y-384)*.88+d.j(12)) for x,y in a],(158,150,130),6);d.poly([(x*.4+290,y*.35+190) for x,y in P(345,.2)],(110,84,56),6);[d.line([(330,y),(550,y+d.j(8))],7) for y in(270,310,350,390)]
    for _ in range(6): x,y=384+d.j(150),384+d.j(150);d.line([(x,y),(x+d.j(110),y+d.j(110)),(x+d.j(170),y+d.j(170))],5)
    return d.i
def round():
    d=D(768,768,RD,3);c=[RD,CR2,TE,MU,DR,CR,TE,RD,MU,CR2,DT,RD]
    for k in range(12): r=382-k*32;d.ell(384,384,r,None,c[k],5);[d.line([(384+math.cos(a)*r,384+math.sin(a)*r),(384+math.cos(a+.05)*(r-30),384+math.sin(a+.05)*(r-30))],3) for a in [i*math.tau/max(8,int(r/7)) for i in range(max(8,int(r/7)))]] if r>40 else 0
    return d.i
def lace():
    d=D(768,768,(0,0,0),3);c=CR
    for i in range(20): a=i*math.tau/20;x,y=384+math.cos(a)*318,384+math.sin(a)*318;d.d.ellipse([x-60,y-60,x+60,y+60],fill=c);d.d.ellipse([x-26,y-26,x+26,y+26],fill=(0,0,0))
    d.d.ellipse([84,84,684,684],fill=c)
    for n,r,h in((26,262,20),(18,196,24),(10,124,26)): [d.d.ellipse([384+math.cos(i*math.tau/n)*r-h,384+math.sin(i*math.tau/n)*r-h,384+math.cos(i*math.tau/n)*r+h,384+math.sin(i*math.tau/n)*r+h],fill=(0,0,0)) for i in range(n)]
    for r in(230,160,90): d.d.ellipse([384-r,384-r,384+r,384+r],outline=(150,130,90),width=6)
    return d.i
def cow():
    d=D(512,512,CR,3);d.ell(256,256,252,None,CR,10);d.ell(256,235,96,110,(244,238,218),9);d.ell(200,200,42,52,DK,0);d.ell(256,330,92,56,(214,150,120),9)
    for s in(-1,1): d.poly([(256+s*88,170),(256+s*180,140),(256+s*160,210),(256+s*95,215)],(244,238,218),9);d.poly([(256+s*50,130),(256+s*92,70),(256+s*82,150)],MU,8);d.ell(256+s*36,215,16,None,INK,0);d.line([(256+s*70,185),(256+s*12,200)],11);d.ell(256+s*34,322,11,15,INK,0)
    d.line([(215,362),(256,350),(297,362)],8);return d.i

def stars():  # paper of the child's room: moons and stars, a few torn spots
    d=D(576,576,(78,104,102),21);d.spots(16,(70,94,94),60)
    for i in range(5):
        for j in range(5):
            x,y=60+(i+.5*(j%2))*116,58+j*116
            if (i+j*2)%3: d.star(x,y,26,[MU,CR2][(i+j)%2],5,.42,5,d.j(.6))
            else: d.ell(x,y,30,None,CR2,5);d.ell(x+15,y-7,25,None,(78,104,102),4)
    d.spots(12,CR2,6);d.ticks(12,26);return d.i
def quilt():  # patchwork, five by five
    d=D(580,580,RD,22);C=[RD,MU,TE,CR,OL,DT,CR2,OR]
    for i in range(5):
        for j in range(5):
            x,y=i*116,j*116;k=(i*3+j*5+(i*j)%3)%8;c=C[k];e=C[(k+3)%8];d.rect(x,y,x+116,y+116,c,6)
            if (i+j)%3==0: d.poly([(x+4,y+112),(x+112,y+4),(x+112,y+112)],e,5)
            elif (i+j)%3==1: d.star(x+58,y+58,34,e,4,.5,4)
            else: [d.line([(x+8,y+q),(x+108,y+q)],9,e) for q in(30,58,86)]
            for q in range(10,110,20): d.line([(x+q,y+9),(x+q+9,y+9)],3,CR)
    return d.i
G={'A':[[(0,6),(2,0),(4,6)],[(1,4),(3,4)]],'C':[[(4,1),(2,0),(0,2),(0,4),(2,6),(4,5)]],'D':[[(0,0),(0,6),(3,5),(4,3),(3,1),(0,0)]],'E':[[(4,0),(0,0),(0,6),(4,6)],[(0,3),(3,3)]],'H':[[(0,0),(0,6)],[(4,0),(4,6)],[(0,3),(4,3)]],'I':[[(2,0),(2,6)]],'K':[[(0,0),(0,6)],[(4,0),(0,3),(4,6)]],'L':[[(0,0),(0,6),(4,6)]],'M':[[(0,6),(0,0),(2,3),(4,0),(4,6)]],'N':[[(0,6),(0,0),(4,6),(4,0)]],'O':[[(2,0),(0,2),(0,4),(2,6),(4,4),(4,2),(2,0)]],'R':[[(0,6),(0,0),(4,1),(3,3),(0,3),(4,6)]],'S':[[(4,1),(2,0),(0,1),(4,4),(2,6),(0,5)]],'T':[[(0,0),(4,0)],[(2,0),(2,6)]],'U':[[(0,0),(0,5),(2,6),(4,5),(4,0)]],'W':[[(0,0),(1,6),(2,3),(3,6),(4,0)]],'Y':[[(0,0),(2,3),(4,0)],[(2,3),(2,6)]],'G':[[(4,1),(2,0),(0,2),(0,4),(2,6),(4,5),(4,3),(2,3)]],'P':[[(0,6),(0,0),(4,1),(3,3),(0,3)]],',':[[(1,5),(0,7)]],'.':[[(1,6),(2,6)]]}
def dear():  # the letter on the refrigerator
    d=D(512,512,(232,222,190),23)
    for y in range(96,512,62): d.line([(0,y),(512,y)],2,(150,170,164))
    for r,(t,c) in enumerate([('SANTA,',RD),('THE MILK IS',INK),('IN HERE.',INK),('PLEASE DO',INK),('NOT WAKE IT',INK)]):
        x=30+d.j(10);w=min(34,440/len(t))
        for ch in t:
            q=w/5*d.r.uniform(.88,1.1);y=36+r*84+d.j(6)
            for st in G.get(ch,[]): d.line([(x+a*q+d.j(2),y+b*8+d.j(2)) for a,b in st],10,c)
            x+=w*1.12
    d.star(440,70,40,MU,5,.45,5);d.ell(420,470,24,None,(206,180,130),0);return d.i
