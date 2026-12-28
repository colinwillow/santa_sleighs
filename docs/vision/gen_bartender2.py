"""Who tends the bar at the North Pole round 2: trashy humans only (Colin, Dec 28). python3 docs/vision/gen_bartender2.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/bartender/'
C=" Behind the worn wooden bar of a shabby small town dive in winter, late 1970s: dairy taps, rows of milk bottles, sagging colored Christmas lights. Seen from a bar stool, the character waist up in the middle of the picture. Hand-inked adult animated film look, dark outlines, flat cel shading, few muted colors: pine green, worn red, off-white, dirty teal, warm yellow light. Dry deadpan humor, original character. No text, no logos."
G={
'5_tiara':"The bartender is a huge, broad, unshaven man around sixty with a broken nose, faded tattoos of an anchor and a molar and a gap in his teeth, wearing a stained undershirt, a grimy bar apron and a bar towel over his shoulder; on his head a small crooked glittering tiara, on his back tiny bent costume fairy wings on elastic straps. He pours milk from a tap, completely matter-of-fact.",
'6_mall_santa':"The bartender is a skinny, washed-up chain smoker around sixty with yellow fingers and bags under his eyes, who works as a department store Santa during the day: a cheap, much too large, stained red costume jacket open over an undershirt, a cheap white fake beard pulled down on its elastic under his chin, a paper name tag without writing, cigarette in the corner of his mouth, wiping a glass with the pompom hat.",
'7_neck_brace':"The bartender is a lanky hillbilly around fifty with a greasy blond mullet, thin mustache, two missing teeth and one black eye, wearing a neck brace and a plaster cast on one arm that is covered in doodles, a sleeveless denim vest over a Christmas sweater; around his cast a string of colored lights is still tangled. He grins proudly and opens a milk bottle with his remaining teeth.",
'8_barb':"The bartender is a stout tough woman around sixty-five with a gray mullet, leathery tanned face, a cigarette, an eye patch, huge hoop earrings, a leather vest with fringes over a faded reindeer sweatshirt; one hand holds the milk tap, the other rests on an old baseball bat wrapped with tinsel lying on the bar. She doesn't look impressed."}
def go(k):
    c=['curl','-s','-m','100','https://api.openai.com/v1/images/generations','-H','Authorization: Bearer x','-H','Content-Type: application/json','-d',json.dumps({'model':'gpt-image-2.6-sunburst','size':'1024x1024','quality':'medium','prompt':G[k]+C})]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
import sys
if sys.argv[1:]: G={k:G[k] for k in sys.argv[1:]}
with cf.ThreadPoolExecutor(4) as e:
    for r in e.map(go,G): print(*r,flush=True)
