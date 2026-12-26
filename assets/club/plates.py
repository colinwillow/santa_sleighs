"""Puts the painted surfaces of the club into one sheet.  python3 assets/club/plates.py RAWDIR   (the pictures: plates_ask.py)"""
import sys,os
import numpy as np
from PIL import Image
RAW=sys.argv[1];HERE=os.path.dirname(os.path.abspath(__file__))
PL=dict(wall=(0,0,1024,512),front=(1024,0,1024,384),floor=(1024,384,512,512),stage=(1536,384,512,512),bartop=(0,512,512,512),ceiling=(512,512,512,512),velvet=(0,1024,1024,384),
 poster_glo=(1024,1024,256,384),poster_snow=(1280,1024,256,384),poster_milk=(1536,1024,256,384),poster_hat=(1792,1024,256,384),window=(0,1408,384,576),tv=(384,1408,384,256),slips=(768,1408,384,256),cow=(1152,1408,256,256),keys=(384,1664,576,384),sweaters=(1024,1664,384,384),photos=(1408,1408,640,384),pad=(1408,1792,256,256),pinball=(1664,1792,256,256))
O=Image.new('RGB',(2048,2048),(60,56,46))
def mix(i,mul,sat=1):
    a=np.asarray(i).astype(float);g=a.mean(2,keepdims=True);return Image.fromarray(np.clip((g+(a-g)*sat)*np.array(mul),0,255).astype('uint8'))
for k,(x,y,w,h) in PL.items():
    i=Image.open(f'{RAW}/{k}.png').convert('RGB').resize((w,h),Image.LANCZOS)
    # the floor lighter than it was painted; the ceiling teal, and its broken panel whole again (mirrored it made a diamond in every corner)
    if k=='floor': i=mix(i,(1.9,1.75,1.6),.8)
    if k=='ceiling': q=w//4; i.paste(i.crop((q,q,2*q,2*q)).transpose(Image.FLIP_LEFT_RIGHT),(3*q,0)); i=mix(i,(.60,.84,.86),.75)
    if k=='wall': i=mix(i,(.88,.88,.92),.62)
    # nicotine: walls and ceiling yellow-brown (Dec 26)
    if k=='wall': i=mix(i,(1.85,1.40,.86),.15)
    if k=='ceiling': i=mix(i,(1.50,1.20,.78),.15)
    O.paste(i,(x,y))
O.save(HERE+'/plates.webp',quality=84,method=6)
