"""Draws the repeating surfaces (tiles.webp, 9 x 512) and the noise (noise.webp), and packs the painted plates (plates.webp).  python3 pieces/corner/tiles.py PLATESDIR"""
import sys,os,random,math
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
HERE=os.path.dirname(os.path.abspath(__file__))+'/art/';N=1024
INK=(30,32,26)
def fbm(n,beta,seed,ax=1,ay=1):
    r=np.random.default_rng(seed);fx=np.fft.fftfreq(n)*n*ax;fy=np.fft.fftfreq(n)*n*ay
    k=np.hypot(fx[None,:],fy[:,None]);k[0,0]=1
    f=np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*k**(-beta)).real
    o=np.argsort(np.argsort(f.ravel())).reshape(n,n)/(n*n-1)
    return o
class T:
    def __init__(s,seed,base=(240,240,238)):
        s.r=random.Random(seed);s.i=Image.new('RGB',(N,N),base);s.d=ImageDraw.Draw(s.i)
    def w(s,f):
        for ox in(-N,0,N):
            for oy in(-N,0,N): f(ox,oy)
    def line(s,x0,y0,x1,y1,w=4,c=INK,gap=0.,wob=2):
        L=math.hypot(x1-x0,y1-y0);n=max(2,int(L/18));p=[(x0+(x1-x0)*i/n+s.r.uniform(-wob,wob)*(0<i<n),y0+(y1-y0)*i/n+s.r.uniform(-wob,wob)*(0<i<n)) for i in range(n+1)];skip=0
        for i in range(n):
            if skip>0: skip-=1;continue
            if s.r.random()<gap: skip=s.r.randint(1,4)
            a,b=p[i],p[i+1];ww=max(1,int(w*s.r.uniform(.6,1.25)))
            s.w(lambda ox,oy:s.d.line([a[0]+ox,a[1]+oy,b[0]+ox,b[1]+oy],fill=c,width=ww))
    def blob(s,x,y,rx,ry,c,j=.35,n=16):
        p=[(x+math.cos(a)*rx*s.r.uniform(1-j,1+j),y+math.sin(a)*ry*s.r.uniform(1-j,1+j)) for a in[i*math.tau/n for i in range(n)]]
        s.w(lambda ox,oy:s.d.polygon([(a+ox,b+oy) for a,b in p],fill=c))
    def ticks(s,n,l=22,w=4,c=INK,slope=None):
        for _ in range(n):
            x,y=s.r.random()*N,s.r.random()*N;a=s.r.uniform(0,math.tau) if slope is None else slope+s.r.uniform(-.3,.3);q=s.r.uniform(.3,1)*l
            s.line(x,y,x+math.cos(a)*q,y+math.sin(a)*q,w,c)
    def dots(s,n,r=4,c=INK):
        for _ in range(n): s.blob(s.r.random()*N,s.r.random()*N,s.r.uniform(.4,1)*r,s.r.uniform(.4,1)*r,c,n=7)
    def wash(s,seed,c,t,beta=1.6,ax=1,ay=1):
        m=Image.fromarray(((fbm(N,beta,seed,ax,ay)>t)*255).astype('uint8'));s.i.paste(Image.new('RGB',(N,N),c),(0,0),m);s.d=ImageDraw.Draw(s.i)
    def rust(s,n,big=26):
        for _ in range(n):
            x,y=s.r.random()*N,s.r.random()*N;q=s.r.uniform(.3,1)*big
            s.blob(x,y,q*1.1,q,(196,150,112),.5);s.blob(x,y,q*.6,q*.6,(150,98,68),.5)
            if s.r.random()<.6: s.line(x,y,x+s.r.uniform(-4,4),y+q*s.r.uniform(2,5),6,(186,140,104))
            s.ticks(1,8)
def paint():
    t=T(1);t.wash(11,(226,224,216),.72);t.ticks(30,28,4);t.dots(44);t.rust(5,14);return t.i
def siding():
    t=T(2);t.wash(12,(222,220,210),.7,1.6,.5,2);B=9;h=N/B
    for i in range(B):
        y=i*h;t.d.rectangle([0,y,N,y+15],fill=(188,190,178));t.line(0,y,N,y,7,gap=.035,wob=2)
        for _ in range(i%2): x=t.r.random()*N;t.line(x,y,x+t.r.uniform(-3,3),y+h,5,gap=.05)
        for _ in range(3): x=t.r.random()*N;t.line(x,y,x+t.r.uniform(-5,5),y+t.r.uniform(14,40),4)
    t.rust(6,18);t.ticks(44,34,4);t.dots(40);return t.i
def metal():
    t=T(3);t.wash(13,(224,220,208),.66);t.wash(23,(190,150,118),.93,1.5);t.rust(16,40);t.dots(70,5);t.ticks(30,30,4);return t.i
def wood():
    t=T(4,(238,232,222));t.wash(14,(206,192,172),.6,1.5,.35,4);t.wash(24,(250,248,238),.9,1.5,.4,4)
    for _ in range(17): x,y=t.r.random()*N,t.r.random()*N;t.line(x,y,x+t.r.uniform(-14,14),y+t.r.uniform(140,620),6,gap=.05,wob=3)
    t.ticks(26,40,6,slope=math.pi/2);return t.i
