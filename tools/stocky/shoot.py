# python3 shoot.py out.jpg spec.json [port]: rows = [label, js, [views], stepsAfter]; one picture per view
import sys,json,urllib.request,urllib.parse
from PIL import Image,ImageDraw,ImageFont
out,spec=sys.argv[1],json.load(open(sys.argv[2])); P=sys.argv[3] if len(sys.argv)>3 else '7911'
def ev(s):
    r=urllib.request.urlopen(urllib.request.Request(f'http://localhost:{P}/eval',data=s.encode()),timeout=580).read().decode()
    if r.startswith('ERR'): print(s[:80],r[:300])
    return r
W,H=spec.get('cell',[300,340]); cols=max(len(r[2]) for r in spec['rows']); F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14)
per=spec.get('per',1); n=len(spec['rows']); R=(n+per-1)//per
im=Image.new('RGB',(W*cols*per,H*R)); d=ImageDraw.Draw(im); prev=None
for i,(lab,js,views,*k) in enumerate(spec['rows']):
    if js: ev('(async()=>{'+js+'})()')
    for j,v in enumerate(views):
        ev(f"(async()=>{{A.view('{v}');await __T.step({k[0] if k and j==0 else 2})}})()"); f=f'/tmp/_s{P}.png'
        urllib.request.urlopen(f'http://localhost:{P}/shot?f='+f,timeout=120).read(); s=Image.open(f).convert('RGB'); w=int(s.height*W/H); w=min(w,s.width); x=(s.width-w)//2
        x0=((i%per)*cols+j)*W; y0=i//per*H; im.paste(s.crop((x,0,x+w,s.height)).resize((W,H)),(x0,y0))
        if j==0: d.text((x0+5,y0+3),lab,fill=(255,240,120),font=F,stroke_width=2,stroke_fill=(0,0,0))
im.save(out,quality=85); print(out,im.size)
