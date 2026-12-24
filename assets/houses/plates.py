"""Painted plates for the houses set (flat front views, no light baked in).  python3 assets/houses/plates.py OUTDIR [name ...]  paints what is missing in OUTDIR, then packs plates.webp"""
import os,sys,json,subprocess,base64,time,concurrent.futures as cf
import numpy as np
from PIL import Image
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);HERE=os.path.dirname(os.path.abspath(__file__));STREET=HERE+'/../../pieces/corner/art/plates.webp'
S=" STYLE: modern hand-drawn adult anime film background art, flat cel colours with only two or three tones, thin confident black ink lines, slight paper grain, muted worn 1970s look, chipped paint, small rust stains and scratches drawn in ink. No readable text, no logos, no people."
F=" Perfectly flat straight-on orthographic front view like an elevation drawing, no perspective, evenly lit, no cast shadows, the object fills the whole picture right to all four edges, nothing else around it."
R=" It is the back wall of a room as seen through a window, WITHOUT any window frame, glazing bars or curtains. Big flat glowing areas of amber yellow and orange, the objects are simple darker brown-orange silhouettes with thin ink lines, all standing along the bottom edge. Fills the picture to all four edges."
G={
'lamp':("1024x1024","A glowing warm amber living room wall with an old standing lamp with a fringed fabric shade in the middle, books and a clock standing left and right along the bottom."+R),
'pots':("1024x1024","A glowing warm amber kitchen wall with a row of jars, stacked pots, milk bottles and a kettle along the bottom quarter, one shelf with cups high up."+R),
'gifts':("1024x1024","A glowing warm amber wall with an untidy pile of wrapped presents, candles and a small crooked toy soldier along the bottom third."+R),
'attic':("1024x1024","A glowing warm amber attic wall with stacked boxes, a dressmaker's dummy and an old clockwork toy key along the bottom third."+R),
'dark':("1024x1024","The back wall of an unlit abandoned room at night: flat dark dirty teal-green, faint slightly lighter peeling wallpaper stripes, black silhouettes of a tipped chair and a covered lamp along the bottom. Very dark, low contrast. No window frame, no curtains. Fills the picture to all four edges."),
'doorround':("1024x1536","A narrow worn brick-red metal caravan door with rounded corners, a round porthole window with amber glass in the upper half set in a dull olive panel, two shallow pressed panels below, small rivets, an old chrome handle on the right side."+F),
'doorglass':("1024x1536","A worn brick-red wooden back door with a square four-pane amber glowing window in the upper third and two tall recessed panels below, thin dark frame lines, a round brass knob on the right side, a cat flap at the bottom."+F),
'doorshop':("1024x1536","An old shop door in worn dark green wood, one tall glass pane glowing amber filling the upper three quarters, a brass push bar across it, a brass kick plate at the bottom."+F),
'shelves':("1536x1024","The inside of a small old corner shop glowing in warm amber: three long shelves full of tins, jars, milk bottles and boxes in amber, brown and worn red, all as simple flat shapes with thin ink lines. No window frame. Fills the picture to all four edges."),
'glass':("1024x1536","A tall pointed-arch church window drawn as a rectangle filled to the edges: old leaded glass in simple large pieces of amber, worn red and dirty teal, a plain eight-pointed star in the upper half and small diamond panes below, thick dark lead lines."+F),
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
with cf.ThreadPoolExecutor(8) as x:
    for r in x.map(go,sys.argv[2:] or G): print(r,flush=True)
# name -> x,y,w,h in 2048 (the same table is PLATE in parts.js)
A=dict(lamp=(0,0,512,512),pots=(512,0,512,512),gifts=(1024,0,512,512),attic=(1536,0,512,512),dark=(0,512,384,384),doorround=(384,512,340,512),doorglass=(724,512,340,512),doorshop=(1064,512,340,512),glass=(1404,512,340,512),shelves=(0,1024,768,512))
# taken over from the street's atlas, at the same size
C=dict(door=((1024,0,340,512),(768,1024)),wreath=((1536,1024,384,384),(1108,1024)),tv=((1792,512,256,256),(1744,512)),plant=((1280,1024,256,256),(1744,768)),meter=((1704,0,170,256),(1492,1024)),fan=((1792,768,256,256),(1662,1024)),garage=((1024,512,768,512),(0,1536)),wheel=((1024,1024,256,256),(768,1536)))
O=Image.new('RGBA',(2048,2048),(128,128,128,255));st=Image.open(STREET).convert('RGBA')
for (x,y,w,h),at in C.values(): O.paste(st.crop((x,y,x+w,y+h)),at)
for k,(x,y,w,h) in A.items():
    f=f'{OUT}/{k}.png'
    if not os.path.exists(f): print('missing',k);continue
    q=Image.open(f).convert('RGB').resize((w,h),Image.LANCZOS)
    if k in('lamp','pots','gifts','attic'):
        # towards the street's yellower amber
        a=np.array(q).astype(float);a[...,1]=np.clip(a[...,1]*1.13+6,0,255);a[...,2]=np.clip(a[...,2]*1.2+14,0,255);q=Image.fromarray(a.astype('uint8'))
    O.paste(q.convert('RGBA'),(x,y))
O.save(HERE+'/plates.webp',quality=86,method=6,exact=True)
