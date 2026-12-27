"""The minigun loading film in pieces, all after loading2/10_box_b.jpg (chosen Dec 27). Draws only what is missing. python3 docs/vision/gen_gunlayers2.py [names]"""
import os,sys,json,subprocess,base64,time,io,concurrent.futures as cf
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/loading2/gun/";REF=os.environ.get('TMP_REFS','/tmp/')+'gun_ref2.png'
Image.open(R+"images/feedback/push/loading2/10_box_b.jpg").convert('RGB').save(REF)
S=" Exactly the drawing style, light and colours of the reference picture: hand-drawn adult anime film, black ink lines, flat hard-edged shading, dirty teal night, warm orange fire light. No text, no letters."
C=" Only this, cut out, on a fully transparent background, nothing else, no ground, no glow around it."
B=" SANTA'S BODY exactly as in picture 1 and as in pictures 2 and 3 (the real character): a heavy box, enormous shoulders and chest, small head low between the shoulders, broad flat belly, short thick sturdy legs. Not round, not tall."
U="From picture 1 ONLY Santa's upper body from the belt up (belt with snowflake buckle and the two milk bottles included) with both arms and the gigantic brass minigun, same camera at belt height, same size, same bored half-closed eyes, red hat with goggles, cream beard, cream shirt with rolled-up sleeves, brown braces, red gloves with leather straps, cigar in the corner of his mouth, a short end of the ammunition belt going into the gun. No legs, no muzzle flash, no smoke, no loose cartridges, no toys. Both hands really grip the gun. "
P="1024x1536";W="1536x1024"
G={
'back2':(W,0,"Picture 1 WITHOUT Santa, without gun, ammunition belt, cartridges, toys and fire: only the empty snowy small-town street at night from the same camera height and tilt, dark crooked wooden houses with yellow windows on both sides, telegraph pole with lamp and snow on the left, wide night sky, wet dark road with slush running away in the middle, snow heaps at the sides. Extended to landscape format."),
'legs2':(P,1,"From picture 1 ONLY Santa's legs, seen from the front, from just under the belt down: wide red trousers with folds, white fur trim, two big heavy brown boots, legs apart, firmly planted. No belt, no upper body, no gun."),
'man_right':(P,1,U+"He swings the gun to the RIGHT: the barrel points diagonally to the lower right towards the lens, its ring of muzzles huge, exactly as in picture 1."),
'man_mid':(P,1,U+"The gun points almost straight AT THE LENS: the ring of muzzles gigantic and strongly foreshortened in front of his belly, his face, hat and beard fully visible above it."),
'man_left':(P,1,U+"Now his body is twisted the other way: the barrel points diagonally to the lower LEFT towards the lens, its ring of muzzles huge, his face looking to the left."),
'chain':(W,1,"ONLY one long loose ammunition belt of brass cartridges, like the big loop behind Santa in picture 1, stretched out as a gently waving horizontal band across the whole width, all cartridges the same size and evenly spaced."),
}
def go(k):
    size,cut,t=G[k];p=OUT+k+('.webp' if cut else '.jpg');e=''
    if os.path.exists(p): return k,'there'
    for m in ('gpt-image-2.6-sunburst','gpt-image-2'):
        c=['curl','-sS','--max-time','200','-H','Authorization: Bearer x','https://api.openai.com/v1/images/edits','--form-string','model='+m,'--form-string','prompt='+t+(B if k.startswith(('man','legs')) else '')+(C if cut else '')+S,'--form-string','size='+size,'--form-string','quality=medium','-F','image[]=@'+REF+';type=image/png']+[y for q in ('front','three_quarter') if k.startswith(('man','legs')) for y in ('-F','image[]=@'+R+'images/feedback/push/santa_ref/'+q+'.png;type=image/png')]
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
