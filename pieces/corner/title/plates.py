"""Painted plates for the sign.  python3 pieces/corner/title/plates.py OUTDIR  (paints what is missing, then packs art/sign.webp)"""
import os,sys,json,subprocess,base64,time,concurrent.futures as cf
import numpy as np
from PIL import Image,ImageFilter
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);HERE=os.path.dirname(os.path.abspath(__file__))+'/art/'
S=" STYLE: modern hand-drawn adult anime film background art, flat cel colours with only two or three tones, thin confident black ink lines, slight paper grain, muted worn 1970s look. No text, no letters, no logos, no people, no glow, no lights."
F=" Perfectly flat straight-on orthographic front view, no perspective, evenly lit, no cast shadows, the surface fills the whole picture right to all four edges, nothing else around it."
G={
'red':("1536x1024","A flat sheet of old dark crimson red enamel sign metal: vertical panel seams far apart, long dark rust runs dripping down from the upper edge, chipped patches showing brown rust and a little pale grey primer, small rivets near the edges, scratches drawn in ink. Heavily weathered: about a third of the paint is gone, big ragged islands of flaked-off enamel in the middle and at the edges showing layered brown and orange rust with pale primer rims, but deep dark red still dominates."+F),
'yellow':("1536x1024","A flat sheet of old dirty mustard-olive enamel sign metal: vertical panel seams far apart, long dark rust runs dripping down from the upper edge, chipped patches showing dark brown rust and grey-green primer, small rivets near the edges, scratches drawn in ink. Heavily weathered: about a third of the paint is gone, big ragged islands of flaked-off enamel in the middle and at the edges showing layered brown and orange rust with grey-green primer rims, but dark olive mustard still dominates."+F),
'moon':("1024x1024","The face of a worn enamel shop-sign crescent moon in warm mustard yellow, the crescent opens to the left, thick in the middle: on it a sleepy bored face looking at the viewer: one heavy half-closed eye with a dark pupil and a tired lid, a small eyebrow, a faint rosy cheek, a small lazy smile; small rust chips. The crescent touches the top, right and bottom edges of the picture. Isolated on a plain pure white background, evenly lit, no cast shadow, no hat."),
}
def go(k):
    p=f'{OUT}/{k}.png';size,t=G[k];e=''
    if os.path.exists(p): return k,'there'
    for m in ('gpt-image-2.6-sunburst','gpt-image-2.6-sunburst','gpt-image-2'):
        r=subprocess.run(['curl','-sS','--max-time','300','-H','Authorization: Bearer x','https://api.openai.com/v1/images/generations','-H','Content-Type: application/json','-d',json.dumps(dict(model=m,prompt=t+S,size=size,quality='medium',n=1))],capture_output=True,text=True)
        try: d=base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json'])
        except Exception:
            e=(r.stdout+r.stderr)[:300]
            if 'safety' in e: return k,'REJECTED by the safety filter, left out'
            time.sleep(8);continue
        open(p,'wb').write(d);return k,m
    return k,'FAIL',e
with cf.ThreadPoolExecutor(4) as x:
    for r in x.map(go,G): print(r,flush=True)
# the sheet: 1024 x 1024 -> red (0,0,1024,320), yellow (0,320,1024,320), moon (0,640,384,384)
O=Image.new('RGBA',(1024,1024),(128,128,128,255))
for k,y in(('red',0),('yellow',320)):
    p=Image.open(f'{OUT}/{k}.png').convert('RGB');w,h=p.size;c=p.crop((0,0,w,h)).resize((1024,683),Image.LANCZOS);O.paste(c.crop((0,0,1024,320)),(0,y))
p=Image.open(f'{OUT}/moon.png');al=np.array(p.getchannel('A'))/255. if p.mode=='RGBA' and p.getextrema()[3][0]<200 else None;p=p.convert('RGB');a=np.array(p).astype(float);m=np.clip((236-a.min(-1))/40,0,1) if al is None else al
ys,xs=np.where(m>.5);b=(xs.min(),ys.min(),xs.max()+1,ys.max()+1);print('moon box',b);p=Image.fromarray(np.dstack([a,m*255]).astype('uint8'),'RGBA').crop(b).resize((384,384),Image.LANCZOS);O.paste(p,(0,640));O.save(HERE+'sign.webp',quality=88,method=6,exact=True)
