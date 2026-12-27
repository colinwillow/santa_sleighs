"""Illustrated smoke as flip-book sheets (Colin, Dec 27: "generating a few different illustrated smoke, sprite sheets"). python3 docs/vision/gen_smoke.py"""
import os,json,subprocess,base64,concurrent.futures as cf
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/smoke/"
q="/tmp/op_smoke.png";i=Image.open(R+"images/feedback/push/start/4_start.jpg").convert("RGB");w,h=i.size;i.crop((0,0,int(w*.314),h)).save(q)
S=" The reference picture is only for the drawing style and the colours of our game: hand-drawn adult animated film, dark teal night. Draw NO person, NO cigar, NO street: only smoke. This is an animation SPRITE SHEET: exactly 4 columns and 4 rows, 16 equal square cells, one frame of the same single puff of smoke in each cell, read left to right, top to bottom, the puff centred in its cell with clear empty space around it, never touching the cell's edge, no lines between cells. The puff is born small and dense in frame 1, swells and rolls inwards, is largest in frames 7 to 9, then opens up, breaks into a few round pieces, and is only two or three tiny round dots in frame 16. Pure flat solid black background everywhere. Pale blue-grey smoke. NO outline, NO long thin wisps, no text, no numbers."
G={
'1_globes':"Smoke made of smooth round globes of different size, like a bunch of soft balls. Every globe has one flat light tone and one flat darker tone on its lower side, the border between the two is a clean ROUND crescent that follows the globe. Two tones only.",
'2_billow':"Thick billowing cartoon smoke with a soft cauliflower edge, painted by hand with a gouache brush: three close, quiet tones, round brush-shaped shadows inside the lumps, warm grey in the shade.",
'3_curls':"Stylized drawn smoke in the manner of old hand-drawn effects animation: bold round curls and spirals rolling into each other, two flat tones, curved shapes everywhere, chunky and fat.",
}
def go(k):
    p=OUT+k+'.jpg'
    if os.path.exists(p): return k,'there'
    r=subprocess.run(['curl','-sS','--max-time','100','-H','Authorization: Bearer x','https://api.openai.com/v1/images/edits','--form-string','model=gpt-image-2.6-sunburst','--form-string','prompt='+G[k]+S,'--form-string','size=1024x1024','--form-string','quality=medium','-F','image[]=@'+q+';type=image/png'],capture_output=True,text=True)
    try: d=base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json'])
    except Exception: return k,'FAIL',(r.stdout+r.stderr)[:250]
    open('/tmp/'+k+'.png','wb').write(d);Image.open('/tmp/'+k+'.png').convert('RGB').save(p,quality=88);return k,'ok'
if __name__=='__main__':
    with cf.ThreadPoolExecutor(4) as x:
        for r in x.map(go,G): print(r,flush=True)
