"""Santa's old classic under the cover (docs/BIGCAR.md). Draws only what is missing. python3 docs/vision/gen_classic.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");D=R+"images/feedback/push/big/";T="/tmp/steps_big/";os.makedirs(T,exist_ok=True)
i=Image.open(D+"6_car_unfolds.jpg").convert("RGB");i.save(T+"ref.png")
S=" The reference picture gives our Santa, the snowy small-town street and the drawing style: hand-drawn adult anime film still, black ink lines, flat tones with hard-edged shadows. IGNORE the car in the reference picture. The car here is an invention: no real make, no badge, no hood emblem of a real brand, no text, no letters, no brand names."
P={
'12_cover':"Night, a plain small-town driveway beside a modest snowy house and garage. Santa, tired, milk bottle in one hand, pulls a grey canvas car cover off an old classic car he has kept for decades: half of it is still under the cover, snow slides off the canvas, dust in the light of the garage lamp. What shows is the front of a long, low, lovingly polished 1950s cruiser, deep cherry red with a cream roof, much chrome, round headlights, small dents and age spots on the chrome. Next to it, shabby, stands his rusty mustard station wagon. Around it the things of an old man who looks after his car: a bucket, a folded chamois, a jack, wheel chocks. Quiet, almost tender mood.",
'13_three':"DESIGN SHEET: three different old classic cars under each other, each closed, complete, seen from the same front corner view at eye height, plain flat light grey background, well kept but aged, deep cherry red with cream and chrome. TOP: a very long low 1950s cruiser with tail fins, wrap-round windshield and a chrome grin of a grille. MIDDLE: a late 1960s fastback coupe, long hood, short tail, broad shoulders, muscular, four round headlights. BOTTOM: a round-shouldered 1940s sedan with bulging fenders, split windshield, narrow tall grille and a heavy sloping back, like a big friendly beetle-browed gangster car. No people.",
'14_classic_opens':"A long low 1950s cruiser, deep cherry red with cream roof, tail fins and much chrome, well kept but aged, on the snowy street at night, seen from the rear corner at eye height, a second after Santa got in. It keeps its elegant shape, roof, doors and windows are still a normal old car, nothing stands on the roof, but it has opened along its real seams: both tail fins have swung outwards and out of them came two fat round jet engines in the same cherry red with worn chrome rings and dark fans; the trunk lid has split into two upright flaps, between them a densely packed tidy shelf with presents, milk bottles, tins, hoses and one tall white flask; chrome pipes held by clamps run along the body; far in front the hood is lifted a hand's width, orange light glowing under it. The canvas car cover lies in the snow behind. Santa's elbow out of the window. Warm orange glow on the wet road.",
}
def go(k):
    p=D+k+'.jpg';e=''
    if os.path.exists(p): return k,'there'
    for m in ('gpt-image-2.6-sunburst','gpt-image-2.6-sunburst','gpt-image-2'):
        r=subprocess.run(['curl','-sS','--max-time','200','-H','Authorization: Bearer x','https://api.openai.com/v1/images/edits','--form-string','model='+m,'--form-string','prompt='+P[k]+S,'--form-string','size=1536x1024','--form-string','quality=high','-F','image[]=@'+T+'ref.png;type=image/png'],capture_output=True,text=True)
        try:
            open(T+k+'.png','wb').write(base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json']));Image.open(T+k+'.png').convert('RGB').save(p,quality=90);return k,m
        except Exception: e=(r.stdout+r.stderr)[:200];time.sleep(5)
    return k,'FAIL',e
if __name__=='__main__':
    with cf.ThreadPoolExecutor(3) as x:
        for r in x.map(go,P): print(r,flush=True)
