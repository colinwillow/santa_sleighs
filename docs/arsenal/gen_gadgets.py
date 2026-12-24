import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../images/feedback/push/arsenal/");os.makedirs(OUT,exist_ok=True)
import json,subprocess,base64,concurrent.futures as cf,sys
STYLE=("Game gadget concept sheet, one gadget shown three times in a row on a plain pale lavender background: left SMALL and folded in a gloved hand's size, middle OPENING with moving parts clearly visible, right IN FULL ACTION at enormous exaggerated size. "
"Hand-painted stylized game art, bold dark ink outlines, chunky proportions, very readable silhouette, big shapes that can be modelled from simple geometry. Grumpy, funny, slightly dangerous haunted Christmas mood. Warm red, cream, brass, dark wood, snow, pine green, warm golden light; no neon, no science fiction, no text, no letters, no logos, no people. The gadget: ")
G={
'g1_light_grapple':"a grappling hook launcher whose rope is a string of glowing Christmas lights: a brass reel pistol with a folded star; the star flies out and opens into a four-clawed anchor, the light string stretches in a long glowing arc to a rooftop, bulbs lighting up one after another.",
'g2_wreath_net':"a fir wreath that is thrown like a discus: it spins, grows to giant size and unrolls a net of garlands, ribbons and jingle bells between its ring, trapping a snowman monster tight like a parcel with a bow.",
'g3_pole_beacon':"a small red and white striped pole that is stabbed into the snow: it drills down, telescopes to a towering North Pole mast with a rotating brass star lantern, unrolls bunting, and throws a warm golden circle of light that melts dark coal-black gloom around it.",
'g4_present_bomb':"a wrapped present with a ticking alarm clock under its ribbon: the bow twists like a fuse, four paper sides snap open, and out bursts a gigantic jack-in-the-box boxing glove together with an explosion of wrapping paper, toys and golden stars.",
'g5_ornament_cluster':"a big glass ornament grenade: it cracks open like an egg and releases many smaller bouncing ornaments in red, green and gold, each exploding in its own glitter ring; glass shards and hooks fly.",
'g6_stocking_parachute':"a knitted Christmas stocking: it inflates into a huge striped hot-air-balloon glider with candy cane handles, dropping lumps of coal and small parcels from its toe.",
'g7_snowman_kit':"a snow shaker tin: it bursts into a whirl of snow that packs itself into a grumpy giant snowman bodyguard with carrot nose, tree-branch fists and a coal pipe, holding up a shield made of ice.",
'g8_cracker_jump':"a giant party cracker strapped to the boots: pulled at both ends it splits with a gigantic bang, a ring of paper crowns and gold stars, blasting its user into the sky on a twisting column of confetti.",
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
