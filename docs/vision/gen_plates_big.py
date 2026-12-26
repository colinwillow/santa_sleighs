"""Painted plates for the big car (docs/BIGCAR.md): 16 squares, drawn one by one, laid out 4 x 4 into images/feedback/push/big/plates_big.jpg. Draws only what is missing. python3 docs/vision/gen_plates_big.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");D=R+"images/feedback/push/big/";T="/tmp/plates_big/";os.makedirs(T,exist_ok=True)
i=Image.open(D+"6_car_unfolds.jpg").convert("RGB");i.save(T+"ref.png")
S=" A flat texture swatch for a 3D game: it fills the whole square image edge to edge, seen straight from the front, orthographic, evenly lit, no perspective, no background, no objects in front, no cast shadows. DRAWING STYLE and colours exactly as in the reference picture: hand-drawn anime, thin black ink lines, two or three flat tones with hard edges, rich saturated, worn and used. No text, no letters."
P=["Red enamel sheet metal: a few panel seams, rows of rivets, chips showing dark metal along the seams, drips of rust.",
"Violet cast metal of an engine block: bolts, ribs, oil stains.",
"Polished brass as on a thick pipe lying sideways: horizontal bands only, dark at the bottom edge, one hard bright light stripe in the upper third, small dents and scratches.",
"A checkerboard of exactly six by six squares, red and cream, painted on metal, worn and scratched.",
"Ironing board cloth: cream with big red flowers, a few folds, one brown scorch mark in the shape of an iron.",
"Purple buttoned leather of an old armchair in a diamond pattern.",
"Green enamel of an old gas bottle, chipped, with one horizontal ring of rust.",
"Hammered copper, orange, many small dents.",
"One smooth panel from the inside of a gramophone horn: deep red, getting lighter in hard steps toward the top edge, a thin gold line along the left edge and along the right edge, nothing else.",
"One panel from the outside of a gramophone horn: gold with engraved leaf ornament.",
"Mustard yellow car paint, very rusty, scratches, small rust holes.",
"Pink bathtub enamel, smooth, chipped to rust along the lower edge.",
"Machine guts: tightly packed violet, gold and green pipes and hoses, bright orange to pink light glowing out of all the gaps between them.",
"One single fan wheel exactly from the front, perfectly round, touching all four edges of the image: rusty rim, eight wide spokes glowing orange to gold, a gold hub in the exact centre; the corners outside the wheel plain black.",
"One single round red engine pulley exactly from the front, perfectly round, touching all four edges of the image, a black rubber belt round its rim, a small brass dial in its centre; the corners outside it plain black.",
"Three identical upright dark brown leather straps side by side, each with one brass buckle at the same height, filling the image from top to bottom without gaps."]
def go(k):
    p=T+"%02d.png"%k;e=''
    if os.path.exists(p): return k,'there'
    for m in ('gpt-image-2.6-sunburst','gpt-image-2.6-sunburst','gpt-image-2'):
        r=subprocess.run(['curl','-sS','--max-time','200','-H','Authorization: Bearer x','https://api.openai.com/v1/images/edits','--form-string','model='+m,'--form-string','prompt='+P[k]+S,'--form-string','size=1024x1024','--form-string','quality=medium','-F','image[]=@'+T+'ref.png;type=image/png'],capture_output=True,text=True)
        try: open(p,'wb').write(base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json']));return k,m
        except Exception: e=(r.stdout+r.stderr)[:200];time.sleep(6)
    return k,'FAIL',e
if __name__=='__main__':
    with cf.ThreadPoolExecutor(16) as x:
        for r in x.map(go,range(16)): print(r,flush=True)
    o=Image.new('RGB',(2048,2048))
    for k in range(16):
        if os.path.exists(T+"%02d.png"%k): o.paste(Image.open(T+"%02d.png"%k).convert('RGB').resize((512,512),Image.LANCZOS),(k%4*512,k//4*512))
    o.save(D+'plates_big.jpg',quality=93)
