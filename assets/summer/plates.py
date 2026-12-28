"""Packs the painted plates of the summer things: python3 assets/summer/plates.py RAWDIR (from plates_ask.py) -> plates.webp. The table is PL in util.js, in points of 2048."""
import sys,os
from PIL import Image,ImageEnhance
A=dict(yellow=(0,0,512,512),pink=(512,0,512,512),feathers=(1024,0,768,512),vinyl=(0,512,1024,512),ice=(1024,512,1024,1024),leaf=(0,1024,512,341),trunk=(512,1024,512,341),ring=(0,1365,768,341),rust=(0,1706,512,341),alu=(512,1706,512,341),web_red=(1024,1536,512,256),web_cream=(1536,1536,512,256))
O=Image.new('RGB',(2048,2048),(128,128,128))
# more difference between the tones where the thing is small on the screen
MORE=dict(yellow=1.45,pink=1.2,vinyl=1.25,feathers=1.15,ice=1.25)
for k,(x,y,w,h) in A.items(): O.paste(ImageEnhance.Contrast(Image.open(f'{sys.argv[1]}/{k}.png').convert('RGB').resize((w,h),Image.LANCZOS)).enhance(MORE.get(k,1)),(x,y))
# the pale ice of the sawn edge and the blocks: the same painting in light tones, with strokes of the saw
from PIL import ImageOps,ImageDraw
import random;R=random.Random(4);q=ImageOps.autocontrast(Image.open(f'{sys.argv[1]}/ice.png').convert('L').crop((200,300,712,982)).resize((256,341),Image.LANCZOS),cutoff=2);q=ImageOps.colorize(q,(126,180,172),(240,244,228),mid=(168,210,199),midpoint=100);d=ImageDraw.Draw(q)
for i in range(46): x=R.uniform(0,256);y=R.choice((40,190,280))+R.uniform(-34,34);l=R.uniform(14,44);d.line((x,y,x+l*.45,y+l),fill=R.choice(((72,120,116),(72,120,116),(246,248,236))),width=R.choice((1,1,2)))
O.paste(q,(768,1365))
# the yellow is seen small: scuffs and groups of scratches big enough for it
d=ImageDraw.Draw(O)
for x,y in ((90,120),(250,60),(410,150),(150,300),(330,250),(450,350),(70,430),(280,430)):
    for i in range(3): a=x+R.uniform(-30,30);b=y+R.uniform(-14,14);w=R.uniform(16,44);d.polygon([(a-w,b+7),(a-w*.3,b-R.uniform(1,4)),(a+w,b-9),(a+w*.4,b+R.uniform(1,4))],fill=((255,226,130),(222,150,24))[(x+y)//10%2])
    for i in range(R.choice((3,4))): a=x+i*9+R.uniform(-4,4);b=y+18+R.uniform(-6,6);l=R.uniform(12,30);d.line((a,b,a+l,b-l*.55),fill=(120,78,14),width=2)
O.save(os.path.dirname(os.path.abspath(__file__))+'/plates.webp',quality=84,method=6)
