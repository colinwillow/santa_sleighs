"""Hand-drawn mouth shapes for Karen, edits of the front picture of Colin's real model, mouths/0_rest.png, so only the mouth differs (Colin, Dec 28: the flat mouths work for most characters). Draws only what is missing. python3 docs/vision/gen_karenmouths.py [names]"""
import os,json,subprocess,base64,sys,time,concurrent.futures as cf
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/karen/mouths/";REF=OUT+"0_rest.png"
A="Edit this picture. Keep EVERYTHING exactly as it is, same framing, same size, same place of every line: hair curlers, glasses, eyes, nose, wrinkles, earrings, neck, collar, colours, the outline of chin and jaw. ONLY redraw the small mouth between the tip of the nose and the chin, in the same hand-painted cartoon style with thin dark lines and the same dusty rose lipstick. The mouth stays between nose tip and chin and never touches either. This is one frame of a set of mouth shapes for a talking cartoon character: a bossy, sour, nagging neighbor whose mouth corners always pull down. New mouth: "
G={'1_mbp':"lips pressed tightly together into one thin, pinched, disapproving line, corners down.",
'2_ah':"saying AH while complaining: mouth wide open, tall and roughly trapezoid, wider at the bottom, corners down, row of upper teeth at the top, dark red inside, tongue low; about two and a half times as wide and four times as tall as the lips now.",
'3_eh':"saying EH: mouth half open, medium wide, corners down, upper teeth visible, narrow dark gap, tongue just visible.",
'4_ee':"saying EE: lips stretched wide in a sour grimace, upper and lower teeth both visible and nearly touching, thin dark gap.",
'5_oh':"saying OH: rounded tall oval opening with a ring of lipstick around it, dark inside, edge of the upper teeth just visible.",
'6_oo':"saying OO: tiny tightly puckered round lips with small wrinkles around them, tiny dark opening, no teeth.",
'7_fv':"saying F: upper front teeth resting on the tucked lower lip, corners down.",
'8_l':"saying L: mouth half open, tip of the pink tongue touching the back of the upper teeth, dark inside."}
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
