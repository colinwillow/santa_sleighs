"""Loading picture: he sweeps the minigun back and forth (Colin, Dec 27). python3 docs/vision/gen_sweep.py [names]"""
import os,sys,json,subprocess,base64,concurrent.futures as cf
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/loading2/"
q="/tmp/op_l2.png";i=Image.open(R+"images/feedback/push/start/4_start.jpg").convert("RGB");w,h=i.size;i.crop((0,0,int(w*.314),h)).save(q)
S=" The reference picture is our game: keep this Santa exactly (heavy, white beard, goggles on the red hat, cream shirt, brown leather braces, red gloves, red trousers, huge brown boots, short fat cigar) and its drawing style exactly: hand-drawn adult animated film, flat cel shading with hard-edged shadow shapes, thin even black ink lines of one width, no thick outlines round figures, paper grain, dark teal snowy night, strong warm light from one source, one thin teal rim light. EXTREME wide-angle fisheye perspective, tilted camera, things racing towards the lens, nothing parallel to the picture edge, nobody looking straight into the camera. The important things stay in the middle half of the height so that the picture can also be cropped sideways. Santa's face is bored and unimpressed while everything around him is insane. No sign, no text, no letters, no logo, no borders."
G={
'5_sweep_a':"Santa stands planted with legs wide apart, seen from very low and very close: his two gigantic brown boots fill the bottom of the picture, his legs shoot up huge and exaggerated through the wide-angle lens, body and head smaller far above. At his hip he holds a massive home-made brass and steel rotary cannon in both red gloves, sweeping it sideways across the street, barrels pointing to the right past the lens. An extremely long belt of fat brass cartridges swings in a big curve from the gun over his shoulder down to the ground. Enormous star-shaped white and orange muzzle flash with strong glow, a fountain of empty shells. Behind him the dark snowy street with small evil wind-up toys bursting into springs, cogs and stuffing. Fat cigar in the corner of his mouth, bored face.",
'6_sweep_b':"Seen from the front and slightly below through an extreme wide-angle lens: Santa walks slowly and calmly forward, one gigantic boot stepping towards us, and fires a massive home-made brass rotary cannon held at his hip, the bundle of barrels huge in the foreground pointing to the left past the lens. A very long belt of fat brass cartridges trails from the gun over his shoulder and far behind him along the snowy street. Gigantic glowing muzzle flash lights his beard and belly orange, smoke, shells flying at the lens. Broken wind-up toys, a tin soldier and a cymbal bear, are blown through the air left and right. Bored face, fat cigar.",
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
