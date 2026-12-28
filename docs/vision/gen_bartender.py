"""Who tends the bar at the North Pole (Colin, Dec 28). python3 docs/vision/gen_bartender.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/bartender/'
C=" Behind the worn wooden bar of a shabby small town dive in winter, late 1970s: dairy taps, rows of milk bottles, sagging colored Christmas lights. Seen from a bar stool, the character waist up in the middle of the picture. Hand-inked adult animated film look, dark outlines, flat cel shading, few muted colors: pine green, worn red, off-white, dirty teal, warm yellow light. Dry deadpan humor, original character. No text, no logos."
G={
'1_reindeer':"The bartender is an old retired reindeer standing upright, big heavy body, black vest and bow tie, reading glasses on a chain, one antler broken off and repaired with tape, bar towels hanging on the other. With his clumsy hooves he polishes a glass and looks past the viewer out of the window with a frozen, stunned face.",
'2_elf':"The bartender is a tiny furious old female elf with a big nose, deep wrinkles, gray braids and a faded green pointed hat, sleeves rolled up, standing on a wobbly stack of milk crates so that she can just see over the bar; she slams a very small glass of milk down on the counter and stares at the viewer full of old resentment.",
'3_snowman':"The bartender is a big old snowman with a crooked carrot nose, a dish towel over his shoulder, stick arms and a worn waistcoat; he is dripping, one side of him slightly melted from a small electric heater, a bucket stands under him. Friendly and tired, he breaks a lump of ice out of his own shoulder and holds it over a glass of milk.",
'4_tooth_fairy':"The bartender is a huge, broad, unshaven man around sixty with a broken nose, simple faded tattoos of an anchor and a molar on his forearms and a gap in his teeth, in a stained undershirt, with very small, bent, glittering fairy wings on his back and a tiny crooked tiara. Next to the cash register stands a big jar full of teeth. He leans on the counter and looks tenderly at the viewer's mouth."}
def go(k):
    c=['curl','-s','-m','100','https://api.openai.com/v1/images/generations','-H','Authorization: Bearer x','-H','Content-Type: application/json','-d',json.dumps({'model':'gpt-image-2.6-sunburst','size':'1024x1024','quality':'medium','prompt':G[k]+C})]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
import sys
if sys.argv[1:]: G={k:G[k] for k in sys.argv[1:]}
with cf.ThreadPoolExecutor(4) as e:
    for r in e.map(go,G): print(*r,flush=True)
