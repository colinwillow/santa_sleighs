"""Concept pictures for the new direction (docs/VISION.md). Draws only what is missing. python3 docs/vision/gen.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/vision/"
from PIL import Image
REF="/tmp/santa_ref.png";i=Image.open(R+"images/ui/hero_load/santa.webp").convert("RGB");i.thumbnail((1024,1024));i.save(REF)
HERO=" The Santa is exactly the man in the reference picture: stocky, big white beard, rolled cream shirt, leather braces, brown belt with a brass snowflake buckle, red trousers, red hat with goggles, two milk bottles on the belt. Take only the man from the reference, not its background, pose or colours."
S=" Stylized 3D game art with a painted toon look, clean dark outlines, believable real-world proportions and materials, warm window light against blue snowy night. No neon, no cyberpunk, no science fiction, no purple or cyan light, no screen interface."
G={
'1_hideout_penthouse':(1,"1024x1536","Start screen of a video game: a washed-up Santa sprawled in a worn leather armchair in his messy city penthouse at night, holding a milk bottle like a whisky bottle, bored grumpy stare at us. Empty milk bottles, cookie crumbs and plates everywhere, unopened letters in piles, a crooked half-dead Christmas tree, a sleigh parked outside on the snowy balcony, city lights below. In the background an adult guest is fast asleep in a bed, buried under a thick quilt, only two feet in woolly socks sticking out. Funny and shabby, cosy."),
'2_hideout_cabin':(1,"1024x1536","Start screen of a video game: a washed-up Santa slumped at the kitchen table of his run-down cabin at the North Pole, milk bottle in his fist, chin on his other hand, glaring at a calendar that shows the 24th. A mountain of empty milk bottles, half eaten cookies, a dartboard with a wreath full of darts, his red coat hung on antlers, a dying fire, snow piling up at the window. Funny, shabby, cosy, a little sad."),
'3_loading':(1,"1024x1536","Loading screen painting: Santa seen from behind, sitting on the edge of a snowy roof beside a smoking chimney, legs dangling, drinking from a milk bottle, a sleepy ordinary suburban street with Christmas lights far below him. At the bottom, painted as part of the picture, one large glass milk bottle lying in the snow, two thirds full of milk, as the progress bar. Big calm sky, quiet and funny."),
'4_choose':(1,"1024x1536","Character selection screen of a video game: Santa stands full figure facing us on a round braided rug in a wooden sleigh garage, arms hanging, tired and annoyed, holding nothing. Coat hooks with other Santa outfits, a workbench with tools, crates of milk bottles, a warm work lamp above him, one bare string of coloured bulbs, snow blowing in under the door. Space at the bottom for a wooden name sign, sign left blank."),
'5_neighborhood_air':(0,"1536x1024","A real American suburban neighbourhood on Christmas Eve seen from a low flying sleigh, no sleigh visible: ordinary one and two storey family homes in tidy rows with pitched roofs, garages, porches, driveways, parked cars, mailboxes, fences, bare trees, footprints and shovelled paths in the snow, tasteful warm Christmas lights along the gutters, smoke from chimneys, glowing windows. Believable and very cosy, nothing strange at all, every house a normal house."),
'6_yard_old_man':(1,"1536x1024","A game scene seen from behind and above the hero, third person camera: Santa stands in deep snow in somebody's front yard on a normal suburban street at night, a little unsteady, milk bottle in hand. On the lit porch an angry old man in a dressing gown and slippers yells at him and shakes a snow shovel. Ordinary cosy house with Christmas lights, a car in the driveway, a flattened inflatable snowman under Santa's boot. Comedy."),
'7_first_monster':(1,"1536x1024","A game scene seen from behind the hero, third person camera: the same cosy ordinary suburban street, but the street lights further down have gone out. Santa stands in the road, milk bottle halfway to his mouth, frozen. At the edge of the last light stands the first monster: a tall hunched thing of torn wrapping paper, ribbons and broken branches with a slow heavy body and two small pale eyes, dragging a string of dead Christmas lights. Quiet, eerie, still a little funny, no blood."),
'8_street_level':(0,"1536x1024","Street level view of one ordinary family home and its front yard on Christmas Eve, designed as a small game area: brick and wooden siding, porch with steps, garage, side gate, back garden glimpsed, a shovelled path, a letterbox, a sledge leaning on the wall, warm lights along the roof, a wreath, a living room with a tree seen through the window, roof with a chimney. Calm, realistic house, tidy shapes."),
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
    with cf.ThreadPoolExecutor(4) as x:
        for r in x.map(go,G): print(r,flush=True)
