"""Glove of Santa, neutral, for new hands (Colin, Dec 26). Draws only what is missing. python3 docs/vision/gen_glove.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/characters/"
from PIL import Image
REFS=[]
for n,f in enumerate(("garage/fix_3_elbow.jpg","garage/arm_1.jpg")):
    q="/tmp/glove_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1400));i.save(q);REFS.append(q)
HERO=" The reference pictures show our stocky old Santa: thick red work gloves under a brown leather wrist strap. Draw only his RIGHT glove as a model sheet for a 3D modeller: big chunky hand, broad palm, four short thick fingers and a strong thumb, each finger clearly separate with a visible gap, worn red leather, a few creases at the knuckles, a short plain cuff."
S=" STYLE: exactly the drawing style of the reference pictures: flat cel shading, thin black ink lines, evenly lit without strong shadows. Plain light grey background, nothing else in the picture. No arm, no text, no letters, no arrows, no logo."
G={
'glove_sheet':(1,"1536x1024","Model sheet with four views of the very same glove in one row, equally large, well apart: back of the hand, palm, thumb side, little finger side. Straight orthographic views, fingers pointing down. NEUTRAL RELAXED POSE, identical in all views: the hand hangs loose, all fingers softly and evenly curved about a third of the way, thumb relaxed a little away from the palm."),
'glove_grips':(1,"1536x1024","Sheet with six poses of the same glove in two rows of three, equally large, well apart: relaxed; a firm fist; holding the round red knob of a lever from above; wrapped round a vertical bar handle; holding a milk bottle by its neck; pinching a cookie between thumb and two fingers."),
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
