from PIL import Image,ImageDraw,ImageFont
import math,os
F=lambda n,b=1: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),n)
INK=(22,38,40);BG=(228,219,196)
def mix(a,b,t): return tuple(int(x+(y-x)*max(0,min(1,t))) for x,y in zip(a,b))
def tone(h,top): t=h/max(1,top); return mix((38,72,78),(92,132,122),t*2) if t<.5 else mix((92,132,122),(236,178,72),t*2-1)
def sheet(D):
    W,H=1240,1330;K=2.95;A=2;S=Image.new('RGB',(W*3,H),BG)
    for n,(name,(p,R,bad,cross,g)) in enumerate(D.items()):
        im=Image.new('RGB',(W*A,H*A),BG);d=ImageDraw.Draw(im);ox,oy=600,640;X=lambda x,y:((ox+x*K)*A,(oy-y*K)*A);top=max(q[2] for _,L,_ in R for q in L)
        seg=[]
        for r,L,_ in R:
            w=r.get('w',7)
            for a,b in zip(L,L[1:]): seg.append(((a[2]+b[2])/2,a,b,w,r))
        seg.sort(key=lambda q:q[0])
        def bar(a,b,w,c,o=0):
            (x0,y0),(x1,y1)=X(a[0],a[1]),X(b[0],b[1]);x0+=o;x1+=o;y0+=o*1.4;y1+=o*1.4;q=w*K*A/2;d.line([(x0,y0),(x1,y1)],fill=c,width=int(q*2));d.ellipse([x0-q,y0-q,x0+q,y0+q],fill=c);d.ellipse([x1-q,y1-q,x1+q,y1+q],fill=c)
        for h,a,b,w,r in seg: h>1.5 and bar(a,b,w+2,(196,186,164),h*.95*A)
        B=6;lo=0
        while lo<len(seg):
            hi=lo
            while hi<len(seg) and seg[hi][0]<seg[lo][0]+1.2: hi+=1
            for h,a,b,w,r in seg[lo:hi]: bar(a,b,w+2.4,INK)
            z=lo
            while z and seg[z-1][0]>seg[lo][0]-1.3: z-=1
            for h,a,b,w,r in seg[z:hi]: bar(a,b,w,(176,214,216) if r.get('ice') else tone(h,top))
            lo=hi
        for q,z in cross:
            x,y=X(q[0],q[1]);
        for x,y in p['jumps']:
            x,y=X(x,y);d.polygon([(x-26,y+16),(x+26,y+16),(x,y-28)],fill=(206,64,40),outline=INK)
        for t,x,y in p['at']:
            x,y=X(x,y);f=F(20*A);tw=d.textlength(t,font=f);big=t in('GARAGE','THE WORKS');d.rounded_rectangle([x-tw/2-16,y-28,x+tw/2+16,y+28],14,fill=(196,60,40) if big else (250,245,230),outline=INK,width=4);d.text((x-tw/2,y-24),t,font=f,fill=(255,250,235) if big else INK)
        d.text((40*A,26*A),'%d  %s'%(n+1,name),font=F(44*A),fill=INK)
        words=p['say'].split();l=[''];
        for w in words:
            if d.textlength(l[-1]+w,font=F(21*A,0))>1120*A: l.append('')
            l[-1]+=w+' '
        for i,t in enumerate(l): d.text((42*A,(84+i*28)*A),t,font=F(21*A,0),fill=INK)
        r,L,_=R[0];T=L[-1][3];x0,x1,y0=60,1180,1235
        q=[((x0+(x1-x0)*a[3]/T)*A,(y0-a[2]*2.4)*A) for a in L];d.polygon([(x0*A,y0*A)]+q+[(x1*A,y0*A)],fill=(150,172,164));d.line(q,fill=INK,width=6)
        d.text((60*A,1250*A),'the ride from the side:  %d feet long, %d feet up, passes over another road %s'%(T*3.28,top*3.28,{1:'once'}.get(len(cross),'%d times'%len(cross))),font=F(19*A,0),fill=INK)
        S.paste(im.resize((W,H),Image.LANCZOS),(n*W,0));print(name,'%.0f m'%T,'steepest %d %%'%(g*100),'crossings',[(round(q[0]),round(q[1]),round(z,1)) for q,z in cross]);[print('   BAD',b) for b in bad]
    o=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../images/feedback/push/map/roads.jpg');S.save(o,quality=90)
