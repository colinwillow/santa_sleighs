"""Places beyond the streets: the snow cave behind the taffy, the neighbor's toy company. python3 docs/vision/gen_places.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/places/';S='images/feedback/push/santa_ref/three_quarter.png';R='images/feedback/push/rival/2_sheet.jpg'
C=" Portrait picture for a video game, seen from behind and slightly above the heavy boxy Santa of the first reference (red hat, goggles, white shirt, suspenders, red gloves, cigar), he fills the lower third. Hand-inked adult animated film look, dark outlines, flat cel shading, few muted colors: worn red, off-white, dark grey, dirty teal, one warm light. Shabby late-1970s retro-futuristic home-inventor world. No writing, no letters, no numbers, no logos."
G={
'1_cave':([S],"A narrow mountain pass at night. The entrance of a big snow cave is plugged by a huge sticky wall of soft pink and white taffy, stretched like chewing gum between the rocks. Santa sprays it with his home-built snow cannon (a funnel of snow on a brass barrel): where the snow hits, the taffy turns to pale blue brittle ice with cracks, one piece has already burst and through the hole one sees a warm glowing cave with furniture: an armchair, a lamp, a radio. In the dark inside, the tired eyes and big furry shoulders of an enormous snow monster holding a tiny tea cup."),
'2_company':([S,R],"Santa stands at the edge of a snowy hill road beside his old boxy car and looks down at the neighbor's gigantic toy company in the valley: a spotless, much too cheerful factory shaped like a stack of wrapped presents, floodlights, a giant grinning statue of the man in the second reference on the roof with one arm waving mechanically. Out of a chute endless identical cheap plastic toys fall onto trucks, several are already broken, a mountain of broken ones lies behind the building where visitors can't see it. A winding road with hairpin bends leads down.")}
def go(k):
    refs,p=G[k];c=['curl','-s','-m','95','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x','--form-string','model=gpt-image-2.6-sunburst','--form-string','size=1024x1536','--form-string','quality=medium']
    for r in refs: c+=['-F','image[]=@'+r]
    d=json.loads(subprocess.run(c+['--form-string','prompt='+p+C],capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=93);return k,'ok'
with cf.ThreadPoolExecutor(2) as e:
    for r in e.map(go,G): print(*r,flush=True)
