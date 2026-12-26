"""Larger than life: factory, unfolding sleigh, giants, quiet after (Colin, Dec 26). python3 docs/vision/gen_big.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/big/"
from PIL import Image
REFS=[]
for n,f in enumerate(("characters/1_santa.jpg","vision2/5_street.jpg","characters/2_elf_mechanic.jpg")):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design exactly: broad, heavy, huge forearms, red gloves, suspenders, goggles, cigar; an old fighter gone to seed, still terrifyingly strong. Reference picture 2 gives the drawing style. Reference picture 3 is our elf; only use him where the text names an elf."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, cinematic staging. An original design, not from any existing film, book or game. No text, no letters, no logo, no borders, no user interface."""
DULL=" COLOUR: his everyday world is muted: dirty teal shadows, bone white snow, rust, tired mustard."
GLOW=" COLOUR IS THE POINT: everything the old toy magic touches is rich and saturated, like nothing else in this world: candy red, deep violet, emerald, hot orange, gold, sugar pink, glowing as if lit from within; everything it does not touch stays dirty teal, rust and bone white. The border between the two is sharp and visible."
G={
'1_factory':(1,"1536x1024","THE TOY WORKS, impossibly large, a cathedral as big as a city: a round abyss dozens of storeys deep with conveyor belts as wide as streets spiralling down its walls, tens of thousands of tiny bright toys streaming along them, waterfalls of marbles, a toy train line looping through the air, mechanical hands as big as houses painting toys in one sweep, furnaces, giant glass vats of coloured paint, a carousel of presses, clouds of steam. Tiny in the foreground, seen from behind, Santa on a thin iron catwalk, milk bottle in hand."+GLOW),
'2_factory_wakes':(1,"1536x1024","The same kind of enormous factory hall, dead for years, dust, cobwebs, broken belts, everything grey teal; Santa has just thrown a lever twice his own height with his whole weight, and from that lever colour and light race through the hall: in a widening wave the machines wake up, belts jerk, lamps ignite, toys rise, while the far half still lies dead and colourless."+GLOW),
'3_sleigh_unfolds':(1,"1536x1024","One wide picture with the same vehicle three times from left to right on a snowy small town street at night, like stages of one movement. Left: a small, shabby, rusty wooden sleigh, Santa much too big for it, almost comical. Middle: it is bursting open, floor boards split, hundreds of folding arms, plates, springs and pistons shoot out, far more than could ever have fitted. Right: a gigantic flying battle sleigh, five times as large, two absurdly oversized rocket engines on hinged arms, wings of steel runners, a multi-barrelled gun on a turning ring at the back, manned by the grim elf; Santa at the controls, unimpressed."+GLOW),
'4_over_the_city':(1,"1024x1536","High above the snowed-in town at night, upright: the gigantic battle sleigh with its oversized rocket engines dives steeply toward us between two colossal evil toys as tall as ten houses: a nutcracker with a furnace in its mouth and a clockwork teddy bear with its seams bursting. The grim elf at the back fires a huge multi-barrelled gun at a swarm of dozens of wind-up toy spiders in the air; toy parts, sparks, coloured smoke. Santa leans over the side, one fist back to strike. The little houses far below give the scale."+GLOW),
'5_tiny_santa':(1,"1024x1536","Upright, very low camera: Santa from behind, tiny, alone on a snowy main street, sack over his shoulder, cigar smoke, completely calm. Before him, filling the picture to the sky, a colossal evil toy as tall as a skyscraper, built of thousands of smashed toys, carousel horses, train cars and doll faces, steps over the rooftops, its glowing eyes looking down on him, power lines tear across its shin."+GLOW),
'6_car_unfolds':(1,"1536x1024","A rusty mustard yellow late 1970s station wagon of no real make rises from the snowy street and unfolds in mid-air into a preposterous flying war machine: hood split open, a huge engine rises out of it, wheels turned flat into roaring fans, household parts everywhere: bathtub armour, ironing board wings, a gramophone horn cannon, a rocket out of the trunk much bigger than the car itself. Santa drives with one hand, a milk bottle in the other, elbow out of the window."+GLOW),
'7_after':(1,"1536x1024","The quiet after: a warm, dingy small bar at night. Santa sits heavily on a bar stool, seen from the side, soot on his face, shirt torn, knuckles wrapped, a glass of milk before him; the grim elf asleep with his head on the counter beside him. Nobody talks. Through the big window behind them, in the street, lies the gigantic severed head of a colossal nutcracker, larger than the house across, still smoking, snow falling on it."+DULL+" Only the smouldering head outside has the rich colours."),
'8_legend':(1,"1536x1024","A diptych without a border, one man at two ages. Left: decades ago, Santa in his prime, a towering warrior of winter, coal-black streaks in his beard, scars, bare huge arms, red coat flying, standing on the back of a fallen giant ice beast, terrifying and glorious. Right: today, the same man in the same stance, older, fatter, suspenders, milk bottle, sitting on the edge of a bathtub, mending his glove, and in his eyes exactly the same look. No jokes, a real portrait."+GLOW),
}
def go(k):
    p=OUT+k+'.jpg';ref,size,t=G[k];e=''
    if os.path.exists(p): return k,'there'
    t+=HERO+S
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
