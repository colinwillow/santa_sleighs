"""The green truck as Santa's hunting truck, front, back and what it unfolds into (Colin, Dec 28). python3 docs/vision/gen_truck2.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/truck/';S='images/feedback/push/santa_ref/three_quarter.png';R=O+'1_classic.jpg'
C=" It is the same truck as in the first reference picture (dark pine green boxy old pickup, fat knobby tires, black fenders, winch bumper, fog lamps). The Santa is the heavy boxy one of the second reference picture. Hand-inked adult animated film look, dark outlines, flat cel shading, few muted colors: pine green, worn red, off-white, dark grey, dirty teal, one warm light. Dry deadpan humor. Shabby snowy late-1970s small town at night. No logos, no brand badges, no real gun makes, no blood."
G={
'4_hunting_front':"Santa's hunting truck, three-quarter front view: a home-welded steel rack on the front bumper, and strapped across it with Christmas lights lies a defeated living Christmas tree monster with a grumpy knotted face and its tongue hanging out, like a trophy. A big pair of antlers is mounted on the hood. A light bar of mismatched lamps on the roof. Through the rear window of the cab one sees two old shotguns hanging on a wooden rack. Santa leans on the fender with a cigar, unimpressed.",
'5_hunting_back':"The back of Santa's hunting truck, three-quarter rear view, tailgate closed: in the middle of the bumper a dented old yellowish license plate with a painted pine tree and big readable letters that say exactly: HO HO NO . Below it on the bumper one worn sticker that says exactly: MY OTHER CAR HAS REINDEER . The bed holds his huge patched brown sack, an axe, a chainsaw, a crate of milk bottles; two old shotguns hang on a rack in the cab's rear window. Santa is just throwing a chopped tree onto the bed. No other writing.",
'6_hunting_unfolded':"The same truck in the middle of transforming into a tree-hunting machine, home-inventor style of brass, copper and old household parts: out of the bed rises a riveted turret with a big harpoon gun on a cable drum, out of the front bumper two enormous circular saw blades fold forward on arms, the wheels stand on long scissor legs, a stovepipe puffs. Santa sits half out of the roof hatch behind the harpoon gun. In front of it a huge evil living Christmas tree with glowing ornaments turns to run away in panic."}
def go(k):
    c=['curl','-s','-m','105','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x','--form-string','model=gpt-image-2.6-sunburst','--form-string','size=1536x1024','--form-string','quality=medium','-F','image[]=@'+R,'-F','image[]=@'+S,'--form-string','prompt='+G[k]+C]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=93);return k,'ok'
with cf.ThreadPoolExecutor(3) as e:
    for r in e.map(go,G): print(*r,flush=True)
