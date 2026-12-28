"""Hand-drawn mouth shapes for Skip Merriweather (Colin, Dec 28: the opening teeth look like a nutcracker). Each is an edit of the same front picture of his real model, mouths/0_grin.png, so only the mouth differs. Draws only what is missing. python3 docs/vision/gen_skipmouths.py [names]"""
import os,json,subprocess,base64,sys,time,concurrent.futures as cf
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/skip/mouths/";REF=OUT+"0_grin.png"
A="Edit this picture. Keep EVERYTHING exactly as it is, same framing, same place of every line: hair, brows, eyes, nose, ears, beard, collar, colours, flat cel shading, thin ink lines. ONLY redraw the mouth and the lips and cheeks directly around it, in the same hand-drawn style. This is one frame of a set of mouth shapes for a talking cartoon character, a smug, overly cheerful salesman who smiles even while he speaks. New mouth: "
G={'1_mbp':"lips pressed together, closed, no teeth visible: one long, thin, smug closed smile line across the face with the corners pulled up, orange lips and skin where the teeth were.",
'2_ah':"saying AH: jaw dropped, big tall open mouth, still smiling at the corners, row of upper teeth at the top, dark red inside, pink tongue low at the bottom, only a hint of lower teeth.",
'3_eh':"saying EH: mouth half open, medium wide, upper teeth visible, narrow dark gap, tongue just visible, lower lip a soft curve, no lower teeth.",
'4_ee':"saying EE: wide stretched smile, upper and lower teeth both visible with a thin dark gap between them, narrower in height than before.",
'5_oh':"saying OH: a clearly narrower, rounded, tall oval opening in the middle of the face, lips forming a ring, dark inside, edge of the upper teeth just visible, cheeks smooth skin where the wide grin was.",
'6_oo':"saying OO: small puckered round lips pushed forward in the middle, tiny dark opening, no teeth, cheeks smooth skin where the wide grin was.",
'7_fv':"saying F: upper front teeth resting on the lower lip, which is tucked under them, mouth otherwise closed, corners still slightly up.",
'8_l':"saying L: mouth half open, tip of the pink tongue touching the back of the upper teeth, dark inside, no lower teeth."}
def go(k):
    p=OUT+k+'.png';e=''
    if os.path.exists(p): return k,'there'
    for m in ('gpt-image-2.6-sunburst','gpt-image-2.6-sunburst'):
        r=subprocess.run(['curl','-sS','--max-time','200','-H','Authorization: Bearer x','https://api.openai.com/v1/images/edits','--form-string','model='+m,'--form-string','prompt='+A+G[k],'--form-string','size=1024x1024','--form-string','quality=medium','-F','image[]=@'+REF+';type=image/png'],capture_output=True,text=True)
        try: d=base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json'])
        except Exception:
            e=(r.stdout+r.stderr)[:300]
            if 'safety' in e: return k,'REJECTED by the safety filter, left out'
            time.sleep(6);continue
        open(p,'wb').write(d);return k,m
    return k,'FAIL',e
if __name__=='__main__':
    with cf.ThreadPoolExecutor(4) as x:
        for r in x.map(go,sys.argv[1:] or G): print(r,flush=True)
