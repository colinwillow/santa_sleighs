"""The lawn chair man for Colin's model (Dec 28). python3 docs/vision/gen_lawn_sheet.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/ducks/';A=O+'1_yard.jpg'
C=" Hand-inked adult animated film look, dark outlines, flat cel shading, few muted colors. Original character. Plain light gray background, even light, no ground shadow, no text."
G={
'lawn_sheet':"Character sheet for a 3D modeler: the man from the lawn chair in the reference picture, the SAME man three times next to each other at exactly the same height and scale: front view, exact side view, back view. He STANDS upright, arms straight out and slightly down away from the body (A-pose), both hands open with separate fingers, legs slightly apart. Lanky, around fifty, greasy blond mullet falling onto his shoulders at the back, bald in front, thin mustache, big red nose, one black eye, eyes open and visible, white neck brace, sleeveless denim vest with frayed armholes over a red Christmas sweater with a snowflake pattern, white plaster cast on his left forearm with a few small doodles (cow, tree, star), long red swim trunks with white flowers down to the knee over off-white ribbed long underwear, brown snow boots with fur edge. Mouth CLOSED, a slight content smile, smooth plain lips. No sunglasses, no swim ring, nothing in his hands.",
'lawn_extras':"Sheet of separate props for a 3D modeler, each on its own with much space around it, taken from the reference picture: a yellow swim ring with pink flowers (from above and from the side), brown sunglasses (front and side), a folding aluminum lawn chair with frayed red and white webbing (front and side), a glass of milk with a pink paper umbrella, one yellow rubber duck (front and side), a faded pink plastic flamingo on two metal rods. No person."}
def go(k):
    c=['curl','-s','-m','88','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x']
    for q,v in (('model','gpt-image-2.6-sunburst'),('size','1536x1024'),('quality','medium'),('background','opaque'),('prompt',G[k]+C)): c+=['--form-string',q+'='+v]
    d=json.loads(subprocess.run(c+['-F','image[]=@'+A],capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=93);return k,'ok'
with cf.ThreadPoolExecutor(2) as e:
    for r in e.map(go,G): print(*r,flush=True)
