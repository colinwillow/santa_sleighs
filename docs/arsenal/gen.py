import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../images/feedback/push/arsenal/");os.makedirs(OUT,exist_ok=True)
import json,subprocess,base64,concurrent.futures as cf,sys
STYLE=("Game weapon concept sheet, one weapon shown three times in a row from the side on a plain pale lavender background: left FOLDED (compact, carried), middle UNFOLDING (panels sliding, parts swinging out, mechanical joints clearly visible), right FULLY OPEN AND FIRING with a huge exaggerated effect. "
"Hand-painted stylized game art with bold dark ink outlines, chunky exaggerated proportions, very readable silhouette, clear big shapes that can be modelled from simple geometry, visible hinges, gears, springs and pistons. Grumpy, funny, slightly dangerous haunted Christmas mood. Enormous oversized gun, as long as a stocky man is tall, with a clear pistol grip and trigger. No text, no letters, no logos, no people. Warm red, cream, brass, dark wood, snow, pine green; no neon, no science fiction. The weapon: ")
G={
'1_minigun':"a colossal rotary Gatling gun built from a toy sleigh: folded it is a small wrapped sleigh with curled runners; the runners swing down as a stand, eight candy-striped barrels telescope out and spin inside a brass ring of sleigh bells, a sack-shaped ammo drum feeds a belt of tiny presents. Firing: a storm of shredded wrapping paper, golden muzzle flames shaped like stars.",
'2_nutcracker':"a giant nutcracker cannon: folded it is a wooden nutcracker soldier's head with a tall hat; the jaw drops open wide as the muzzle, the hat telescopes up as a recoil cylinder, shoulder epaulettes swing out as shields. Firing: jaws slam and spit a huge iron walnut with a shockwave of snow.",
'3_organ':"a pipe organ rocket launcher: folded it is a small carved church organ box; twelve brass organ pipes fan out like a peacock tail, bellows pump at the side, little doors open. Firing: a volley of firework rockets with candy stripes, curling smoke and gold sparks.",
'4_tree':"a Christmas tree launcher: folded it is a closed green umbrella-like fir tree on a brass crossbow stock; the branches snap open in rings, a crossbow of candy canes unfolds, the star at the tip lights up. Firing: the whole decorated tree flies off like a spinning drill missile, shedding glass ornaments.",
'5_snowblower':"a snow cannon made from an old cast iron stove and a tuba: folded it is a round stove with a coiled horn; the horn uncoils and grows into a gigantic brass tuba bell, a hand crank and a snow hopper fold out. Firing: a roaring blizzard cone with ice blocks and swirling snowflakes.",
'6_musicbox':"a music box lightning gun: folded it is an ornate wind-up music box; the lid opens, a tiny ice skater figure spins on top, a spiked brass drum and tuning-fork prongs rise and spread like claws. Firing: chains of warm golden light arcs leaping between glowing Christmas bulbs.",
'7_clock':"a cuckoo clock grenade launcher: folded it is a carved wooden cuckoo clock with pine cone weights; the roof splits, clock hands become the sights, the front doors burst open and a barrel on a scissor arm shoots forward. Firing: an angry wooden cuckoo bird flies out on a spring carrying a round lit bomb, clock gears flying.",
'8_sawcane':"a candy cane chainsaw greatsword: folded it is a short fat candy cane in a brass engine housing; the cane telescopes to enormous length, a chain of sharp peppermint teeth runs around it, exhaust pipes flip out. In action: the running saw with a wide arc of sugar sparks and red and white splinters.",
}
def go(k):
    """draws k unless it is there already; three tries"""
    import time
    p=os.path.join(OUT,k+'.jpg');e=''
    if os.path.exists(p) and os.path.getsize(p)>1000: return k,'there'
    for n,m in enumerate(('gpt-image-2.6-sunburst','gpt-image-2.6-sunburst','gpt-image-2')):
        b=json.dumps(dict(prompt=STYLE+G[k],model=m,size='1536x1024',quality='medium',n=1))
        r=subprocess.run(['curl','-sS','--max-time','400','https://api.openai.com/v1/images/generations','-H','Authorization: Bearer x','-H','Content-Type: application/json','-d',b],capture_output=True,text=True)
        try: d=base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json'])
        except Exception:
            e=(r.stdout+r.stderr)[:400]
            if 'safety' in e: return k,'REJECTED by the safety filter: leave it, build from the text',''
            time.sleep(20*(n+1));continue
        open(p,'wb').write(d);return k,m,'ok'
    return k,'FAIL',e
if __name__=='__main__':
    with cf.ThreadPoolExecutor(3) as x:
        for r in x.map(go,G): print(r,flush=True)
