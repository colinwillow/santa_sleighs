"""The machine that swallows the smashed toys: drawn into a picture of our garage. python3 docs/vision/gen_collector.py <game frame.png>"""
import base64,json,subprocess,sys,concurrent.futures as cf
BASE=sys.argv[1];O='images/feedback/push/collector/'
C=" Keep the drawing style of the reference exactly: hand-inked adult cartoon, dark outlines, flat cel shading, dirty teal wooden garage at night, muted colors, warm lamp light. Keep the same heavy stout Santa with red hat, goggles, white shirt with rolled sleeves, suspenders, red pants, boots. Homemade retro inventor contraption from brass, copper, old boiler parts and household junk. No writing, no letters, no numbers, no logos."
G={
'1_boiler':"Santa empties his big patched sack of broken toy parts into a wide brass funnel. From the funnel a thick see-through glass tube loops up along the garage wall and across to a huge round riveted boiler tank, twice his height, with a tall glass window showing it one third full of colorful broken toy parts. On top a giant round pressure gauge with a red needle, small whistles puffing steam.",
'2_jars':"Santa empties his big patched sack of broken toy parts into a wide brass funnel. A see-through glass tube carries the parts, visibly tumbling, over his head to a towering homemade machine: one very tall glass cylinder like a giant thermometer standing in an iron frame, filled one third with colorful broken toy parts, a red float and arrow on a rail beside it, brass rings marking the steps, a light bulb at every ring, the lowest ones glowing.",
'3_scale':"Santa empties his big patched sack of broken toy parts into the open mouth of a giant old brass machine built from a boiler, a phonograph horn as the funnel, bellows and a washing machine drum with a round glass door where colorful toy parts tumble. Above it an oversized half-round barometer dial with one big red pointer and colored fields without any writing, a clear ribbed hose leading down through a hatch in the floor with light shining up."}
def go(k):
    for n,s in (('t','1024x1536'),):
        c=['curl','-s','-m','170','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x','--form-string','model=gpt-image-2.6-sunburst','--form-string','size='+s,'--form-string','quality=high','-F','image[]=@'+BASE,'--form-string','prompt='+G[k]+' Full view: the whole machine and all of Santa in the picture, seen from a few steps behind and to the side.'+C]
        d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
        if 'data' not in d: return k,str(d)[:300]
        from PIL import Image;import io
        Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92)
    return k,'ok'
with cf.ThreadPoolExecutor(3) as e:
    for r in e.map(go,G): print(*r,flush=True)
