"""The upright loading screen (Colin, Dec 26). Draws only what is missing. python3 docs/vision/gen_loading.py"""
# COLIN'S CHOICE (Dec 26): 1 (bus stop) and 4 (dragging the sack) are the two to build first: "easy, normal, good bases, and we could add weird little character to them."
# 2 (chimney) and 5 (rocket) later: loading pictures may change with the stage of the game, but must not show anything the player hasn't met yet. 3 (roof) is out.
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/loading/"
from PIL import Image
REFS=[]
for n,f in enumerate(("loading/0_ours.jpg","vision2/5_street.jpg")):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 shows our Santa (red cap with brass goggles, huge white beard, rolled-up white shirt, brown suspenders, cigar, half-closed eyes) and our elf Roger (olive green cap, enormous nose, one raised eyebrow, big ears, a pencil behind the ear, small): keep both designs and faces exactly. Reference picture 2 is our street and the drawing style."
S=""" STYLE: exactly the drawing style of the reference pictures: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green night, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and a little eerie. A title picture made for a tall upright phone: one strong clear shape that reads at a glance, big quiet areas of sky or snow, faces and sign clear of the top and bottom edges. The only lettering anywhere is the sign. No user interface, no borders."""
SIGN=" a big old bent-tube neon sign on a rusty frame with snow on top, three stacked words, spelled exactly SILENT / NIGHT / SHIFT, glowing warm red and pale yellow, the letter F in SHIFT is dark and dead, one tube sparks"
G={
'1_bench':(1,"1024x1536","Santa and Roger sit side by side on a much too small bus stop bench on an empty snowy street at night, waiting, seen straight from the front, both completely bored, looking at the viewer. Santa takes up nearly all of the bench and holds a milk bottle in a paper bag, Roger is squeezed against the edge with his feet dangling. The bulging sack lies beside them, something inside it is pushing against the cloth. High above them, filling the upper third, hangs"+SIGN+". Its light falls on the snow and on their caps."),
'2_chimney':(1,"1024x1536","A tall cutaway drawing: a cross-section straight through a narrow brick chimney that runs from the top to the bottom of the picture. Santa is stuck in the middle of the chimney, his belly squeezed fat against the bricks, arms up, cigar in his mouth, eyes half closed, annoyed. Above him Roger lies on the snowy chimney top against the night sky and pushes him down with a broom. At the bottom the warm living room with a fireplace, stockings and a sleeping cat. On both sides of the chimney dark wall with old wiring, pipes and a mouse. On the roof at the very top stands, clearly readable,"+SIGN+"."),
'3_roof':(1,"1024x1536","Santa and Roger sit on the ridge of a snowy crooked roof at night, seen from behind and slightly below at three quarters, legs hanging, sharing a bottle of milk, heads turned back over their shoulders to the viewer with tired suspicious looks. Beside them the battered old red rocket sleigh is parked half across the chimney. Below them the small snowy town with yellow windows and one street where dozens of tiny pairs of yellow eyes glow in the dark. A big pale moon behind them, and on the neighbouring roof, large,"+SIGN+"."),
'4_street':(1,"1024x1536","A narrow snowy small-town street at night in tall format. Overhead, filling the upper half,"+SIGN+". Under it, in the lower third and quite large, Santa walks toward the viewer, slouching, dragging a huge heavy sack through the wet snow behind him, milk bottle in his hand; Roger trudges beside him with his hands in his pockets. Behind them, unnoticed, dozens of small evil toys with glowing yellow eyes peek out from behind trash cans, fences and a parked car. The neon light mirrors in the slush at the viewer's feet."),
'5_sleigh':(1,"1024x1536","The battered old red rocket sleigh flies steeply upward out of the snowy town at night, tall format, seen from the front and above: Santa and Roger large in the upper middle, faces clear and close together, Santa bored with one hand on a lever, Roger screaming and holding on to his cap. The short curved red nose of the sleigh with one round headlight is below them and small, under it an absurdly huge rocket on folding mechanical arms with a long flame, wrapped presents fall out behind, far below the tiny town with yellow windows. In the sky above them, large,"+SIGN+", hanging from two ropes on the sleigh's own frame."),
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
