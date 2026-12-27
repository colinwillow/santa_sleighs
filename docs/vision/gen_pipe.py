"""What does he smoke? (Colin, Dec 27: "a pipe might be cooler"). python3 docs/vision/gen_pipe.py"""
import os,json,subprocess,base64,concurrent.futures as cf
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/pipe/"
q="/tmp/op_pipe.png";i=Image.open(R+"images/feedback/push/start/4_start.jpg").convert("RGB");w,h=i.size;i.crop((0,0,int(w*.314),h)).save(q)
S=" The reference picture is our game: keep this Santa exactly (heavy, white beard, goggles on the red hat, shirt, leather braces, red gloves) and its drawing style exactly: hand-drawn adult animated film, flat cel shading with hard-edged shadow shapes, thin even black ink lines of one width, paper grain, dark teal night, warm yellow and red light, one thin teal rim light. The smoke is flat and drawn too: two or three hard tones, light top, dark underside, one outline round the whole cloud, separate puffs of different size with gaps between them. Tired, unimpressed half-closed eyes, dry humour. No text, no letters, no borders."
G={
'1_cigar':"Portrait bust of Santa at a three-quarter angle, slightly from below, snowy small-town street behind him, a short fat cigar in the corner of his mouth, one fat puff and one long lazy stream of smoke.",
'2_corncob':"Portrait bust of Santa at a three-quarter angle, slightly from below, snowy small-town street behind him, a cheap battered CORNCOB PIPE with a slightly bent stem clenched in the corner of his mouth, embers glowing in the bowl, puffs rising from the bowl. In the background a bored snowman with a red scarf looks at him, offended, with an empty mouth: it was his pipe.",
'3_curved':"Portrait bust of Santa at a three-quarter angle, slightly from below, snowy small-town street behind him, a big heavy old CURVED WOODEN PIPE hanging down from his mouth over his beard, the stem mended with a strip of tape, dark burnt bowl with glowing embers, large slow puffs rising from the bowl.",
'5_bigcob':"Portrait bust of Santa at a three-quarter angle, slightly from below, snowy small-town street behind him, a comically OVERSIZED battered CORNCOB PIPE, the bowl a whole fat corn cob as big as his fist, scorched black at the rim, glowing embers, thick bent wooden stem mended with a strip of tape, clenched in the corner of his mouth and hanging heavily over his beard, large slow puffs rising from the bowl. In the background a bored snowman with a red scarf looks at him, offended, with an empty mouth: it was his pipe.",
'4_machine':"Portrait bust of Santa at a three-quarter angle, slightly from below, snowy small-town street behind him, a ridiculous home-made PIPE that he built himself in his garage: a curved brass pipe with a tiny tin chimney with a little hat on the bowl, a small pressure gauge and a tiny hand-turned bellows, puffing like a small steam engine.",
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
