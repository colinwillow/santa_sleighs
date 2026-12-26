"""Karen, the neighbor who talks (docs/TASKS.md). Draws only what is missing. python3 docs/vision/gen_friend2.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/karen/"
from PIL import Image
REFS=[]
for n,f in enumerate(("karen/pal_4_scene.jpg","karen/sharp_front.jpg")):
    q="/tmp/kg_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
G={
'pal_front_a':(0,"1024x1536",'CHARACTER SHEET for a 3D modeller: exactly the short woman in the green snowsuit from reference picture 1 (NOT the tall one), same stubby chunky build, brown bowl haircut with bangs, big fluffy orange-red earmuffs, green snowsuit with the zipper halfway down over a mustard turtleneck, knitted mittens dangling on strings from her sleeves with a cookie sticking out of each, white velcro snow boots. Single figure, whole body, seen exactly from the front, relaxed A-pose, arms away from the body, bare hands open, opaque plain flat light grey background, even light, no glow. Her face is an ordinary, likeable, healthy face: both eyes normal, symmetrical, the same size and looking straight ahead, normal teeth, round cheeks. She is simply daydreaming and not listening: heavy relaxed eyelids, eyebrows slightly raised, lips a little apart, miles away.'),
'pal_front_b':(0,"1024x1536",'CHARACTER SHEET for a 3D modeller: exactly the short woman in the green snowsuit from reference picture 1 (NOT the tall one), same stubby chunky build, brown bowl haircut with bangs, big fluffy orange-red earmuffs, green snowsuit with the zipper halfway down over a mustard turtleneck, knitted mittens dangling on strings from her sleeves with a cookie sticking out of each, white velcro snow boots. Single figure, whole body, seen exactly from the front, relaxed A-pose, arms away from the body, bare hands open, opaque plain flat light grey background, even light, no glow. Her face is an ordinary, likeable, healthy face: both eyes normal, symmetrical, the same size and looking straight ahead, normal teeth, round cheeks. She is simply agreeing with something she has not understood: eyebrows up, polite small uncertain smile with the lips a little apart, one pink hair curler hanging crookedly in her bangs.'),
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
