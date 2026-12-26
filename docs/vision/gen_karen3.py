"""Karen, the neighbor who talks (docs/TASKS.md). Draws only what is missing. python3 docs/vision/gen_karen3.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/karen/"
from PIL import Image
REFS=[]
for n,f in enumerate(("karen/f_sharp.jpg","karen/e_chunky.jpg")):
    q="/tmp/kc_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
G={
'sharp_right':(0,"1024x1536",'MODEL SHEET VIEW for a 3D modeller: exactly the woman of reference picture 1, identical face, curlers, glasses, long thin neck, coat, robe, boots, colours and proportions, same height in the frame, same relaxed A-pose, one single figure, whole body, flat even light, plain flat light grey background, no perspective. Seen exactly from HER RIGHT SIDE in strict profile, facing the right edge of the picture, the near arm hanging slightly in front so the outline of the back stays visible.'),
'sharp_back':(0,"1024x1536",'MODEL SHEET VIEW for a 3D modeller: exactly the woman of reference picture 1, identical face, curlers, glasses, long thin neck, coat, robe, boots, colours and proportions, same height in the frame, same relaxed A-pose, one single figure, whole body, flat even light, plain flat light grey background, no perspective. Seen exactly FROM BEHIND: back of the head full of pink curlers, thin neck, back of the wide quilted mustard coat, bare thin calves, boots.'),
'friend_1_track':(0,"1024x1536",'CHARACTER SHEET, one single figure alone, whole body from the hair to the shoes, seen exactly from the front, relaxed A-pose, arms away from the body, bare hands open and empty, plain flat light grey background: a stout, pear-shaped woman of about sixty with the same face and body as the woman in reference picture 2, but a completely different outfit and hair, no curlers, no yellow coat, no robe: a tight powder-blue velour tracksuit with white piping, a red knitted vest with a reindeer on it over it, a plastic rain bonnet over a big blonde set hairdo, a beige fanny pack, white orthopaedic shoes in clear plastic overshoes, a friendly empty smile, always nodding.'),
'friend_2_fur':(0,"1024x1536",'CHARACTER SHEET, one single figure alone, whole body from the hair to the shoes, seen exactly from the front, relaxed A-pose, arms away from the body, bare hands open and empty, plain flat light grey background: a stout, pear-shaped woman of about sixty with the same face and body as the woman in reference picture 2, but a completely different outfit and hair, no curlers, no yellow coat, no robe: a worn leopard-pattern fake fur coat buttoned up to the chin, a tall purple knitted hat like a tea cosy, thick wool stockings, brown lace-up snow shoes, a big white handbag on the crook of the arm, small gold-rimmed glasses, lips pressed together, eager to agree.'),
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
