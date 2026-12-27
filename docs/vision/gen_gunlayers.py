"""The minigun loading film in pieces, all after loading2/5_sweep_a.jpg. Draws only what is missing. python3 docs/vision/gen_gunlayers.py [names]"""
import os,sys,json,subprocess,base64,time,io,concurrent.futures as cf
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/loading2/gun/";REF=os.environ.get('TMP_REFS','/tmp/')+'gun_ref.png'
Image.open(R+"images/feedback/push/loading2/5_sweep_a.jpg").convert('RGB').save(REF)
S=" Exactly the drawing style, light and colours of the reference picture: hand-drawn adult anime film, black ink lines, flat hard-edged shading, dirty teal night, warm orange fire light. No text, no letters."
C=" Only this, cut out, on a fully transparent background, nothing else, no ground, no glow around it."
U="From the reference picture ONLY Santa's upper body from the belt up with both arms and the huge brass minigun, same extreme low wide-angle view from below, same bored face, red hat with goggles, white beard, cream shirt, brown braces, red gloves, cigar in the corner of his mouth, the end of the ammunition belt going into the gun. No legs, no muzzle flash, no smoke, no loose cartridges. He holds the gun at hip height with both hands, "
P="1024x1536";W="1536x1024"
G={
'back':(W,0,"The reference picture WITHOUT Santa, without gun, boots, cartridges, toys and fire: only the empty snowy small-town street at night in the same extreme low, tilted wide-angle view, dark wooden houses with yellow windows leaning in from both sides, snowy telegraph pole with the lamp on the left, wide night sky with a few clouds, wet dark road running away in the middle. Extended to landscape format."),
'legs':(P,1,"From the reference picture ONLY Santa's legs from the belt down: two gigantic brown boots close to the lens left and right, white fur trim, red trousers with folds, belt, legs wide apart, same extreme low wide-angle view. No upper body, no gun."),
'up_right':(P,1,U+"the barrel pointing to the RIGHT and slightly up, as in the reference picture."),
'up_mid':(P,1,U+"the barrel pointing almost straight AT THE CAMERA, the ring of muzzles huge and strongly foreshortened a little below his face, his head and hat still fully visible above it."),
'up_left':(P,1,U+"now with his body twisted the other way, the barrel pointing to the LEFT and slightly up."),
'flash':(W,1,"SHEET of six separate muzzle flashes with wide gaps, two rows of three: jagged star-shaped bursts, white-yellow core, orange, dark red tips. Upper row seen from the side, shooting to the right, three different shapes. Lower row seen from the front, round stars, three different shapes."),
'toys':(W,1,"SHEET of six separate evil wind-up toys with wide gaps, two rows of three, each whole and unbroken, leaping at the viewer: clown jack-in-the-box with fangs, rabbit with yellow eyes, tin soldier, bear with cymbals, rocking horse, spinning top with teeth. All with brass wind-up keys."),
'bits':(W,1,"SHEET of about eighteen separate broken toy parts and three brass cartridges with wide gaps between all: brass keys, springs, gear wheels, a rabbit's head, a tin arm, a doll's leg, a horse's head, half a spinning top, teeth, wooden splinters, a cymbal."),
}
def go(k):
    size,cut,t=G[k];p=OUT+k+('.webp' if cut else '.jpg');e=''
    if os.path.exists(p): return k,'there'
    for m in ('gpt-image-2.6-sunburst','gpt-image-2'):
        c=['curl','-sS','--max-time','200','-H','Authorization: Bearer x','https://api.openai.com/v1/images/edits','--form-string','model='+m,'--form-string','prompt='+t+(C if cut else '')+S,'--form-string','size='+size,'--form-string','quality=medium','-F','image[]=@'+REF+';type=image/png']
        if cut: c+=['--form-string','background=transparent','--form-string','output_format=png']
        r=subprocess.run(c,capture_output=True,text=True)
        try: i=Image.open(io.BytesIO(base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json'])))
        except Exception:
            e=(r.stdout+r.stderr)[:300]
            if 'safety' in e: return k,'REJECTED by the safety filter, left out'
            time.sleep(3);continue
        (i if cut else i.convert('RGB')).save(p,quality=94);return k,m,i.mode,i.size
    return k,'FAIL',e
if __name__=='__main__':
    for x in cf.ThreadPoolExecutor(4).map(go,sys.argv[1:] or G): print(x,flush=True)
