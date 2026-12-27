"""The machine that swallows the smashed toys: drawn into a picture of our garage. python3 docs/vision/gen_collector2.py <game frame.png>"""
import base64,json,subprocess,sys,concurrent.futures as cf
BASE=sys.argv[1];O='images/feedback/push/collector/'
C=" Keep the drawing style of the reference exactly: hand-inked adult cartoon, dark outlines, flat cel shading, dirty teal wooden garage at night, muted colors, warm lamp light. Keep the same heavy stout Santa with red hat, goggles, white shirt with rolled sleeves, suspenders, red pants, boots. Homemade retro inventor contraption from brass, copper, old boiler parts and household junk. No writing, no letters, no numbers, no logos."
G={
'4_best':"Take the machine of the first reference and improve it. Santa empties his big patched sack of broken toy parts into the wide mouth of an old brass phonograph horn. From the horn a thick see-through glass tube with tumbling colorful toy parts loops up along the garage wall into a fat round riveted copper boiler, not taller than the roof beams, with a tall glass window showing it a bit more than one third full of colorful broken toy parts. Up the side of the window five brass rings with a light bulb each, the two lowest glowing warm, the others dark. On top one giant round pressure gauge with a red needle, two small steam whistles. At the bottom of the boiler a small round brass spitting hatch with a wooden tray in front of it, and a ribbed glass hose going down through a hatch in the floor with warm light shining up."}
def go(k):
    for n,s in (('t','1024x1536'),):
        c=['curl','-s','-m','170','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x','--form-string','model=gpt-image-2.6-sunburst','--form-string','size='+s,'--form-string','quality=high','-F','image[]=@'+O+'1_boiler.jpg','-F','image[]=@'+BASE,'--form-string','prompt='+G[k]+' Full view: the whole machine and all of Santa in the picture, seen from a few steps behind and to the side.'+C]
        d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
        if 'data' not in d: return k,str(d)[:300]
        from PIL import Image;import io
        Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92)
    return k,'ok'
with cf.ThreadPoolExecutor(3) as e:
    for r in e.map(go,G): print(*r,flush=True)
