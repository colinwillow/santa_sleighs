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
'5_cart':(1,"1536x1024","The little old elf drags a rickety home-made vacuum machine behind him by its long ribbed hose across a snowy street: a small cart with two big spoked wheels and a tiny third wheel, on it a dented chrome motor with a little pump and gauges, and above it a huge patched cloth dust bag inflated like a balloon, tied to the cart, toy arms and springs poking bumps into it from inside. The elf leans forward with all his weight, holding only the nozzle, the hose stretched tight; one wheel is off the ground. A fat round bulge travels along the hose. Broken toy parts on the ground. The elf is the one in reference picture 3 (three views of the same elf): keep his design exactly."),
'6_floating':(1,"1536x1024","The little old elf walks through a snowy street holding only the nozzle of a long ribbed hose that leads up to a floating home-made vacuum machine: a patched cloth dust bag inflated like a small hot-air balloon, under it a dented chrome motor with gauges, a small rattling propeller and a little burner flame, drifting above him like a dog on a leash, held only by the tight hose. A fat round bulge travels up the hose. Broken toy parts on the ground. The elf is the one in reference picture 3 (three views of the same elf): keep his design exactly."),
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
