"""The North Pole, the bar (docs/CLUB.md). Draws only what is missing. python3 docs/vision/gen_block.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/block/"
from PIL import Image
REFS=[]
for n,f in enumerate(("vision2/5_street.jpg","characters/1_santa.jpg","club/13_sad.jpg")):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
COV=" Drawing style, light and palette of reference picture 1: muted teal night, dirty snow, a few warm windows. Shabby late-seventies small American mountain town, dry deadpan comedy, own names, no real brands or logos."
G={
'1_block':(1,"1536x1024","One short block of Main Street at night, seen from across the street at eye level, six small run-down shops wall to wall under one crooked roofline, every one with its own character and its own door: a GUN SHOP with the painted sign 'SILENT NIGHT GUNS & TACKLE' and a plastic deer with a Santa hat full of holes on the roof; a pawn shop with a window full of old toys, sign 'RETURNS'; a laundromat with bright cold tubes and one person asleep; a barber's shop, dark, card in the door 'BACK IN 5 MIN' covered with snow and cobwebs; a bait and liquor store that sells milk, sign 'COLD MILK'; a boarded-up toy shop 'CLOSED SINCE THE FACTORY'. A pickup with antlers tied to the grille at the curb. Our Santa from reference picture 2, small, stands in the street looking at them with a milk bottle in his hand."+COV),
'2_guns':(1,"1536x1024","Inside a tiny over-stuffed small-town gun and tackle shop at Christmas, warm and dingy: absurd oversized home-made Christmas contraption guns on pegboards, clearly fantasy toys: a candy cane rifle, a double-barrelled snowball gun, an ornament launcher, a gun wrapped badly as a present with a bow; tinsel along the shelves, a stuffed trout wearing a Santa hat, wood panelling with mounted trophies that are all garden gnomes, inflatable snowmen and one toilet seat. Behind the glass counter a huge calm elderly woman in a blaze-orange hunting vest and reading glasses knits an orange scarf. A living reindeer in a cheap trench coat and hat stands at the counter as a customer, trying not to be noticed. Our Santa from reference picture 2 in the doorway looks at the reindeer; the reindeer looks away."+COV),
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
