"""Ready and follow-through poses for melee (Colin, Dec 26). Draws only what is missing. python3 docs/vision/gen_melee.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/corner/"
from PIL import Image
REFS=[]
for n,f in enumerate(("corner/melee_arms_up.jpg","corner/melee_ready_2.jpg")):
    q="/tmp/melee_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1400));i.save(q);REFS.append(q)
HERO=" The reference pictures are our game: stocky old Santa from behind, white rolled-up shirt, brown suspenders, wide brown belt, red trousers, big brown boots, red gloves, red cap; in his left hand a big candy cane, in his right hand a heavy brass bell on a wooden handle. Same man, same clothes, same two things. Pose sheet for an animator: the poses side by side, whole figures, equally large, clear strong silhouettes, elbows and wrists anatomically right, weight in the hips and knees."
S=" STYLE: exactly the drawing style of the reference pictures: flat cel shading with hard-edged shadow shapes, thin black ink lines, one teal rim light. Plain dull teal background, a strip of snow under the boots, nothing else. No text, no letters, no arrows, no logo, no user interface."
G={
'melee_1_two':(1,"1536x1024","The READY pose with two weapons, the held moment right before a huge strike, shown twice: left seen from behind at a slight angle, right the very same pose from the front at a slight angle. He crouches low, knees deeply bent, left foot ahead, chest coiled to his right like a wound spring. The RIGHT arm is drawn far back and low, the bell behind his right hip, like a swordsman about to draw. The LEFT arm lies relaxed across the front of his body, the candy cane pointing over to his right side, low, guarding him. Chin down, eyes ahead."),
'melee_2_one':(1,"1536x1024","Three READY poses right before a strike, seen from behind at a slight angle. First: only the candy cane, held in both hands far back beside his right hip, body coiled, low. Second: only the bell in his right hand, hanging heavy far behind him, he leans forward against its weight, left hand open ahead for balance. Third: the end of a swing with both weapons: he has just struck, the weapons have swung through past his left side and hang low, body turned with them, weight on the front foot, shoulders dropping, arms loose, not raised."),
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
