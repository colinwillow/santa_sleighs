"""THE GNOMES, little scoundrels (docs/GNOMES.md, Colin Dec 28). python3 docs/vision/gen_gnomes.py [name ...]"""
import base64,json,subprocess,io,sys,concurrent.futures as cf
from PIL import Image
P='images/feedback/push/';O=P+'gnomes/';N=P+'santa_ref/three_quarter.png';Z=P+'loading2/gnome_ref.jpg';Y=P+'look/yardstick.jpg';T=P+'truck/hunting_sheet.jpg'
C=" Our drawing style as in the references: hand-inked adult animated film, dark outlines, flat cel shading, snowy shabby late 1970s small town at night, dark teal, off-white snow, worn red, warm yellow light. The garden gnome looks like the reference: a small knee-high painted earthenware garden gnome, chipped, with a sly little grin. Santa exactly as in the reference, shirt sleeves, braces, red gloves, cigar, deadpan. One clear subject, instantly readable, dry humor. No writing anywhere."
G={
'd1_plunger':([N,Y],"Medium shot: Santa kneels in the snow behind a wall of sandbags and pushes the T-handle of an old wooden dynamite plunger box all the way down with both hands, eyes narrowed, looking ahead full of expectation. A black cable runs from the box away through the snow to the right. Nothing has happened."),
'd2_wire':([Z,Y],"Low close shot along the ground: the black cable in the snow is cut through, two frayed ends with a last spark. Right behind it stands a small garden gnome with huge garden shears in his hands, caught in the act, frozen stiff as if he were only a harmless ornament, looking sideways at us. Far behind him an old shed full of dynamite boxes, untouched."),
'd3_runs':([N,Z,Y],"Wide shot: the garden gnome runs away as fast as he can across the snow on tiny short legs, giant shears over his shoulder, laughing, small footprints behind him. In the foreground, seen from behind and big, Santa slowly stands up from the dynamite plunger, the pulled-off T-handle in his fist."),
'p1_truck':([T,Z,N],"Santa sits at the wheel of his old green truck and turns the key, annoyed. The truck stands on four piles of bricks, all wheels are gone. In the background four garden gnomes roll the four big wheels away down the snowy street."),
'p2_bar':([N,Z],"Santa at a dingy red bar lifts his milk glass to his mouth without looking, but a garden gnome sits on the counter with a long straw in it and has just sucked the glass empty, milk mustache, staring innocently ahead as if he were an ornament."),
'p3_lineup':([N,Z,Y],"Morning after: Santa opens his front door in his undershirt with a mug. In the snow in front of him stand eleven garden gnomes in a neat row, perfectly still, harmless. Every one of them wears or holds something that belongs to him: his hat, one of his boots, his belt, his goggles, a glove, a milk bottle, his cigar still burning.")}
def go(k):
    r,t=G[k];c=['curl','-s','-m','105','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x']
    for q,v in (('model','gpt-image-2.6-sunburst'),('size','1536x1024'),('quality','medium'),('prompt',t+C)): c+=['--form-string',q+'='+v]
    for n in r: c+=['-F','image[]=@'+n]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
with cf.ThreadPoolExecutor(6) as e:
    for r in e.map(go,sys.argv[1:] or list(G)): print(*r,flush=True)
