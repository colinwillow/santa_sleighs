"""The minigun loading picture again, Santa from Colin's own screenshots (santa_ref/): 5_sweep had too long legs, 7 and 8 were "maybe a little too fat". python3 docs/vision/gen_gunkey2.py"""
import os,json,subprocess,base64,time,io,concurrent.futures as cf
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/loading2/";T=os.environ.get('TMP_REFS','/tmp/')
S=""" Picture 1 gives only the drawing style, the light, the snowy street, the gun, the flying cartridges and the mood; its Santa is WRONG, ignore his body. Pictures 2 and 3 are SANTA, the exact character: copy his body, proportions, face and clothes precisely from them. He is a heavy BOX, not a ball: enormous broad shoulders and chest, as wide as a wardrobe, thick muscular forearms, small head sitting low between the shoulders without a neck, long pointed cream beard down to the middle of the chest. His belly is broad but fairly FLAT and firm, it does not hang over the belt and does not bulge. The belt with the round snowflake buckle sits at half his height. Legs short, thick and sturdy, a little under half his height, wide red trousers, white fur trim below the knee, big heavy brown boots. About four heads tall. Neither fat like a ball nor tall. Bored, grim half-closed eyes, red hat with goggles over it, cigar hanging from the corner of his mouth, cream shirt with rolled-up sleeves, brown braces, red gloves with leather straps, two milk bottles on his belt. Hand-drawn adult anime film, black ink lines, flat hard-edged shading, teal night, warm orange fire light, slightly tilted camera. No text, no letters, no user interface."""
G={'9_box_a':"Santa stands wide-legged in the snowy street at night, whole body visible, camera at the height of his belt, normal to slightly wide lens so that his proportions stay true. He fires a gigantic brass minigun, far too big for him, from the hip to the right, held with both hands. Ammunition belt looping around him, cartridges raining, evil wind-up toys leaping at him from all sides, some bursting into springs and gear wheels.",
'10_box_b':"Santa stands wide-legged in the snowy street at night, whole body visible, turned three-quarters to us as in picture 3, wide lens close to the gun: the gigantic brass minigun comes from his hip diagonally towards the lens at the lower right, its ring of muzzles huge, while his body behind it keeps its true proportions. Ammunition belt whipping in a big loop behind him, cartridges raining, evil wind-up toys leaping at him from the left and right, some bursting into springs and gear wheels."}
def go(k):
    p=OUT+k+'.jpg';e=''
    if os.path.exists(p): return k,'there'
    for m in ('gpt-image-2.6-sunburst','gpt-image-2'):
        r=subprocess.run(['curl','-sS','--max-time','100','-H','Authorization: Bearer x','https://api.openai.com/v1/images/edits','--form-string','model='+m,'--form-string','prompt='+G[k]+S,'--form-string','size=1024x1536','--form-string','quality=medium','-F','image[]=@'+T+'gun_ref.png;type=image/png','-F','image[]=@'+R+'images/feedback/push/santa_ref/front.png;type=image/png','-F','image[]=@'+R+'images/feedback/push/santa_ref/three_quarter.png;type=image/png'],capture_output=True,text=True)
        try: Image.open(io.BytesIO(base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json']))).convert('RGB').save(p,quality=90);return k,m
        except Exception:
            e=(r.stdout+r.stderr)[:300]
            if 'safety' in e: return k,'REJECTED by the safety filter, left out'
            time.sleep(3)
    return k,'FAIL',e
if __name__=='__main__':
    for x in cf.ThreadPoolExecutor(2).map(go,G): print(x,flush=True)
