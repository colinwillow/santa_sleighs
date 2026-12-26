"""The North Pole, the bar (docs/CLUB.md). Draws only what is missing. python3 docs/vision/gen_dancers.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/club/"
from PIL import Image
REFS=[]
for n,f in enumerate(("club/13_sad.jpg",)):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
COV=" Same drawing style as the reference picture. Dry, tired, tender comedy, not glamorous and not suggestive. Original character, clearly over seventy. She wears a sturdy, fully covering vintage 1950s Christmas swimsuit in two pieces with white fur trim, the wide bottoms reaching above the navel, like at a public pool, and fishnet tights over it. Sagging, wrinkled, tired, comical, nothing revealing."
T='CHARACTER TURNAROUND for a 3D modeller: the same figure three times side by side at exactly the same size, whole body with feet, evenly spaced and not touching: LEFT exactly from the front with the head straight to the camera, MIDDLE exactly from the side, RIGHT exactly from behind. Relaxed A-pose, arms well away from the body, legs slightly apart, hands open and empty with separate fingers, MOUTH OPEN with a visible gap, no props, no text, flat even light, no cast shadows, plain light grey background. '
G={
'16_ivy':(1,"1536x1024",T+"The figure is IVY, a retired showgirl: extremely TALL, thin and lanky, all elbows and knees, long neck, long arms, slightly stooped, dark brown skin, tall black beehive hair with a grey streak that makes her taller still, one eyebrow raised, unimpressed. Two-piece green sequin Christmas swimsuit with white fur trim, fishnet tights with one hole, worn green heels, big hoop earrings, small fur cuffs."+COV),
'17_joy':(1,"1536x1024",T+"The figure is JOY, the oldest showgirl in the world, about eighty-five: TINY, shrunken and bent, about half the height of a normal woman, huge glasses, huge copper-red wig that sits slightly crooked and is a third of her size, stick-thin legs, big slippers-like gold shoes, corners of the mouth down, eyes fierce. Two-piece faded gold sequin Christmas swimsuit a size too large with white fur trim, little round belly, fishnet tights that wrinkle at the ankles."+COV),
}
os.makedirs(OUT,exist_ok=True)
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
