"""The mountain (docs/MOUNTAIN.md). Draws only what is missing. python3 docs/vision/gen_mountain.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/mountain/"
from PIL import Image
REFS=[]
for n,f in enumerate(("characters/1_santa.jpg","vision2/5_street.jpg","characters/elf_views.jpg")):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
G={
'1_gondola':(1,"1536x1024","A tiny home-made retro-futuristic cable car creaks up a steep snowy mountain at night, high above the small town whose lights glow far below. The cabin is cobbled together from an old camper van body with riveted patches, a striped awning, a stovepipe with smoke, brass gauges, a bicycle chain drive with pedals and big cog wheels on the roof gripping a sagging ice-covered cable. It hangs crooked because Santa sits on one side, filling half the cabin, drinking milk, unbothered. Crooked wooden pylons with bulbs go up into the clouds. Big sense of height."),
'2_yeti':(1,"1536x1024","A cozy workshop inside an ice cave at the top of the mountain. A huge shaggy old white yeti with small reading glasses, a tool belt and a pencil behind his ear lies on a roller board under Santa's jacked-up battered red sleigh, repairing it. The sleigh has a big rocket engine half taken out of a hatch. Tools hanging from icicles, a radio, a coffee can, a pot-bellied stove, warm lamp light against blue-green ice. Santa stands next to it, scratching his neck, embarrassed about the state of his sleigh. The yeti holds up a broken part and looks at him with disappointment."),
'3_snowboard':(1,"1536x1024","Santa races down a steep mountain slope at night, standing sideways on the dented red hood of an old car as a snowboard, knees bent, big belly forward, beard and hat flying, sack streaming behind him like a cape, a huge fan of powder snow spraying up. Behind him a gigantic avalanche rolls down with uprooted fir trees, wooden pylons and a few evil garden gnomes tumbling in it. Far below the small town with yellow windows. Extreme speed, dramatic low camera close in front of him."),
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
