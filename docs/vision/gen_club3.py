"""The North Pole, the bar (docs/CLUB.md). Draws only what is missing. python3 docs/vision/gen_club3.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/club/"
from PIL import Image
REFS=[]
for n,f in enumerate(("characters/1_santa.jpg","vision2/5_street.jpg","club/gloria_model.jpg","club/10_floor.jpg")):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
COV=" Dry, sad, tender comedy, not glamorous and not suggestive: tired working people at the end of a long shift. All women clearly over sixty. Reference picture 3 is GLORIA. Reference picture 4 is the room. The camera stays at a distance, on faces and posture."
G={
'13_sad':(1,"1536x1024","A sad, nearly empty small-town dance club at half past two in the morning. Three heavy, slumped, elderly showgirls sit in a row on bar stools, waiting for customers who are not coming, all three with GLORIA's build and huge hairdo: GLORIA with platinum hair in her red sequin and white fur show costume with a worn pink towelling bathrobe hanging open over it and slippers; IVY, dark brown skin, tall black hair, green sequin show costume under a moth-eaten fake fur coat; JOY, copper red hair, faded gold show costume under a grey cardigan, one shoe off, rubbing her foot. They smoke, one ash is an inch long, one does a crossword, one stares into nothing. Behind them the little catwalk, empty, half its bulbs dead, one candy-cane pole, one neon tube flickering, a disco ball mended with tape. In the corner booth four small unemployed toy factory elves in worn work clothes drink milk in silence, next to them one neighbour in a parka hides his face behind the menu. Santa has just come in through the door and wishes he hadn't."+COV),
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
