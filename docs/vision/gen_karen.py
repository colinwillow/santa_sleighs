"""Karen, the neighbor who talks (docs/TASKS.md). Draws only what is missing. python3 docs/vision/gen_karen.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/karen/"
from PIL import Image
REFS=[]
for n,f in enumerate(("characters/1_santa.jpg","vision2/5_street.jpg")):
    q="/tmp/ka_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
G={
'a_quilt':(0,"1024x1536","CHARACTER SHEET, one single figure, whole body from the hair to the shoes, seen exactly from the front, relaxed A-pose, arms away from the body, bare hands open and empty, plain flat light grey background: a talkative suburban neighbor woman of about fifty-five, late 1970s, stocky and pear-shaped, small head on a long neck that pokes forward, big pink hair curlers under a thin headscarf, a quilted mustard puffer coat hanging open over a teal floral bathrobe tied at the waist, wool socks in rubber snow boots, reading glasses pushed down on a sharp nose, thin raised eyebrows, mouth half open in the middle of a sentence."),
'b_tall':(0,"1024x1536","CHARACTER SHEET, one single figure, whole body from the hair to the shoes, seen exactly from the front, relaxed A-pose, arms away from the body, bare hands open and empty, plain flat light grey background: a talkative suburban neighbor woman of about fifty-five, late 1970s, tall and narrow like a heron, long nose, tight permed ginger hair like a helmet, pursed mouth, huge round tinted glasses, a long quilted dusty-rose housecoat buttoned up to the chin, a hand-knitted scarf, bare thin shins in fur-lined ankle boots, elbows sharp."),
'c_square':(0,"1024x1536","CHARACTER SHEET, one single figure, whole body from the hair to the shoes, seen exactly from the front, relaxed A-pose, arms away from the body, bare hands open and empty, plain flat light grey background: a talkative suburban neighbor woman of about fifty-five, late 1970s, short, wide and square, hair teased into a stiff frosted bob, small eyes close together, big jaw, a worn red ski jacket zipped over a long nightgown with little snowmen, moon boots, a whistle on a cord round her neck, a badge without writing pinned to the jacket, standing very straight as if she ran the street."),
'd_scene':(1,"1536x1024","Morning after, a snowy driveway in front of an open garage. On the left a talkative suburban neighbor woman of about fifty-five in pink curlers, an open quilted mustard puffer coat over a teal bathrobe and rubber snow boots, a travel mug in one hand, a very small grumpy dog under the other arm, in the middle of an endless sentence, gesturing with the mug towards overflowing garbage cans at the curb. On the right Santa, tired, staring past her at nothing, a piece of cookie stuck in his beard. Far behind her in the road, tiny, something small and dark on thin legs scuttles between two snow heaps; nobody notices. An old yellow snowplow truck waits at the curb."),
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
