"""REJECTED direction, kept as a record (Colin, Dec 28): not gross, dark humor. See docs/MORBID.md"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/morbid/';A='images/feedback/push/santa_ref/three_quarter.png';K='images/feedback/push/karen/b_tall.jpg';M='images/feedback/push/loading2/roger_ref.jpg'
C=" Hand-inked adult animated film look, dark outlines, flat cel shading, painterly snow and boards, few muted colors: pine green night, worn red, off-white snow, dirty teal, warm yellow light; the goo is the one bright color. Shabby snowy small town, late 1970s. Deadpan dark comedy: something absurd and gross happens and nobody is impressed. Original characters, no known brands. No text, no user interface."
G={
'1_gingerbread':([A],"Film still, medium shot: Santa from the reference picture leans on a fence at night and has just casually bitten the head off a living knee-high gingerbread man he holds in his glove like a snack; thick glowing red jam wells out of the neck and drips into the snow, the little body still waves its arms indignantly. Santa chews, bored, looking elsewhere, jam in his beard. At his feet four other gingerbread men stand frozen with wide icing eyes, one faints, one quietly offers him a glass of milk."+C),
'2_teddy':([A,M],"Film still: garage workbench under a warm lamp. A big cute worn teddy bear lies on it, belly unzipped, awake and perfectly relaxed, holding his own belly flap open with one paw and reading a magazine with the other. Inside are glistening plush organs: a beating squeaker heart, sausage-like intestines of striped scarf wool, a music box, pink cotton goo with strands. Santa from the first reference picture is up to the elbow in there searching, cigar in mouth, bored. The elf from the second reference picture holds a bucket and looks away, green in the face."+C),
'3_snowman':([K],"Film still, wide: a snowy front yard in the morning. The tall woman from the reference picture, coffee cup in hand, chats cheerfully over the fence with a friendly snowman whose head has been bitten half off by a cute round fluffy little rabbit with far too many teeth sitting on his shoulder and chewing; inside the snowman is layered like fruit ice with blue slush running out and a swimming goldfish in it. The snowman keeps smiling politely with half a face and lifts his hat. She has not noticed or does not care."+C),
'4_eggs':([A],"Film still: Santa from the reference picture in rubber boots stands in a dark cellar in front of a huge, adorable, sleepy wind-up toy hen the size of a car, with button eyes, that has just laid a pulsating translucent green slimy egg; in the egg one sees a tiny toy soldier curled up asleep sucking his thumb. Dozens of such glowing eggs hang from the beams with strings of slime. Santa cracks one into a frying pan on a small camping stove, bored, cigar; a tiny soldier slides out with the egg white and salutes."+C)}
def go(k):
    R,p=G[k];c=['curl','-s','-m','88','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x']
    for q,v in (('model','gpt-image-2.6-sunburst'),('size','1536x1024'),('quality','medium'),('prompt',p)): c+=['--form-string',q+'='+v]
    for r in R: c+=['-F','image[]=@'+r]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
with cf.ThreadPoolExecutor(4) as e:
    for r in e.map(go,G): print(*r,flush=True)
