"""The North Pole, the bar (docs/CLUB.md). Draws only what is missing. python3 docs/vision/gen_rival.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/rival/"
from PIL import Image
REFS=[]
for n,f in enumerate(("characters/1_santa.jpg","vision2/5_street.jpg","big/15_boxy_closed.jpg")):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
COV=" Dry deadpan comedy. Quiet palette, big calm surfaces. The neighbour: a trim, tanned, extremely well-groomed man of about sixty with perfect white teeth, a perfectly combed small white beard, a spotless pressed Santa suit with a shiny belt, an own design, no resemblance to any actor or existing character."
G={
'1_fence':(1,"1536x1024","Two houses side by side in the snowy street at night, a low fence between them, seen from the street. LEFT: our Santa's shabby dark house, one dead string of lights hanging from the gutter, an old car under a grey cover. RIGHT: the neighbour's perfect little house, every edge traced with neat warm white lights, a mirror-straight shovelled path, a proud award cup on a pedestal in the front yard, a row of nutcrackers in rank and file, a big handsome inflatable Santa. At the fence the two men stand facing each other, noses a foot apart: our tired big Santa in shirt and suspenders with a milk bottle, and the immaculate neighbour in his perfect suit with a clipboard, smiling. A thick heap of dirty ploughed snow lies exactly in front of the neighbour's driveway."+COV),
'2_sheet':(0,"1024x1536","CHARACTER SHEET, one single figure, whole body from head to boots, seen exactly from the front, relaxed A-pose, arms away from the body, gloved hands open and empty, mouth slightly open, plain flat light grey background: the neighbour in his spotless pressed Santa suit, snow-white fur, mirror-polished black boots and belt, whistle on a cord round his neck, a rosette first-prize ribbon on the chest, tilted neat cap, slim waist, broad shoulders with padding, chin up, unbearably friendly smile that does not reach the eyes. Large head, tiny features close together. No clipboard in this picture."+COV),
}
def go(k):
    p=OUT+k+'.jpg';ref,size,t=G[k];e=''
    if os.path.exists(p): return k,'there'
    t+=(HERO if ref else " Reference picture 2 is for the drawing style only. No snowman.")+S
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
