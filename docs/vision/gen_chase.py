"""THE TRUCK CHASE (docs/CHASE.md, Colin Dec 28). python3 docs/vision/gen_chase.py [name ...]"""
import base64,json,subprocess,io,sys,concurrent.futures as cf
from PIL import Image
P='images/feedback/push/';O=P+'chase/';N=P+'santa_ref/three_quarter.png';R=P+'loading2/roger_ref.jpg';T=P+'truck/hunting_sheet.jpg';Y=P+'look/yardstick.jpg'
C=" Our drawing style as in the references: hand-inked adult animated film, dark outlines, flat cel shading, dark teal night, off-white painted snow, worn red, warm yellow light. The green old truck, the red-gloved Santa in shirt sleeves and braces with cigar and the elf look exactly like the references. The monsters are broken wind-up toys of wood, tin and cloth, no living creatures, no blood. No writing, no user interface."
M="gigantic broken toys charge after the truck: a huge rusty tin wind-up tyrannosaur on wheels with a key in its back, a wooden nutcracker giant running on all fours, a gift box as big as a car on eight spider legs with a mouth full of teeth, a three-ball snowman monster rolling"
G={
'1_from_the_bed':([N,T,Y],'1536x1024',"Seen from the truck bed looking BACK over the tailgate, camera right behind Santa's shoulder: Santa stands wide-legged in the open truck bed and fires a big home-made minigun mounted on a post in the bed. On the winding snowy country road behind the truck, between dark pines, "+M+". Tracers, shell cases raining, the tyrannosaur's leg just bursts into tin plates and it starts to topple into the others. Red tail light glow on the snow. Enormous speed and depth."),
'2_upright':([N,T,Y],'1024x1536',"Upright phone picture of a video game: seen from behind and slightly above Santa, who stands large in the lower third in the open bed of the truck at a post-mounted home-made minigun, looking BACK over the tailgate. The winding snowy country road runs away from us up into the picture, and on it "+M+", the nearest jaws already almost at the tailgate, the farther ones coming out of the dark. Tracers, wooden and tin pieces flying toward us."),
'3_roger_drives':([R,T,N],'1536x1024',"View through the windshield INTO the truck cab from the hood: the elf Roger drives, standing on a stack of phone books to see over the wheel, hands clamped on the big steering wheel, mouth wide open screaming, eyes wide open but with heavy upper eyelids. Behind him through the small rear window: Santa's back at the minigun, muzzle flashes, and right behind the truck the open jaws of a gigantic rusty tin wind-up tyrannosaur."),
'4_legs':([N,T,Y],'1536x1024',"Low side view from the snowy ditch: the green truck races past from left to right, the elf at the wheel, Santa firing backwards from the bed. Behind it a giant wooden nutcracker has just had both legs shot off, falls face first onto the road and ploughs up a wave of snow, two other giant toys stumble over it and crash, wheels, springs and cogs fly. Behind them already the next ones.")}
def go(k):
    r,s,t=G[k];c=['curl','-s','-m','105','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x']
    for q,v in (('model','gpt-image-2.6-sunburst'),('size',s),('quality','medium'),('prompt',t+C)): c+=['--form-string',q+'='+v]
    for n in r: c+=['-F','image[]=@'+n]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
with cf.ThreadPoolExecutor(4) as e:
    for r in e.map(go,sys.argv[1:] or list(G)): print(*r,flush=True)
