"""The smiling neighbor knocked out of his suit: sheet for modeling, and the gag. python3 docs/vision/gen_rival_joke.py"""
import base64,json,subprocess,io,glob,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/rival/';B=O+'2_sheet.jpg';S='images/feedback/push/santa_ref/three_quarter.png'
C=" Hand-inked adult cartoon, dark outlines, flat cel shading, few muted colors. Clearly a grown man in his fifties. No writing, no letters, no numbers, no logos."
G={
'10_longjohns':('1536x1024',[B],"Character model sheet of exactly the man in the reference (same head, same hair, same teeth, same proportions), but without his suit: he wears full-length knitted long johns that cover him from neck to ankles, off-white with a small red reindeer pattern, buttoned flap at the back, one black dress shoe and one sock, bow tie still around his neck. Three full-body views side by side: front, side, back, relaxed A-pose with arms away from the body, open hands, mouth slightly open. Plain light grey background."),
'11_gag':('1536x1024',[B,S],"Comic slapstick scene in a snowy front yard at night, wildly over-decorated with Christmas lights, inflatable figures and plastic reindeer. The big heavy Santa of the second reference (red hat, goggles, white shirt, suspenders, cigar) has just thrown one bored punch without looking. The smiling neighbor of the first reference has been knocked clean out of his spotless suit: the empty suit still stands upright in the air in its pose with the microphone in its sleeve, he himself stands beside it in full-length reindeer-pattern long johns, knees together, hands in front of him, frozen embarrassed smile. Two neighbors on the sidewalk hold their coffee and stare.")}
def go(k):
    z,refs,p=G[k];c=['curl','-s','-m','95','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x','--form-string','model=gpt-image-2.6-sunburst','--form-string','size='+z,'--form-string','quality=medium']
    for r in refs: c+=['-F','image[]=@'+r]
    d=json.loads(subprocess.run(c+['--form-string','prompt='+p+C],capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=93);return k,'ok'
with cf.ThreadPoolExecutor(2) as e:
    for r in e.map(go,G): print(*r,flush=True)
