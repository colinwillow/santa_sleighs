"""The North Pole, the bar (docs/CLUB.md). Draws only what is missing. python3 docs/vision/gen_club.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/club/"
from PIL import Image
REFS=[]
for n,f in enumerate(("characters/1_santa.jpg","vision2/5_street.jpg")):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
G={
'1_room':(1,"1536x1024","Inside a run-down small-town Christmas variety bar at night, late 1970s: low ceiling, a little round stage with a striped candy-cane barber pole and a curtain of tinsel with bald patches, a horseshoe bar around it, dairy taps instead of beer taps, glasses and bottles of milk everywhere, mismatched stools, one spotlight held up with tape, a rusty snow machine dropping three flakes. Santa sits alone at the bar, hunched over a glass of milk, not looking. Two other guests asleep on the counter."),
'2_show':(1,"1536x1024","A comedy variety act in the same run-down Christmas bar. On the little round stage: GLORIA, a stout, broad woman of about sixty-five, a tired variety entertainer: round body, big arms, tiny feet in worn boots, towering dyed copper hairdo with tinsel stuck in it, cat-eye glasses on a chain, thick make-up put on a little crooked, heavy-lidded bored stare, wearing FIVE bulky knitted Christmas sweaters on top of each other, a long thick skirt down to the boots, woollen gloves and a feather boa made of green tinsel. Completely covered from neck to boots. She has just taken off one Christmas sweater, and underneath is yet another, uglier Christmas sweater. She holds the old one up like a trophy, deadpan, chewing gum. At the bar Santa applauds slowly with two fingers against his glass of milk, a milk moustache on his beard."),
'4_outside':(1,"1536x1024","Outside at night: a squat run-down brick bar at the edge of a small snowy town, late 1970s, a flickering neon sign in the shape of a striped candy-cane pole over the door, half its bulbs dead, tinsel stuck round the doorframe, a milk crate as doorstep, a bored snowman with a bow tie as doorman, dirty snow, one small orange car parked crooked. Santa stands in front with his hands in his pockets, thinking about it."),
'3_gloria':(0,"1024x1536","CHARACTER SHEET, one single figure, whole body from head to boots, seen exactly from the front, relaxed A-pose, arms away from the body, gloved hands open and empty, plain flat light grey background: GLORIA, a stout, broad woman of about sixty-five, a tired variety entertainer: round body, big arms, tiny feet in worn boots, towering dyed copper hairdo with tinsel stuck in it, cat-eye glasses on a chain, thick make-up put on a little crooked, heavy-lidded bored stare, wearing FIVE bulky knitted Christmas sweaters on top of each other, a long thick skirt down to the boots, woollen gloves and a feather boa made of green tinsel. Completely covered from neck to boots. No boa in this picture. Large head, tiny features close together, heavy soft body, sad, strange and likeable. Original design."),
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
