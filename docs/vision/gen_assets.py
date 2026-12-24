"""Reference pictures for the asset sets (docs/areas/assets.md). Draws only what is missing. python3 docs/vision/gen_assets.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/assets/"
from PIL import Image
REFS=[]
for n,f in enumerate(("characters/1_santa.jpg","vision2/5_street.jpg")):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. A shabby, funky, charming, slightly eerie small town on Christmas night, late 1970s things that are still in use. Dry humour. No borders, no user interface, no signature, no labels; only the few words named, if any."""
SH=" Design sheet for 3D modelling: every object complete, separate, not overlapping, in three-quarter view, evenly spaced on a plain flat dark teal background, clear silhouettes, buildable hard-edged shapes."
G={
'street_things':(1,"1536x1024","Twelve street objects: overflowing dumpster with one lid open, dented bin with raccoon-proof strap, fire hydrant wearing a knitted hat, phone booth with flickering light, public mailbox stuffed with letters, newspaper box, parking meter, bench, leaning street lamp, telephone pole with transformer, manhole cover steaming, cable drum."+SH),
'yard_things':(1,"1536x1024","Twelve front yard objects: snowy pine wrapped in big coloured bulbs, bare crooked tree, half dead hedge, picket fence with missing boards, inflatable Santa half deflated, plastic light-up reindeer with one dark eye, garden gnome, wind-up toy soldier lawn figure, wreath, string of big bulbs, snow shovel, sled."+SH),
'houses':(1,"1536x1024","Six different small old houses of the same neighbourhood, each with its own character: narrow tall one with crooked chimney, wide bungalow with porch, house with a round tower and pointed roof, trailer home with awning, two-storey with an outside staircase, one buried in far too many Christmas lights. Each with chimney, snow on the roof, warm windows."+SH),
'living_room':(1,"1536x1024","Interior: cosy cluttered 1970s living room on Christmas night seen from the doorway: brick fireplace with stockings, sagging sofa, tube television with static, crooked Christmas tree with presents, patterned wallpaper, floor lamp, armchair, coffee table with cookies and a glass of milk, open doorway to a small kitchen with an old round-shouldered refrigerator. Warm yellow light, teal shadows. No people."),
'home_things':(1,"1536x1024","Twelve household objects: round-shouldered refrigerator with door open showing shelves, gas stove, tube television with antenna, sagging sofa, armchair, floor lamp, fireplace with stockings, rotary phone on a small table, record player, grandfather clock, kitchen table with two chairs, plate of cookies with a glass of milk."+SH),
'diner_out':(1,"1536x1024","A retro roadside diner like an old rounded railway car, dull chrome bands and worn red enamel, big neon sign reading DINER with one letter dark, steam from a roof vent, snow piled on top, yellow windows, one mustard car parked in front, at the end of our street."),
'diner_in':(1,"1536x1024","Interior of the retro diner at night: long counter with chrome stools, cracked red vinyl booths, pie case, coffee machine, jukebox, black and white floor, sickly tube light, tired tinsel. Behind the counter the waitress: about 60, tall, slightly elongated, thin, big old-fashioned hair, make-up laid on much too thick, cat-eye glasses, faded uniform with name badge, pouring coffee without looking."),
'cars':(1,"1536x1024","Six vehicles of the late 1970s: boxy sedan with a door open, long wood-panelled station wagon with a Christmas tree on the roof, rusty pickup, small round compact car, delivery van for milk, car almost completely buried in snow."+SH),
'sleigh':(1,"1536x1024","Santa's sleigh as a battered working vehicle: heavy old wooden and iron sleigh, worn red paint, mustard trim, patched, big brass wind-up key at the back, milk crate strapped on, tube light headlamp, clockwork engine with pipes, sack rack. Main view large in three-quarter view, small front, side and back views next to it, one with folding clockwork wings and guns opened. Plain flat dark teal background."),
'monsters':(1,"1536x1024","Five creepy-charming Christmas monsters built from things: a present box walking on long folding ribbon and wire legs with glass doll eyes under the lid; a Christmas tree dragging itself on its roots with a mouth of broken baubles; a string of coloured bulbs moving like a snake; a nutcracker soldier with an oversized jaw; a snowman splitting open with coat hanger ribs inside. Same scale, funny and eerie, not gory."+SH),
'weapons':(1,"1536x1024","Twelve big exaggerated home-made Christmas weapons and power-ups: gatling gun built from candy canes and a sewing machine, milk bottle grenade, glass bauble grenade on a small tree-shaped launcher, present bomb with clockwork timer, snow blower cannon, grappling hook with a string of Christmas lights as line, wreath launcher, giant candy cane hook, star-shaped throwing blade, jack-in-the-box mine, bell hammer, cookie tin shield."+SH),
'wear_and_read':(1,"1536x1024","Fourteen small things to find: ugly knitted sweater, scarf, one mitten, ear-flap hat, antler headband, paper crown, crumpled newspaper, wet letter to Santa, matchbook, cassette tape, snow globe, wind-up mouse, bunch of keys, framed family photo with one face scratched out. No readable words."+SH),
'npc_waitress':(1,"1024x1536","Character design, full body from the front, neutral standing pose, arms slightly away from the body, plain light grey background, nothing overlapping: diner waitress of about 60, tall, slightly elongated and thin, big old-fashioned hair with a pencil in it, far too much make-up, cat-eye glasses, faded mustard uniform dress to the knee, stained apron, thick stockings, worn shoes. She was a beauty once and knows it."),
'npc_neighbours':(1,"1536x1024","Character design line-up, five neighbours, all adults, full body from the front, neutral standing pose, arms slightly away from the body, not overlapping, plain light grey background: huge man in bathrobe and snow boots, tiny old woman in a coat like a tent, lanky mail carrier with a frozen moustache, tired policewoman with a thermos, nervous man in an ugly Christmas sweater. Strong exaggerated shapes."),
'npc_animals':(1,"1536x1024","Character design line-up, five street animals from the side in a neutral standing pose, not overlapping, plain light grey background: scruffy one-eared cat, fat raccoon with a string of lights round its neck, long sad dog in a knitted sweater, pigeon with a tiny scarf, skinny fox. Strong exaggerated shapes."),
}
def go(k):
    p=OUT+k+'.jpg';ref,size,t=G[k];e=''
    if os.path.exists(p): return k,'there'
    t+=(HERO if ref else " Reference picture 2 shows our snowman and the drawing style.")+S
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
