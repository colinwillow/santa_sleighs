"""Storyboard: the hats (Colin, Dec 28). python3 docs/vision/gen_hats.py [numbers]"""
import base64,json,subprocess,io,sys,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/hats/';A='images/feedback/push/santa_ref/three_quarter.png';M='images/feedback/push/loading2/roger_ref.jpg';P='images/feedback/push/garage/arm_1.jpg'
C=" The elf looks exactly like the reference picture of the elf: old, tired, big nose, long ears, green hat, red checked shirt, green overalls. The place is the garage from the reference picture of the garage: dark teal plank walls, wooden workbench, shelves with cans and tools, warm work lamp; take only the room, not its buttons. Hand-inked adult animated film look, ink outlines, flat cel shading with painterly brush strokes, few muted colors, one warm lamp in the dark. Quiet, dry, dark humor, no exaggerated faces. Film still, wide format. No subtitles, no user interface."
G={
'1':([M,P,A],"WIDE. The elf stands on a crate at the workbench on the right and rummages in an open drawer full of screws, screws spill over the edge. In the background on the left Santa from the reference picture lies on his back under an old rusty sleigh on blocks, only belly, legs and boots stick out, a wrench beside him, cigar smoke rises from below."+C),
'2':([M,P],"MEDIUM, from the side. The elf has just pulled open the next wooden drawer with one hand and stops in mid movement, looks down into it. The lamp lights his face from above. We do not yet see what is inside, only a bit of green felt at the edge."+C),
'3':([M,P],"CLOSE, over the elf's shoulder straight down into the drawer: it is full of small pointed green felt hats just like his own, neatly folded in tidy rows like laundry. His hand lifts the front one and turns back the brim: a small white cloth label is sewn in with the number 46. On the labels beneath one reads 45 and 44. One hat is slightly singed, one has a neat bite missing. The only writing in the picture are these numbers."+C),
'4':([M,P],"CLOSE on the elf from the front, chest up, bald head with a few hairs, he has slowly taken off his own green hat and holds it with both hands, turned inside out in front of him, so that we see the small white cloth label with the number 47. He looks at it, completely still, only his eyes are a bit wider. Behind him out of focus the open drawer. The only writing is the number 47."+C),
'5':([M,P,A],"MEDIUM WIDE. In front on the right the elf with bare head, hat in one hand, holds up a second green hat in the other and looks towards the left. On the left Santa from the reference picture has rolled out halfway from under the rusty sleigh, lying on his back on a mechanic's board, wrench in hand, cigar, oil on his cheek; he does not look at the elf but at a bolt he holds up to the light."+C),
'6':([M,P,A],"MEDIUM. Santa's heavy brown boot at the end of his stretched leg pushes the drawer shut from below while he goes on lying under the sleigh. The elf stands beside it, has put his hat back on, much deeper than before down to his eyes, holding its edge with both hands, and looks straight ahead at nothing."+C)}
def go(k):
    R,p=G[k];c=['curl','-s','-m','95','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x']
    for q,v in (('model','gpt-image-2.6-sunburst'),('size','1536x1024'),('quality','medium'),('prompt',p)): c+=['--form-string',q+'='+v]
    for r in R: c+=['-F','image[]=@'+r]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
if __name__=='__main__':
    with cf.ThreadPoolExecutor(3) as e:
        for r in e.map(go,sys.argv[1:] or list(G)): print(*r,flush=True)
