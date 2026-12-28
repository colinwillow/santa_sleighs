"""Start pictures for the moving references of THE HATS (docs/CUTSCENES.md)."""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/hats/'
G={'4a':('4',"Keep framing, camera, room, light, elf, clothes and drawing style exactly as in this picture. Change only this: he still WEARS his green hat with the bell on his head, upright, slightly crumpled, and both his hands are just reaching up and touching its brim at the temples, elbows out. No hat in front of his chest, no label, no number. He looks down to the left."),
'6a':('6',"Keep framing, camera, room, light, both characters, clothes and drawing style exactly as in this picture. Change only this: the lowest drawer of the wooden cabinet is OPEN, pulled out towards the front, full of folded green felt hats with bells; Santa's leg is bent and his boot is still on the floor, not touching the drawer; the elf is bareheaded, bald with a few hairs, holding his green hat in both hands before his belly and looking at Santa.")}
def go(k):
    r,p=G[k];c=['curl','-s','-m','85','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x']
    for q,v in (('model','gpt-image-2.6-sunburst'),('size','1536x1024'),('quality','medium'),('prompt',p)): c+=['--form-string',q+'='+v]
    d=json.loads(subprocess.run(c+['-F','image[]=@'+O+r+'.jpg'],capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
with cf.ThreadPoolExecutor(2) as e:
    for r in e.map(go,G): print(*r,flush=True)
