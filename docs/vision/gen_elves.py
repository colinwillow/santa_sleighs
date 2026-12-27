"""The three laid-off elves: Murray, Bernie, Lenny (docs/ELF.md). Draws only what is missing. python3 docs/vision/gen_elves.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/elves/"
from PIL import Image
REFS=[]
for n,f in enumerate(("characters/elf_views.jpg","club/8_inside.jpg")):
    q="/tmp/claude-0/s/765018263269/scratchpad/el_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
G={
'1_trio':(0,'1536x1024','CHARACTER LINE-UP. Three very small, middle-aged, laid-off toy factory elves with huge ragged ears, all from the same factory but three completely different silhouettes. MURRAY, in the middle: exactly the elf from reference picture 1, short and pear-shaped, olive pointed cap with a bell, rust-red sweater, olive overalls, pencil behind the ear, huge red runny nose, bitter. BERNIE: the biggest and oldest, wide and round like a barrel, almost bald, thick white moustache, tiny round glasses, a mustard yellow knitted cap much too small for him, a brown work apron with tools in it, one hand on his aching back, kind and worn out. LENNY: a head taller than Murray and thin as a rake, long neck, long pointed nose, one gold tooth in a crooked grin, a dark teal cap pulled over one eye, an old brown jacket much too big with stolen toy parts sticking out of the pockets, shifty. All three standing side by side, whole bodies, seen from the front, mouths a little open, relaxed, opaque plain light grey background, even light.'),
'2_bar':(0,'1536x1024',"SCENE. Three very small, middle-aged, laid-off toy factory elves with huge ragged ears, all from the same factory but three completely different silhouettes. MURRAY, in the middle: exactly the elf from reference picture 1, short and pear-shaped, olive pointed cap with a bell, rust-red sweater, olive overalls, pencil behind the ear, huge red runny nose, bitter. BERNIE: the biggest and oldest, wide and round like a barrel, almost bald, thick white moustache, tiny round glasses, a mustard yellow knitted cap much too small for him, a brown work apron with tools in it, one hand on his aching back, kind and worn out. LENNY: a head taller than Murray and thin as a rake, long neck, long pointed nose, one gold tooth in a crooked grin, a dark teal cap pulled over one eye, an old brown jacket much too big with stolen toy parts sticking out of the pockets, shifty. The three sit squeezed together in the corner booth of the shabby bar from reference picture 2, their feet far above the floor, glasses of milk and a heap of empty milk bottles in front of them. Bernie tells a story nobody asked for, Lenny is secretly sliding Murray's glass over to himself, Murray stares into nothing. Warm red lamp above the table."),
'3_trouble':(0,'1536x1024','SCENE. Three very small, middle-aged, laid-off toy factory elves with huge ragged ears, all from the same factory but three completely different silhouettes. MURRAY, in the middle: exactly the elf from reference picture 1, short and pear-shaped, olive pointed cap with a bell, rust-red sweater, olive overalls, pencil behind the ear, huge red runny nose, bitter. BERNIE: the biggest and oldest, wide and round like a barrel, almost bald, thick white moustache, tiny round glasses, a mustard yellow knitted cap much too small for him, a brown work apron with tools in it, one hand on his aching back, kind and worn out. LENNY: a head taller than Murray and thin as a rake, long neck, long pointed nose, one gold tooth in a crooked grin, a dark teal cap pulled over one eye, an old brown jacket much too big with stolen toy parts sticking out of the pockets, shifty. Night, snowy small-town street. The three race straight past the camera, wide-angle lens, tilted camera, on a homemade contraption of a shopping cart, a vacuum cleaner motor and a toy factory conveyor belt spitting sparks and thick round puffs of smoke. Bernie steers and is terrified, Lenny stands on top laughing with his arms full of stolen garden gnomes, Murray hangs on at the back by one hand, screaming. Snow and toy parts flying.'),
}
def go(k):
    p=OUT+k+'.jpg';ref,size,t=G[k];e=''
    if os.path.exists(p): return k,'there'
    t+=''+S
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
