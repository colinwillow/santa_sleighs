"""The scissor arm in the garage gets a real wrist (Colin, Dec 26). Draws only what is missing. python3 docs/vision/gen_arm.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/garage/"
from PIL import Image
REFS=[]
for n,f in enumerate(("garage/arm_2.jpg","garage/arm_1.jpg")):
    q="/tmp/arm_ref%d.png"%n;i=Image.open(R+"images/feedback/push/"+f).convert("RGB");i.thumbnail((1024,1400));i.save(q);REFS.append(q)
HERO=" The reference pictures are our game: a home-built scissor arm hangs from a trolley on the ceiling beams of an old garage and feeds cookies. Its lower end is unfinished: the tongs with the cookie float in the air below the last slats. Design that lower end properly. Keep the red and brass slats, the green trolley and the garage."
S=""" STYLE: exactly the drawing style of the reference pictures: flat cel shading with hard-edged shadow shapes, thin black ink lines, paper grain, dirty teal-green night, warm lamp light, worn red and brass. Everything built at home from household junk by a stubborn old inventor, and mechanically believable: every part is visibly bolted, pinned or clamped to the next one, nothing floats. No people. No text, no letters, no logo, no user interface."""
G={
'arm_a_wrist':(1,"1024x1536","Close view of the lower third of the scissor arm. The last two slats are pinned to a small brass yoke. Under it a wrist made from an old hand drill: a crank gear and a small bevel gear turn a round turntable, below it a hinge with a wing nut and a bicycle brake cable that tilts the hand. The hand is a pair of kitchen salad tongs closed by a spring, holding a round cookie by its edge. A little electric motor from a mixer is strapped on with a hose clamp."),
'arm_b_bend':(1,"1024x1536","The whole scissor arm from the trolley to the hand, and it bends: the lattice hangs in a soft curve like a neck, because a steel cable runs through small pulleys at the crossing pins along one side and pulls it round. At the lower end a brass yoke, a turning wrist and a pair of salad tongs that present a cookie sideways. The curve reads clearly as a silhouette against the wall."),
'arm_c_lamp':(1,"1024x1536","Close view of the lower end of the scissor arm. The last slats end in a cross bar. On it hangs the jointed elbow of an old desk lamp with two springs, then a ball joint made of a doorknob, then a hand made of three bent dinner forks that hold a round cookie. A short curly telephone cord runs from the trolley down to the hand."),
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
