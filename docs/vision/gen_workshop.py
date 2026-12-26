"""Santa's old workshop under the garage (docs/WORKSHOP.md). Draws only what is missing. python3 docs/vision/gen_workshop.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/workshop/"
from PIL import Image
REFS=[]
for n,f in enumerate(("characters/1_santa.jpg","vision2/5_street.jpg")):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
W=""" The place is Santa's own OLD WORKSHOP, a huge hall deep under his shabby garage: tall as a church, soot-dark brick vaults and iron ribs like a gothic station, and everything in it home-built over forty years by a grumpy inventor out of household junk: toasters, bicycle chains, vacuum cleaners, hair-dryer hoods, egg timers, garden hose, record players, typewriter parts, brass, Bakelite, enamel, bulbs and dials, tape and wrong screws. No screens, no holograms, no neon city, no polished steampunk."""
G={
'1_reveal':(1,"1536x1024","The moment the hall is seen for the first time: tiny in the foreground, seen from behind, Santa with his sack stands on an open car-lift platform that has just come down a dark shaft, coffee mug of milk in his hand, bored. Before him the gigantic hall opens: three storeys of conveyor belts crossing like a roller coaster, wooden toys riding through a machine as big as a house with a gramophone horn, a piano-key row of levers, swinging arms, pneumatic tubes shooting letters, a giant clock whose pendulum drives everything, hanging catwalks, a shaft of cold snow light from a skylight, warm bulbs in the depth. Overwhelming, beautiful, slightly creepy."+W),
'2_reveal_tall':(1,"1024x1536","The same discovery upright for a phone: Santa small at the bottom, seen from behind on the open lift platform, the hall towering above and before him: a clock tower machine from floor to vault, belts spiralling round it with toys riding on them, ladders, catwalks, chains, a mechanical crane claw, a dangling half-finished rocket sleigh, warm bulbs, cold light from a round skylight high up."+W),
'3_machine':(1,"1536x1024","The heart of the hall, close: THE MACHINE, long as a bus, that makes one single toy in about twenty absurd visible steps: a boot on a wheel kicks a block onto the belt, a waffle iron presses it, a barber chair spins it, a row of toothbrushes paints it, a hair-dryer hood dries it, a boxing glove stamps it, a sewing machine dresses it, a little brass bell rings at the end. Santa leans on a big worn lever beside it and pulls it with one finger."+W),
'4_car_bay':(1,"1536x1024","One bay of the hall: a rusty olive-green late 1970s station wagon of no real make stands on a turntable, unfolding: a snow plow blade on scissor arms out of the hood, skis under the front wheels, a propeller and a big gramophone horn out of the roof, a milk tank on the back. Tool walls with painted outlines, a chain hoist, drawers half open. Santa in shirt sleeves and suspenders lies under it on a roller board, only boots and belly showing, a milk bottle within reach."+W),
'5_his_corner':(1,"1536x1024","The dingy corner of the magnificent hall, where he really lives: a sagging armchair, a camp bed, dozens of empty milk bottles, a milk still built of glass flasks, copper pipe and a washing machine drum, cookie crumbs, unpaid bills nailed to the wall, a dusty row of old 'employee' portraits of elves with blank name plates, a brass speaking tube with a funnel sticking out of the wall that is obviously shouting at him; he holds a sock over the funnel, not looking. Behind him, out of focus, the wonderful machines glitter."+W),
'6_way_down':(1,"1536x1024","In his small shabby cluttered home garage at night: the whole tool wall has swung open like a door on squeaking hinges, tools still hanging on it, and behind it a dark brick shaft glows warm from far below; the garage floor plate with the old station wagon on it has begun to sink like a lift, chains running, Santa stands on it with his sack, pulling an ordinary light cord."+W),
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
