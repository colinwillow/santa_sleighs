"""Rubber ducks and summer things in winter (Colin, Dec 28). python3 docs/vision/gen_ducks.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/ducks/';N='images/feedback/push/bartender/7_neck_brace.jpg';A='images/feedback/push/santa_ref/three_quarter.png'
C=" Hand-inked adult animated film look, dark outlines, flat cel shading, few muted colors: pine green night, worn red, off-white snow, dirty teal, warm yellow light; the plastic toys are the only bright colors. Shabby snowy small town, late 1970s, deadpan humor. No text, no logos, no user interface."
G={
'1_yard':([N],"Film still, wide: the front yard of a run-down small house in deep winter at dusk, everything in it is for summer: a sagging inflatable kiddie pool frozen solid with a dozen yellow rubber ducks stuck in the ice, a folding lawn chair with frayed webbing, a faded plastic flamingo up to its belly in snow, a half-deflated inflatable palm tree with Christmas lights, a rusty barbecue smoking. In the lawn chair sits the man from the reference picture, neck brace, blond mullet, arm in a cast, black eye, denim vest over Christmas sweater, long swim trunks over long underwear, snow boots, sunglasses, swim ring around his belly, holding a glass of milk with a paper umbrella, perfectly content while it snows on him."+C),
'2_pond':([A],"Film still, wide: a small frozen pond at the edge of town at night, a neat round hole sawed into the ice, steaming slightly; in it float thirty rubber ducks crowded together, all of them looking at the viewer. Santa from the reference picture stands at the edge of the hole, cigar, looking down at them suspiciously. One duck wears a tiny crown."+C),
'3_bomb':([A],"Film still: Santa from the reference picture squeezes a yellow rubber duck in his red glove next to his ear, deadpan, while with the other hand he has just thrown three more; in front of him wind-up toy soldiers lean curiously over a rubber duck in the snow whose eyes glow red and which swells up like a balloon, about to burst; behind them an explosion of orange fire and yellow feathers and ducks."+C)}
def go(k):
    R,p=G[k];c=['curl','-s','-m','88','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x']
    for q,v in (('model','gpt-image-2.6-sunburst'),('size','1536x1024'),('quality','medium'),('prompt',p)): c+=['--form-string',q+'='+v]
    for r in R: c+=['-F','image[]=@'+r]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
with cf.ThreadPoolExecutor(3) as e:
    for r in e.map(go,G): print(*r,flush=True)
