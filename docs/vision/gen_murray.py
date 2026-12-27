"""Murray for the loading film, with the wide head of Colin's second drawing (layers/murray_colin.webp). Draws only what is missing. python3 docs/vision/gen_murray.py"""
import os,json,subprocess,base64,time,io,concurrent.futures as cf
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/loading2/layers/";T=os.environ.get('TMP_REFS','/tmp/')
REFS=[]
for n,f in enumerate(("loading2/layers/murray_colin.webp","characters/elf_views.jpg")):
    i=Image.open(R+"images/feedback/push/"+f).convert("RGBA");g=Image.new("RGB",i.size,(190,190,190));g.paste(i,(0,0),i);q=T+"mu_%d.png"%n;g.save(q);REFS.append(q)
W=" Exactly the elf of the two reference pictures, face and drawing style of picture 1: head much WIDER than high, like a squashed potato, wide jaw with stubble, huge round red nose, small tired eyes with purple bags, one tooth above and three below, long ragged ears far apart, olive pointed cap with a brass bell, pencil behind the ear, rust-red knitted sweater, olive overalls, striped socks, brown boots. Never a narrow or long face. Fine ink outlines, flat hand-drawn shading. Transparent background, nothing else in the picture, no text, no shadow on the ground."
G={'murray_scream':("1536x1024","The elf hangs on to an edge with both hands, head and hands placed exactly as in reference picture 1, seen from the front, but now he SCREAMS: mouth torn open as wide as his whole jaw, eyes popping, cap and hair blown back by the wind."),
'murray_air':("1536x1024","TWO separate drawings side by side with a wide gap between them. LEFT: the elf thrown up into the air, whole body, arms stretched up, legs kicking, screaming with his mouth wide open. RIGHT: the elf slapped down flat on his stomach, seen from the front, cheek squashed, arms spread wide to the sides, boots in the air behind him, dazed.")}
def go(k):
    p=OUT+k+'.webp';size,t=G[k];e=''
    if os.path.exists(p): return k,'there'
    for m in ('gpt-image-2.6-sunburst','gpt-image-2'):
        r=subprocess.run(['curl','-sS','--max-time','200','-H','Authorization: Bearer x','https://api.openai.com/v1/images/edits','--form-string','model='+m,'--form-string','prompt='+t+W,'--form-string','size='+size,'--form-string','quality=medium','--form-string','background=transparent','--form-string','output_format=png',*[y for q in REFS for y in ('-F','image[]=@'+q+';type=image/png')]],capture_output=True,text=True)
        try: d=base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json'])
        except Exception:
            e=(r.stdout+r.stderr)[:300]
            if 'safety' in e: return k,'REJECTED by the safety filter, left out'
            time.sleep(3);continue
        i=Image.open(io.BytesIO(d));i.save(p,quality=95);return k,m,i.mode,i.size,i.convert('RGBA').getchannel('A').getextrema()
    return k,'FAIL',e
if __name__=='__main__':
    for x in cf.ThreadPoolExecutor(2).map(go,G): print(x,flush=True)
