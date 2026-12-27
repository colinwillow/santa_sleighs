"""A whole army of toys: one battlefield, one lineup, one gate of the garage. python3 docs/vision/gen_soldiers.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/soldiers/';R='images/feedback/push/santa_ref/'
ST=" Hand-inked adult cartoon, dark outlines, flat cel shading, few colors: dirty teal night, worn red, off-white, dark grey, warm orange light. No blood. No writing, no letters, no numbers, no logos."
SA=" Keep exactly this Santa: heavy box-shaped body, huge shoulders, broad belly, short thick legs, red hat, goggles, white shirt with rolled sleeves, suspenders, red gloves, cigar."
T=" The soldiers are knee-high clockwork and molded plastic toys, clearly toys: mold seams, flat stands stuck to their feet, wind-up keys, chipped paint."
G={
'1_street':('1024x1536',1,"A comic toy battlefield on a snowy shabby 1970s small town street at night, seen from behind Santa. Santa stands big in the foreground against about eighty tiny toy soldiers: rows marching between parked cars, some behind walls of toy blocks shooting corks, more drifting down from a toy airplane under little parachutes made of handkerchiefs, a tin toy tank rolling over a snowbank, candy-cane barricades, searchlights made from flashlights. Santa swings his arm through the front row and toys tumble apart into arms, legs, keys and springs."+T+SA),
'2_lineup':('1536x1024',0,"Design sheet, eight different toy soldiers standing side by side on a plain light grey background, each with a very different silhouette readable from far away: a simple molded plastic rifleman on a flat stand, a paratrooper hanging from a handkerchief parachute, a fat drummer with a wind-up key, a crawling one with a plunger launcher, a tall wooden guard with a bearskin hat, a tin officer on a rocking horse with a whistle, a stretcher pair carrying a glue bottle to fix broken toys, a small tin tank with a cork cannon and a head sticking out."+T),
'3_garage':('1024x1536',1,"Inside a dirty teal wooden garage at night full of shelves and inventor junk, a surprise attack by about forty tiny toy soldiers: they climb down from the shelves on strings of Christmas lights, push over paint cans as cover, slide down a workbench, parachute from the roof beams, a tin tank breaks through a cardboard box. Santa in the middle, annoyed, holding a broom like a weapon, several hanging on his suspenders and boots."+T+SA)}
def go(k):
    size,ref,p=G[k];b=['curl','-s','-m','100','-H','Authorization: Bearer x']
    if ref: c=b+['https://api.openai.com/v1/images/edits','--form-string','model=gpt-image-2.6-sunburst','--form-string','size='+size,'--form-string','quality=medium','-F','image[]=@'+R+'front.png','-F','image[]=@'+R+'three_quarter.png','--form-string','prompt='+p+ST]
    else: c=b+['https://api.openai.com/v1/images/generations','-H','Content-Type: application/json','-d',json.dumps(dict(model='gpt-image-2.6-sunburst',size=size,quality='medium',prompt=p+ST))]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
with cf.ThreadPoolExecutor(3) as e:
    for r in e.map(go,G): print(*r,flush=True)
