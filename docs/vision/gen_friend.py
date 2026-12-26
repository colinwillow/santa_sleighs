"""Karen, the neighbor who talks (docs/TASKS.md). Draws only what is missing. python3 docs/vision/gen_friend.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/karen/"
from PIL import Image
REFS=[]
for n,f in enumerate(("karen/sharp_front.jpg","karen/g_sharp_scene.jpg")):
    q="/tmp/kf_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
G={
'pal_1_snowsuit':(0,"1024x1536",'CHARACTER SHEET in the drawing style of the reference pictures, NOT the woman in them, one single figure alone, whole body from the hair to the shoes, seen exactly from the front, arms a little away from the body, hands open and empty, plain flat light grey background. A comedy character: the loyal sidekick of a bossy neighbor, a short, stubby, chunky woman of about fifty, clumsy and slow, no neck, sloping shoulders, short arms, feet turned inward, small eyes set far apart looking in slightly different directions, mouth always hanging open a little because she breathes through it, upper teeth showing, completely blank good-natured expression, a thought that never arrives. She has a big brown bowl haircut with crooked bangs under orange fluffy earmuffs, a mint green snowsuit one size too small with the zipper stuck halfway over a mustard turtleneck, mittens hanging from strings out of the sleeves, moon boots on the wrong feet.'),
'pal_2_copy':(0,"1024x1536",'CHARACTER SHEET in the drawing style of the reference pictures, NOT the woman in them, one single figure alone, whole body from the hair to the shoes, seen exactly from the front, arms a little away from the body, hands open and empty, plain flat light grey background. A comedy character: the loyal sidekick of a bossy neighbor, a short, stubby, chunky woman of about fifty, clumsy and slow, no neck, sloping shoulders, short arms, feet turned inward, small eyes set far apart looking in slightly different directions, mouth always hanging open a little because she breathes through it, upper teeth showing, completely blank good-natured expression, a thought that never arrives. She copies her idol and gets it wrong: only three pink curlers, one of them dangling over her forehead, a yellow raincoat instead of the puffer coat, buttoned one button off, a teal bath towel instead of a robe tied over a grey sweatsuit, big round glasses without glass, one rubber boot and one slipper.'),
'pal_3_poncho':(0,"1024x1536",'CHARACTER SHEET in the drawing style of the reference pictures, NOT the woman in them, one single figure alone, whole body from the hair to the shoes, seen exactly from the front, arms a little away from the body, hands open and empty, plain flat light grey background. A comedy character: the loyal sidekick of a bossy neighbor, a short, stubby, chunky woman of about fifty, clumsy and slow, no neck, sloping shoulders, short arms, feet turned inward, small eyes set far apart looking in slightly different directions, mouth always hanging open a little because she breathes through it, upper teeth showing, completely blank good-natured expression, a thought that never arrives. She wears a huge crocheted brown and orange poncho like a bedspread with a mustard stain, a pink pompom hat pulled down to the eyebrows, thin flat hair sticking to her cheeks, a runny red nose, brown corduroy trousers tucked into thick striped socks, clogs.'),
'pal_4_scene':(1,"1536x1024",'Outdoors on a snowy small-town driveway at night: the tall sharp neighbor woman of reference picture 1 in her yellow coat, curlers and glasses, small grumpy dog under her arm, bends forward and lectures somebody outside the picture. Half a step behind her stands her follower: a short, stubby, chunky woman of about fifty with no neck, small eyes set far apart, mouth hanging open, blank good-natured stare, nodding along a moment too late, a big brown bowl haircut with crooked bangs under orange fluffy earmuffs, a mint green snowsuit one size too small with the zipper stuck halfway over a mustard turtleneck, mittens hanging from strings out of the sleeves, moon boots on the wrong feet. A cookie forgotten in her mitten. Behind them garbage cans and a yellow plow truck.'),
}
def go(k):
    p=OUT+k+'.jpg';ref,size,t=G[k];e=''
    if os.path.exists(p): return k,'there'
    t+=''+S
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
