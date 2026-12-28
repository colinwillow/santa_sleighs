"""A head for Santa with a real mouth, idea only. Draws only what is missing. python3 docs/vision/gen_santahead.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/santahead/"
from PIL import Image
REFS=[]
for n,f in enumerate(("santa_ref/three_quarter.png","santa_ref/front.png")):
    q="/tmp/kh_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=" STYLE: modern hand-drawn adult anime film, flat cel shading with hard-edged shadow shapes, thin black ink lines, the same colours as the reference pictures. No text, no letters, no borders."
G={'1_front': (0, '1024x1024', 'MODEL SHEET VIEW for a 3D modeller: ONLY THE HEAD of the old man of reference pictures 1 and 2, down to a short stump of neck, no shoulders, no body. Identical design: wide heavy face, big round red nose, deep bags under tired grumpy eyes, thick white brows, big white moustache, big wedge-shaped white beard coming to a point, scruffy white hair at the sides and back, high bald top. WITHOUT hat, WITHOUT goggles, WITHOUT cigar. MOUTH OPEN about one finger wide: a small, clear, dark opening right under the moustache and well above the beard, not wide and not deep, upper teeth just visible, a little tongue, thin lower lip. Moustache, lower lip and beard are clearly separate chunky shapes with gaps between them, brows are separate chunky shapes too. Eyes open, irises looking straight ahead. One single head, large in the frame, flat even light, plain flat light grey background, no perspective, no glow. Seen exactly from the front.'), '2_side': (0, '1024x1024', 'MODEL SHEET VIEW for a 3D modeller: ONLY THE HEAD of the old man of reference pictures 1 and 2, down to a short stump of neck, no shoulders, no body. Identical design: wide heavy face, big round red nose, deep bags under tired grumpy eyes, thick white brows, big white moustache, big wedge-shaped white beard coming to a point, scruffy white hair at the sides and back, high bald top. WITHOUT hat, WITHOUT goggles, WITHOUT cigar. MOUTH OPEN about one finger wide: a small, clear, dark opening right under the moustache and well above the beard, not wide and not deep, upper teeth just visible, a little tongue, thin lower lip. Moustache, lower lip and beard are clearly separate chunky shapes with gaps between them, brows are separate chunky shapes too. Eyes open, irises looking straight ahead. One single head, large in the frame, flat even light, plain flat light grey background, no perspective, no glow. Seen exactly from his right side in strict profile, facing the right edge of the picture; the open gap between moustache and beard shows in the outline.'), '3_back': (0, '1024x1024', 'MODEL SHEET VIEW for a 3D modeller: ONLY THE HEAD of the old man of reference pictures 1 and 2, down to a short stump of neck, no shoulders, no body. Identical design: wide heavy face, big round red nose, deep bags under tired grumpy eyes, thick white brows, big white moustache, big wedge-shaped white beard coming to a point, scruffy white hair at the sides and back, high bald top. WITHOUT hat, WITHOUT goggles, WITHOUT cigar. MOUTH OPEN about one finger wide: a small, clear, dark opening right under the moustache and well above the beard, not wide and not deep, upper teeth just visible, a little tongue, thin lower lip. Moustache, lower lip and beard are clearly separate chunky shapes with gaps between them, brows are separate chunky shapes too. Eyes open, irises looking straight ahead. One single head, large in the frame, flat even light, plain flat light grey background, no perspective, no glow. Seen exactly FROM BEHIND: bald top, scruffy white hair, edges of the beard at the sides.')}
def go(k):
    p=OUT+k+'.jpg';ref,size,t=G[k];e=''
    if os.path.exists(p): return k,'there'
    t+=''+S
    for m in ('gpt-image-2.6-sunburst','gpt-image-2.6-sunburst','gpt-image-2'):
        c=['curl','-sS','--max-time','300','-H','Authorization: Bearer x']
        if 1: c+=['https://api.openai.com/v1/images/edits','--form-string','model='+m,'--form-string','prompt='+t,'--form-string','size='+size,'--form-string','quality=medium',*[y for q in REFS for y in ('-F','image[]=@'+q+';type=image/png')]]
        else: c+=['https://api.openai.com/v1/images/generations','-H','Content-Type: application/json','-d',json.dumps(dict(model=m,prompt=t,size=size,quality='medium',n=1))]
        r=subprocess.run(c,capture_output=True,text=True)
        try: d=base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json'])
        except Exception:
            e=(r.stdout+r.stderr)[:300]
            if 'safety' in e: return k,'REJECTED by the safety filter, left out'
            time.sleep(8);continue
        q=p+'.png';open(q,'wb').write(d);Image.open(q).convert('RGB').save(p,quality=88);os.remove(q);return k,m
    return k,'FAIL',e
if __name__=='__main__':
    with cf.ThreadPoolExecutor(11) as x:
        for r in x.map(go,G): print(r,flush=True)
