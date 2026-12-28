"""A head for Roger the elf with real lids, brows and mouth, reference for Colin's model. First the front, then side and back FROM that front. python3 docs/vision/gen_rogerhead.py front | rest"""
import base64,json,subprocess,io,sys,concurrent.futures as cf
from PIL import Image
P='images/feedback/push/';O=P+'rogerhead/';R=P+'loading2/roger_ref.jpg'
H="MODEL SHEET VIEW for a 3D modeller: ONLY THE HEAD of our elf, down to a short stump of neck, no shoulders, no body. Identical design to the reference: old worn-out little elf, wide wrinkled face, huge drooping pink nose, long pointed ears standing out to the sides, thin scruffy white hair at the sides and back, bald wrinkled top, stubble, one crooked yellowish tooth. WITHOUT hat, WITHOUT pencil, nothing in his hair. "
F="EYES OPEN and looking straight ahead, both the same size: clearly round eyeballs sitting inside the sockets, a thick heavy upper eyelid as its own shape covering the top quarter of the iris, a lower lid, heavy bags below. EYEBROWS: two separate thick bushy chunky shapes lying on the forehead with a clear gap above the eyes. MOUTH OPEN about one and a half fingers wide in a relaxed tired way: a clear dark opening below the nose, upper teeth with the one crooked tooth, a little tongue, a separate lower lip; the nose does not cover the mouth. "
S="One single head, large in the frame, flat even light, plain flat light grey background, no perspective, no glow. Style: hand-drawn adult animated film, flat cel shading with hard-edged shadow shapes, thin black ink lines, the same colours as the reference. No text."
G={'1_front':([R],H+F+S+" Seen exactly from the front, perfectly symmetrical pose."),
'2_side':([O+'1_front.jpg',R],H+"The first picture shows this very head from the front, keep every shape, size, height and colour exactly. "+F+S+" Now seen exactly from the side in strict profile, his LEFT side, facing the LEFT edge of the picture. Nose tip, eyelid, open mouth, lower lip and chin show clearly in the outline, the ear points back."),
'3_back':([O+'1_front.jpg',R],H+"The first picture shows this very head from the front, keep size, ears and hair exactly. "+S+" Now seen exactly from BEHIND: only the back of the head, thin white hair, wrinkled neck, the backs of the two ears. No face visible."),
'4_faces':([O+'1_front.jpg',R],"Expression sheet, a grid of six heads (three beside three) of exactly the elf in the first picture, wearing his green cap from the second picture, each with a different face: 1 grumpy, lids half shut; 2 screaming in panic, mouth huge, eyes wide open but with a visible upper lid, brows high; 3 suspicious, one brow up, looking sideways; 4 asleep, lids shut, mouth hanging open; 5 sly crooked grin; 6 flat unimpressed stare. "+S.replace('One single head, large in the frame, ',''))}
def go(k):
    r,t=G[k];c=['curl','-s','-m','105','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x']
    for q,v in (('model','gpt-image-2.6-sunburst'),('size','1536x1024' if k[0]=='4' else '1024x1024'),('quality','medium'),('prompt',t)): c+=['--form-string',q+'='+v]
    for n in r: c+=['-F','image[]=@'+n]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=93);return k,'ok'
A=['1_front'] if sys.argv[1]=='front' else [k for k in G if k!='1_front']
with cf.ThreadPoolExecutor(3) as e:
    for r in e.map(go,A): print(*r,flush=True)
