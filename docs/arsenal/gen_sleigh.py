import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../images/feedback/push/arsenal/");os.makedirs(OUT,exist_ok=True)
import json,subprocess,base64,concurrent.futures as cf,sys
STYLE=("Game vehicle concept sheet, the same transforming flying sleigh shown in three stages on a plain pale lavender background, three-quarter view from behind and above: left CLOSED, middle CHANGING with panels sliding, hinges, pistons and gears clearly visible, right FULLY TRANSFORMED in action. "
"Hand-painted stylized game art, bold dark ink outlines, chunky exaggerated proportions, very readable silhouette, big shapes that can be modelled from simple geometry. Grumpy, funny, dangerous haunted Christmas mood. An open seat for one stocky driver, seat empty, plus a place for a gunner. Warm red, cream, brass, dark wood, snow, pine green; no neon, no science fiction, no text, no letters, no logos, no people. The sleigh: ")
G={
'sleigh_1_gunship':"a classic curled red sleigh whose sides fold out like wings: runners split and swing down as landing skis, two rotary present cannons rise beside the seat, the sack at the back opens as a bomb bay, a chimney stack becomes a roaring rocket engine.",
'sleigh_2_walker':"a sleigh that stands up: the long runners bend at brass knees into four strong reindeer legs with iron hooves, a wooden reindeer figurehead with huge antlers unfolds at the front, lanterns become eyes; it stomps through deep snow and rams a snowman.",
'sleigh_3_workshop':"a sleigh that lands and unfolds into a small fortress: runners dig in, side panels drop as walls with firing slots, the sack rises into a striped tent roof with a glowing star beacon mast, a turret and a present dispenser swing out.",
'sleigh_4_drill':"a sleek narrow racing sleigh: its nose is a folded fir cone that opens into a giant spinning candy striped drill, runners pull in, tail boards spread as rudders, twin pipe-organ exhausts blow fire; it bursts through the wall of a frozen castle.",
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