def brick():
    t=T(5);h=N/12
    for i in range(12):
        for k in range(4):
            x=(k+.5*(i%2))*N/4;v=t.r.choice([238,238,220,200]);y=i*h
            t.w(lambda ox,oy:t.d.rectangle([x+ox,y+oy,x+N/4+ox,y+h+oy],fill=(v,v-t.r.choice([0,6]),v-10)));t.line(x,y,x,y+h,5,(70,58,50))
        t.line(0,i*h,N,i*h,5,(70,58,50),gap=.02)
    t.dots(40,5);t.ticks(16,20,4);return t.i
def roof():
    t=T(6,(120,152,140));t.wash(16,(100,130,120),.6,1.7,2,.6)
    for i in range(10):
        y=i*N/10;t.line(0,y,N,y,4,(52,66,60),gap=.16)
        for _ in range(4): x=t.r.random()*N;t.line(x,y,x+t.r.uniform(-6,6),y+N/10,4,(52,66,60),gap=.1)
    t.wash(26,(236,228,200),.66,1.8,2,.45);t.blob(300,700,60,18,(120,92,70));t.ticks(20,24,4);return t.i
def planks():
    t=T(7);t.wash(17,(208,204,188),.6,1.6,3,.4)
    for i in range(8):
        y=i*N/8;t.line(0,y,N,y,7,gap=.03);x=t.r.random()*N;t.line(x,y,x,y+N/8,5)
        for _ in range(2): x=t.r.random()*N;t.line(x,y+N/16,x+t.r.uniform(60,240),y+N/16+t.r.uniform(-10,10),4)
    t.ticks(20,30,4,slope=0);t.dots(12);return t.i
def cloth():
    t=T(8);t.wash(18,(226,216,196),.9,1.7)
    for _ in range(4): t.blob(t.r.random()*N,t.r.random()*N,50,36,(196,168,130),.5)
    t.ticks(26,46,4,(74,58,44),slope=1.9);t.ticks(10,60,4);t.dots(24,5);return t.i
def car():
    t=T(9);t.wash(19,(232,228,220),.8,1.5)
    for _ in range(8):
        x,y=t.r.random()*N,t.r.random()*N
        for k in range(5): t.blob(x+k*16,y-k*9+t.r.uniform(-14,14),26,8,(190,196,184),.6)
    t.ticks(12,22,4);t.dots(16,4);return t.i
S=Image.new('RGB',(512,512*9))
for i,f in enumerate((paint,siding,metal,wood,brick,roof,planks,cloth,car)): S.paste(f().resize((512,512),Image.LANCZOS),(0,512*i))
S.save(HERE+'tiles.webp',quality=86,method=6)
g=np.random.default_rng(5).standard_normal((512,512));g=(g+np.roll(g,1,0)+np.roll(g,1,1))/1.73
# three grey pictures one under the other, look.js puts them back into red, green and blue
Image.fromarray((np.concatenate([fbm(512,1.9,31),fbm(512,1.25,32),np.clip(g*.17+.5,0,1)],0)*255).astype('uint8')).convert('RGB').save(HERE+'noise.webp',quality=95,method=6)
# plates: name -> x,y,w,h in 2048
A=dict(sky=(0,0,1024,684),door=(1024,0,340,512),vending=(1364,0,340,512),meter=(1704,0,170,256),win=(1704,256,256,256),garage=(1024,512,768,512),tv=(1792,512,256,256),fan=(1792,768,256,256),
 room=(0,684,512,340),factory=(0,1024,1024,684),wheel=(1024,1024,256,256),plant=(1280,1024,256,256),wreath=(1536,1024,384,384),grille=(1024,1408,768,192),tail=(1024,1600,768,192))
if len(sys.argv)>1:
    O=Image.new('RGBA',(2048,2048),(128,128,128,255))
    for k,(x,y,w,h) in A.items():
        f=f'{sys.argv[1]}/{k}.png'
        if not os.path.exists(f): print('missing',k);continue
        p=Image.open(f);al=p.getchannel('A').resize((w,h),Image.LANCZOS) if p.mode=='RGBA' and p.getextrema()[3][0]<200 else None;p=p.convert('RGB').resize((w,h),Image.LANCZOS)
        if k in('factory','plant','wreath'):
            a=np.array(p).astype(float);m=np.clip((244-a.min(-1))/40,0,1) if al is None else np.clip(np.array(al)/255.*1.6-.5,0,1)
            if k=='wreath': m=np.array(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MinFilter(5)))/255.
            # colour bleeds into the cut-away part so no white seam shows
            q=p.copy();mm=Image.fromarray((m*255).astype('uint8'));s=Image.fromarray((np.where(m[...,None]>.97,a,0)).astype('uint8')).filter(ImageFilter.GaussianBlur(4));c=Image.fromarray(((m>.97)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(4))
            bl=np.array(s).astype(float)/np.maximum(np.array(c)[...,None]/255.,.02);b=np.where(m[...,None]>.97,a,np.clip(bl,0,255));p=Image.fromarray(np.dstack([b,m*255]).astype('uint8'),'RGBA')
        O.paste(p,(x,y))
    O.save(HERE+'plates.webp',quality=86,method=6,exact=True)
