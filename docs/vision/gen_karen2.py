"""Karen, the neighbor who talks (docs/TASKS.md). Draws only what is missing. python3 docs/vision/gen_karen2.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/karen/"
from PIL import Image
REFS=[]
for n,f in enumerate(("karen/d_scene.jpg","karen/b_tall.jpg")):
    q="/tmp/kb_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
G={
'e_chunky':(0,"1024x1536",'CHARACTER SHEET, one single figure alone, whole body from the hair to the shoes, seen exactly from the front, relaxed A-pose, arms away from the body, bare hands open and empty, no dog, no mug, plain flat light grey background: exactly the neighbor woman of reference picture 1, same face, same stout pear-shaped body, pink hair curlers all over her head, an open quilted mustard puffer coat over a teal wrap bathrobe tied at the waist, dark rubber snow boots with a fur edge, pearl earrings. Smug half-closed eyes, eyebrows up, mouth slightly open, about to say one more thing.'),
'f_sharp':(0,"1024x1536",'CHARACTER SHEET, one single figure alone, whole body from the hair to the shoes, seen exactly from the front, relaxed A-pose, arms away from the body, bare hands open and empty, no dog, no mug, plain flat light grey background: a neighbor woman with the body and face of the woman in reference picture 2: very tall, narrow, lanky, long thin neck, sharp pointed chin, long sharp nose, hollow cheeks, small pursed mouth, big round tinted glasses, bony wrists; but dressed like the woman in reference picture 1: pink hair curlers all over her head, an open quilted mustard puffer coat over a teal wrap bathrobe tied at the waist, dark rubber snow boots with a fur edge, pearl earrings. The coat is far too wide for her, thin shins between robe and boots. Looks down her nose, deeply disappointed in everybody.'),
'g_sharp_scene':(1,"1536x1024",'The same scene, place, light and staging as reference picture 1, Santa unchanged with the cookie in his beard, but the neighbor woman is another person: very tall, narrow and lanky, taller than Santa, long thin neck bent forward over him, sharp pointed chin, long sharp nose, big round tinted glasses, pink hair curlers all over her head, an open quilted mustard puffer coat over a teal wrap bathrobe tied at the waist, dark rubber snow boots with a fur edge, pearl earrings. The tiny grumpy dog under one bony arm, the travel mug in the other hand, one long thin finger pointing at the garbage cans. In the middle of an endless sentence.'),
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
