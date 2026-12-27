"""The smiling neighbor knocked out of his suit: sheet for modeling, and the gag. python3 docs/vision/gen_rival_joke2.py"""
import base64,json,subprocess,io,glob,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/rival/';B=O+'2_sheet.jpg';S='images/feedback/push/santa_ref/three_quarter.png'
C=" Hand-inked adult cartoon, dark outlines, flat cel shading, few muted colors. Clearly a grown man in his fifties. No writing, no letters, no numbers, no logos."
G={
'12_longjohns_thin':('1536x1024',[O+'11_gag.jpg',O+'10_longjohns.jpg'],"Character model sheet of the man in the long johns from the first reference: without his padded suit he turns out to be a scrawny little man, narrow sloping shoulders, thin arms and legs, small round belly, knobbly knees, big head with the same grey hair, moustache, short beard and huge perfect white teeth, no hat. Full-length loose baggy knitted long johns covering him from neck to ankles, off-white with small red reindeer pattern, saggy at the knees, buttoned flap at the back, one black dress shoe and one sock. Layout as in the second reference: three full-body views side by side, front, side, back, relaxed A-pose with arms well away from the body, open hands with separate fingers, mouth slightly open. Plain light grey background.")}
def go(k):
    z,refs,p=G[k];c=['curl','-s','-m','95','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x','--form-string','model=gpt-image-2.6-sunburst','--form-string','size='+z,'--form-string','quality=medium']
    for r in refs: c+=['-F','image[]=@'+r]
    d=json.loads(subprocess.run(c+['--form-string','prompt='+p+C],capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=93);return k,'ok'
with cf.ThreadPoolExecutor(2) as e:
    for r in e.map(go,G): print(*r,flush=True)
