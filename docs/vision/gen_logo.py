"""Logo and loading screen drafts for SILENT NIGHT SHIFT (docs/VISION.md, The name). Draws only what is missing. python3 docs/vision/gen_logo.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/logo/"
from PIL import Image
REFS=[]
for n,f in enumerate(("characters/1_santa.jpg","vision2/5_street.jpg")):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. The ONLY text anywhere in the picture is the title, spelled exactly SILENT NIGHT SHIFT, three words, clearly legible; no other letters, no subtitle, no signature, no borders."""
G={
'logo_1_motel':(0,"1536x1024","Game logo: a big old roadside motel sign made of neon tubes, seen from slightly below against the dark teal night sky, falling snow, snow lying on its top edge. Spelled exactly: SILENT NIGHT SHIFT. SILENT and SHIFT in warm red neon tubes, NIGHT larger in warm yellow neon; the letter G in NIGHT is burnt out, only its dark grey glass tube is visible but still readable, with a tiny spark. Rusty metal frame, loose cables, icicles, a neon crescent moon wearing a red Christmas hat."),
'logo_2_shop':(0,"1536x1024","Game logo: hand-bent neon lettering mounted on a wooden workshop board with snow on it, the three words stacked and slightly crooked. Spelled exactly: SILENT NIGHT SHIFT. Chunky vintage factory lettering, the I in SHIFT is a glass milk bottle half full of milk, one letter hangs loose from a single screw, behind the words a big brass wind-up key and a time clock dial. Worn red, mustard yellow and cream only."),
'logo_3_simple':(0,"1536x1024","Game logo, clean and iconic, readable when very small: three words stacked in heavy condensed hand-drawn cream capital letters with thick black ink outline and a layer of snow on top of each word, on flat dark teal. Spelled exactly: SILENT NIGHT SHIFT. The word NIGHT glows as yellow neon with its last letter T flickering dark. A tired half-closed cartoon eye with a dark bag sits inside the letter G. Nothing else."),
'load_1_street':(1,"1024x1536","Tall phone loading screen. Upper third: a huge crooked neon sign hanging from power cables over the empty snowy street, one letter dark. Spelled exactly: SILENT NIGHT SHIFT. Below it the street from reference 2 in tall format, seen from low down; tiny Santa from behind trudges away dragging his sack, which leaves a long groove in the snow coming towards us. The bored snowman watches him. The bottom fifth is calm dark road."),
'load_2_clock':(1,"1024x1536","Tall phone loading screen. Santa stands slumped in front of a giant rusty clockwork time clock on a factory wall, about to punch in for work with a gingerbread man as his time card, a bottle of milk in the other hand, staring at us with total lack of enthusiasm. Above the clock the neon sign, one letter dark. Spelled exactly: SILENT NIGHT SHIFT. A long glass milk pipe runs across the bottom, half filled with milk, as the progress bar."),
'load_3_bench':(1,"1024x1536","Tall phone loading screen. Santa sits asleep, mouth open, on a snowy bus stop bench under a buzzing tube light, sack beside him, empty milk bottles in the snow; on the other end of the bench sits, upright and much too close, the bored patched snowman staring at him. Above the shelter roof a big neon sign, one letter dark. Spelled exactly: SILENT NIGHT SHIFT. The bottom fifth is calm snow with a row of ten milk bottles, six full and four empty, as the progress bar."),
}
def go(k):
    p=OUT+k+'.jpg';ref,size,t=G[k];e=''
    if os.path.exists(p): return k,'there'
    t+=(HERO if ref else " Reference picture 2 shows our snowman and the drawing style.")+S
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
