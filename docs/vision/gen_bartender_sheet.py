"""The bartender for Colin's model (Dec 28). python3 docs/vision/gen_bartender_sheet.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/bartender/';A=O+'5_tiara.jpg'
M=" The man from the reference picture, same broken big red nose, same tired heavy-lidded eyes, same heavy jaw, but completely BALD: around sixty, huge, broad and buff with a belly, thick neck, massive forearms, five o'clock shadow, faded sailor tattoos (anchor, swallow, rope), stained off-white undershirt, dark green grimy bar apron tied at the waist with the bib up, dark brown work trousers, heavy black shoes. Mouth CLOSED, smooth, plain lips. No towel."
C=" Hand-inked adult animated film look, dark outlines, flat cel shading, few muted colors. Original character. Plain light gray background, even light, no ground shadow, no text."
G={
'bar_sheet':("1536x1024",[A],"Character sheet for a 3D modeler: the SAME man three times next to each other at exactly the same height and scale: front view, exact side view, back view. Standing upright, arms held straight out and slightly down away from the body (A-pose), hands open with separate fingers, legs slightly apart. Nothing on his head, no wings."+M+C),
'bar_extras':("1536x1024",[A],"Sheet of separate props for a 3D modeler, each on its own with much space around it: a small crooked glittering tiara (front and side), a pair of tiny bent costume fairy wings on elastic shoulder straps (front and back), a striped bar towel folded to lie over a shoulder. No person."+C),
'bar_plain':("1024x1024",[A],"Film still: behind the wooden bar of a shabby small town dive in winter, late 1970s, dairy taps, milk bottles, colored Christmas lights, he pours a glass of milk, looks at the viewer unimpressed, bar towel over his shoulder. Nothing on his head, no wings."+M.replace(' No towel.','')+" Hand-inked adult animated film look, dark outlines, flat cel shading, few muted colors, warm lamp light. No text.")}
def go(k):
    z,R,p=G[k]
    c=['curl','-s','-m','105','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x']
    for q,v in (('model','gpt-image-2.6-sunburst'),('size',z),('quality','medium'),('prompt',p)): c+=['--form-string',q+'='+v]
    for r in R: c+=['-F','image[]=@'+r]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=93);return k,'ok'
with cf.ThreadPoolExecutor(3) as e:
    for r in e.map(go,G): print(*r,flush=True)
