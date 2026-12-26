"""The North Pole, the bar (docs/CLUB.md). Draws only what is missing. python3 docs/vision/gen_rival2.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/rival/"
from PIL import Image
REFS=[]
for n,f in enumerate(("rival/1_fence.jpg","characters/1_santa.jpg")):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
COV=" He is exactly the man on the RIGHT side of the fence in reference picture 1: same face, silver swept-back hair, short trimmed white beard, tanned skin, huge perfect white smile, fitted dark red suit jacket with gold piping, fur lapels, slim red trousers with a gold side stripe, white gloves, polished black shoes. Reference picture 2 only shows the drawing style. An original character, no resemblance to any actor."
G={
'3_turn':(1,"1536x1024","CHARACTER TURNAROUND for a 3D modeller: the same man three times side by side at exactly the same size, whole body with shoes, evenly spaced and not touching: LEFT exactly from the front, MIDDLE exactly from the side, RIGHT exactly from behind. Relaxed A-pose, arms well away from the body, legs slightly apart, white-gloved hands open and empty with separate fingers, no hat, MOUTH OPEN in a big smile with a visible gap between upper and lower teeth. First-prize rosette on the chest. No clipboard, no props, no text. Flat even light, no cast shadows, plain light grey background."+COV),
'4_face':(1,"1024x1024","Head and shoulders of the man, exactly from the front, plain light grey background, flat even light: the friendliest smile in the world, mouth a little open, eyes that do not smile at all. No text."+COV),
}
def go(k):
    p=OUT+k+'.jpg';ref,size,t=G[k];e=''
    if os.path.exists(p): return k,'there'
    t+=(HERO if ref else " Reference picture 2 is for the drawing style only. No snowman.")+S
    for m in ('gpt-image-2.6-sunburst','gpt-image-2.6-sunburst','gpt-image-2'):
        c=['curl','-sS','--max-time','300','-H','Authorization: Bearer x']
        if 1: c+=['https://api.openai.com/v1/images/edits','--form-string','model='+m,'--form-string','prompt='+t,'--form-string','size='+size,'--form-string','quality=medium',*[y for q in REFS for y in ('-F','image[]=@'+q+';type=image/png')]]
        else: c+=['https://api.openai.com/v1/images/generations','-H','Content-Type: application/json','-d',json.dumps(dict(model=m,prompt=t,size=size,quality='medium',n=1))]
        r=subprocess.run(c,capture_output=True,text=True)
        try: d=base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json'])
        except Exception:
            e=(r.stdout+r.stderr)[:300]
            if 'safety' in e: return k,'REJECTED by the safety filter, left out'
            time.sleep(8);continue
        q=p+'.png';open(q,'wb').write(d);Image.open(q).convert('RGB').save(p,quality=88);os.remove(q);return k,m
    return k,'FAIL',e
if __name__=='__main__':
    with cf.ThreadPoolExecutor(11) as x:
        for r in x.map(go,G): print(r,flush=True)
