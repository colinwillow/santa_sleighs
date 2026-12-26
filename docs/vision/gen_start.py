"""The North Pole, the bar (docs/CLUB.md). Draws only what is missing. python3 docs/vision/gen_start.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/start/"
from PIL import Image
REFS=[]
for n,f in enumerate(("start/ref_sign.jpg","block/7_impact.jpg")):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
COV=" Same characters, same neon sign and same hand-drawn adult animated film look as the reference pictures: flat cel shading, thin even ink lines of one width, no thick white or black sticker outlines around figures, dirty teal night, snow, warm neon light on wet road and faces. No other words anywhere, no buttons, no interface."
G={
'1_busstop':(2,"1024x1536","Tall portrait film still, dramatic TILTED camera (dutch angle, about 12 degrees) from LOW near the wet road with strong wide-lens perspective, seen at a three-quarter angle from the right, nothing parallel to the picture edge: a rusty small-town bus shelter at night with the neon sign SILENT NIGHT SHIFT towering crookedly above it and receding in perspective, telephone wires racing to a vanishing point. The heavy white-bearded Santa in shirt and braces slumps sideways on the bench, one boot stretched huge towards the camera, bottle of milk in a paper bag on his knee, cigar, looking down the road away from us. The small old elf in green cap and overalls sits turned away from him on the far end, arms folded, glaring at him sideways, feet dangling. The patched sack leans big in the foreground corner. Headlights of a coming car rake across from one side and throw long shadows."+COV),
'2_start':(2,"1024x1536","Tall portrait poster-like opening shot of a game: the heavy white-bearded Santa in shirt, braces, red trousers and red hat WALKS down the middle of an empty snowy small-town street at night towards us and slightly past the camera, cigar smoke trailing, dragging his huge patched sack behind him on a rope that ploughs a deep furrow in the snow far into the distance. Very low wide camera, slightly tilted, his boot big in front, strong perspective with houses, wires and Christmas lights leaning in on both sides, the neon sign SILENT NIGHT SHIFT large and crooked in the upper third behind him, its red and yellow light rimming his shoulders and reflected in the wet tyre tracks. Behind him, small, far down the street, a pair of glowing toy eyes in the dark. Bold simple shapes, big calm dark areas, very graphic."+COV),
}
os.makedirs(OUT,exist_ok=True)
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
