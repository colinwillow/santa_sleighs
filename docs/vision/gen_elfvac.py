"""The elf with the vacuum and the snow gun (docs/ELF.md). Draws only what is missing. python3 docs/vision/gen_elfvac.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/elfvac/"
from PIL import Image
REFS=[]
for n,f in enumerate(("characters/1_santa.jpg","vision2/5_street.jpg","characters/elf_views.jpg")):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
G={
'1_vacuum':(1,"1536x1024","After a fight on the snowy street, broken clockwork toy parts lie everywhere. The little elf runs about with an old home-made 1970s vacuum cleaner on his back: straps, motor with a dented chrome cover, a long ribbed hose with a wide nozzle, and a limp patched cloth dust bag that has INFLATED into a huge taut balloon above him, bigger than he is, toy arms and springs poking bumps into the cloth from inside. It nearly lifts him off his feet. Gears, wheels and doll heads fly into the nozzle. Santa stands beside it with his sack over his shoulder and drinks milk, letting him work. The elf is the one in reference picture 3 (three views of the same elf): keep his design exactly; he reaches to Santa's hip."),
'2_throw':(1,"1536x1024","Santa has grabbed the little elf by the back of his jacket and hurls him like a ball in a high arc up to an open attic window of a snowy house that Santa himself could never fit through. The elf flies with arms and legs spread, mouth open in a scream, hat streaming behind him. His vacuum backpack with its limp empty cloth bag has dropped off and lies in the snow. The elf is the one in reference picture 3 (three views of the same elf): keep his design exactly; he reaches to Santa's hip."),
'3_snowgun':(1,"1536x1024","Santa fires a home-made snowball launcher: a big old vacuum tank made of a milk churn strapped on his back with brass gauges, a ribbed hose to a wide funnel dragging along the ground that sucks up the snow, a second hose to a fat riveted launcher with a hand crank in his hands, out of which a rapid stream of round snowballs shoots at a small gang of evil garden gnomes, one gnome is already a snowball with feet. The ground behind him is sucked bare. He grins like a madman."),
'4_snowball':(1,"1536x1024","Santa holds a gigantic snowball, bigger than himself, over his head with both arms, legs trembling, face dark red with effort, ready to throw. In front of him, tiny, three evil garden gnomes with small snowballs in their hands look up and slowly drop them."),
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
