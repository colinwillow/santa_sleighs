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
'7_front':(1,"1536x1024","The outside of a shabby milk bar called THE NORTH POLE in a small snowy town at night, seen straight from the street, crammed with charming dingy detail. A big home-made neon sign on the roof: the words THE NORTH POLE, with a tall turning red-and-white striped pole and a neon woolen Christmas stocking that slips down in three flickering stages, half of the tubes dead. Below it a crooked changeable letter board that reads LIVE TONIGHT GLORIA AND HER SWEATERS. A red door padded with buttons and a small round window, golden tinsel around it, a torn striped awning sagging with snow, a rattling air vent with a fan and greasy icicles, overflowing trash cans, milk crates, a pile of dirty snow with a shovel and a lost boot, old posters, a pay phone, a cat silhouette, steam from a grate, a bench with a sleeping old man in a coat, silhouettes in the lit window, an angry snowman doorman in a bow tie beside a velvet rope between two candy canes. Neon reflections in the wet street."),
'8_inside':(1,"1536x1024","Wide view into a tiny shabby milk bar, crammed full, warm and dingy and charming: horseshoe bar around a tiny round stage with a candy-cane pole and a ragged gold tinsel curtain, low lamps with golden light, walls covered with crooked framed photos of old performers in thick sweaters, pennants, a mounted fish with a Santa hat, a moth-eaten reindeer head with sunglasses, a wall of coat hooks, a pinball machine, a claw machine full of socks, a jukebox, a payphone, shelves of milk bottles lit from behind, strings of lights, a disco ball with half of its mirrors missing, a rusty heater with socks drying on it, small round tables with candles and red tablecloths, tinsel on the floor. Old tired regulars, all clearly over sixty, sit about, fully dressed in winter coats."),
'9_regulars':(1,"1536x1024","Character sheet: four regulars of a shabby milk bar, standing side by side, full figure from the front, arms a little away from the body, plain light grey background, no shadows, all clearly over sixty, tired and funny, fully dressed: 1. a fat bald snowplow driver in an orange work jacket and ear muffs; 2. a thin off-duty tooth fairy, an old man with a moustache, cardigan, small crumpled wings and a money belt; 3. a worn-out man in a shabby Easter rabbit costume with the head off under his arm, unshaven; 4. a tiny very old lady in a huge fur coat and big glasses with a handbag and a cigarette holder."),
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
