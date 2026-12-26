"""Karen, the neighbor who talks (docs/TASKS.md). Draws only what is missing. python3 docs/vision/gen_palm.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/characters/"
from PIL import Image
REFS=[]
for n,f in enumerate(('characters/glove_back.jpg', 'characters/glove_grips.jpg')):
    q="/tmp/pl_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
G={
'palm_1_hang':(0,"1024x1024",'Exactly the chunky red work glove with brown leather strap and gold buckle of the reference pictures (four fat fingers and one thumb), same ink drawing style, plain flat light grey background, no text. The hand PALMS a big round olive-gold Christmas ornament the size of a small basketball, with a metal cap and ring, the way a basketball player palms a ball one-handed: fingers spread wide like a fan, only slightly bent, lying along the curve of the ball, fingertips pressing past its widest line, thumb stretched far out to the opposite side lying on the surface, small gap under the hollow of the palm, nothing goes into the ball. The arm hangs down, the hand holds the ball from above, seen from the back of the hand.'),
'palm_2_side':(0,"1024x1024",'Exactly the chunky red work glove with brown leather strap and gold buckle of the reference pictures (four fat fingers and one thumb), same ink drawing style, plain flat light grey background, no text. The hand PALMS a big round olive-gold Christmas ornament the size of a small basketball, with a metal cap and ring, the way a basketball player palms a ball one-handed: fingers spread wide like a fan, only slightly bent, lying along the curve of the ball, fingertips pressing past its widest line, thumb stretched far out to the opposite side lying on the surface, small gap under the hollow of the palm, nothing goes into the ball. The arm hangs down, the hand holds the ball from above, seen exactly from the thumb side, so thumb and first finger are visible gripping opposite sides of the ball.'),
'palm_3_throw':(0,"1024x1024",'Exactly the chunky red work glove with brown leather strap and gold buckle of the reference pictures (four fat fingers and one thumb), same ink drawing style, plain flat light grey background, no text. The hand PALMS a big round olive-gold Christmas ornament the size of a small basketball, with a metal cap and ring, the way a basketball player palms a ball one-handed: fingers spread wide like a fan, only slightly bent, lying along the curve of the ball, fingertips pressing past its widest line, thumb stretched far out to the opposite side lying on the surface, small gap under the hollow of the palm, nothing goes into the ball. The arm is cocked back for a throw, hand behind the ball, seen from the side.'),
}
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
