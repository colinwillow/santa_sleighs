"""The minigun loading picture again, with the stubby Santa of the game (Colin, Dec 27: the legs look too long, "in the game Santa is quite stubby and wide and stout"). python3 docs/vision/gen_gunkey.py"""
import os,json,subprocess,base64,time,io,concurrent.futures as cf
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/loading2/";T=os.environ.get('TMP_REFS','/tmp/')
S=""" Picture 1 gives the drawing style, the light, the snowy street, the gun, the flying cartridges and the mood. Picture 2 is a screenshot of the game and gives SANTA'S BODY, which is the most important thing: he is SHORT, WIDE and STOUT, a barrel with a head. His huge belly and chest make up most of him, no neck, massive forearms, big red gloves, and VERY SHORT stubby legs: from belt to sole only about a quarter of his height, wide baggy red trousers, white fur trim directly under the knee, brown boots. Never long legs, never a tall man. Bored face, red hat with goggles, white beard, cigar in the corner of his mouth, cream shirt, brown braces. Hand-drawn adult anime film, black ink lines, flat hard-edged shading, teal night, warm orange fire light, tilted camera. No text, no letters, no user interface."""
G={'7_stout_a':"Santa stands wide-legged in the snowy street at night and fires the gigantic brass minigun from the hip to the right. Wide-angle lens at the height of his belly, only slightly from below: the BELLY and the gun bulge towards the lens, the short legs look even shorter, both boots fully visible in the snow. Ammunition belt looping around him, cartridges raining, broken evil wind-up toys flying in all directions, some whole ones leaping at him.",
'8_stout_b':"Santa stands wide-legged in the snowy street at night, seen from slightly above with a wide-angle lens: huge head, hat, gloves and belly close to us, tiny short legs and boots below. He fires a gigantic brass minigun, far too big for him, held at the hip across his belly, to the right; the muzzles come close to the lens. Ammunition belt whipping around him, cartridges raining, evil wind-up toys leaping at him from all sides, some bursting into springs and gear wheels."}
def go(k):
    p=OUT+k+'.jpg';e=''
    if os.path.exists(p): return k,'there'
    for m in ('gpt-image-2.6-sunburst','gpt-image-2'):
        r=subprocess.run(['curl','-sS','--max-time','100','-H','Authorization: Bearer x','https://api.openai.com/v1/images/edits','--form-string','model='+m,'--form-string','prompt='+G[k]+S,'--form-string','size=1024x1536','--form-string','quality=medium','-F','image[]=@'+T+'gun_ref.png;type=image/png','-F','image[]=@'+T+'stub_ref.png;type=image/png'],capture_output=True,text=True)
        try: Image.open(io.BytesIO(base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json']))).convert('RGB').save(p,quality=90);return k,m
        except Exception:
            e=(r.stdout+r.stderr)[:300]
            if 'safety' in e: return k,'REJECTED by the safety filter, left out'
            time.sleep(3)
    return k,'FAIL',e
if __name__=='__main__':
    for x in cf.ThreadPoolExecutor(2).map(go,G): print(x,flush=True)
