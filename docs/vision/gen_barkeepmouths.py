"""Hand-drawn mouth shapes for the barkeep of the North Pole, edits of the front picture of Colin's own model (mouths/0_rest.png). Draws only what is missing. python3 docs/vision/gen_barkeepmouths.py [names]"""
import os,json,subprocess,base64,sys,time,concurrent.futures as cf
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/bartender/mouths/";REF=OUT+"0_rest.png"
A="Edit this picture. Keep EVERYTHING exactly as it is, same framing, same place of every line: bald head, brows, eyes, red nose, ears, folds in the cheeks, stubble, jaw outline and width, shirt, straps, colours, flat cel shading, thin ink lines. ONLY redraw the mouth and the lips directly around it, in the same hand-drawn style, in the same place, not wider than now. Old mouth line gone, clean skin and stubble there. This is one frame of a set of mouth shapes for a talking cartoon character, a grumpy bartender who barely opens his mouth; the corners stay turned down in every frame, he never smiles. Teeth yellowish and simple, one drawn row. New mouth: "
G={'1_mbp':"lips pressed together, closed: one long flat sour line, corners down, lower lip pushed up a little.",
'2_ah':"saying AH: mouth open, medium height, flat upper teeth at the top, dark red inside, dull tongue low at the bottom, corners down.",
'3_eh':"saying EH: mouth slightly open, a narrow dark gap, edge of the upper teeth visible, corners down.",
'4_ee':"saying EE: wide and narrow, upper and lower teeth both visible with a thin dark gap between them, corners down, like a growl.",
'5_oh':"saying OH: a narrower rounded opening in the middle, dark inside, edge of the upper teeth just visible, heavy lower lip.",
'6_oo':"saying OO: small pushed forward lips in the middle, tiny dark opening, no teeth.",
'7_fv':"saying F: upper front teeth resting on the lower lip, mouth otherwise closed, corners down.",
'8_l':"saying L: mouth slightly open, tip of the tongue touching the back of the upper teeth, dark inside, no lower teeth, corners down."}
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
