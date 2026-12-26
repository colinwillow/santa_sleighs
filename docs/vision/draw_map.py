# Draws the town plan (docs/MAP.md) to scale: python3 docs/vision/draw_map.py -> images/feedback/push/map/plan.jpg. One square = 26 m, the same squares as layouts/ring.json.
from PIL import Image, ImageDraw, ImageFont
S=120; W,H=1560,1500; ox,oy=470,960
im=Image.new('RGB',(W,H),(226,217,192)); d=ImageDraw.Draw(im)
def F(n,b=True):
    return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),n)
INK=(24,40,40); ROAD=(52,84,82); DONE=(196,60,40); PART=(222,160,50); NEW=(120,140,140)
def P(c,r): return ox+c*S, oy+r*S
def road(a,b,w=30,col=ROAD): d.line([P(*a),P(*b)],fill=col,width=w,joint='curve'); [d.ellipse([P(*q)[0]-w/2,P(*q)[1]-w/2,P(*q)[0]+w/2,P(*q)[1]+w/2],fill=col) for q in(a,b)]
def dash(pts,col=INK,w=5):
    for (a,b),(c,e) in zip(pts,pts[1:]):
        (x0,y0),(x1,y1)=P(a,b),P(c,e); n=max(1,int(((x1-x0)**2+(y1-y0)**2)**.5//22))
        for i in range(0,n): 
            if i%2==0: d.line([(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n),(x0+(x1-x0)*(i+1)/n,y0+(y1-y0)*(i+1)/n)],fill=col,width=w)
# streets
for a,b in [((-2,0),(2,0)),((-2,-2),(3,-2)),((-2,0),(-2,-2)),((2,0),(2,-3.6)),((0,1),(0,-3)),]: road(a,b)
x,y=P(4,-2); d.rectangle([x-1.5*S,y-1.5*S,x+1.5*S,y+1.5*S],fill=(88,116,112),outline=INK,width=4)
def tag(c,r,n,t,col,w=.8,h=.42):
    x,y=P(c,r); d.rounded_rectangle([x-w*S/2,y-h*S/2,x+w*S/2,y+h*S/2],10,fill=col,outline=INK,width=3)
    f=F(18); L=t.split('\n'); 
    d.text((x-w*S/2+7,y-11),str(n),font=F(19),fill=(255,250,235)); 
    for i,l in enumerate(L): 
        tw=d.textlength(l,font=F(15)); d.text((x-tw/2+11,y-9*len(L)+i*18),l,font=F(15),fill=(255,250,235))
B=[(1,.42,1,"Garage +\nWORKSHOP",PART),(1.95,.5,2,"Walter",DONE),(1,-.42,3,"Karen\n& Pat",PART),(2.62,-1,4,"Mabel's\ndiner",DONE),(4,-2,5,"Parking lot",DONE),(-1,.45,6,"Rosie's\nhouse",PART),(-2.6,-1,7,"The feud",DONE),(-1,-2.42,8,"Park &\npond",DONE),(1,-2.42,9,"Tree lot",DONE),(-.02,-3.45,10,"Toy shop",DONE),(.62,-1,11,"Scrapyard",PART),(-1.05,-1.05,12,"The North\nPole (club)",DONE),(.0,1.3,13,"Play street",DONE)]
for c,r,n,t,col in B: tag(c,r,n,t,col,1.16 if len(max(t.split('\n'),key=len))>7 else .92)
dash([(-1.05,-1.28),(-1.05,-1.6),(-.9,-1.86)]); 
# beyond the first ring
road((2,-3.6),(2,-5.2),22); x,y=P(2.2,-6.1)
d.polygon([(x-250,y+95),(x-250,y-10),(x-190,y-60),(x-190,y-10),(x-130,y-60),(x-130,y-10),(x+110,y-10),(x+110,y-110),(x+140,y-110),(x+140,y-10),(x+180,y-10),(x+180,y-140),(x+210,y-140),(x+210,y-10),(x+260,y-10),(x+260,y+95)],fill=(44,60,64),outline=INK)
d.text((x-150,y+14),"14  THE WORKS",font=F(28),fill=(240,200,110)); d.text((x-150,y+50),"the big factory, chapter 4",font=F(17,False),fill=(230,225,205))
x,y=P(-2.6,-5.6); d.polygon([(x-150,y+170),(x-10,y-130),(x+50,y-60),(x+170,y+170)],fill=(168,190,186),outline=INK); d.polygon([(x-10,y-130),(x+50,y-60),(x+16,y-50),(x-10,y-74),(x-40,y-64)],fill=(250,246,232),outline=INK)
d.text((x-88,y+62),"15  MOUNTAIN",font=F(22),fill=INK); d.text((x-100,y+92),"slope built, gondola\nand yeti later",font=F(16,False),fill=INK)
dash([(-1.95,-2.2),(-2.4,-3.4),(-2.5,-4.6)],(150,40,40),5); d.text((P(-1.95,-3.2)[0]+4,P(0,-3.2)[1]),"gondola",font=F(17,False),fill=(150,40,40))
d.text((36,26),"LOWER HOLLY",font=F(46),fill=INK); d.text((38,82),"plan of the first ring, to scale",font=F(21,False),fill=INK)
x0,y0=40,1330
for i,(col,t) in enumerate([(DONE,"built, playable by itself"),(PART,"half built"),(NEW,"does not exist yet")]): d.rectangle([x0,y0+i*36,x0+28,y0+24+i*36],fill=col,outline=INK,width=2); d.text((x0+40,y0+i*36),t,font=F(18,False),fill=INK)
d.line([(1180,1400),(1180+S*4,1400)],fill=INK,width=5) if 1180+S*4<W else d.line([(1000,1400),(1000+S*4,1400)],fill=INK,width=5)
d.text((1000,1412),"340 feet, about a football field",font=F(18,False),fill=INK)
dash([(-2,-.0),(2,0),(2,-2),(-2,-2),(-2,0)],(240,200,110),4)
im.save('images/feedback/push/map/plan.jpg',quality=92)
