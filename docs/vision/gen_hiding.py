"""Murray hides whenever people come. python3 docs/vision/gen_hiding.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/hiding/';E='images/feedback/push/elves/1_trio.jpg';S='images/feedback/push/santa_ref/three_quarter.png';K='images/feedback/push/karen/d_scene.jpg'
C=" Hand-inked adult animated film look, dark outlines, flat cel shading, few muted colors, shabby snowy late-1970s small town in the evening, warm window light. The elf is Murray, the grumpy one of the three elves in the first reference picture who is standing in the middle or most clearly fed up; the same small adult elf, face and clothes in every picture. No writing, no letters, no numbers, no logos."
G={
'1_snowman':([E,S,K],"1536x1024","A front yard. The heavy boxy Santa of the second reference and the nosy neighbor woman of the third reference stand talking; she looks suspiciously past him at a snowman beside him. It is Murray in hiding: he has jumped into the snowman's body from behind, two tired elf eyes look out of the snow below the hat, his little boots stick out at the bottom, he holds the carrot in front of his own nose with one hand. Santa looks straight ahead as if nothing were wrong."),
'2_places':([E],"1536x1024","A sheet of six separate pictures in a grid of three by two, thin gaps between them, each shows Murray the elf hiding badly but in deadly earnest: 1. in a trash can, lid on his head, eyes in the gap. 2. standing rigid among four garden gnomes, same pose, hands folded, sweating. 3. in a mailbox, only the face in the open flap. 4. in a bale of straw of an outdoor nativity-style stable decoration, two boots sticking out. 5. head first in a pile of snow, only legs in the air. 6. hanging as an ornament in a decorated fir tree, holding a string of lights in his teeth.")}
def go(k):
    refs,z,p=G[k];c=['curl','-s','-m','100','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x','--form-string','model=gpt-image-2.6-sunburst','--form-string','size='+z,'--form-string','quality=medium']
    for r in refs: c+=['-F','image[]=@'+r]
    d=json.loads(subprocess.run(c+['--form-string','prompt='+p+C],capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=93);return k,'ok'
with cf.ThreadPoolExecutor(2) as e:
    for r in e.map(go,G): print(*r,flush=True)
