"""Two things joined into one contraption, in full swing. python3 docs/vision/gen_combine.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/combine/';R='images/feedback/push/santa_ref/'
C=" Keep exactly this Santa: heavy box-shaped body, huge shoulders and chest, broad belly, short thick legs, red hat, goggles, white shirt with rolled sleeves, suspenders, red gloves, cigar. Hand-inked adult cartoon, dark outlines, flat cel shading, few colors: dirty teal night, worn red, off-white, dark grey, warm orange light. Snowy shabby 1970s small town street at night, tilted wide-angle camera low behind his shoulder, huge scale, explosive energy, debris flying, creepy clockwork toy enemies being thrown back, no blood. Homemade retro inventor contraption from household junk, brass and copper. No writing, no letters, no numbers, no logos."
G={
'1_rocket_fist':"Santa fires a giant red boxing glove with a roaring rocket motor on a long steel cable from his forearm; the glove punches straight through a row of toy soldiers, which burst into parts, a shock ring in the air, the cable whips.",
'2_snow_cannon':"Santa holds a monstrous hand-held snow cannon built from a snowblower, a spinning six-barrel drum and a hopper, blasting a thick continuous storm of rock-hard snowballs as large as heads; toys are plastered onto a car and frozen stiff in white lumps, the car itself tips over, spray and ice splinters everywhere.",
'3_nog_vacuum':"Santa holds a flamethrower built from an old vacuum cleaner on his back, glass bottles of burning eggnog on the tank, a huge rolling orange wave of fire sweeping across the street, snow melting to steam, wooden toy soldiers fleeing in flames as black silhouettes.",
'4_bell_shotgun':"Santa fires a fat shotgun whose muzzle is a huge brass church bell; a visible ring-shaped shock wave of sound rolls down the street, windows burst, cars jump into the air, toys fall apart into gears and springs, the recoil pushes him back through the snow."}
def go(k):
    c=['curl','-s','-m','105','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x','--form-string','model=gpt-image-2.6-sunburst','--form-string','size=1024x1536','--form-string','quality=medium','-F','image[]=@'+R+'front.png','-F','image[]=@'+R+'three_quarter.png','--form-string','prompt='+G[k]+C]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:300]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
with cf.ThreadPoolExecutor(4) as e:
    for r in e.map(go,G): print(*r,flush=True)
