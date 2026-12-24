"""The opening as a storyboard, and the snowman monster (docs/OPENING.md). Draws only what is missing. python3 docs/vision/gen_opening.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/opening/"
from PIL import Image
REFS=[]
for n,f in enumerate(("characters/1_santa.jpg","vision2/5_street.jpg")):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
G={
'01_drag':(1,"1536x1024","Wide low shot from behind of the empty snowy street at night. Santa trudges away from us, slouched and swaying, dragging his heavy wet sack behind him by one hand through slush, it leaves a long dirty groove in the snow; a glass bottle of milk hangs from his other hand. Nobody around, all windows lit, eerie silence."),
'02_cat':(1,"1536x1024","A scruffy thin cat with an arched back bolts across the snow away from an overturned bin and past Santa's boots. Santa barely turns his head, tired, milk moustache. In the background the big snowman on its rope stands beside the porch, and its eyes are now looking straight at us."),
'03_tree':(1,"1536x1024","Inside a small cosy old living room at night: Santa from behind, bent over sloppily under a crooked Christmas tree, stuffing badly wrapped presents under it, an ornament falling. Tube television glows, fireplace, stockings. In the very near foreground at floor level, dark and out of focus, two small feet in fluffy monster slippers stand and watch him, staged like a horror film."),
'04_kid':(1,"1536x1024","The same living room, comic reveal: the watcher is only a small odd child of about seven in a buttoned striped pyjama and huge round glasses, messy hair, completely expressionless, holding up a plate of cookies. Santa has stumbled backwards into the tilting Christmas tree, tangled in its lights, startled, milk splashing."),
'05_cookie':(1,"1536x1024","Santa sits heavily on a far too small stool with a cookie in his fist, mouth full, crumbs all over his beard and the carpet, looking away, bored. The small odd child in buttoned striped pyjama and round glasses stands a step away with the empty plate, deeply disappointed. Behind them through the yellow window, outside in the dark, the silhouette of the big snowman stands closer to the glass than it should."),
'06_behind':(1,"1536x1024","Santa walks towards us down the middle of the snowy street, mumbling, eyes half shut, sack dragging, an empty milk bottle just slipping from his fingers. Far behind him, unnoticed, the snowman has begun to change: it bulges and twists upwards, its rope snaps, long shadows of too many arms fall over the road."),
'07_turn':(1,"1536x1024","Close-up of Santa's tired face from the front, he has stopped, one eye sliding sideways, breath in the cold. Directly behind his shoulder, filling the whole background, the huge distorted face of the possessed snowman: split open grin of broken clockwork teeth, one glowing yellow eye, carrot nose splintered into spikes."),
'08_fight':(1,"1536x1024","Low dynamic angle: tiny Santa stands in the snowy street with raised fists and a completely fed-up expression, his sack dropped behind him, facing the towering possessed snowman monster made of cracked snow balls held together by wind-up springs, chains and stick arms, red scarf flying, before a big slow blow. Snow and gears flying."),
'10_change':(0,"1536x1024","Character transformation sheet, five full figures in a row from left to right on a plain dirty teal background: 1 the bored patched snowman with red hat, scarf and buttons exactly as in the reference street; 2 its head twists the wrong way round, a crack runs through the belly; 3 the belly bursts open, brass gears, springs and a wind-up key push out; 4 it stretches up on a spine of toy springs, stick arms splitting into many; 5 the finished towering monster with a jaw across its belly."),
'11_monster':(0,"1024x1536","Character design sheet of one monster, large front view on a plain dirty teal background, full figure, clear readable silhouette for a video game: a snowman possessed by clockwork. Three cracked dirty snowballs held apart by thick springs and chains, a jaw of bent brass gears and piano keys across the belly, long arms of branches with rusty toy grabber hands, coal buttons as small glowing eyes, the bored flat snowman face still on top and too small, torn red hat and scarf, a huge brass wind-up key turning in its back, rope with a cinder block swinging from its wrist as a weapon."),
'12_present_spider':(0,"1024x1536","Character design sheet of one monster on a plain dirty teal background: a Christmas present that is a spider. A torn mustard yellow gift box with a red ribbon hangs between eight long jointed legs made of candy canes, scissors and tin toy parts, the lid opens like a mouth with a string of bulbs as teeth and tongue, several glass doll eyes in the dark inside, gift tag dangling. Funny and creepy, clear silhouette."),
}
def go(k):
    p=OUT+k+'.jpg';ref,size,t=G[k];e=''
    if os.path.exists(p): return k,'there'
    t+=(HERO if ref else " Reference picture 2 shows our snowman and the drawing style. No people.")+S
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
