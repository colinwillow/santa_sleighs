"""The bored snowman with more character (Colin, Dec 26). Draws only what is missing. python3 docs/vision/gen_snowman.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/snowman/"
from PIL import Image
REFS=[]
for n,f in enumerate(("snowman/0_ours.jpg","vision2/5_street.jpg")):
    q="/tmp/op_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1024));i.save(q);REFS.append(q)
HERO=" Reference picture 1 is our bored snowman as he is now: keep what makes him: half-closed bored eyes with flat lids, long carrot nose, tiny straight mouth, dirty old snow, red scarf, red cap, adhesive bandages. Everything else may change. Reference picture 2 is our street and the drawing style."
S=""" STYLE: exactly the drawing style of the reference pictures: modern hand-drawn adult anime film still, flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green night, warm yellow windows, one hard teal rim light, mustard yellow and worn red the only strong colours. Dry humour, charming and a little eerie. A strong lopsided silhouette, not two clean balls. Tall upright picture, the whole figure from head to foot, standing in a small snowy front yard, clear of the edges. No text, no letters, no logo, no user interface."""
G={
'1_neighbor':(1,"1024x1536","The snowman as a grumpy old homeowner: three sagging, lopsided lumps of old snow that slump to one side like a tired man, a beer belly hanging over a rope belt, an open threadbare bathrobe, one bent garden rake as an arm with a coffee mug on it, the other arm a stick stuck in his hip, the carrot nose nibbled off and crooked, one coal button missing, a cigarette butt of a twig, dirty slush slippers."),
'2_patched':(1,"1024x1536","The snowman as somebody who has been repaired every winter for forty years: tall crooked stack of mismatched lumps, one side of the head melted and refilled with fresh white snow, held together by duct tape, bandages, a leather belt, a wooden splint and a bicycle inner tube, mismatched eyes, one a coal and one a bottle cap, still bored, a dented cooking pot over the cap, one arm a broken umbrella and the other an old television antenna, icicle stubble on his chin."),
'3_melting':(1,"1024x1536","The snowman standing much too close to a rusty air vent that blows warm air, half melted on that side and completely indifferent: his face has slid down on one side, the carrot droops, a huge soft belly spreads over a folding lawn chair in which he sits with legs of slush, stick arms resting on the armrests, a glass of milk with a straw, feet in a plastic paddling pool of his own melt water, scarf hanging wet."),
'4_monster':(1,"1024x1536","The same bored snowman shown twice in one picture, left and right of each other at the same size. Left: harmless, a slumping lopsided old snowman with a beer belly, open bathrobe, crooked carrot, rake arm. Right: the same one waking up as a monster: the belly has split open sideways into a huge mouth with icicle teeth and coal deep in the throat, long thin branch arms unfold from his back, the bathrobe is torn, he towers and leans forward, but his small face on top still looks exactly as bored as before."),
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
