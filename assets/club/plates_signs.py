"""The signs of the dive go into plates.webp, where the round stage and the dead television were.  python3 assets/club/plates_signs.py RAWDIR   (the pictures: plates_ask.py)"""
import sys,os
from PIL import Image
RAW=sys.argv[1];F=os.path.dirname(os.path.abspath(__file__))+'/plates.webp'
# name: place in the sheet, and which piece of the picture (parts of its width and height)
S=dict(night=((1536,384,384,256),(0,0,1,1)),clock=((1920,384,128,128),(0,0,1,1)),list=((1920,512,84,128),(0,0,1,1)),two=((1536,640,256,170),(0,0,1,1)),touch=((1792,640,256,170),(0,0,1,1)),
 tap=((384,1408,192,128),(0,0,1,1)),naughty=((576,1408,192,96),(.01,.17,.99,.86)),nice=((576,1504,144,96),(0,0,1,1)),mittens=((384,1536,192,64),(0,.22,1,.78)))
O=Image.open(F).convert('RGB')
for k,((x,y,w,h),(a,b,c,d)) in S.items():
    i=Image.open(f'{RAW}/{k}.png').convert('RGB');W,H=i.size;O.paste(i.crop((int(a*W),int(b*H),int(c*W),int(d*H))).resize((w,h),Image.LANCZOS),(x,y))
O.save(F,quality=88,method=6)
