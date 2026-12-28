"""Factory and soup kitchen face to face (Colin, Dec 28). python3 docs/vision/gen_factory_street.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/lore/';R=['images/feedback/push/lore/6_line.jpg','images/feedback/push/santa_ref/three_quarter.png']
C=" First reference picture: mood, light, elves and factory; second: Santa. The factory: gigantic, beautiful, majestic, larger than life, a cathedral of toy making: glass halls glowing golden, tall chimneys, huge brass mechanical arms working outside on the facade and lifting presents, giant gears, pipes puffing steam, conveyor bridges with teddy bears and rocking horses, a grand iron gate, searchlights in the snowy sky. An original design, retro-futuristic home inventor architecture, brick, brass, dirty teal and worn red. Directly opposite, on the other side of the narrow snowy street: a tiny crooked brick church basement soup kitchen with one weak bulb, and in front of it a line of small shabby laid-off elves with tin bowls. All elves are adults. Hand-inked adult animated film look, dark outlines, flat cel shading, few muted colors, late 1970s, sad and funny at once. No text, no logos, no user interface."
G={
'7_street_wide':("1536x1024","Film still, very wide, camera low in the middle of the street at night in falling snow, looking along it: on the left the factory rises enormously out of the picture, its golden light falls across the street; on the right the soup kitchen, small and dark, the line of elves, golden light on their tired faces. In the middle of the street, small, from behind, Santa with his sack, between the two."+C),
'8_street_upright':("1024x1536","Upright picture for a phone, game view from behind and slightly above Santa walking up the snowy street at night: in front of him the factory towers over the whole upper half of the picture, a huge mechanical arm swings over the street, steam drifts across; at the lower right the soup kitchen and the line of elves, some turn their heads to him."+C)}
def go(k):
    z,p=G[k]
    c=['curl','-s','-m','85','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x']
    for q,v in (('model','gpt-image-2.6-sunburst'),('size',z),('quality','medium'),('prompt',p)): c+=['--form-string',q+'='+v]
    for r in R: c+=['-F','image[]=@'+r]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
with cf.ThreadPoolExecutor(2) as e:
    for r in e.map(go,G): print(*r,flush=True)
