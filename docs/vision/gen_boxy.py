"""The old boxy coupe, after Colin's own pictures (docs/BIGCAR.md). Draws only what is missing. python3 docs/vision/gen_boxy.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");D=R+"images/feedback/push/big/";T="/tmp/steps_big/";os.makedirs(T,exist_ok=True)
i=Image.open(D+"colin_1.jpg").convert("RGB");i.save(T+"ref.png")
Image.open(D+"colin_2.jpg").convert("RGB").save(T+"ref2.png")
Image.open(R+"images/feedback/push/characters/1_santa.jpg").convert("RGB").save(T+"ref3.png")
S=" Reference pictures 1 and 2 give the TASTE to match exactly: calm, clean anime ink drawing, dark quiet night background, big plain surfaces, a believable car whose home-made machinery fits tightly to the body, few colours: one worn red, off-white, dark grey metal, a little teal. Reference picture 3 is our Santa. But another car: our own invented BOXY two-door American-style muscle coupe of the late 1970s, straight edges, long flat hood, square headlights, short trunk, steel wheels; not the car in the references, no real make, no badge, no letters, no numbers, no text, no stickers with writing. No purple, no pink, no gold, no brass, no scissor arms, no clutter, no rainbow smoke."
P={
'15_boxy_closed':"The car closed and ordinary, faded red paint, one grey primer fender, old but looked after, parked on a wet small-town driveway at night in a little snow, seen from the front corner at eye height. A grey car cover is pulled half off over the trunk. Santa stands beside it with a milk bottle, looking at it.",
'16_boxy_open':"The same car seen from the rear corner at eye height, opened up just a little along its real seams: rear fenders turned out into two round engines, half fender and half jet, red with a worn off-white ring and a dark fan; trunk open with two upright flaps, between them neatly packed presents and milk bottles; grey pipes and cables clamped along the body; the hood raised a hand's width. Everything else is still a normal car.",
'17_boxy_boost':"The same car at full boost, seen from low behind on the wet street at night: four extra round boosters have folded out of the open trunk and sit tight together against the back of the car, red, off-white and grey, about as wide as the car itself, no wider. Short sharp white and pale orange flames with a thin teal edge, plain grey-beige dust clouds behind, a few sparks. The car squats on its rear wheels. The rest of the picture is dark and quiet.",
}
def go(k):
    p=D+k+'.jpg';e=''
    if os.path.exists(p): return k,'there'
    for m in ('gpt-image-2.6-sunburst','gpt-image-2.6-sunburst','gpt-image-2'):
        r=subprocess.run(['curl','-sS','--max-time','200','-H','Authorization: Bearer x','https://api.openai.com/v1/images/edits','--form-string','model='+m,'--form-string','prompt='+P[k]+S,'--form-string','size=1536x1024','--form-string','quality=high','-F','image[]=@'+T+'ref.png;type=image/png','-F','image[]=@'+T+'ref2.png;type=image/png','-F','image[]=@'+T+'ref3.png;type=image/png'],capture_output=True,text=True)
        try:
            open(T+k+'.png','wb').write(base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json']));Image.open(T+k+'.png').convert('RGB').save(p,quality=90);return k,m
        except Exception: e=(r.stdout+r.stderr)[:200];time.sleep(5)
    return k,'FAIL',e
if __name__=='__main__':
    with cf.ThreadPoolExecutor(3) as x:
        for r in x.map(go,P): print(r,flush=True)
