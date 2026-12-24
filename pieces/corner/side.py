"""Side by side: the picture left, ours right.  python3 pieces/corner/side.py SHOT OUT [x0 y0 x1 y1] [--stack]"""
import sys,os
from PIL import Image
a=[x for x in sys.argv[1:] if x[0]!='-'];R=os.path.dirname(os.path.abspath(__file__))+'/../../images/feedback/push/vision2/5_street.jpg'
p=Image.open(R).convert('RGB');q=Image.open(a[0]).convert('RGB').resize(p.size,Image.LANCZOS);b=tuple(map(int,a[2:6])) if len(a)>5 else (0,0,1536,1024);p=p.crop(b);q=q.crop(b);w,h=p.size;st='--stack' in sys.argv
s=max(1,min(3,1000/w));p,q=[i.resize((int(w*s),int(h*s)),Image.LANCZOS) for i in(p,q)];w,h=p.size;o=Image.new('RGB',(w,h*2+10) if st else (w*2+10,h),(255,255,255));o.paste(p,(0,0));o.paste(q,(0,h+10) if st else (w+10,0));o.save(a[1],quality=88)
