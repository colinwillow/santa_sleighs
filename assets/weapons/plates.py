"""Painted surfaces of the weapons (flat, no light baked in).
python3 assets/weapons/plates.py paint DIR [name ...]   asks for the pictures (existing ones are kept)
python3 assets/weapons/plates.py pack DIR               draws the stripes and packs everything into plates.webp"""
import sys,os,json,subprocess,base64,time,random,math,concurrent.futures as cf
HERE=os.path.dirname(os.path.abspath(__file__));MODE,DIR=sys.argv[1:3]
S=" STYLE: modern hand-drawn adult anime film background art, flat cel colours with only two or three tones, confident black ink lines, slight paper grain, muted worn 1970s look, chipped paint, small stains and scratches drawn in ink. No readable text, no logos, no people."
F=" Perfectly flat straight-on front view like a scan, no perspective, evenly lit, no shadows, no light and dark side, the surface fills the whole picture to all four edges."
D=" Perfectly flat straight-on front view, exactly round, touching all four edges of the picture, plain white outside the circle, evenly lit, no shadows."
G={
'cow':("1024x1024","A simple printed emblem on dirty cream-white painted glass: the head of a tired cow with short horns and half closed eyes, dark brown, one flat colour like a rubber stamp, in the middle with a lot of empty cream space around it. A few chips and milk stains."+F),
'clock':("1024x1024","The face of an old alarm clock: dirty cream dial, twelve bold black strokes for the hours and small minute ticks, a thick worn brass rim. No hands, no numbers."+D),
'wrap':("1024x1024","Old dirty cream wrapping paper with large hand-printed faded teal-green snowflakes in loose rows, creases, one torn corner, worn printing."+F),
'tin':("1024x1024","The lid of an old cookie tin: dirty cream enamel, in the middle two printed gingerbread men side by side holding hands, one smiling and the other one worried with a bite missing from its head, around them a thin green garland ring with holly and red berries at top and bottom, a wide worn red rim. Scratches and small dents."+D),
'scroll':("1536x1024","Old black-gold ornament of a sewing machine: worn golden swirls and leaves in one long symmetric band on dirty cream enamel, chipped edges."+F),
'flake':("1024x1024","One big cream-white stencilled snowflake with six arms, centred on a worn dark red painted metal plate, with scratches and small chips."+F),
'star':("1024x1024","One big mustard yellow five-pointed star, centred on a worn dark red painted wooden plate, with a thin mustard frame line near the edge, scratches and chips."+F),
'band':("1536x1024","Old dull golden brass surface with one wide band of engraved snowflakes running from the left to the right edge between two engraved lines, scratches, dark dents."+F),
'motor':("1024x1024","The front of an old small grey-beige electric motor: rounded steel cover with one row of thin vent slits on top, a riveted blank brass plate in the middle, four screws, small rust stains."+F),
'fir':("1024x1024","Dense dark green fir needles, short thick ink strokes in every direction in three greens, a few small red berries and brown cones, no gaps."+F),
'bauble':("1024x1024","Dark red glass skin with a broad band of thin mustard zigzag lines and dots across the middle from the left to the right edge, scratches, worn silver showing through in some spots."+F),
}
def go(k):
    p=f'{DIR}/{k}.png';size,t=G[k];e=''
    if os.path.exists(p): return k,'there'
    for m in ('gpt-image-2.6-sunburst','gpt-image-2.6-sunburst','gpt-image-2'):
        r=subprocess.run(['curl','-sS','--max-time','300','-H','Authorization: Bearer x','https://api.openai.com/v1/images/generations','-H','Content-Type: application/json','-d',json.dumps(dict(model=m,prompt=t+S,size=size,quality='medium',n=1))],capture_output=True,text=True)
        try: d=base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json'])
        except Exception:
            e=(r.stdout+r.stderr)[:300]
            if 'safety' in e: return k,'REJECTED by the safety filter, left out'
            time.sleep(8);continue
        open(p,'wb').write(d);return k,'ok'
    return k,'FAIL',e
if MODE=='paint':
    os.makedirs(DIR,exist_ok=True)
    with cf.ThreadPoolExecutor(8) as x:
        for r in x.map(go,sys.argv[3:] or G): print(r,flush=True)
from PIL import Image,ImageDraw
AT={'cow':(0,0,512,512),'clock':(512,0,512,512),'wrap':(1024,0,512,512),'tin':(1536,0,512,512),'flake':(0,512,384,384),'star':(384,512,384,384),'motor':(768,512,384,384),'fir':(1152,512,512,512),'bauble':(1664,512,384,384),
 'scroll':(0,1024,768,256),'band':(768,1024,768,256),'candy':(1536,1024,256,512),'green':(1792,1024,256,512)}
CROP={'scroll':(.0,.29,1,.71),'band':(.0,.25,1,.75),'wrap':(.0,.0,.93,.93),'fir':(.03,.03,.97,.97),'flake':(.02,.0,.98,1),'motor':(.03,.03,.97,.97)}
def candy(seed,c1,c2,n=4):
    """stripes that run round a bar: left edge meets right edge, n turns over the height"""
    W,H=512,1024;r=random.Random(seed);i=Image.new('RGB',(W,H),c1);d=ImageDraw.Draw(i);p=[(r.uniform(-1,1),r.randint(1,3),r.uniform(0,6.28)) for _ in range(5)]
    def edge(x,k): u=x/W;return H/n*(k+u)+sum(a*3.2*math.sin(6.2832*f*u+q+k*1.7*(j==0)*0) for j,(a,f,q) in enumerate(p))
    for k in range(-2,n+2):
        a=[(x,edge(x,k)) for x in range(-8,W+9,8)];b=[(x,edge(x,k+.5)) for x in range(-8,W+9,8)]
        d.polygon(a+b[::-1],fill=c2)
        t=[(x,edge(x,k+.21)) for x in range(-8,W+9,8)];d.line(t,fill=tuple(int(v*.82) for v in c1),width=7)
        d.line(a,fill=(38,30,24),width=6);d.line(b,fill=(38,30,24),width=6)
    for _ in range(60):
        x,y,q=r.uniform(20,W-20),r.uniform(20,H-20),r.uniform(3,15)
        d.polygon([(x+math.cos(a*.785)*q*r.uniform(.4,1.2),y+math.sin(a*.785)*q*r.uniform(.4,1.2)) for a in range(8)],fill=r.choice([(120,112,92),(196,178,140),(96,60,44)]))
    for _ in range(70):
        x,y=r.uniform(20,W-20),r.uniform(20,H-60);q=r.uniform(8,40);d.line([x,y,x+q*.3,y+q],fill=(60,44,34),width=2)
    return i
if MODE=='pack':
    o=Image.new('RGB',(2048,2048),(150,140,120))
    for k,(x,y,w,h) in AT.items():
        if k in('candy','green'): i=candy(3,(226,210,176),(172,52,40)) if k=='candy' else candy(8,(226,210,176),(66,104,62))
        else:
            if not os.path.exists(f'{DIR}/{k}.png'): print('missing',k);continue
            i=Image.open(f'{DIR}/{k}.png').convert('RGB');c=CROP.get(k)
            if c: i=i.crop((int(c[0]*i.width),int(c[1]*i.height),int(c[2]*i.width),int(c[3]*i.height)))
        o.paste(i.resize((w,h),Image.LANCZOS),(x,y))
    o.save(HERE+'/plates.webp',quality=84,method=6);print(os.path.getsize(HERE+'/plates.webp')//1024,'KB')
