"""Three-beat gags, pictures for the drawn films (docs/GAGS.md). python3 docs/vision/gen_gags.py <name part> ..."""
import base64,json,subprocess,io,sys,glob,concurrent.futures as cf
from PIL import Image
P='images/feedback/push/';O=P+'gags/'
N=P+'santa_ref/three_quarter.png';R=P+'loading2/roger_ref.jpg';K=P+'karen/b_tall.jpg';Y=P+'naughty/2_the_owner.jpg';W=sorted(glob.glob(P+'walter/ref/*.jpg'))[0]
C=" The reference pictures show exactly how our characters look and our drawing style: hand-inked adult animated film, dark outlines, flat cel shading, snowy shabby late 1970s small town at night, dark teal, off-white snow, worn red, warm yellow light. Simple, instantly readable composition with ONE clear subject, big in the picture, dark calm background, one warm light on what matters. Dry deadpan humor. Nobody is hurt, no blood. No writing anywhere, no captions, no logos."
G={
'r1':([R,Y],"Medium shot: the elf Roger is strapped with old belts and silver tape to a rusty home-made rocket standing upright in a snowy backyard, a kitchen colander on his head as a helmet. He looks sideways out of the picture to the right, worried and suspicious."),
'r2':([N,Y],"Medium shot: Santa stands in the snowy backyard with one hand on a big rusty lever on a wooden post, cigar in his mouth, looking completely bored and unmoved straight ahead. Behind him a cable runs through the snow."),
'r3':([N,R,Y],"Wide shot of the same snowy backyard: the rocket is gone. A thick white smoke column goes straight up out of the picture. On the scorched launch stand only two small empty brown elf boots are left standing, smoking. Santa stands beside it with his hand still on the lever, not looking up."),
'k1':([K,Y],"Medium shot: the tall thin neighbor woman with pink hair curlers, huge round glasses and yellow coat, her small grey dog on her arm, coffee mug in her hand, stands in the snow and looks past us to the left at something big, one eyebrow raised, mouth slightly open."),
'k2':([Y],"Low wide shot: the gigantic red and gold boot of a skyscraper-sized wooden toy nutcracker stands on a completely flattened small beige station wagon in a snowy street. One hubcap has rolled away. One headlight still glows weakly. Only the boot and the start of the leg are in the picture."),
'k3':([N,Y],"Medium close-up: Santa in shirt sleeves and leather braces standing in the snowy street with a glass milk bottle in his hand, cigar in his mouth, looking to the right with a completely blank, unapologetic face. Behind him, out of focus, the giant red toy boot."),
'p1':([Y],"Close-up: the same grown man in striped pajamas as in the reference sits in the snow, hair standing up, face black with soot, smoke rising behind him, pointing one finger up, furious and pleading at the same time, shouting. Behind him glow the remains of his house, out of focus."),
'p2':([N,Y],"Medium close-up from slightly below: Santa stands with a clipboard held close to his face, reading, pencil stub behind his ear, cigar in his mouth, eyelids half down, unmoved. Orange firelight from the side. We see only the back of the clipboard."),
'w1':([W,Y],"Medium shot: the angry skinny old man from the first reference, in his mustard yellow bathrobe, on his shabby porch, shaking his fist and yelling to the right. One yellow porch lamp."),
'w2':([N,Y],"Medium shot: Santa stands in the snow in front of a porch and turns back the pages of an incredibly thick old bundle of paper on a clipboard, the lower pages yellowed and brittle, dust and a moth coming out. He reads it with a completely blank face, cigar in his mouth. The writing on the pages is not visible.")}
def go(k):
    r,t=G[k];c=['curl','-s','-m','100','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x']
    for q,v in (('model','gpt-image-2.6-sunburst'),('size','1536x1024'),('quality','medium'),('prompt',t+C)): c+=['--form-string',q+'='+v]
    for n in r: c+=['-F','image[]=@'+n]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
A=[k for k in G if any(k.startswith(a) for a in sys.argv[1:])]
with cf.ThreadPoolExecutor(3) as e:
    for r in e.map(go,A): print(*r,flush=True)
