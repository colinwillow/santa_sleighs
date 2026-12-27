"""New loading pictures: action (Colin, Dec 27). python3 docs/vision/gen_loading2.py [names]"""
import os,sys,json,subprocess,base64,concurrent.futures as cf
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/loading2/"
q="/tmp/op_l2.png";i=Image.open(R+"images/feedback/push/start/4_start.jpg").convert("RGB");w,h=i.size;i.crop((0,0,int(w*.314),h)).save(q)
S=" The reference picture is our game: keep this Santa exactly (heavy, white beard, goggles on the red hat, cream shirt, brown leather braces, red gloves, red trousers, huge brown boots, short fat cigar) and its drawing style exactly: hand-drawn adult animated film, flat cel shading with hard-edged shadow shapes, thin even black ink lines of one width, no thick outlines round figures, paper grain, dark teal snowy night, strong warm light from one source, one thin teal rim light. EXTREME wide-angle fisheye perspective, tilted camera, things racing towards the lens, nothing parallel to the picture edge, nobody looking straight into the camera. The important things stay in the middle half of the height so that the picture can also be cropped sideways. Santa's face is bored and unimpressed while everything around him is insane. No sign, no text, no letters, no logo, no borders."
G={
'1_minigun':"Santa leans back into the recoil of a massive home-made brass and steel rotary cannon held at his hip, barrels stretching huge towards the lens, an enormous star-shaped orange and white muzzle flash lighting the whole street, brass shells flying. In front of him towers a giant broken wind-up toy monster, a cracked tin jack-in-the-box clown with a spring neck, being shot to pieces: springs, cogs, stuffing and candy canes flying everywhere.",
'2_car':"Santa drives his boxy old red muscle car off a snowy ramp straight at the lens, the front wheel and chrome grille huge in the foreground, home-made brass rocket boosters folded out of the rear blasting orange fire, one arm hanging lazily out of the window with the cigar. The small old elf in green cap beside him screams and holds on to the roof. Snow, sparks, a crushed picket fence and a flying garden gnome.",
'3_sleigh':"High above the sleeping snowy town at night: Santa stands at the levers of a ridiculous home-built rocket sleigh of wood, brass and riveted tin, seen from below and in front, its curved runner enormous in the foreground, one absurdly oversized rocket on a folding arm underneath roaring orange flame, presents tumbling out behind. The small old elf in green cap hangs on to the back of the sleigh by one hand, legs flying, screaming. A big moon, clouds, far below tiny yellow windows.",
'4_leap':"Santa in mid-air in a flying leap towards the lens, one gigantic boot sole and one gigantic red fist stretched towards us by the fisheye lens, cigar in his teeth, his patched sack whirling behind him like a flail, about to land on a crowd of small evil wind-up toys: tin soldiers, a cymbal bear, a wooden duck with teeth, seen from behind at the bottom edge, lit by a burning toy shop window.",
}
def go(k):
    p=OUT+k+'.jpg'
    if os.path.exists(p): return k,'there'
    r=subprocess.run(['curl','-sS','--max-time','170','-H','Authorization: Bearer x','https://api.openai.com/v1/images/edits','--form-string','model=gpt-image-2.6-sunburst','--form-string','prompt='+G[k]+S,'--form-string','size=1024x1536','--form-string','quality=medium','-F','image[]=@'+q+';type=image/png'],capture_output=True,text=True)
    try: d=base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json'])
    except Exception: return k,'FAIL',(r.stdout+r.stderr)[:250]
    open('/tmp/'+k+'.png','wb').write(d);Image.open('/tmp/'+k+'.png').convert('RGB').save(p,quality=88);return k,'ok'
if __name__=='__main__':
    with cf.ThreadPoolExecutor(4) as x:
        for r in x.map(go,sys.argv[1:] or G): print(r,flush=True)
