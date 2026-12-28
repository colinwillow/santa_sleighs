"""Santa's green pickup truck. python3 docs/vision/gen_truck.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/truck/';S='images/feedback/push/santa_ref/three_quarter.png'
T="a big boxy old American pickup truck from the 1980s of an invented make: long flat hood, square headlights set in a black front, straight shoulders, raised high on fat knobby tires, wide black fender flares, heavy black steel bumper with a winch and two round fog lamps, thin whip antenna, dark metallic pine green paint with a thin chrome strip along the side, a bit of rust and road salt, snow on the roof"
C=" Hand-inked adult animated film look, dark outlines, flat cel shading, few muted colors: pine green, worn red, off-white, dark grey, dirty teal, one warm light. Shabby snowy late-1970s small town at night. Beside the truck stands the heavy boxy Santa of the reference picture (red hat, goggles, white shirt, suspenders, red gloves, cigar), so one sees how big it is. Whole truck visible in three-quarter front view. No writing, no letters, no numbers, no license plate text, no logos, no brand badges."
G={
'1_classic':"Santa's own truck, kept in loving shape: "+T+". Open bed with his huge patched brown sack tied down with a string of colored Christmas lights, a chopped fir tree and a crate of milk bottles; a small worn wreath on the front grille.",
'2_camper':"Santa's own truck with a home-built camper on the bed: "+T+". The camper is low, made of dark ribbed metal and old wood, sticks out over the cab, has a small window with a curtain and warm light, a crooked stovepipe that smokes, a string of colored lights along the edge, a folding step; one can see it is his little cabin on wheels.",
'3_unfolded':"Santa's own truck in the middle of transforming, home-inventor style of brass, copper and old household parts: "+T+". Out of hatches in the bed unfold two absurdly large riveted rocket boosters, the winch bumper has opened into a wedge-shaped snow plow, the wheels stand on long folding scissor legs, steam and sparks everywhere; it is obvious that all of this can't possibly have fit inside. Santa looks completely unimpressed."}
def go(k):
    c=['curl','-s','-m','95','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x','--form-string','model=gpt-image-2.6-sunburst','--form-string','size=1536x1024','--form-string','quality=medium','-F','image[]=@'+S,'--form-string','prompt='+G[k]+C]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=93);return k,'ok'
with cf.ThreadPoolExecutor(3) as e:
    for r in e.map(go,G): print(*r,flush=True)
