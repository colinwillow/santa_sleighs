"""Second round, in the look of Colin's style picture (docs/VISION.md, THE LOOK) (docs/VISION.md). Draws only what is missing. python3 docs/vision/gen2.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/vision2/"
from PIL import Image
REF="/tmp/santa_ref.png";i=Image.open(R+"images/ui/hero_load/santa.webp").convert("RGB");i.thumbnail((1024,1024));i.save(REF)
HERO=" The Santa has the design of the man in the reference picture (white beard, rolled cream shirt, leather braces, belt with brass snowflake buckle, red trousers, red hat with goggles, milk bottles on the belt), but REDRAWN in the style below with pushed, exaggerated proportions: huge forearms and hands, tiny tired eyes under heavy lids with dark bags, big crooked nose, enormous angular beard drawn as a few solid shapes, short legs, big boots. Do not copy the reference's painted rendering, background or pose."
S=""" STYLE: modern hand-drawn adult anime film still. Flat cel shading with hard-edged shadow shapes and only two or three tones per surface, thin confident black ink lines, glossy blocky highlights, slight paper grain. Muted dirty teal-green shadows, sickly white fluorescent tube light, one hard teal rim light along the edges, a mustard yellow and a worn red as the only strong colours. Deadpan, bored, unimpressed faces. Strong odd camera angle, big simple shapes. WORLD: charmingly dystopian retro Christmas, dieselpunk: worn 1970s and 80s machines, chunky switches, cables, pipes, chipped paint, vending machines, tube televisions, patched up with tape, snow and grime, crooked and quirky, funny rather than grim. No holograms, no pink neon, no glossy fantasy painting, no storybook look, no readable text, no logos."""
G={
'1_hideout':(1,"1024x1536","Santa slumped deep in a torn recliner in his grubby high-rise flat, seen from a low wide angle by his boots, milk bottle hanging from two fingers, staring dead-eyed at us. A stack of flickering tube televisions, a mountain of empty milk bottles and cookie packets, a sad small tree held up by tape and cables, a huge old boiler with gauges, overflowing letter bins, a battered rocket sleigh chained to the balcony in the snow outside, tower blocks behind."),
'2_milk_run':(1,"1024x1536","Santa stands in front of an open fridge in a run-down all-night corner shop at three in the morning, side view, glancing at us over his shoulder, utterly unimpressed, one hand on the mustard yellow fridge door, shelves full of milk bottles, buzzing tube lights along the ceiling, dirty snow on the floor from his boots."),
'3_loading':(1,"1024x1536","Loading screen: Santa sits on a rooftop between a chimney, antennas and a rattling air conditioning unit, seen from behind and slightly below, drinking milk, a snowy crooked suburb with old satellite dishes and warm windows under a sick green night sky. Lower third: a big old industrial glass milk tank with brass valves lying on its side, two thirds full of milk, as the progress bar."),
'4_choose':(1,"1024x1536","Character selection screen: Santa stands full figure facing us with hanging arms and an annoyed stare on a greasy hydraulic car lift in a cluttered sleigh repair garage, tube lights overhead, tool walls, old engine parts, milk crates, a half dismantled rocket sleigh, one string of mismatched bulbs. An empty chipped metal sign plate at the bottom."),
'5_street':(0,"1536x1024","A normal suburban street of family homes on Christmas Eve, slightly wrong and charming: ordinary houses with porches, garages, parked old boxy cars, but crooked power poles with far too many cables, humming transformer boxes, antennas, patched roofs, big old coloured bulbs along the gutters, a giant tired inflatable snowman, warm yellow windows against teal-green snow. Low angle from the middle of the road, nobody there."),
'6_old_man':(1,"1536x1024","Comedy scene: Santa stands swaying in a front garden with a milk bottle, seen from behind, big in the frame; on the porch a very tall thin furious old man in a dressing gown with enormous glasses, a giant chin and a snow shovel leans far forward and screams at him under a buzzing porch tube light. Ordinary house, boxy old car, squashed inflatable snowman."),
'7_first_monster':(1,"1536x1024","The street lamps go out one by one. Santa, in the foreground in side view, milk bottle halfway to his mouth, only his eyes moving sideways. Behind him in the road a very tall hunched monster of torn wrapping paper, ribbon, broken branches and dead Christmas light cables, far too long arms, a small polite paper gift tag hanging from it, two dim yellow bulbs for eyes. Deadpan horror comedy, no blood."),
'8_elf_mechanic':(0,"1024x1536","Character concept: a woman in her late thirties, elf with long bent ears, sleigh mechanic, tired heavy-lidded stare, blunt fringe, big crooked nose, tall and lanky, in an oversized oil-stained padded work jacket, thick trousers, huge boots and striped scarf, a giant wrench over her shoulder and a mug in the other hand, leaning on a rusty rocket engine in the garage. Exaggerated distinctive features, fully and warmly dressed."),
}
def go(k):
    p=OUT+k+'.jpg';ref,size,t=G[k];e=''
    if os.path.exists(p): return k,'there'
    t+=(HERO if ref else " No people.")+S
    for m in ('gpt-image-2.6-sunburst','gpt-image-2.6-sunburst','gpt-image-2'):
        c=['curl','-sS','--max-time','300','-H','Authorization: Bearer x']
        if ref: c+=['https://api.openai.com/v1/images/edits','--form-string','model='+m,'--form-string','prompt='+t,'--form-string','size='+size,'--form-string','quality=medium','-F','image=@'+REF+';type=image/png']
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
    with cf.ThreadPoolExecutor(8) as x:
        for r in x.map(go,G): print(r,flush=True)
