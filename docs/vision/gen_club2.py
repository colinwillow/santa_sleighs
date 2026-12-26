"""The North Pole, the bar (docs/CLUB.md). Draws only what is missing. python3 docs/vision/gen_club2.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/club/"
from PIL import Image
REFS=[]
for n,f in enumerate(("characters/1_santa.jpg","vision2/5_street.jpg","club/11_lap_room.jpg","club/8_inside.jpg","club/12_dancers.jpg")):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our Santa: keep his design and proportions exactly. Reference picture 2 is our street with the bored snowman, the porch house with the television and the drawing style: keep these designs."
S=""" STYLE: exactly the drawing style of reference picture 2: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green shadows, sickly white tube light, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and eerie, cinematic staging. No text, no letters, no logo, no borders, no user interface."""
COV=" Broad comedy about a hopeless dive, family-friendly theatrical costumes, everybody covered and clearly over fifty, dignified and funny, not suggestive. Reference picture 3 shows our GLORIA sitting on his knee, in her long thick knitted sweater over dark red trousers: keep her and her clothes exactly. Reference picture 5 shows HOLLY (reindeer costume) and CAROL (gold bell dress): keep them and their clothes exactly. Reference picture 4 is the room as it is: keep its materials."
G={
'10_floor':(1,"1536x1024","The same bar as in reference picture 4, now a truly grimy small-town dance dive in full swing: low stained ceiling, sticky black floor, a long T-shaped catwalk stage with chasing bulbs, half of them dead, through the middle of the room, two striped candy-cane poles, red and violet light in thick smoke, a mirror ball wrapped with tape, worn vinyl armchairs with gaffer tape round the stage, tinsel curtain with bald patches. Three washed-up heavy variety dancers over sixty work the room with no enthusiasm at all: GLORIA in her long sweater on the catwalk, shaking her shoulders a little while looking at her wristwatch; HOLLY in the reindeer costume leaning on a pole eating a sandwich; CAROL in the gold bell dress standing before an armchair with her hand held out for money, blowing a bubble of gum. In a booth an announcer, a very small man with a huge toupee, speaks into a microphone much too big. The other guests are few: three old regulars far apart, one asleep. Santa sinks into an armchair at the stage, a glass of milk on his belly, face like stone."+COV),
'11_lap_room':(1,"1536x1024","The joke back room of the same dive: it looks exactly like a cheap department store visit-Santa corner from decades ago: a wobbly golden throne with peeling paint on a small red platform, cotton-wool snow, plywood candy canes, a velvet rope, a camera on a tripod, a dusty plastic reindeer with one ear. Santa sits heavily and wearily on the throne. GLORIA, like an oversized child visiting a department store, sits sideways on his knee in her thick knitted Christmas sweater, reading him a wish list of paper that rolls all the way across the floor, with reading glasses on her nose, completely matter-of-fact. His eyes are watering from her weight. The camera flash goes off."+COV),
'12_dancers':(1,"1536x1024","CHARACTER SHEET, plain flat light grey background, two single figures side by side, whole body, seen exactly from the front, relaxed A-pose, arms away from the body, hands open and empty, mouths slightly open, colleagues of GLORIA from reference picture 3 in the same bar, each at once recognizable by her silhouette. LEFT: HOLLY, about sixty, very tall, bony, long neck, huge hands, enormous dark hair full of tangled dead Christmas lights, a moth-eaten full-body reindeer show costume with a high collar and long sleeves, antlers, one broken, knitted leg warmers, slippers. RIGHT: CAROL, about seventy, tiny and almost perfectly round, white perm, very thick glasses, chewing gum, a stiff bell-shaped dress like a tree ornament of worn gold sequins from neck to knee, long sleeves, support stockings, a little drummer boy's cap. No Santa, no room in this picture."+COV),
}
def go(k):
    p=OUT+k+'.jpg';ref,size,t=G[k];e=''
    if os.path.exists(p): return k,'there'
    t+=(HERO if ref else " Reference picture 2 is for the drawing style only. No snowman.")+S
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
