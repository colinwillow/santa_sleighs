"""Old Christmas folklore in our town (Colin, Dec 28). python3 docs/vision/gen_lore.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/lore/';A='images/feedback/push/santa_ref/three_quarter.png'
C=" Hand-inked adult animated film look, dark outlines, flat cel shading, few muted colors: pine green night, worn red, off-white, dirty teal, warm yellow light. Shabby snowy small town, late 1970s. Dry deadpan humor, original designs. No text, no blood."
S=" The reference picture shows Santa: heavy, boxy, goggles on his hat, white shirt with rolled sleeves, brown suspenders, red gloves, cigar."
G={
'1_krampus':"Film still: the Krampus of old Alpine folklore, huge, shaggy dark fur, long curved horns, long tongue, goat leg, now laid off and settled down, in a too tight brown 1970s suit with a wide tie and reading glasses, sits on a much too small folding chair at a kitchen table with a folder of unpaid bills; opposite him Santa, arms folded, cigar, looking away like at an awkward meeting with an ex business partner. Rusty chains and a bundle of birch twigs hang on the coat rack next to a hat."+S+C,
'2_befana':"Film still: La Befana of old Italian folklore, a tiny, wiry, very old woman with a big hooked nose, headscarf, patched skirt and shawl, soot on her face, flies at night on a broom with a sputtering small motor and a basket of coal, in front of Santa's face over the snowy roofs, wagging her finger and scolding him loudly; he stands on a roof with his sack, eyes closed, enduring it."+S+C,
'3_yule_lads':"Film still: the thirteen Yule Lads of old Icelandic folklore as a gang of scruffy grown-up brothers, thirteen shabby bearded men of very different sizes in worn wool sweaters and caps, breaking into a small town diner kitchen at night: one licks a spoon, one steals sausages, one slams a door, one presses his huge nose against the window, one hugs a bowl of yogurt, one carries off candles, one licks a pot. Santa stands in the doorway with a flashlight, tired."+S+C,
'4_log':"Film still: the Christmas log of old Catalan folklore: a short tree log on two little stick legs in front, with a painted smiling face, a red stocking cap and a checkered blanket over its back end, standing in a snowy backyard; Santa in front of it raises a wooden stick with both hands, and out from under the blanket shoots a burst of wrapped presents, candy and a toaster. The log keeps smiling."+S+C}
def go(k):
    c=['curl','-s','-m','105','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x']
    for q,v in (('model','gpt-image-2.6-sunburst'),('size','1536x1024'),('quality','medium'),('prompt',G[k])): c+=['--form-string',q+'='+v]
    d=json.loads(subprocess.run(c+['-F','image[]=@'+A],capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
with cf.ThreadPoolExecutor(4) as e:
    for r in e.map(go,G): print(*r,flush=True)
