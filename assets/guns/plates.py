"""Puts the painted surfaces of the gun shop into one sheet.  python3 assets/guns/plates.py RAWDIR   (the pictures: plates_ask.py). The same places stand in plan.js, PL"""
import sys,os
import numpy as np
from PIL import Image
RAW=sys.argv[1];HERE=os.path.dirname(os.path.abspath(__file__))
PL=dict(wall=(0,0,768,512),siding=(768,0,768,512),fence=(1536,0,512,512),floor=(0,512,512,512),ceiling=(512,512,512,512),jars=(1024,512,768,512),calendar=(1792,512,256,384),
 sign=(0,1024,640,384),gnomes=(640,1024,576,384),boxes=(1216,1024,512,384),rules=(1728,1024,256,384),front=(0,1408,512,320),trout=(512,1408,640,192),lures=(1152,1408,448,256),night=(1600,1408,448,256),
 target=(0,1728,320,320),slate=(320,1728,448,320),card=(768,1728,288,192),permit=(1056,1728,256,192),record=(1312,1728,320,214))
# what is cut out of the picture, in parts of it
CUT=dict(trout=(0,.20,1,.71),lures=(0,.08,1,.96),fence=(0,.05,1,1),sign=(.01,.01,.99,.99),siding=(0,.0,1,1))
O=Image.new('RGB',(2048,2048),(60,56,46))
def mix(i,mul,sat=1):
    a=np.asarray(i).astype(float);g=a.mean(2,keepdims=True);return Image.fromarray(np.clip((g+(a-g)*sat)*np.array(mul),0,255).astype('uint8'))
for k,(x,y,w,h) in PL.items():
    i=Image.open(f'{RAW}/{k}.png').convert('RGB')
    if k in CUT: a,b,c,d=CUT[k];W,H=i.size;i=i.crop((int(a*W),int(b*H),int(c*W),int(d*H)))
    i=i.resize((w,h),Image.LANCZOS)
    if k=='wall': i=mix(i,(1.05,1.0,1.02),.62)
    if k=='siding': i=mix(i,(.80,.78,.70),.8)
    if k=='floor': i=mix(i,(1.12,1.14,1.04),.5)
    if k=='ceiling': i=mix(i,(.92,.95,.86),.38)
    if k=='front': i=mix(i,(.95,.95,.95),.8)
    if k=='fence': i=mix(i,(.86,.86,.86),.8)
    if k=='boxes': i=mix(i,(.88,.86,.82),.78)
    if k=='gnomes': i=mix(i,(.92,.88,.80),.85)
    O.paste(i,(x,y))
# the pegboard: drawn here, because its holes must stand in line. 24 x 16 of them, five centimetres apart
def peg(w,h,S=3):
    from PIL import ImageDraw
    r=np.random.default_rng(5);n=np.asarray(Image.fromarray(r.integers(0,255,(h//16,w//16),'uint8')).resize((w*S,h*S),Image.BICUBIC)).astype(float)/255;b=np.array([168,146,108])*(.90+.16*n[...,None]);b[n>.80]*=.90
    i=Image.fromarray(np.clip(b,0,255).astype('uint8'));d=ImageDraw.Draw(i);q=16*S
    for a in range(24):
        for c in range(16): x,y=(a+.5)*q,(c+.5)*q;R=2.5*S*(.9+.2*r.random());d.ellipse((x-R,y-R,x+R,y+R),fill=(52,42,30));d.arc((x-R-S,y-R-S,x+R+S,y+R+S),20,150,fill=(196,174,132),width=S)
    for _ in range(26): x,y,l=r.random()*w*S,r.random()*h*S,20+r.random()*90;d.line((x,y,x+l,y+l*(r.random()-.5)),fill=(120,98,66),width=2)
    return i.resize((w,h),Image.LANCZOS)
O.paste(peg(384,256),(1632,1728))
# three pale puddles in the painted floor read as spilt paint (Dec 26): those tiles are copies of the same one two further on
def dry(O):
    for c,r,d in ((6,2,-2),(7,2,-2),(3,4,2),(4,4,2),(0,6,2)): O.paste(O.crop(((c+d)*64,512+r*64,(c+d+1)*64,576+r*64)),(c*64,512+r*64))
dry(O)
O.save(HERE+'/plates.webp',quality=84,method=6)
