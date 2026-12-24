"""Character pictures for making 3D models, in the look of Colin's style picture (docs/VISION.md, THE LOOK) (docs/VISION.md). Draws only what is missing. python3 docs/vision/gen_chars.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/characters/"
from PIL import Image
REF="/tmp/santa_ref.png";i=Image.open(R+"images/ui/hero_load/santa.webp").convert("RGB");i.thumbnail((1024,1024));i.save(REF)
HERO=" The Santa has the design of the man in the reference picture (white beard, rolled cream shirt, leather braces, belt with brass snowflake buckle, red trousers, red hat with goggles, two milk bottles on the belt), REDRAWN in the style below: huge forearms and hands, tiny tired eyes with heavy lids and dark bags, big crooked nose, large angular beard in a few solid shapes, short legs, big boots. No cigar, nothing in his hands."
S=""" One single character, whole body from head to feet inside the frame with margin, seen exactly from the front at eye level, standing upright and symmetrical, arms held away from the body in a relaxed A-pose, legs slightly apart, hands empty and open with clearly separated fingers where it has hands. Plain flat light grey background, no floor, no shadow on the ground, no props, no second figure, no text. STYLE: modern hand-drawn adult anime film character sheet, flat cel shading, hard-edged shadow shapes, thin clean black ink lines, even soft light, worn red, mustard yellow, cream, dirty teal and brass. Big simple solid shapes that can be modelled in 3D, no thin loose strands, wildly exaggerated proportions, very distinct silhouette, deadpan expression. World: a charmingly creepy clockwork toy shop. Funny and unsettling, no blood, original design."""
G={
'1_santa':(1,"1024x1536","Santa, the hero."),
'2_elf_mechanic':(0,"1024x1536","A woman in her late thirties, elf with long bent ears, sleigh mechanic: tall and lanky, blunt black fringe and tied hair, big crooked nose, tired heavy-lidded stare, oversized oil-stained mustard work jacket, thick dark trousers, striped scarf wrapped close to the neck, huge boots, work gloves."),
'3_old_man':(0,"1024x1536","The furious neighbour, a very tall thin old man: enormous square glasses, giant chin, tiny bald head with two tufts, long mustard checked dressing gown closed with a cord, striped pyjama legs, big slippers, long bony hands."),
'4_present_monster':(0,"1024x1536","The first monster, upright version for a human skeleton: the body is a big torn red gift box with a yellow ribbon, a long folded accordion neck, a cracked porcelain face with a polite smile, half closed glass eyes and a party hat, a blank gift tag at the ear, two very long wooden mannequin arms with large white hands, two short wooden mannequin legs."),
'5_tin_soldier':(0,"1024x1536","A very tall thin tin soldier: tall hat, narrow long face with red cheeks, stiff red coat with big brass shoulder pieces and a brass wind-up key in the back visible above one shoulder, long tin arms, two separate long legs shaped like garden shear blades ending in small points."),
'6_carol_singer':(0,"1024x1536","A carol singer: a big empty dark red winter coat standing by itself, a yellow scarf, a brass gramophone horn with a sleepy singing face as the head on a small wooden box, empty wide sleeves with white gloves, two short brass legs with heavy shoes."),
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
