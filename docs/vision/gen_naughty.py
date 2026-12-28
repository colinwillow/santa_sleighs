"""The naughty and nice round (Colin, Dec 28, docs/THE_LIST.md). python3 docs/vision/gen_naughty.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/naughty/';R=['images/feedback/push/look/yardstick.jpg','images/feedback/push/santa_ref/three_quarter.png','images/feedback/push/loading2/roger_ref.jpg']
C=" First reference picture: take its look, colors, snow and street exactly, but none of its buttons or text panels. Second reference: Santa, a huge wide box of a man in shirt sleeves and leather braces. Third reference: his elf Roger. Hand-inked adult animated film look, dark outlines, flat cel shading, few muted colors: dark teal night, off-white snow, worn red, warm yellow windows, orange fire. Shabby late 1970s small town, home-made contraptions with visible bolts and tape. Dry, dark humor, nobody is hurt, no blood. No captions, no logos."
G={
'1_from_the_sleigh':"Game scene, wide, from behind and above: Santa flies his rusty rocket sleigh low over the roofs of the snowy little town at night. Roger sits backwards at the rear, wearing a much too big headset, feeding a home-made rocket wrapped in gift paper with a bow into a launch tube made from stove pipe. Mounted on the dashboard is a home-made aiming device, an old round green radar screen from a submarine held on with tape. Below, some houses have a warm green porch light, others a red one. One rocket curls away trailing smoke toward a red house. A parcel on a small parachute sinks toward the chimney of a green house.",
'2_the_owner':"Film still, wide, at eye level: the smoking crater and chimney stump where a house stood a moment ago, only the front door still upright in its frame, burning boards in the snow. The owner, a grown man in striped pajamas, unharmed but furious, one slipper smoking, rolls in the snow to put out the glowing seat of his pajama pants. Santa stands in front of him completely unmoved, cigar in his mouth, checking a clipboard with a pencil stub. Behind him on the parked truck Roger holds out a small wrapped present with a bow containing one lump of coal.",
'3_kids_down':"Film still, wide, joyful and absurd: Santa's rusty rocket sleigh crosses the moon over the snowy town, and from it four laughing children in thick winter coats, mittens and hats float gently down on parachutes sewn from patchwork quilts and giant Christmas stockings, each hugging a present. Roger at the back of the sleigh counts them off on his fingers, worried. Below, a warmly lit yard with a big pile of mattresses and pillows, neighbors with cocoa waiting. Far behind them a dark toy factory they were freed from."}
def go(k):
    c=['curl','-s','-m','108','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x']
    for q,v in (('model','gpt-image-2.6-sunburst'),('size','1536x1024'),('quality','medium'),('prompt',G[k]+C)): c+=['--form-string',q+'='+v]
    for r in R: c+=['-F','image[]=@'+r]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
with cf.ThreadPoolExecutor(3) as e:
    for r in e.map(go,G): print(*r,flush=True)
