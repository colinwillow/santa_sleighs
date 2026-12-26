"""The North Pole, the bar (docs/CLUB.md). Draws only what is missing. python3 docs/vision/gen_guns2.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/block/"
from PIL import Image
REFS=[]
for n,f in enumerate(("block/2_guns.jpg","club/13_sad.jpg")):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
COV=" Same hand-drawn adult animated film look as the reference pictures: ink lines, flat cel shading, big plain surfaces, muted teal and worn brown with ONE strong colour per special thing, 1970s small town, Christmas night. Original designs only, invented guns that copy no real make, no logos, no words, no blood."
G={
'5_shop':(2,"1536x1024","Inside a tiny crooked small-town gun and tackle shop that is anything but a square box: a bent old building like the inside of an overfull ship, sagging ceiling with a tree trunk growing through it as the centre post, floor on three levels with two creaky steps, a round bulging bay window, a spiral iron staircase, a rolling ladder on a curved wall of guns two floors high, a canoe hanging from the ceiling full of junk, a stuffed bear in a Santa hat holding a rack of fishing rods, a pot-bellied stove glowing orange, warm lamp pools and deep dark corners. The shopkeeper, a stout grumpy old woman with a huge white hairdo, glasses and a blaze-orange hunting vest, sits knitting behind a worn curved counter. On the wall plain honest worn hunting guns with wooden stocks. A heavy Santa in shirt and braces, seen from behind, looks up at them, small in the room. Low wide camera."+COV),
'6_upgrade':(2,"1536x1024","Design sheet on plain dark teal paper, no text: three rows, each row the same gun twice, LEFT plain and worn, RIGHT after a mad home inventor has rebuilt it in his garage. Row 1: a plain short double-barrel shotgun with wooden stock, and the same shotgun grown into a huge brutal four-barrel organ-pipe blunderbuss with brass bellows, a glowing furnace hatch and a kick-damper made of a car spring. Row 2: a plain revolver, and the same revolver swollen into a fat hand cannon with a drum of glowing red ornaments, a whistle valve and a crank. Row 3: a plain lever-action rifle, and the same rifle with a long coil of red-hot heater wire, a folding radar dish made of a cake tin and a steam piston. The original gun must still be recognisable inside each machine. Heavy, dangerous, funny."+COV),
'7_impact':(2,"1536x1024","A moment of violent slapstick in a snowy back street at night: a heavy white-bearded Santa in shirt and braces fires a massive home-built four-barrel blunderbuss from the hip, the recoil shoves him back in the snow, boots ploughing two furrows, coat and beard blown back, a huge torn-paper star-shaped muzzle flash lights the whole street orange, brass shells spinning in the air, and a giant evil wind-up nutcracker soldier is blown apart in mid-air: wooden splinters, springs, cogs, a flying arm, the wall behind it burst open and a parked car's windows shattering, snow blasted off the roofs. Enormous weight and force."+COV),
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
