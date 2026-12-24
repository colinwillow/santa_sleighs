# python3 assets/monsters/sheet.py out.jpg width ref.jpg[:x0,y0,x1,y1] row1.jpg row2.jpg ...   the reference on top, the movement rows under it
import sys
from PIL import Image
W=int(sys.argv[2]);rows=[]
def fit(i): return i.resize((W,round(i.height*W/i.width)),Image.LANCZOS)
refs=[]
for a in sys.argv[3].split('+'):
    f,_,c=a.partition(':');i=Image.open(f).convert('RGB');refs.append(i.crop(tuple(map(int,c.split(',')))) if c else i)
h=min(560,max(r.height for r in refs));refs=[r.resize((round(r.width*h/r.height),h),Image.LANCZOS) for r in refs];top=Image.new('RGB',(max(W,sum(r.width for r in refs)),h),(45,78,68));x=(top.width-sum(r.width for r in refs))//2
for r in refs: top.paste(r,(x,0));x+=r.width
rows=[fit(top)]+[fit(Image.open(f).convert('RGB')) for f in sys.argv[4:]]
o=Image.new('RGB',(W,sum(r.height for r in rows)+6*len(rows)),(21,24,15));y=0
for r in rows: o.paste(r,(0,y));y+=r.height+6
o.save(sys.argv[1],quality=86)
