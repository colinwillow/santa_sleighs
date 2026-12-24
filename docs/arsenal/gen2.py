import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../images/feedback/push/arsenal/");os.makedirs(OUT,exist_ok=True)
import json,subprocess,base64,concurrent.futures as cf,sys
STYLE=("Game weapon concept sheet, one weapon shown three times in a row from the side on a plain pale lavender background: left FOLDED (compact, carried), middle UNFOLDING (panels sliding, parts swinging out, mechanical joints clearly visible), right FULLY OPEN AND FIRING with a huge exaggerated effect. "
"Hand-painted stylized game art with bold dark ink outlines, chunky exaggerated proportions, very readable silhouette, clear big shapes that can be modelled from simple geometry, visible hinges, gears, springs and pistons. Grumpy, funny, slightly dangerous haunted Christmas mood. Enormous oversized gun, as long as a stocky man is tall, with a clear pistol grip and trigger. No text, no letters, no logos, no people. Warm red, cream, brass, dark wood, snow, pine green; no neon, no science fiction. The weapon: ")
G={
'09_krampus':"a horned demon mask flamethrower: folded it is a carved wooden krampus mask with curled ram horns; the horns uncurl forward as twin nozzles, the jaw drops, a rattling iron chain feeds coal into a glowing belly furnace. Firing: two spiralling jets of fire that twist into one giant burning claw.",
'10_fireplace':"a whole brick fireplace worn as a shoulder cannon: folded it is a small brick chimney with stockings hanging on it; the mantelpiece folds out as a shoulder rest, the hearth opens like a mouth, the chimney pot swings forward. Firing: a flaming log shoots out in a cloud of soot and embers.",
'11_magnet':"a horseshoe magnet hammer shaped like a giant bow ribbon: folded it is a wrapped present with a big red bow; the bow loops spring apart into an enormous horseshoe magnet with brass coils on a long handle. In action: toys, forks, bells and tin soldiers fly in and stick into a huge spiky wrecking ball at its end.",
'12_reindeer':"a rocking reindeer battering ram: folded it is a small wooden rocking reindeer with a brass key in its back; the neck extends on a piston, antlers unfold wide like a snow plough, rockers become skis. In action: it charges forward on a jet of steam smashing a brick wall, splinters flying.",
'13_snowglobe':"a snow globe singularity bomb launcher: folded it is a carved wooden stand holding a glass globe with a tiny village; curved brass arms open and lift the globe, a crank winds a spring catapult. Firing: a giant swirling sphere of snow sucks in crates, lampposts and presents, glass cracks glowing gold.",
'14_advent':"an advent calendar missile rack: folded it is a flat painted wooden calendar shaped like a snowy house, carried like a shield; twenty four little doors pop open and the frame unfolds into a wide fan. Firing: out of every door flies something different at once: small rockets, candies, springs, wooden birds, sparks.",
'15_gingerbread':"a gingerbread oven mortar: folded it is a small round cast iron oven with a cookie-shaped door; tongs, a rolling-pin barrel and a conveyor belt unfold. Firing: hot gingerbread men with angry icing faces are launched, land running and explode into crumbs and icing.",
'16_star':"a tree-topper star glaive: folded it is a small golden star on a short handle wrapped in tinsel; five points slide outward into huge curved blades, strings of bulbs tighten between them, it spins. In action: thrown as an enormous glowing spinning star that slices through snowmen and trails golden ribbons and sparks.",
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
