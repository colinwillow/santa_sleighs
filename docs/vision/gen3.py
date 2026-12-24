"""Third round: weird mechanical toy shop content, in the look of Colin's style picture (docs/VISION.md, THE LOOK) (docs/VISION.md). Draws only what is missing. python3 docs/vision/gen3.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/vision3/"
from PIL import Image
REF="/tmp/santa_ref.png";i=Image.open(R+"images/ui/hero_load/santa.webp").convert("RGB");i.thumbnail((1024,1024));i.save(REF)
HERO=" The Santa has the design of the man in the reference picture (white beard, rolled cream shirt, leather braces, belt with brass snowflake buckle, red trousers, red hat with goggles, milk bottles on the belt), but REDRAWN in the style below with pushed, exaggerated proportions: huge forearms and hands, tiny tired eyes under heavy lids with dark bags, big crooked nose, enormous angular beard drawn as a few solid shapes, short legs, big boots. Do not copy the reference's painted rendering, background or pose."
S=""" STYLE: modern hand-drawn adult anime film still. Flat cel shading with hard-edged shadow shapes, two or three tones per surface, thin confident black ink lines, glossy blocky highlights, slight paper grain. Dirty teal-green shadows, sickly white tube light, one hard teal rim light, mustard yellow and worn red as the only strong colours. Deadpan faces, extreme odd camera angles, wildly exaggerated proportions and scale. WORLD: a charmingly creepy mechanical toy shop universe: everything is a machine made from giant old toys, clockwork, wind-up keys, porcelain faces with glass eyes, music boxes, jack-in-the-boxes, tin robots, puppet strings, gears, rubber tubes, rattling conveyor belts, patched with tape. Inventive, absurd, funny and a bit unsettling. The place and the machines are the star, not a man posing in a normal room. No holograms, no pink neon, no glossy fantasy painting, no blood, no readable text, no logos, no existing characters."""
G={
'1_hideout_machine':(1,"1024x1536","Santa's hideout is the inside of a gigantic broken toy-making machine: he lounges, small in the frame, in a throne built from a dentist chair on a huge clockwork spider's legs, while spindly mechanical arms with white gloves pour milk into his mouth, scratch his beard and stamp letters unread. Above him hangs a towering chandelier of doll heads, bells and tube lights, walls of turning gears and hundreds of drawers with peeping glass eyes, conveyor belts with half finished toys."),
'2_loading_milk_heart':(1,"1024x1536","Loading screen: a colossal absurd milk machine fills the picture, a grinning mechanical cow the size of a house made of tin, bellows, brass pipes and gauges, breathing steam, a wind-up key in its back; it fills a giant glass bottle in the middle of the lower third, two thirds full, as the progress bar. Tiny Santa sits on top of the cow, bored, waiting."),
'3_choose_toybox':(1,"1024x1536","Character selection screen: a giant wind-up music box stands open like a stage, Santa stands on its rotating disc facing us like an annoyed toy figure, a huge brass wind-up key turning behind him, his body held by puppet strings that he is cutting with scissors; around the disc other sealed toy boxes with only silhouettes and glowing eyes inside, a big creepy smiling mechanical moon face as the lid."),
'4_sleigh_beast':(1,"1536x1024","The sleigh is a monstrous living machine: a hot rod sleigh with a furnace mouth full of teeth, exhaust organ pipes, a sack like a lung breathing behind, pulled by three crazy mechanical reindeer made of rocking horses, antenna antlers, springs and boiler bellies with glowing eyes. Santa steers with one hand, milk in the other, flying at us between crooked rooftops, snow and sparks flying."),
'5_street_wakes':(0,"1536x1024","A cosy ordinary suburban street at the moment it goes wrong: one house has stood up on giant mechanical chicken-like toy legs, its garage door is a mouth with piano key teeth, windows are eyes, chimney coughing toys; inflatable garden figures turn their heads, string lights crawl over the road like snakes with plugs as heads; the neighbouring houses are still perfectly normal, warm and peaceful."),
'6_monster_gift':(1,"1536x1024","The first monster: a towering jack-in-the-box beast, a torn present box walking on many wooden toy arms and doll hands, an accordion neck three storeys high with a cracked porcelain baby-faced nutcracker head, crooked polite smile, party hat, a gift tag, dragging sleigh bells. It bends down very close to tiny Santa in the snowy street, who looks up completely unimpressed, sipping milk."),
'7_toy_shop':(0,"1536x1024","The naughty side's toy shop at night on a snowy corner: a building like a huge mechanical face, revolving door as a chewing mouth, shop windows full of twitching clockwork toys pressed against the glass, a giant grabbing claw arm on the roof lifting whole Christmas trees, tubes and conveyor belts leading into the ground, small wind-up creatures queueing politely outside."),
'8_gang':(0,"1536x1024","Line-up of five original strange enemy characters, full figures in a row on plain dirty teal: a tall thin tin soldier whose legs are garden shears, a fat snow globe walking on tiny shoes with an angry blizzard inside, a carol singer made from a gramophone and an empty coat, a teddy bear worn like a coat by dozens of small clockwork mice, a Christmas tree on a unicycle with a vacuum cleaner mouth. Every silhouette completely different, funny and creepy."),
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
