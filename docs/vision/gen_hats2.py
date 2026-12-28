"""Two more beats and one stronger one for THE HATS (Colin: the beats are crucial). python3 docs/vision/gen_hats2.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/hats/'
C=" Same place, same characters, same drawing style and same light as in the reference pictures: hand-inked adult animated film, dark outlines, flat cel shading, a dark garage with one warm lamp, teal shadows. Very simple, instantly readable composition: only one thing matters in the picture and it is the biggest and brightest. No other writing anywhere, no captions."
G={
'3b_empty_place':(['3','4a'],"Close-up straight down into the open deep wooden drawer: rows of folded small green elf hats with little brass bells, each with a white label. The last three in the front row read 44, 45 and 46. The hat 44 is scorched black, 45 has a big bite taken out of it, 46 is squashed completely flat with a boot print. Right beside 46 is one EMPTY place in the row, clean wood, lit brightly by the lamp, and in front of it a white label is already pinned: 47."),
'6b_plate':(['6','3'],"Close-up of the front of the closed deep wooden drawer, filling the picture: worn wood, one brass handle, and in the middle an engraved brass name plate that reads exactly: HELPERS. A small corner of green felt with a tiny brass bell is caught in the gap of the drawer. The sole of Santa's big brown boot is just leaving the picture at the lower right."),
'4b_look':(['4','5'],"Tight close-up of the bald elf's face, front view, filling the picture. He has frozen completely. Only his two eyes have moved, both looking sideways to the left out of the picture toward the drawer, wide open. Mouth a small thin line. One bead of sweat on his forehead. Dark garage behind him.")}
def go(k):
    r,t=G[k];c=['curl','-s','-m','105','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x']
    for q,v in (('model','gpt-image-2.6-sunburst'),('size','1536x1024'),('quality','medium'),('prompt',t+C)): c+=['--form-string',q+'='+v]
    for n in r: c+=['-F','image[]=@'+O+n+'.jpg']
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
with cf.ThreadPoolExecutor(3) as e:
    for r in e.map(go,G): print(*r,flush=True)
